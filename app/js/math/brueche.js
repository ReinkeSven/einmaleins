// Themenpaket „Mathearbeit: Brüche und Dezimalzahlen“ (Klasse 6).
// Reine Funktionen: 13 Themen nach der Checkliste, Aufgaben-Generatoren mit Prüfung und Lösungsweg,
// Ampel je Thema und Auswahl der Aufgaben. Kein DOM; Zufall (rand) ist injizierbar.

import {
  frac, fromMixed, cmp, eq, value, lcmAll, gcd, toMixed, decimal, toPowerOfTen,
  parseDecimalInput, parseFractionInput, divisionSteps,
} from './frac.js';

/* ---------- Darstellung (HTML-Bausteine) ---------- */
export const F = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
export const M = (w, n, d) => (n ? `<span class="m-nw">${w ? `${w}&thinsp;` : ''}${F(n, d)}</span>` : String(w));
const FF = f => F(f.n, f.d);
const MF = f => { const m = toMixed(f); return f.d === 1 ? String(f.n) : M(m.w, m.n, m.d); };
/** Dezimalzahl mit Überstrich für die Periode */
export const D = dec => {
  const after = dec.pre + dec.per;
  const per = dec.per ? `<span class="per">${dec.per}</span>` : '';
  return after ? `<span class="dz">${dec.int},${dec.pre}${per}</span>` : `<span class="dz">${dec.int}</span>`;
};
const DF = f => D(decimal(f));
const SYM = { '-1': '<', 0: '=', 1: '>' };

