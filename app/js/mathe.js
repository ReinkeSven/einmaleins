// Oberfläche „Mathearbeit üben“: Übersicht mit Ampel-Checkliste, kurze Erklärung je Thema,
// Übungssitzung mit Tipp und zweitem Versuch, Auswertung. Eigener Speicher, unabhängig vom Einmaleins.
// Grundsätze: kurze Häppchen, ein klarer nächster Schritt, erst erklären, dann üben, kein Zeitdruck,
// freundliche Rückmeldung. Für die Ampel zählt nur „beim ersten Versuch ohne Tipp richtig“.

import {
  TOPICS, LESSONS, generate, freshMathe, migrateMathe, recordResult, status, STATUS_TEXT, planSession,
  summaryCounts, SESSION, nextTopic, D,
} from './math/brueche.js';
import { frac, eq, decimal, toMixed, parseDecimalInput, parseFractionInput } from './math/frac.js';

const KEY = 'einmaleins-mathe-v1';
const MODE_NAME = { thema: 'Thema üben', gemischt: 'Gemischt üben', probe: 'Probearbeit' };
const PRAISE = ['Richtig!', 'Super!', 'Genau!', 'Stark!', 'Klasse!'];

const M = load();
let sess = null;          // laufende Sitzung
let widget = null;        // aktuelles Eingabe-Element
let lessonTopic = null;   // Thema der Erklärkarte
let ctx = { show: () => {}, esc: s => String(s) };

export function initMathe(opts) { ctx = { ...ctx, ...opts }; }

function load() {
  try { return migrateMathe(JSON.parse(localStorage.getItem(KEY))); } catch { return freshMathe(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(M)); } catch { /* ohne Speicher keine Ampel über Sitzungen */ }
}
const topicOf = id => TOPICS.find(t => t.id === id);
const dot = st => `<i class="amp ${st}" aria-hidden="true"></i>`;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ---------- Bruchstreifen ---------- */
function barsHtml(list) {
  if (!list || !list.length) return '';
  const rows = list.map(f => {
    const cells = Array.from({ length: f.d }, (_, i) => `<i class="${i < f.n ? 'on' : ''}"></i>`).join('');
    return `<div class="bar-row"><span class="bar-l"><span class="fr"><span>${f.n}</span><span>${f.d}</span></span></span><span class="bar" style="grid-template-columns:repeat(${f.d},1fr)">${cells}</span></div>`;
  }).join('');
  return `<div class="bars" aria-label="Bruchstreifen: gleich lange Streifen, gefärbt ist der Anteil">${rows}</div>`;
}

/* ---------- Startseiten-Karte ---------- */
export function matheEntryCard() {
  const c = summaryCounts(M);
  const dots = TOPICS.map(t => dot(status(M, t.id))).join('');
  return `<button class="card mathe-entry" data-tab="mathe">
    <span class="card-head"><h3>Mathearbeit üben</h3><span class="pill">Brüche</span></span>
    <span class="amps">${dots}</span>
    <span class="small">${c.gruen} von ${TOPICS.length} Themen sitzen</span>
  </button>`;
}

