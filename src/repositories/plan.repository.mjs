import { check, date, businessDay } from '@/domain/commercial.mjs';
import { catalog, priorities, statuses, stages, environments } from '@/domain/plan-catalog.mjs';
import { planKey, checkKey, historyKey, progress, fields, doneStatus } from '@/domain/implementation.mjs';
import { approvals } from '@/domain/plan-support.mjs';

const conflict = {
  conflict: true,
  error: 'Outra pessoa atualizou este cartão ou uma dependência. Confira a versão atual antes de salvar.',
};
const graphKey = 'plano.graph';
const sizes = {
  title: 180,
  goal: 1500,
  instructions: 6500,
  test: 3500,
  next: 1500,
  reason: 1500,
  choice: 2000,
  expected: 3500,
  observed: 3500,
  evidence: 2500,
};

function validatePatch(input, task, members) {
  check(input && typeof input === 'object' && !Array.isArray(input), 'Alterações inválidas.');
  const values = {};
  for (const [key, value] of Object.entries(input)) {
    check(Object.hasOwn(fields, key), 'Campo desconhecido.');
    if (key === 'extra') {
      check(
        Array.isArray(value) &&
          value.length <= 12 &&
          value.every(
            (id) =>
              catalog.some((c) => c.id === id) &&
              id !== task.id &&
              !catalog.find((t) => t.id === task.id).needs.includes(id)
          ),
        'Confira as dependências.'
      );
      values.extra = [...new Set(value)];
      continue;
    }
    check(
      typeof value === 'string' && value.length <= (sizes[key] || 320),
      'Confira o tamanho do campo ' + fields[key] + '.'
    );
    const v = value.trim();
    if (['executor', 'reviewer', 'resolver'].includes(key))
      check(!v || members.some((m) => m.email === v && m.role === 'Liderança'), 'Selecione uma liderança cadastrada.');
    if (['title', 'goal', 'instructions', 'test'].includes(key))
      check(v, 'Preencha o campo ' + fields[key] + '.');
    if (['due', 'tested'].includes(key))
      check(!v || (date(v) && (key !== 'tested' || v <= businessDay())), 'Confira a data informada.');
    if (key === 'approval') check(approvals.includes(v), 'Autorização inválida.');
    if (key === 'priority') check(priorities.includes(v), 'Prioridade inválida.');
    if (key === 'status') check(statuses.includes(v), 'Situação inválida.');
    if (key === 'stage') check(task.integration && stages.includes(v), 'Estado da integração inválido.');
    if (key === 'environment') check(!v || environments.includes(v), 'Ambiente inválido.');
    values[key] = v;
  }
  return values;
}

export async function planHistory(db, id) {
  check(catalog.some((t) => t.id === id), 'Cartão inexistente.');
  const { data, error } = await db
    .from('settings')
    .select('value')
    .like('id', historyKey(id) + '%')
    .order('id', { ascending: false });
  if (error) throw new Error('Falha ao consultar o histórico.');
  return (data || []).map((row) => JSON.parse(row.value));
}

