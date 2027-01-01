/* Run: node tests/engine.test.js  - checks every template many times and every answer rule. */
['math', 'validator', 'working', 'curriculum', 'templates-a', 'templates-b', 'generator'].forEach(f => require('../js/' + f + '.js'));
const A = require('assert'), M = MQ.math, V = MQ.validator, G = MQ.generator;
let n = 0, fails = {};
const bad = (q, why) => { (fails[q.tpl + ' L' + q.level + ': ' + why] ||= []).push(MQ.text.plain(q.p, 'en') + ' => ' + q.a); };
const right = q => q.type === 'choice' || q.type === 'claim' ? q.a : q.type === 'coord' ? `(${q.a[0]}, ${q.a[1]})` : q.type === 'time' ? `${Math.floor(q.a / 60)}:${String(q.a % 60).padStart(2, '0')}` : q.form === 'mixed' ? MQ.text.plain(M.mixedText(M.from(q.a)), 'en') : String(q.a);
for (const t of MQ.TEMPLATES) for (const lv of t.lv) for (let s = 1; s <= 300; s++) {
  const q = G.build(t, lv, s * 977); n++;
  for (const f of ['p', 'h', 's', 'a', 'type', 'topic', 'domain', 'level']) if (q[f] == null) bad(q, 'missing ' + f);
  const all = [q.p, q.h, ...q.s, ...(q.choices || []).flatMap(c => [c.t, c.why].filter(Boolean)), ...q.traps.map(x => [x[1], x[2]])];
  for (const x of all) for (const l of ['en', 'sv']) { const p = MQ.text.plain(x, l); if (/NaN|undefined|Infinity|null|#|[{}]|\d\.\d{5}/.test(p)) bad(q, 'text ' + p); }
  for (const x of all) if (Array.isArray(x) && x.length !== 2) bad(q, 'not bilingual');
  if (q.choices) { const c = q.choices.map(c => MQ.text.plain(c.t, 'en')); if (new Set(c).size !== c.length) bad(q, 'duplicate choices ' + c); if (!(q.a >= 0 && q.a < c.length)) bad(q, 'choice index'); }
  const c = V.check(q, right(q), 'because I tested it'); if (c.status !== 'correct') bad(q, 'own answer not accepted ' + right(q) + ' ' + JSON.stringify(c));
  if (/number|decimal/.test(q.type)) { const sv = String(q.a).replace('.', ','); if (V.check(q, sv).status !== 'correct') bad(q, 'swedish comma ' + sv); if (V.check(q, String(+(M.num(M.from(q.a)) + 1).toFixed(6))).status !== 'wrong') bad(q, 'wrong accepted'); }
  for (const x of q.traps) { const v = V.check(q, String(x[0])); if (v.status === 'wrong' && !V.diagnose(q, v)) bad(q, 'trap silent ' + x[0]); }
  // every worked step with an equation must be true
  q.s.forEach(st => { const p = MQ.text.plain(st, 'en'); if (!Array.isArray(st) && p.includes('=')) { const r = MQ.working.readLine(p, { type: 'x' }); if (!r) bad(q, 'step unreadable ' + p); else if (!r.ok || r.chain) bad(q, 'step false ' + p); } });
  // last numeric step ends at the answer for number questions
  if (/number|decimal/.test(q.type)) { const ms = MQ.working.milestones({ steps: q.s }), txt = MQ.text.plain(q.s[q.s.length - 1], 'en').replace(/[\u00a0]/g, '').replace(/−/g, '-'); if (!ms.some(m => M.eq(m, M.from(q.a))) && !txt.includes(String(q.a))) bad(q, 'solution does not reach answer'); }
  if (typeof q.a === 'number' && /number|decimal/.test(q.type) && q.a < 0 && q.domain !== 'num') bad(q, 'negative answer');
  if (q.type === 'number' && !Number.isInteger(q.a)) bad(q, 'non-integer');
}
for (const t of MQ.TOPICS) for (let l = 1; l <= 5; l++) if (!MQ.TEMPLATES.some(x => x.top === t.id && x.lv.includes(l))) (fails['coverage ' + t.id + ' L' + l] ||= []).push('');

const Q = o => ({ steps: [], s: [], traps: [], ...o }), is = (q, raw, st, code) => { const r = V.check(Q(q), raw); A.strictEqual(r.status, st, `${JSON.stringify(q)} "${raw}" -> ${JSON.stringify(r)}`); if (code) A.strictEqual(r.code, code, raw); n++; };
const num = { type: 'number', a: 12 }, fr = { type: 'fraction', a: '3/4' }, de = { type: 'decimal', a: 2.5 };
is(num, '', 'empty'); is(num, '   ', 'empty'); is(num, 'abc', 'invalid'); is(num, '12', 'correct'); is(num, '12.0', 'correct'); is(num, ' 12 ', 'correct'); is(num, '-12', 'wrong'); is(num, '24/2', 'form', 'single'); is(num, '3*4', 'form', 'single'); is(num, '5/0', 'invalid', 'div0'); is(num, '12 apples', 'correct'); is(num, '9'.repeat(30), 'invalid', 'big'); is(num, 'alert(1)', 'invalid'); is(num, '12+', 'invalid');
is(fr, '3/4', 'correct'); is(fr, '6/8', 'correct'); is(fr, '75/100', 'correct'); is(fr, '0.75', 'correct'); is(fr, '0,75', 'correct'); is(fr, '75%', 'correct'); is(fr, '4/3', 'wrong'); is(fr, '3/0', 'invalid', 'div0'); is(fr, '-3/-4', 'correct');
is({ ...fr, form: 'simplest' }, '6/8', 'form', 'simplify'); is({ ...fr, form: 'simplest' }, '3/4', 'correct');
is({ type: 'fraction', a: '7/4', form: 'mixed' }, '1 3/4', 'correct'); is({ type: 'fraction', a: '7/4', form: 'mixed' }, '7/4', 'form', 'mixed'); is({ type: 'fraction', a: '7/4' }, '1 3/4', 'correct'); is({ type: 'fraction', a: '1/3' }, '0.33', 'form', 'exact');
is(de, '2,5', 'correct'); is(de, '2.50', 'correct'); is(de, '5/2', 'form', 'decimal'); is({ type: 'number', a: -7 }, '−7', 'correct'); is({ type: 'number', a: 12500 }, '12 500', 'correct'); is({ type: 'number', a: 1250 }, '1,250', 'correct');
is({ type: 'decimal', a: 250, unit: 'cm' }, '2.5 m', 'correct'); is({ type: 'decimal', a: 250, unit: 'cm' }, '250 cm', 'correct'); is({ type: 'decimal', a: 250, unit: 'cm', form: 'unit' }, '2.5 m', 'form', 'unit'); is({ type: 'decimal', a: 250, unit: 'cm' }, '250 kg', 'form', 'unitOther'); is({ type: 'number', a: 80, unit: 'min' }, '1 h 20 min', 'correct'); is({ type: 'number', a: 24, unit: 'cm²' }, '24 cm2', 'correct'); is({ type: 'number', a: 25, unit: '%' }, '25 %', 'correct'); is({ type: 'number', a: -3, unit: '°C' }, '-3°C', 'correct'); is({ type: 'number', a: 40, unit: 'kr' }, '40 kr', 'correct');
const ex = { type: 'expr', vr: 'x', a: '4*x+10' }; is(ex, '4x+10', 'correct'); is(ex, '10 + 4*x', 'correct'); is(ex, '2(2x+5)', 'correct'); is(ex, 'x+x+x+x+10', 'correct'); is(ex, '4x-10', 'wrong'); is(ex, '50', 'form', 'needVar'); is({ ...ex, form: 'simple' }, '3x+x+10', 'form', 'simplifyExpr'); is(ex, '4x/0', 'invalid', 'div0');
is({ type: 'time', a: 875 }, '14:35', 'correct'); is({ type: 'time', a: 875 }, '14.35', 'correct'); is({ type: 'time', a: 875 }, '2:35 pm', 'correct'); is({ type: 'time', a: 875 }, '25:10', 'invalid', 'time');
is({ type: 'coord', a: [3, -2] }, '(3, -2)', 'correct'); is({ type: 'coord', a: [3, -2] }, '3;-2', 'correct'); is({ type: 'coord', a: [3, -2] }, '(-2, 3)', 'wrong'); is({ type: 'coord', a: [3, -2] }, '3', 'invalid', 'coord');
is({ type: 'text', alpha: 'IVXLCDM', a: 'XIV' }, 'xiv', 'correct'); is({ type: 'text', alpha: 'IVXLCDM', a: 'XIV' }, '14', 'invalid', 'roman');
// working
const w = (q, t, ok) => MQ.working.analyse({ type: 'number', traps: [], ...q, steps: q.s }, t, ok), mq = { a: 120, s: ['24 × 4 = 96', '96 + 24 = 120'] };
let r = w(mq, '24*4=96\n96+24=120', true); A(r.solid && r.dims.strategy === 'good' && r.reachedAnswer);
r = w(mq, '24 x 4 = 86\n86 + 24 = 110', false); A.strictEqual(r.errors.length, 1); A.strictEqual(r.errors[0].step, 1); A.strictEqual(r.errors[0].op, 'mul'); A(r.methodRightCalcWrong);
r = w(mq, 'I guessed', false); A.strictEqual(r.checked, 0); A.strictEqual(r.dims.method, null);
r = w(mq, '24*4=96+24=120', true); A(r.chain && !r.errors.length);
r = w({ a: 4, vr: 'x', x: 4, s: ['17 − 5 = 12', '12 ÷ 3 = 4'] }, '3x + 5 = 17\n3x = 12\nx = 4', true); A.strictEqual(r.errors.length, 0); A.strictEqual(r.checked, 3);
r = w({ a: 4, vr: 'x', x: 4, s: ['17 − 5 = 12', '12 ÷ 3 = 4'] }, '3x = 22', false); A.strictEqual(r.errors.length, 1);
r = w(mq, '24 kr * 4 = 96 kr', false); A(!r.errors.length && r.checked === 1); r = w(mq, '5/0 = 3', false); A(r.errors[0].div0);
n += 9;
const k = Object.keys(fails); k.forEach(x => console.log(fails[x].length, x, '|', fails[x][0])); console.log(`${MQ.TEMPLATES.length} templates, ${n} checks, ${k.length} problem types`); process.exit(k.length ? 1 : 0);