/* ---------- Übersicht ---------- */
export function vMathe() {
  const c = summaryCounts(M);
  const last = M.probes[M.probes.length - 1];
  const next = nextTopic(M);
  const rows = TOPICS.map((t, i) => {
    const st = status(M, t.id);
    return `<li><button class="mrow${t.id === next ? ' next' : ''}" data-m="topic" data-id="${t.id}">
      ${dot(st)}<span class="mrow-t"><b>${i + 1}. ${ctx.esc(t.title)}</b><small>${STATUS_TEXT[st]}${t.ref ? ` · ${ctx.esc(t.ref)}` : ''}</small></span><span class="go" aria-hidden="true">›</span>
    </button></li>`;
  }).join('');
  const cta = next
    ? `<button class="cta" data-m="topic" data-id="${next}"><div><h2>Weiter lernen</h2><p>${ctx.esc(topicOf(next).title)} · ${SESSION.thema} Aufgaben</p></div><span class="badge">›</span></button>`
    : '<div class="card stack"><h3>Alle Themen sitzen!</h3><p class="small">Jetzt ist eine Probearbeit ein guter Test.</p></div>';
  return `<div class="hero"><button class="btn back" data-tab="home">← Zurück</button>
    <h1>Mathearbeit: Brüche</h1>
    <p>${c.gruen} von ${TOPICS.length} Themen sitzen. Immer nur ein kleines Stück, ohne Zeitdruck.</p></div>
  ${cta}
  <div class="btns">
    <button class="btn" data-m="start" data-mode="gemischt">Gemischt üben<br><small>${SESSION.gemischt} Aufgaben</small></button>
    <button class="btn" data-m="start" data-mode="probe">Probearbeit<br><small>${SESSION.probe} Aufgaben wie in der Arbeit</small></button>
  </div>
  ${last ? `<p class="small">Letzte Probearbeit am ${new Date(last.t).toLocaleDateString('de-DE')}: ${last.ok} von ${last.total} richtig.</p>` : ''}
  <section class="card"><div class="card-head"><h3>Checkliste</h3></div>
    <ul class="mlist">${rows}</ul>
    <div class="legend">${['gruen', 'gelb', 'rot', 'neu'].map(s => `<span>${dot(s)}${STATUS_TEXT[s]}</span>`).join('')}</div>
    <p class="small">Grün wird ein Thema, wenn die letzten Aufgaben ohne Tipp beim ersten Versuch klappen.</p>
  </section>`;
}

/* ---------- Erklärkarte ---------- */
function lessonHtml(id) {
  const l = LESSONS[id];
  return `<ol class="lesson">${l.steps.map(s => `<li>${s}</li>`).join('')}</ol><p class="tipline"><b>Merke:</b> ${ctx.esc(l.tip)}</p>`;
}
export function vMatheLesson() {
  const t = topicOf(lessonTopic);
  return `<div class="hero"><button class="btn back" data-tab="mathe">← Zurück</button><span class="label">So geht's</span><h1>${ctx.esc(t.title)}</h1></div>
  <section class="card stack">${lessonHtml(lessonTopic)}</section>
  ${t.ref ? `<p class="small">Im Buch: ${ctx.esc(t.ref)}</p>` : ''}
  <button class="cta" data-m="go"><div><h2>Los geht's</h2><p>${SESSION.thema} Aufgaben. Du kannst jederzeit einen Tipp holen.</p></div><span class="badge">›</span></button>`;
}

/* ---------- Sitzung ---------- */
function start(mode, topicId) {
  sess = { mode, topicId, plan: planSession(M, mode, topicId), i: 0, results: [], streak: 0 };
  nextTask();
  ctx.show('mathe-play');
}
function nextTask() {
  sess.task = sess.pendingNext || generate(sess.plan[sess.i]);
  Object.assign(sess, { pendingNext: null, answered: null, given: null, attempt: 0, hinted: false, retryNote: null });
}
function advance() {
  if (!sess.pendingNext) sess.i++;
  if (sess.i >= sess.plan.length) return finish();
  nextTask();
  ctx.show('mathe-play');
}
function finish() {
  if (sess.mode === 'probe') {
    M.probes = [...M.probes, { t: Date.now(), ok: sess.results.filter(r => r.ok).length, total: sess.results.length }].slice(-20);
    save();
  }
  ctx.show('mathe-result');
}

/** Ergebnis einer Aufgabe festhalten. firstTry: ohne Tipp beim ersten Versuch richtig */
function settle(ok, ans) {
  const t = sess.task;
  if (ok && sess.attempt === 0 && !sess.hinted) recordResult(M, t.topic, true);
  else if (!ok) recordResult(M, t.topic, false);
  save();
  sess.results.push({ task: t, ok, helped: ok && (sess.attempt > 0 || sess.hinted), given: describe(t, ans) });
  sess.streak = ok ? sess.streak + 1 : 0;
  if (t.next) sess.pendingNext = t.next();
}

