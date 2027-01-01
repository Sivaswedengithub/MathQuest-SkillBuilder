/* MathQuest · math core: exact fractions, a safe expression parser (no eval), number formatting. */
globalThis.MQ = globalThis.MQ || {};
(() => {
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  class MathError extends Error { constructor(code) { super(code); this.code = code; } }
  const fr = (n, d = 1) => {
    if (d === 0) throw new MathError('div0');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); n /= g; d /= g;
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw new MathError('big');
    return { n: n === 0 ? 0 : n, d };
  };
  const add = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => fr(a.n * b.n, a.d * b.d);
  const div = (a, b) => fr(a.n * b.d, a.d * b.n);
  const eq = (a, b) => a.n === b.n && a.d === b.d;
  const num = a => a.n / a.d;
  /* Turns "12.5", 12.5 or "3/4" into an exact fraction. */
  const from = v => {
    const s = String(v);
    if (s.includes('/')) { const [n, d] = s.split('/'); return fr(+n, +d); }
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
    if (!m) throw new MathError('syntax');
    const dec = m[3] || '';
    if ((m[2] + dec).length > 14) throw new MathError('big');
    return fr((m[1] ? -1 : 1) * +(m[2] + dec), 10 ** dec.length);
  };
  /* Normalises what a child may type: 3,5 · 12 500 · 3×4 · 8:2 · 1 3/4 · − */
  const normalise = raw => String(raw)
    .replace(/[\u00a0\u202f\u2009]/g, ' ').trim()
    .replace(/[−–—]/g, '-').replace(/[×·∙•⋅]/g, '*').replace(/÷/g, '/')
    .replace(/(\d)\s*:\s*(?=\d)/g, '$1/')
    .replace(/(\d)\s*[xX]\s*(?=\d)/g, '$1*')
    .replace(/(\d),(?=\d)/g, '$1.')
    .replace(/(\d) (?=\d{3}(?![\d/]))/g, '$1')
    .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, '($1+$2/$3)');

  /* Recursive descent parser. Supports + - * / ( ) %, one-letter variables and 3x, 2(x+1). */
  const evaluate = (src, env = {}) => {
    const s = src.replace(/\s+/g, ''); let i = 0, depth = 0;
    if (!s) throw new MathError('syntax');
    if (s.length > 120) throw new MathError('big');
    const expr = () => { let v = term(); while (s[i] === '+' || s[i] === '-') { const o = s[i++]; const r = term(); v = o === '+' ? add(v, r) : sub(v, r); } return v; };
    const term = () => {
      let v = unary();
      for (;;) {
        if (s[i] === '*') { i++; v = mul(v, unary()); }
        else if (s[i] === '/') { i++; v = div(v, unary()); }
        else if (s[i] === '(' || /[a-z]/i.test(s[i] || '')) v = mul(v, atom());
        else return v;
      }
    };
    const unary = () => { if (s[i] === '-') { i++; return mul(fr(-1), unary()); } if (s[i] === '+') { i++; return unary(); } return atom(); };
    const atom = () => {
      if (s[i] === '(') {
        if (++depth > 20) throw new MathError('big');
        i++; const v = expr(); if (s[i] !== ')') throw new MathError('syntax'); i++; depth--; return v;
      }
      const m = /^\d+(\.\d+)?/.exec(s.slice(i));
      if (m) { i += m[0].length; let v = from(m[0]); if (s[i] === '%') { i++; v = mul(v, fr(1, 100)); } return v; }
      const c = (s[i] || '').toLowerCase();
      if (c && c in env) { i++; return env[c]; }
      throw new MathError(/[a-zåäö]/i.test(c) ? 'variable' : 'syntax');
    };
    const v = expr();
    if (i < s.length) throw new MathError('syntax');
    return v;
  };

  /* Text mark-up used by every question: {3/4} = fraction, #12.5# = number shown in the current language. */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fnum = (x, lang) => {
    let [a, b] = String(Math.abs(+x) >= 1e6 || String(x).length < 15 ? x : +(+x).toFixed(6)).split('.');
    const neg = a[0] === '-'; if (neg) a = a.slice(1);
    if (a.length > 3) a = a.replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (neg ? '−' : '') + a + (b ? (lang === 'sv' ? ',' : '.') + b : '');
  };
  const common = (s, lang) => {
    s = s.replace(/#(-?[\d.]+)#/g, (_, x) => fnum(x, lang)).replace(/(^|[\s(])-(?=\d)/g, '$1−');
    return lang === 'sv' ? s.replace(/×/g, '·').replace(/ ÷ /g, ' / ') : s;
  };
  const pick = (t, lang) => t == null ? '' : typeof t === 'string' ? t : Array.isArray(t) ? t[lang === 'sv' ? 1 : 0] : (t[lang] ?? t.en);
  const html = (t, lang) => common(esc(pick(t, lang)).replace(/&#39;/g, '’'), lang)
    .replace(/\{([^{}/]+)\/([^{}/]+)\}/g, '<span class="fr"><span>$1</span><span class="sr">/</span><span>$2</span></span>')
    .replace(/\n/g, '<br>');
  const plain = (t, lang) => common(pick(t, lang), lang).replace(/[{}]/g, '');
  const fracStr = a => a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
  const mixedText = a => {
    if (a.d === 1) return `#${a.n}#`;
    const w = Math.trunc(Math.abs(a.n) / a.d), r = Math.abs(a.n) % a.d, sg = a.n < 0 ? '−' : '';
    return sg + (w ? w + ' ' : '') + `{${r}/${a.d}}`;
  };
  MQ.math = { gcd, lcm, fr, add, sub, mul, div, eq, num, from, normalise, evaluate, MathError, fracStr, mixedText };
  MQ.text = { esc, html, plain, pick, fnum };
})();