/* ---------- Zufall ---------- */
const rnd = (rand, a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
const shuffle = (rand, arr) => arr.map(x => [x, rand()]).sort((a, b) => a[1] - b[1]).map(e => e[0]);

/* ---------- Prüfen ---------- */
function checkFraction(expected) {
  return ans => {
    const p = parseFractionInput(ans && ans.w, ans && ans.n, ans && ans.d);
    if (!p) return { ok: false, invalid: true };
    const val = p.value || p;
    if (!eq(val, expected)) return { ok: false };
    if (p.n !== undefined && gcd(p.n, p.d) !== 1) return { ok: true, note: `Richtig! Noch schöner gekürzt: ${MF(expected)}` };
    return { ok: true };
  };
}
const checkDecimal = expected => ans => {
  const f = parseDecimalInput(ans && ans.text, ans && ans.period);
  if (!f) return { ok: false, invalid: true };
  return { ok: eq(f, expected) };
};
const checkInt = expected => ans => {
  const t = String(ans && ans.text || '').trim().replace(/\./g, '');
  if (!/^\d+$/.test(t)) return { ok: false, invalid: true };
  return { ok: Number(t) === expected };
};
const fracSample = f => { const m = toMixed(f); return f.d === 1 ? { w: String(f.n), n: '', d: '' } : { w: m.w ? String(m.w) : '', n: String(m.n), d: String(m.d) }; };
const decSample = f => { const dec = decimal(f); return { text: `${dec.int}${dec.pre || dec.per ? ',' : ''}${dec.pre}`, period: dec.per }; };

/* ---------- Erklär-Bausteine ---------- */
function hauptnennerLines(list) {
  const L = lcmAll(list.map(f => f.d));
  return {
    L,
    lines: [`Hauptnenner ${L}: ` + list.map(f => `<span class="m-nw">${FF(f)} = ${F(f.n * (L / f.d), L)}</span>`).join(', ')],
  };
}
function divisionLines(n, d) {
  const { steps, repeats } = divisionSteps(n, d);
  const lines = [`Rechne ${n} : ${d} schriftlich:`];
  steps.forEach((s, i) => lines.push(`${s.dividend} : ${d} = ${s.q}, Rest ${s.rest}${i === 0 ? ' → vor dem Komma steht ' + s.q : ''}`));
  if (repeats) lines.push(`Der Rest ${steps[steps.length - 1].rest} kam schon einmal vor: Ab hier wiederholen sich die Ziffern. Die Periode bekommt einen Strich.`);
  return lines;
}

/* ---------- Themen ---------- */
const DENS = [2, 3, 4, 5, 6, 8, 10, 12];

function genVergleichen(rand) {
  if (rand() < 0.3) {                                        // vier Brüche ordnen
    let items;
    do {
      items = [];
      while (items.length < 4) {
        const d = pick(rand, DENS), f = frac(rnd(rand, 1, d - 1), d);
        if (!items.some(g => eq(g, f))) items.push(f);
      }
    } while (lcmAll(items.map(f => f.d)) > 120);
    const sorted = items.slice().sort(cmp);
    const { lines } = hauptnennerLines(items);
    return {
      kind: 'order', prompt: 'Ordne die Brüche der Größe nach, den kleinsten zuerst.',
      items: items.map(FF), visual: items, check: ans => ({ ok: Array.isArray(ans) && ans.length === 4 && ans.every((ix, i) => eq(items[ix], sorted[i])) }),
      sample: sorted.map(f => items.findIndex(g => eq(g, f))),
      solution: sorted.map(FF).join(' < '),
      explain: [...lines, 'Mit gleichem Nenner entscheidet der Zähler.'],
    };
  }
  const method = pick(rand, ['nenner', 'zaehler', 'halb', 'ganzes', 'hauptnenner', 'hauptnenner', 'gleich']);
  let a, b, explain;
  if (method === 'nenner') {
    const d = rnd(rand, 4, 12), x = rnd(rand, 1, d - 1); let y; do y = rnd(rand, 1, d - 1); while (y === x);
    a = { n: x, d }; b = { n: y, d };
    explain = ['Methode: gleicher Nenner.', `Beide Brüche haben den Nenner ${d}. Dann ist der Bruch mit dem größeren Zähler größer.`];
  } else if (method === 'zaehler') {
    const z = rnd(rand, 1, 5), p = rnd(rand, z + 1, 12); let q; do q = rnd(rand, z + 1, 12); while (q === p);
    a = { n: z, d: p }; b = { n: z, d: q };
    explain = ['Methode: gleicher Zähler.', `Beide haben ${z} Teile. Bei kleinerem Nenner sind die Teile größer, also ist der Bruch mit dem kleineren Nenner größer.`];
  } else if (method === 'halb') {
    let lo, hi;
    do { const d1 = rnd(rand, 3, 12); lo = frac(rnd(rand, 1, Math.ceil(d1 / 2) - 1), d1); } while (!(2 * lo.n < lo.d) || lo.n === 0);
    do { const d2 = rnd(rand, 3, 12); hi = frac(rnd(rand, Math.floor(d2 / 2) + 1, d2 - 1), d2); } while (!(2 * hi.n > hi.d) || hi.d === lo.d);
    [a, b] = rand() < 0.5 ? [lo, hi] : [hi, lo];
    explain = ['Methode: Vergleich mit einem Halben.', `${FF(lo)} ist kleiner als ${F(1, 2)}, denn ${lo.n} ist weniger als die Hälfte von ${lo.d}. ${FF(hi)} ist größer als ${F(1, 2)}.`];
  } else if (method === 'ganzes') {
    const d1 = rnd(rand, 3, 12); let d2; do d2 = rnd(rand, 3, 12); while (d2 === d1);
    a = { n: d1 - 1, d: d1 }; b = { n: d2 - 1, d: d2 };
    explain = ['Methode: Abstand zum Ganzen.', `${FF(a)} fehlt noch ${F(1, d1)} zum Ganzen, ${FF(b)} fehlt ${F(1, d2)}. Wem weniger fehlt, der ist größer.`];
  } else if (method === 'gleich') {
    const d = pick(rand, [2, 3, 4, 5, 6]), x = rnd(rand, 1, d - 1), k = rnd(rand, 2, 4);
    a = frac(x, d); b = { n: a.n * k, d: a.d * k };
    if (rand() < 0.5) [a, b] = [b, a];
    explain = ['Methode: kürzen oder erweitern.', `Kürze ${F(Math.max(a.n, b.n), Math.max(a.d, b.d))} mit ${k}: Beide Brüche sind gleich groß.`];
  } else {
    do { a = frac(rnd(rand, 1, 11), pick(rand, DENS)); b = frac(rnd(rand, 1, 11), pick(rand, DENS)); }
    while (a.n >= a.d || b.n >= b.d || a.d === b.d || a.n === b.n || cmp(a, b) === 0 || lcmAll([a.d, b.d]) > 60);
    explain = ['Methode: auf den Hauptnenner bringen.', ...hauptnennerLines([a, b]).lines];
  }
  const r = cmp(a, b);
  const shownA = method === 'gleich' ? F(a.n, a.d) : FF(a), shownB = method === 'gleich' ? F(b.n, b.d) : FF(b);
  return {
    kind: 'cmp', prompt: `Setze &lt;, &gt; oder = ein:<span class="mexpr">${shownA}<span class="box" aria-label="Lücke"></span>${shownB}</span>`, check: ans => ({ ok: ans === SYM[r] }),
    sample: SYM[r], solution: `${shownA} ${SYM[r].replace('<', '&lt;').replace('>', '&gt;')} ${shownB}`, explain, method,
    visual: [a, b],
  };
}

const ganze = w => (w === 1 ? 'ein Ganzes' : `${w} Ganze`);

function genGemischt(rand) {
  const typ = pick(rand, ['ganze', 'gleicheGanze', 'unecht']);
  const part = () => { const d = pick(rand, DENS); return frac(rnd(rand, 1, d - 1), d); };
  // zwei Zahlen als { w, p } (Ganze und echter Bruch)
  let x, y;
  if (typ === 'ganze') {
    const w1 = rnd(rand, 1, 5); let w2; do w2 = rnd(rand, 1, 5); while (w2 === w1);
    x = { w: w1, p: part() }; y = { w: w2, p: part() };
  } else {
    const w = rnd(rand, 1, typ === 'unecht' ? 4 : 5); let p1, p2;
    do { p1 = part(); p2 = part(); } while (cmp(p1, p2) === 0 || (typ === 'gleicheGanze' && p1.d === p2.d) || lcmAll([p1.d, p2.d]) > 60);
    x = { w, p: p1 }; y = { w, p: p2 };
  }
  const unechtFirst = typ === 'unecht' && rand() < 0.5;
  if (rand() < 0.5) [x, y] = [y, x];
  const val = z => fromMixed(z.w, z.p.n, z.p.d);
  const a = val(x), b = val(y);
  const improper = typ === 'unecht' ? (unechtFirst ? 'x' : 'y') : null;
  const show = (z, key) => (improper === key ? F(val(z).n, val(z).d) : M(z.w, z.p.n, z.p.d));
  const showA = show(x, 'x'), showB = show(y, 'y');
  let explain;
  if (typ === 'ganze') {
    explain = ['Zuerst die Ganzen vergleichen:', `Links ${ganze(x.w)}, rechts ${ganze(y.w)}. Mehr Ganze heißt größer, egal welcher Bruch dabei ist.`];
  } else {
    explain = [];
    if (improper) {
      const z = improper === 'x' ? x : y, v = val(z);
      explain.push(`Wandle ${F(v.n, v.d)} in eine gemischte Zahl um: ${v.n} : ${v.d} = ${z.w} Rest ${z.p.n}, also ${M(z.w, z.p.n, z.p.d)}.`);
    }
    explain.push(`Beide haben ${ganze(x.w)}. Dann entscheiden die Brüche:`, ...hauptnennerLines([x.p, y.p]).lines);
  }
  const r = cmp(a, b);
  return {
    kind: 'cmp', prompt: `Setze &lt;, &gt; oder = ein:<span class="mexpr">${showA}<span class="box" aria-label="Lücke"></span>${showB}</span>`, check: ans => ({ ok: ans === SYM[r] }),
    sample: SYM[r], solution: `${showA} ${SYM[r].replace('<', '&lt;').replace('>', '&gt;')} ${showB}`, explain,
    visual: typ === 'ganze' ? null : [x.p, y.p],
  };
}

/** Zahlenstrahl: from/to als Brüche, step als Bruch, labels als Liste {at, html} */
function lineTask(rand, { unitsMax = 2, dens = DENS } = {}) {
  const d = pick(rand, dens), U = rnd(rand, 1, unitsMax);
  let k; do k = rnd(rand, 1, U * d - 1); while (k % d === 0);
  const target = frac(k, d);
  const labels = [...Array(U + 1)].map((_, i) => ({ at: frac(i), html: String(i) }));
  return { line: { from: frac(0), to: frac(U), step: frac(1, d), labels }, target, d, k };
}

function genStrahl(rand) {
  const { line, target, d, k } = lineTask(rand);
  const explain = [`Eine Einheit (von 0 bis 1) ist in ${d} gleiche Teile geteilt. Jeder Strich ist ${F(1, d)}.`,
    `Bis zur Stelle sind es ${k} Striche: ${F(k, d)}${eq(target, { n: k, d }) ? '' : ` = ${FF(target)}`}${target.n > target.d ? ` = ${MF(target)}` : ''}.`];
  if (rand() < 0.5) {
    return { kind: 'frac', prompt: 'Welcher Bruch ist auf dem Zahlenstrahl markiert?', line: { ...line, marker: target, mode: 'read' },
      check: checkFraction(target), sample: fracSample(target), solution: MF(target), explain, allowWhole: true };
  }
  return { kind: 'place', prompt: `Trage ${target.n > target.d && rand() < 0.5 ? MF(target) : FF(target)} auf dem Zahlenstrahl ein. Tippe auf den passenden Strich.`,
    line: { ...line, mode: 'place' }, check: ans => ({ ok: !!(ans && ans.value && eq(ans.value, target)) }),
    sample: { value: target }, solution: FF(target), explain };
}

function genStrahlSelbst(rand) {
  let list;
  do {
    const n = rnd(rand, 2, 3);
    list = [];
    while (list.length < n) {
      const d = pick(rand, [2, 3, 4, 5, 6, 8, 10, 12]);
      const f = frac(rnd(rand, 1, d - 1), d);
      if (!list.some(g => eq(g, f) || g.d === f.d)) list.push(f);
    }
  } while (lcmAll(list.map(f => f.d)) > 24 || lcmAll(list.map(f => f.d)) === Math.max(...list.map(f => f.d)) && rand() < 0.5);
  const L = lcmAll(list.map(f => f.d));
  const dens = list.map(f => f.d);
  const bad = v => v <= 0 || dens.every(x => v % x === 0);
  const pool = [...new Set([Math.max(...dens), dens.reduce((a, b) => a + b, 0), L + 2, L - 1, L + 1, Math.min(...dens) * 3, 10, 7])]
    .filter(v => !bad(v) && v !== L);
  for (let v = 5; pool.length < 3; v++) if (!bad(v) && v !== L && !pool.includes(v)) pool.push(v);
  const opts = shuffle(rand, [L, ...shuffle(rand, pool).slice(0, 3)]);
  const shown = list.map(FF).join(', ');
  const placeTarget = pick(rand, list);
  const next = () => ({
    kind: 'place', prompt: `Jetzt ist der Zahlenstrahl in ${L} Teile pro Einheit geteilt. Trage ${FF(placeTarget)} ein.`,
    line: { from: frac(0), to: frac(1), step: frac(1, L), labels: [{ at: frac(0), html: '0' }, { at: frac(1), html: '1' }], mode: 'place' },
    check: ans => ({ ok: !!(ans && ans.value && eq(ans.value, placeTarget)) }), sample: { value: placeTarget },
    solution: `${FF(placeTarget)} = ${F(placeTarget.n * (L / placeTarget.d), L)}`,
    explain: [`${FF(placeTarget)} erweitert auf den Nenner ${L}: ${F(placeTarget.n * (L / placeTarget.d), L)}. Zähle ${placeTarget.n * (L / placeTarget.d)} Striche ab 0.`],
  });
  return {
    kind: 'mc', prompt: `Du sollst ${shown} auf einem Zahlenstrahl von 0 bis 1 eintragen. In wie viele gleiche Teile teilst du die Einheit am besten?`,
    options: opts.map(String), check: ans => ({ ok: opts[ans] === L }), sample: opts.indexOf(L), solution: `${L} Teile`,
    explain: [`Nimm das kleinste gemeinsame Vielfache (kgV) der Nenner ${dens.join(', ')}: ${L}.`, `Dann liegt jeder Bruch genau auf einem Strich: ${list.map(f => `${FF(f)} = ${F(f.n * (L / f.d), L)}`).join(', ')}.`],
    next,
  };
}

const UNITS = [
  { big: 'kg', small: 'g', f: 1000, text: (q, fr) => `Für einen Kuchen braucht man ${fr} von ${q} kg Mehl. Wie viel Gramm sind das?` },
  { big: 'm', small: 'cm', f: 100, text: (q, fr) => `Von einem ${q} m langen Seil schneidet Tim ${fr} ab. Wie viele Zentimeter sind das?` },
  { big: 'km', small: 'm', f: 1000, text: (q, fr) => `Der Schulweg ist ${q} km lang. Lena ist schon ${fr} davon gelaufen. Wie viele Meter sind das?` },
  { big: 'h', small: 'min', f: 60, text: (q, fr) => `Mia hat ${q} h Zeit. ${fr} davon braucht sie für Mathe. Wie viele Minuten sind das?` },
  { big: '€', small: 'ct', f: 100, text: (q, fr) => `Paul bekommt ${q} € Taschengeld. ${fr} davon spart er. Wie viele Cent sind das?` },
  { big: 'l', small: 'ml', f: 1000, text: (q, fr) => `In einer ${q}-Liter-Flasche ist noch ${fr} Saft übrig. Wie viele Milliliter sind das?` },
  { big: 'Tag', small: 'h', f: 24, plural: 'Tage', text: (q, fr) => `${fr} von ${q === 1 ? 'einem Tag' : `${q} Tagen`} schläft eine Katze. Wie viele Stunden sind das?` },
];

function genAnteile(rand) {
  const u = pick(rand, UNITS);
  const convert = rand() < 0.75;
  let q, a, b, total;
  do {
    q = rnd(rand, 1, convert ? 4 : 30);
    b = rnd(rand, 2, 12); a = rnd(rand, 1, b - 1);
    total = convert ? q * u.f : q;
  } while (gcd(a, b) !== 1 || total % b !== 0 || (!convert && total / b < 2));
  const ans = (total / b) * a;
  const fr = F(a, b);
  const bigName = q === 1 || !u.plural ? u.big : u.plural;
  const unit = convert ? u.small : u.big;
  const text = convert && rand() < 0.4;
  const prompt = text ? u.text(q, fr) : `${fr} von ${q} ${bigName} = ? ${unit}`;
  const explain = [];
  if (convert) explain.push(`Erst in die kleinere Einheit umrechnen: ${q} ${bigName} = ${total} ${u.small}.`);
  explain.push(`${F(1, b)} von ${total} ${unit} = ${total} : ${b} = ${total / b} ${unit}.`);
  if (a > 1) explain.push(`${fr} sind ${a}-mal so viel: ${total / b} · ${a} = ${ans} ${unit}.`);
  return { kind: 'int', prompt, unit, check: checkInt(ans), sample: { text: String(ans) }, solution: `${ans} ${unit}`, explain };
}

function genAnteilBruch(rand) {
  const target = pick(rand, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 3], [2, 3], [1, 6], [5, 6], [1, 10], [3, 10], [1, 8], [3, 8], [1, 12], [1, 20]]).map(Number);
  const [a, b] = target;
  if (rand() < 0.3) {
    const k = rnd(rand, 2, 6), total = b * k, part = a * k;
    const story = pick(rand, [
      (t, x) => `Von ${t} Kindern einer Klasse fahren ${x} mit dem Bus.`,
      (t, x) => `In einer Tüte sind ${t} Bonbons, ${x} davon sind rot.`,
      (t, x) => `Von ${t} Fragen hat Ben ${x} richtig beantwortet.`,
      (t, x) => `In einer Kiste liegen ${t} Äpfel, ${x} davon sind grün.`,
    ]);
    return {
      kind: 'frac', prompt: `${story(total, part)} Welcher Anteil ist das? Gib den Bruch gekürzt an.`,
      check: checkFraction(frac(a, b)), sample: fracSample(frac(a, b)), solution: F(a, b),
      explain: [`Anteil = Teil : Ganzes = ${F(part, total)}.`, `Kürzen mit ${k}: ${F(a, b)}.`],
    };
  }
  let u, q;
  do { u = pick(rand, UNITS); q = rnd(rand, 1, 3); } while ((q * u.f) % b !== 0);
  const total = q * u.f, part = (total / b) * a;
  const bigName = q === 1 || !u.plural ? u.big : u.plural;
  const g = gcd(part, total);
  return {
    kind: 'frac', prompt: `Welcher Anteil sind ${part} ${u.small} von ${q} ${bigName}? Gib den Bruch gekürzt an.`,
    check: checkFraction(frac(a, b)), sample: fracSample(frac(a, b)), solution: F(a, b),
    explain: [`Gleiche Einheit: ${q} ${bigName} = ${total} ${u.small}.`, `Anteil = ${F(part, total)}, gekürzt mit ${g}: ${F(a, b)}.`],
  };
}