function submit() {
  if (!sess || sess.answered || !widget) return;
  const msg = document.querySelector('#mmsg');
  const ans = widget.get();
  if (ans === null) { msg.textContent = 'Gib zuerst eine Antwort ein.'; return; }
  const res = sess.task.check(ans);
  if (res.invalid) { msg.textContent = 'Das kann ich nicht lesen. Bitte nur Ziffern und ein Komma.'; return; }
  if (sess.mode === 'probe') { settle(res.ok, ans); return advance(); }
  if (!res.ok && sess.attempt === 0) {           // zweiter Versuch mit Tipp
    sess.attempt = 1;
    sess.hinted = true;
    sess.given = ans;
    sess.retryNote = true;
    return ctx.show('mathe-play');
  }
  settle(res.ok, ans);
  sess.answered = res;
  sess.given = ans;
  ctx.show('mathe-play');
}

/** Gegebene Antwort lesbar machen (für die Auswertung) */
function describe(t, ans) {
  switch (t.kind) {
    case 'cmp': return ans.replace('<', '&lt;').replace('>', '&gt;');
    case 'mc': return t.options[ans];
    case 'order': return ans.map(i => t.items[i]).join(' &lt; ');
    case 'int': return `${ctx.esc(ans.text)} ${t.unit}`;
    case 'frac': { const p = parseFractionInput(ans.w, ans.n, ans.d); return p ? fracHtml(p.value || p, p.n !== undefined ? p : null) : ctx.esc(`${ans.w} ${ans.n}/${ans.d}`); }
    case 'dec': { const f = parseDecimalInput(ans.text, ans.period); return f ? D(decimal(f)) : ctx.esc(ans.text); }
    case 'place': return valueHtml(t.line, ans.value);
    default: return '';
  }
}
const fracHtml = (v, raw) => {
  if (raw) return `${raw.w ? `${raw.w}&thinsp;` : ''}<span class="fr"><span>${raw.n}</span><span>${raw.d}</span></span>`;
  if (v.d === 1) return String(v.n);
  const m = toMixed(v);
  return `${m.w ? `${m.w}&thinsp;` : ''}<span class="fr"><span>${m.n}</span><span>${m.d}</span></span>`;
};
const valueHtml = (line, v) => ([10, 100, 1000].includes(line.step.d) ? D(decimal(v)) : fracHtml(v));
/** Tipp: erster Schritt des Lösungswegs; endet er mit Doppelpunkt, kommt der nächste Schritt dazu
 *  (beim Ordnen nicht, dort wäre der nächste Schritt schon die Lösung) */
const hintText = t => {
  const first = t.explain[0];
  if (!first.trim().endsWith(':') || t.explain.length < 2) return first;
  return t.kind === 'order' ? `${first.trim().slice(0, -1)}.` : `${first} ${t.explain[1]}`;
};

