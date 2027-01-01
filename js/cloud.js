/* MathQuest · student sign-in with Google, registration and sync with the Supabase database.
   The app always saves in the browser first. This file copies changes to the database and fetches
   changes from other devices. Without js/config.js filled in, or without sign-in, nothing is sent. */
(() => {
  const st = MQ.store, C = globalThis.MQ_CONFIG || {}, AUTH = 'mathquest.auth', HOST = location.protocol.startsWith('http');
  const on = /^https?:\/\/\S+$/.test(C.supabaseUrl || '') && !!C.supabaseKey && !/^sb_secret_/.test(C.supabaseKey);
  const here = location.origin + location.pathname;
  let db = null, user = null, me = undefined, status = on ? 'load' : 'off', err = '', busy = null, timer = 0, last = 0, listener = () => {};
  const stored = () => { try { return !!localStorage.getItem(AUTH); } catch { return false; } };
  const signedIn = () => on && (!!user || (!db && stored()) || (status === 'offline' && stored()));
  const say = (s, changed) => { status = s; listener(!!changed); };
  const linked = () => !!(signedIn() && st.S.cloud && (me === undefined || (me && me.id === st.S.cloud.child)));
  const must = r => { if (r.error) throw r.error; return r.data; };

  /* ---------- Rows in the database ---------- */
  const toA = (h, c) => ({ student_id: c, uid: h.u, day: h.day, t: h.t, topic: h.top, domain: h.dom, level: h.lvl, template: h.tpl, score: h.sc, solved: !!h.ok, tries: h.n, seconds: Math.round(h.sec), mode: h.m, quick: !!h.g, again: !!h.rep, working: !!h.w });
  const fromA = r => ({ u: r.uid, day: r.day, t: +r.t, top: r.topic, dom: r.domain, lvl: r.level, tpl: r.template, sc: r.score, ok: +r.solved, n: r.tries, sec: r.seconds, m: r.mode, g: +r.quick, rep: +r.again, ...(r.working ? { w: 1 } : {}) });
  const toM = (m, c) => { const { id, z, ...data } = m; return { student_id: c, uid: m.u, topic: m.q.topic, stage: m.stage, due: m.due, data }; };
  const fromM = r => ({ ...r.data, u: r.uid });
  const PAGE = 1000, LAP = 6e4;
  const pull = async (table, child, cur, max) => {
    const out = []; for (let i = 0; i < max; i += PAGE) {
      let q = db.from(table).select('*').eq('student_id', child);
      /* A short overlap makes sure that changes saved at the same moment are never missed. */
      q = cur ? q.gte('updated_at', new Date(Date.parse(cur) - LAP).toISOString()).order('updated_at').order('uid') : q.order(table === 'answers' ? 't' : 'updated_at', { ascending: false }).order('uid');
      const rows = must(await q.range(i, i + PAGE - 1)); out.push(...rows); if (rows.length < PAGE) break;
    } return out;
  };
  const push = async (table, list, to, sig) => {
    for (let i = 0; i < list.length; i += 400) { const part = list.slice(i, i + 400), sent = part.map(sig); must(await db.from(table).upsert(part.map(x => to(x, st.S.cloud.child)), { onConflict: 'student_id,uid' })); part.forEach((x, j) => { x.z = sent[j]; }); }
  };

  /* ---------- One sync round ---------- */
  const MOVED = 'moved';
  const round = async () => {
    let S = st.S; const cl = S.cloud; let changed = 0;
    /* If the saved data was replaced while we waited (restore, delete, other tab), stop and start again. */
    const same = () => { if (st.S !== S) throw MOVED; };
    if (cl.reset) { must(await db.rpc('reset_student', { student: cl.child })); same(); cl.reset = false; cl.epoch = null; st.save(true); }
    const get = async () => must(await db.from('students').select('id,nickname,state,rev,epoch').eq('id', cl.child).maybeSingle());
    let kid = await get(); same();
    if (!kid) { S.cloud = null; me = null; st.save(true); return 1; }
    if (cl.epoch !== null && cl.epoch !== undefined && kid.epoch > cl.epoch) { st.sync.clear({ child: cl.child, epoch: kid.epoch, cur: null, nick: '' }); st.save(true); S = st.S; changed++; }
    S.cloud.epoch = kid.epoch;
    const cur = S.cloud.cur, a = await pull('answers', kid.id, cur, 6000), m = await pull('mistakes', kid.id, cur, 2000); same();
    changed += st.sync.hist(a.map(fromA)) + st.sync.mist(m.map(fromM));
    S.cloud.cur = [...a, ...m].reduce((x, r) => !x || r.updated_at > x ? r.updated_at : x, cur); st.save(true);
    await push('answers', S.hist.filter(h => h.z !== st.sync.sigH(h)), toA, st.sync.sigH); same();
    await push('mistakes', S.mist.filter(x => x.z !== st.sync.sigM(x)), toM, st.sync.sigM); same();
    for (let i = 0; ; i++) {
      const before = JSON.stringify([S.points, S.topics, S.badges]), sent = canon(st.sync.state(kid.state || {}));
      if (S.nick && S.nick !== S.cloud.nick && S.cloud.nick) kid.newNick = S.nick; else if (S.nick !== kid.nickname) { S.nick = kid.nickname; changed++; }
      if (JSON.stringify([S.points, S.topics, S.badges]) !== before) changed++;
      const nickname = kid.newNick || kid.nickname;
      if (sent === canon(kid.state || {}) && nickname === kid.nickname) { S.cloud.nick = nickname; break; }
      const ok = must(await db.from('students').update({ state: JSON.parse(sent), nickname, rev: kid.rev + 1 }).eq('id', kid.id).eq('rev', kid.rev).select('rev')); same();
      if (ok.length) { S.cloud.nick = nickname; if (me) me.nickname = nickname; break; }
      if (i > 4) throw new Error('busy'); // another device saved in between: fetch and join again
      kid = await get(); same(); if (!kid) throw MOVED;
    }
    st.save(true); return changed;
  };
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
  const isNet = e => !navigator.onLine || /fetch|network|load failed|timeout/i.test(String(e && e.message || e)) || (e && e.name === 'AuthRetryableFetchError');
  const fail = e => { console.warn('MathQuest sync:', e && (e.code || e.message) || e); err = e && e.code ? String(e.code) : ''; say(isNet(e) ? 'offline' : 'error'); };
  const sync = () => busy ||= (async () => {
    clearTimeout(timer); timer = 0;
    try {
      if (!db || !user || !linked()) return false;
      say('sync'); let ch = 0; for (let i = 0; ; i++) try { ch += await round(); break; } catch (e) { if (e !== MOVED || i > 3) throw e; }
      last = Date.now(); say('ok', ch); return true;
    } catch (e) { fail(e === MOVED ? new Error('busy') : e); return false; } finally { busy = null; }
  })();
  /* Called after every save: waits a little so that many small changes go together. */
  const poke = () => { if (!timer && user && linked()) timer = setTimeout(() => { timer = 0; if (busy) poke(); else sync(); }, Math.max(3000, 15000 - (Date.now() - last))); };

  /* ---------- Student profile: one for each Google account ---------- */
  const COLS = 'id,nickname,grade,parent_email,name,age,school,student_email,created_at';
  const loadMe = async () => { me = must(await db.from('students').select(COLS).maybeSingle()); return me; };
  const act = f => async (...x) => { try { while (busy) await busy; return await f(...x); } catch (e) { fail(e); return false; } };
  /* Practice done on this device before anyone signed in. */
  const loose = () => !st.S.cloud && st.S.hist.length > 0;
  const attach = keep => {
    if (keep && loose()) { st.S.dc = {}; [...st.S.hist, ...st.S.mist].forEach(x => delete x.z); st.S.cloud = { child: me.id, epoch: null, cur: null, nick: '' }; }
    else st.sync.clear({ child: me.id, epoch: null, cur: null, nick: '' });
    st.save(true); return sync();
  };
  const use = act(attach);
  const register = act(async (p, keep) => { me = must(await db.from('students').insert({ ...p, consent_at: new Date().toISOString() }).select(COLS).single()); await attach(keep); return true; });
  const edit = act(async p => { me = must(await db.from('students').update(p).eq('id', me.id).select(COLS).single()); say('ok', 1); return true; });

  /* ---------- Sign-in ---------- */
  const signIn = async () => {
    if (!HOST) return say('file'); if (!db) return say('offline');
    try { sessionStorage.setItem('mq.back', '1'); } catch { /* nothing else depends on it */ }
    const r = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here, queryParams: { prompt: 'select_account' } } }); if (r.error) fail(r.error);
  };
  const leave = () => { user = null; me = undefined; err = ''; };
  const wipe = () => { st.sync.clear(null); st.S.pin = null; st.save(true); };
  /* Signing out clears this device, so that the next student starts with an empty app. Everything is sent first. */
  const signOut = act(async force => { if (linked() && !(await sync()) && !force) return 'unsent'; const mine = !!st.S.cloud; await db.auth.signOut({ scope: 'local' }); leave(); if (mine) wipe(); say('out', 1); return true; });
  const deleteAccount = act(async () => { must(await db.rpc('delete_my_account')); await db.auth.signOut({ scope: 'local' }); leave(); wipe(); say('out', 1); return true; });

  const q = new URLSearchParams(location.search); let back = false;
  try { back = on && sessionStorage.getItem('mq.back') === '1' && (q.has('code') || q.has('error')); if (on) sessionStorage.removeItem('mq.back'); } catch { /* no session storage */ }
  const failed = on && q.has('error'); if (failed) history.replaceState(null, '', here + '#account');
  const script = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/vendor/supabase.js'; s.onload = ok; s.onerror = () => no(new Error('load failed')); document.head.append(s); });
  let starting = null;
  const begin = () => starting ||= (async () => {
    try {
      if (!db) { if (!globalThis.supabase) await script(); db = globalThis.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { flowType: 'pkce', detectSessionInUrl: true, storageKey: AUTH } }); db.auth.onAuthStateChange(e => { if (e === 'SIGNED_OUT' && user) { leave(); say('out', 1); } }); }
      const r = await db.auth.getSession(); if (r.error) throw r.error; user = r.data.session ? r.data.session.user : null;
      if (location.search.includes('code=')) history.replaceState(null, '', here + location.hash);
      if (!user) { if (failed) err = 'signin'; return say(failed || back ? 'error' : 'out', 1); }
      await loadMe(); if (me && !linked() && !loose()) await attach(false); else if (linked()) await sync(); else say('ok', 1);
    } catch (e) { fail(e); } finally { starting = null; }
  })();
  const again = () => { if (!on) return; if (!db || (!user && stored()) || (user && me === undefined)) begin(); else sync(); };
  if (on) { begin(); addEventListener('online', again); document.addEventListener('visibilitychange', () => { if (document.hidden ? timer : Date.now() - last > 30000) again(); }); }

  MQ.cloud = { on, back, signedIn, linked, loose, poke, sync, again, signIn, signOut, use, register, edit, deleteAccount, here, get user() { return user; }, get me() { return me; }, get status() { return status; }, get err() { return err; }, get last() { return last; }, listen: f => { listener = f; } };
})();
