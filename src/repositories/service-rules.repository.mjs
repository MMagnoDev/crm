import { agencies } from '@/domain/operation.mjs';
import { check } from '@/domain/commercial.mjs';

export async function saveServiceRules(db, user, a) {
  check(user.role === 'Liderança', 'Somente a liderança pode alterar as regras.');
  check(typeof a.alerts === 'boolean' && typeof a.metrics === 'boolean' && Number.isInteger(a.version) && a.version >= 0, 'Confira os parâmetros.');
  check(!Object.keys(a).some((k) => !['action', 'alerts', 'metrics', 'version'].includes(k)), 'As regras de duplicidade são fixas.');
  const value = JSON.stringify({ alerts: a.alerts, metrics: a.metrics, version: a.version + 1 });
  const { data: changed, error } = await db.rpc('crm_save_service_rules_cas', {
    p_value: value,
    p_expected_version: a.version,
  });
  if (error) throw new Error('Falha ao salvar as regras de atendimento.');
  return changed ? { ok: true } : { conflict: true, error: 'A configuração mudou. Confira a versão atual.' };
}

export async function registerRepeat(db, u, a) {
  check(agencies.includes(a.agency) && typeof a.id === 'string' && typeof a.contactKey === 'string', 'Confira a agência e o contato.');
  const key = 'repeat.' + crypto.randomUUID();
  const { data: changed, error } = await db.rpc('crm_register_repeat', {
    p_key: key,
    p_record_id: a.id,
    p_contact_key: a.contactKey,
    p_agency: a.agency,
    p_at: new Date().toISOString(),
  });
  if (error) throw new Error('Falha ao registrar o atendimento repetido.');
  check(changed, 'Registro indisponível. Confira a agência, a ficha e as regras atuais.');
  return { ok: true };
}
