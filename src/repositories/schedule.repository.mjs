import { absences, config21, instant, leaders, metrics, overdue, scheduler } from '@/domain/scheduling.mjs';
import { localNow, plusDays } from '@/domain/operation.mjs';
import { shiftHour } from '@/domain/agenda.mjs';
import { check, str } from '@/domain/commercial.mjs';
import { minute } from '@/domain/turns.mjs';

export async function saveSchedule(db, u, a, snap) {
  check(u.role === 'Liderança', 'Somente a liderança pode configurar a agenda.');
  const current = config21(snap.settings);
  const { min, quota, limit, penalty, auto, override, order, visible } = a;
  const int = (v, max, low = 1) => Number.isInteger(v) && v >= low && v <= max;
  check((min === null && quota === null) || (int(min, 100000) && int(quota, 100, 0)), 'Informe o mínimo e o percentual juntos.');
  check((limit === null || int(limit, 10000)) && ['alert', 'approval', 'lost'].includes(penalty), 'Confira o limite e a consequência.');
  check(typeof auto === 'boolean' && typeof override === 'boolean', 'Configuração inválida.');
  check(
    [order, visible].every((x) => Array.isArray(x) && x.length === new Set(x).size) &&
      visible.every((x) => int(x, metrics.length - 1, 0)) &&
      order.every((x) => snap.members.some((m) => m.role === 'Liderança' && m.email === x)),
    'Revise o painel e a ordem da liderança.'
  );
  check(a.version === current.version, 'Configuração alterada. Atualize a página.');
  const json = JSON.stringify({
    min,
    quota,
    limit,
    penalty,
    auto,
    override,
    order,
    visible,
    version: current.version + 1,
    cycle: (current.cycle || 0) + Number(min !== current.min || quota !== current.quota),
  });
  const { data: changed, error } = await db.rpc('crm_upsert_setting_cas', {
    p_id: 'schedule21',
    p_value: json,
    p_expected: snap.settings.schedule21 ?? null,
    p_check_expected: true,
  });
  if (error) throw new Error('Falha ao salvar a agenda.');
  check(changed, 'A configuração foi atualizada por outra pessoa.');
  return { ok: true };
}

function assigned(m, email, now) {
  m.closer = email;
  m.accepted = false;
  m.assignedAt = now;
  m.escalated = false;
  m.priority = null;
  (m.assignments ??= []).push({ email, at: now });
}

