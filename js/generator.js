/* MathQuest · question generator. Fills validated templates with random numbers and adds curriculum data. */
(() => {
  const rng = seed => {
    let a = seed >>> 0;
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const r = { f, i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), pick: a => a[Math.floor(f() * a.length)] };
    r.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r.i(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return r;
  };
  const newSeed = () => Math.floor(Math.random() * 2 ** 31);
  const byId = id => MQ.TEMPLATES.find(t => t.id === id);
  const build = (tpl, lv, seed) => {
    let q, s = seed;
    for (let k = 0; k < 20; k++, s = s + 7919 >>> 0) { q = tpl.fn(rng(s), lv); if (!q.redo) break; }
    delete q.redo;
    const t = MQ.topic(tpl.top);
    return { v: 1, tpl: tpl.id, seed: s, topic: t.id, domain: t.dom, level: lv, traps: [], ...q, sig: tpl.id + '|' + MQ.text.pick(q.p, 'en') + (q.vis ? JSON.stringify(q.vis) : '') };
  };
  const levelsFor = topic => [...new Set(MQ.TEMPLATES.filter(t => t.top === topic).flatMap(t => t.lv))].sort();
  /* opts: {topic, level, avoid:Set, oly, tpl} */
  const generate = ({ topic, level, avoid = new Set(), oly, tpl, lastTpl = [] }) => {
    let pool = MQ.TEMPLATES.filter(t => tpl ? t.id === tpl : (!topic || t.top === topic) && t.lv.includes(level) && (!oly || t.oly));
    if (!pool.length) pool = MQ.TEMPLATES.filter(t => t.top === topic && t.lv.includes(level));
    const fresh = pool.filter(t => !lastTpl.includes(t.id)); if (fresh.length) pool = fresh;
    const r = rng(newSeed()); let q;
    for (let k = 0; k < 40; k++) { q = build(r.pick(pool), level, newSeed()); if (!avoid.has(q.sig)) break; }
    return q;
  };
  MQ.generator = { rng, build, generate, levelsFor, byId, newSeed };
})();
