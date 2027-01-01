/* MathQuest · question templates, part 1: Numbers and Algebra.
   def(id, topic, [levels], (r, lv) => question). Texts are [English, Swedish]; a plain string works for both.
   Every number in a question, its answer and its worked steps comes from the same variables. */
(() => {
  const M = MQ.math;
  MQ.TEMPLATES = [];
  const def = MQ.def = (id, top, lv, fn, o = {}) => MQ.TEMPLATES.push({ id, top, lv, fn, ...o });
  const d = MQ.d = x => `#${+(+x).toFixed(6)}#`;
  const rd = MQ.rd = x => +(+x).toFixed(6);
  const NAMES = MQ.NAMES = ['Elsa', 'Ali', 'Noor', 'Liam', 'Maja', 'Hugo', 'Amina', 'Nils', 'Saga', 'Leo', 'Freja', 'Omar'];
  /* Builds shuffled choices. Each option is text or [text, whyWrong]. */
  const C = MQ.choices = (r, right, wrong) => {
    const all = r.shuffle([{ t: right, ok: 1 }, ...wrong.map(w => w && w.why ? w : { t: w })]);
    return { type: 'choice', choices: all.map(({ t, why }) => ({ t, why })), a: all.findIndex(x => x.ok) };
  };
  const F = (n, dd) => `{${n}/${dd}}`;

  /* ---------- Place value ---------- */
  def('place_digit', 'place', [1, 2, 3], (r, lv) => {
    if (lv < 3) {
      const len = lv === 1 ? 4 : 5, ds = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len), i = r.i(0, len - 2), n = +ds.join(''), v = ds[i] * 10 ** (len - 1 - i);
      return { type: 'number', a: v, p: [`What is the digit ${ds[i]} worth in the number ${d(n)}?`, `Vad är siffran ${ds[i]} värd i talet ${d(n)}?`],
        h: ['Count the places from the right: ones, tens, hundreds, thousands.', 'Räkna platserna från höger: ental, tiotal, hundratal, tusental.'],
        s: [[`The digit ${ds[i]} has ${len - 1 - i} digits to the right of it, so each one is worth ${d(10 ** (len - 1 - i))}.`, `Siffran ${ds[i]} har ${len - 1 - i} siffror till höger om sig, så varje är värd ${d(10 ** (len - 1 - i))}.`], `${ds[i]} × ${d(10 ** (len - 1 - i))} = ${d(v)}`],
        traps: [[ds[i], 'That is the digit itself. Think about which place it stands in.', 'Det är själva siffran. Tänk på vilken plats den står på.']] };
    }
    const [x, y, z] = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), which = r.i(0, 1), n = rd(x + y / 10 + z / 100), g = which ? z : y, v = rd(which ? z / 100 : y / 10);
    return { type: 'decimal', a: v, p: [`What is the digit ${g} worth in ${d(n)}? Answer with a decimal number.`, `Vad är siffran ${g} värd i ${d(n)}? Svara med ett decimaltal.`],
      h: ['The first place after the decimal point is tenths. The next one is hundredths.', 'Första platsen efter decimaltecknet är tiondelar. Nästa är hundradelar.'],
      s: [which ? [`${g} stands in the hundredths place.`, `${g} står på hundradelsplatsen.`] : [`${g} stands in the tenths place.`, `${g} står på tiondelsplatsen.`], `${g} × ${d(which ? 0.01 : 0.1)} = ${d(v)}`],
      traps: [[g, 'That is the digit itself. Is it ones, tenths or hundredths?', 'Det är själva siffran. Är det ental, tiondelar eller hundradelar?']] };
  });
  def('place_shift', 'place', [2, 3, 4], (r, lv) => {
    const divi = lv > 2 && r.i(0, 1), k = r.pick(lv === 2 || divi ? [10, 100] : [10, 100, 1000]), base = lv === 2 ? r.i(12, 98) / 10 : r.i(112, 988) / 100;
    const n = rd(base), v = divi ? rd(n / k) : rd(n * k), z = String(k).length - 1;
    return { type: 'decimal', a: v, p: `${d(n)} ${divi ? '÷' : '×'} ${d(k)} = ?`,
      h: divi ? ['Every digit gets a smaller value when you divide. Move each digit one place to the right for every zero.', 'Varje siffra får ett mindre värde när du dividerar. Flytta varje siffra ett steg åt höger för varje nolla.'] : ['Every digit gets a larger value when you multiply. Move each digit one place to the left for every zero.', 'Varje siffra får ett större värde när du multiplicerar. Flytta varje siffra ett steg åt vänster för varje nolla.'],
      s: [[`${d(k)} has ${z} zero${z > 1 ? 's' : ''}, so the digits move ${z} place${z > 1 ? 's' : ''}.`, `${d(k)} har ${z} ${z > 1 ? 'nollor' : 'nolla'}, så siffrorna flyttas ${z} steg.`], `${d(n)} ${divi ? '÷' : '×'} ${d(k)} = ${d(v)}`] };
  });
  def('place_order', 'place', [1, 2, 3], (r, lv) => {
    const a = r.i(3, 9), b = r.i(1, a - 1), e = r.i(1, 9);
    const big = lv === 1 ? rd(a + b / 10) : rd(a / 10);
    const w = lv === 1 ? [rd(b + a / 10), rd(b + 0.9), rd(a + b / 10 - 0.1)] : [rd(b / 10 + 0.09), rd(b / 10 + e / 1000), rd(a / 100 + (lv === 3 ? e / 1000 : 0))];
    const why = ['Compare the tenths first. A longer number is not always a larger number.', 'Jämför tiondelarna först. Ett längre tal är inte alltid ett större tal.'];
    return { ...C(r, d(big), [...new Set(w)].filter(x => x !== big).map(x => ({ t: d(x), why }))), p: ['Which number is the largest?', 'Vilket tal är störst?'],
      h: ['Compare from the left: first ones, then tenths, then hundredths.', 'Jämför från vänster: först ental, sedan tiondelar och sedan hundradelar.'],
      s: [lv === 1 ? [`Compare the ones first, then the tenths.`, `Jämför entalen först och sedan tiondelarna.`] : ['Give all numbers equally many decimals by adding zeros at the end.', 'Ge alla tal lika många decimaler genom att skriva nollor på slutet.'], [`${d(big)} is the largest number.`, `${d(big)} är störst.`]] };
  });
  def('place_mid', 'place', [4], r => {
    const a = r.i(1, 8), t = r.pick([10, 100]), lo = rd(a / t), hi = rd((a + 1) / t), v = rd((lo + hi) / 2);
    return { type: 'decimal', a: v, p: [`Which number is exactly halfway between ${d(lo)} and ${d(hi)}?`, `Vilket tal ligger precis mitt emellan ${d(lo)} och ${d(hi)}?`], vis: { k: 'line', min: lo, max: hi, step: rd((hi - lo) / 10), ends: 1 },
      h: [`Write one more decimal on both numbers. ${d(lo)} is the same as ${lo.toFixed(t === 10 ? 2 : 3)}.`.replace(/as ([\d.]+)\./, 'as $1.'), `Skriv en decimal till på båda talen. ${d(lo)} är lika mycket som ${lo.toFixed(t === 10 ? 2 : 3).replace('.', ',')}.`],
      s: [`${d(lo)} + ${d(hi)} = ${d(lo + hi)}`, `${d(lo + hi)} ÷ 2 = ${d(v)}`] };
  });
  def('place_build', 'place', [4, 5], (r, lv) => {
    const ds = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, lv === 4 ? 3 : 4), up = [...ds].sort((x, y) => x - y), lo = +up.join(''), hi = +[...up].reverse().join('');
    return { type: 'number', a: hi - lo, p: [`Use the digits ${ds.join(', ')} once each. What is the difference between the largest and the smallest number you can make?`, `Använd siffrorna ${ds.join(', ')} en gång var. Hur stor är skillnaden mellan det största och det minsta talet du kan bilda?`],
      h: ['For the largest number, the largest digit should stand in the place that is worth the most.', 'I det största talet ska den största siffran stå på den plats som är värd mest.'],
      s: [[`The largest number is ${d(hi)} and the smallest is ${d(lo)}.`, `Det största talet är ${d(hi)} och det minsta är ${d(lo)}.`], `${d(hi)} − ${d(lo)} = ${d(hi - lo)}`],
      traps: [[hi, 'That is the largest number. Now you need the smallest one and the difference.', 'Det är det största talet. Nu behöver du det minsta och skillnaden.']] };
  }, { oly: 1 });

  /* ---------- Four operations ---------- */
  def('ops_add', 'ops', [1, 2], (r, lv) => {
    const top = lv === 1 ? 480 : 4800, a = r.i(top / 4 | 0, top), b = r.i(top / 8 | 0, top / 2 | 0), m = r.i(0, 1) && a > b;
    const u = lv === 1 ? 100 : 1000, bu = Math.floor(b / u) * u, rest = b - bu;
    return { type: 'number', a: m ? a - b : a + b, p: `${d(a)} ${m ? '−' : '+'} ${d(b)} = ?`,
      h: m ? ['Take away the big part first, then the rest. Or write the numbers under each other.', 'Ta bort den stora delen först och sedan resten. Eller ställ upp talen under varandra.'] : ['Put hundreds with hundreds, tens with tens and ones with ones.', 'Lägg ihop hundratal för sig, tiotal för sig och ental för sig.'],
      s: bu ? [`${d(a)} ${m ? '−' : '+'} ${d(bu)} = ${d(m ? a - bu : a + bu)}`, `${d(m ? a - bu : a + bu)} ${m ? '−' : '+'} ${d(rest)} = ${d(m ? a - b : a + b)}`] : [[`Start with the tens, then the ones.`, `Börja med tiotalen och ta sedan entalen.`], `${d(a)} ${m ? '−' : '+'} ${d(b)} = ${d(m ? a - b : a + b)}`] };
  });
  def('ops_mul', 'ops', [1, 2, 3], (r, lv) => {
    const a = lv === 1 ? r.i(12, 49) : lv === 2 ? r.i(112, 489) : r.i(13, 48), b = lv === 3 ? r.i(12, 29) : r.i(3, 9), big = lv === 3 ? Math.floor(b / 10) * 10 : lv === 2 ? Math.floor(a / 100) * 100 : Math.floor(a / 10) * 10;
    const s = lv === 3 ? [`${a} × ${big} = ${d(a * big)}`, `${a} × ${b - big} = ${d(a * (b - big))}`, `${d(a * big)} + ${d(a * (b - big))} = ${d(a * b)}`] : [`${big} × ${b} = ${d(big * b)}`, `${a - big} × ${b} = ${d((a - big) * b)}`, `${d(big * b)} + ${d((a - big) * b)} = ${d(a * b)}`];
    if (lv === 3 && b % 10 === 0) s.splice(1, 2);
    return { type: 'number', a: a * b, p: `${a} × ${b} = ?`, h: lv === 3 ? [`Split ${b} into tens and ones. Multiply ${a} by each part.`, `Dela upp ${b} i tiotal och ental. Multiplicera ${a} med varje del.`] : [`Split ${a} into easier parts, for example ${big} and ${a - big}.`, `Dela upp ${a} i enklare delar, till exempel ${big} och ${a - big}.`], s,
      traps: [[a + b, 'You added the numbers. Look at the sign between them.', 'Du adderade talen. Titta på tecknet mellan dem.']] };
  });
  def('ops_div', 'ops', [1, 2, 3], (r, lv) => {
    const b = r.i(3, 9), q = lv === 1 ? r.i(4, 12) : lv === 2 ? r.i(13, 49) : r.i(112, 240), a = b * q, big = Math.floor(q / 10) * 10 * b;
    return { type: 'number', a: q, p: `${d(a)} ÷ ${b} = ?`, h: [`Think: how many times does ${b} go into ${d(a)}? Start with an easy part.`, `Tänk: hur många gånger går ${b} i ${d(a)}? Börja med en enkel del.`],
      s: lv === 1 || big === a ? [[`Use the ${b} times table.`, `Använd ${b}:ans tabell.`], `${q} × ${b} = ${d(a)}`, `${d(a)} ÷ ${b} = ${q}`] : [`${d(big)} ÷ ${b} = ${big / b}`, `${d(a - big)} ÷ ${b} = ${(a - big) / b}`, `${big / b} + ${(a - big) / b} = ${q}`] };
  });
  def('ops_order', 'ops', [3, 4], (r, lv) => {
    const a = r.i(3, 20), b = r.i(3, 9), c = r.i(3, 9), e = r.i(2, 9);
    if (lv === 3) return { type: 'number', a: a + b * c, p: `${a} + ${b} × ${c} = ?`, h: ['Multiplication and division come before addition and subtraction.', 'Multiplikation och division räknas före addition och subtraktion.'],
      s: [`${b} × ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`], traps: [[(a + b) * c, 'You counted from left to right. Which operation has to come first?', 'Du räknade från vänster till höger. Vilket räknesätt ska komma först?']] };
    return { type: 'number', a: (a + b) * c - e, p: `(${a} + ${b}) × ${c} − ${e} = ?`, h: ['Brackets first, then multiplication, then subtraction.', 'Parentesen först, sedan multiplikation och sedan subtraktion.'],
      s: [`${a} + ${b} = ${a + b}`, `${a + b} × ${c} = ${(a + b) * c}`, `${(a + b) * c} − ${e} = ${(a + b) * c - e}`], traps: [[a + b * c - e, 'The brackets have to be worked out first.', 'Parentesen måste räknas ut först.'], [(a + b) * (c - e), 'Multiply before you subtract.', 'Multiplicera innan du subtraherar.']] };
  });
  def('ops_bus', 'ops', [3, 4], (r, lv) => {
    const c = lv === 3 ? r.pick([8, 12, 15, 20]) : r.pick([24, 32, 45]), k = r.i(4, 9), rem = r.i(1, c - 1), n = c * k + rem;
    return { type: 'number', a: k + 1, p: [`${n} pupils are going on a trip. Each minibus holds ${c} pupils. How many buses are needed so that everyone gets a seat?`, `${n} elever ska åka på utflykt. I varje buss får det plats ${c} elever. Hur många bussar behövs för att alla ska få plats?`],
      h: ['What happens to the pupils who are left over when the full buses have gone?', 'Vad händer med eleverna som blir över när de fulla bussarna har åkt?'],
      s: [`${k} × ${c} = ${k * c}`, `${n} − ${k * c} = ${rem}`, [`${rem} pupils are left and need one more bus.`, `${rem} elever är kvar och behöver en buss till.`], `${k} + 1 = ${k + 1}`],
      traps: [[k, 'Then some pupils would be left behind. Check how many seats that gives.', 'Då blir några elever kvar. Kontrollera hur många platser det ger.']] };
  });
  def('ops_remainder', 'ops', [4, 5], (r, lv) => {
    const b = r.i(6, 9), q = lv === 4 ? r.i(8, 19) : r.i(21, 48), rem = r.i(2, b - 1);
    return { type: 'number', a: b * q + rem, p: [`A secret number is divided by ${b}. The result is ${q} with remainder ${rem}. What is the secret number?`, `Ett hemligt tal divideras med ${b}. Resultatet blir ${q} och resten är ${rem}. Vilket är det hemliga talet?`],
      h: ['Work backwards. Which operation undoes division?', 'Arbeta baklänges. Vilket räknesätt är motsatsen till division?'], s: [`${b} × ${q} = ${b * q}`, `${b * q} + ${rem} = ${b * q + rem}`],
      traps: [[b * q, 'Very close. What should happen with the remainder?', 'Mycket nära. Vad ska hända med resten?'], [b * q - rem, 'The remainder was left over, so it has to be put back.', 'Resten blev över, så den måste läggas tillbaka.']] };
  }, { oly: 1 });

  /* ---------- Fractions ---------- */
  def('frac_shade', 'frac', [1], r => {
    const n = r.pick([4, 5, 6, 8, 10]), on = r.i(1, n - 1);
    return { type: 'fraction', a: `${on}/${n}`, vis: { k: 'bar', parts: n, on }, p: ['What fraction of the bar is coloured?', 'Hur stor del av stapeln är färgad?'],
      h: ['Count all the parts first. That is the denominator.', 'Räkna alla delar först. Det är nämnaren.'], s: [[`The bar has ${n} equal parts, and ${on} of them ${on > 1 ? 'are' : 'is'} coloured.`, `Stapeln har ${n} lika stora delar och ${on} av dem är ${on > 1 ? 'färgade' : 'färgad'}.`], [`The fraction is ${F(on, n)}.`, `Bråket är ${F(on, n)}.`]],
      traps: [[`${on}/${n - on}`, 'You compared coloured with white parts. The denominator is all the parts.', 'Du jämförde färgade med vita delar. Nämnaren är alla delar.'], [`${n - on}/${n}`, 'That is the part that is not coloured.', 'Det är den del som inte är färgad.']] };
  });
  def('frac_equiv', 'frac', [1, 2], (r, lv) => {
    const b = r.i(2, lv === 1 ? 5 : 8), a = r.i(1, b - 1), k = r.i(2, lv === 1 ? 4 : 7);
    return { type: 'number', a: a * k, p: [`${F(a, b)} = ${F('?', b * k)}. Which number should replace the question mark?`, `${F(a, b)} = ${F('?', b * k)}. Vilket tal ska stå i stället för frågetecknet?`],
      h: [`What has ${b} been multiplied by to become ${b * k}?`, `Vad har ${b} multiplicerats med för att bli ${b * k}?`], s: [`${b} × ${k} = ${b * k}`, `${a} × ${k} = ${a * k}`],
      traps: [[a + b * k - b, 'You added the same number. Equal fractions are made by multiplying.', 'Du adderade samma tal. Lika stora bråk får man genom att multiplicera.']] };
  });
  def('frac_simplify', 'frac', [2, 3], (r, lv) => {
    let b, a; do { b = r.i(2, lv === 2 ? 6 : 9); a = r.i(1, b - 1); } while (M.gcd(a, b) > 1);
    const k = r.i(2, lv === 2 ? 5 : 8);
    return { type: 'fraction', form: 'simplest', a: `${a}/${b}`, p: [`Write ${F(a * k, b * k)} in its simplest form.`, `Skriv ${F(a * k, b * k)} i enklaste form.`], h: ['Find a number that both the numerator and the denominator can be divided by.', 'Hitta ett tal som både täljaren och nämnaren kan divideras med.'],
      s: [[`Both numbers can be divided by ${k}.`, `Båda talen kan divideras med ${k}.`], `${a * k} ÷ ${k} = ${a}`, `${b * k} ÷ ${k} = ${b}`, [`The answer is ${F(a, b)}.`, `Svaret är ${F(a, b)}.`]] };
  });
  def('frac_of', 'frac', [2, 3], (r, lv) => {
    const b = r.pick(lv === 2 ? [2, 3, 4, 5] : [4, 5, 6, 8]), a = lv === 2 ? (b === 2 ? 1 : r.i(1, b - 1)) : r.i(2, b - 1), one = r.i(3, 12), n = r.pick(NAMES);
    return { type: 'number', a: a * one, p: [`${n} has ${b * one} marbles and gives away ${F(a, b)} of them. How many marbles does ${n} give away?`, `${n} har ${b * one} kulor och ger bort ${F(a, b)} av dem. Hur många kulor ger ${n} bort?`],
      h: [`First find out how many marbles ${F(1, b)} is.`, `Ta först reda på hur många kulor ${F(1, b)} är.`], s: a === 1 ? [[`${F(1, b)} means one of ${b} equal parts.`, `${F(1, b)} betyder en av ${b} lika stora delar.`], `${b * one} ÷ ${b} = ${one}`] : [`${b * one} ÷ ${b} = ${one}`, `${one} × ${a} = ${one * a}`],
      traps: [[one, 'That is one part. How many parts do you need?', 'Det är en del. Hur många delar behöver du?'], [b * one - a * one, 'That is how many are left.', 'Det är så många som är kvar.']] };
  });
  def('frac_add', 'frac', [2, 3, 4], (r, lv) => {
    let b1, b2, a1, a2;
    if (lv === 2) { b1 = b2 = r.i(5, 10); a1 = r.i(1, b1 - 3); a2 = r.i(1, b1 - a1 - 1); }
    else if (lv === 3) { b1 = r.i(2, 5); b2 = b1 * r.i(2, 3); a1 = r.i(1, b1 - 1); a2 = r.i(1, b2 - 1); }
    else { [b1, b2] = r.pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [4, 6]]); a1 = r.i(1, b1 - 1); a2 = r.i(1, b2 - 1); }
    const L = M.lcm(b1, b2), n1 = a1 * L / b1, n2 = a2 * L / b2, sum = M.fr(n1 + n2, L);
    const s = [];
    if (b1 !== b2) s.push([`Use the same denominator, ${L}. Then ${F(a1, b1)} is ${F(n1, L)} and ${F(a2, b2)} is ${F(n2, L)}.`, `Använd samma nämnare, ${L}. Då är ${F(a1, b1)} samma som ${F(n1, L)} och ${F(a2, b2)} samma som ${F(n2, L)}.`]);
    else s.push(['The parts are equally big, so you only add the numerators.', 'Delarna är lika stora, så du adderar bara täljarna.']);
    s.push(`${n1} + ${n2} = ${n1 + n2}`, [`The sum is ${F(n1 + n2, L)}.` + (sum.d !== L ? ` It can also be written as ${M.mixedText(sum)}.` : ''), `Summan är ${F(n1 + n2, L)}.` + (sum.d !== L ? ` Det kan också skrivas ${M.mixedText(sum)}.` : '')]);
    return { type: 'fraction', a: M.fracStr(sum), p: `${F(a1, b1)} + ${F(a2, b2)} = ?`, h: b1 === b2 ? ['Are the parts equally big? Then what do you add?', 'Är delarna lika stora? Vad ska du då addera?'] : ['The parts are not equally big. Can you write both fractions with the same denominator?', 'Delarna är inte lika stora. Kan du skriva båda bråken med samma nämnare?'], s,
      traps: [[`${a1 + a2}/${b1 + b2}`, 'It looks like you added the denominators too. The denominator only tells how big the parts are.', 'Det ser ut som att du adderade nämnarna också. Nämnaren berättar bara hur stora delarna är.']] };
  });
  def('frac_largest', 'frac', [3], r => {
    const a = r.i(1, 4), ds = r.shuffle([5, 6, 7, 8, 9, 10]).slice(0, 3).sort((x, y) => x - y), why = ['When the numerators are the same, more parts means smaller parts.', 'När täljarna är lika betyder fler delar att varje del är mindre.'];
    return { ...C(r, F(a, ds[0]), ds.slice(1).map(x => ({ t: F(a, x), why }))), p: ['Which fraction is the largest?', 'Vilket bråk är störst?'], h: ['The numerators are the same. Think about how big each part is.', 'Täljarna är lika. Tänk på hur stor varje del är.'],
      s: [['All the fractions have the same number of parts.', 'Alla bråken har lika många delar.'], [`The parts are largest when the whole is cut into few parts, so ${F(a, ds[0])} is the largest.`, `Delarna är störst när det hela delas i få delar, så ${F(a, ds[0])} är störst.`]] };
  });
  def('frac_mixed', 'frac', [3, 4], (r, lv) => {
    const b = r.i(3, lv === 3 ? 6 : 9), w = r.i(1, lv === 3 ? 3 : 6), x = r.i(1, b - 1), n = w * b + x;
    return { type: 'fraction', form: 'mixed', a: M.fracStr(M.fr(n, b)), p: [`Write ${F(n, b)} as a mixed number, for example 1 1/2.`, `Skriv ${F(n, b)} i blandad form, till exempel 1 1/2.`], h: [`How many whole ones can you make from ${n} parts when ${b} parts make a whole?`, `Hur många hela kan du göra av ${n} delar när ${b} delar blir en hel?`],
      s: [`${w} × ${b} = ${w * b}`, `${n} − ${w * b} = ${x}`, [`You get ${w} whole and ${F(x, b)} left over: ${w} ${F(x, b)}.`, `Du får ${w} hela och ${F(x, b)} över: ${w} ${F(x, b)}.`]] };
  });
  def('frac_whole', 'frac', [4, 5], (r, lv) => {
    const b = r.i(3, lv === 4 ? 5 : 9), a = r.i(2, b - 1), one = r.i(3, 12);
    return { type: 'number', a: b * one, p: [`${F(a, b)} of a class's library books are fiction. That is ${a * one} books. How many books are there in total?`, `${F(a, b)} av klassens biblioteksböcker är skönlitteratur. Det är ${a * one} böcker. Hur många böcker finns det totalt?`],
      h: [`${a * one} books are ${a} parts. How many books are in one part?`, `${a * one} böcker är ${a} delar. Hur många böcker är en del?`], s: [`${a * one} ÷ ${a} = ${one}`, `${one} × ${b} = ${one * b}`], traps: [[one, 'That is one part. The whole has more parts.', 'Det är en del. Det hela har fler delar.']] };
  });
  def('frac_cake', 'frac', [5], r => {
    const a = r.i(3, 5), b = r.i(2, 4), A = M.fr(a - 1, a), left = M.mul(A, M.fr(b - 1, b)), n1 = r.pick(NAMES);
    return { type: 'fraction', a: M.fracStr(left), p: [`${n1} eats ${F(1, a)} of a cake. A friend then eats ${F(1, b)} of what is left. What fraction of the whole cake remains?`, `${n1} äter ${F(1, a)} av en tårta. En kompis äter sedan ${F(1, b)} av det som är kvar. Hur stor del av hela tårtan finns kvar?`],
      h: ['Draw the cake as a bar. Shade what is eaten first, then look only at the rest.', 'Rita tårtan som en stapel. Skugga det som äts först och titta sedan bara på resten.'],
      s: [`1 − 1/${a} = ${A.n}/${A.d}`, [`The friend leaves ${F(b - 1, b)} of ${F(A.n, A.d)}.`, `Kompisen lämnar ${F(b - 1, b)} av ${F(A.n, A.d)}.`], `${A.n}/${A.d} × ${b - 1}/${b} = ${M.fracStr(left)}`],
      traps: [[M.fracStr(M.sub(M.sub(M.fr(1), M.fr(1, a)), M.fr(1, b))), 'The friend ate a part of what was left, not of the whole cake.', 'Kompisen åt en del av det som var kvar, inte av hela tårtan.']] };
  }, { oly: 1 });

  /* ---------- Decimals ---------- */
  def('dec_add', 'dec', [1, 2, 3], (r, lv) => {
    let a = r.i(12, 89) / 10, b = lv === 1 ? r.i(11, 79) / 10 : r.i(105, 795) / 100; if (lv === 3) a = r.i(8, 19) + r.i(1, 9) / 10;
    const m = lv === 1 ? r.i(0, 1) && a > b : lv === 3, v = rd(m ? a - b : a + b), w = Math.floor(b), x = rd(b - w), mid = rd(m ? a - w : a + w);
    return { type: 'decimal', a: v, p: `${d(a)} ${m ? '−' : '+'} ${d(b)} = ?`, h: ['Keep the decimal points under each other. Tenths go with tenths.', 'Skriv decimaltecknen under varandra. Tiondelar hör ihop med tiondelar.'],
      s: x ? [`${d(a)} ${m ? '−' : '+'} ${w} = ${d(mid)}`, `${d(mid)} ${m ? '−' : '+'} ${d(x)} = ${d(v)}`] : [['Work with the whole numbers.', 'Räkna med de hela talen.'], `${d(a)} ${m ? '−' : '+'} ${d(b)} = ${d(v)}`] };
  });
  def('dec_mul', 'dec', [2, 3], (r, lv) => {
    const n = lv === 2 ? r.i(12, 49) : r.i(105, 695), t = lv === 2 ? 10 : 100, a = rd(n / t), b = r.i(3, 9), v = rd(a * b);
    return { type: 'decimal', a: v, p: `${d(a)} × ${b} = ?`, h: [`Think of ${d(a)} as ${n} ${t === 10 ? 'tenths' : 'hundredths'}.`, `Tänk på ${d(a)} som ${n} ${t === 10 ? 'tiondelar' : 'hundradelar'}.`],
      s: [`${n} × ${b} = ${d(n * b)}`, t === 10 ? ['These are tenths, so divide by 10.', 'Det är tiondelar, så dividera med 10.'] : ['These are hundredths, so divide by 100.', 'Det är hundradelar, så dividera med 100.'], `${d(n * b)} ÷ ${t} = ${d(v)}`] };
  });
  def('dec_change', 'dec', [1, 2], (r, lv) => {
    const a = r.i(12, 38) + (lv === 1 ? 0.5 : r.pick([0.25, 0.5, 0.75, 0.9])), b = r.i(8, 29) + (lv === 1 ? 0 : 0.5), t = rd(a + b), n = r.pick(NAMES);
    return { type: 'decimal', unit: 'kr', a: rd(100 - t), p: [`${n} buys a sandwich for ${d(a)} kr and a juice for ${d(b)} kr, and pays with 100 kr. How much change does ${n} get?`, `${n} köper en smörgås för ${d(a)} kr och en juice för ${d(b)} kr och betalar med 100 kr. Hur mycket får ${n} tillbaka?`],
      h: ['How much does it cost altogether?', 'Hur mycket kostar det tillsammans?'], s: [`${d(a)} + ${d(b)} = ${d(t)}`, `100 − ${d(t)} = ${d(100 - t)}`], traps: [[t, 'That is the total price. How much is left of 100 kr?', 'Det är det sammanlagda priset. Hur mycket är kvar av 100 kr?']] };
  });
  def('dec_div', 'dec', [3, 4], (r, lv) => {
    const q = lv === 3 ? r.i(11, 48) / 10 : r.i(105, 395) / 100, b = r.i(3, 8), a = rd(q * b), t = lv === 3 ? 10 : 100;
    return { type: 'decimal', unit: 'm', a: q, p: [`A ribbon is ${d(a)} m long. It is cut into ${b} equal pieces. How long is each piece?`, `Ett band är ${d(a)} m långt. Det klipps i ${b} lika långa bitar. Hur lång är varje bit?`], h: [`Write ${d(a)} as ${t === 10 ? 'tenths' : 'hundredths'} and share it into ${b} parts.`, `Skriv ${d(a)} som ${t === 10 ? 'tiondelar' : 'hundradelar'} och dela i ${b} delar.`],
      s: [`${d(a)} × ${t} = ${d(rd(a * t))}`, `${d(rd(a * t))} ÷ ${b} = ${rd(q * t)}`, `${rd(q * t)} ÷ ${t} = ${d(q)}`] };
  });
  def('dec_small', 'dec', [4], r => {
    const x = r.i(2, 9), y = r.i(2, 9), b = r.i(0, 1) ? 10 : 100, v = rd(x / 10 * y / b);
    return { type: 'decimal', a: v, p: `${d(x / 10)} × ${d(y / b)} = ?`, h: ['Multiply the digits first. Then think: is the answer smaller or larger than the numbers you started with?', 'Multiplicera siffrorna först. Tänk sedan: blir svaret mindre eller större än talen du började med?'],
      s: [`${x} × ${y} = ${x * y}`, [`Tenths times ${b === 10 ? 'tenths' : 'hundredths'} make ${b === 10 ? 'hundredths' : 'thousandths'}.`, `Tiondelar gånger ${b === 10 ? 'tiondelar' : 'hundradelar'} blir ${b === 10 ? 'hundradelar' : 'tusendelar'}.`], `${x * y} ÷ ${d(10 * b)} = ${d(v)}`] };
  });
  def('dec_same', 'dec', [4, 5], (r, lv) => {
    const k = r.i(3, lv === 4 ? 4 : 7), one = r.i(8, 24) + 0.5, pen = r.i(5, 19) + (lv === 4 ? 0 : 0.5), t = rd(k * one + pen);
    return { type: 'decimal', unit: 'kr', a: one, p: [`${k} notebooks and one pen cost ${d(t)} kr. The pen costs ${d(pen)} kr. What does one notebook cost?`, `${k} skrivhäften och en penna kostar ${d(t)} kr. Pennan kostar ${d(pen)} kr. Vad kostar ett skrivhäfte?`], h: ['Take away the pen first. What is left is only notebooks.', 'Ta bort pennan först. Det som är kvar är bara skrivhäften.'],
      s: [`${d(t)} − ${d(pen)} = ${d(rd(k * one))}`, `${d(rd(k * one))} ÷ ${k} = ${d(one)}`], traps: [[rd(k * one), 'That is what all the notebooks cost together.', 'Det är vad alla skrivhäften kostar tillsammans.']] };
  });

  /* ---------- Percent ---------- */
  def('pct_grid', 'pct', [1], r => {
    const on = r.i(3, 97);
    return { type: 'number', unit: '%', a: on, vis: { k: 'grid100', on }, p: ['The large square has 100 small squares. What percentage is coloured?', 'Den stora kvadraten har 100 små rutor. Hur många procent är färgade?'], h: ['Each full row has 10 squares.', 'Varje hel rad har 10 rutor.'], s: [[`${Math.floor(on / 10)} full rows and ${on % 10} more squares are coloured.`, `${Math.floor(on / 10)} hela rader och ${on % 10} rutor till är färgade.`], `${Math.floor(on / 10)} × 10 + ${on % 10} = ${on}`], traps: [[100 - on, 'That is the part that is not coloured.', 'Det är den del som inte är färgad.']] };
  });
  def('pct_form', 'pct', [1, 2, 3], (r, lv) => {
    if (lv === 2 && r.i(0, 1)) { const x = r.i(1, 99); return { type: 'number', unit: '%', a: x, p: [`Write ${d(x / 100)} as a percentage.`, `Skriv ${d(x / 100)} i procentform.`], h: ['How many hundredths is it?', 'Hur många hundradelar är det?'], s: [[`${d(x / 100)} is ${x} hundredths.`, `${d(x / 100)} är ${x} hundradelar.`], `${d(x / 100)} × 100 = ${x}`] }; }
    const [n, b] = r.pick(lv === 1 ? [[1, 2], [1, 4], [1, 10], [3, 10], [7, 10]] : lv === 2 ? [[3, 4], [1, 5], [2, 5], [3, 5], [9, 10]] : [[7, 20], [9, 25], [11, 50], [13, 20], [17, 25], [3, 20], [4, 25], [31, 50]]), k = 100 / b;
    return { type: 'number', unit: '%', a: n * k, p: [`Write ${F(n, b)} as a percentage.`, `Skriv ${F(n, b)} i procentform.`], h: ['Percent means hundredths. What do you multiply the denominator by to get 100?', 'Procent betyder hundradelar. Vad ska du multiplicera nämnaren med för att få 100?'], s: [`${b} × ${k} = 100`, `${n} × ${k} = ${n * k}`], traps: [[b, 'That is the denominator. How many hundredths is the fraction?', 'Det är nämnaren. Hur många hundradelar är bråket?']] };
  });
  def('pct_of', 'pct', [2, 3], (r, lv) => {
    const p = r.pick(lv === 2 ? [10, 25, 50, 20] : [5, 15, 30, 35, 60, 75]), n = r.i(2, lv === 2 ? 12 : 15) * (p === 25 || p === 75 ? 4 : 20) * (p === 25 || p === 75 ? r.i(1, 4) : 1), v = p * n / 100;
    const s = p === 25 || p === 75 ? [`${n} ÷ 4 = ${n / 4}`, p === 75 ? `${n / 4} × 3 = ${v}` : ['25 % is one quarter, so this is the answer.', '25 % är en fjärdedel, så detta är svaret.']] : p === 50 ? [['50 % is half.', '50 % är hälften.'], `${n} ÷ 2 = ${v}`] : p === 10 ? [['10 % is one tenth.', '10 % är en tiondel.'], `${n} ÷ 10 = ${v}`] : [[`10 % is ${d(n / 10)}.`, `10 % är ${d(n / 10)}.`], `${n} ÷ 10 = ${d(n / 10)}`, `${d(n / 10)} × ${d(p / 10)} = ${v}`];
    return { type: 'number', a: v, p: [`What is ${p} % of ${n}?`, `Hur mycket är ${p} % av ${n}?`], h: p === 25 || p === 75 ? ['25 % is the same as one quarter.', '25 % är samma sak som en fjärdedel.'] : p === 50 ? ['50 % is the same as half.', '50 % är samma sak som hälften.'] : ['Start with 10 %. That is one tenth.', 'Börja med 10 %. Det är en tiondel.'], s, traps: p === 10 ? [] : [[n / 10, 'That is 10 %. Carry on from there.', 'Det är 10 %. Fortsätt därifrån.']] };
  });
  def('pct_sale', 'pct', [3, 4], (r, lv) => {
    const p = r.pick(lv === 3 ? [10, 20, 25, 50] : [15, 30, 35, 40]), price = r.i(2, 12) * 40, off = price * p / 100;
    return { type: 'number', unit: 'kr', a: price - off, p: [`A football costs ${price} kr. In the sale the price is reduced by ${p} %. What is the new price?`, `En fotboll kostar ${price} kr. På rean sänks priset med ${p} %. Vad blir det nya priset?`], h: [`First work out how many kronor ${p} % is.`, `Räkna först ut hur många kronor ${p} % är.`], s: [`${price} × ${d(p / 100)} = ${off}`, `${price} − ${off} = ${price - off}`], traps: [[off, 'That is how much the price goes down. What do you pay?', 'Det är så mycket priset sänks. Vad får man betala?'], [price + off, 'A sale makes the price lower, not higher.', 'En rea gör priset lägre, inte högre.'], [price - p, 'Percent is not the same as kronor. Work out the percentage of the price.', 'Procent är inte samma sak som kronor. Räkna ut procenten av priset.']] };
  });
  def('pct_part', 'pct', [4], r => {
    const [n, b] = r.pick([[1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [3, 10], [7, 10]]), k = r.i(3, 6), pc = n / b * 100;
    return { type: 'number', unit: '%', a: rd(pc), p: [`${n * k} of the ${b * k} pupils in a class cycle to school. What percentage is that?`, `${n * k} av de ${b * k} eleverna i en klass cyklar till skolan. Hur många procent är det?`], h: [`Write it as a fraction, ${F(n * k, b * k)}, and simplify.`, `Skriv det som ett bråk, ${F(n * k, b * k)}, och förkorta.`], s: [[`${F(n * k, b * k)} simplifies to ${F(n, b)}.`, `${F(n * k, b * k)} kan förkortas till ${F(n, b)}.`], `${n} ÷ ${b} = ${d(n / b)}`, `${d(n / b)} × 100 = ${rd(pc)}`], traps: [[n * k, 'That is the number of pupils. Compare it with the whole class.', 'Det är antalet elever. Jämför med hela klassen.'], [rd(100 - pc), 'That is the part that does not cycle.', 'Det är den del som inte cyklar.']] };
  });
  def('pct_back', 'pct', [5], r => {
    const p = r.pick([10, 20, 25, 50]), old = r.i(2, 15) * 20, now = old * (100 - p) / 100;
    return { type: 'number', unit: 'kr', a: old, p: [`After a ${p} % discount, a game costs ${d(now)} kr. What did it cost before the discount?`, `Efter ${p} % rabatt kostar ett spel ${d(now)} kr. Vad kostade det före rabatten?`], h: [`${d(now)} kr is not 100 % of the old price. How many percent is it?`, `${d(now)} kr är inte 100 % av det gamla priset. Hur många procent är det?`], s: [`100 − ${p} = ${100 - p}`, [`So ${100 - p} % is ${d(now)} kr. Find 1 % and then 100 %.`, `Alltså är ${100 - p} % samma som ${d(now)} kr. Ta reda på 1 % och sedan 100 %.`], `${d(now)} ÷ ${100 - p} = ${d(now / (100 - p))}`, `${d(now / (100 - p))} × 100 = ${old}`], traps: [[rd(now * (100 + p) / 100), 'The discount was taken from the old price, so you cannot just add the same percentage to the new price.', 'Rabatten räknades på det gamla priset, så du kan inte bara lägga till samma procent på det nya.']] };
  }, { oly: 1 });

  /* ---------- Negative numbers ---------- */
  def('neg_line', 'neg', [1], r => {
    const v = r.i(-9, -1);
    return { type: 'number', a: v, vis: { k: 'line', min: -10, max: 5, step: 1, mark: v, labels: [-10, -5, 0, 5] }, p: ['Which number does the arrow point to?', 'Vilket tal pekar pilen på?'], h: ['Start at zero and count the steps to the left.', 'Börja på noll och räkna stegen åt vänster.'], s: [['Numbers to the left of zero are negative.', 'Tal till vänster om noll är negativa.'], `0 − ${-v} = ${d(v)}`], traps: [[-10 - v, 'Count from zero, not from the end of the line.', 'Räkna från noll, inte från slutet av linjen.']] };
  });
  def('neg_temp', 'neg', [1, 2], (r, lv) => {
    const a = r.i(1, 9), dn = a + r.i(1, lv === 1 ? 6 : 12), up = lv === 2 && r.i(0, 1);
    if (up) { const s = -r.i(5, 14), u = r.i(2, 20); return { type: 'number', unit: '°C', a: s + u, p: [`In the morning it is ${s} °C in Kiruna. During the day the temperature rises by ${u} degrees. What is the temperature then?`, `På morgonen är det ${s} °C i Kiruna. Under dagen stiger temperaturen med ${u} grader. Vad är temperaturen då?`], h: ['Move up on the thermometer. When do you pass zero?', 'Gå uppåt på termometern. När passerar du noll?'], s: [[`Start at ${s} and go up ${u} steps.`, `Börja på ${s} och gå upp ${u} steg.`], `${s} + ${u} = ${d(s + u)}`], traps: [[-s + u, 'You counted as if the start temperature was above zero.', 'Du räknade som om starttemperaturen var över noll.']] }; }
    return { type: 'number', unit: '°C', a: a - dn, p: [`It is ${a} °C in Umeå. The temperature drops by ${dn} degrees. What is the temperature now?`, `Det är ${a} °C i Umeå. Temperaturen sjunker med ${dn} grader. Vad är temperaturen nu?`], h: [`First go down ${a} steps to zero. How many steps are left?`, `Gå först ner ${a} steg till noll. Hur många steg är kvar?`], s: [`${dn} − ${a} = ${dn - a}`, [`So it is ${dn - a} degrees below zero.`, `Det är alltså ${dn - a} grader under noll.`], `${a} − ${dn} = ${d(a - dn)}`] };
  });
  def('neg_cold', 'neg', [2], r => {
    const v = r.shuffle([-14, -11, -9, -7, -5, -3, -1, 0, 2, 4]).slice(0, 4).sort((x, y) => x - y);
    return { ...C(r, `${v[0]} °C`, v.slice(1).map(x => ({ t: `${x} °C`, why: ['The coldest temperature is the one furthest down on the thermometer.', 'Den kallaste temperaturen är den som är längst ner på termometern.'] }))), p: ['Which temperature is the coldest?', 'Vilken temperatur är kallast?'], h: ['Imagine the numbers on a thermometer. Which one is furthest down?', 'Tänk dig talen på en termometer. Vilket är längst ner?'], s: [['Place the numbers on a number line.', 'Placera talen på en tallinje.'], [`${v[0]} is furthest to the left, so it is the smallest.`, `${v[0]} är längst till vänster och därför minst.`]] };
  });
  def('neg_calc', 'neg', [3], r => {
    const a = r.i(2, 15), b = r.i(2, 15), t = r.i(0, 1);
    return t ? { type: 'number', a: -a + b, p: `-${a} + ${b} = ?`, h: [`Start at ${-a} on the number line. Which way do you go?`, `Börja på ${-a} på tallinjen. Åt vilket håll går du?`], s: [[`Start at ${-a} and go ${b} steps to the right.`, `Börja på ${-a} och gå ${b} steg åt höger.`], `-${a} + ${b} = ${d(b - a)}`], traps: [[-(a + b), 'You moved to the left. Adding takes you to the right.', 'Du gick åt vänster. När du adderar går du åt höger.'], [a + b, 'Notice that the first number is negative.', 'Lägg märke till att det första talet är negativt.']] }
      : { type: 'number', a: -a - b, p: `-${a} − ${b} = ?`, h: [`Start at ${-a} on the number line. Which way do you go?`, `Börja på ${-a} på tallinjen. Åt vilket håll går du?`], s: [[`Start at ${-a} and go ${b} steps to the left.`, `Börja på ${-a} och gå ${b} steg åt vänster.`], `-${a} − ${b} = ${d(-a - b)}`], traps: [[b - a, 'You moved to the right. Subtracting takes you to the left.', 'Du gick åt höger. När du subtraherar går du åt vänster.']] };
  });
  def('neg_diff', 'neg', [3, 4], (r, lv) => {
    const lo = -r.i(4, lv === 3 ? 12 : 29), hi = r.i(2, lv === 3 ? 9 : 24);
    return { type: 'number', a: hi - lo, p: [`One day the lowest temperature was ${lo} °C and the highest was ${hi} °C. How many degrees is the difference?`, `En dag var den lägsta temperaturen ${lo} °C och den högsta ${hi} °C. Hur många grader är skillnaden?`], h: ['How far is it from the lowest temperature up to zero? And from zero to the highest?', 'Hur långt är det från den lägsta temperaturen upp till noll? Och från noll till den högsta?'], s: [[`From ${lo} to 0 there are ${-lo} degrees. From 0 to ${hi} there are ${hi} degrees.`, `Från ${lo} till 0 är det ${-lo} grader. Från 0 till ${hi} är det ${hi} grader.`], `${-lo} + ${hi} = ${hi - lo}`], traps: [[Math.abs(-lo - hi), 'The two temperatures are on different sides of zero. Count past zero.', 'Temperaturerna ligger på olika sidor om noll. Räkna förbi noll.']] };
  });
  def('neg_mid', 'neg', [4, 5], (r, lv) => {
    const h = r.i(3, lv === 4 ? 6 : 14), lo = -r.i(h + 1, 2 * h), m = lo + h, hi = lo + 2 * h;
    return { type: 'number', a: m, p: [`Which number is exactly halfway between ${lo} and ${hi}?`, `Vilket tal ligger precis mitt emellan ${lo} och ${hi}?`], h: ['How far apart are the numbers? Go half of that distance.', 'Hur långt är det mellan talen? Gå halva vägen.'], s: [[`The distance from ${lo} to ${hi} is ${2 * h} steps.`, `Avståndet från ${lo} till ${hi} är ${2 * h} steg.`], `${2 * h} ÷ 2 = ${h}`, `${lo} + ${h} = ${d(m)}`], traps: [[h, 'That is half the distance. Where do you end up if you start at the lower number?', 'Det är halva avståndet. Var hamnar du om du börjar på det lägre talet?']] };
  });
  def('neg_days', 'neg', [5], r => {
    const a = r.i(2, 8), x = r.i(5, 11), y = r.i(3, 9), end = a - x + y - x;
    return { type: 'number', unit: '°C', a: end, p: [`On Monday it was ${a} °C. On Tuesday it was ${x} degrees colder. On Wednesday it was ${y} degrees warmer than on Tuesday. On Thursday it was ${x} degrees colder than on Wednesday. What was the temperature on Thursday?`, `På måndagen var det ${a} °C. På tisdagen var det ${x} grader kallare. På onsdagen var det ${y} grader varmare än på tisdagen. På torsdagen var det ${x} grader kallare än på onsdagen. Vilken temperatur var det på torsdagen?`], h: ['Take one day at a time and write down each temperature.', 'Ta en dag i taget och skriv ner varje temperatur.'], s: [`${a} − ${x} = ${d(a - x)}`, `${a - x} + ${y} = ${d(a - x + y)}`, `${a - x + y} − ${x} = ${d(end)}`], traps: [[a - x + y, 'That is the temperature on Wednesday. One day is left.', 'Det är temperaturen på onsdagen. En dag är kvar.']] };
  }, { oly: 1 });

  /* ---------- Rounding and estimating ---------- */
  def('est_round', 'est', [1, 2, 3], (r, lv) => {
    if (lv === 3) { const n = r.i(101, 989) / 100, v = Math.round(rd(n * 100) / 10) / 10; return { type: 'decimal', a: v, p: [`Round ${d(n)} to one decimal.`, `Avrunda ${d(n)} till en decimal.`], h: ['Look at the second decimal. Is it 5 or more?', 'Titta på den andra decimalen. Är den 5 eller mer?'], s: [[`The second decimal is ${Math.round(n * 100) % 10}.`, `Den andra decimalen är ${Math.round(n * 100) % 10}.`], [`So ${d(n)} rounds to ${d(v)}.`, `Alltså avrundas ${d(n)} till ${d(v)}.`]] }; }
    const u = lv === 1 ? r.pick([10, 100]) : r.pick([100, 1000]); let n; do n = r.i(lv === 1 ? 121 : 1210, lv === 1 ? 989 : 48900); while (n % u === 0);
    const v = Math.round(n / u) * u, dg = Math.floor(n / (u / 10)) % 10, nm = { 10: ['ten', 'tiotal'], 100: ['hundred', 'hundratal'], 1000: ['thousand', 'tusental'] }[u];
    return { type: 'number', a: v, p: [`Round ${d(n)} to the nearest ${nm[0]}.`, `Avrunda ${d(n)} till närmaste ${nm[1]}.`], h: [`Look at the digit just to the right of the ${nm[0]}s place.`, `Titta på siffran precis till höger om ${nm[1]}ssiffran.`], s: [[`That digit is ${dg}, so you round ${dg >= 5 ? 'up' : 'down'}.`, `Den siffran är ${dg}, så du avrundar ${dg >= 5 ? 'uppåt' : 'nedåt'}.`], [`The answer is ${d(v)}.`, `Svaret är ${d(v)}.`]], traps: [[dg >= 5 ? v - u : v + u, 'Check if the digit to the right is 5 or more.', 'Kontrollera om siffran till höger är 5 eller mer.']] };
  });
  def('est_best', 'est', [2, 3], (r, lv) => {
    const A = r.i(2, 9) * (lv === 2 ? 10 : 100), B = r.i(2, 9) * (lv === 2 ? 1 : 10), a = A + r.pick([-2, -1, 1, 2]), b = lv === 2 ? B : B + r.pick([-1, 1]), v = A * B, why = ['Round both numbers and multiply. How many zeros should there be?', 'Avrunda båda talen och multiplicera. Hur många nollor ska det bli?'];
    return { ...C(r, d(v), [v * 10, v / 10, A + B === v ? v * 2 : A + B].map(x => ({ t: d(x), why }))), p: [`Which estimate is best for ${a} × ${b}?`, `Vilket överslag är bäst för ${a} × ${b}?`], h: [`${a} is close to ${A}.`, `${a} ligger nära ${A}.`], s: [[`Round to easy numbers.`, `Avrunda till enkla tal.`], `${A} × ${B} = ${d(v)}`] };
  });
  def('est_sense', 'est', [3, 4], (r, lv) => {
    const A = r.i(3, 9), B = r.i(2, 9) * 10, a = rd(A + r.pick([-0.1, 0.1, 0.2])), b = rd(B + r.pick([0.1, 0.2, 0.3])), v = rd(a * b), why = ['Estimate first. About how big should the answer be?', 'Gör ett överslag först. Ungefär hur stort ska svaret vara?'];
    return { ...C(r, d(v), [v / 10, v * 10, lv === 4 ? v / 100 : v * 100].map(x => ({ t: d(rd(x)), why }))), p: [`Use estimation, without calculating exactly. Which answer to ${d(a)} × ${d(b)} is reasonable?`, `Gör ett överslag utan att räkna exakt. Vilket svar på ${d(a)} × ${d(b)} är rimligt?`], h: [`Round to ${A} and ${B}.`, `Avrunda till ${A} och ${B}.`], s: [`${A} × ${B} = ${A * B}`, [`The answer should be close to ${A * B}, so ${d(v)} is reasonable.`, `Svaret ska ligga nära ${A * B}, så ${d(v)} är rimligt.`]] };
  });
  def('est_money', 'est', [1, 2], (r, lv) => {
    const A = [0, 0, 0].map(() => r.i(2, lv === 1 ? 5 : 9) * 10), x = A.map(v => v + r.pick([-2, -1, 1, 2])), v = A[0] + A[1] + A[2];
    return { type: 'number', unit: 'kr', a: v, p: [`Three things cost ${x[0]} kr, ${x[1]} kr and ${x[2]} kr. Round each price to the nearest ten. About how much do they cost together?`, `Tre saker kostar ${x[0]} kr, ${x[1]} kr och ${x[2]} kr. Avrunda varje pris till närmaste tiotal. Ungefär hur mycket kostar de tillsammans?`], h: [`${x[0]} is close to ${A[0]}.`, `${x[0]} ligger nära ${A[0]}.`], s: [[`The rounded prices are ${A.join(', ')}.`, `De avrundade priserna är ${A.join(', ')}.`], `${A.join(' + ')} = ${v}`], traps: [[x[0] + x[1] + x[2], 'That is the exact sum. Round each price first.', 'Det är den exakta summan. Avrunda varje pris först.']] };
  });
  def('est_limit', 'est', [4, 5], (r, lv) => {
    const u = lv === 4 ? 10 : 100, n = r.i(12, 89) * u, hi = r.i(0, 1), v = hi ? n + u / 2 - 1 : n - u / 2, nm = lv === 4 ? ['ten', 'tiotal'] : ['hundred', 'hundratal'];
    return { type: 'number', a: v, p: [`A whole number is rounded to the nearest ${nm[0]}. The result is ${d(n)}. What is the ${hi ? 'largest' : 'smallest'} number it could have been?`, `Ett heltal avrundas till närmaste ${nm[1]}. Resultatet blir ${d(n)}. Vilket är det ${hi ? 'största' : 'minsta'} talet det kan ha varit?`], h: [`Where is the border between rounding to ${d(n)} and rounding to the next ${nm[0]} ${hi ? 'above' : 'below'}?`, `Var går gränsen mellan att avrunda till ${d(n)} och till nästa ${nm[1]} ${hi ? 'över' : 'under'}?`], s: [`${u} ÷ 2 = ${u / 2}`, hi ? [`${d(n + u / 2)} would round up, so take one less.`, `${d(n + u / 2)} skulle avrundas uppåt, så ta ett mindre.`] : [`A number that is exactly halfway rounds up.`, `Ett tal som ligger precis mitt emellan avrundas uppåt.`], hi ? `${d(n + u / 2)} − 1 = ${d(v)}` : `${d(n)} − ${u / 2} = ${d(v)}`], traps: hi ? [[n + u / 2, 'That number is exactly on the border. Which way does it round?', 'Det talet ligger precis på gränsen. Åt vilket håll avrundas det?']] : [[n - u / 2 + 1, 'There is a number that is one smaller and still works.', 'Det finns ett tal som är ett mindre och ändå fungerar.']] };
  }, { oly: 1 });

  /* ---------- Number systems ---------- */
  const roman = MQ.roman = n => { let s = ''; for (const [v, c] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += c; n -= v; } return s; };
  const romanSplit = n => { const h = Math.floor(n / 100) * 100, t = Math.floor(n / 10) % 10 * 10, o = n % 10; return [h, t, o].filter(Boolean).map(x => [x, roman(x)]); };
  def('sys_from', 'sys', [1, 2, 3], (r, lv) => {
    const n = lv === 1 ? r.i(6, 28) : lv === 2 ? r.i(31, 89) : r.i(112, 298), sp = romanSplit(n);
    return { type: 'number', a: n, p: [`Which number is ${roman(n)} in Roman numerals?`, `Vilket tal är ${roman(n)} med romerska siffror?`], h: ['I = 1, V = 5, X = 10, L = 50 and C = 100. A smaller sign before a larger one is taken away.', 'I = 1, V = 5, X = 10, L = 50 och C = 100. Ett mindre tecken före ett större dras bort.'], s: [[`Split it: ${sp.map(([x, c]) => `${c} is ${x}`).join(', ')}.`, `Dela upp: ${sp.map(([x, c]) => `${c} är ${x}`).join(', ')}.`], sp.length > 1 ? `${sp.map(x => x[0]).join(' + ')} = ${n}` : [`The number is ${n}.`, `Talet är ${n}.`]] };
  });
  def('sys_to', 'sys', [2, 3, 4], (r, lv) => {
    const n = lv === 2 ? r.i(7, 39) : lv === 3 ? r.i(41, 99) : r.i(101, 289), sp = romanSplit(n);
    return { type: 'text', alpha: 'IVXLCDM', a: roman(n), p: [`Write ${n} with Roman numerals.`, `Skriv ${n} med romerska siffror.`], h: ['I = 1, V = 5, X = 10, L = 50, C = 100. 4 is written IV and 9 is written IX.', 'I = 1, V = 5, X = 10, L = 50, C = 100. 4 skrivs IV och 9 skrivs IX.'], s: [[`Split the number: ${sp.map(x => x[0]).join(' + ')}.`, `Dela upp talet: ${sp.map(x => x[0]).join(' + ')}.`], [`${sp.map(([x, c]) => `${x} is ${c}`).join(', ')}. Together: ${roman(n)}.`, `${sp.map(([x, c]) => `${x} är ${c}`).join(', ')}. Tillsammans: ${roman(n)}.`]] };
  });
  const bits = n => n.toString(2).split('').map((b, i, a) => +b * 2 ** (a.length - 1 - i)).filter(Boolean);
  def('sys_bin', 'sys', [3, 4], (r, lv) => {
    let n; do n = lv === 3 ? r.i(5, 15) : r.i(17, 31); while (bits(n).length < 2);
    const b = n.toString(2);
    return { type: 'number', a: n, p: [`Computers write numbers with only 0 and 1. From the right, the places are worth 1, 2, 4, 8, 16. Which ordinary number is ${b}?`, `Datorer skriver tal med bara 0 och 1. Från höger är platserna värda 1, 2, 4, 8, 16. Vilket vanligt tal är ${b}?`], h: ['Write 1, 2, 4, 8, 16 above the digits, starting from the right.', 'Skriv 1, 2, 4, 8, 16 ovanför siffrorna, från höger.'], s: [[`The ones stand in the places worth ${bits(n).join(', ')}.`, `Ettorna står på platserna som är värda ${bits(n).join(', ')}.`], `${bits(n).join(' + ')} = ${n}`], traps: [[bits(n).length, 'You counted the ones. Each place has its own value.', 'Du räknade ettorna. Varje plats har ett eget värde.']] };
  });
  def('sys_tobin', 'sys', [4, 5], (r, lv) => {
    const n = lv === 4 ? r.i(5, 15) : r.i(18, 31);
    return { type: 'text', alpha: '01', a: n.toString(2), p: [`Write the number ${n} in the binary system, using only 0 and 1. The places are worth ${lv === 4 ? '8, 4, 2, 1' : '16, 8, 4, 2, 1'}.`, `Skriv talet ${n} i det binära talsystemet, med bara 0 och 1. Platserna är värda ${lv === 4 ? '8, 4, 2, 1' : '16, 8, 4, 2, 1'}.`], h: [`Which is the largest place value that fits in ${n}?`, `Vilket är det största platsvärdet som får plats i ${n}?`], s: [[`${n} can be split into ${bits(n).join(' + ')}.`, `${n} kan delas upp i ${bits(n).join(' + ')}.`], [`Write 1 for the places you use and 0 for the others: ${n.toString(2)}.`, `Skriv 1 på platserna du använder och 0 på de andra: ${n.toString(2)}.`]] };
  });
  def('sys_max', 'sys', [5], r => {
    const k = r.i(4, 7), v = 2 ** k - 1, pl = [...Array(k)].map((_, i) => 2 ** i);
    return { type: 'number', a: v, p: [`In the binary system you only use 0 and 1. What is the largest number, in ordinary digits, that you can write with ${k} binary digits?`, `I det binära talsystemet används bara 0 och 1. Vilket är det största talet, med vanliga siffror, som du kan skriva med ${k} binära siffror?`], h: ['Try with 2 digits first, then 3. Do you see a pattern?', 'Pröva med 2 siffror först och sedan 3. Ser du ett mönster?'], s: [[`The largest number has only ones: ${'1'.repeat(k)}.`, `Det största talet har bara ettor: ${'1'.repeat(k)}.`], `${pl.join(' + ')} = ${v}`], traps: [[v + 1, 'Very close. That number needs one more digit.', 'Mycket nära. Det talet behöver en siffra till.']] };
  }, { oly: 1 });

  /* ---------- Equations ---------- */
  const eqH = ['Which operation undoes the one in the equation? Do the same on both sides.', 'Vilket räknesätt är motsatsen till det i ekvationen? Gör samma sak på båda sidor.'];
  def('eq_box', 'eq', [1], r => {
    const x = r.i(3, 15), b = r.i(3, 20), t = r.i(0, 1);
    return { type: 'number', a: x, p: t ? [`${x + b} = ? + ${b}. Which number makes both sides equal?`, `${x + b} = ? + ${b}. Vilket tal gör att båda sidor blir lika mycket?`] : [`? − ${b} = ${x - b < 0 ? 0 : x - b}. Which number makes both sides equal?`, `? − ${b} = ${x - b < 0 ? 0 : x - b}. Vilket tal gör att båda sidor blir lika mycket?`], ...(!t && x < b ? { a: b } : {}), h: ['The equals sign means that both sides are worth the same.', 'Likhetstecknet betyder att båda sidor är värda lika mycket.'], s: t ? [['Take away the number you know.', 'Ta bort talet du känner till.'], `${x + b} − ${b} = ${x}`] : [['Add back the number that was taken away.', 'Lägg tillbaka talet som togs bort.'], `${Math.max(0, x - b)} + ${b} = ${Math.max(x, b)}`], traps: t ? [[x + 2 * b, 'You added. Check by putting your number into the box.', 'Du adderade. Kontrollera genom att sätta in ditt tal.']] : [] };
  });
  def('eq_one', 'eq', [1, 2], (r, lv) => {
    const t = lv === 1 ? r.i(0, 1) : r.i(1, 3), b = r.i(3, lv === 1 ? 15 : 9), x = r.i(3, lv === 1 ? 20 : 12);
    const [l, R, s] = [[`x + ${b}`, x + b, `${x + b} − ${b} = ${x}`], [`x − ${b}`, x, `${x} + ${b} = ${x + b}`], [`${b}x`, b * x, `${b * x} ÷ ${b} = ${x}`], [`x ÷ ${b}`, x, `${x} × ${b} = ${b * x}`]][t], ans = [x, x + b, x, b * x][t];
    return { type: 'number', vr: 'x', x: ans, a: ans, p: [`Solve the equation: ${l} = ${R}`, `Lös ekvationen: ${l} = ${R}`], h: eqH, s: [[`Do the opposite operation on both sides.`, `Gör den motsatta räkneoperationen på båda sidor.`], s] };
  });
  def('eq_two', 'eq', [2, 3, 4], (r, lv) => {
    const a = r.i(2, lv === 2 ? 4 : 9), x = r.i(2, lv === 2 ? 9 : 14), b = r.i(2, 20), m = lv > 2 && r.i(0, 1) && a * x > b, c = m ? a * x - b : a * x + b;
    return { type: 'number', vr: 'x', x, a: x, p: [`Solve the equation: ${a}x ${m ? '−' : '+'} ${b} = ${c}`, `Lös ekvationen: ${a}x ${m ? '−' : '+'} ${b} = ${c}`], h: [`First get ${a}x alone on one side.`, `Se först till att ${a}x står ensamt på ena sidan.`], s: [`${c} ${m ? '+' : '−'} ${b} = ${a * x}`, [`So ${a}x is ${a * x}. Divide by ${a}.`, `Alltså är ${a}x lika med ${a * x}. Dividera med ${a}.`], `${a * x} ÷ ${a} = ${x}`], traps: [[a * x, `That is what ${a}x is worth. What is one x worth?`, `Det är vad ${a}x är värt. Vad är ett x värt?`]] };
  });
  def('eq_think', 'eq', [3, 4], (r, lv) => {
    const a = r.i(3, 8), x = r.i(4, lv === 3 ? 12 : 25), b = r.i(3, 15), c = a * x - b, n = r.pick(NAMES);
    return { type: 'number', vr: 'x', x, a: x, p: [`${n} thinks of a number, multiplies it by ${a} and subtracts ${b}. The result is ${c}. Which number was it?`, `${n} tänker på ett tal, multiplicerar det med ${a} och subtraherar ${b}. Resultatet blir ${c}. Vilket tal var det?`], h: [`Write it as an equation with x, or work backwards from ${c}.`, `Skriv det som en ekvation med x eller arbeta baklänges från ${c}.`], s: [[`The equation is ${a}x − ${b} = ${c}.`, `Ekvationen är ${a}x − ${b} = ${c}.`], `${c} + ${b} = ${c + b}`, `${c + b} ÷ ${a} = ${x}`], traps: [[c + b, 'Good start. What else happened to the number?', 'Bra början. Vad mer hände med talet?']] };
  });
  def('eq_both', 'eq', [4, 5], (r, lv) => {
    const a = r.i(3, 7), b = r.i(1, a - 1), x = r.i(2, lv === 4 ? 9 : 14), p = r.i(1, 9), q = (a - b) * x + p, k = a - b;
    return { type: 'number', vr: 'x', x, a: x, p: [`Solve the equation: ${a}x + ${p} = ${b === 1 ? '' : b}x + ${q}`, `Lös ekvationen: ${a}x + ${p} = ${b === 1 ? '' : b}x + ${q}`], h: [`Imagine a balance. Take away ${b === 1 ? 'one x' : b + 'x'} from both sides.`, `Tänk dig en våg. Ta bort ${b === 1 ? 'ett x' : b + 'x'} från båda sidor.`], s: [[`Take away ${b === 1 ? '' : b}x from both sides. Left: ${k === 1 ? '' : k}x + ${p}. Right: ${q}.`, `Ta bort ${b === 1 ? '' : b}x från båda sidor. Vänster: ${k === 1 ? '' : k}x + ${p}. Höger: ${q}.`], `${q} − ${p} = ${q - p}`, `${q - p} ÷ ${k} = ${x}`] };
  });
  def('eq_sum', 'eq', [5], r => {
    const x = r.i(5, 14), p = r.i(2, 6), m = r.i(3, 4), t = x + (x + p) + m * x, [n1, n2] = r.shuffle(NAMES);
    return { type: 'number', vr: 'x', x, a: x, p: [`${n2} is ${p} years older than ${n1}. Their mother is ${m} times as old as ${n1}. Together all three are ${t} years old. How old is ${n1}?`, `${n2} är ${p} år äldre än ${n1}. Deras mamma är ${m} gånger så gammal som ${n1}. Tillsammans är alla tre ${t} år. Hur gammal är ${n1}?`], h: [`Call ${n1}'s age x. How can you write the other two ages?`, `Kalla åldern på ${n1} för x. Hur kan du skriva de andra två åldrarna?`], s: [[`The ages are x, x + ${p} and ${m}x. Together: ${m + 2}x + ${p}.`, `Åldrarna är x, x + ${p} och ${m}x. Tillsammans: ${m + 2}x + ${p}.`], `${t} − ${p} = ${t - p}`, `${t - p} ÷ ${m + 2} = ${x}`], traps: [[x + p, `That is how old ${n2} is.`, `Så gammal är ${n2}.`], [m * x, 'That is the age of the mother.', 'Det är mammans ålder.']] };
  }, { oly: 1 });

  /* ---------- Expressions ---------- */
  def('ex_value', 'expr', [1, 2, 3], (r, lv) => {
    const a = r.i(2, 9), x = r.i(2, 9), b = r.i(1, 12), y = r.i(2, 9), c = r.i(2, 5);
    if (lv === 1) return { type: 'number', a: x + b, p: [`What is a + ${b} worth when a = ${x}?`, `Vad är värdet av a + ${b} när a = ${x}?`], h: [`Swap the letter a for the number ${x}.`, `Byt ut bokstaven a mot talet ${x}.`], s: [[`Put ${x} in place of a.`, `Sätt in ${x} i stället för a.`], `${x} + ${b} = ${x + b}`] };
    if (lv === 2) return { type: 'number', a: a * x + b, p: [`What is ${a}a + ${b} worth when a = ${x}?`, `Vad är värdet av ${a}a + ${b} när a = ${x}?`], h: [`${a}a means ${a} times a.`, `${a}a betyder ${a} gånger a.`], s: [`${a} × ${x} = ${a * x}`, `${a * x} + ${b} = ${a * x + b}`], traps: [[+(`${a}${x}`) + b, `${a}a means ${a} times a, not the two digits next to each other.`, `${a}a betyder ${a} gånger a, inte siffrorna bredvid varandra.`], [a + x + b, `${a}a means multiplication.`, `${a}a betyder multiplikation.`]] };
    return { type: 'number', a: a * x + c * y, p: [`What is ${a}a + ${c}b worth when a = ${x} and b = ${y}?`, `Vad är värdet av ${a}a + ${c}b när a = ${x} och b = ${y}?`], h: ['Work out each part first, then add.', 'Räkna ut varje del först och addera sedan.'], s: [`${a} × ${x} = ${a * x}`, `${c} × ${y} = ${c * y}`, `${a * x} + ${c * y} = ${a * x + c * y}`] };
  });
  def('ex_write', 'expr', [2, 3], (r, lv) => {
    const a = r.i(3, 8), b = r.i(2, 9) * 5;
    return lv === 2 ? { type: 'expr', vr: 'x', a: `${a}*x`, p: [`One ticket costs x kr. Write an expression for the cost of ${a} tickets.`, `En biljett kostar x kr. Skriv ett uttryck för vad ${a} biljetter kostar.`], h: ['What would you do if one ticket cost 20 kr?', 'Hur skulle du räkna om en biljett kostade 20 kr?'], s: [[`${a} tickets cost ${a} times the price of one.`, `${a} biljetter kostar ${a} gånger priset för en.`], [`The expression is ${a}x.`, `Uttrycket är ${a}x.`]] }
      : { type: 'expr', vr: 'x', a: `${a}*x+${b}`, p: [`Renting skates costs ${b} kr plus x kr per hour. Write an expression for the cost of ${a} hours.`, `Att hyra skridskor kostar ${b} kr plus x kr per timme. Skriv ett uttryck för vad ${a} timmar kostar.`], h: ['Which part of the price depends on the time, and which part does not?', 'Vilken del av priset beror på tiden och vilken gör det inte?'], s: [[`${a} hours cost ${a}x kr.`, `${a} timmar kostar ${a}x kr.`], [`Add the fixed fee: ${a}x + ${b}.`, `Lägg till den fasta avgiften: ${a}x + ${b}.`]] };
  });
  def('ex_simplify', 'expr', [3, 4], (r, lv) => {
    const a = r.i(2, 7), b = r.i(2, 6), c = r.i(1, 9), e = r.i(1, 9);
    if (lv === 3) return { type: 'expr', form: 'simple', vr: 'x', a: `${a + b}*x+${c}`, p: [`Simplify: ${a}x + ${c} + ${b}x`, `Förenkla: ${a}x + ${c} + ${b}x`], h: ['Put the x-terms together. Numbers without x are kept apart.', 'Lägg ihop x-termerna. Tal utan x hålls för sig.'], s: [[`Take the x-terms: ${a}x and ${b}x make ${a + b}x.`, `Ta x-termerna: ${a}x och ${b}x blir ${a + b}x.`], [`The answer is ${a + b}x + ${c}.`, `Svaret är ${a + b}x + ${c}.`]] };
    const A = a + b;
    return { type: 'expr', form: 'simple', vr: 'x', a: `${A - 1}*x+${c + e}`, p: [`Simplify: ${a}x + ${c} + ${b}x + ${e} − x`, `Förenkla: ${a}x + ${c} + ${b}x + ${e} − x`], h: ['x is the same as 1x.', 'x är samma sak som 1x.'], s: [[`The x-terms: ${a}x + ${b}x − x make ${A - 1}x.`, `x-termerna: ${a}x + ${b}x − x blir ${A - 1}x.`], `${c} + ${e} = ${c + e}`, [`The answer is ${A - 1}x + ${c + e}.`, `Svaret är ${A - 1}x + ${c + e}.`]] };
  });
  def('ex_around', 'expr', [4, 5], (r, lv) => {
    const p = r.i(2, 9), k = lv === 5 ? r.i(2, 4) : 1;
    return { type: 'expr', vr: 'x', a: `${2 * (k + 1)}*x+${2 * p}`, p: [`A rectangle is x cm wide. Its length is ${p} cm more than ${k === 1 ? 'the width' : k + ' times the width'}. Write an expression for the perimeter.`, `En rektangel är x cm bred. Längden är ${p} cm mer än ${k === 1 ? 'bredden' : k + ' gånger bredden'}. Skriv ett uttryck för omkretsen.`], h: ['Draw the rectangle. Write an expression on every side.', 'Rita rektangeln. Skriv ett uttryck på varje sida.'], s: [[`The sides are x, x, ${k === 1 ? '' : k}x + ${p} and ${k === 1 ? '' : k}x + ${p}.`, `Sidorna är x, x, ${k === 1 ? '' : k}x + ${p} och ${k === 1 ? '' : k}x + ${p}.`], [`Together they make ${2 * (k + 1)}x + ${2 * p}.`, `Tillsammans blir de ${2 * (k + 1)}x + ${2 * p}.`]] };
  });

  /* ---------- Patterns ---------- */
  def('pat_next', 'pat', [1, 2, 3], (r, lv) => {
    let s, rule; const a = r.i(2, 12), k = r.i(3, 9);
    if (lv === 1) { s = [0, 1, 2, 3, 4].map(i => a + k * i); rule = [`The numbers grow by ${k} each time.`, `Talen ökar med ${k} varje gång.`]; }
    else if (lv === 2) { const t = a + 6 * k; s = [0, 1, 2, 3, 4].map(i => t - k * i); rule = [`The numbers get ${k} smaller each time.`, `Talen minskar med ${k} varje gång.`]; }
    else if (r.i(0, 1)) { s = [0, 1, 2, 3, 4].map(i => r0(a) * 2 ** i); rule = ['Each number is double the one before.', 'Varje tal är dubbelt så stort som det förra.']; }
    else { s = [a]; for (let i = 0; i < 4; i++) s.push(s[i] + k + i); rule = [`The increase is ${k}, then ${k + 1}, then ${k + 2}, and next ${k + 3}.`, `Ökningen är ${k}, sedan ${k + 1}, sedan ${k + 2} och nästa gång ${k + 3}.`]; }
    function r0(x) { return Math.min(x, 6); }
    const v = s[4], pv = s[3];
    return { type: 'number', a: v, p: [`Which number comes next? ${s.slice(0, 4).join(', ')}, ...`, `Vilket tal kommer sedan? ${s.slice(0, 4).join(', ')}, ...`], h: ['What happens between each pair of numbers?', 'Vad händer mellan talen?'], s: [rule, v > pv ? `${pv} + ${v - pv} = ${v}` : `${pv} − ${pv - v} = ${v}`] };
  });
  const SHAPES = { 4: ['squares', 'kvadrater'], 3: ['triangles', 'trianglar'] };
  def('pat_sticks', 'pat', [2, 3], (r, lv) => {
    const g = r.pick([3, 4]), k = g - 1, n = lv === 2 ? r.i(5, 7) : r.i(9, 20), v = 1 + k * n;
    return { type: 'number', a: v, vis: { k: 'match', g, n: 3 }, p: [`The picture shows figure 3: ${SHAPES[g][0]} in a row made of matchsticks. How many matchsticks are needed for ${n} ${SHAPES[g][0]} in a row?`, `Bilden visar figur 3: ${SHAPES[g][1]} på rad av tändstickor. Hur många tändstickor behövs till ${n} ${SHAPES[g][1]} på rad?`], h: ['How many new matchsticks are needed for each new shape? Notice that one side is shared.', 'Hur många nya tändstickor behövs för varje ny figur? Lägg märke till att en sida delas.'], s: [[`Start with 1 matchstick. Each shape adds ${k} more.`, `Börja med 1 tändsticka. Varje figur lägger till ${k}.`], `${n} × ${k} = ${n * k}`, `${n * k} + 1 = ${v}`], traps: [[g * n, 'Some matchsticks are shared by two shapes. Do not count them twice.', 'Några tändstickor delas av två figurer. Räkna dem inte två gånger.'], [k * n, 'Do not forget the very first matchstick.', 'Glöm inte den allra första tändstickan.']] };
  });
  def('pat_term', 'pat', [3, 4], (r, lv) => {
    const a = r.i(2, 9), k = r.i(3, 8), n = lv === 3 ? 10 : r.pick([20, 25, 30, 50]), v = a + k * (n - 1);
    return { type: 'number', a: v, p: [`A pattern starts ${[0, 1, 2, 3].map(i => a + k * i).join(', ')}, ... What is number ${n} in the pattern?`, `En talföljd börjar ${[0, 1, 2, 3].map(i => a + k * i).join(', ')}, ... Vilket är tal nummer ${n} i talföljden?`], h: [`How many jumps are there from number 1 to number ${n}?`, `Hur många hopp är det från tal nummer 1 till tal nummer ${n}?`], s: [`${n} − 1 = ${n - 1}`, `${n - 1} × ${k} = ${k * (n - 1)}`, `${a} + ${k * (n - 1)} = ${v}`], traps: [[a + k * n, 'That is one jump too many. The first number needs no jump.', 'Det är ett hopp för mycket. Det första talet behöver inget hopp.']] };
  });
  def('pat_rule', 'pat', [4, 5], (r, lv) => {
    const k = r.i(2, 7), c = lv === 4 ? r.i(1, 6) : -r.i(1, k - 1);
    return { type: 'expr', vr: 'n', a: `${k}*n${c < 0 ? c : '+' + c}`, p: [`Figure 1 has ${k + c} dots, figure 2 has ${2 * k + c}, figure 3 has ${3 * k + c} and figure 4 has ${4 * k + c}. Write an expression for the number of dots in figure n.`, `Figur 1 har ${k + c} prickar, figur 2 har ${2 * k + c}, figur 3 har ${3 * k + c} och figur 4 har ${4 * k + c}. Skriv ett uttryck för antalet prickar i figur n.`], h: ['How much does it grow each time? That number goes in front of n.', 'Hur mycket ökar det varje gång? Det talet skrivs framför n.'], s: [[`It grows by ${k} each time, so the expression starts with ${k}n.`, `Det ökar med ${k} varje gång, så uttrycket börjar med ${k}n.`], [`Figure 1 should have ${k + c}, so the expression is ${k}n ${c < 0 ? '−' : '+'} ${Math.abs(c)}.`, `Figur 1 ska ha ${k + c}, så uttrycket är ${k}n ${c < 0 ? '−' : '+'} ${Math.abs(c)}.`]] };
  });
  def('pat_which', 'pat', [5], r => {
    const g = r.pick([3, 4]), k = g - 1, n = r.i(18, 49), t = 1 + k * n;
    return { type: 'number', a: n, vis: { k: 'match', g, n: 3 }, p: [`The picture shows 3 ${SHAPES[g][0]} in a row made of matchsticks. How many ${SHAPES[g][0]} can you make in a row with ${t} matchsticks?`, `Bilden visar 3 ${SHAPES[g][1]} på rad av tändstickor. Hur många ${SHAPES[g][1]} på rad kan du göra med ${t} tändstickor?`], h: ['Put the very first matchstick aside. What are the others used for?', 'Lägg den allra första tändstickan åt sidan. Vad används de andra till?'], s: [`${t} − 1 = ${t - 1}`, `${t - 1} ÷ ${k} = ${n}`], traps: [[Math.floor(t / g), 'The shapes share matchsticks, so each new one needs fewer.', 'Figurerna delar tändstickor, så varje ny behöver färre.']] };
  }, { oly: 1 });
  def('pat_sum', 'pat', [5], r => {
    const n = r.pick([10, 12, 14, 16, 20, 24, 30]), v = n * (n + 1) / 2;
    return { type: 'number', a: v, p: [`What is the sum of all whole numbers from 1 to ${n}? Try to find a smart way.`, `Vad är summan av alla heltal från 1 till ${n}? Försök hitta ett smart sätt.`], h: [`Pair the first number with the last one: 1 + ${n}. What is 2 + ${n - 1}?`, `Para ihop det första talet med det sista: 1 + ${n}. Vad blir 2 + ${n - 1}?`], s: [`1 + ${n} = ${n + 1}`, `${n} ÷ 2 = ${n / 2}`, [`There are ${n / 2} pairs, and every pair makes ${n + 1}.`, `Det finns ${n / 2} par och varje par blir ${n + 1}.`], `${n / 2} × ${n + 1} = ${v}`] };
  }, { oly: 1 });

  /* ---------- Algorithms ---------- */
  const code = (...l) => ({ k: 'code', lines: l });
  def('al_loop', 'algo', [1, 2, 3], (r, lv) => {
    const s = r.i(2, 12), n = r.i(3, 6), a = r.i(2, 9), m = 2;
    if (lv === 3) { const st = r.i(1, 4), tr = [st]; for (let i = 0; i < 3; i++) tr.push(tr[i] * m + a); return { type: 'number', a: tr[3], vis: code([`number = ${st}`, `tal = ${st}`], ['repeat 3 times', 'upprepa 3 gånger'], ['  multiply number by 2', '  multiplicera tal med 2'], [`  add ${a} to number`, `  addera ${a} till tal`], ['show number', 'visa tal']), p: ['What does the program show?', 'Vad visar programmet?'], h: ['Make a table and write down the number after each round.', 'Gör en tabell och skriv upp talet efter varje varv.'], s: [0, 1, 2].map(i => `${tr[i]} × 2 + ${a} = ${tr[i + 1]}`), traps: [[st * 8 + a, 'Both steps are inside the loop, so both are repeated.', 'Båda stegen ligger i loopen, så båda upprepas.']] }; }
    const sub = lv === 2, S = sub ? s + n * a : s;
    return { type: 'number', a: sub ? s : s + n * a, vis: code([`number = ${S}`, `tal = ${S}`], [`repeat ${n} times`, `upprepa ${n} gånger`], sub ? [`  subtract ${a} from number`, `  subtrahera ${a} från tal`] : [`  add ${a} to number`, `  addera ${a} till tal`], ['show number', 'visa tal']), p: ['What does the program show?', 'Vad visar programmet?'], h: ['How many times does the step inside the loop happen?', 'Hur många gånger görs steget i loopen?'], s: [`${n} × ${a} = ${n * a}`, sub ? `${S} − ${n * a} = ${s}` : `${s} + ${n * a} = ${s + n * a}`], traps: [[sub ? S - a : s + a, 'That is after one round. The loop repeats the step.', 'Det är efter ett varv. Loopen upprepar steget.']] };
  });
  def('al_robot', 'algo', [2, 3], (r, lv) => {
    const a = r.i(2, 6), b = r.i(2, 6), c = lv === 3 ? r.i(1, a - 1) : 0, lines = [['start at (0, 0), facing up', 'börja i (0, 0) med blicken uppåt'], [`forward ${a}`, `framåt ${a}`], ['turn right', 'sväng höger'], [`forward ${b}`, `framåt ${b}`]];
    if (c) lines.push(['turn right', 'sväng höger'], [`forward ${c}`, `framåt ${c}`]);
    return { type: 'coord', a: [b, a - c], vis: code(...lines), p: ['A robot moves on a coordinate grid. At which point does it stop? Answer as (x, y).', 'En robot rör sig i ett koordinatsystem. I vilken punkt stannar den? Svara som (x, y).'], h: ['Draw the path. Up changes y. Right changes x.', 'Rita vägen. Uppåt ändrar y. Höger ändrar x.'], s: [[`Forward ${a} takes the robot to (0, ${a}).`, `Framåt ${a} tar roboten till (0, ${a}).`], [`Now it faces right and moves to (${b}, ${a}).`, `Nu tittar den åt höger och går till (${b}, ${a}).`], ...(c ? [[`Now it faces down and moves to (${b}, ${a - c}).`, `Nu tittar den nedåt och går till (${b}, ${a - c}).`]] : [])] };
  });
  def('al_while', 'algo', [4], r => {
    const k = r.i(4, 9), lim = r.i(8, 15), n = r.i(4, 7), s = lim + k * n - r.i(0, k - 1); let x = s; const tr = [x]; while (x > lim) { x -= k; tr.push(x); }
    return { type: 'number', a: x, vis: code([`number = ${s}`, `tal = ${s}`], [`repeat while number > ${lim}`, `upprepa så länge tal > ${lim}`], [`  subtract ${k} from number`, `  subtrahera ${k} från tal`], ['show number', 'visa tal']), p: ['What does the program show?', 'Vad visar programmet?'], h: [`The loop stops as soon as the number is not greater than ${lim}.`, `Loopen slutar så fort talet inte är större än ${lim}.`], s: [[`The number becomes ${tr.join(', ')}.`, `Talet blir ${tr.join(', ')}.`], [`${x} is not greater than ${lim}, so the loop stops.`, `${x} är inte större än ${lim}, så loopen slutar.`]], traps: [[x + k, `Is that number still greater than ${lim}?`, `Är det talet fortfarande större än ${lim}?`]] };
  });
  def('al_turn', 'algo', [4, 5], (r, lv) => {
    const g = r.pick(lv === 4 ? [3, 4, 6] : [5, 8, 9, 10, 12]), nm = { 3: ['triangle', 'triangel'], 4: ['square', 'kvadrat'], 6: ['hexagon', 'sexhörning'], 5: ['pentagon', 'femhörning'], 8: ['octagon', 'åttahörning'], 9: ['nine-sided shape', 'niohörning'], 10: ['ten-sided shape', 'tiohörning'], 12: ['twelve-sided shape', 'tolvhörning'] }[g];
    return { type: 'number', unit: '°', a: 360 / g, vis: code([`repeat ${g} times`, `upprepa ${g} gånger`], ['  forward 50', '  framåt 50'], ['  turn right ? degrees', '  sväng höger ? grader']), p: [`The program should draw a regular ${nm[0]}. How many degrees should the robot turn each time?`, `Programmet ska rita en regelbunden ${nm[1]}. Hur många grader ska roboten svänga varje gång?`], h: ['After the last turn the robot has turned one full circle.', 'Efter sista svängen har roboten svängt ett helt varv.'], s: [[`A full turn is 360°, shared between ${g} equal turns.`, `Ett helt varv är 360°, delat på ${g} lika stora svängar.`], `360 ÷ ${g} = ${360 / g}`], traps: [[180 - 360 / g, 'That is the angle inside the shape. The robot turns by the angle outside.', 'Det är vinkeln inuti figuren. Roboten svänger med vinkeln utanför.']] };
  });
  def('al_times', 'algo', [5], r => {
    const s = r.i(3, 9), a = r.i(4, 9), b = r.i(1, 3), n = r.i(6, 14), v = s + n * (a - b);
    return { type: 'number', a: n, vis: code([`number = ${s}`, `tal = ${s}`], ['repeat ? times', 'upprepa ? gånger'], [`  add ${a} to number`, `  addera ${a} till tal`], [`  subtract ${b} from number`, `  subtrahera ${b} från tal`], ['show number', 'visa tal']), p: [`The program shows ${v}. How many times does the loop repeat?`, `Programmet visar ${v}. Hur många gånger upprepas loopen?`], h: ['How much does the number change in one whole round?', 'Hur mycket ändras talet på ett helt varv?'], s: [`${a} − ${b} = ${a - b}`, `${v} − ${s} = ${v - s}`, `${v - s} ÷ ${a - b} = ${n}`] };
  }, { oly: 1 });
})();
