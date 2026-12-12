import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  gcd, lcm, lcmAll, frac, fromMixed, cmp, eq, toMixed, hasTerminatingDecimal, toPowerOfTen,
  decimal, decimalText, fromDecimal, parseDecimalInput, parseFractionInput, divisionSteps,
} from '../app/js/math/frac.js';

test('ggT, kgV und Kürzen', () => {
  assert.equal(gcd(12, 18), 6);
  assert.equal(lcm(4, 6), 12);
  assert.equal(lcmAll([3, 4, 6]), 12);
  assert.deepEqual(frac(6, 8), { n: 3, d: 4 });
  assert.deepEqual(frac(3, -6), { n: -1, d: 2 });
  assert.deepEqual(fromMixed(2, 3, 4), { n: 11, d: 4 });
  assert.deepEqual(toMixed(frac(11, 4)), { w: 2, n: 3, d: 4 });
  assert.throws(() => frac(1, 0));
});

test('Vergleichen', () => {
  assert.equal(cmp(frac(3, 4), frac(5, 6)), -1);
  assert.equal(cmp(frac(2, 4), frac(1, 2)), 0);
  assert.equal(cmp(frac(7, 8), frac(6, 7)), 1);
  assert.ok(eq(frac(10, 20), frac(1, 2)));
});

test('Abbrechende Dezimalzahlen und Zehnerpotenzen', () => {
  assert.equal(hasTerminatingDecimal(frac(3, 40)), true);
  assert.equal(hasTerminatingDecimal(frac(1, 6)), false);
  assert.deepEqual(toPowerOfTen(frac(3, 4)), { n: 75, d: 100 });
  assert.deepEqual(toPowerOfTen(frac(3, 125)), { n: 24, d: 1000 });
  assert.equal(toPowerOfTen(frac(1, 3)), null);
});

test('Dezimalentwicklung mit Periode', () => {
  const cases = [
    [3, 8, { int: 0, pre: '375', per: '' }, '0,375'],
    [1, 3, { int: 0, pre: '', per: '3' }, '0,3̅'],
    [5, 6, { int: 0, pre: '8', per: '3' }, '0,83̅'],
    [2, 11, { int: 0, pre: '', per: '18' }, '0,1̅8̅'],
    [1, 7, { int: 0, pre: '', per: '142857' }, '0,1̅4̅2̅8̅5̅7̅'],
    [7, 12, { int: 0, pre: '58', per: '3' }, '0,583̅'],
    [11, 4, { int: 2, pre: '75', per: '' }, '2,75'],
    [4, 1, { int: 4, pre: '', per: '' }, '4'],
  ];
  for (const [n, d, dec, text] of cases) {
    assert.deepEqual(decimal(frac(n, d)), dec, `${n}/${d}`);
    assert.equal(decimalText(dec), text, `${n}/${d}`);
  }
});

test('Zurück vom Dezimalbruch zum Bruch, auch periodisch', () => {
  assert.deepEqual(fromDecimal(0, '375'), frac(3, 8));
  assert.deepEqual(fromDecimal(0, '', '3'), frac(1, 3));
  assert.deepEqual(fromDecimal(0, '8', '3'), frac(5, 6));
  assert.deepEqual(fromDecimal(0, '', '18'), frac(2, 11));
  assert.deepEqual(fromDecimal(2, '4'), frac(12, 5));
  // Rundweg für viele Brüche
  for (let d = 1; d <= 40; d++) for (let n = 0; n <= 2 * d; n++) {
    const f = frac(n, d), dec = decimal(f);
    assert.deepEqual(fromDecimal(dec.int, dec.pre, dec.per), f, `${n}/${d}`);
  }
});

test('Eingaben lesen: Komma, Punkt, Periode, gemischte Zahlen', () => {
  assert.deepEqual(parseDecimalInput('0,75'), frac(3, 4));
  assert.deepEqual(parseDecimalInput('2.4'), frac(12, 5));
  assert.deepEqual(parseDecimalInput(',5'), frac(1, 2));
  assert.deepEqual(parseDecimalInput('0,8', '3'), frac(5, 6));
  assert.deepEqual(parseDecimalInput('0,', '33'), frac(1, 3));     // längere Periode, gleicher Wert
  assert.equal(parseDecimalInput('0,7a'), null);
  assert.equal(parseDecimalInput(''), null);
  const p = parseFractionInput('2', '3', '4');
  assert.deepEqual(p.value, frac(11, 4));
  assert.deepEqual(parseFractionInput('', '6', '8').value, frac(3, 4));
  assert.deepEqual(parseFractionInput('3', '', ''), frac(3));
  assert.equal(parseFractionInput('', '3', '0'), null);
  assert.equal(parseFractionInput('', '3', ''), null);
});

test('Schriftliche Division liefert Schritte und erkennt die Periode', () => {
  const a = divisionSteps(3, 8);
  assert.deepEqual(a.steps.map(s => s.q), [0, 3, 7, 5]);
  assert.equal(a.repeats, false);
  const b = divisionSteps(5, 6);
  assert.deepEqual(b.steps.map(s => [s.dividend, s.q, s.rest]), [[5, 0, 5], [50, 8, 2], [20, 3, 2]]);
  assert.equal(b.repeats, true);
});