const TERM_DENS = [2, 4, 5, 8, 10, 20, 25, 50, 100, 125, 250, 1000];

function genDezZuBruch(rand) {
  let f; do { const d = pick(rand, TERM_DENS); f = frac(rnd(rand, 1, d - 1), d); } while (f.d === 1);
  const w = rand() < 0.35 ? rnd(rand, 1, 4) : 0;
  const total = fromMixed(w, f.n, f.d);
  const p = toPowerOfTen(f);
  const places = String(p.d).length - 1;
  const dec = decimal(total);
  const placeName = { 1: 'Zehntel', 2: 'Hundertstel', 3: 'Tausendstel' }[places];
  const g = gcd(p.n, p.d);
  return {
    kind: 'frac', prompt: `Schreibe ${D(dec)} als ${w ? 'gemischte Zahl' : 'Bruch'} (gekürzt).`, allowWhole: true,
    check: checkFraction(total), sample: fracSample(total), solution: MF(total),
    explain: [`Die letzte Ziffer steht an der ${placeName}-Stelle: ${D({ int: 0, pre: dec.pre, per: '' })} = ${F(p.n, p.d)}.`,
      g > 1 ? `Kürzen mit ${g}: ${F(p.n / g, p.d / g)}.` : 'Der Bruch lässt sich nicht weiter kürzen.',
      ...(w ? [`${w === 1 ? 'Mit dem Ganzen' : `Mit den ${w} Ganzen`}: ${MF(total)}.`] : [])],
  };
}

