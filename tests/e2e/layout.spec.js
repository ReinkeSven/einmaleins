// Layout-Prüfung der Mathearbeit mit den echten Schriften: Text überlappt keinen anderen Text,
// keine Knöpfe oder Felder, Platzhalter passen in ihr Feld, nichts ragt aus seinem Kasten.
import { test, expect } from './helpers.js';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const font = (pkg, file) => fs.readFileSync(require.resolve(`${pkg}/files/${file}`)).toString('base64');
const FONT_CSS = [
  ...[400, 600, 800].map(w => `@font-face{font-family:'Figtree';font-weight:${w};src:url(data:font/woff2;base64,${font('@fontsource/figtree', `figtree-latin-${w}-normal.woff2`)}) format('woff2')}`),
  `@font-face{font-family:'Dela Gothic One';src:url(data:font/woff2;base64,${font('@fontsource/dela-gothic-one', 'dela-gothic-one-latin-400-normal.woff2')}) format('woff2')}`,
].join('\n');

// Läuft im Browser
const PROBE = () => {
  const root = document.querySelector('#view');
  const visible = el => {
    if (el.closest('details:not([open]) > :not(summary)')) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none';
  };
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n, id = 0;
  while ((n = walker.nextNode())) {
    if (!n.textContent.trim() || !visible(n.parentElement)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.width > 1 && b.height > 1) texts.push({ id, el: n.parentElement, b, t: n.textContent.trim().slice(0, 30) });
    id++;
  }
  const inter = (a, b, pad = 0) => [Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom + pad, b.bottom + pad) - Math.max(a.top, b.top)];
  const issues = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], c = texts[j];
    if (a.id === c.id) continue;
    const [ox, oy] = inter(a.b, c.b);
    if (ox > 2 && oy > 3) issues.push(`Text über Text: "${a.t}" ↔ "${c.t}"`);
  }
  // Text gegen Knöpfe und Felder (inklusive Schatten), außer im eigenen Element
  const boxes = [...root.querySelectorAll('.btn, .cmpb, .mopt, .ochip, input, .bar, .amp')].filter(visible);
  for (const tx of texts) for (const box of boxes) {
    if (box.contains(tx.el)) continue;
    const r = box.getBoundingClientRect();
    const sh = getComputedStyle(box).boxShadow;                 // Schatten nach unten zählt mit
    const pad = sh && sh !== 'none' ? Math.max(0, parseFloat((sh.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/) || [0, 0, 0])[2])) : 0;
    const ox = Math.min(tx.b.right, r.right) - Math.max(tx.b.left, r.left);
    const oy = Math.min(tx.b.bottom, r.bottom + pad) - Math.max(tx.b.top, r.top);
    if (ox > 2 && oy > 2) issues.push(`Text über Element: "${tx.t}" ↔ ${box.className || box.tagName}`);
  }
  // Platzhalter passen ins Feld
  const cv = document.createElement('canvas').getContext('2d');
  for (const inp of root.querySelectorAll('input[placeholder]')) {
    if (inp.value) continue;
    const st = getComputedStyle(inp, '::placeholder');
    cv.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const s2 = getComputedStyle(inp);
    const room = inp.clientWidth - parseFloat(s2.paddingLeft) - parseFloat(s2.paddingRight);
    if (cv.measureText(inp.placeholder).width > room + 1) issues.push(`Platzhalter abgeschnitten: "${inp.placeholder}"`);
  }
  // Vergleichsausdruck bleibt in einer Zeile
  for (const ex of root.querySelectorAll('.mexpr')) if (ex.getBoundingClientRect().height > 80) issues.push('Vergleichsausdruck bricht um');
  // Überläufe
  for (const el of root.querySelectorAll('.card, .btn, .mopt, .ochip, .mrow, .pinfo, .bar-row, .mfrac, .mdec, .mint, .mexpr, .lesson li, .mexplain li')) {
    if (visible(el) && el.scrollWidth > el.clientWidth + 2) issues.push(`Überlauf: ${el.className} "${el.textContent.trim().slice(0, 30)}"`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth + 1) issues.push('Seite breiter als Bildschirm');
  // Brüche und Dezimalzahlen im Fließtext: umschließende <span> dürfen kein Raster oder Block sein
  // (fängt Klassen-Kollisionen mit anderen App-Bereichen ab, z. B. .mx = Album-Raster)
  for (const el of root.querySelectorAll('.mtask .fr, .mtask .dz, .mfeedback .fr, .lesson .fr, .mexplain .fr, .mretry .fr, .mhint .fr')) {
    for (let p = el.parentElement; p && p.tagName === 'SPAN' && !p.classList.contains('mexpr') && !p.parentElement.classList.contains('mexpr') && !p.closest('.bars'); p = p.parentElement) {
      const d = getComputedStyle(p).display;
      if (d === 'grid' || d === 'block' || d === 'flex') { issues.push(`Formel in ${d}-Element: ${p.className} "${p.textContent.trim().slice(0, 20)}"`); break; }
    }
  }
  return issues;
};

const TOPICS = ['vergleichen', 'gemischt', 'strahl', 'strahlSelbst', 'anteile', 'anteilBruch', 'dezZuBruch', 'bruchZuDez', 'division', 'periode', 'ordnenDez', 'strahlDez', 'wichtige'];

test.use({ serviceWorkers: 'block', actionTimeout: 5000 });

for (const width of [320, 390]) {
  test(`Mathearbeit: kein überlappender oder abgeschnittener Text bei ${width} px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 800 });
    await page.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: FONT_CSS }));
    const found = new Set();
    const note = async where => { for (const i of await page.evaluate(PROBE)) found.add(`${where}: ${i}`); };
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.click('.mathe-entry');
    await note('Übersicht');
    for (const id of TOPICS) {
      for (let round = 0; round < 3; round++) {        // drei verschiedene Zufallsaufgaben je Thema
        await page.click(`.mrow[data-id="${id}"]`);
        if (round === 0) await note(`${id} Erklärung`);
        await page.click('[data-m=go]');
        await note(`${id} Aufgabe`);
        await page.click('[data-m=hint]');
        await note(`${id} Tipp`);
        const kind = await page.evaluate(() => document.querySelector('#mathe-session').mathe.task.kind);
        for (let a = 0; a < 2 && await page.locator('[data-m=check]').count(); a++) {
          if (kind === 'cmp') await page.locator('.cmpb').first().click();
          else if (kind === 'mc') await page.locator('.mopt').first().click();
          else if (kind === 'order') { while (await page.locator('.mord-pool .ochip:not([disabled])').count()) await page.locator('.mord-pool .ochip:not([disabled])').first().click(); }
          else if (kind === 'place') await page.locator('.numline [data-tick]').first().click();
          else if (kind === 'int') await page.fill('#m-int', '9999');
          else if (kind === 'frac') { await page.fill('#m-n', '99'); await page.fill('#m-d', '97'); }
          else if (kind === 'dec') await page.fill('#m-dec', '9,99');
          await page.click('[data-m=check]');
          await note(`${id} Versuch ${a + 1}`);
        }
        await page.locator('details').evaluateAll(ds => ds.forEach(d => { d.open = true; }));
        await note(`${id} Lösung`);
        await page.click('[data-m=quit]');
      }
    }
    expect([...found]).toEqual([]);
  });
}
