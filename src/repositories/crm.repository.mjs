import { saveSchedule, afterMeeting, reply, tickMeetings } from './schedule.repository.mjs';
import { changeOrigins, registerProspect } from './prospect.repository.mjs';
import { capture } from '@/domain/capture.mjs';
import { overlaps, shiftHour } from '@/domain/agenda.mjs';
import { goalKey } from '@/domain/performance.mjs';
import { cadence, validDays } from '@/domain/follow.mjs';
import { rotation, begin, interaction, inbound, preference } from '@/domain/turns.mjs';
import { tick, writeTurns } from './turn.repository.mjs';
import { saveServiceRules, registerRepeat } from './service-rules.repository.mjs';
import { check, str, cents, paymentCents, changeDeal } from '@/domain/commercial.mjs';
import { roles, config, chooseOwner, expired, contactKey, offerings } from '@/domain/operation.mjs';
import { savePlan } from './plan.repository.mjs';

const parseBody = (body) => (typeof body === 'string' ? JSON.parse(body) : body);

/**
 * @param {any} supabase
 * @param {any} authUser
 * @param {Record<string, string | undefined>} [env]
 * @param {any} [adminClient]
 */
export async function identity(supabase, authUser, env = {}, adminClient = null) {
  if (!authUser?.id || !authUser?.email) return null;
  if (!authUser.email_confirmed_at) return null;

  const email = authUser.email.trim().toLowerCase();

  // First try linking or fetching existing pre-authorized member row via RPC
  const { data: linked, error: linkErr } = await supabase.rpc('crm_link_member_auth');
  if (!linkErr && Array.isArray(linked) && linked[0]?.active) {
    return linked[0];
  }

  // Bootstrap founder/initial leaders once if configured in server env and admin client exists
  const initial = [
    [env.CRM_OWNER, 'Conta proprietária', 1],
    [env.CRM_LIDER_RAFAEL, 'Rafael', 2],
    [env.CRM_LIDER_RAQUEL, 'Raquel', 3],
  ].filter(([account]) => typeof account === 'string' && account.trim());

  if (adminClient && initial.some(([account]) => account.trim().toLowerCase() === email)) {
    const rows = initial.map(([account, name, founder]) => ({
      email: account.trim().toLowerCase(),
      name,
      role: 'Liderança',
      founder,
      active: true,
    }));
    await adminClient.from('members').upsert(rows, { onConflict: 'email', ignoreDuplicates: true });

    const { data: retried } = await supabase.rpc('crm_link_member_auth');
    if (Array.isArray(retried) && retried[0]?.active) {
      return retried[0];
    }
  }

  return null;
}

/**
 * @param {any} db
 * @param {any} u
 * @returns {Promise<Record<string, any>>}
 */
export async function snapshot(db, u) {
  const lead = u.role === 'Liderança';
  const queries = [
    db.from('records').select('id, body, revision').order('seq', { ascending: false }),
    db.from('members').select('email, name, role, founder').eq('active', true).order('name'),
    db
      .from('settings')
      .select('id, value')
      .not('id', 'like', 'internalMeet.%')
      .not('id', 'like', 'plano.log.%')
      .not('id', 'like', 'repeat.%'),
  ];
  if (lead) {
    queries.push(db.from('settings').select('value').like('id', 'repeat.%'));
  }

  const results = await Promise.all(queries);
  const [rowsRes, usersRes, cfgRes, totalsRes] = results;
  if (rowsRes.error) throw new Error('Falha ao carregar as oportunidades.');
  if (usersRes.error) throw new Error('Falha ao carregar a equipe.');
  if (cfgRes.error) throw new Error('Falha ao carregar as configurações.');

  const deals = (rowsRes.data || []).map((r) => ({ ...parseBody(r.body), revision: r.revision }));
  const previousByContact = new Map();
  for (let i = deals.length - 1; i >= 0; i--) {
    const d = deals[i];
    d.previous = previousByContact.get(d.contactKey) || null;
    previousByContact.set(d.contactKey, d.id);
  }

  const settingsEntries = (cfgRes.data || [])
    .filter((v) => lead || !v.id.startsWith('personal-goal-') || v.id.slice('personal-goal-YYYY-MM:'.length) === u.email)
    .map((v) => [v.id, v.value]);

  const totals = totalsRes && !totalsRes.error ? totalsRes.data : null;

  return {
    user: { email: u.email, name: u.name, role: u.role, founder: u.founder ?? null },
    ...(totals
      ? {
          repeatTotal: totals.length,
          preference: preference(
            deals,
            totals.map((row) => JSON.parse(row.value))
          ),
        }
      : {}),
    members: usersRes.data || [],
    settings: Object.fromEntries(settingsEntries),
    deals,
  };
}