export function afterMeeting(d, old, a, u, snap, now) {
  const m = d.meeting;
  const evt = d.history.at(-1);
  const lead = u.role === 'Liderança';
  const r = config21(snap.settings);
  if (a.action === 'meeting') {
    const available = scheduler(snap, old).options(m.at);
    const pick = available[0];
    const chosen = available.find((x) => x.email === m.closer);
    check(chosen, 'Escolha um closer disponível de segunda a sexta, das 9h às 18h, para uma hora de reunião.');
    const count = absences(old, snap.deals).own;
    if (r.limit && count >= r.limit && r.penalty === 'approval')
      check(lead || old.meeting?.authorized, 'A liderança precisa autorizar o novo agendamento.');
    const reason = str(a.reason, 500);
    if (chosen !== pick) check(r.override && reason, 'A troca exige autorização nas regras e justificativa.');
    Object.assign(m, {
      agency: d.agency,
      booked: now,
      by: u.email,
      recommended: pick.email,
      reason: chosen === pick ? '' : reason,
      trainee: chosen.junior,
      quotaVersion: r.cycle || 0,
    });
    assigned(m, m.closer, now);
    if (old.meeting?.status === 'Cancelada' && old.meeting.requested) m.fromCancellation = true;
    evt.text += ' · Agendado por ' + u.email + ' · Indicado ' + pick.email + ' · Escolhido ' + m.closer + (m.reason ? ' · ' + m.reason : '');
    d.responseAt ||= evt.stamp;
    delete d.follow;
  } else if (a.action === 'reassign' && m?.status === 'Agendada') {
    if (!m.assignments) m.assignments = [{ email: old.meeting.closer, accepted: old.meeting.accepted }];
    assigned(m, m.closer, now);
    delete m.alert;
  } else if (a.action === 'meetingResult') {
    if (a.result === 'Confirmar passagem') {
      if (m.assignments?.length) m.assignments.at(-1).accepted = m.accepted;
      delete m.alert;
      m.priority = null;
    }
    if (a.result === 'Falta') {
      check(now >= instant(m.at) + 15 * minute && !m.joined, 'Aguarde 15 minutos e confira a ausência do cliente.');
      m.agency ||= d.agency;
      const count = absences({ ...old, agency: m.agency }, snap.deals).own + 1;
      m.missedDay = localNow(new Date(now)).slice(0, 10);
      m.immediate = true;
      m.returned = 'Tentar reagendamento agora';
      if (r.limit && count >= r.limit) {
        m.escalation = true;
        evt.text += ' · Limite atingido na agência';
        if (r.penalty === 'lost') {
          d.status = 'Perdida';
          d.lostAt = localNow(new Date(now)).slice(0, 10);
          d.reason = 'Limite de ausências';
          d.action = '';
          d.due = '';
          delete m.returned;
          delete m.immediate;
        }
        if (r.penalty === 'approval') {
          m.returned = d.action = 'Aguardar autorização da liderança';
          delete m.immediate;
        }
      }
    }
    if (a.result === 'Cancelada') {
      m.offer = true;
      d.action = 'Oferecer último reagendamento';
      m.returned = d.action;
      evt.text += ' · Horário liberado';
    }
  }
  evt.next = d.action;
  evt.due = d.due;
}

function log(d, now, text, who = 'Agenda interna') {
  d.history.push({
    event: 'agenda21',
    stamp: new Date(now).toISOString(),
    who,
    text,
    stage: d.stage,
    path: d.path,
    owner: d.owner,
    next: d.action,
    due: d.due,
  });
}

export function reply(old, a, u, snap, now) {
  const d = structuredClone(old);
  const m = d.meeting;
  const pending = m?.status === 'Agendada';
  const lead = u.role === 'Liderança';
  check(
    m && d.status === 'Aberta' && d.consent !== 'Descadastrado' && (lead || u.email === m.sdr || u.email === m.closer || u.email === d.owner),
    'Acesso indisponível.'
  );
  const day = localNow(new Date(now)).slice(0, 10);
  let text = '';
  if (a.choice === 'confirm' && pending && !m.confirmed) {
    m.confirmed = now;
    text = 'Presença confirmada pelo cliente';
  } else if (a.choice === 'join' && pending && !m.joined) {
    m.joined = now;
    m.confirmed ||= now;
    text = 'Entrada na sala registrada manualmente';
  } else if (a.choice === 'change' && (pending || m.offer)) {
    if (pending) m.status = 'Reagendada';
    m.offer = false;
    m.requested = now;
    delete m.returned;
    d.owner = m.sdr;
    d.sdr = m.sdr;
    d.path = 'SDR';
    d.stage = 'Qualificação';
    d.offer = '';
    d.due = day;
    d.action = 'Aguardar escolha do horário';
    m.options = scheduler(snap, d).slots(localNow(new Date(now))).map((x) => x.at);
    if (!m.options.length) {
      delete m.requested;
      m.returned = d.action = 'Sem horários disponíveis · negociar com o SDR';
    }
    text = 'Horário liberado · ' + (m.options.join(' / ') || d.action);
  } else if (a.choice === 'decline' && (m.requested || m.offer)) {
    m.offer = false;
    delete m.requested;
    d.owner = m.sdr;
    m.returned = d.action = 'Retorno ao SDR · negociar horários';
    d.due = day;
    text = d.action;
  } else if (a.choice === 'authorize' && lead && m.status === 'Falta' && m.escalation && !m.authorized) {
    m.authorized = true;
    m.immediate = true;
    m.returned = 'Tentar reagendamento agora';
    d.action = 'Reagendar reunião';
    text = 'Novo agendamento autorizado';
  } else if (a.choice === 'immediate' && m.immediate && (lead || u.email === d.owner)) {
    check(d.consent === 'Autorizado' && !d.follow, 'Confira a autorização e a cadência.');
    delete m.immediate;
    delete m.returned;
    const start = m.missedDay || m.at.slice(0, 10);
    const days = [1, 3, 7, 10];
    d.follow = { start, agreed: '', scenario: 6, dates: days.map((n) => plusDays(start, n)), index: 0, base: 'Qualificação', days };
    d.stage = d.action = 'Follow-up 1';
    d.due = d.follow.dates[0];
    text = 'Tentativa imediata registrada · ' + str(a.note, 500);
    check(str(a.note), 'Registre a tentativa.');
  } else if (a.choice === 'take' && lead && pending && m.priority === u.email) {
    assigned(m, u.email, now);
    d.owner = u.email;
    delete m.alert;
    m.accepted = m.assignments.at(-1).accepted = new Date(now).toISOString();
    text = 'Liderança assumiu a reunião';
  } else throw Error('A opção não está mais disponível.');
  log(d, now, text, u.name);
  return d;
}

