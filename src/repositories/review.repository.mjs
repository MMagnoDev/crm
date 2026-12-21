import { check } from '@/domain/commercial.mjs';
import { meetings, penalties } from '@/domain/reviews.mjs';

const ruleKey = 'internalMeet.';
const monthOK = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

function field(s, max, required = false) {
  check(typeof s === 'string' && s.length <= max && (!required || s.trim()), 'Confira os campos e os limites de texto.');
  return s.trim();
}

function link(value) {
  const s = field(value, 1500);
  if (!s) return '';
  let u;
  try {
    u = new URL(s);
  } catch {
    throw new Error('Use um link do Google Drive ou Documentos.');
  }
  check(
    u.protocol === 'https:' && ['drive.google.com', 'docs.google.com'].includes(u.hostname) && !u.username && !u.password,
    'Use um link do Google Drive ou Documentos.'
  );
  return u.href;
}

async function get(db, key) {
  const { data, error } = await db
    .from('settings')
    .select('value')
    .eq('id', ruleKey + key)
    .maybeSingle();
  if (error) throw new Error('Falha ao consultar os dados da reunião.');
  return data?.value || null;
}

export async function saveReview(db, u, a) {
  check(u.role === 'Liderança', 'Apenas a liderança pode registrar testes.');
  let key, data, guard = null, guardKey = null;

  if (a.action === 'meetingWeights') {
    check(
      monthOK(a.month) && [a.quality, a.conversion].every((v) => Number.isInteger(v) && v >= 0 && v <= 100) && a.quality + a.conversion === 100,
      'Os dois pesos devem somar 100%.'
    );
    key = 'weights.' + a.month;
    data = { quality: a.quality, conversion: a.conversion };
  } else if (a.action === 'meetingScript') {
    check(Array.isArray(a.items) && a.items.length > 0 && a.items.length <= 30, 'Informe de 1 a 30 etapas.');
    const items = a.items.map((i) => {
      check(typeof i.mandatory === 'boolean' && Object.hasOwn(penalties, i.penalty), 'Regra inválida.');
      return { label: field(i.label, 160, true), mandatory: i.mandatory, penalty: i.penalty };
    });
    check(new Set(items.map((i) => i.label.toLowerCase())).size === items.length, 'Revise as etapas repetidas.');
    key = 'script';
    data = { items };
  } else {
    const { data: record, error } = await db
      .from('records')
      .select('body')
      .eq('id', String(a.id || ''))
      .maybeSingle();
    if (error) throw new Error('Falha ao consultar a oportunidade.');
    const body = record ? (typeof record.body === 'string' ? JSON.parse(record.body) : record.body) : null;
    const match = body && meetings([body]).find((x) => x.key === a.key);
    check(match?.m.status === 'Realizada', 'Selecione uma reunião realizada.');

    if (a.action === 'meetingMaterial') {
      key = 'material.' + match.key;
      data = { video: link(a.video), transcript: link(a.transcript), summary: field(a.summary, 4000) };
      check(data.video || data.transcript || data.summary, 'Informe pelo menos um material.');
    } else {
      check(a.action === 'meetingSimulation', 'Operação indisponível.');
      guardKey = ruleKey + 'script';
      guard = await get(db, 'script');
      const script = guard ? JSON.parse(guard) : null;
      check(script && script.version === a.scriptVersion && a.scores?.length === script.items.length, 'Confira a versão do roteiro e as notas.');
      let cap = 10;
      let alert = false;
      const items = script.items.map((rule, i) => {
        const input = a.scores[i];
        const missed = rule.mandatory && input.missed === true;
        const score = missed ? 0 : input.score;
        check(typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 10, 'Use notas de 0 a 10.');
        if (missed && rule.penalty === 'limit') cap = 7;
        if (missed && rule.penalty === 'alert') alert = true;
        return { ...rule, missed, score, evidence: field(input.evidence, 800, true) };
      });
      key = 'private.' + match.key;
      const grade = Math.min(cap, items.reduce((sum, i) => sum + i.score, 0) / items.length);
      data = { items, grade, alert, feedback: field(a.feedback, 3000, true), seller: match.m.closer, scriptVersion: script.version };
    }
  }

  const old = await get(db, key);
  check((old ? JSON.parse(old).version : 0) === a.version, 'Este registro mudou. Atualize a tela antes de salvar.');
  const value = JSON.stringify({ ...data, version: a.version + 1 });

  const { data: changed, error } = await db.rpc('crm_save_review_cas', {
    p_key: ruleKey + key,
    p_value: value,
    p_expected: old,
    p_guard_key: guardKey,
    p_guard_value: guard,
  });
  if (error) throw new Error('Falha ao salvar a avaliação.');
  check(changed, 'Registro atualizado por outra pessoa. Recarregue a tela.');
  return { ok: true };
}

export function rank(deals, results, month, weights) {
  const people = new Map();
  for (const { m, key } of meetings(deals)) {
    const review = results[key];
    if (m.status !== 'Realizada' || !m.at.startsWith(month) || !review || review.seller !== m.closer) continue;
    if (!people.has(m.closer)) people.set(m.closer, []);
    people.get(m.closer).push(review.grade);
  }
  const sorted = [];
  for (const [email, grades] of people) {
    const pool = deals.filter((d) => d.owner === email);
    const wins = pool.filter((d) => d.status === 'Ganha' && d.closed?.startsWith(month)).length;
    const losses = pool.filter((d) => d.status === 'Perdida' && d.lostAt?.startsWith(month)).length;
    if (weights.conversion && !wins && !losses) continue;
    const avg = grades.reduce((s, x) => s + x, 0) / grades.length;
    const points = avg * weights.quality + (10 * wins) / (wins + losses || 1) * weights.conversion;
    sorted.push({ email, points: Math.round(points * 100) });
  }
  sorted.sort((a, b) => b.points - a.points);
  let position = 0;
  return sorted.map(({ email, points }, i) => {
    if (!i || points !== sorted[i - 1].points) position = i + 1;
    return { email, position };
  });
}

export async function meetingData(db, user, deals) {
  const { data: results, error } = await db
    .from('settings')
    .select('id, value')
    .like('id', 'internalMeet.%');
  if (error) throw new Error('Falha ao consultar as reuniões.');

  const lead = user.role === 'Liderança';
  const all = {};
  const data = { reviews: {}, materials: {}, weights: {}, ranking: {} };
  for (const row of results || []) {
    const key = row.id.slice(ruleKey.length);
    if (key === 'reviewersAdded') continue;
    const v = JSON.parse(row.value);
    if (key === 'script' && lead) data.script = v;
    if (key.startsWith('weights.')) data.weights[key.slice(8)] = v;
    if (key.startsWith('material.')) data.materials[key.slice(9)] = v;
    if (key.startsWith('private.')) {
      all[key.slice(8)] = v;
      if (lead || v.seller === user.email) data.reviews[key.slice(8)] = v;
    }
  }
  for (const [month, weights] of Object.entries(data.weights)) data.ranking[month] = rank(deals, all, month, weights);
  return data;
}
