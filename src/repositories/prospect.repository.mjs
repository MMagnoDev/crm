import { origins } from '@/domain/prospect.mjs';
import { normalize } from '@/domain/operation.mjs';
import { check } from '@/domain/commercial.mjs';

export async function changeOrigins(db, user, a) {
  check(user.role === 'Liderança', 'Apenas a liderança pode alterar as origens.');
  const { data: row, error: readErr } = await db
    .from('settings')
    .select('value')
    .eq('id', 'prospectOrigins')
    .maybeSingle();
  if (readErr) throw new Error('Falha ao consultar as origens.');

  const prior = row?.value ?? null;
  const data = origins({ prospectOrigins: prior });
  check(a.version === data.version, 'A lista mudou. Atualize antes de salvar.');
  const label = typeof a.label === 'string' ? a.label.trim().replace(/\s+/g, ' ') : '';
  check(label && label.length <= 80 && typeof a.active === 'boolean', 'Confira o nome e a situação da origem.');
  check(!data.items.some((t) => t.id !== a.key && normalize(t.label) === normalize(label)), 'Já existe uma origem com esse nome.');

  if (a.key === null) data.items.push({ id: crypto.randomUUID(), label, active: true });
  else {
    const item = data.items.find((t) => t.id === a.key);
    check(item, 'Origem inválida.');
    Object.assign(item, { label, active: a.active });
  }
  check(data.items.some((t) => t.active), 'Mantenha ao menos uma origem ativa para novos cadastros.');
  data.version++;

  const { data: changed, error } = await db.rpc('crm_upsert_setting_cas', {
    p_id: 'prospectOrigins',
    p_value: JSON.stringify(data),
    p_expected: prior,
    p_check_expected: true,
  });
  if (error) throw new Error('Falha ao salvar as origens.');
  check(changed, 'Outra pessoa alterou a lista. Atualize e tente novamente.');
  return { ok: true };
}

export function registerProspect(d, user, a, settings) {
  const list = origins(settings);
  const item = list.items.find((t) => t.active && t.id === a.originId);
  check(item && a.originVersion === list.version, 'Selecione uma origem ativa na lista atual.');
  check(a.detail == null || (typeof a.detail === 'string' && a.detail.length <= 500), 'Detalhe a origem em até 500 caracteres.');
  d.prospect = { creator: user.email, id: item.id, label: item.label, detail: (a.detail || '').trim() };
  d.history[0].text += ' · Prospecção própria · ' + item.label + (d.prospect.detail ? ' · ' + d.prospect.detail : '');
}
