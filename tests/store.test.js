/* Run: node tests/store.test.js  - adaptive rules, spaced review, points, statistics, refresh, parent reset. */
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => delete mem[k] };
['math', 'validator', 'working', 'curriculum', 'templates-a', 'templates-b', 'generator', 'i18n', 'store', 'tutor'].forEach(f => require('../js/' + f + '.js'));
const A = require('assert'), s = MQ.store; let T = new Date(2027, 0, 11, 12).getTime(); MQ.clock = () => T; const D = n => { T += n * 864e5; };
const right = q => q.type === 'choice' || q.type === 'claim' ? q.a : q.type === 'coord' ? `(${q.a[0]}, ${q.a[1]})` : q.type === 'time' ? `${Math.floor(q.a / 60)}:${String(q.a % 60).padStart(2, '0')}` : q.form === 'mixed' ? MQ.text.plain(MQ.math.mixedText(MQ.math.from(q.a)), 'en') : String(q.a);
const wrong = q => q.type === 'choice' || q.type === 'claim' ? (q.a + 1) % q.choices.length : q.type === 'coord' ? '(19, 19)' : q.type === 'time' ? '03:03' : q.type === 'text' ? (q.alpha === '01' ? '1111111' : 'MMM') : q.type === 'expr' ? `99${q.vr}+98` : '98765';
const why = 'because I tried it';
const ans = (ok, sec = 20) => { s.tick(sec); const r = s.submit(ok ? right(s.item().q) : wrong(s.item().q), why); A(ok ? r.status === 'correct' : r.status === 'wrong', JSON.stringify([r, s.item().q])); return r; };
const run = (topic, pattern, sec) => { s.start({ mode: 'topic', topic, n: pattern.length }); const mv = []; for (const c of pattern) { const r = ans(c === '1', sec); if (r.move) mv.push(r.move); if (c === '0') s.reveal(); s.next(); } return mv; };
let ok = 0; const t = (n, f) => { s._reset(); f(); ok++; console.log('ok  ' + n); };

