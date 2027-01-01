/* MathQuest · progress store, adaptive engine, spaced review, points and badges.
   Everything is saved in this browser (localStorage). js/cloud.js copies it to the
   shared database, but only when a student has signed in. */
(() => {
  const KEY = 'mathquest.v1', DAY = 864e5;
  const now = () => MQ.clock ? MQ.clock() : Date.now();
  const dayOf = (t = now()) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12).getTime()); };
  const fresh = () => ({ v: 1, lang: 'en', nick: '', points: 0, topics: {}, hist: [], mist: [], badges: {}, seen: [], session: null, pin: null, daily: null, weekly: null, count: { work: 0, persist: 0, olympiad: 0, levelUp: 0, reviewed: 0 }, nextId: 1, cloud: null, dc: {} });
  const uid = () => now().toString(36) + Math.random().toString(36).slice(2, 10);
  /* Older saves: give every row a lasting id, and keep level changes as a time, so that devices can be joined. */
  const migrate = o => {
    o.hist.forEach(h => { h.u ||= `L${h.t}-${h.id}`; }); o.mist.forEach(m => { m.u ||= `L${m.day}-${m.id}`; });
    for (const k in o.topics) { const x = o.topics[k]; if (x.at === undefined) { x.at = o.hist.reduce((a, h) => h.id <= (x.since || 0) ? Math.max(a, h.t) : a, 0); x.mod = x.at; delete x.since; } }
    return o;
  };
  const lastT = () => S.hist.length ? S.hist[S.hist.length - 1].t : 0;
  const mark = t => { t.at = lastT(); t.mod = Math.max(now(), (t.mod || 0) + 1); };
  let S = fresh(), persistent = true;
  const storage = () => { try { const s = globalThis.localStorage; s.setItem(KEY + '.t', '1'); s.removeItem(KEY + '.t'); return s; } catch { return null; } };
  const valid = o => o && o.v === 1 && Array.isArray(o.hist) && Array.isArray(o.mist) && o.topics && typeof o.points === 'number';
  const load = () => {
    const st = storage(); persistent = !!st; if (!st) return S;
    try { const o = JSON.parse(st.getItem(KEY)); if (valid(o)) S = migrate({ ...fresh(), ...o, count: { ...fresh().count, ...o.count } }); } catch { /* unreadable: start fresh */ }
    return S;
  };
  const save = quiet => { const st = storage(); persistent = !!st; if (st) try { st.setItem(KEY, JSON.stringify(S)); } catch { persistent = false; } if (!quiet && MQ.cloud) MQ.cloud.poke(); };

  /* ---------- Adaptive engine ---------- */
  const RULES = { start: 2, window: 10, need: 6, needDown: 5, up: 0.9, keep: 0.7, low: 0.5 };
  const top = id => S.topics[id] ||= { lvl: RULES.start, at: 0, mod: 0, guided: false };
  /* Evidence = first answers only, never repeats of the same question. Possible guesses never help to move up. */
  const evidence = id => {
    const t = top(id);
    return S.hist.filter(h => h.top === id && h.t > t.at && !h.rep && (h.sc === 1 ? h.lvl >= t.lvl : h.lvl <= t.lvl)).slice(-RULES.window);
  };
  const accOf = list => list.length ? list.reduce((a, h) => a + h.sc, 0) / list.length : null;
  const adapt = id => {
    const t = top(id), ev = evidence(id), acc = accOf(ev), solid = ev.filter(h => h.sc === 1 && !h.g).length;
    t.guided = ev.length >= RULES.need && acc >= RULES.low && acc < RULES.keep;
    if (ev.length >= RULES.need && acc >= RULES.up && solid >= RULES.need - 1 && t.lvl < 5) { t.lvl++; mark(t); t.guided = false; S.count.levelUp++; return 'up'; }
    if (ev.length >= RULES.needDown && acc < RULES.low) {
      mark(t); t.guided = true;
      if (t.lvl > 1) { t.lvl--; return 'down'; }
    }
    return null;
  };
  /* Mastery 0-100: the level reached plus recent accuracy, held back until there are 6 answers. */
  const mastery = id => {
    const all = S.hist.filter(h => h.top === id && !h.rep); if (!all.length) return null;
    const a = accOf(all.slice(-10)), lv = top(id).lvl;
    return Math.round(Math.min(1, all.length / 6) * ((lv - 1) + a) / 5 * 100);
  };
  const needsPractice = () => MQ.TOPICS.map(t => {
    const list = S.hist.filter(h => h.top === t.id && !h.rep).slice(-10), acc = accOf(list);
    return { t, n: list.length, acc };
  }).filter(x => x.n >= 4 && x.acc < RULES.keep).sort((a, b) => a.acc - b.acc);

  /* ---------- Planning sessions ---------- */
  const shuffle = a => MQ.generator.rng(MQ.generator.newSeed()).shuffle(a);
  const dueMistakes = () => { const d = dayOf(); return S.mist.filter(m => m.stage < 3 && m.due <= d); };
  const spread = (n, weights) => { // round-robin over domains so that every domain is present
    const out = [], by = MQ.DOMAINS.map(d => shuffle(MQ.TOPICS.filter(t => t.dom === d.id)).sort((a, b) => (weights[b.id] || 0) - (weights[a.id] || 0)));
    for (let i = 0; out.length < n; i++) for (const k of shuffle([0, 1, 2, 3, 4, 5])) if (out.length < n) out.push({ top: by[k][i % by[k].length].id });
    return shuffle(out);
  };
  const plan = ({ mode, topic, level, n }) => {
    const w = {}; needsPractice().forEach(x => w[x.t.id] = 2); MQ.TOPICS.forEach(t => { if (!S.hist.some(h => h.top === t.id)) w[t.id] = (w[t.id] || 0) + 1; });
    if (mode === 'daily') { const rv = dueMistakes().slice(0, 3).map(m => ({ top: m.q.topic, mis: m.id })); return shuffle([...rv, ...spread(n - rv.length, w).map(x => ({ ...x, lvl: level }))]); }
    if (mode === 'weekly') return spread(n, w).map(x => ({ ...x, lvl: level }));
    if (mode === 'olympiad') { const tps = shuffle(MQ.TEMPLATES.filter(t => t.oly && t.lv.includes(5))), out = []; for (const t of tps) if (out.length < n && !out.some(o => o.top === t.top)) out.push({ top: t.top, tpl: t.id, lvl: 5 }); return out; }
    return Array.from({ length: n }, () => ({ top: topic, lvl: level }));
  };
  const remember = q => { S.seen.push(q.sig); if (S.seen.length > 400) S.seen.splice(0, S.seen.length - 400); };
  const makeItem = p => {
    const m = p.mis && S.mist.find(x => x.id === p.mis); let q;
    if (m && !p.similar) q = m.stage === 0 || p.same ? m.q : MQ.generator.generate({ tpl: m.q.tpl, level: m.q.level, avoid: new Set(S.seen) });
    else {
      const last = (S.session ? S.session.items : []).filter(x => x.q.topic === p.top).slice(-2).map(x => x.q.tpl);
      const once = S.hist.filter(h => h.top === p.top && /^claim_/.test(h.tpl) && h.day > addDays(dayOf(), -14)).map(h => h.tpl);
      q = MQ.generator.generate({ topic: p.top, level: p.lvl || top(p.top).lvl, avoid: new Set(S.seen), tpl: p.tpl, lastTpl: [...last, ...once] });
    }
    remember(q);
    return { q, mis: m && !p.similar ? m.id : null, same: !!(m && q === m.q), tries: [], hints: top(p.top).guided && !['weekly', 'olympiad'].includes(p.mode) ? 1 : 0, guided: top(p.top).guided, status: 'open', shown: false, sec: 0, work: '', draft: '', why: '', hist: null, award: null };
  };
  const start = o => {
    const n = o.n || { daily: 10, topic: 10, weekly: 20, olympiad: 5 }[o.mode] || 5;
    const p = o.plan || plan({ ...o, n });
    S.session = { mode: o.mode, plan: p.map(x => ({ ...x, mode: o.mode })), items: [], idx: 0, day: dayOf(), done: false, pts0: S.points, moves: [] };
    S.session.items.push(makeItem(S.session.plan[0])); save(); return S.session;
  };
  const item = () => S.session && S.session.items[S.session.idx];
  const next = () => {
    const s = S.session; if (!s) return;
    if (s.idx + 1 >= s.plan.length) { finish(); return; }
    s.idx++; if (!s.items[s.idx]) s.items.push(makeItem(s.plan[s.idx])); save();
  };
  const finish = () => {
    const s = S.session; if (!s || s.done) return; s.done = true;
    const answered = s.items.filter(x => x.hist).length;
    if (s.mode === 'daily' && answered >= s.plan.length && (!S.daily || S.daily.day !== dayOf())) { S.daily = { day: dayOf() }; s.bonus = 20; S.points += 20; }
    if (s.mode === 'weekly' && answered >= s.plan.length) S.weekly = { day: dayOf(), ok: s.items.filter(x => hist(x.hist)?.sc === 1).length, n: answered };
    if (s.mode === 'olympiad' && answered >= s.plan.length) S.count.olympiad++;
    s.badges = [...(s.badges || []), ...checkBadges()]; save();
  };
  const hist = id => S.hist.find(h => h.id === id);

  /* ---------- Recording an answer ----------
     Points are given once per question: item.award is set the first time and never again. */
  const submit = (raw, text) => {
    const it = item(), s = S.session, q = it.q;
    if (it.status === 'solved') return { status: 'done' };
    const res = MQ.validator.check(q, raw, text);
    if (res.status !== 'correct' && res.status !== 'wrong') return res;
    const key = JSON.stringify([res.value, res.exact || null]);
    if (it.tries.some(t => t.key === key) && res.status === 'wrong') return { status: 'repeat' };
    const ok = res.status === 'correct', work = MQ.working.analyse({ ...q, steps: q.s }, it.work, ok), firstTry = !it.tries.length;
    it.tries.push({ key, raw: String(raw).slice(0, 80), ok });
    const quick = it.sec < (q.type === 'choice' ? 4 : 2);
    if (firstTry) {
      const h = { id: S.nextId++, u: uid(), day: dayOf(), t: Math.max(now(), lastT() + 1), top: q.topic, dom: q.domain, lvl: q.level, tpl: q.tpl, sc: ok && !it.shown ? (it.hints > (it.guided ? 1 : 0) ? 0.5 : 1) : 0, ok: ok && !it.shown ? 1 : 0, n: 1, sec: 0, m: s.mode, g: ok && quick ? 1 : 0, rep: it.same ? 1 : 0 };
      S.hist.push(h); it.hist = h.id; if (S.hist.length > 6000) S.hist.shift();
    }
    const h = hist(it.hist); if (h) { h.n = it.tries.length; h.ok = ok && !it.shown ? 1 : h.ok; h.sec = Math.round(it.sec); if (work.solid) h.w = 1; }
    let pts = 0;
    if (ok) {
      it.status = 'solved';
      if (it.award === null) {
        const m = it.mis && S.mist.find(x => x.id === it.mis), paid = m && m.paid === dayOf();
        if (!it.shown && !paid) { pts = it.tries.length === 1 && it.hints <= (it.guided ? 1 : 0) ? 8 + 2 * q.level : it.tries.length === 1 ? 8 : 6; if (work.solid) pts += 5; if (m) { pts += 3; m.paid = dayOf(); } }
        it.award = pts; S.points += pts;
        if (work.solid && !it.shown) S.count.work++;
        if (it.tries.length > 1 && !it.shown) S.count.persist++;
      }
    } else note(it, raw);
    review(it, ok);
    const move = firstTry ? adapt(q.topic) : null; if (move) s.moves.push({ top: q.topic, move, lvl: top(q.topic).lvl });
    const badges = checkBadges(); s.badges = [...(s.badges || []), ...badges];
    save();
    return { ...res, pts, work, move, badges, diag: ok ? null : MQ.validator.diagnose(q, res), ideas: q.type === 'claim' ? MQ.validator.ideas(q, text) : null };
  };
  /* ---------- Mistake notebook and spaced review: 1, 3 and 7 days ---------- */
  const GAP = [1, 3, 7];
  const note = (it, raw) => {
    const q = it.q; let m = S.mist.find(x => x.id === it.mis || x.id === it.noted);
    const shown = q.choices ? q.choices[+raw].t : String(raw).slice(0, 80);
    if (!m) { m = { id: S.nextId++, u: uid(), q, first: shown, last: shown, day: dayOf(), lastDay: dayOf(), tries: [], stage: 0, due: addDays(dayOf(), 1) }; it.noted = m.id; S.mist.push(m); if (S.mist.length > 250) { const i = S.mist.findIndex(x => x.stage === 3); S.mist.splice(i < 0 ? 0 : i, 1); } }
    m.last = shown; m.lastDay = dayOf(); m.tries.push({ d: dayOf(), ok: 0 });
  };
  const review = (it, ok) => {
    const m = S.mist.find(x => x.id === (it.mis || it.noted)); if (!m) return;
    if (ok) m.tries.push({ d: dayOf(), ok: 1 });
    if (!it.mis || it.tries.length > 1) return; // only the first answer in a review counts
    const due = m.due <= dayOf();
    if (!ok) { m.stage = 0; m.due = addDays(dayOf(), 1); }
    else if (due && m.stage < 3 && !it.shown && it.hints <= (it.guided ? 1 : 0)) { m.stage++; S.count.reviewed++; if (m.stage < 3) m.due = addDays(dayOf(), GAP[m.stage]); else m.doneDay = dayOf(); }
    else if (due && m.stage < 3) m.due = addDays(dayOf(), 1);
  };
  const reveal = () => { const it = item(); if (!it || !it.tries.length) return false; if (it.status === 'open') { it.status = 'revealed'; it.shown = true; } save(); return true; };
  const hint = () => { const it = item(); if (it && it.status === 'open' && it.hints < hintsOf(it.q).length) { it.hints++; save(); } };
  /* Two hints: the guiding one, then the first step of the solution if that does not give the answer away. */
  const hintsOf = q => { const out = [q.h], gives = () => { try { return MQ.working.milestones({ steps: [q.s[0]] }).some(m => MQ.math.eq(m, MQ.math.from(q.a))); } catch { return false; } };
    if (q.s.length > 1 && q.type !== 'claim' && !gives()) out.push(q.s[0]); else out.push(MQ.topic(q.topic).ask); return out; };

  /* ---------- Streaks, totals and badges ---------- */
  const days = () => [...new Set(S.hist.map(h => h.day))].sort();
  const streak = () => { const set = new Set(days()); let d = dayOf(), n = 0; if (!set.has(d)) d = addDays(d, -1); while (set.has(d)) { n++; d = addDays(d, -1); } return n; };
  const bestStreak = () => { let b = 0, n = 0, p = null; for (const d of days()) { n = p && addDays(p, 1) === d ? n + 1 : 1; b = Math.max(b, n); p = d; } return b; };
  const okIn = f => S.hist.filter(h => h.ok && !h.rep && f(h)).length;
  const BADGES = [
    ['first10', 'star', ['First 10 questions', 'Första 10 frågorna'], ['Answer 10 questions', 'Svara på 10 frågor'], 10, () => S.hist.length],
    ['streak3', 'flame', ['Three days in a row', 'Tre dagar i rad'], ['Practise three days in a row', 'Öva tre dagar i rad'], 3, bestStreak],
    ['streak7', 'flame', ['Seven-day streak', 'Sju dagar i rad'], ['Practise seven days in a row', 'Öva sju dagar i rad'], 7, bestStreak],
    ['islands', 'sail', ['Island hopper', 'Öluffare'], ['Solve something in all six areas', 'Lös något inom alla sex områden'], 6, () => new Set(S.hist.filter(h => h.ok).map(h => h.dom)).size],
    ['fractions', 'pie', ['Fractions explorer', 'Bråkutforskare'], ['Solve 15 fraction questions', 'Lös 15 frågor om bråk'], 15, () => okIn(h => h.top === 'frac')],
    ['geometry', 'shape', ['Geometry champion', 'Geometrimästare'], ['Solve 25 geometry questions', 'Lös 25 geometrifrågor'], 25, () => okIn(h => h.dom === 'geo')],
    ['solver', 'bulb', ['Problem-solving star', 'Problemlösarstjärna'], ['Solve 15 problem-solving questions', 'Lös 15 problemlösningsuppgifter'], 15, () => okIn(h => h.dom === 'pro')],
    ['mistakes', 'book', ['Mistake master', 'Misstagsmästare'], ['Finish all three reviews of 5 mistakes', 'Klara alla tre repetitioner av 5 misstag'], 5, () => S.mist.filter(m => m.stage === 3).length],
    ['persist', 'hill', ['Never gives up', 'Ger aldrig upp'], ['Solve 10 questions after a wrong try', 'Lös 10 frågor efter ett felaktigt försök'], 10, () => S.count.persist],
    ['thinker', 'pencil', ['Shows the thinking', 'Visar hur du tänker'], ['Write correct working for 10 questions', 'Skriv korrekta uträkningar till 10 frågor'], 10, () => S.count.work],
    ['levelup', 'up', ['New heights', 'Nya höjder'], ['Move up a level in 3 topics', 'Gå upp en nivå 3 gånger'], 3, () => S.count.levelUp],
    ['olympiad', 'cup', ['Brave thinker', 'Modig tänkare'], ['Finish a Math Olympiad challenge', 'Gör klart en matteolympiad'], 1, () => S.count.olympiad]
  ].map(([id, icon, n, how, goal, val]) => ({ id, icon, n, how, goal, val }));
  BADGES[10].how[0] = 'Move up a level 3 times';
  const checkBadges = () => { const got = []; for (const b of BADGES) if (!S.badges[b.id] && b.val() >= b.goal) { S.badges[b.id] = dayOf(); got.push(b.id); } return got; };

  /* ---------- Statistics for the dashboards: only stored answers ---------- */
  const sum = list => { const a = list.filter(h => !h.rep); return { n: list.length, first: list.filter(h => h.sc > 0).length, ok: list.filter(h => h.ok).length, acc: list.length ? list.filter(h => h.sc > 0).length / list.length : null, sec: list.reduce((x, h) => x + h.sec, 0), fair: a.length }; };
  const weekStart = day => { const [y, m, d] = day.split('-').map(Number), w = (new Date(y, m - 1, d, 12).getDay() + 6) % 7; return addDays(day, -w); };
  const stats = {
    total: () => ({ ...sum(S.hist), days: days().length }),
    day: d => sum(S.hist.filter(h => h.day === d)),
    domain: id => sum(S.hist.filter(h => h.dom === id)),
    topic: id => ({ ...sum(S.hist.filter(h => h.top === id)), lvl: top(id).lvl, mastery: mastery(id), guided: top(id).guided }),
    week: ws => Array.from({ length: 7 }, (_, i) => { const d = addDays(ws, i); return { d, ...sum(S.hist.filter(h => h.day === d)) }; }),
    range: (a, b) => sum(S.hist.filter(h => h.day >= a && h.day <= b))
  };
  const level = () => { const u = [...new Set(S.hist.map(h => h.top))]; if (!u.length) return RULES.start; const a = u.map(x => top(x).lvl).sort((x, y) => x - y); return a[Math.floor((a.length - 1) / 2)]; };
  /* Recommendations built from rules, each with the numbers behind it. */
  const recommend = () => {
    const weak = needsPractice().slice(0, 3), never = MQ.TOPICS.filter(t => !S.hist.some(h => h.top === t.id)), due = S.mist.filter(m => m.stage < 3 && m.due <= addDays(dayOf(), 7));
    const ready = MQ.TOPICS.filter(t => { const s = S.hist.filter(h => h.top === t.id && !h.rep).slice(-10); return s.length >= 6 && accOf(s) >= 0.9 && top(t.id).lvl < 5; });
    const tough = {}; S.hist.filter(h => h.day > addDays(dayOf(), -28) && h.n >= 2).forEach(h => tough[h.top] = (tough[h.top] || 0) + 1);
    return { weak, never, due, ready, explain: Object.entries(tough).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ t: MQ.topic(id), n })) };
  };

  /* ---------- Joining devices ----------
     Answers and mistakes are joined row by row. Points and counters are kept per device (S.dc holds the
     other devices), so that two devices that were offline at the same time both count, and nothing counts twice. */
  const device = () => { const st = storage(); let d = st && st.getItem('mathquest.dev'); if (!d) { d = uid(); if (st) st.setItem('mathquest.dev', d); } return d; };
  const COUNTS = Object.keys(fresh().count);
  const own = o => { const x = { points: o.points, count: { ...fresh().count, ...o.count } }; for (const k in o.dc || {}) { x.points -= o.dc[k].points; COUNTS.forEach(c => x.count[c] -= o.dc[k].count[c]); } return x; };
  const maxOf = (a, b) => !a ? b : !b ? a : { points: Math.max(a.points, b.points), count: Object.fromEntries(COUNTS.map(c => [c, Math.max(a.count[c], b.count[c])])) };
  const num = v => Number.isFinite(v) && v >= 0 ? v : 0, isDay = d => /^\d{4}-\d\d-\d\d$/.test(d);
  const cleanDev = d => Object.fromEntries(Object.entries(d || {}).map(([k, v]) => [k, { points: num(v && v.points), count: Object.fromEntries(COUNTS.map(c => [c, num(v && v.count && v.count[c])])) }]));
  const sync = {
    sigH: h => [h.n, h.ok, h.sec, h.w ? 1 : 0].join('|'), sigM: m => [m.tries.length, m.stage, m.due, m.lastDay].join('|'),
    goodM: m => m && m.q && MQ.generator.byId(m.q.tpl) && MQ.topic(m.q.topic) && Array.isArray(m.q.s) && Array.isArray(m.tries) && isDay(m.due) && isDay(m.lastDay) && isDay(m.day) && m.stage >= 0 && m.stage <= 3,
    goodH: h => h && MQ.topic(h.top) && isDay(h.day) && Number.isFinite(h.t) && Number.isFinite(h.sec) && h.lvl >= 1 && h.lvl <= 5,
    hist: rows => {
      const by = new Map(S.hist.map(h => [h.u, h])); let ch = 0;
      for (const r of rows) { const h = by.get(r.u), z = sync.sigH(r); if (!sync.goodH(r)) continue; if (!h) { const x = { ...r, id: S.nextId++, z }; S.hist.push(x); by.set(r.u, x); ch++; } else if (r.n > h.n || (r.n === h.n && (r.sec > h.sec || r.ok > h.ok))) { Object.assign(h, r, { id: h.id, z }); ch++; } else if (sync.sigH(h) === z) h.z = z; }
      if (ch) { S.hist.sort((a, b) => a.t - b.t); if (S.hist.length > 6000) S.hist.splice(0, S.hist.length - 6000); } return ch;
    },
    mist: rows => {
      const by = new Map(S.mist.map(m => [m.u, m])); let ch = 0;
      for (const r of rows) { const m = by.get(r.u); if (!sync.goodM(r)) continue; const z = sync.sigM(r); if (!m) { const x = { ...r, id: S.nextId++, z }; S.mist.push(x); by.set(r.u, x); ch++; } else if (sync.sigM(m) === z) m.z = z; else if (r.tries.length > m.tries.length || (r.tries.length === m.tries.length && r.stage > m.stage)) { Object.assign(m, r, { id: m.id, z }); ch++; } }
      if (ch) { S.mist.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.id - b.id); while (S.mist.length > 250) { const i = S.mist.findIndex(x => x.stage === 3); S.mist.splice(i < 0 ? 0 : i, 1); } } return ch;
    },
    /* Joins the shared state into this device and returns what the database should hold. */
    state: r => {
      const me = device(), dev = cleanDev(r.dev), mine = maxOf(own(S), dev[me]); delete dev[me];
      for (const k in S.dc) dev[k] = maxOf(dev[k], S.dc[k]);
      S.dc = dev; S.points = mine.points; S.count = { ...mine.count }; for (const k in dev) { S.points += dev[k].points; COUNTS.forEach(c => S.count[c] += dev[k].count[c]); }
      for (const k in r.topics || {}) { const a = r.topics[k], b = S.topics[k]; if (MQ.topic(k) && a.lvl >= 1 && a.lvl <= 5 && (!b || num(a.mod) > (b.mod || 0))) S.topics[k] = { lvl: Math.round(a.lvl), at: num(a.at), mod: num(a.mod), guided: !!a.guided }; }
      for (const k in r.badges || {}) if (BADGES.some(b => b.id === k) && isDay(r.badges[k]) && (!S.badges[k] || r.badges[k] < S.badges[k])) S.badges[k] = r.badges[k];
      for (const k of ['daily', 'weekly']) if (r[k] && isDay(r[k].day) && (!S[k] || r[k].day > S[k].day)) S[k] = r[k];
      checkBadges();
      return { topics: S.topics, badges: S.badges, daily: S.daily, weekly: S.weekly, dev: { ...dev, [me]: mine } };
    },
    /* A clean start for another student, or after everything was deleted on another device. */
    clear: cloud => { S = { ...fresh(), lang: S.lang, pin: S.pin, nick: '', cloud }; }
  };

  /* ---------- Parent access: a simple gate, not security ---------- */
  const hash = s => { let h = 5381; for (const c of 'mq' + s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const parent = { has: () => !!S.pin, set: p => { S.pin = hash(p); save(); }, ok: p => S.pin === hash(p), clear: () => { S.pin = null; save(); } };
  const reset = what => { const keep = { lang: S.lang, nick: S.nick, pin: S.pin, cloud: S.cloud && MQ.cloud && MQ.cloud.signedIn() ? { ...S.cloud, reset: true, cur: null } : null }; if (what === 'all') S = { ...fresh(), ...keep }; else { const t = top(what); t.lvl = RULES.start; t.guided = false; mark(t); } save(); };
  const backup = () => { const { pin, session, cloud, ...o } = S; return JSON.stringify({ ...o, did: device() }); };
  const restore = txt => {
    try {
      const o = JSON.parse(txt); if (!valid(o)) return false;
      const okQ = m => m && m.q && MQ.generator.byId(m.q.tpl) && MQ.topic(m.q.topic) && Array.isArray(m.q.s);
      const link = S.cloud && { ...S.cloud, cur: null }; if (o.did && o.did !== device()) { o.dc = { ...o.dc, [o.did]: own(o) }; delete o.dc[device()]; } delete o.did;
      S = migrate({ ...fresh(), ...o, cloud: link, dc: o.dc || {}, lang: o.lang === 'sv' ? 'sv' : 'en', nick: String(o.nick || '').slice(0, 16), pin: S.pin, session: null, hist: o.hist.filter(h => h && MQ.topic(h.top) && /^\d{4}-\d\d-\d\d$/.test(h.day) && isFinite(h.sec) && isFinite(h.lvl)), mist: o.mist.filter(okQ), count: { ...fresh().count, ...o.count } });
      [...S.hist, ...S.mist].forEach(x => delete x.z); S.nextId = Math.max(S.nextId, ...[...S.hist, ...S.mist].map(x => x.id + 1)); save(); return true;
    } catch { return false; }
  };
  const tick = sec => { const it = item(); if (it && !S.session.done && it.sec < 600) { it.sec += sec; const h = it.hist && hist(it.hist); if (h && it.status === 'open') h.sec = Math.round(it.sec); } };

  Object.assign(MQ, { store: { get S() { return S; }, get persistent() { return persistent; }, load, save, start, item, next, finish, submit, reveal, hint, hintsOf, tick, hist, stats, streak, bestStreak, level, mastery, top, evidence, needsPractice, dueMistakes, recommend, parent, reset, backup, restore, sync, BADGES, RULES, dayOf, addDays, weekStart, fresh, _reset: () => { S = fresh(); } } });
})();
