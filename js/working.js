/* MathQuest · working analyser. Reads the child's steps line by line and checks the arithmetic.
   It reports only what it could read: lines without "=" are never judged. */
(() => {
  const M = MQ.math;
  const clean = s => s.replace(/[{}#]/g, '').replace(/²/g, '').replace(/\b(kr|cm|mm|dm|km|m|kg|hg|g|dl|cl|ml|l|min|tim|h|st|°c)\b\.?/gi, ' ').replace(/[°]/g, '');
  const OPS = [['mul', /\*/], ['div', /\//], ['sub', /\d\s*-/], ['add', /\+/]];
  /* Returns equation checks for one line. */
  const readLine = (line, q) => {
    if (/\d{1,2}:\d{2}\b/.test(line) && q && (q.type === 'time' || q.topic === 'units')) return null;
    let s = clean(line).replace(/^\s*(step|steg)?\s*\d+\s*[).:]\s+/i, '');
    if (!s.includes('=')) return null;
    const vr = q && q.vr, hasVar = vr && new RegExp(`(^|[^a-zåäö])\\d*${vr}([^a-zåäö]|$)`, 'i').test(s);
    if (!hasVar) s = s.replace(/[a-zåäö]{2,}|[a-wyzåäö]/gi, ' ');
    const parts = s.split('=').map(p => M.normalise(p.replace(/[,.;!?]\s*$/, '')));
    if (parts.length < 2 || parts.some(p => !p.trim())) return null;
    const env = hasVar && q.x != null ? { [vr]: M.from(q.x) } : {};
    let vals;
    try { vals = parts.map(p => M.evaluate(p, env)); } catch (e) { return e.code === 'div0' ? { ok: false, div0: true, vals: [] } : null; }
    const ok = vals.every(v => M.eq(v, vals[0]));
    let chain = false;
    if (!ok && parts.length > 2) { // "2+3=5*4=20": right sums, equals sign misused
      chain = parts.every((p, i) => {
        if (!i) return true;
        const lead = /^-?\d+(\.\d+)?/.exec(p.replace(/\s/g, ''));
        return lead && M.eq(M.from(lead[0]), vals[i - 1]);
      });
    }
    const op = (OPS.find(([, r]) => r.test(parts[0])) || [null])[0];
    return { ok: ok || chain, chain, vals, left: vals[0], op, hasVar };
  };

  /* Values that a good solution passes through, taken from the worked solution. */
  const milestones = q => {
    const out = [];
    for (const s of q.steps) for (const m of MQ.text.pick(s, 'en').replace(/[{}#]/g, '').matchAll(/=\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)/g)) {
      try { out.push(M.from(m[1])); } catch { /* not a number */ }
    }
    return out;
  };

  const analyse = (q, text, answerOk) => {
    const lines = String(text || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30);
    const read = lines.map((l, i) => ({ n: i + 1, line: l, r: readLine(l, q) })).filter(x => x.r);
    const res = { lines: lines.length, checked: read.length, errors: [], chain: false, dims: { accuracy: answerOk ? 'good' : 'work', concepts: null, method: null, strategy: null } };
    if (!read.length) return res;
    const ms = milestones(q);
    let final = null; try { if (/number|decimal|fraction/.test(q.type)) final = M.from(q.a); } catch { /* none */ }
    const goal = v => ms.some(m => M.eq(m, v)) || (final && M.eq(final, v));
    let hits = 0;
    for (const x of read) {
      if (x.r.chain) res.chain = true;
      if (!x.r.ok) res.errors.push({ step: x.n, op: x.r.op, div0: !!x.r.div0, setupOk: !!x.r.left && goal(x.r.left) });
      if (x.r.vals.some(goal) || (x.r.hasVar && x.r.ok)) hits++;
    }
    res.hits = hits;
    res.methodRightCalcWrong = res.errors.some(e => e.setupOk);
    const only = [...ms, ...(final ? [final] : [])].filter((m, i, a) => a.findIndex(k => M.eq(k, m)) === i).length;
    res.dims.method = res.errors.length ? 'work' : 'good';
    res.dims.concepts = hits ? 'good' : 'unsure';
    res.dims.strategy = hits >= Math.min(2, only) ? 'good' : hits ? 'part' : 'unsure';
    res.reachedAnswer = !!final && read.some(x => x.r.ok && M.eq(x.r.vals[x.r.vals.length - 1], final));
    res.solid = !res.errors.length && hits > 0;
    return res;
  };
  MQ.working = { analyse, readLine, milestones };
})();