function genBruchZuDez(rand) {
  const typ = pick(rand, ['direkt', 'erweitern', 'erweitern', 'kuerzen', 'gemischt']);
  let shown, f, explain;
  if (typ === 'direkt') {
    const d = pick(rand, [10, 100, 1000]); let n; do n = rnd(rand, 1, d - 1); while (n % 10 === 0);
    f = frac(n, d); shown = F(n, d);
    explain = [`Nenner ${d}: Der Zähler ${n} sind ${n} ${{ 10: 'Zehntel', 100: 'Hundertstel', 1000: 'Tausendstel' }[d]}.`];
  } else if (typ === 'kuerzen') {
    const base = pick(rand, [[1, 10], [3, 10], [7, 10], [9, 10], [1, 5], [2, 5], [1, 4], [3, 4]]);
    const k = rnd(rand, 2, 6);
    f = frac(base[0], base[1]); shown = F(base[0] * k, base[1] * k);
    const p = toPowerOfTen(f);
    explain = [`Erst kürzen mit ${k}: ${F(base[0], base[1])}.`, base[1] === 10 ? '' : `Dann erweitern: ${F(p.n, p.d)}.`].filter(Boolean);
  } else {
    const d = pick(rand, [2, 4, 5, 8, 20, 25, 40, 50, 125, 250]);
    let n; do n = rnd(rand, 1, d - 1); while (gcd(n, d) !== 1);
    const w = typ === 'gemischt' ? rnd(rand, 1, 5) : 0;
    f = fromMixed(w, n, d); shown = w ? M(w, n, d) : F(n, d);
    const p = toPowerOfTen(frac(n, d));
    explain = [`Erweitere mit ${p.d / d} auf den Nenner ${p.d}: ${F(n, d)} = ${F(p.n, p.d)}.`, ...(w ? [`${w === 1 ? 'Das Ganze steht' : `Die ${w} Ganzen stehen`} vor dem Komma.`] : [])];
  }
  return { kind: 'dec', prompt: `Schreibe ${shown} als Dezimalzahl.`, check: checkDecimal(f), sample: decSample(f), solution: DF(f),
    explain: [...explain, `Ergebnis: ${DF(f)}.`] };
}