export function vMathePlay() {
  const t = sess.task, topic = topicOf(t.topic), done = sess.answered;
  const probe = sess.mode === 'probe';
  const dots = sess.plan.map((_, i) => `<i class="${i < sess.i ? 'done' : i === sess.i ? 'now' : ''}"></i>`).join('');
  let feedback = '';
  if (done) {
    const title = done.ok ? (sess.attempt > 0 ? 'Geschafft, im zweiten Versuch!' : sess.hinted ? 'Richtig, mit Tipp!' : pick(PRAISE)) : 'Noch nicht. So geht es:';
    feedback = `<section class="card mfeedback ${done.ok ? 'ok' : 'bad'}" aria-live="polite">
      <h3>${title}</h3>
      ${done.note ? `<p>${done.note}</p>` : ''}
      ${done.ok ? '' : `<p>Richtig ist: <b class="msol">${t.solution}</b></p>`}
      ${!done.ok && t.visual ? barsHtml(t.visual) : ''}
      <details ${done.ok ? '' : 'open'}><summary>Lösungsweg Schritt für Schritt</summary><ol class="mexplain">${t.explain.map(l => `<li>${l}</li>`).join('')}</ol></details>
      ${done.ok && sess.streak >= 3 ? `<p class="streak">${sess.streak} richtig hintereinander!</p>` : ''}
      <button class="btn primary" data-m="next">${sess.pendingNext ? 'Weiter zu Schritt 2' : sess.i + 1 >= sess.plan.length ? 'Fertig, zur Auswertung' : 'Nächste Aufgabe'}</button>
    </section>`;
  }
  const retry = sess.retryNote && !done
    ? `<div class="mretry" aria-live="polite"><b>Noch nicht ganz, versuch es nochmal!</b><p>Tipp: ${hintText(t)}</p>${t.visual ? barsHtml(t.visual) : ''}</div>`
    : '';
  const hintBox = !probe && !done && sess.hinted && !sess.retryNote ? `<div class="mhint"><p>Tipp: ${hintText(t)}</p>${t.visual ? barsHtml(t.visual) : ''}</div>` : '';
  return `<div class="ms" id="mathe-session">
    <div class="ptop"><button class="x" data-m="quit" aria-label="Pause, zurück zur Übersicht"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="pinfo">Aufgabe ${Math.min(sess.i + 1, sess.plan.length)} von ${sess.plan.length} <small>${MODE_NAME[sess.mode]}</small></div></div>
    <div class="mdots" aria-hidden="true">${dots}</div>
    <section class="card mtask">
      <span class="label">${ctx.esc(topic.title)}</span>
      <p class="mprompt">${t.prompt}</p>
      ${t.line ? '<div class="mline"></div>' : ''}
      <div class="mwidget"></div>
      <p class="mmsg" id="mmsg" aria-live="polite"></p>
      ${retry}${hintBox}
      ${done ? '' : `<div class="mactions">
        <button class="btn primary" data-m="check">${sess.attempt ? 'Nochmal prüfen' : 'Prüfen'}</button>
        ${probe || sess.hinted ? '' : '<button class="btn" data-m="hint">Tipp</button>'}
      </div>`}
      ${probe ? '' : `<details class="mhow"><summary>Wie ging das nochmal?</summary>${lessonHtml(t.topic)}</details>`}
    </section>
    ${feedback}
  </div>`;
}

export function vMatheResult() {
  const r = sess.results, ok = r.filter(x => x.ok).length;
  const byTopic = {};
  for (const x of r) { const b = byTopic[x.task.topic] || (byTopic[x.task.topic] = { ok: 0, n: 0 }); b.n++; if (x.ok) b.ok++; }
  const topicRows = Object.entries(byTopic).map(([id, b]) => `<li><span>${dot(status(M, id))}${ctx.esc(topicOf(id).title)}</span><span class="meta">${b.ok} von ${b.n}</span></li>`).join('');
  const review = sess.mode === 'probe' ? `<section class="stack"><span class="label">Alle Aufgaben mit Lösung</span>
    ${r.map((x, i) => `<details class="card mreview ${x.ok ? 'ok' : 'bad'}"><summary><span class="mark">${x.ok ? '✓' : '✗'}</span> ${i + 1}. ${x.task.prompt}</summary>
      <p>Deine Antwort: <b>${x.given}</b></p>${x.ok ? '' : `<p>Richtig: <b>${x.task.solution}</b></p>`}
      ${!x.ok && x.task.visual ? barsHtml(x.task.visual) : ''}
      <ol class="mexplain">${x.task.explain.map(l => `<li>${l}</li>`).join('')}</ol></details>`).join('')}</section>` : '';
  const helped = r.filter(x => x.helped).length;
  const head = ok === r.length ? 'Alles geschafft!' : ok >= r.length / 2 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!';
  const sub = sess.mode === 'probe'
    ? `${ok} von ${r.length} richtig. Unten kannst du jede Aufgabe mit Lösungsweg ansehen.`
    : `${ok} von ${r.length} geschafft${helped ? `, davon ${helped} mit Tipp oder zweitem Versuch` : ''}.`;
  return `<div class="hero"><span class="label">${MODE_NAME[sess.mode]}</span><h1>${head}</h1><p>${sub}</p></div>
  <section class="card"><div class="card-head"><h3>So steht die Ampel</h3></div><ul class="list">${topicRows}</ul></section>
  ${review}
  <div class="btns"><button class="btn" data-tab="mathe">Pause</button><button class="btn primary" data-m="again">Noch eine Runde</button></div>`;
}