export async function savePlan(db, user, action) {
  check(user.role === 'Liderança', 'Apenas a liderança pode editar a implementação.');
  const id = action.step;
  const spec = catalog.find((t) => t.id === id);
  check(spec, 'Cartão inexistente.');

  const [settingsRes, membersRes] = await Promise.all([
    db
      .from('settings')
      .select('id, value')
      .or('id.like.plano.v2.%,id.like.implantacao.%,id.eq.plano.graph'),
    db.from('members').select('email, name, role, founder').eq('active', true),
  ]);
  if (settingsRes.error) throw new Error('Falha ao carregar o plano.');
  if (membersRes.error) throw new Error('Falha ao carregar a equipe.');

  const members = membersRes.data || [];
  const settings = Object.fromEntries((settingsRes.data || []).map((row) => [row.id, row.value]));
  const plan = progress(settings, members);
  const current = plan.byId[id];
  const legacy = action.action === 'roadmap';

  if (legacy) {
    check(current.baseline && typeof action.checked === 'boolean', 'Item de implementação inválido.');
    if (current.revision || settings[checkKey(id)] !== undefined || spec.integration) return conflict;
  } else if (action.revision !== current.revision) return conflict;

  const patch = validatePatch(legacy ? { status: action.checked ? doneStatus : statuses[0] } : action.changes, current, members);
  const note = action.note ?? '';
  check(typeof note === 'string' && note.length <= 3000, 'A nota pode ter até 3.000 caracteres.');

  const changes = {};
  for (const [key, value] of Object.entries(patch)) {
    if (JSON.stringify(value) !== JSON.stringify(current[key])) changes[key] = [current[key], value];
  }
  if (!Object.keys(changes).length && !note.trim()) return { ok: true, revision: current.revision };

  const updated = { ...current, ...patch };
  const needs = [...spec.needs, ...updated.extra];
  const pending = needs.filter((dep) => !plan.done.has(dep));
  const advancing = !!changes.status && [statuses[1], statuses[3], doneStatus].includes(updated.status);
  if (advancing || (changes.stage && updated.stage !== stages[0]))
    check(updated.approval === approvals[1], 'A liderança precisa autorizar esta tarefa em Gestão antes de avançar.');
  if (changes.status && updated.status === statuses[0] && current.status === doneStatus) {
    updated.approval = patch.approval = approvals[0];
    if (current.approval !== approvals[0]) changes.approval = [current.approval, approvals[0]];
    else delete changes.approval;
  }
  if (advancing) check(!pending.length, 'Conclua as dependências antes de avançar.');
  if (updated.status === statuses[2]) check(updated.reason && updated.resolver, 'Informe o motivo e quem pode desbloquear a tarefa.');

  const reviewing = [statuses[3], doneStatus].includes(updated.status);
  const verifying =
    reviewing && (advancing || changes.tested || changes.environment || changes.evidence || changes.observed || changes.expected);
  if (!legacy && verifying) {
    check(
      updated.expected && updated.observed && updated.tested && updated.environment && updated.evidence,
      'Registre ambiente, data, resultado esperado, observado e evidência em Teste e aceite.'
    );
    if (updated.status === statuses[3]) check(updated.reviewer, 'Atribua a validação a uma liderança.');
  }
  if (spec.integration && updated.stage !== stages[0]) {
    check(updated.evidence && updated.tested && updated.observed, 'Inclua a data, o resultado e a evidência da integração.');
    check(
      updated.environment === (updated.stage === stages[3] ? 'Produção' : 'Teste'),
      'O ambiente deve corresponder ao estado da integração.'
    );
    if (changes.stage) check(!pending.length, 'Resolva as dependências antes de registrar a integração.');
  }
  if (spec.integration && id !== 'mp-check' && advancing && updated.status === doneStatus)
    check(
      stages.indexOf(updated.stage) >= 2,
      'Para concluir esta integração, comprove a validação em teste ou a ativação em produção.'
    );

  const key = planKey(id);
  const previous = JSON.parse(settings[key] || '{}');
  const revision = current.revision + 1;
  const stamp = crypto.randomUUID();
  const state = JSON.stringify({ revision, stamp, baseline: current.baseline, values: { ...previous.values, ...patch } });

  if (changes.extra) {
    const all = progress({ ...settings, [key]: state }, members).byId;
    const visited = new Set();
    function traverse(need) {
      check(need !== id, 'Essa dependência criaria um ciclo entre tarefas.');
      if (visited.has(need)) return;
      visited.add(need);
      all[need].needs.forEach(traverse);
    }
    needs.forEach(traverse);
  }

  const event = JSON.stringify({
    revision,
    by: user.name,
    at: new Date().toISOString(),
    changes,
    note: note.trim(),
  });

  const guards = [key, checkKey(id)];
  if (changes.extra) guards.push(graphKey);
  if (advancing || changes.stage) for (const dep of needs) guards.push(planKey(dep), checkKey(dep));
  const guardKeys = guards;
  const guardValues = guards.map((k) => settings[k] ?? null);
  const leaderEmails = [...new Set([user.email, ...['executor', 'reviewer', 'resolver'].filter((k) => patch[k]).map((k) => patch[k])])];

  const { data: changed, error } = await db.rpc('crm_save_plan_tx', {
    p_key: key,
    p_state: state,
    p_guard_keys: guardKeys,
    p_guard_values: guardValues,
    p_leader_emails: leaderEmails,
    p_history_key: historyKey(id) + String(revision).padStart(10, '0'),
    p_history_value: event,
    p_check_key: current.baseline && changes.status ? checkKey(id) : null,
    p_check_value: current.baseline && changes.status ? (updated.status === doneStatus ? '1' : '0') : null,
    p_graph_key: changes.extra ? graphKey : null,
    p_graph_value: changes.extra ? stamp : null,
  });

  if (error) throw new Error('Conflito ao salvar o plano. Atualize e tente novamente.');
  return changed ? { ok: true, revision } : conflict;
}