function genDivision(rand) {
  let n, d;
  do { d = pick(rand, [8, 16, 20, 40, 80, 32]); n = rnd(rand, 1, 2 * d - 1); } while (gcd(n, d) !== 1 || (d === 32 && n > 31));
  const f = frac(n, d);
  return { kind: 'dec', prompt: `Wandle ${F(n, d)} durch schriftliche Division in eine Dezimalzahl um.`, check: checkDecimal(f), sample: decSample(f),
    solution: DF(f), explain: [`Ein Bruch ist eine Division: Zähler : Nenner.`, ...divisionLines(n, d), `Ergebnis: ${DF(f)}.`] };
}

function genPeriode(rand) {
  let n, d;
  do { d = pick(rand, [3, 6, 9, 11, 12, 15, 18, 30]); n = rnd(rand, 1, d - 1); } while (gcd(n, d) !== 1);
  const f = frac(n, d);
  const dec = decimal(f);
  return { kind: 'dec', periodic: true, prompt: `Wandle ${F(n, d)} in eine Dezimalzahl um. Trage die Periode extra ein.`, check: checkDecimal(f),
    sample: decSample(f), solution: D(dec),
    explain: [...divisionLines(n, d), `Schreibweise: ${D(dec)}${dec.pre ? `: Die ${dec.pre} kommt nur einmal, dann wiederholt sich ${dec.per} immer weiter.` : `: ${dec.per} wiederholt sich immer weiter.`}`] };
}

const PERIODIC = [[1, 3], [2, 3], [1, 6], [5, 6], [1, 9], [2, 9], [4, 9], [1, 12], [5, 12], [2, 11], [1, 11]];

function genOrdnenDez(rand) {
  if (rand() < 0.5) {                                       // ordnen
    const base = frac(...pick(rand, PERIODIC));
    const dec = decimal(base);
    const digits = (dec.pre + dec.per.repeat(4)).slice(0, 4);
    const cut1 = fromDecimalDigits(digits.slice(0, 1)), cut2 = fromDecimalDigits(digits.slice(0, 2)), cut3 = fromDecimalDigits(digits.slice(0, 3));
    const up = fromDecimalDigits(String(Number(digits.slice(0, 2)) + 1).padStart(2, '0'));
    let items = [base, cut1, cut2, cut3, up].filter((f, i, arr) => arr.findIndex(g => eq(g, f)) === i);
    items = shuffle(rand, items).slice(0, 4);
    if (!items.some(f => eq(f, base))) items[0] = base;
    items = shuffle(rand, items);
    const sorted = items.slice().sort(cmp);
    return {
      kind: 'order', prompt: 'Ordne die Dezimalzahlen der Größe nach, die kleinste zuerst.', items: items.map(DF),
      check: ans => ({ ok: Array.isArray(ans) && ans.length === items.length && ans.every((ix, i) => eq(items[ix], sorted[i])) }),
      sample: sorted.map(f => items.findIndex(g => eq(g, f))), solution: sorted.map(DF).join(' &lt; '),
      explain: ['Schreibe alle Zahlen mit gleich vielen Stellen hin und vergleiche Stelle für Stelle:',
        sorted.map(f => { const d = decimal(f); return `${DF(f)} = ${d.int},${(d.pre + d.per.repeat(6)).padEnd(5, '0').slice(0, 5)}…`; }).join(' &lt; ')],
    };
  }
  // Zahl dazwischen angeben
  const typ = pick(rand, ['brueche', 'gemischt', 'dezimal']);
  let a, b, showA, showB;
  if (typ === 'brueche') {
    do { a = frac(rnd(rand, 1, 9), pick(rand, [2, 3, 4, 5, 8, 10])); b = frac(rnd(rand, 1, 9), pick(rand, [2, 3, 4, 5, 8, 10])); }
    while (a.n >= a.d || b.n >= b.d || cmp(a, b) >= 0);
    showA = FF(a); showB = FF(b);
  } else if (typ === 'gemischt') {
    a = frac(...pick(rand, PERIODIC)); const da = decimal(a);
    b = fromDecimalDigits(String(Number((da.pre + da.per.repeat(3)).slice(0, 2)) + 1).padStart(2, '0'));
    showA = FF(a); showB = DF(b);
  } else {
    const x = rnd(rand, 1, 8); a = frac(x, 10); b = frac(x + 1, 10); showA = DF(a); showB = DF(b);
  }
  const da = decimal(a), db = decimal(b);
  const mid = frac(a.n * b.d + b.n * a.d, 2 * a.d * b.d);
  return {
    kind: 'dec', periodic: true, prompt: `Gib eine Dezimalzahl an, die zwischen ${showA} und ${showB} liegt.`,
    check: ans => { const f = parseDecimalInput(ans && ans.text, ans && ans.period); if (!f) return { ok: false, invalid: true }; return { ok: cmp(f, a) > 0 && cmp(f, b) < 0 }; },
    sample: decSample(firstBetween(a, b)), solution: `zum Beispiel ${DF(firstBetween(a, b))}`,
    explain: [
      ...(typ === 'dezimal' ? [] : [`Als Dezimalzahlen: ${showA} = ${D(da)} und ${showB} = ${D(db)}.`]),
      `Hänge Stellen an und suche eine Zahl dazwischen, zum Beispiel ${DF(firstBetween(a, b))}.`
        + (decimal(mid).per === '' && decimal(mid).pre.length <= 3 ? ` Auch die Mitte ${DF(mid)} passt.` : ''),
    ],
  };
}
/** 0,ddd als Bruch */
function fromDecimalDigits(digits) { return frac(Number(digits), 10 ** digits.length); }
/** Kurze Dezimalzahl echt zwischen a und b (a < b) */
function firstBetween(a, b) {
  for (let places = 1; places <= 6; places++) {
    const p = 10 ** places;
    const lo = Math.floor(value(a) * p) + 1;
    const f = frac(lo, p);
    if (cmp(f, a) > 0 && cmp(f, b) < 0) return f;
  }
  return frac(a.n * b.d + b.n * a.d, 2 * a.d * b.d);
}