/* ---------- Eingabe-Elemente ---------- */
const DIGITS_ONLY = 'inputmode="numeric" pattern="[0-9]*" autocomplete="off"';

function mountWidget(root, t, given, locked) {
  const box = root.querySelector('.mwidget');
  const lineBox = root.querySelector('.mline');
  let api;
  if (t.kind === 'cmp') {
    box.innerHTML = `<div class="mcmp" role="group" aria-label="Zeichen wählen">${['<', '=', '>'].map(s => `<button class="cmpb" data-v="${s}" aria-label="${{ '<': 'kleiner als', '=': 'gleich', '>': 'größer als' }[s]}">${s === '<' ? '&lt;' : s === '>' ? '&gt;' : '='}</button>`).join('')}</div>
      <p class="small">&lt; heißt „kleiner als“, &gt; heißt „größer als“. Die Spitze zeigt auf die kleinere Zahl.</p>`;
    let v = null;
    const sync = () => box.querySelectorAll('.cmpb').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    box.querySelectorAll('.cmpb').forEach(b => b.addEventListener('click', () => { if (!locked) { v = b.dataset.v; sync(); } }));
    api = { get: () => v, set: x => { v = x; sync(); } };
  } else if (t.kind === 'mc') {
    box.innerHTML = `<div class="mmc">${t.options.map((o, i) => `<button class="mopt" data-i="${i}">${o}</button>`).join('')}</div>`;
    let v = null;
    const sync = () => box.querySelectorAll('.mopt').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.i) === v)));
    box.querySelectorAll('.mopt').forEach(b => b.addEventListener('click', () => { if (!locked) { v = Number(b.dataset.i); sync(); } }));
    api = { get: () => v, set: x => { v = x; sync(); } };
  } else if (t.kind === 'order') {
    let seq = [];
    const render = () => {
      box.innerHTML = `<div class="mord-seq" aria-label="Deine Reihenfolge">${seq.length ? seq.map((ix, k) => `${k ? '<span class="lt">&lt;</span>' : ''}<button class="ochip on" data-pos="${k}">${t.items[ix]}</button>`).join('') : '<span class="small">Tippe die Zahlen unten nacheinander an, die kleinste zuerst.</span>'}</div>
        <div class="mord-pool">${t.items.map((it, ix) => `<button class="ochip" data-ix="${ix}" ${seq.includes(ix) ? 'disabled' : ''}>${it}</button>`).join('')}</div>
        ${seq.length && !locked ? '<p class="small">Vertippt? Tippe oben auf eine Zahl, dann kommt sie zurück.</p>' : ''}`;
      if (locked) return;
      box.querySelectorAll('[data-ix]').forEach(b => b.addEventListener('click', () => { seq.push(Number(b.dataset.ix)); render(); }));
      box.querySelectorAll('[data-pos]').forEach(b => b.addEventListener('click', () => { seq.splice(Number(b.dataset.pos), 1); render(); }));
    };
    render();
    api = { get: () => (seq.length === t.items.length ? seq.slice() : null), set: x => { seq = x.slice(); render(); } };
  } else if (t.kind === 'int') {
    box.innerHTML = `<label class="mint"><input id="m-int" ${DIGITS_ONLY} aria-label="Ergebnis"><span>${t.unit}</span></label>`;
    const inp = box.querySelector('#m-int');
    api = { get: () => (inp.value.trim() ? { text: inp.value } : null), set: x => { inp.value = x.text; } };
  } else if (t.kind === 'frac') {
    const whole = t.allowWhole;
    box.innerHTML = `<div class="mfrac">${whole ? `<input id="m-w" ${DIGITS_ONLY} aria-label="Ganze" placeholder="Ganze">` : ''}
      <span class="mfr"><input id="m-n" ${DIGITS_ONLY} aria-label="Zähler" placeholder="oben"><i></i><input id="m-d" ${DIGITS_ONLY} aria-label="Nenner" placeholder="unten"></span></div>
      ${whole ? '<p class="small">Gemischte Zahl? Die Ganzen kommen ins linke Feld. Sonst bleibt es leer.</p>' : ''}`;
    const w = box.querySelector('#m-w'), n = box.querySelector('#m-n'), d = box.querySelector('#m-d');
    api = {
      get: () => ((w && w.value.trim()) || n.value.trim() || d.value.trim() ? { w: w ? w.value : '', n: n.value, d: d.value } : null),
      set: x => { if (w) w.value = x.w || ''; n.value = x.n || ''; d.value = x.d || ''; },
    };
  } else if (t.kind === 'dec') {
    box.innerHTML = `<div class="mdec"><input id="m-dec" inputmode="decimal" autocomplete="off" aria-label="Dezimalzahl" placeholder="z. B. 0,75">
      ${t.periodic ? '<label class="mper"><span>Periode</span><input id="m-per" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Periode"></label>' : ''}</div>
      ${t.periodic ? '<p class="small">Wiederholt sich etwas? 0,8333… schreibst du als <b>0,8</b> und Periode <b>3</b>. Ohne Periode bleibt das Feld leer. So sieht deine Zahl aus: <span class="mprev"></span></p>' : ''}`;
    const inp = box.querySelector('#m-dec'), per = box.querySelector('#m-per'), prev = box.querySelector('.mprev');
    const preview = () => {
      if (!prev) return;
      const t2 = inp.value.trim().replace('.', ','), p = per.value.trim();
      prev.innerHTML = t2 || p ? `<span class="dz">${ctx.esc(t2 || '0')}${p ? `${t2.includes(',') ? '' : ','}<span class="per">${ctx.esc(p)}</span>` : ''}</span>` : '…';
    };
    inp.addEventListener('input', preview);
    if (per) per.addEventListener('input', preview);
    preview();
    api = {
      get: () => (inp.value.trim() || (per && per.value.trim()) ? { text: inp.value, period: per ? per.value : '' } : null),
      set: x => { inp.value = x.text || ''; if (per) per.value = x.period || ''; preview(); },
    };
  } else if (t.kind === 'place') {
    let v = null;
    const draw = () => {
      lineBox.innerHTML = lineSvg(t.line, { chosen: v, correct: locked && sess.answered && !sess.answered.ok ? t.sample.value : null, interactive: !locked });
      if (!locked) lineBox.querySelectorAll('[data-tick]').forEach(r => r.addEventListener('click', () => { v = tickValue(t.line, Number(r.dataset.tick)); draw(); }));
    };
    draw();
    box.innerHTML = '<p class="small">Tippe auf den Strich, an den die Zahl gehört.</p>';
    api = { get: () => (v ? { value: v } : null), set: x => { v = x.value; draw(); } };
  }
  if (t.line && t.kind !== 'place') lineBox.innerHTML = lineSvg(t.line, { marker: t.line.marker });
  if (given !== null && given !== undefined) api.set(given);
  if (locked) box.querySelectorAll('input,button').forEach(el => { el.disabled = true; });
  box.querySelectorAll('input').forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }));
  return api;
}