export function advanceMeeting(d, snap, now) {
  const m = d.meeting;
  if (!m || d.status !== 'Aberta' || d.consent === 'Descadastrado') return false;
  let text = '';
  if (m.requested && now >= m.requested + 60 * minute) {
    if (!m.reminded) {
      m.reminded = now;
      log(d, now, 'Simulação · Lembrete de escolha do novo horário após 1 hora');
    } else if (now < m.requested + 90 * minute) return false;
    if (now >= m.requested + 90 * minute) {
      delete m.requested;
      d.owner = m.sdr;
      d.due = localNow(new Date(now)).slice(0, 10);
      m.returned = d.action = text = 'Sem escolha após 1h30 · devolver ao SDR';
    }
  } else if (overdue(m, now)) {
    const s = scheduler(snap, d);
    const prior = m.closer;
    const pick = s.r.auto && now < instant(m.at) && s.options(m.at, m.assignments.map((x) => x.email))[0];
    if (pick) {
      m.assignments.at(-1).expired = true;
      assigned(m, pick.email, now);
      d.owner = pick.email;
      text = 'Sem aceite de ' + prior + ' em 15 min comerciais · redistribuída para ' + pick.email;
    } else {
      m.escalated = true;
      m.priority = leaders(snap.members, s.r).find((x) => !s.busy(x.email, m.at) && x.email !== m.closer)?.email || null;
      text = 'Urgente · Sem aceite em 15 min comerciais. Mantida com ' + prior + '. Intervenção de ' + (m.priority || 'liderança');
    }
    m.alert = text;
  } else return false;
  if (text) log(d, now, text);
  return true;
}

export async function tickMeetings(db, snap) {
  let moved = 0;
  const now = Date.now();
  for (const original of snap.deals) {
    if (!original.meeting?.requested && !overdue(original.meeting, now)) continue;
    const d = structuredClone(original);
    delete d.revision;
    if (!advanceMeeting(d, snap, now)) continue;
    const m = d.meeting;
    const { data: changed, error } = await db.rpc('crm_update_record_cas', {
      p_id: d.id,
      p_body: d,
      p_expected_revision: original.revision,
      p_revision_step: 1,
      p_check_meeting_overlap: true,
      p_closer: m.status === 'Agendada' ? m.closer : '',
      p_slot_start: shiftHour(m.at, -1),
      p_slot_end: shiftHour(m.at),
      p_check_schedule21: true,
      p_expected_schedule21: snap.settings.schedule21 ?? null,
      p_check_turn_seq: false,
      p_expected_turn_seq: null,
    });
    if (!error && changed) {
      Object.assign(original, d);
      moved++;
    }
  }
  return moved;
}