function genStrahlDez(rand) {
  const typ = pick(rand, ['zehntel', 'zehntel', 'hundertstel']);
  let line, target, explain;
  if (typ === 'zehntel') {
    const U = rnd(rand, 1, 2); let k; do k = rnd(rand, 1, U * 10 - 1); while (k % 10 === 0);
    target = frac(k, 10);
    line = { from: frac(0), to: frac(U), step: frac(1, 10), labels: [...Array(U + 1)].map((_, i) => ({ at: frac(i), html: String(i) })) };
    explain = ['Von 0 bis 1 sind es 10 Striche, jeder ist ein Zehntel (0,1).', `Die Stelle ist ${k} Zehntel: ${DF(target)}.`];
  } else {
    const start = rnd(rand, 1, 39), k = rnd(rand, 1, 9);
    const from = frac(start, 10), to = frac(start + 1, 10);
    target = frac(start * 10 + k, 100);
    line = { from, to, step: frac(1, 100), labels: [{ at: from, html: DF(from) }, { at: to, html: DF(to) }] };
    explain = [`Zwischen ${DF(from)} und ${DF(to)} sind 10 Striche, jeder ist ein Hundertstel (0,01).`, `${k} Striche nach ${DF(from)}: ${DF(target)}.`];
  }
  if (rand() < 0.5) {
    return { kind: 'dec', prompt: 'Welche Dezimalzahl ist auf dem Zahlenstrahl markiert?', line: { ...line, marker: target, mode: 'read' },
      check: checkDecimal(target), sample: decSample(target), solution: DF(target), explain };
  }
  return { kind: 'place', prompt: `Trage ${DF(target)} auf dem Zahlenstrahl ein. Tippe auf den passenden Strich.`, line: { ...line, mode: 'place' },
    check: ans => ({ ok: !!(ans && ans.value && eq(ans.value, target)) }), sample: { value: target }, solution: DF(target), explain };
}

export const IMPORTANT = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 8], [3, 8], [5, 8], [7, 8], [1, 10], [1, 20], [1, 25], [1, 50], [1, 3], [2, 3], [1, 6], [5, 6], [1, 9]];

function genWichtige(rand) {
  const [n, d] = pick(rand, IMPORTANT);
  const f = frac(n, d);
  if (rand() < 0.5) {
    return { kind: 'dec', periodic: true, prompt: `Auswendig: ${F(n, d)} = ?`, check: checkDecimal(f), sample: decSample(f), solution: DF(f),
      explain: [`${F(n, d)} = ${DF(f)}. Diesen Wert solltest du auswendig wissen.`, `Merkhilfe: ${n} : ${d} = ${DF(f)}.`] };
  }
  const others = shuffle(rand, IMPORTANT.filter(([x, y]) => !(x === n && y === d))).slice(0, 3).map(([x, y]) => frac(x, y));
  const opts = shuffle(rand, [f, ...others]);
  return { kind: 'mc', prompt: `Welcher Bruch ist ${DF(f)}?`, options: opts.map(FF), check: ans => ({ ok: eq(opts[ans], f) }),
    sample: opts.findIndex(g => eq(g, f)), solution: `${DF(f)} = ${F(n, d)}`, explain: [`${DF(f)} = ${F(n, d)}, denn ${n} : ${d} = ${DF(f)}.`] };
}

/** Die 13 Zeilen der Checkliste, in der Reihenfolge des Zettels */
export const TOPICS = [
  { id: 'vergleichen', title: 'Brüche vergleichen und der Größe nach ordnen', ref: 'Infozettel kleines Heft (5 Methoden)', gen: genVergleichen },
  { id: 'gemischt', title: 'Gemischte Zahlen vergleichen', ref: 'S. 25, Nr. 19a, b', gen: genGemischt },
  { id: 'strahl', title: 'Brüche am Zahlenstrahl ablesen und eintragen', ref: '', gen: genStrahl },
  { id: 'strahlSelbst', title: 'Passenden Zahlenstrahl selbst einteilen', ref: 'z. B. S. 23, Nr. 11', gen: genStrahlSelbst },
  { id: 'anteile', title: 'Anteile von Größen berechnen, Einheiten umrechnen', ref: 'z. B. S. 29, Nr. 4', gen: genAnteile },
  { id: 'anteilBruch', title: 'Anteile von Größen als Brüche angeben', ref: 'z. B. S. 31, Nr. 20', gen: genAnteilBruch },
  { id: 'dezZuBruch', title: 'Dezimalzahlen in Brüche oder gemischte Zahlen umwandeln', ref: 'Stellenwerttafel S. 34', gen: genDezZuBruch },
  { id: 'bruchZuDez', title: 'Brüche mit Nenner 10, 100, 1000 … als Dezimalzahl', ref: 'S. 35, Infokasten', gen: genBruchZuDez },
  { id: 'division', title: 'Brüche durch schriftliche Division umwandeln', ref: 'S. 41/42, Beispiel 1 und 2', gen: genDivision },
  { id: 'periode', title: 'Periodische Dezimalbrüche erkennen und schreiben', ref: '', gen: genPeriode },
  { id: 'ordnenDez', title: 'Dezimalbrüche ordnen, Zahlen dazwischen angeben', ref: 'z. B. S. 40, Nr. 11', gen: genOrdnenDez },
  { id: 'strahlDez', title: 'Dezimalbrüche am Zahlenstrahl', ref: 'S. 39', gen: genStrahlDez },
  { id: 'wichtige', title: 'Wichtige Brüche und Dezimalzahlen auswendig', ref: 'AB Wichtige Brüche', gen: genWichtige },
];
const TOPIC = Object.fromEntries(TOPICS.map(t => [t.id, t]));

