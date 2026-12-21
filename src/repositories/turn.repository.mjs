import { canStart } from '@/domain/operation.mjs';
import { check } from '@/domain/commercial.mjs';
import { states, rules, presence, changePresence, rotation, advance, defaults } from '@/domain/turns.mjs';

const conflict = { conflict: true, error: 'A fila foi atualizada. Confira a versão atual.' };

export async function writeTurns(db, user, a, { members, settings }, now = Date.now()) {
  let key, value;
  const r = rules(settings);
  if (a.action === 'turnRules') {
    check(user.role === 'Liderança', 'Apenas a liderança pode editar a fila.');
    if (a.version !== r.version) return conflict;
    const valid = members.filter(canStart).map((m) => m.email);
    check(Array.isArray(a.order) && a.order.length === valid.length && valid.every((e) => a.order.includes(e)), 'Confira a lista de vendedores.');
    key = 'turns';
    value = { order: a.order, version: r.version + 1 };
    for (const k in defaults)
      if (typeof defaults[k] === 'boolean') {
        check(typeof a[k] === 'boolean', 'Regra inválida.');
        value[k] = a[k];
      }
  } else {
    const email = a.email || user.email;
    check((email === user.email || user.role === 'Liderança') && members.some((m) => m.email === email && canStart(m)), 'Vendedor indisponível.');
    key = 'presence.' + email;
    const p = presence(settings, email);
    if (a.action === 'movement') {
      if (email !== user.email || p.status !== 'Ativo' || now - p.last < 5000) return { ok: true };
      value = changePresence(p, 'Ativo', now, r);
    } else {
      check(states.includes(a.status), 'Status inválido.');
      value = changePresence(p, a.status, now, r);
    }
  }
  const { data: changed, error } = await db.rpc('crm_upsert_setting_cas', {
    p_id: key,
    p_value: JSON.stringify(value),
    p_expected: settings[key] ?? null,
    p_check_expected: true,
  });
  if (error) throw new Error('Falha ao atualizar a fila.');
  return changed ? { ok: true } : conflict;
}

export async function tick(db, snap, now = Date.now()) {
  const { deals, members, settings } = snap;
  const q = rotation(members, deals, settings, now);
  let changed = 0;
  for (const original of deals.slice().reverse()) {
    if (!original.turn) continue;
    const d = structuredClone(original);
    const seq = q.seq;
    if (!advance(d, q, now)) continue;
    delete d.revision;
    const versionStep = d.owner === original.owner ? 0 : 1;
    const { data: rows, error } = await db.rpc('crm_update_record_cas', {
      p_id: d.id,
      p_body: d,
      p_expected_revision: original.revision,
      p_revision_step: versionStep,
      p_check_meeting_overlap: false,
      p_closer: null,
      p_slot_start: null,
      p_slot_end: null,
      p_check_schedule21: false,
      p_expected_schedule21: null,
      p_check_turn_seq: true,
      p_expected_turn_seq: seq,
    });
    if (error || !rows) break;
    if (++changed >= 40) break;
  }
  return changed;
}
