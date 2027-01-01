/* MathQuest · screens and navigation. All text from people or storage goes through esc() or html(). */
{
  const st = MQ.store, { esc, html, plain } = MQ.text, $ = s => document.querySelector(s), t = (k, p) => MQ.I18N.t(k, p);
  st.load(); if (st.S.session && st.S.session.items.some(i => !i.q || !MQ.topic(i.q.topic))) st.S.session = null;
  const L = () => st.S.lang, H = x => html(x, L()), N = x => html(x, L()), TN = id => H(MQ.topic(id).n), pc = x => Math.round(x * 100);
  const VIEWS = ['home', 'practice', 'play', 'mistakes', 'achievements', 'tutor', 'parents', 'author', 'account'];
  const ui = { view: 'home', setup: { mode: 'topic', topic: 'frac', level: 0, n: 10 }, res: null, msg: null, filter: 'due', open: null, unlocked: false, week: null, tut: null, tutTopic: 'frac', note: {}, editNick: false, sure: false, bk: '' };
  const date = (d, o = { day: 'numeric', month: 'short' }) => { const [y, m, x] = d.split('-').map(Number); return new Intl.DateTimeFormat(L() === 'sv' ? 'sv-SE' : 'en-GB', o).format(new Date(y, m - 1, x, 12)); };
  const when = d => d <= st.dayOf() ? t('today') : d === st.addDays(st.dayOf(), 1) ? t('tomorrow') : date(d);
  const btn = (a, label, c = '', v = '', x = '') => `<button type="button" class="btn ${c}" data-a="${a}"${v !== '' ? ` data-v="${esc(v)}"` : ''} ${x}>${label}</button>`;
  const meter = (v, label) => `<span class="meter" role="img" aria-label="${esc(label)}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
  const lvName = n => `${t('level', { n })} · ${H(MQ.LEVELS[n])}`;
  const active = () => st.S.session && !st.S.session.done ? st.S.session : null;

  /* ---------- Home ---------- */
  const home = () => {
    const S = st.S, s = active(), dd = S.daily && S.daily.day === st.dayOf(), due = Math.min(3, st.dueMistakes().length), need = st.needsPractice().slice(0, 4), wk = st.stats.week(st.weekStart(st.dayOf())), q = wk.reduce((a, d) => a + d.n, 0), dn = wk.filter(d => d.n).length, got = st.BADGES.filter(b => S.badges[b.id]), mx = Math.max(10, ...wk.map(d => d.n));
    const known = S.hist.length > 0, hi = S.nick ? t(known ? 'helloBack' : 'helloN', { n: esc(S.nick) }) : t('hello');
    return `<section class="sea"><div class="in hero"><div class="hi"><h1>${hi}</h1><p>${t(known ? 'sub1' : 'sub0')}</p>
      ${ui.editNick ? `<form data-f="nick" class="nick"><label for="nick">${t('nickLabel')}</label><div class="row"><input id="nick" maxlength="16" autocomplete="off" value="${esc(S.nick)}"><button class="btn sun">${t('save')}</button></div></form>` : `<button type="button" class="link" data-a="nick">${t(S.nick ? 'nickChange' : 'nickAdd')}</button>`}${CL.on && !CL.signedIn() ? `<div class="acts">${btn('go', t('acIn'), 'white', 'account')}</div>` : ''}</div>
      <div class="today"><div><h2>${t('daily')}</h2><p>${dd ? t('dailyDone') : t('dailyInfo')}${!dd && due ? ' ' + t(due === 1 ? 'dailyDue1' : 'dailyDue', { n: due }) : ''}</p>
      ${s ? btn('resume', t('b_resume', { a: s.idx + 1, b: s.plan.length }), 'sun big') + btn('daily', t(dd ? 'b_dailyAgain' : 'b_daily'), 'ghost') : btn('daily', t(dd ? 'b_dailyAgain' : 'b_daily'), 'sun big')}</div>${MQ.boat}</div></div>
      <div class="in"><h2 class="isl-h">${t('islands')}</h2><div class="isles">${MQ.DOMAINS.map(d => { const ts = MQ.TOPICS.filter(x => x.dom === d.id), ms = ts.map(x => st.mastery(x.id) || 0), m = Math.round(ms.reduce((a, b) => a + b, 0) / ts.length), any = S.hist.some(h => h.dom === d.id); return `<button type="button" class="isle" data-a="isle" data-v="${d.id}">${MQ.island(d.id)}<b>${H(d.n)}</b><span>${any ? t('mastery', { n: m }) : t('notStarted')}</span></button>`; }).join('')}</div></div></section>
    <nav class="in quick" aria-label="${t('practice')}">${btn('go', t('b_topic'), 'q1', 'practice')}${btn('go', t('b_mist') + (st.dueMistakes().length ? ` <em>${st.dueMistakes().length}</em>` : ''), 'q2', 'mistakes')}${btn('go', t('b_ach'), 'q3', 'achievements')}${btn('go', t('b_tutor'), 'q4', 'tutor')}</nav>
    <section class="in cols"><div class="panel stats"><dl>
      <div><dt>${t('points')}</dt><dd>${N(`#${S.points}#`)}</dd></div><div><dt>${t('curLevel')}</dt><dd>${st.level()}</dd><small>${H(MQ.LEVELS[st.level()])}</small></div><div><dt>${t('streak')}</dt><dd>${st.streak()}</dd><small>${t('best', { n: st.bestStreak() })}</small></div><div><dt>${t('badges')}</dt><dd>${got.length}</dd><small>${t('ofN', { a: got.length, b: st.BADGES.length })}</small></div></dl>
      <h3>${t('recent')}</h3>${got.length ? `<div class="bl">${got.sort((a, b) => S.badges[a.id] < S.badges[b.id] ? 1 : -1).slice(0, 4).map(b => `<span>${MQ.badge(b.icon, 1)}${H(b.n)}</span>`).join('')}</div>` : `<p>${t('badgeNone')}</p>`}</div>
      <div class="panel"><h2>${t('week')}</h2><p>${q ? t(dn === 1 ? 'weekInfo1' : 'weekInfo', { q, d: dn }) : t('weekNone')}</p><div class="wk">${wk.map(d => `<div class="${d.d === st.dayOf() ? 'now' : ''}"><b>${d.n || ''}</b><i style="height:${d.n ? Math.max(8, d.n / mx * 100) : 0}%"></i><span>${esc(date(d.d, { weekday: 'short' }))}</span></div>`).join('')}</div>${meter(dn / 5 * 100, `${dn}/5`)}<p class="sm">${t('goal')}</p></div>
      <div class="panel"><h2>${t('needMore')}</h2>${need.length ? `<ul class="need">${need.map(x => `<li><div><b>${H(x.t.n)}</b><small>${pc(x.acc)} % ${t('firstTime')}</small></div>${btn('quick', t('practiseThis'), 'small', x.t.id)}</li>`).join('')}</ul>` : `<p>${t('needNone')}</p>`}</div></section>`;
  };

  /* ---------- Practice setup ---------- */
  const practice = () => {
    const s = ui.setup, tl = st.top(s.topic).lvl, modes = ['daily', 'topic', 'weekly', 'olympiad'];
    return `<section class="in"><h1>${t('setup')}</h1><fieldset class="modes"><legend>${t('mode')}</legend>${modes.map(m => `<label><input type="radio" name="mode" value="${m}" ${s.mode === m ? 'checked' : ''}><span><b>${t('m_' + m)}</b>${t('mi_' + m)}</span></label>`).join('')}</fieldset>
    ${s.mode === 'topic' ? `<h2>${t('topic')}</h2><div class="doms">${MQ.DOMAINS.map(d => `<fieldset class="dom" id="dom-${d.id}"><legend>${H(d.n)}</legend>${MQ.TOPICS.filter(x => x.dom === d.id).map(x => { const m = st.mastery(x.id); return `<label class="tp"><input type="radio" name="topic" value="${x.id}" ${s.topic === x.id ? 'checked' : ''}><span><b>${H(x.n)}</b>${meter(m || 0, t('mastery', { n: m || 0 }))}<small>${m == null ? t('notStarted') : t('level', { n: st.top(x.id).lvl })}</small></span></label>`; }).join('')}</fieldset>`).join('')}</div>` : ''}
    <div class="opts">${s.mode === 'olympiad' ? '' : `<div><label for="lvl">${t('diff')}</label><select id="lvl" data-c="level"><option value="0">${t('auto')}</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${s.level === n ? 'selected' : ''}>${lvName(n)}</option>`).join('')}</select><small>${s.level ? '' : s.mode === 'topic' ? t('autoNow', { n: tl }) : t('autoInfo')}</small></div>`}
    ${s.mode === 'topic' ? `<div><label for="cnt">${t('count')}</label><select id="cnt" data-c="n">${[5, 10, 15, 20].map(n => `<option ${s.n === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}${btn('start', t('go'), 'red big')}</div></section>`;
  };

  /* ---------- Question screen ---------- */
  const ph = q => q.type === 'fraction' ? t(q.form === 'mixed' ? 'ph_mixed' : 'ph_fraction') : q.type === 'expr' ? t('ph_expr', { v: q.vr }) : t('ph_' + q.type);
  const keys = q => q.type === 'fraction' ? ['/', '␣'] : q.type === 'expr' ? [q.vr, '+', '−', '(', ')'] : q.type === 'coord' ? ['(', ', ', ')', '−'] : q.type === 'time' ? [':'] : q.domain === 'num' && typeof q.a === 'number' && q.topic === 'neg' ? ['−'] : q.type === 'decimal' ? [L() === 'sv' ? ',' : '.'] : [];
  const ansBox = it => {
    const q = it.q, off = it.status === 'solved' ? 'disabled' : '';
    if (q.choices) return `<fieldset class="ch${q.choices.every(c => plain(c.t, L()).length < 14) ? ' sh' : ''}"><legend>${t('yourAns')}</legend>${q.choices.map((c, i) => `<label><input type="radio" name="ans" value="${i}" ${String(it.draft) === String(i) ? 'checked' : ''} ${off}><span>${H(c.t)}</span></label>`).join('')}</fieldset>${q.type === 'claim' ? `<label for="why">${t('why')}</label><textarea id="why" rows="3" data-i="why" maxlength="600" ${off}>${esc(it.why)}</textarea>` : ''}`;
    const k = keys(q); return `<label for="ans">${q.unit ? t('ansIn', { u: q.unit }) : t('yourAns')}</label><div class="ans"><input id="ans" data-i="draft" type="text" ${/number|decimal/.test(q.type) && q.topic !== 'neg' ? 'inputmode="decimal"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="${esc(ph(q))}" value="${esc(it.draft)}" ${off}>${q.unit ? `<span class="u">${esc(q.unit)}</span>` : ''}</div>${k.length && !off ? `<div class="keys">${k.map(x => `<button type="button" data-a="key" data-v="${x === '␣' ? ' ' : x}" aria-label="${x === '␣' ? (L() === 'sv' ? 'mellanslag' : 'space') : esc(x)}">${x === '␣' ? '1 ½' : esc(x)}</button>`).join('')}</div>` : ''}<p class="read" id="read">${readBack(it)}</p>`;
  };
  const readBack = it => { if (it.q.type !== 'fraction' || !/\//.test(it.draft)) return ''; const m = /^\s*(-|−)?\s*(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)\s*$/.exec(it.draft); return m ? `${t('iRead')} <b>${m[1] ? '−' : ''}${m[2] ? esc(m[2]) + ' ' : ''}${H(`{${m[3]}/${m[4]}}`)}</b>` : ''; };
  const ansText = q => q.choices ? H(q.choices[q.a].t) : q.type === 'fraction' ? H(q.form === 'mixed' || q.form === 'simplest' ? MQ.math.mixedText(MQ.math.from(q.a)) : String(q.a).includes('/') ? `{${q.a}}` : String(q.a)) : q.type === 'time' ? `${String(Math.floor(q.a / 60)).padStart(2, '0')}:${String(q.a % 60).padStart(2, '0')}` : q.type === 'coord' ? H(`(${q.a[0]}, ${q.a[1]})`) : q.type === 'expr' ? H(q.a.replace(/(\d)\*/g, '$1').replace(/^1(?=[a-z])/, '').replace(/([+-])/g, ' $1 ').replace(/ - /g, ' − ')) : q.type === 'text' ? esc(q.a) : H(`#${q.a}#`) + (q.unit ? ' ' + esc(q.unit) : '');
  const solution = q => `<div class="sol"><h3>${t('expl')}</h3><ol>${q.s.map(x => `<li>${H(x)}</li>`).join('')}</ol><p><b>${t('answerIs')}:</b> ${ansText(q)}</p><p><b>${t('idea')}:</b> ${H(MQ.topic(q.topic).idea)}</p></div>`;
  const evalBox = (w, ok) => {
    if (!w.checked) return `<p class="sm">${w.lines ? t('noRead') : t('noWork')}</p>`;
    const n = w.checked, k = w.errors.length, d = w.dims, r = [['ev1', ok ? 'good' : 'work', t(ok ? 'a_good' : 'a_work')], ['ev2', d.concepts, t('c_' + d.concepts)], ['ev3', d.method, d.method === 'good' ? t(n === 1 ? 'm_good1' : 'm_good', { n }) : t('m_work', { k, n })], ['ev4', d.strategy, t('s_' + d.strategy)]];
    return `<div class="eval"><h3>${t('evalT')}</h3><dl>${r.map(([a, s, x]) => `<div class="${s}"><dt>${t(a)}</dt><dd>${x}</dd></div>`).join('')}</dl></div>`;
  };
  const feedback = it => {
    const r = ui.res; if (!r || r.idx !== st.S.session.idx) return ui.msg ? `<div class="fb note"><p>${ui.msg}</p></div>` : '';
    if (!['correct', 'wrong'].includes(r.status)) return `<div class="fb note"><p>${r.status === 'empty' ? t(it.q.choices ? 'emptyC' : 'empty') : r.status === 'repeat' ? t('repeat') : r.status === 'done' ? t('done') : t((r.status === 'form' ? 'f_' : 'e_') + r.code) === (r.status === 'form' ? 'f_' : 'e_') + r.code ? t('e_syntax') : t((r.status === 'form' ? 'f_' : 'e_') + r.code)}</p></div>`;
    const ok = r.status === 'correct', w = r.work, p = [];
    if (ok) p.push(`<h2>${t(it.shown ? 'ok3' : it.tries.length > 1 ? 'ok2' : 'ok1')}</h2>${r.pts ? `<span class="pts">${t('ptsN', { n: r.pts })}</span>` : ''}`);
    else {
      const e = w.errors[0];
      if (e && e.div0) p.push(`<h2>${t('no1')}</h2><p>${t('div0w', { n: e.step })}</p>`);
      else if (e && e.setupOk) p.push(`<h2>${t('noMethod', { op: t('op_' + e.op), n: e.step })}</h2>`);
      else { p.push(`<h2>${t(it.tries.length > 1 ? 'no2' : 'no1')}</h2>`); if (e) p.push(`<p>${t('noStep', { n: e.step })}</p>`); else if (w.reachedAnswer) p.push(`<p>${t('noReach')}</p>`); else p.push(`<p>${r.diag ? (r.diag.text ? H(r.diag.text) : t(r.diag.code)) : H(it.q.h)}</p>`); }
      if (it.tries.length === 1 && !it.mis) p.push(`<p class="sm">${t('saved')}</p>`);
    }
    if (w.chain) p.push(`<p>${t('chain')}</p>`);
    if (r.ideas) p.push(`<div class="eval"><h3>${t('ideasT')}</h3>${[['ideasFound', 1], ['ideasMiss', 0]].map(([k, f]) => { const a = r.ideas.filter(x => x.found == f); return a.length ? `<p><b>${t(k)}:</b> ${a.map(x => H(x.label)).join('; ')}</p>` : ''; }).join('')}<p class="sm">${t('ideasNote')}</p></div>`);
    else p.push(evalBox(w, ok));
    if (r.move) p.push(`<p class="mv">${t(r.move, { t: TN(it.q.topic), n: st.top(it.q.topic).lvl })}</p>`);
    (r.badges || []).forEach(b => { const x = st.BADGES.find(y => y.id === b); p.push(`<p class="nb">${MQ.badge(x.icon, 1)}<b>${t('newBadge', { n: H(x.n) })}</b></p>`); });
    return `<div class="fb ${ok ? 'good' : 'try'}">${p.join('')}</div>`;
  };
  const tutorCard = (q, locked) => `<aside class="tut"><div class="tw">${MQ.moose}<h2>${t('tutT')}</h2></div>${locked ? `<p>${t('tutWait')}</p>` : `<div class="ints">${['explain', 'hint', 'example', 'simple', 'why'].map(i => btn('ask', t('i_' + i), 'int' + (ui.tut && ui.tut.i === i ? ' on' : ''), i)).join('')}</div>`}<div class="bub" aria-live="polite">${ui.tut ? ui.tut.parts.map(p => p.kind === 'steps' ? `<ol>${p.steps.map(s => `<li>${H(s)}</li>`).join('')}</ol>` : `<p class="${p.kind || ''}">${H(p.t)}</p>${p.vis ? MQ.draw(p.vis, L()) : ''}`).join('') : `<p>${t('tutHi')}</p>`}</div><p class="sm">${t('tutNote')}</p></aside>`;
  const play = () => {
    const s = st.S.session; if (!s) return practice(); if (s.done) return result();
    const it = st.item(), q = it.q, tp = MQ.topic(q.topic), tried = it.tries.length, lock = s.mode === 'weekly' && !tried, wrong = ui.res && ui.res.idx === s.idx && ui.res.status === 'wrong' && it.status === 'open', HS = st.hintsOf(q), last = s.idx + 1 >= s.plan.length, closed = it.status !== 'open';
    return `<section class="in play"><div class="bar"><span><b>${t('m_' + s.mode)}</b> · ${t('qOf', { a: s.idx + 1, b: s.plan.length })}</span>${meter(s.idx / s.plan.length * 100, `${s.idx}/${s.plan.length}`)}<button type="button" class="link" data-a="go" data-v="home">${t('stop')}</button></div>
    <div class="pg"><div class="main"><article class="card"><p class="meta">${H(tp.n)} · ${lvName(q.level)}</p><div class="q" id="q" tabindex="-1">${H(q.p)}</div>${MQ.draw(q.vis, L())}
      ${it.guided && s.mode !== 'weekly' ? `<p class="sm">${t('guided')}</p>` : ''}${it.hints ? `<div class="hints">${HS.slice(0, it.hints).map((h, i) => `<p><b>${t('hintN', { n: i + 1 })}:</b> ${H(h)}</p>`).join('')}</div>` : ''}
      <form data-f="check" class="af">${ansBox(it)}<div class="acts">${it.status === 'solved' ? '' : wrong ? btn('retry', t('retry'), 'red') : `<button class="btn red">${t('check')}</button>`}${closed || lock || it.hints >= HS.length ? '' : btn('hint', t('hint'), 'line')}${tried && !it.shown && !ui.showSol ? btn('reveal', t('show'), 'line') : ''}${closed || tried ? btn('next', t(last ? 'finishQ' : 'nextQ'), closed ? 'sun' : 'line') : btn('next', t('skip'), 'plain')}</div></form>
      <div id="fb" aria-live="polite">${feedback(it)}</div>${it.shown || ui.showSol === s.idx + 1 ? solution(q) : ''}</article></div>
    <div class="side"><div class="panel"><label for="work">${t('working')}</label><textarea id="work" rows="5" data-i="work" maxlength="1500" spellcheck="false" ${it.status === 'solved' ? 'disabled' : ''}>${esc(it.work)}</textarea><p class="sm">${t('workInfo')}</p></div>${tutorCard(q, lock)}
    <details class="panel lg"><summary>${t('objective')}</summary><p>${H(tp.obj)}.</p><p><b>${t('lgr')}:</b> ${H(MQ.domain(q.domain).n)}. ${H(tp.lgr)}.</p></details></div></div></section>`;
  };
  const result = () => {
    const s = st.S.session, a = s.items.filter(i => i.hist), f = a.filter(i => i.tries[0].ok).length, l = a.filter(i => !i.tries[0].ok && i.status === 'solved' && !i.shown).length, bk = a.filter(i => !i.tries[0].ok).length, by = MQ.DOMAINS.map(d => { const x = a.filter(i => i.q.domain === d.id); return [d, x.length, x.filter(i => i.tries[0].ok).length]; }).filter(x => x[1]);
    return `<section class="in res"><h1>${t('resT')}</h1><dl class="big4"><div><dd>${f}<small> / ${a.length}</small></dd><dt>${t('resFirst')}</dt></div><div><dd>${l}</dd><dt>${t('resLater')}</dt></div><div><dd>${bk}</dd><dt>${t('resBook')}</dt></div><div><dd>${st.S.points - s.pts0}</dd><dt>${t('resPts')}</dt></div></dl>${s.bonus ? `<p>${t('resBonus')}</p>` : ''}
    ${s.moves.map(m => `<p class="mv">${t(m.move, { t: TN(m.top), n: m.lvl })}</p>`).join('')}${[...new Set(s.badges || [])].map(b => { const x = st.BADGES.find(y => y.id === b); return `<p class="nb">${MQ.badge(x.icon, 1)}<b>${t('newBadge', { n: H(x.n) })}</b></p>`; }).join('')}
    ${by.length ? `<div class="panel"><h2>${t('resAreas')}</h2>${by.map(([d, n, k]) => `<div class="hb"><span>${H(d.n)}</span>${meter(k / n * 100, `${k}/${n}`)}<b>${k} / ${n}</b></div>`).join('')}</div>` : ''}<div class="acts">${btn('go', t('resNew'), 'red', 'practice')}${bk ? btn('go', t('mistT'), 'line', 'mistakes') : ''}${btn('go', t('resHome'), 'line', 'home')}</div></section>`;
  };

  /* ---------- Mistake Notebook ---------- */
  const said = x => typeof x === 'string' ? esc(x) : H(x);
  const mistakes = () => {
    const M = [...st.S.mist].reverse(), d = st.dayOf(), F = { due: m => m.stage < 3 && m.due <= d, later: m => m.stage < 3 && m.due > d, done: m => m.stage === 3, all: () => true }, lab = { due: 'dueNow', later: 'learning', done: 'mastered', all: 'all' }, due = M.filter(F.due); if (ui.filter === 'due' && !due.length && !ui.touched) ui.filter = 'all';
    const list = M.filter(F[ui.filter]), fixed = M.filter(m => m.tries[m.tries.length - 1].ok).length;
    return `<section class="in"><h1>${t('mistT')}</h1><p class="lead">${t('mistInfo')}</p>${!M.length ? `<div class="empty">${MQ.moose}<p>${t('mistNone')}</p>${btn('go', t('b_topic'), 'red', 'practice')}</div>` : `
    <div class="mtop"><div><b>${t('fixedRate', { a: fixed, b: M.length })}</b>${meter(fixed / M.length * 100, `${fixed}/${M.length}`)}</div>${due.length ? btn('reviewAll', t('reviewDue', { n: Math.min(10, due.length) }), 'red big') : ''}</div>
    <div class="tabs" role="group">${Object.keys(F).map(k => btn('filter', `${t(lab[k])} (${M.filter(F[k]).length})`, 'tab' + (ui.filter === k ? ' on' : ''), k, `aria-pressed="${ui.filter === k}"`)).join('')}</div>
    ${list.slice(0, 40).map(m => { const k = m.tries.filter(x => x.ok).length; return `<article class="mist"><p class="meta">${TN(m.q.topic)} · ${lvName(m.q.level)}</p><div class="q">${H(m.q.p)}</div>${MQ.draw(m.q.vis, L())}<dl class="facts"><div><dt>${t('youSaid')}</dt><dd>${said(m.first)}</dd></div><div><dt>${t('firstSeen')}</dt><dd>${esc(date(m.day))}</dd></div><div><dt>${t('tries')}</dt><dd>${t('triesInfo', { n: m.tries.length, k })} <span class="dots" aria-hidden="true">${m.tries.slice(-8).map(x => `<i class="${x.ok ? 'y' : ''}"></i>`).join('')}</span></dd></div><div><dt>${m.stage === 3 ? t('mastered') : t('nextRev')}</dt><dd>${m.stage === 3 ? esc(date(m.doneDay)) : when(m.due)}<br><small>${t('reviewOf', { a: m.stage })}</small></dd></div></dl>
    <div class="acts">${btn('mRetry', t('retryQ'), 'red', m.id)}${btn('mOpen', t(ui.open === m.id ? 'hideE' : 'reviewE'), 'line', m.id, `aria-expanded="${ui.open === m.id}"`)}${btn('mSim', t('similar'), 'line', m.id)}</div>${ui.open === m.id ? `<p><b>${t('correctA')}:</b> ${ansText(m.q)}</p>` + solution(m.q) : ''}</article>`; }).join('') || `<p>${t('filterEmpty')}</p>`}`}</section>`;
  };

  const achievements = () => `<section class="in"><h1>${t('achT')}</h1><p class="lead">${t('achInfo')}</p><div class="awards">${st.BADGES.map(b => { const g = st.S.badges[b.id], v = Math.min(b.val(), b.goal); return `<div class="aw${g ? ' got' : ''}">${MQ.badge(b.icon, g)}<div><b>${H(b.n)}</b><p>${H(b.how)}</p>${g ? `<small>${t('earned', { d: esc(date(g)) })}</small>` : `${meter(v / b.goal * 100, `${v}/${b.goal}`)}<small>${t('ofN', { a: v, b: b.goal })}</small>`}</div></div>`; }).join('')}</div><div class="panel"><h2>${t('ptsHow')}</h2><ul>${[1, 2, 3, 4, 5].map(i => `<li>${t('ph' + i)}</li>`).join('')}</ul></div></section>`;

  const tutorView = () => { const s = active(), lock = s && s.mode === 'weekly' && !st.item().tries.length && ui.tutTopic === ''; if (ui.tutTopic === '' && !s) ui.tutTopic = 'frac'; return `<section class="in"><h1>${t('tutT')}</h1><div class="tv"><div class="panel"><label for="tt">${t('tutAbout')}</label><select id="tt" data-c="tutTopic">${s ? `<option value="" ${ui.tutTopic === '' ? 'selected' : ''}>${t('tutQ')}</option>` : ''}${MQ.DOMAINS.map(d => `<optgroup label="${esc(plain(d.n, L()))}">${MQ.TOPICS.filter(x => x.dom === d.id).map(x => `<option value="${x.id}" ${ui.tutTopic === x.id ? 'selected' : ''}>${H(x.n)}</option>`).join('')}</optgroup>`).join('')}</select>${ui.tutTopic === '' ? `<div class="q">${H(st.item().q.p)}</div>${MQ.draw(st.item().q.vis, L())}${btn('resume', t('backQ'), 'red')}` : `<p><b>${t('objective')}:</b> ${H(MQ.topic(ui.tutTopic).obj)}.</p>${btn('quick', t('tryTopic'), 'red', ui.tutTopic)}`}</div>${tutorCard(null, lock)}</div></section>`; };

  const author = () => `<section class="in aut"><h1>${t('author')}</h1><div class="panel"><div class="ini" aria-hidden="true">S</div><div><h2>${t('autName')}</h2><p class="sm">${t('autRole')} · ${t('autMade')}</p><p class="mis">${t('autMission')}</p></div></div><div class="acts">${btn('go', t('autGo'), 'red', 'practice')}</div></section>`;

  /* ---------- Student account and registration ---------- */
  const CL = MQ.cloud, FULL = !!(globalThis.MQ_CONFIG || {}).fullRegistration;
  const cloudLine = () => {
    const s = CL.status, bad = CL.err === 'signin', msg = bad ? 'ac_signin' : ['load', 'sync', 'offline', 'error', 'file'].includes(s) ? 'ac_' + s : CL.linked() && s === 'ok' ? 'ac_ok' : '';
    return `<p role="status" class="sm">${msg ? t(msg) + (s === 'error' && CL.err && !bad ? ` (${esc(CL.err)})` : '') : ''} ${['offline', 'error'].includes(s) && !bad ? btn('acTry', t('acTry'), 'line small') : ''}</p>`;
  };
  const regForm = me => {
    const v = ui.reg ||= me ? { nick: me.nickname, name: me.name || '', age: me.age || '', grade: me.grade, school: me.school || '', semail: me.student_email || '', pemail: me.parent_email } : { nick: st.S.nick, name: '', age: '', grade: 5, school: '', semail: '', pemail: '', ok: false, keep: true }, E = ui.regErr || {};
    const f = (k, x = '') => `<div><label for="r_${k}">${t('r_' + k)}</label><input id="r_${k}" data-r="${k}" autocomplete="off" value="${esc(String(v[k]))}" ${x} ${E[k] ? `aria-invalid="true" aria-describedby="e_${k}"` : ''}><p class="er" id="e_${k}">${E[k] ? t(E[k]) : ''}</p></div>`;
    const tick = (k, c) => `<label class="tick"><input type="checkbox" id="r_${k}" data-r="${k}" ${v[k] ? 'checked' : ''}><span>${t('r_' + k)}</span></label>${c && E[k] ? `<p class="er">${t(E[k])}</p>` : ''}`;
    return `<form data-f="reg" novalidate class="panel reg"><h2>${t(me ? 'r_edit' : 'regT')}</h2><p>${t('regInfo')}</p><div class="flds">${FULL ? f('name', 'maxlength="60"') : f('nick', 'maxlength="16"')}${FULL ? f('age', 'inputmode="numeric" maxlength="2"') : ''}<div><label for="r_grade">${t('r_grade')}</label><select id="r_grade" data-r="grade">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}" ${+v.grade === n ? 'selected' : ''}>${t('r_gradeN', { n })}</option>`).join('')}</select></div>${FULL ? f('school', 'maxlength="100"') + f('semail', 'type="email" maxlength="254"') : ''}${f('pemail', 'type="email" maxlength="254"')}</div><p class="sm">${t('r_pemailInfo')}</p>${me ? '' : `${CL.loose() ? tick('keep') : ''}${tick('ok', 1)}<p class="sm">${t('acPriv')}</p>`}<div class="acts"><button class="btn red">${t(me ? 'save' : 'r_go')}</button></div><p role="status">${ui.note.reg || ''}</p></form>`;
  };
  const accountView = () => {
    if (!CL.on) return home(); const me = CL.me;
    const head = `<section class="in acc"><h1>${t('account')}</h1>`;
    if (!CL.signedIn()) return `${head}<div class="panel"><p>${t('acIntro')}</p><div class="acts">${btn('acIn', t('acIn'), 'red', '', CL.status === 'load' ? 'disabled' : '')}</div>${cloudLine()}<p class="sm">${t('acPriv')}</p></div></section>`;
    const out = `<div class="panel">${CL.user ? `<p>${t('acAs', { e: esc(CL.user.email || '') })}</p>` : ''}${cloudLine()}${me && !CL.linked() && CL.loose() ? `<p><b>${t('acLoose')}</b></p><div class="acts">${btn('acUse', t('acJoin'), 'red small', 1)}${btn('acUse', t('acOnly'), 'line small', 0)}</div>` : ''}<p class="sm">${t('acOutInfo')}</p>${ui.unsent ? `<p role="alert"><b>${t('acUnsent')}</b></p>` : ''}<div class="acts">${btn('acOut', t('acOut'), 'line small')}${ui.unsent ? btn('acOut', t('acForce'), 'line small', 1) : ''}</div></div>`;
    return `${head}${me === null ? regForm(null) + out : me ? out + regForm(me) : out}</section>`;
  };
  const readReg = me => {
    const v = ui.reg, E = {}, mail = x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x), s = k => String(v[k] || '').trim();
    if (FULL) { if (!s('name')) E.name = 'v_name'; if (!/^\d{1,2}$/.test(s('age')) || +s('age') < 5 || +s('age') > 19) E.age = 'v_age'; if (!s('school')) E.school = 'v_school'; if (s('semail') && !mail(s('semail'))) E.semail = 'v_mail'; } else if (!s('nick')) E.nick = 'v_nick';
    if (!mail(s('pemail'))) E.pemail = 'v_mail'; if (!me && !v.ok) E.ok = 'v_ok'; ui.regErr = E; if (Object.keys(E).length) return null;
    return { nickname: FULL ? (me ? me.nickname : s('name').split(/\s+/)[0].slice(0, 16)) : s('nick').slice(0, 16), grade: +v.grade, parent_email: s('pemail'), ...(FULL ? { name: s('name'), age: +s('age'), school: s('school'), student_email: s('semail') || null } : {}) };
  };

  /* ---------- Parent view ---------- */
  const isoWeek = d => { const [y, m, x] = d.split('-').map(Number), a = new Date(Date.UTC(y, m - 1, x)); a.setUTCDate(a.getUTCDate() + 4 - (a.getUTCDay() || 7)); return Math.ceil(((a - Date.UTC(a.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
  const mins = s => s < 60 && s ? '< 1 min' : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`;
  const state = s => s.n < 4 ? 'few' : s.acc < .7 ? 'need' : s.acc >= .85 && s.n >= 6 ? 'strong' : 'on';
  const parents = () => {
    const no = ui.note;
    if (!st.parent.has()) return `<section class="in gate"><h1>${t('parT')}</h1><form data-f="pinNew" class="panel"><h2>${t('parGate')}</h2><p>${t('parGateInfo')}</p><label for="pin">${t('parCode')}</label><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><p class="er" role="alert">${no.pin || ''}</p><button class="btn red">${t('save')}</button></form></section>`;
    if (!ui.unlocked) { const [a, b] = ui.fg ||= [17 + Math.floor(Math.random() * 60), 13 + Math.floor(Math.random() * 60)]; return `<section class="in gate"><h1>${t('parT')}</h1><form data-f="pin" class="panel"><h2>${t('parEnter')}</h2><label for="pin">${t('parCode')}</label><input id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><p class="er" role="alert">${no.pin || ''}</p><button class="btn red">${t('open')}</button></form><details class="panel"><summary>${t('forgot')}</summary><form data-f="forgot"><label for="fg">${t('forgotInfo', { q: H(`${a} × ${b}`) })}</label><input id="fg" inputmode="numeric" autocomplete="off"><button class="btn line">${t('open')}</button></form></details><p class="sm">${t('parGateInfo')}</p></section>`; }
    const T = st.stats.total(), R = st.recommend(), ws = ui.week ||= st.weekStart(st.dayOf()), cur = ws >= st.weekStart(st.dayOf()), W = st.stats.week(ws), doms = MQ.DOMAINS.map(d => [d, st.stats.domain(d.id)]), tops = MQ.TOPICS.map(x => [x, st.stats.topic(x.id)]).filter(x => x[1].n), strong = tops.filter(x => state(x[1]) === 'strong'), need = tops.filter(x => state(x[1]) === 'need'), names = l => l.length ? l.map(x => H(x[0].n)).join(', ') : t('noneYet');
    const k = (a, b, c = '') => `<div><dt>${a}</dt><dd>${b}</dd><small>${c}</small></div>`, started = tops.length;
    const recs = [...R.weak.map(x => [t('r_weak', { t: `<b>${H(x.t.n)}</b>`, p: pc(x.acc), n: x.n })]), ...(R.due.length ? [[t(R.due.length === 1 ? 'r_due1' : 'r_due', { n: R.due.length })]] : []), ...R.explain.map(x => [t('r_exp', { t: `<b>${H(x.t.n)}</b>`, n: x.n })]), ...R.ready.slice(0, 2).map(x => [t('r_up', { t: `<b>${H(x.n)}</b>` })]), ...(R.never.length ? [[t('r_new', { t: R.never.slice(0, 2).map(x => `<b>${H(x.n)}</b>`).join(', ') })]] : [])];
    return `<section class="in par"><div class="ph"><h1>${t('parT')}</h1>${btn('lock', t('lock'), 'line small')}</div><p class="sm">${t('parGateInfo')}</p>
    ${!T.n ? `<div class="empty"><p>${t('parNo')}</p></div>` : `<dl class="kpi">${k(t('k_n'), N(`#${T.n}#`))}${k(t('k_ok'), N(`#${T.ok}#`), t('k_okSub', { n: T.first }))}${k(t('k_acc'), pc(T.acc) + ' %', t('k_accSub'))}${k(t('k_days'), T.days, t('k_daysSub', { n: st.streak() }))}${k(t('k_time'), mins(T.sec))}${k(t('k_level'), st.level(), H(MQ.LEVELS[st.level()]))}${k(t('k_prog'), `${started} / ${MQ.TOPICS.length}`)}</dl>
    <div class="wkh"><h2>${t('weekOf', { w: isoWeek(ws), a: esc(date(ws)), b: esc(date(st.addDays(ws, 6))) })}</h2><div>${btn('wk', '‹', 'small line', -7, `aria-label="${t('prevW')}"`)}${btn('wk', '›', 'small line', 7, `aria-label="${t('nextW')}" ${cur ? 'disabled' : ''}`)}</div></div>
    <div class="charts"><figure class="panel"><figcaption><h3>${t('c_q')}</h3><p class="key"><i class="s1"></i>${t('c_first')}<i class="s2"></i>${t('c_rest')}</p></figcaption><div class="plot" data-ch="q"></div>${W.some(d => d.n) ? '' : `<p class="sm">${t('noWeek')}</p>`}</figure>
    <figure class="panel"><figcaption><h3>${t('c_time')}</h3></figcaption><div class="plot" data-ch="t"></div></figure><figure class="panel"><figcaption><h3>${t('c_acc')}</h3></figcaption>${T.days > 1 ? '<div class="plot" data-ch="a"></div>' : `<p>${t('c_accNone')}</p>`}</figure></div>
    <details class="panel"><summary>${t('table')}</summary><div class="scroll"><table><thead><tr><th>${t('day')}</th><th>${t('t_n')}</th><th>${t('t_acc')}</th><th>min</th></tr></thead><tbody>${W.map(d => `<tr><td>${esc(date(d.d, { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td>${d.n}</td><td>${d.n ? `${d.first} (${pc(d.acc)} %)` : '–'}</td><td>${Math.round(d.sec / 60)}</td></tr>`).join('')}</tbody></table></div></details>
    <div class="two"><div class="panel"><h2>${t('byDomain')}</h2>${doms.map(([d, s]) => `<div class="hb"><span>${H(d.n)}</span>${meter(s.n ? pc(s.acc) : 0, s.n ? pc(s.acc) + ' %' : t('notStarted'))}<b>${s.n ? pc(s.acc) + ' %' : '–'}</b></div>`).join('')}<p class="sm">${t('k_accSub')}</p><p><b>${t('strengths')}:</b> ${names(strong)}</p><p><b>${t('improve')}:</b> ${names(need)}</p></div>
    <div class="panel"><h2>${t('recT')}</h2><ul class="recs">${recs.map(x => `<li>${x[0]}</li>`).join('')}</ul><p class="sm">${t('recNote')}</p>${R.due.length ? `<h3>${t('toReview')}</h3><ul class="rv">${R.due.slice(0, 5).map(m => `<li>${H(m.q.p)} <small>${TN(m.q.topic)}, ${when(m.due)}</small></li>`).join('')}</ul>` : ''}</div></div>
    <div class="panel"><h2>${t('byTopic')}</h2><table class="tt"><thead><tr><th>${t('topic')}</th><th>${t('t_n')}</th><th>${t('t_acc')}</th><th>${t('t_lvl')}</th><th class="hs">${t('t_state')}</th></tr></thead><tbody>${tops.map(([x, s]) => `<tr><td>${H(x.n)}</td><td>${s.n}</td><td>${pc(s.acc)} %</td><td>${s.lvl}</td><td class="hs"><span class="st ${state(s)}">${t('st_' + state(s))}</span></td></tr>`).join('')}</tbody></table></div>`}
    <details class="panel"><summary>${t('how')}</summary><p>${t('howInfo')}</p></details>
    <div class="panel set"><h2>${t('data')}</h2><p>${t(CL.linked() ? 'dataCloud' : 'dataInfo')}</p><div class="sets"><div><label for="bk">${t('restoreL')}</label><textarea id="bk" rows="3" spellcheck="false">${esc(ui.bk)}</textarea><div class="acts">${btn('copy', t('copyB'), 'line small')}${btn('restore', t('restoreB'), 'line small')}</div><p role="status" class="er">${no.bk || ''}</p></div>
    <div><label for="rt">${t('resetTopic')}</label><select id="rt">${MQ.TOPICS.map(x => `<option value="${x.id}">${H(x.n)} (${t('level', { n: st.top(x.id).lvl })})</option>`).join('')}</select><div class="acts">${btn('resetT', t('resetB'), 'line small')}</div><h3>${t('resetAll')}</h3>${ui.sure ? `<p>${t(CL.linked() ? 'resetCloud' : 'resetSure')}</p><div class="acts">${btn('resetYes', t('resetYes'), 'red small')}${btn('sure', t('cancel'), 'line small', 0)}</div>` : btn('sure', t('resetAll'), 'line small', 1)}<p role="status" class="er">${no.rs || ''}</p>${CL.signedIn() && CL.user ? `<h3>${t('acAll')}</h3>${ui.del ? `<p>${t('acAllSure')}</p><div class="acts">${btn('acAllYes', t('acDelYes'), 'red small')}${btn('acDel', t('cancel'), 'line small')}</div>` : btn('acDel', t('acAll'), 'line small', 1)}` : ''}</div></div></div></section>`;
  };
  const drawCharts = () => document.querySelectorAll('[data-ch]').forEach(el => {
    const W = st.stats.week(ui.week), wd = d => date(d, { weekday: 'short' }), full = d => date(d, { weekday: 'long', day: 'numeric', month: 'short' });
    if (el.dataset.ch === 'q') MQ.charts.bars(el, W.map(d => ({ label: wd(d.d), v: [d.first, d.n - d.first], tip: `${full(d.d)}: ${d.n}. ${t('c_first')}: ${d.first}` })), { series: ['s1', 's2'] });
    if (el.dataset.ch === 't') MQ.charts.bars(el, W.map(d => ({ label: wd(d.d), v: [Math.round(d.sec / 60)], tip: `${full(d.d)}: ${mins(d.sec) || '0 min'}` })), { series: ['s1'] });
    if (el.dataset.ch === 'a') { const ds = [...new Set(st.S.hist.map(h => h.day))].sort().slice(-14); MQ.charts.line(el, ds.map(d => { const s = st.stats.day(d); return { label: date(d, { day: 'numeric', month: 'numeric' }), v: s.acc, tip: `${full(d)}: ${pc(s.acc)} % (${s.first} / ${s.n})` }; })); }
  });

  /* ---------- Frame, routing and events ---------- */
  const SCREENS = { home, practice, play, mistakes, achievements, tutor: tutorView, parents, author, account: accountView };
  const frame = () => { const a = $('#acc'); a.hidden = !CL.on; a.textContent = t(CL.signedIn() ? 'account' : 'signIn'); a.toggleAttribute('aria-current', ui.view === 'account'); };
  const render = focus => {
    frame();
    document.documentElement.lang = L(); document.title = `Math Quest · ${t('tagline')}`; $('#tag').textContent = t('tagline');
    $('#nav').innerHTML = ['home', 'practice', 'mistakes', 'achievements', 'tutor'].map(v => `<a href="#${v}" ${ui.view === v || (v === 'practice' && ui.view === 'play') ? 'aria-current="page"' : ''}>${t(v)}</a>`).join('');
    $('#par').textContent = t('parents'); $('#par').toggleAttribute('aria-current', ui.view === 'parents'); $('#lang').setAttribute('aria-label', t('language')); $('#lang').innerHTML = [['en', 'English'], ['sv', 'Svenska']].map(([k, n]) => `<button type="button" data-a="lang" data-v="${k}" lang="${k}" aria-pressed="${L() === k}"><span class="lw">${n}</span><span class="ls">${k.toUpperCase()}</span></button>`).join('');
    $('#skip').textContent = t('skiplink'); $('#foot').innerHTML = `<p>${t('foot')}</p><a href="#author" ${ui.view === 'author' ? 'aria-current="page"' : ''}>${t('author')}</a>`; $('#store').innerHTML = st.persistent ? '' : `<p>${t('noStore')}</p>`;
    $('#app').innerHTML = SCREENS[ui.view](); $('#app').className = 'v-' + ui.view; drawCharts(); $('#tip').hidden = true;
    if (focus) { const e = $(focus); if (e) e.focus({ preventScroll: focus === '#app' }); }
  };
  const go = (v, top = true) => { ui.view = VIEWS.includes(v) ? v : 'home'; ui.note = {}; ui.sure = false; if (v !== 'parents') { ui.unlocked = false; ui.del = null; } if (v !== 'account') ui.reg = ui.regErr = ui.unsent = null; if (location.hash.slice(1) !== ui.view) location.hash = ui.view; render(); if (top) scrollTo(0, 0); };
  const begin = o => { st.start(o); ui.res = ui.msg = ui.tut = null; ui.showSol = 0; go('play'); };
  const redo = id => { const m = st.S.mist.find(x => x.id === +id); return m; };
  const calm = () => { const e = document.activeElement; return ui.view !== 'play' && !ui.editNick && !(e && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.tagName) && $('#app').contains(e) && e.type !== 'checkbox'); };
  const A = {
    acIn: () => CL.signIn(), acTry: () => CL.again(), acUse: async v => { ui.res = ui.tut = null; await CL.use(v === '1'); render(); },
    acOut: async v => { ui.res = ui.tut = null; const r = await CL.signOut(v === '1'); ui.unsent = r === 'unsent'; if (r === true) ui.reg = null; render(); },
    acDel: v => { ui.del = v || null; render(); }, acAllYes: async () => { ui.del = null; if (await CL.deleteAccount()) go('home'); else render(); },
    go: v => go(v), lang: v => { st.S.lang = v; st.save(); render(); }, nick: () => { ui.editNick = true; render('#nick'); },
    daily: () => begin({ mode: 'daily' }), resume: () => go('play'), quick: v => begin({ mode: 'topic', topic: v, n: 10 }),
    isle: v => { ui.setup.mode = 'topic'; const w = MQ.TOPICS.filter(x => x.dom === v); ui.setup.topic = w.sort((a, b) => (st.mastery(a.id) || 0) - (st.mastery(b.id) || 0))[0].id; go('practice'); $('#dom-' + v).scrollIntoView({ block: 'center' }); },
    start: () => { const s = ui.setup; begin({ mode: s.mode, topic: s.topic, level: s.mode === 'olympiad' ? 5 : s.level || null, n: s.mode === 'topic' ? s.n : undefined }); },
    key: v => { const i = $('#ans'); const [a, b] = [i.selectionStart, i.selectionEnd]; i.value = i.value.slice(0, a) + v + i.value.slice(b); i.focus(); i.setSelectionRange(a + v.length, a + v.length); i.dispatchEvent(new Event('input', { bubbles: true })); },
    retry: () => { ui.res = null; st.item().draft = ''; st.save(); render('#ans'); if (!$('#ans')) { const r = $('[name=ans]'); r && r.focus(); } },
    hint: () => { st.hint(); render(); }, reveal: () => { const it = st.item(); if (it.status === 'solved') ui.showSol = st.S.session.idx + 1; else { st.reveal(); } render(); const s = $('.sol'); s && s.scrollIntoView({ block: 'nearest' }); },
    next: () => { st.next(); ui.res = ui.msg = ui.tut = null; ui.showSol = 0; render(st.S.session.done ? '#app' : '#q'); scrollTo(0, 0); },
    ask: async v => {
      const s = active(), use = ui.view === 'play' || ui.tutTopic === '', it = use && s ? st.item() : null;
      if (it && it.status === 'open' && (v === 'hint' || v === 'example')) { if (v === 'hint') st.hint(); else if (!it.hints) st.hint(); }
      const last = it && it.tries[it.tries.length - 1]; const r = await MQ.tutor.ask(v, { question: it ? it.q : null, topic: ui.tutTopic, hints: it ? it.hints : 0, lastTry: last ? { raw: last.raw, ok: last.ok, work: it.work } : null });
      ui.tut = { i: v, parts: r.parts }; render(); const b = $('.bub'); b && b.scrollIntoView({ block: 'nearest' });
    },
    filter: v => { ui.filter = v; ui.touched = true; render(); }, mOpen: v => { ui.open = ui.open === +v ? null : +v; render(); },
    mRetry: v => { const m = redo(v); begin({ mode: 'review', plan: [{ top: m.q.topic, mis: m.id, same: true }] }); },
    mSim: v => { const m = redo(v), c = /^claim_/.test(m.q.tpl); begin({ mode: 'topic', plan: Array.from({ length: 5 }, () => ({ top: m.q.topic, tpl: c ? undefined : m.q.tpl, lvl: m.q.level })) }); },
    reviewAll: () => begin({ mode: 'review', plan: st.dueMistakes().slice(0, 10).map(m => ({ top: m.q.topic, mis: m.id })) }),
    lock: () => { ui.unlocked = false; render(); }, wk: v => { ui.week = st.addDays(ui.week, +v); render(); }, sure: v => { ui.sure = v === '1'; render(); },
    copy: async () => { const b = st.backup(); try { await navigator.clipboard.writeText(b); ui.note = { bk: t('copied') }; } catch { ui.bk = b; ui.note = { bk: t('copyFail') }; } render(); },
    restore: () => { const ok = st.restore($('#bk').value); ui.bk = ''; ui.note = { bk: t(ok ? 'restoreOk' : 'restoreNo') }; render(); },
    resetT: () => { const v = $('#rt').value; st.reset(v); ui.note = { rs: t('topicDone', { t: TN(v) }) }; render(); }, resetYes: () => { st.reset('all'); ui.sure = false; ui.res = ui.tut = null; ui.note = { rs: t('resetDone') }; render(); }
  };
  const F = {
    reg: async () => {
      const me = CL.me, keep = !!ui.reg.keep, p = readReg(me); ui.note = {}; if (!p) { render(); const e = $('[aria-invalid]') || $('#r_ok'); return e && e.focus(); }
      const b = $('.reg .btn'); b.disabled = true; const r = me ? await CL.edit(p) : await CL.register(p, keep);
      if (r) { ui.reg = ui.regErr = null; ui.res = ui.tut = null; if (FULL === false || !me) { st.S.nick = p.nickname; if (st.S.cloud) st.S.cloud.nick = p.nickname; st.save(true); } ui.note = { reg: t('r_saved') }; } render();
    },
    nick: () => { st.S.nick = $('#nick').value.trim().slice(0, 16); st.save(); ui.editNick = false; render(); },
    check: () => {
      const it = st.item(), c = $('[name=ans]:checked');
      const raw = it.q.choices ? (c ? c.value : '') : $('#ans').value; it.draft = raw; if ($('#work')) it.work = $('#work').value; if ($('#why')) it.why = $('#why').value;
      ui.res = { ...st.submit(raw, it.why), idx: st.S.session.idx }; render(); $('#fb').scrollIntoView({ block: 'nearest' }); if (!['correct', 'wrong'].includes(ui.res.status) && $('#ans')) $('#ans').focus();
      else if (ui.res.status !== 'correct') { const b = $('[data-a=retry]'); b && b.focus({ preventScroll: true }); } else { const b = $('[data-a=next]'); b && b.focus({ preventScroll: true }); }
    },
    pinNew: () => { const p = $('#pin').value; if (!/^\d{4}$/.test(p)) { ui.note = { pin: t('pinFmt') }; return render('#pin'); } st.parent.set(p); ui.unlocked = true; ui.note = {}; render(); },
    pin: () => { if (st.parent.ok($('#pin').value)) { ui.unlocked = true; ui.note = {}; ui.week = null; render(); } else { ui.note = { pin: t('badPin') }; render('#pin'); } },
    forgot: () => { if (+$('#fg').value === ui.fg[0] * ui.fg[1]) { st.parent.clear(); ui.fg = null; } render('#pin'); }
  };
  $('#skip').addEventListener('click', e => { e.preventDefault(); $('#app').focus(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.v); });
  document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f; if (F[f]) F[f](); });
  let act = Date.now();
  document.addEventListener('input', e => {
    act = Date.now(); const k = e.target.dataset.i, it = ui.view === 'play' && active() && st.item(); if (!it) return;
    if (k) { it[k] = e.target.value; if (k === 'draft') { $('#read').innerHTML = readBack(it); if (ui.res && !['correct', 'wrong'].includes(ui.res.status)) { ui.res = null; $('#fb').innerHTML = ''; } } st.save(); }
    /* Editing after a wrong answer turns "try again" back into "check". */
    const rb = $('[data-a=retry]'); if (rb && (k === 'draft' || k === 'why' || e.target.name === 'ans')) { rb.removeAttribute('data-a'); rb.type = 'submit'; rb.textContent = t('check'); }
    if (e.target.name === 'ans') { it.draft = e.target.value; st.save(); }
  });
  document.addEventListener('input', e => { const k = e.target.dataset.r; if (k && ui.reg) ui.reg[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
  document.addEventListener('change', e => {
    const n = e.target.name, c = e.target.dataset.c;
    if (n === 'mode') { ui.setup.mode = e.target.value; render(); $('[name=mode]:checked').focus(); } if (n === 'topic') { ui.setup.topic = e.target.value; const x = $('.opts small'); if (x && !ui.setup.level) x.textContent = t('autoNow', { n: st.top(ui.setup.topic).lvl }); }
    if (c === 'level' || c === 'n') { ui.setup[c] = +e.target.value; render('#' + e.target.id); } if (c === 'tutTopic') { ui.tutTopic = e.target.value; ui.tut = null; render('#tt'); }
  });
  /* Ctrl/Cmd + Enter in the working box checks the answer. */
  document.addEventListener('keydown', e => { act = Date.now(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.id === 'work') F.check(); });
  document.addEventListener('pointerdown', () => { act = Date.now(); });
  const tip = e => { const r = e.target.closest && e.target.closest('[data-tip]'), T = $('#tip'); if (!r) { T.hidden = true; return; } T.textContent = r.dataset.tip; T.hidden = false; const b = r.getBoundingClientRect(); T.style.left = Math.max(8, Math.min(innerWidth - T.offsetWidth - 8, b.left + b.width / 2 - T.offsetWidth / 2)) + 'px'; T.style.top = Math.max(8, b.top - T.offsetHeight - 4) + 'px'; };
  ['pointerover', 'focusin'].forEach(x => document.addEventListener(x, tip));
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== ui.view) { if (v === 'tutor') ui.tutTopic = active() ? '' : ui.tutTopic || 'frac'; go(v); } });
  addEventListener('storage', e => { if (e.key === 'mathquest.v1') { st.load(); render(); } });
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; drawCharts(); } });
  /* Time counts only while the question screen is visible and used within the last 90 seconds. */
  let n = 0; setInterval(() => { if (document.hidden || ui.view !== 'play' || !active() || st.item().status === 'solved' || Date.now() - act > 90000) return; st.tick(1); if (++n % 10 === 0) st.save(); }, 1000);
  addEventListener('pagehide', () => { if (active()) st.save(); });
  /* News from the sync: redraw, but never while someone is answering or typing. */
  CL.listen(changed => { if (calm() && (changed || ui.view === 'account')) render(); else frame(); });
  if (CL.back) history.replaceState(null, '', location.pathname + location.search + '#account');
  const v0 = location.hash.slice(1); if (v0 === 'tutor' && active()) ui.tutTopic = ''; ui.view = VIEWS.includes(v0) && (v0 !== 'play' || st.S.session) ? v0 : 'home'; render();
}
