// E2E: Mathearbeit Brüche – echte Bedienung aller Eingabearten, Tipp, zweiter Versuch, Ampel, Probearbeit
import { test, expect, seed, seededState, readState } from './helpers.js';

const MKEY = 'einmaleins-mathe-v1';
const readMathe = page => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), MKEY);
const current = page => page.evaluate(() => {
  const t = document.querySelector('#mathe-session').mathe.task;
  return { kind: t.kind, topic: t.topic, sample: t.sample, line: t.line ? { from: t.line.from, step: t.line.step } : null };
});

/** Antwort über die echte Oberfläche eingeben */
async function answerViaUi(page, t, ans = t.sample) {
  const w = page.locator('.mwidget');
  switch (t.kind) {
    case 'cmp': await w.locator(`.cmpb[data-v="${ans}"]`).click(); break;
    case 'mc': await w.locator(`.mopt[data-i="${ans}"]`).click(); break;
    case 'order': for (const ix of ans) await w.locator(`.mord-pool [data-ix="${ix}"]`).click(); break;
    case 'int': await page.fill('#m-int', ans.text); break;
    case 'frac':
      if (ans.w && await page.locator('#m-w').count()) await page.fill('#m-w', ans.w);
      await page.fill('#m-n', ans.n); await page.fill('#m-d', ans.d); break;
    case 'dec':
      await page.fill('#m-dec', ans.text);
      if (ans.period) await page.fill('#m-per', ans.period); break;
    case 'place': {
      const { from, step } = t.line, v = ans.value;
      const i = ((v.n * from.d - from.n * v.d) * step.d) / (v.d * from.d * step.n);
      await page.locator(`.numline [data-tick="${Math.round(i)}"]`).click();
      break;
    }
    default: throw new Error(t.kind);
  }
}

/** Sicher falsche Antwort */
function wrong(t) {
  if (t.kind === 'int') return { text: String(Number(t.sample.text) + 1) };
  throw new Error('nur für int');
}

async function openTopic(page, id) {
  await page.goto('/');
  await page.click('.mathe-entry');
  await page.click(`.mrow[data-id="${id}"]`);
  await page.click('[data-m=go]');
}

