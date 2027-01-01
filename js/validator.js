/* MathQuest · answer validator. Deterministic JavaScript only; no AI takes part in scoring.
   check(question, raw) -> {status:'correct'|'wrong'|'form'|'invalid'|'empty', code?, value?}
   Only 'correct' and 'wrong' count as an attempt. */
(() => {
  const M = MQ.math;
  const U = { // unit: [dimension, factor to base]
    mm: ['len', '1/1000'], cm: ['len', '1/100'], dm: ['len', '1/10'], m: ['len', 1], km: ['len', 1000],
    mg: ['mass', '1/1000'], g: ['mass', 1], hg: ['mass', 100], kg: ['mass', 1000], ton: ['mass', 1000000],
    ml: ['vol', '1/1000'], cl: ['vol', '1/100'], dl: ['vol', '1/10'], l: ['vol', 1], liter: ['vol', 1], litre: ['vol', 1], litres: ['vol', 1],
    s: ['time', '1/60'], sek: ['time', '1/60'], sec: ['time', '1/60'], min: ['time', 1], minutes: ['time', 1], minuter: ['time', 1], h: ['time', 60], tim: ['time', 60], timmar: ['time', 60], hours: ['time', 60], hour: ['time', 60], timme: ['time', 60],
    kr: ['money', 1], sek_: ['money', 1], kronor: ['money', 1], öre: ['money', '1/100'],
    'cm²': ['area', '1/10000'], 'dm²': ['area', '1/100'], 'm²': ['area', 1],
    '%': ['pct', 1], '°': ['ang', 1], degrees: ['ang', 1], grader: ['ang', 1], '°c': ['temp', 1], c: ['temp', 1]
  };
  const unitOf = u => {
    u = u.toLowerCase().replace(/(cm|dm|m)2$/, '$1²').replace(/^kvadrat(cm|m)$/, '$1²');
    return U[u] || null;
  };
  const bad = code => ({ status: 'invalid', code });
  const form = code => ({ status: 'form', code });
  const LIT = /^-?\d+(\.\d+)?$/, FRAC = /^-?\d+\/-?\d+$/, MIX = /^-?\(\d+\+\d+\/\d+\)$/;

  /* Splits "2.5 m" into number and unit; adds "1 h 20 min". */
  const quantity = (q, raw) => {
    let s = String(raw).replace(/[\u00a0\u202f]/g, ' ').trim().replace(/^(x|n|y|a)\s*=\s*/i, '').replace(/[.!]$/, '');
    const want = q.unit ? unitOf(q.unit) : null;
    const comp = /^(\d+(?:[.,]\d+)?)\s*([a-zåäö]+)\s+(?:and |och )?(\d+(?:[.,]\d+)?)\s*([a-zåäö]+)$/i.exec(s);
    if (comp && want) {
      const a = unitOf(comp[2]), b = unitOf(comp[4]);
      if (a && b && a[0] === want[0] && b[0] === want[0]) {
        if (q.form === 'unit') return { err: form('unit') };
        const tot = M.add(M.mul(M.from(comp[1].replace(',', '.')), M.from(a[1])), M.mul(M.from(comp[3].replace(',', '.')), M.from(b[1])));
        return { s: 'x', v: M.div(tot, M.from(want[1])), lit: true };
      }
    }
    const m = /^(.*?[\d)])\s*([a-zåäö°%][a-zåäö°²2 ]*|%|°)$/i.exec(s);
    let scale = null, pct = false;
    if (m) {
      let name = m[2].trim();
      if (want && want[0] === 'time' && name === 'm') name = 'min';
      if (want && want[0] === 'temp' && name === '°') name = '°c';
      if (want && want[0] === 'money' && /^sek$/i.test(name)) name = 'kr';
      const u = unitOf(name);
      s = m[1];
      if (want) {
        if (!u) return { err: form('unitUnknown') };
        if (u[0] !== want[0]) return { err: form('unitOther') };
        const same = M.eq(M.from(u[1]), M.from(want[1]));
        if (!same && q.form === 'unit') return { err: form('unit') };
        if (!same) scale = M.div(M.from(u[1]), M.from(want[1]));
      } else if (u && u[0] === 'pct') pct = true;
    }
    return { s: M.normalise(s), scale, pct };
  };

  const parseTime = raw => {
    const m = /^(?:kl\.?\s*)?(\d{1,2})\s*[:.]\s*(\d{2})(?:\s*(am|pm))?$/i.exec(String(raw).trim());
    if (!m) return null;
    let h = +m[1]; const mi = +m[2];
    if (m[3]) h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0);
    return h < 24 && mi < 60 ? h * 60 + mi : null;
  };

  const checkExpr = (q, raw) => {
    let s = M.normalise(raw).toLowerCase().replace(/^[ys]\s*=\s*/, '');
    const v = q.vr || 'x';
    if (!new RegExp(v).test(s)) { try { M.evaluate(s); } catch (e) { return bad(e.code || 'syntax'); } return q.noVar ? { status: 'wrong' } : form('needVar'); }
    try {
      const same = [2, 3, 7, 11].every(k => {
        const env = { [v]: M.fr(k) };
        return M.eq(M.evaluate(s, env), M.evaluate(q.a, env));
      });
      if (same && q.form === 'simple' && (s.split(v).length > 2 || (s.match(/(^|[+\-*(])\d+(?=[+\-)]|$)/g) || []).length > 1)) return form('simplifyExpr');
      return { status: same ? 'correct' : 'wrong', value: s };
    } catch (e) { return bad(e.code || 'syntax'); }
  };

  const ideas = (q, text) => {
    const t = String(text || '').toLowerCase();
    return q.ideas.map(k => ({ label: k.t, found: new RegExp(k.re, 'i').test(t) }));
  };

  const check = (q, raw, text) => {
    if (q.type === 'choice' || q.type === 'claim') {
      if (raw === '' || raw == null) return { status: 'empty' };
      if (q.type === 'claim' && String(text || '').trim().length < 8) return form('needWhy');
      return { status: +raw === q.a ? 'correct' : 'wrong', value: +raw };
    }
    if (raw == null || !String(raw).trim()) return { status: 'empty' };
    if (String(raw).length > 80) return bad('big');
    try {
      if (q.type === 'text') {
        const s = String(raw).replace(/\s/g, '').toUpperCase();
        if (q.alpha && !new RegExp(`^[${q.alpha}]+$`).test(s)) return bad(q.alpha === '01' ? 'binary' : 'roman');
        return { status: s === q.a ? 'correct' : 'wrong', value: s };
      }
      if (q.type === 'time') {
        const t = parseTime(raw);
        return t == null ? bad('time') : { status: t === q.a ? 'correct' : 'wrong', value: t };
      }
      if (q.type === 'coord') {
        const m = /^\(?\s*([-−]?\d+)\s*[,;|]\s*([-−]?\d+)\s*\)?$/.exec(String(raw).trim());
        if (!m) return bad('coord');
        const p = [m[1], m[2]].map(x => +x.replace('−', '-'));
        const ok = p[0] === q.a[0] && p[1] === q.a[1];
        return { status: ok ? 'correct' : 'wrong', value: p, swapped: !ok && p[0] === q.a[1] && p[1] === q.a[0] };
      }
      if (q.type === 'expr') return checkExpr(q, raw);

      const Q = quantity(q, raw);
      if (Q.err) return Q.err;
      const target = M.from(q.a);
      let v;
      if (Q.lit) v = Q.v;
      else {
        const s = Q.s.replace(/\s+/g, ''), lit = LIT.test(s), frac = FRAC.test(s), mix = MIX.test(s);
        v = M.evaluate(s);
        if (!lit && !frac && !mix) return form('single');
        if (Q.pct) { if (q.form === 'decimal' || q.type === 'number') return form('noPct'); v = M.div(v, M.fr(100)); }
        if (Q.scale) v = M.mul(v, Q.scale);
        if (q.type !== 'fraction' && !lit) return form(q.type === 'decimal' ? 'decimal' : 'single');
        const ok = M.eq(v, target);
        if (q.type === 'fraction') {
          if (q.form === 'simplest' && ok && !Q.pct) {
            if (lit && target.d !== 1) return form('asFraction');
            const p = s.replace(/[()]/g, '').split(/[+/]/).map(Number);
            const [n, d] = mix ? [p[1], p[2]] : p;
            if (!lit && (M.gcd(n, d) > 1 || (mix && Math.abs(n) >= d))) return form('simplify');
          }
          if (q.form === 'mixed' && ok) {
            if (!mix) return form('mixed');
            const p = s.replace(/[()-]/g, '').split(/[+/]/).map(Number);
            if (p[1] >= p[2]) return form('mixed');
          }
          if (!ok && lit && /\.\d\d/.test(s) && Math.abs(M.num(v) - M.num(target)) < 0.006) return form('exact');
        }
      }
      let ok = M.eq(v, target);
      // English style thousands comma: 1,250
      if (!ok && /^-?[1-9]\d{0,2}(,\d{3})+\b/.test(String(raw).trim())) {
        const alt = M.from(/^-?[\d,]+/.exec(String(raw).trim())[0].replace(/,/g, ''));
        if (M.eq(alt, target)) { v = alt; ok = true; }
      }
      return { status: ok ? 'correct' : 'wrong', value: M.num(v), exact: v };
    } catch (e) {
      if (e instanceof M.MathError) return bad(e.code === 'variable' ? 'syntax' : e.code);
      throw e;
    }
  };

  /* Looks for a likely cause of a wrong answer. Returns {code}|{text}|null. Never includes the answer. */
  const diagnose = (q, res) => {
    if (!res || res.status !== 'wrong') return null;
    if (res.swapped) return { code: 'd_swapped' };
    const v = res.value;
    if (q.type === 'choice' || q.type === 'claim') { const c = q.choices[v]; return c && c.why ? { text: c.why } : null; }
    if (typeof v !== 'number') return null;
    const a = q.type === 'time' ? q.a : M.num(M.from(q.a));
    const near = (x, y) => Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(y));
    for (const [x, en, sv] of q.traps || []) if (near(v, typeof x === 'string' ? M.num(M.from(x)) : x) && !near(x, a)) return { text: [en, sv] };
    if (a && near(v, -a)) return { code: 'd_sign' };
    for (const k of [10, 100, 1000]) if (a && (near(v, a * k) || near(v, a / k))) return { code: 'd_ten' };
    if (q.type === 'number' && Math.abs(v - a) === 1) return { code: 'd_one' };
    if (q.type === 'number' && Number.isInteger(a) && a > 99 && Math.abs(v - a) % 10 === 0 && Math.abs(v - a) <= 100) return { code: 'd_carry' };
    return null;
  };
  MQ.validator = { check, diagnose, ideas, parseTime };
})();