/* ---------- Zahlenstrahl (SVG) ---------- */
const tickCount = line => {
  const span = frac(line.to.n * line.from.d - line.from.n * line.to.d, line.to.d * line.from.d);
  return Math.round((span.n * line.step.d) / (span.d * line.step.n));
};
const tickValue = (line, i) => frac(line.from.n * line.step.d + i * line.step.n * line.from.d, line.from.d * line.step.d);

function lineSvg(line, { marker = null, chosen = null, correct = null, interactive = false } = {}) {
  const N = tickCount(line), x0 = 18, x1 = 322, y = 40;
  const X = i => x0 + (i * (x1 - x0)) / N;
  const idxOf = v => { for (let i = 0; i <= N; i++) if (eq(tickValue(line, i), v)) return i; return -1; };
  let s = '<svg class="numline" viewBox="0 0 340 80" role="img" aria-label="Zahlenstrahl">';
  s += `<line x1="${x0 - 8}" y1="${y}" x2="${x1 + 10}" y2="${y}" class="axis"/><path d="M${x1 + 10} ${y - 4} L${x1 + 16} ${y} L${x1 + 10} ${y + 4}" class="axis"/>`;
  const labelIdx = new Map(line.labels.map(l => [idxOf(l.at), l.html]));
  for (let i = 0; i <= N; i++) {
    const major = labelIdx.has(i);
    s += `<line x1="${X(i)}" y1="${y - (major ? 11 : 7)}" x2="${X(i)}" y2="${y + (major ? 11 : 7)}" class="${major ? 'tick major' : 'tick'}"/>`;
  }
  for (const [i, html] of labelIdx) s += `<foreignObject x="${X(i) - 30}" y="${y + 13}" width="60" height="26"><div xmlns="http://www.w3.org/1999/xhtml" class="nl-label">${html}</div></foreignObject>`;
  const tri = (i, cls) => `<path d="M${X(i)} ${y - 10} L${X(i) - 8} ${y - 25} L${X(i) + 8} ${y - 25} Z" class="${cls}"/>`;
  if (marker) s += tri(idxOf(marker), 'mk');
  if (correct) s += tri(idxOf(correct), 'mk good');
  if (chosen) s += tri(idxOf(chosen), correct ? 'mk bad' : 'mk sel');
  if (interactive) {
    const w = (x1 - x0) / N;
    for (let i = 1; i < N; i++) s += `<rect data-tick="${i}" x="${X(i) - w / 2}" y="0" width="${w}" height="80" class="hit"><title>Strich ${i}</title></rect>`;
  }
  return s + '</svg>';
}

