// Exakte Bruchrechnung für die Mathearbeit: reine Funktionen, keine Rundungsfehler (1/3 bleibt 1/3).
// Ein Bruch ist { n, d } mit d > 0, immer gekürzt.

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
export const lcmAll = list => list.reduce((acc, x) => lcm(acc, x), 1);

export function frac(n, d = 1) {
  if (d === 0) throw new Error('Nenner 0');
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
export const fromMixed = (w, n, d) => frac(w * d + n, d);
export const eq = (a, b) => a.n === b.n && a.d === b.d;
/** −1, 0 oder 1 */
export const cmp = (a, b) => Math.sign(a.n * b.d - b.n * a.d);
export const value = a => a.n / a.d;
export const mul = (a, b) => frac(a.n * b.n, a.d * b.d);
export const add = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const isReduced = (n, d) => gcd(n, d) === 1;

/** Zerlegung in gemischte Zahl (für positive Brüche) */
export function toMixed(a) {
  return { w: Math.floor(a.n / a.d), n: a.n % a.d, d: a.d };
}

/** Lässt sich der Nenner auf 10, 100, 1000 … erweitern? (nur Faktoren 2 und 5) */
export function hasTerminatingDecimal(a) {
  let d = a.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

/** Erweitern auf Zehnerpotenz: 3/4 → { n: 75, d: 100 } */
export function toPowerOfTen(a) {
  if (!hasTerminatingDecimal(a)) return null;
  let d = 1;
  while (d % a.d !== 0) d *= 10;
  return { n: a.n * (d / a.d), d };
}

/**
 * Dezimalentwicklung per schriftlicher Division: { int, pre, per }
 * int: Ganze (als Zahl), pre: Ziffern vor der Periode, per: Periode ('' wenn abbrechend).
 * 5/6 → { int: 0, pre: '8', per: '3' }, 3/8 → { int: 0, pre: '375', per: '' }
 */
export function decimal(a) {
  const int = Math.floor(a.n / a.d);
  let r = a.n % a.d;
  const digits = [];
  const seen = new Map();
  while (r !== 0 && !seen.has(r)) {
    seen.set(r, digits.length);
    r *= 10;
    digits.push(Math.floor(r / a.d));
    r %= a.d;
  }
  if (r === 0) return { int, pre: digits.join(''), per: '' };
  const start = seen.get(r);
  return { int, pre: digits.slice(0, start).join(''), per: digits.slice(start).join('') };
}

/** Text mit Komma, Periode als Kombinationszeichen-Überstrich: 0,83̅ */
export function decimalText(dec) {
  const over = s => [...s].map(c => `${c}̅`).join('');
  const frac = dec.pre + (dec.per ? over(dec.per) : '');
  return frac ? `${dec.int},${frac}` : String(dec.int);
}

/** Bruch aus Dezimalangabe: int, pre ('Ziffern nach dem Komma'), per ('Periode'); exakt mit BigInt */
export function fromDecimal(int, pre = '', per = '') {
  const B = BigInt;
  const p = B(10) ** B(pre.length);
  const k = per ? B(10) ** B(per.length) - 1n : 1n;
  let num = (B(int) * p + B(pre || 0)) * k + (per ? B(per) : 0n);
  let den = p * k;
  let a = num, b = den;
  while (b) [a, b] = [b, a % b];
  num /= a; den /= a;
  return { n: Number(num), d: Number(den) };
}

/**
 * Eingabe einer Dezimalzahl lesen: „0,75“, „2.4“, „,5“; Periode separat.
 * Liefert Bruch oder null bei ungültiger Eingabe.
 */
export function parseDecimalInput(text, periodText = '') {
  const t = String(text || '').trim().replace(/\s+/g, '').replace('.', ',');
  const per = String(periodText || '').trim().replace(/\s+/g, '');
  if (!/^\d*(,\d*)?$/.test(t) || !/^\d*$/.test(per)) return null;
  if (!t && !per) return null;
  const [i, p = ''] = t.split(',');
  return fromDecimal(Number(i || 0), p, per);
}

/** Eingabe eines Bruchs oder einer gemischten Zahl lesen; ganze Zahl optional */
export function parseFractionInput(wholeText, numText, denText) {
  const w = String(wholeText || '').trim(), n = String(numText || '').trim(), d = String(denText || '').trim();
  if (![w, n, d].every(x => /^\d*$/.test(x))) return null;
  if (!n && !d) return w ? frac(Number(w)) : null;
  if (!n || !d || Number(d) === 0) return null;
  return { value: fromMixed(Number(w || 0), Number(n), Number(d)), n: Number(n), d: Number(d), w: Number(w || 0) };
}

/**
 * Schritte der schriftlichen Division n : d (für Lösungswege).
 * [{ dividend, q, rest }], dazu, ob ein Rest wiederkehrt (Periode).
 */
export function divisionSteps(n, d, maxSteps = 10) {
  const steps = [];
  let r = n;
  const seen = new Set();
  for (let i = 0; i < maxSteps; i++) {
    const q = Math.floor(r / d), rest = r % d;
    steps.push({ dividend: r, q, rest });
    if (rest === 0) return { steps, repeats: false };
    if (seen.has(rest)) return { steps, repeats: true };
    seen.add(rest);
    r = rest * 10;
  }
  return { steps, repeats: false, cut: true };
}