/** Neue Aufgabe zu einem Thema */
export function generate(topicId, rand = Math.random) {
  const task = TOPIC[topicId].gen(rand);
  const next = task.next ? () => ({ ...task.next(), topic: topicId }) : undefined;   // Schritt 2 gehört zum selben Thema
  return { ...task, topic: topicId, next };
}

/* ---------- Lernstand und Ampel ---------- */
export const WINDOW = 10;   // betrachtet werden die letzten 10 Antworten je Thema

export function freshMathe() {
  return { v: 1, topics: {}, probes: [] };
}
export function migrateMathe(o) {
  const m = freshMathe();
  if (!o || typeof o !== 'object') return m;
  return { ...m, ...o, topics: { ...(o.topics || {}) }, probes: Array.isArray(o.probes) ? o.probes : [] };
}

export function recordResult(M, topicId, ok) {
  const t = M.topics[topicId] || (M.topics[topicId] = { n: 0, c: 0, last: [] });
  t.n++; if (ok) t.c++;
  t.last = [...t.last, ok ? 1 : 0].slice(-WINDOW);
}

/** 'neu' | 'rot' | 'gelb' | 'gruen' */
export function status(M, topicId) {
  const t = M.topics[topicId];
  if (!t || t.last.length < 3) return 'neu';
  const acc = t.last.reduce((a, b) => a + b, 0) / t.last.length;
  if (acc >= 0.85 && t.last.length >= 5) return 'gruen';
  if (acc >= 0.6) return 'gelb';
  return 'rot';
}
export const STATUS_TEXT = { neu: 'Noch nicht geübt', rot: 'Üben wir noch', gelb: 'Klappt schon manchmal', gruen: 'Sitzt!' };
const WEIGHT = { neu: 3, rot: 4, gelb: 2.5, gruen: 1 };

export function pickTopic(M, rand = Math.random, avoid = []) {
  const cand = TOPICS.filter(t => !avoid.includes(t.id));
  const ws = cand.map(t => WEIGHT[status(M, t.id)]);
  let r = rand() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cand.length; i++) { r -= ws[i]; if (r <= 0) return cand[i].id; }
  return cand[cand.length - 1].id;
}

export const SESSION = { thema: 5, gemischt: 6, probe: 13 };   // kurze Häppchen

/** Themenfolge einer Sitzung */
export function planSession(M, mode, topicId, rand = Math.random) {
  if (mode === 'thema') return Array(SESSION.thema).fill(topicId);
  if (mode === 'probe') return shuffle(rand, TOPICS.map(t => t.id));   // eine Aufgabe je Thema
  const plan = [];
  for (let i = 0; i < SESSION.gemischt; i++) plan.push(pickTopic(M, rand, plan.slice(-2)));
  return plan;
}

export function summaryCounts(M) {
  const c = { neu: 0, rot: 0, gelb: 0, gruen: 0 };
  for (const t of TOPICS) c[status(M, t.id)]++;
  return c;
}

/** Empfohlenes nächstes Thema: das erste in der Reihenfolge der Checkliste, das noch nicht sitzt */
export function nextTopic(M) {
  const open = TOPICS.find(t => status(M, t.id) !== 'gruen');
  return open ? open.id : null;
}