/* ---------- Einbinden ---------- */
export function mountMathe(view) {
  widget = null;
  if (view === 'mathe-play' && sess) {
    const root = document.querySelector('#mathe-session');
    widget = mountWidget(root, sess.task, sess.given, !!sess.answered);
    root.mathe = { task: sess.task, setAnswer: a => widget.set(a) };   // für Tests
    const first = root.querySelector('.mwidget input:not([disabled])');
    if (first && window.matchMedia && !window.matchMedia('(pointer: coarse)').matches) first.focus();
  }
}

/** Klicks mit data-m; liefert true, wenn behandelt */
export function handleMatheClick(el) {
  const a = el.dataset.m;
  if (!a) return false;
  if (a === 'topic') { lessonTopic = el.dataset.id; ctx.show('mathe-lesson'); }
  else if (a === 'go') start('thema', lessonTopic);
  else if (a === 'start') start(el.dataset.mode);
  else if (a === 'check') submit();
  else if (a === 'hint') { sess.hinted = true; ctx.show('mathe-play'); }
  else if (a === 'next') advance();
  else if (a === 'quit') { sess = null; ctx.show('mathe'); }
  else if (a === 'again') start(sess.mode, sess.topicId);
  return true;
}

export const MATHE_VIEWS = { mathe: vMathe, 'mathe-lesson': vMatheLesson, 'mathe-play': vMathePlay, 'mathe-result': vMatheResult };
export const isMatheSession = v => v === 'mathe-play';
