import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frac, eq, cmp, lcmAll, decimal, parseDecimalInput, parseFractionInput } from '../app/js/math/frac.js';
import {
  TOPICS, generate, freshMathe, migrateMathe, recordResult, status, pickTopic, planSession, summaryCounts, SESSION, LESSONS, nextTopic,
} from '../app/js/math/brueche.js';

/** Reproduzierbarer Zufall (mulberry32) */
function seeded(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Eine sicher falsche Antwort im Format der Aufgabe */
function wrongAnswer(task) {
  switch (task.kind) {
    case 'cmp': return task.sample === '<' ? '>' : '<';
    case 'mc': return (task.sample + 1) % task.options.length;
    case 'order': return task.sample.slice().reverse();
    case 'int': return { text: String(Number(task.sample.text) + 1) };
    case 'frac': { const p = parseFractionInput(task.sample.w, task.sample.n, task.sample.d); const v = p.value || p; return { w: '', n: String(v.n + 1), d: String(v.d) }; }
    case 'dec': { const f = parseDecimalInput(task.sample.text, task.sample.period); const g = frac(f.n + f.d * 7, f.d * 7); const dec = decimal(g); return { text: `${dec.int},${dec.pre}`, period: dec.per }; }
    case 'place': return { value: eq(task.sample.value, task.line.from) ? task.line.to : task.line.from };
    default: throw new Error(task.kind);
  }
}

const strings = t => [t.prompt, t.solution, ...(t.explain || []), ...(t.items || []), ...(t.options || [])];

function checkTask(task, label) {
  assert.ok(task.prompt && task.solution, label);
  assert.ok(Array.isArray(task.explain) && task.explain.length && task.explain.every(Boolean), `${label}: Lösungsweg fehlt`);
  for (const s of strings(task)) assert.ok(!/undefined|NaN|\[object/.test(s), `${label}: ${s}`);
  assert.equal(task.check(task.sample).ok, true, `${label}: eigene Lösung wird nicht akzeptiert (${JSON.stringify(task.sample)})`);
  assert.equal(task.check(wrongAnswer(task)).ok, false, `${label}: falsche Antwort wird akzeptiert`);
  if (task.kind === 'mc') assert.equal(new Set(task.options).size, task.options.length, `${label}: doppelte Optionen`);
  if (task.kind === 'order') assert.equal(new Set(task.sample).size, task.items.length, `${label}: Reihenfolge unvollständig`);
  if (task.line) {
    const { from, to, step } = task.line;
    const target = task.line.marker || (task.sample && task.sample.value);
    if (target) {
      assert.ok(cmp(target, from) > 0 && cmp(target, to) < 0, `${label}: außerhalb des Zahlenstrahls`);
      const ticks = (target.n * from.d * step.d - from.n * target.d * step.d) / (target.d * from.d * step.n);
      assert.ok(Number.isInteger(Math.round(ticks * 1e9) / 1e9), `${label}: liegt nicht auf einem Strich`);
    }
  }
}

for (const topic of TOPICS) {
  test(`Thema „${topic.title}“: 400 Zufallsaufgaben sind lösbar, prüfbar und erklärt`, () => {
    const rand = seeded(topic.id.length * 7919);
    for (let i = 0; i < 400; i++) {
      const task = generate(topic.id, rand);
      assert.equal(task.topic, topic.id);
      checkTask(task, `${topic.id}#${i}`);
      if (task.next) { const n2 = task.next(); assert.equal(n2.topic, topic.id); checkTask(n2, `${topic.id}#${i} Schritt 2`); }
    }
  });
}

test('Vergleichen: Methode und Zeichen passen zusammen', () => {
  const rand = seeded(42);
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    const t = generate('vergleichen', rand);
    if (t.kind !== 'cmp') continue;
    seen.add(t.method);
    assert.ok(t.explain[0].startsWith('Methode'), t.explain[0]);
    if (t.method === 'gleich') assert.equal(t.sample, '=');
    else assert.notEqual(t.sample, '=');
  }
  assert.deepEqual([...seen].sort(), ['ganzes', 'gleich', 'halb', 'hauptnenner', 'nenner', 'zaehler']);
});

test('Anteile: ganzzahlige Ergebnisse in der richtigen Einheit', () => {
  const rand = seeded(7);
  for (let i = 0; i < 300; i++) {
    const t = generate('anteile', rand);
    assert.ok(Number.isInteger(Number(t.sample.text)) && Number(t.sample.text) > 0);
    assert.ok(t.solution.endsWith(t.unit));
  }
});

test('Zahlenstrahl selbst einteilen: genau eine Option ist das kgV', () => {
  const rand = seeded(11);
  for (let i = 0; i < 300; i++) {
    const t = generate('strahlSelbst', rand);
    const L = Number(t.options[t.sample]);
    const dens = [...t.prompt.matchAll(/<span>(\d+)<\/span><\/span>/g)].map(m => Number(m[1]));
    assert.equal(L, lcmAll(dens), t.prompt);
    const multiples = t.options.map(Number).filter(v => dens.every(d => v % d === 0));
    assert.deepEqual(multiples, [L], t.options.join(','));
    assert.equal(t.next().line.step.d, L);
  }
});

test('Periode und Division: periodische bzw. abbrechende Ergebnisse', () => {
  const rand = seeded(3);
  for (let i = 0; i < 200; i++) {
    assert.ok(generate('periode', rand).sample.period.length > 0);
    assert.equal(generate('division', rand).sample.period, '');
  }
});

test('Gekürzt ist schöner, ungekürzt zählt aber als richtig', () => {
  const rand = seeded(5);
  let t; do t = generate('anteilBruch', rand); while (t.kind !== 'frac');
  const v = parseFractionInput(t.sample.w, t.sample.n, t.sample.d).value;
  const r = t.check({ w: '', n: String(v.n * 2), d: String(v.d * 2) });
  assert.equal(r.ok, true);
  assert.match(r.note, /gekürzt/);
  assert.equal(t.check({ w: '', n: 'x', d: '3' }).invalid, true);
});

test('Ampel: neu, rot, gelb, grün aus den letzten Antworten', () => {
  const M = freshMathe();
  assert.equal(status(M, 'gemischt'), 'neu');
  [0, 0, 1].forEach(ok => recordResult(M, 'gemischt', !!ok));
  assert.equal(status(M, 'gemischt'), 'rot');
  [1, 1, 1].forEach(ok => recordResult(M, 'gemischt', !!ok));
  assert.equal(status(M, 'gemischt'), 'gelb');                 // 4 von 6
  for (let i = 0; i < 10; i++) recordResult(M, 'gemischt', true);
  assert.equal(status(M, 'gemischt'), 'gruen');
  recordResult(M, 'gemischt', false); recordResult(M, 'gemischt', false);
  assert.equal(status(M, 'gemischt'), 'gelb');                 // 8 von 10
  assert.equal(M.topics.gemischt.last.length, 10);
  assert.deepEqual(summaryCounts(M), { neu: 12, rot: 0, gelb: 1, gruen: 0 });
});

test('Gemischt üben bevorzugt schwache Themen', () => {
  const M = freshMathe();
  for (const t of TOPICS) for (let i = 0; i < 10; i++) recordResult(M, t.id, true);
  for (let i = 0; i < 10; i++) recordResult(M, 'periode', i % 3 === 0);   // rot
  const rand = seeded(9), counts = {};
  for (let i = 0; i < 4000; i++) { const id = pickTopic(M, rand); counts[id] = (counts[id] || 0) + 1; }
  assert.ok(counts.periode > 3 * counts.gemischt, JSON.stringify(counts));
});

test('Sitzungen: Thema, gemischt ohne direkte Wiederholung, Probearbeit mit allen Themen', () => {
  const M = freshMathe(), rand = seeded(1);
  assert.deepEqual(planSession(M, 'thema', 'periode', rand), Array(SESSION.thema).fill('periode'));
  const mix = planSession(M, 'gemischt', null, rand);
  assert.equal(mix.length, SESSION.gemischt);
  for (let i = 1; i < mix.length; i++) assert.notEqual(mix[i], mix[i - 1]);
  const probe = planSession(M, 'probe', null, rand);
  assert.equal(probe.length, TOPICS.length);
  for (const t of TOPICS) assert.ok(probe.includes(t.id), t.id);
});

test('migrateMathe repariert fehlende oder kaputte Daten', () => {
  assert.deepEqual(migrateMathe(null), freshMathe());
  const m = migrateMathe({ topics: { periode: { n: 1, c: 1, last: [1] } } });
  assert.deepEqual(m.probes, []);
  assert.equal(m.topics.periode.n, 1);
});

test('Kurze Häppchen: 5 je Thema, 6 gemischt, Probearbeit eine Aufgabe je Thema', () => {
  assert.deepEqual(SESSION, { thema: 5, gemischt: 6, probe: 13 });
  const probe = planSession(freshMathe(), 'probe', null, seeded(4));
  assert.deepEqual([...probe].sort(), TOPICS.map(t => t.id).sort());
});

test('Jedes Thema hat eine kurze Erklärung mit Schritten und Tipp', () => {
  for (const t of TOPICS) {
    const l = LESSONS[t.id];
    assert.ok(l, t.id);
    assert.ok(l.steps.length >= 2 && l.steps.length <= 5, t.id);
    assert.ok(l.tip && l.tip.length < 90, `${t.id}: Tipp zu lang`);
  }
});

test('Weiter lernen: das erste Thema der Checkliste, das noch nicht sitzt', () => {
  const M = freshMathe();
  assert.equal(nextTopic(M), 'vergleichen');
  for (let i = 0; i < 6; i++) recordResult(M, 'vergleichen', true);
  assert.equal(nextTopic(M), 'gemischt');
  for (const t of TOPICS) for (let i = 0; i < 6; i++) recordResult(M, t.id, true);
  assert.equal(nextTopic(M), null);
});

test('Vergleichsaufgaben liefern Bruchstreifen zum Anschauen', () => {
  const rand = seeded(21);
  for (let i = 0; i < 100; i++) {
    const t = generate('vergleichen', rand);
    assert.ok(Array.isArray(t.visual) && t.visual.every(f => f.n > 0 && f.n <= f.d), JSON.stringify(t.visual));
  }
});