t('starts at level 2', () => A.strictEqual(s.top('frac').lvl, 2));
t('one or five right answers do not change level', () => { run('frac', '11111'); A.strictEqual(s.top('frac').lvl, 2); });
t('90-100 % over enough questions moves up, only in that topic', () => { A.deepStrictEqual(run('frac', '111111'), ['up']); A.strictEqual(s.top('frac').lvl, 3); A.strictEqual(s.top('ops').lvl, 2); });
t('70-89 % keeps the level', () => { run('ops', '1101101101'); A.strictEqual(s.top('ops').lvl, 2); A(!s.top('ops').guided); });
t('50-69 % gives guided practice at the same level', () => { run('ops', '1010101101'); A.strictEqual(s.top('ops').lvl, 2); A(s.top('ops').guided); s.start({ mode: 'topic', topic: 'ops' }); A.strictEqual(s.item().hints, 1); });
t('below 50 % moves down and turns on guided practice', () => { A.deepStrictEqual(run('ops', '00100'), ['down']); A.strictEqual(s.top('ops').lvl, 1); A(s.top('ops').guided); });
t('never below level 1', () => { run('ops', '000000000000'); A.strictEqual(s.top('ops').lvl, 1); });
t('very fast answers do not move the level up', () => { run('ops', '1111111111', 0.5); A.strictEqual(s.top('ops').lvl, 2); });
t('second tries do not count as evidence', () => { s.start({ mode: 'topic', topic: 'ops', n: 8 }); for (let i = 0; i < 4; i++) { ans(false); ans(true); s.next(); } A.strictEqual(s.evidence('ops').filter(h => h.sc).length, 0); });
t('points only once per question, also after refresh', () => {
  s.start({ mode: 'topic', topic: 'ops' }); ans(true); const p = s.S.points; A(p > 0);
  A.strictEqual(s.submit(right(s.item().q)).status, 'done'); A.strictEqual(s.S.points, p);
  s.load(); A.strictEqual(s.submit(right(s.item().q)).status, 'done'); A.strictEqual(s.S.points, p); A.strictEqual(s.S.hist.length, 1);
});
t('same wrong answer twice is one attempt', () => { s.start({ mode: 'topic', topic: 'ops' }); ans(false); A.strictEqual(s.submit(wrong(s.item().q)).status, 'repeat'); A.strictEqual(s.item().tries.length, 1); });
t('empty and invalid input is not an attempt', () => { s.start({ mode: 'topic', topic: 'ops' }); s.item().q.type = 'number'; A.strictEqual(s.submit('').status, 'empty'); A.strictEqual(s.submit('1/0').status, 'invalid'); A.strictEqual(s.S.hist.length, 0); });
t('explanation is locked before the first try and gives no points after', () => { s.start({ mode: 'topic', topic: 'ops' }); A.strictEqual(s.reveal(), false); ans(false); A(s.reveal()); s.submit(right(s.item().q)); A.strictEqual(s.S.points, 0); A.strictEqual(s.S.hist[0].ok, 0); });
t('spaced review after 1, 3 and 7 days', () => {
  s.start({ mode: 'topic', topic: 'ops', n: 1 }); ans(false); const m = s.S.mist[0]; A.strictEqual(m.due, '2027-01-12'); s.next();
  const rev = () => { s.start({ mode: 'review', plan: [{ top: 'ops', mis: m.id }] }); ans(true); s.next(); };
  rev(); A.strictEqual(m.stage, 0, 'early retry does not count'); D(1); A.strictEqual(s.dueMistakes().length, 1); rev(); A.strictEqual(m.stage, 1); A.strictEqual(m.due, '2027-01-15'); D(3); rev(); A.strictEqual(m.due, '2027-01-22'); D(7); rev(); A.strictEqual(m.stage, 3); A.strictEqual(s.dueMistakes().length, 0);
  A.strictEqual(m.tries.filter(x => x.ok).length, 4);
});
t('a wrong review starts over', () => { s.start({ mode: 'topic', topic: 'ops', n: 1 }); ans(false); const m = s.S.mist[0]; D(1); s.start({ mode: 'review', plan: [{ top: 'ops', mis: m.id }] }); ans(true); D(3); s.start({ mode: 'review', plan: [{ top: 'ops', mis: m.id }] }); ans(false); A.strictEqual(m.stage, 0); A.strictEqual(s.S.mist.length, 1); });
t('statistics match stored answers', () => { run('ops', '1101'); run('area', '10'); const x = s.stats.total(); A.strictEqual(x.n, 6); A.strictEqual(x.ok, 4); A.strictEqual(x.days, 1); A.strictEqual(s.stats.domain('geo').acc, 0.5); A.strictEqual(s.stats.topic('ops').acc, 0.75); A.strictEqual(x.sec, 120); });
t('streak counts days and survives until tomorrow', () => { for (let i = 0; i < 7; i++) { run('ops', '1'); D(1); } A.strictEqual(s.streak(), 7); A(s.S.badges.streak7); D(1); A.strictEqual(s.streak(), 0); A.strictEqual(s.bestStreak(), 7); });
t('daily 10 mixed, weekly 20 over all domains, olympiad 5 at level 5', () => {
  const go = mode => { s.start({ mode }); while (!s.S.session.done) { ans(true); s.next(); } return s.S.session.items.map(x => x.q); };
  const a = go('daily'); A.strictEqual(a.length, 10); A(new Set(a.map(q => q.domain)).size === 6); const p = s.S.points; go('daily'); A(s.S.session.bonus === undefined, 'bonus once a day');
  const b = go('weekly'); A.strictEqual(b.length, 20); A.strictEqual(new Set(b.map(q => q.domain)).size, 6); A.strictEqual(new Set(b.map(q => q.sig)).size, 20);
  const c = go('olympiad'); A.strictEqual(c.length, 5); A(c.every(q => q.level === 5)); A(s.S.badges.olympiad);
});
t('no repeats in 40 topic questions', () => { const g = []; for (let i = 0; i < 4; i++) { s.start({ mode: 'topic', topic: 'ops', level: 2 }); while (!s.S.session.done) { g.push(s.item().q.sig); ans(true); s.next(); } } A.strictEqual(new Set(g).size, 40); });
t('backup and restore, reset by parent, PIN kept', () => { s.parent.set('1234'); run('ops', '11'); const b = s.backup(); A(!b.includes('"pin"')); s.reset('all'); A.strictEqual(s.S.hist.length, 0); A(s.parent.ok('1234') && !s.parent.ok('0000')); A(s.restore(b)); A.strictEqual(s.S.hist.length, 2); A.strictEqual(s.restore('{"x":1}'), false); A.strictEqual(s.restore('nope'), false); });
t('two devices join without losing or doubling anything', () => {
  const use = (d, st) => { mem['mathquest.dev'] = d; mem['mathquest.v1'] = st; s.load(); }, rows = () => JSON.parse(JSON.stringify([s.S.hist, s.S.mist]));
  run('ops', '110'); let cloud = JSON.parse(JSON.stringify(s.sync.state({}))); const [h0, m0] = rows(), a = mem['mathquest.v1'], da = mem['mathquest.dev'], p0 = s.S.points;
  use('devB', JSON.stringify(s.fresh())); s.sync.hist(h0); s.sync.mist(m0); cloud = JSON.parse(JSON.stringify(s.sync.state(cloud))); A.strictEqual(s.S.points, p0); A.strictEqual(s.S.hist.length, 3); D(1); run('area', '11'); cloud = JSON.parse(JSON.stringify(s.sync.state(cloud))); const pB = s.S.points, [h1, m1] = rows();
  use(da, a); run('frac', '1'); const pA = s.S.points - p0; for (let i = 0; i < 2; i++) { s.sync.hist(h1); s.sync.mist(m1); cloud = JSON.parse(JSON.stringify(s.sync.state(cloud))); }
  A.strictEqual(s.S.hist.length, 6); A.strictEqual(s.S.mist.length, 1); A.strictEqual(s.S.points, pB + pA);
});
t('progress saved by version 1 still opens', () => {
  run('ops', '111111'); const o = JSON.parse(mem['mathquest.v1']); delete o.dc; delete o.cloud; o.hist.forEach(h => delete h.u); o.topics.ops = { lvl: 3, since: o.hist[5].id, guided: false }; mem['mathquest.v1'] = JSON.stringify(o); s.load(); A.strictEqual(s.S.hist.length, 6); A.strictEqual(s.top('ops').lvl, 3); A.strictEqual(s.evidence('ops').length, 0); A.strictEqual(new Set(s.S.hist.map(h => h.u)).size, 6);
});
t('English and Swedish have the same texts', () => { const e = Object.keys(MQ.I18N.en), v = Object.keys(MQ.I18N.sv); A.deepStrictEqual(e.filter(k => !v.includes(k)), []); A.deepStrictEqual(v.filter(k => !e.includes(k)), []); });
(async () => { s._reset(); for (const tp of MQ.TOPICS) { s.start({ mode: 'topic', topic: tp.id }); const q = s.item().q; for (const i of ['explain', 'hint', 'example', 'simple', 'why']) { const r = await MQ.tutor.ask(i, { question: q, hints: 1, lastTry: { raw: wrong(q), ok: false } }); A(r.parts.length && r.source === 'rules'); const r2 = await MQ.tutor.ask(i, { topic: tp.id }); A(r2.parts.length); } } console.log('ok  tutor answers every intent for every topic'); await A.rejects(MQ.tutor.providers.ClaudeTutorProvider.ask()); console.log(`${ok + 1} groups passed`); })();