async function saveSetting(db, k, v) {
  const { data, error } = await db.rpc('crm_upsert_setting_cas', {
    p_id: k,
    p_value: v,
    p_expected: null,
    p_check_expected: false,
  });
  if (error || !data) throw new Error('Falha ao salvar a configuração.');
}

const dayList = (x) => {
  const n = String(x).split(',').map(Number);
  check(n.length <= 20 && n.every((v, i) => Number.isInteger(v) && v > 0 && v <= 365 && (!i || n[i - 1] < v)), 'Use dias em ordem crescente, separados por vírgula.');
  return n.join(', ');
};

/**
 * @param {any} db
 * @param {any} u
 * @param {any} a
 * @param {string | null} [attachment]
 * @param {number} [retries]
 */
export async function processAction(db, u, a, attachment = null, retries = 4) {
  const submitted = a.action === 'capture' ? a : null;
  if (submitted) a = capture(a);
  const lead = u.role === 'Liderança';

  if (a.action === 'prospectOrigins') return changeOrigins(db, u, a);
  if (a.action === 'cadence') {
    check(lead, 'Apenas a liderança pode alterar a cadência.');
    check(validDays(a.days), 'Informe quatro dias inteiros em ordem crescente, entre 1 e 365.');
    await saveSetting(db, 'cadence', JSON.stringify(a.days));
    return { ok: true };
  }
  if (a.action === 'serviceRules') return saveServiceRules(db, u, a);
  if (a.action === 'registerRepeat') return registerRepeat(db, u, a);
  if (a.action === 'plan' || a.action === 'roadmap') return savePlan(db, u, a);

  if (['member', 'remove', 'goal', 'eligible', 'operation', 'playbook', 'catalog', 'evidence'].includes(a.action)) {
    check(lead, 'Apenas a liderança pode configurar.');
    const email = str(a.email).toLowerCase();

    if (a.action === 'member') {
      check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && str(a.name) && roles.includes(a.role), 'Confira os dados do acesso.');
      const { data: existing } = await db.from('members').select('email, founder').eq('email', email).maybeSingle();
      check(!existing?.founder || a.role === 'Liderança', 'A conta principal deve permanecer como liderança.');
      check(email !== u.email || a.role === 'Liderança', 'Mantenha sua liderança.');
      const { error } = await db
        .from('members')
        .upsert({ email, name: str(a.name), role: a.role, active: true }, { onConflict: 'email' });
      if (error) throw new Error('Falha ao salvar o acesso.');
    }

    if (a.action === 'remove') {
      check(email !== u.email, 'Use outra conta para gerenciar este acesso.');
      const { data: activeRows, error: qErr } = await db.from('records').select('body');
      if (qErr) throw new Error('Falha ao verificar vínculos do integrante.');
      const busy = (activeRows || []).some((row) => {
        const b = parseBody(row.body);
        return (
          ((b.owner === email || b.sdr === email) && ['Aberta', 'Repescagem'].includes(b.status)) ||
          b.delivery?.manager === email
        );
      });
      check(!busy, 'Transfira as oportunidades e o pós-venda antes de remover.');
      const { error } = await db.from('members').delete().eq('email', email).is('founder', null);
      if (error) throw new Error('Falha ao remover o acesso.');
    }

    if (a.action === 'goal' || a.action === 'eligible') {
      check(a.action === 'eligible' || /^\d{4}-(0[1-9]|1[0-2])$/.test(a.month), 'Mês inválido.');
      if (a.action === 'goal') {
        if (a.email !== undefined) {
          const { data: found } = await db.from('members').select('email').eq('email', email).eq('active', true).maybeSingle();
          check(email && found, 'Selecione um integrante cadastrado.');
        }
        await saveSetting(db, goalKey(a.month, email), String(paymentCents(a.value)));
      } else {
        await saveSetting(db, 'eligible', str(a.products, 4000));
      }
    }

    if (a.action === 'operation') {
      const minutes = Number(a.minutes);
      check(Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440, 'Prazo de redistribuição inválido.');
      await saveSetting(
        db,
        'operation',
        JSON.stringify({
          sdr: dayList(a.sdr),
          closing: dayList(a.closing),
          minutes,
          rotate: !!a.rotate,
          skip: !!a.skip,
          redistribute: !!a.redistribute,
        })
      );
    }

    if (a.action === 'playbook') {
      check(str(a.version) && str(a.content) && str(a.author), 'Informe versão, responsável e roteiro.');
      const v = { version: str(a.version), author: str(a.author), content: str(a.content, 30000), approved: !!a.approved, by: u.name, date: new Date().toISOString() };
      await saveSetting(db, 'playbook', JSON.stringify(v));
    }

    if (a.action === 'catalog') {
      check(offerings.includes(a.item) && str(a.scope), 'Selecione o serviço e descreva o escopo.');
      await saveSetting(
        db,
        'catalog.' + a.item,
        JSON.stringify({
          scope: str(a.scope, 2000),
          manager: str(a.manager),
          frequency: str(a.frequency),
          duration: str(a.duration),
          price: cents(a.price),
          deliverables: str(a.deliverables, 2000),
        })
      );
    }

    if (a.action === 'evidence') {
      check(['Entrada', 'Reunião', 'Retorno', 'Cobrança', 'Pós-venda', 'Capacitação'].includes(a.kind) && str(a.note), 'Informe a evidência.');
      await saveSetting(db, 'test.' + a.kind, JSON.stringify({ text: str(a.note, 3000), by: u.name, date: new Date().toISOString() }));
    }

    return { ok: true };
  }

  let snap = await snapshot(db, u);
  if (['turnRules', 'presence', 'movement'].includes(a.action)) {
    const result = await writeTurns(db, u, a, snap);
    if (result.ok && a.action !== 'movement') await tick(db, await snapshot(db, u));
    return result;
  }
  if (a.action === 'schedule21') return saveSchedule(db, u, a, snap);
  if (a.action === 'tick') return { ok: true, moved: (await tickMeetings(db, snap)) + (await tick(db, snap)) };
  if ((a.action === 'create' || a.action === 'interaction') && (await tick(db, snap))) snap = await snapshot(db, u);

  const { deals, members, settings } = snap;
  const opts = config(settings);

  if (a.action === 'rotateDue') {
    check(opts.redistribute, 'Redistribuição em teste desativada.');
    let moved = 0;
    for (const d of deals.filter((x) => expired(x, opts)).slice(0, 20)) {
      const owner = chooseOwner(members, deals, opts, d.owner);
      if (!owner) continue;
      const rev = d.revision;
      delete d.revision;
      d.owner = owner;
      d.sdr = owner;
      d.assigned = owner;
      d.assignedAt = new Date().toISOString();
      d.redistributed = true;
      d.history.push({ stamp: d.assignedAt, who: 'Rodízio', text: 'Sem resposta em ' + opts.minutes + ' min · ' + owner, stage: d.stage, path: d.path, owner, next: d.action, due: d.due });
      const { data: rows, error } = await db.rpc('crm_update_record_cas', {
        p_id: d.id,
        p_body: d,
        p_expected_revision: rev,
        p_revision_step: 1,
        p_check_meeting_overlap: false,
        p_closer: null,
        p_slot_start: null,
        p_slot_end: null,
        p_check_schedule21: false,
        p_expected_schedule21: null,
        p_check_turn_seq: false,
        p_expected_turn_seq: null,
      });
      if (!error && rows) moved += rows;
    }
    return { ok: true, moved };
  }

  const creating = a.action === 'create';
  if (creating) check(typeof a.requestId === 'string' && /^[0-9a-f-]{36}$/i.test(a.requestId), 'Identificador inválido.');
  const old = creating ? null : deals.find((x) => x.id === a.id);
  check(creating || old, 'Oportunidade inexistente.');
  if (old && old.revision !== Number(a.revision))
    return { error: 'Outra pessoa atualizou a ficha. Confira as mudanças e tente novamente.', conflict: true };
  if (old) delete old.revision;

  let assigned = u.email;
  let previous = null;
  if (creating || a.action === 'contact') {
    const same = deals.filter((d) => d.contactKey === contactKey(a.contact) && d.id !== old?.id);
    const repeat = creating && same.find((d) => d.id === a.requestId);
    if (repeat) return { ok: true, id: repeat.id, revision: repeat.revision };
    check(!same.some((d) => ['Aberta', 'Repescagem'].includes(d.status)), 'Este contato já tem uma oportunidade ativa. Abra a ficha existente.');
    if (same[0]?.consent === 'Descadastrado')
      check(
        a.consent === 'Autorizado' && str(a.permissionSource) && a.permissionDate >= (same[0].optedOutDay || same[0].created),
        'Descadastro registrado. É necessária nova permissão documentada.'
      );
    const earlier = creating ? deals : deals.slice(deals.findIndex((d) => d.id === old.id) + 1);
    previous = earlier.find((d) => d.contactKey === contactKey(a.contact))?.id;
    if (lead && a.owner) assigned = a.owner;
    else if (opts.rotate) assigned = chooseOwner(members, deals, opts) || u.email;
  }
  if (a.action === 'reopen')
    check(!deals.some((x) => x.id !== old.id && x.contactKey === old.contactKey && ['Aberta', 'Repescagem'].includes(x.status)), 'O contato já possui um atendimento ativo.');

  const eligible = (settings.eligible || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const manual = creating && a.manual === true;
  if (manual) {
    check(!submitted && !a.conversation, 'Não combine prospecção e entrada de conversa.');
    assigned = u.email;
  }
  const queued = creating && !manual && (!!submitted || inbound(str(a.source)));
  const now = Date.now();
  const q = queued ? rotation(members, deals, settings, now) : null;
  const seq = q?.seq ?? null;
  if (queued) assigned = u.email;

  const d =
    a.action === 'agenda21'
      ? reply(old, a, u, snap, now)
      : changeDeal(old, { ...a, internalContract: attachment }, u, {
          owners: members.map((m) => m.email),
          eligible,
          members,
          assigned,
          previous,
          days: cadence(settings),
        });

  if (creating) d.entryAgency = d.agency;
  if (manual) registerProspect(d, u, a, settings);
  if (submitted) {
    d.capture = {
      ...a.basic,
      agency: d.agency,
      campaign: d.origin,
      message: a.formMessage,
      product: d.product,
      company: d.company,
      name: d.name,
      contact: d.contact,
      at: d.history[0].stamp,
    };
    d.history[0].who = 'Formulário · ' + d.agency;
    d.history[0].text += (d.origin ? ' · Campanha: ' + d.origin : '') + (a.formMessage ? ' · ' + a.formMessage : '');
  }
  if (queued) begin(d, deals.find((x) => x.id === previous), q, now);
  if (old) {
    if (old.turn && !old.owner && a.action === 'interaction' && a.kind === 'Contato realizado')
      check(false, 'Aguarde a distribuição para um vendedor ativo.');
    d.entryAgency ||= old.agency;
    if (a.action === 'win') d.soldAgency = d.agency;
    if (['meeting', 'meetingResult', 'reassign'].includes(a.action)) afterMeeting(d, old, a, u, snap, now);
    if (a.action === 'interaction' && a.kind === 'Resposta do cliente' && d.meeting) {
      delete d.meeting.requested;
      delete d.meeting.returned;
      delete d.meeting.immediate;
      delete d.meeting.offer;
    }
    if (d.follow && d.meeting) {
      delete d.meeting.immediate;
      delete d.meeting.returned;
    }
    interaction(d, old, a, settings, now);
  }

  const slot = d.meeting;
  const reserve = slot?.status === 'Agendada' && (old?.meeting?.status !== 'Agendada' || old.meeting.at !== slot.at || old.meeting.closer !== slot.closer);
  if (reserve) check(!deals.some((x) => x.id !== d.id && overlaps(slot, x.meeting)), 'O closer já tem uma reunião nesse intervalo de uma hora.');
  check(JSON.stringify(d).length < 750000, 'Histórico muito extenso. Solicite revisão à liderança.');

  if (old) {
    const { data: rows, error } = await db.rpc('crm_update_record_cas', {
      p_id: d.id,
      p_body: d,
      p_expected_revision: Number(a.revision),
      p_revision_step: 1,
      p_check_meeting_overlap: !!reserve,
      p_closer: reserve ? slot.closer : null,
      p_slot_start: reserve ? shiftHour(slot.at, -1) : null,
      p_slot_end: reserve ? shiftHour(slot.at) : null,
      p_check_schedule21: !!reserve,
      p_expected_schedule21: reserve ? (settings.schedule21 ?? null) : null,
      p_check_turn_seq: false,
      p_expected_turn_seq: null,
    });
    if (error) {
      if (error.code === '23505') return { error: 'Conflito de contato ou horário de reunião. Atualize e tente novamente.', conflict: true };
      throw new Error('Conflito ao salvar. Confira o contato e a agenda, atualize e tente novamente.');
    }
    if (!rows) return { error: 'Outra pessoa atualizou a ficha. Confira as mudanças e tente novamente.', conflict: true };
  } else {
    const mode = queued ? 'queued' : manual ? 'manual' : 'plain';
    const { data: inserted, error } = await db.rpc('crm_insert_record_guarded', {
      p_id: d.id,
      p_body: d,
      p_mode: mode,
      p_expected_turn_seq: queued ? seq : null,
      p_expected_turns: queued ? (settings.turns ?? null) : null,
      p_expected_origins: manual ? (settings.prospectOrigins ?? null) : null,
    });
    if (error) {
      if (error.code === '23505') check(false, 'Este contato já tem uma oportunidade ativa. Abra a ficha existente.');
      throw new Error('Conflito ao salvar. Confira o contato e a agenda, atualize e tente novamente.');
    }
    if (!inserted) {
      const { data: prev } = await db.from('records').select('body, revision').eq('id', d.id).maybeSingle();
      if (!prev && manual) check(false, 'Confira a origem selecionada e se o contato já possui atendimento ativo.');
      if (!prev && queued && retries > 0) return processAction(db, u, submitted || a, attachment, retries - 1);
      const prevBody = prev ? parseBody(prev.body) : null;
      check(prev && prevBody?.contactKey === d.contactKey, 'Contato já cadastrado. Atualize a carteira.');
      return { ok: true, id: d.id, revision: prev.revision };
    }
  }
  return { ok: true, id: d.id, revision: old ? Number(a.revision) + 1 : 1 };
}