test.describe('Mathearbeit', () => {
  test('Einstieg: Karte, Checkliste, Weiter lernen, Erklärung, kurze Sitzung ohne Tab-Leiste', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.mathe-entry .amp')).toHaveCount(13);
    await page.click('.mathe-entry');
    await expect(page.locator('.mrow')).toHaveCount(13);
    await expect(page.locator('.mrow').nth(1)).toContainText('S. 25, Nr. 19a, b');
    await page.click('.cta[data-m=topic]');
    await expect(page.locator('.hero h1')).toHaveText('Brüche vergleichen und der Größe nach ordnen');
    await expect(page.locator('.lesson li')).toHaveCount(5);
    await page.click('[data-m=go]');
    await expect(page.locator('.pinfo')).toContainText('Aufgabe 1 von 5');
    await expect(page.locator('#tabs')).toBeHidden();
    await page.click('[data-m=quit]');
    await expect(page.locator('#tabs')).toBeVisible();
  });

  test('Thema komplett richtig: Ampel wird grün, Weiter lernen springt zum nächsten Thema', async ({ page }) => {
    await openTopic(page, 'gemischt');
    for (let i = 0; i < 5; i++) {
      const t = await current(page);
      await answerViaUi(page, t);
      await page.click('[data-m=check]');
      await expect(page.locator('.mfeedback.ok')).toBeVisible();
      await page.click('[data-m=next]');
    }
    await expect(page.locator('.hero h1')).toHaveText('Alles geschafft!');
    await expect(page.locator('.list .amp.gruen')).toHaveCount(1);
    const m = await readMathe(page);
    expect(m.topics.gemischt.last).toEqual([1, 1, 1, 1, 1]);
    await page.click('[data-tab=mathe]');
    await expect(page.locator('.mrow[data-id="gemischt"] .amp.gruen')).toBeVisible();
    await expect(page.locator('.cta[data-m=topic]')).toContainText('Brüche vergleichen');
  });

  test('Fehler: erst Tipp und zweiter Versuch, dann Lösungsweg; Ampel zählt fair', async ({ page }) => {
    await openTopic(page, 'anteile');
    // Aufgabe 1: falsch, dann richtig → zählt weder für noch gegen die Ampel
    let t = await current(page);
    await answerViaUi(page, t, wrong(t));
    await page.click('[data-m=check]');
    await expect(page.locator('.mretry')).toContainText('Noch nicht ganz');
    await expect(page.locator('.mretry')).toContainText('Tipp:');
    await page.fill('#m-int', t.sample.text);
    await page.click('[data-m=check]');
    await expect(page.locator('.mfeedback h3')).toHaveText('Geschafft, im zweiten Versuch!');
    expect((await readMathe(page)).topics.anteile).toBeUndefined();
    await page.click('[data-m=next]');
    // Aufgabe 2: zweimal falsch → Lösung und Lösungsweg, zählt als Fehler
    t = await current(page);
    await answerViaUi(page, t, wrong(t));
    await page.click('[data-m=check]');
    await page.fill('#m-int', String(Number(t.sample.text) + 2));
    await page.click('[data-m=check]');
    await expect(page.locator('.mfeedback.bad h3')).toHaveText('Noch nicht. So geht es:');
    await expect(page.locator('.mfeedback .msol')).toContainText(t.sample.text);
    await expect(page.locator('.mfeedback details[open] .mexplain li').first()).toBeVisible();
    expect((await readMathe(page)).topics.anteile.last).toEqual([0]);
    await page.click('[data-m=next]');
    // Aufgabe 3: Tipp geholt, dann richtig → neutral
    t = await current(page);
    await page.click('[data-m=hint]');
    await expect(page.locator('.mhint')).toContainText('Tipp:');
    await answerViaUi(page, t);
    await page.click('[data-m=check]');
    await expect(page.locator('.mfeedback h3')).toHaveText('Richtig, mit Tipp!');
    expect((await readMathe(page)).topics.anteile.last).toEqual([0]);
  });

  test('Probearbeit: alle 13 Themen über die echte Bedienung, Auswertung mit Lösungen', async ({ page }) => {
    await page.goto('/');
    await page.click('.mathe-entry');
    await page.click('[data-m=start][data-mode=probe]');
    const kinds = new Set(), topics = new Set();
    let n = 0;
    while (await page.locator('#mathe-session').count()) {
      const t = await current(page);
      kinds.add(t.kind); topics.add(t.topic);
      await expect(page.locator('[data-m=hint]')).toHaveCount(0);     // in der Arbeit gibt es keine Tipps
      await answerViaUi(page, t);
      await page.click('[data-m=check]');
      n++;
      expect(n).toBeLessThan(20);
    }
    expect(topics.size).toBe(13);
    for (const k of ['cmp', 'mc', 'int', 'frac', 'dec']) expect(kinds.has(k), k).toBe(true);
    await expect(page.locator('.hero h1')).toHaveText('Alles geschafft!');
    await expect(page.locator('.mreview')).toHaveCount(n);
    await expect(page.locator('.mreview.bad')).toHaveCount(0);
    const m = await readMathe(page);
    expect(m.probes).toHaveLength(1);
    expect(m.probes[0]).toMatchObject({ ok: n, total: n });
  });

  test('Jedes Thema einzeln: alle Aufgaben per Antippen und Eingabe lösbar', async ({ page }) => {
    test.setTimeout(120_000);
    for (const id of ['vergleichen', 'gemischt', 'strahl', 'strahlSelbst', 'anteile', 'anteilBruch', 'dezZuBruch', 'bruchZuDez', 'division', 'periode', 'ordnenDez', 'strahlDez', 'wichtige']) {
      await openTopic(page, id);
      for (let i = 0; i < 12 && await page.locator('#mathe-session').count(); i++) {
        const t = await current(page);
        expect(t.topic).toBe(id);
        await answerViaUi(page, t);
        await page.click('[data-m=check]');
        await expect(page.locator('.mfeedback.ok')).toBeVisible();
        await page.click('[data-m=next]');
      }
      await expect(page.locator('.hero h1')).toHaveText('Alles geschafft!');
    }
  });

  test('Mathe ändert nichts am Einmaleins und bleibt nach dem Neuladen erhalten', async ({ page }) => {
    await seed(page, seededState());
    await openTopic(page, 'wichtige');
    const before = await readState(page);
    const t = await current(page);
    await answerViaUi(page, t);
    await page.click('[data-m=check]');
    await page.reload();
    const after = await readState(page);
    expect(after.items).toEqual(before.items);
    expect(after.total).toBe(before.total);
    expect((await readMathe(page)).topics.wichtige.n).toBe(1);
  });
});