/* ---------- Kurze Erklärungen („So geht's“) je Thema ---------- */
const NB = html => `<span class="m-nw">${html}</span>`;   // Formel nicht umbrechen
export const LESSONS = {
  vergleichen: {
    steps: [
      `<b>Gleicher Nenner:</b> Der größere Zähler gewinnt. ${NB(`${F(3, 7)} &lt; ${F(5, 7)}`)}`,
      `<b>Gleicher Zähler:</b> Der kleinere Nenner gewinnt, weil die Stücke größer sind. ${NB(`${F(2, 5)} &gt; ${F(2, 9)}`)}`,
      `<b>Mit einem Halben vergleichen:</b> Ist der Zähler mehr als die Hälfte vom Nenner? ${NB(`${F(3, 8)} &lt; ${F(1, 2)} &lt; ${F(4, 7)}`)}`,
      `<b>Was fehlt zum Ganzen?</b> ${F(4, 5)} fehlt ${F(1, 5)}, ${F(6, 7)} fehlt nur ${F(1, 7)}. Also ist ${F(6, 7)} größer.`,
      `<b>Immer möglich: gleicher Nenner machen.</b> ${NB(`${F(3, 4)} = ${F(9, 12)}`)} und ${NB(`${F(5, 6)} = ${F(10, 12)}`)}, also ${NB(`${F(3, 4)} &lt; ${F(5, 6)}`)}`,
    ],
    tip: 'Schau zuerst: Ist ein Trick schnell? Wenn nicht, mach gleiche Nenner.',
  },
  gemischt: {
    steps: [
      `<b>Erst die Ganzen vergleichen.</b> ${NB(`${M(3, 1, 4)} &gt; ${M(2, 7, 8)}`)}, weil 3 mehr als 2 ist.`,
      '<b>Gleich viele Ganze?</b> Dann vergleichst du nur die Brüche.',
      `<b>Unechter Bruch?</b> Erst umwandeln: ${NB(`${F(11, 4)} → 11 : 4 = 2 Rest 3 → ${M(2, 3, 4)}`)}`,
    ],
    tip: 'Ganze zuerst, dann den Bruch.',
  },
  strahl: {
    steps: [
      '<b>Nenner:</b> Zähle, in wie viele Teile die Strecke von 0 bis 1 geteilt ist.',
      '<b>Zähler:</b> Zähle die Schritte von 0 bis zur Stelle.',
      `Beispiel: 4 Teile bis zur 1, die Stelle ist beim 3. Strich → ${F(3, 4)}`,
    ],
    tip: 'Nenner = Teile bis zur 1, Zähler = Schritte bis zur Stelle.',
  },
  strahlSelbst: {
    steps: [
      '<b>Alle Brüche sollen genau auf einen Strich passen.</b>',
      '<b>Suche die kleinste Zahl, durch die alle Nenner teilbar sind</b> (das kgV).',
      `Beispiel: ${F(1, 2)} und ${F(1, 3)} → 6 Teile. Dann ist ${F(1, 2)} = ${F(3, 6)} und ${F(1, 3)} = ${F(2, 6)}.`,
    ],
    tip: 'Welche kleinste Zahl passt in alle Einmaleins-Reihen der Nenner?',
  },
  anteile: {
    steps: [
      '<b>Erst in die kleinere Einheit umrechnen</b>, z. B. 2 kg = 2000 g.',
      '<b>Durch den Nenner teilen</b> (unten).',
      '<b>Mal den Zähler nehmen</b> (oben).',
      `Beispiel: ${F(3, 4)} von 2000 g → 2000 : 4 = 500 → 500 · 3 = 1500 g`,
    ],
    tip: 'Merksatz: durch unten, mal oben.',
  },
  anteilBruch: {
    steps: [
      '<b>Beides in die gleiche Einheit bringen.</b>',
      '<b>Teil nach oben, Ganzes nach unten.</b>',
      '<b>Kürzen.</b>',
      `Beispiel: 15 min von 1 h → ${F(15, 60)} = ${F(1, 4)}`,
    ],
    tip: 'Teil oben, Ganzes unten, dann kürzen.',
  },
  dezZuBruch: {
    steps: [
      '<b>Schau, wo die letzte Ziffer steht:</b> 1 Stelle nach dem Komma = Zehntel, 2 = Hundertstel, 3 = Tausendstel.',
      `<b>Hinschreiben:</b> 0,35 = ${F(35, 100)}`,
      `<b>Kürzen:</b> ${F(35, 100)} = ${F(7, 20)}`,
      `Mit Ganzen: 2,5 = ${M(2, 5, 10)} = ${M(2, 1, 2)}`,
    ],
    tip: 'Stellen nach dem Komma zählen: so viele Nullen bekommt der Nenner.',
  },
  bruchZuDez: {
    steps: [
      '<b>Bring den Nenner auf 10, 100 oder 1000</b>, durch Erweitern oder Kürzen.',
      `Beispiel: ${F(3, 4)} = ${F(75, 100)} = 0,75`,
      `Beispiel: ${F(6, 30)} = ${F(1, 5)} = ${F(2, 10)} = 0,2`,
    ],
    tip: 'Mit welcher Zahl wird der Nenner zu 10, 100 oder 1000?',
  },
  division: {
    steps: [
      '<b>Ein Bruch ist eine Geteilt-Aufgabe:</b> Zähler : Nenner.',
      '<b>Geht es nicht, schreib 0, und hänge eine 0 an den Rest.</b>',
      'Beispiel 3 : 8: 3 : 8 = 0 Rest 3 → 30 : 8 = 3 Rest 6 → 60 : 8 = 7 Rest 4 → 40 : 8 = 5 Rest 0',
      'Ergebnis: <b>0,375</b>',
    ],
    tip: 'Rechne Zähler geteilt durch Nenner und hänge an jeden Rest eine 0.',
  },
  periode: {
    steps: [
      '<b>Teile wie immer:</b> Zähler : Nenner.',
      '<b>Kommt ein Rest zum zweiten Mal, wiederholen sich die Ziffern.</b>',
      `Beispiel: 1 : 3 = 0,333… = ${D({ int: 0, pre: '', per: '3' })}`,
      `Beispiel: 5 : 6 = 0,8333… = ${D({ int: 0, pre: '8', per: '3' })}. In der App: <b>0,8</b> und Periode <b>3</b>.`,
    ],
    tip: 'Achte auf den Rest: Kommt er wieder, beginnt die Periode.',
  },
  ordnenDez: {
    steps: [
      '<b>Schreib alle Zahlen gleich lang</b>, hänge Nullen oder die Periode an.',
      `0,3 = 0,300 · 0,33 = 0,330 · ${D({ int: 0, pre: '', per: '3' })} = 0,333…`,
      '<b>Vergleiche Stelle für Stelle</b> von links.',
      '<b>Zahl dazwischen:</b> Hänge eine Stelle an. Zwischen 0,4 und 0,5 liegt 0,45.',
    ],
    tip: 'Alle Zahlen gleich lang machen, dann Stelle für Stelle vergleichen.',
  },
  strahlDez: {
    steps: [
      '<b>Zwischen 0 und 1 sind 10 Striche:</b> jeder Strich ist 0,1.',
      '<b>Zwischen 2,3 und 2,4 sind 10 Striche:</b> jeder Strich ist 0,01.',
      'Zähle die Striche von der Zahl links aus.',
    ],
    tip: 'Was ist ein Schritt wert? Dann Schritte zählen.',
  },
  wichtige: {
    steps: [
      `${F(1, 2)} = 0,5 · ${F(1, 4)} = 0,25 · ${F(3, 4)} = 0,75`,
      `${F(1, 5)} = 0,2 · ${F(2, 5)} = 0,4 · ${F(1, 10)} = 0,1`,
      `${F(1, 8)} = 0,125 · ${F(1, 20)} = 0,05 · ${F(1, 25)} = 0,04`,
      `${F(1, 3)} = ${D({ int: 0, pre: '', per: '3' })} · ${F(2, 3)} = ${D({ int: 0, pre: '', per: '6' })} · ${F(1, 9)} = ${D({ int: 0, pre: '', per: '1' })}`,
    ],
    tip: 'Ein Viertel ist ein halbes Halbes: 0,5 : 2 = 0,25.',
  },
};
