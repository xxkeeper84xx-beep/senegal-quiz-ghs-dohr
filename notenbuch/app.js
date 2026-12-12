/* Notenbuch – Lehrer-Notenverwaltung mit Spracheingabe.
 * Aufbau: Klasse (mit Schülerliste) → Fächer/Kurse (eigenes Bewertungsschema, ggf. nur ein Teil der Klasse) → Noten.
 * Noten zählen je Halbjahr; Endnote = Mittel der Halbjahre. Unentschuldigtes Fehlen = 6, entschuldigt = „/“ (zählt nicht).
 * Alle Daten bleiben lokal auf dem Gerät (localStorage). Kein Server, kein Konto.
 */
'use strict';
const P = window.NotenParser;
const KEY = 'notenbuch.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function todayISO() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
const fmtDate = iso => { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y.slice(2)}`; };
const fmtNum = v => v == null || isNaN(v) ? '–' : v.toFixed(2).replace('.', ',');
function shift(iso, d) { const x = new Date(iso + 'T12:00:00'); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); }

// ---------- Bewertungsschemata ----------
// parent = Gruppe (z. B. „Sonstige Mitarbeit“ fasst Lernverhalten und Unterrichtsbeteiligung zusammen)
const K = (name, weight, keywords, extra) => Object.assign({ id: P.fold(name), name, weight, keywords: keywords || [] }, extra || {});
const KW = {
  ub: ['ub', 'beteiligung', 'mitarbeit', 'muendlich', 'unterricht'], lv: ['lv', 'verhalten'], test: ['test', 'lzk', 'lernzielkontrolle'],
};
const SCHEMES = {
  standard: { name: 'Schriftlich/Mündlich 1:1', absent: 'muendlich', cats: () => [K('Schriftlich', 1, ['klassenarbeit', 'ka', 'arbeit', 'test', 'lzk']), K('Mündlich', 1, ['mitarbeit', 'referat', 'vortrag', 'mdl'])] },
  mathe: { name: 'Mathe: KA 50 % · Sonst. Mitarbeit 50 % (UB 75 % · LV 25 %)', absent: 'lernverhalten', cats: () => [
    K('Klassenarbeiten', 1, ['ka', 'klassenarbeit', 'arbeit']), K('Sonstige Mitarbeit', 1, ['somi']),
    K('Lernverhalten', 1, KW.lv, { parent: 'sonstigemitarbeit' }), K('Unterrichtsbeteiligung', 3, KW.ub, { parent: 'sonstigemitarbeit' })] },
  wirtschaft: { name: 'Wirtschaft: UB 3 : LV 1 : Praktikumsmappe 4', absent: 'unterrichtsbeteiligung', cats: () => [
    K('Unterrichtsbeteiligung', 3, KW.ub), K('Lernverhalten', 1, KW.lv), K('Praktikumsmappe', 4, ['mappe', 'praktikum'])] },
  wp: { name: 'WP Wirtschaft: UB 3 : LV 1', absent: 'unterrichtsbeteiligung', cats: () => [K('Unterrichtsbeteiligung', 3, KW.ub), K('Lernverhalten', 1, KW.lv)] },
  technik: { name: 'Technik: prakt. Arbeit 40 % · schriftl. 20 % · mdl. 15 % · LV 15 % · päd. Ermessen 10 %', absent: 'lernverhalten', cats: () => [
    K('praktische Arbeit', 40, ['praxis', 'praktisch', 'werkstueck', 'schaltung']), K('schriftlich', 20, ['schriftlich', 'test', 'arbeit']),
    K('mündliche Mitarbeit', 15, ['mitarbeit', 'muendlich', 'mdl', 'ub', 'beteiligung']), K('Lernverhalten', 15, KW.lv), K('pädagogisches Ermessen', 10, ['ermessen', 'paedagogisch'])] },
  technikzeichnen: { name: 'Technik ohne Praxis (techn. Zeichnen): schriftl. 20 · mdl. 15 · LV 15 · päd. Ermessen 10', absent: 'lernverhalten', cats: () => [
    K('schriftlich', 20, ['schriftlich', 'test', 'arbeit', 'zeichnung', 'zeichnen']),
    K('mündliche Mitarbeit', 15, ['mitarbeit', 'muendlich', 'mdl', 'ub', 'beteiligung']), K('Lernverhalten', 15, KW.lv), K('pädagogisches Ermessen', 10, ['ermessen', 'paedagogisch'])] },
  kunst: { name: 'Kunst: LV 2 : praktische Note 3', absent: 'lernverhalten', cats: () => [K('Lernverhalten', 2, KW.lv), K('praktische Note', 3, ['praxis', 'praktisch', 'bild', 'werk'])] },
  erdkunde: { name: 'Erdkunde: Test 1 : UB 1 : LV 1 : Präsentation 3', absent: 'lernverhalten', cats: () => [
    K('Test', 1, KW.test), K('Unterrichtsbeteiligung', 1, KW.ub), K('Lernverhalten', 1, KW.lv), K('Präsentation', 3, ['praesentation', 'vortrag', 'referat'])] },
  physik: { name: 'Physik: Test 1 : UB 1 : LV 1', absent: 'lernverhalten', cats: () => [K('Test', 1, KW.test), K('Unterrichtsbeteiligung', 1, KW.ub), K('Lernverhalten', 1, KW.lv)] },
};
const SCHEME_BY_SUBJECT = { mathe: 'mathe', mathematik: 'mathe', wirtschaft: 'wirtschaft', technik: 'technik', kunst: 'kunst', erdkunde: 'erdkunde', physik: 'physik' };
function applyScheme(s, key) { const sc = SCHEMES[key] || SCHEMES.standard; s.cats = sc.cats(); s.absentCat = sc.absent; s.scheme = key; }
// Übliche Kürzel/Synonyme, damit das Diktat Fächer auch so erkennt (pro Fach änderbar)
const SUBJECT_ALIASES = {
  mathe: ['mathematik'], erdkunde: ['ek', 'geographie', 'geografie'], wirtschaft: ['wahlpflicht', 'wp'], technik: ['tc'],
  physik: ['ph'], chemie: ['ch'], biologie: ['bio'], bio: ['biologie'], geschichte: ['ge'], politik: ['pk', 'sowi'],
  informatik: ['if', 'info'], religion: ['reli'], sport: ['sp'], kunst: ['ku'], musik: ['mu'], gesellschaftslehre: ['gl'],
};
function newSubject(name, aliases, scheme) {
  const s = { id: uid(), name: name.trim(), aliases: aliases || (SUBJECT_ALIASES[P.fold(name)] || []).slice(), members: null };
  applyScheme(s, scheme || SCHEME_BY_SUBJECT[P.fold(name)] || 'standard'); return s;
}
// Klingelzeiten (in „Plan“ änderbar)
const DEFAULT_PERIODS = () => [['08:10', '08:55'], ['09:00', '09:45'], ['10:05', '10:50'], ['10:55', '11:40'], ['12:00', '12:45'], ['12:45', '13:30'],
  ['13:30', '14:15', 'Mittag'], ['14:15', '15:00']].map(([start, end, label], i) => ({ n: i + 1, start, end, label: label || '' }));

// ---------- Datenhaltung ----------
function blank() {
  return { version: 3, classes: [], students: [], grades: [], notes: [], timetable: [],
    settings: { currentClass: null, currentSubject: null, tendency: 0.33, speak: true, handsfree: true, periods: DEFAULT_PERIODS(), lastCat: {}, gradeMode: 'table' } };
}
function migrate(d) {
  d = Object.assign(blank(), d); d.settings = Object.assign(blank().settings, d.settings);
  if ((d.version || 1) < 2) {
    for (const c of d.classes) {
      if (!c.subjects) {
        const s = { id: uid(), name: c.subject || 'Fach', aliases: [], cats: c.cats || SCHEMES.standard.cats() };
        c.subjects = [s];
        d.grades.forEach(g => { if (g.classId === c.id && !g.subjectId) g.subjectId = s.id; });
        if (d.settings.currentClass === c.id) d.settings.currentSubject = s.id;
      }
      delete c.cats; delete c.subject;
    }
    delete d.attendance; delete d.settings.edupage;
    if (typeof d.settings.lastCat !== 'object') d.settings.lastCat = {};
    d.version = 2;
  }
  if (d.version < 3) {
    // v3: Gewichte als Verhältniszahlen, Fehlen-Kategorie, Teilnehmer, Tendenz ±0,33 (wie TeacherTool)
    d.classes.forEach(c => c.subjects.forEach(s => {
      if (!s.absentCat) s.absentCat = (s.cats.find(k => /muendlich|beteiligung|verhalten/.test(k.id)) || s.cats[s.cats.length - 1] || {}).id;
      if (s.members === undefined) s.members = null;
    }));
    if (!d.grades.length) d.settings.tendency = 0.33;
    d.version = 3;
  }
  if (!Array.isArray(d.timetable)) d.timetable = [];
  // Technik: alte Vorlage (5:3:1:1:1) → 40 % / 20 % / 15 % / 15 % / 10 %; Noten bleiben, Kategorien behalten ihre IDs
  d.classes.forEach(c => c.subjects.forEach(s => {
    if (s.scheme === 'technik' && (s.cats.find(k => k.id === 'praktischearbeit') || {}).weight === 5) {
      const w = { praktischearbeit: 40, schriftlich: 20, muendlichemitarbeit: 15, lernverhalten: 15, paedagogischesermessen: 10 };
      s.cats.forEach(k => { if (w[k.id] != null) k.weight = w[k.id]; }); s.cats.sort((a, b) => (w[b.id] || 0) - (w[a.id] || 0));
    }
  }));
  return d;
}
let db;
try { db = migrate(JSON.parse(localStorage.getItem(KEY)) || blank()); } catch (e) { db = blank(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Speichern fehlgeschlagen: ' + e.message); } }

const clsById = id => db.classes.find(c => c.id === id) || null;
const cls = () => clsById(db.settings.currentClass);
// Fächer mit Noten (Fächer mit „nur Stundenplan“, z. B. Klassenlehrerstunde, tauchen nur im Plan auf)
const graded = c => c ? c.subjects.filter(s => !s.plain) : [];
const subj = () => { const c = cls(); const g = graded(c); return g.find(s => s.id === db.settings.currentSubject) || g[0] || null; };
const subjById = (c, id) => c && c.subjects.find(s => s.id === id);
const studentsOf = cid => db.students.filter(s => s.classId === cid).sort((a, b) => (a.last + a.first).localeCompare(b.last + b.first, 'de'));
// Teilnehmer eines Kurses (z. B. Technik 9c: nur 12 der 25)
const courseStudents = (c, s) => studentsOf(c.id).filter(st => !s || !s.members || s.members.includes(st.id));
const stuById = id => db.students.find(s => s.id === id);
const fullName = s => s ? `${s.first} ${s.last}`.trim() : '?';
const gradeClass = g => g.excused || g.value == null ? 'cx' : 'c' + Math.min(6, Math.max(1, Math.round(g.value)));
const catName = (s, id) => ((s && s.cats.find(k => k.id === id)) || { name: id }).name;
const leafCats = s => s.cats.filter(k => !s.cats.some(x => x.parent === k.id));
const topCats = s => s.cats.filter(k => !k.parent || !s.cats.some(x => x.id === k.parent));
const kidsOf = (s, id) => s.cats.filter(k => k.parent === id);
const label = (c, s) => `${c.name}${c.own ? ' ★' : ''}${s ? ' · ' + s.name : ''}`;
function select(cid, sid) { db.settings.currentClass = cid; db.settings.currentSubject = sid; save(); }

// Notenzeichen zu einem Schnitt (3,80 → 4+, 1,40 → 1-, 2,17 → 2), wie in TeacherTool
function gradeSym(v) {
  if (v == null || isNaN(v)) return '–';
  const n = Math.min(6, Math.max(1, Math.round(v))), d = v - n;
  if (n === 6) return '6';
  return n + (d < -0.17 ? '+' : d > 0.17 ? '-' : '');
}
const avgHTML = v => v == null ? '<span class="muted">–</span>' : `<b>${gradeSym(v)}</b><small>${fmtNum(v)}</small>`;
// Halbjahr: Feb–Jul = 2., sonst 1.
const halfOf = iso => { const m = +iso.slice(5, 7); return m >= 2 && m <= 7 ? 2 : 1; };
let viewHalf = halfOf(todayISO());
function wmean(pairs) { let sw = 0, sum = 0; for (const [v, w] of pairs) if (v != null && w > 0) { sw += w; sum += v * w; } return sw ? sum / sw : null; }
function catValue(s, catId, gs) {
  const kids = kidsOf(s, catId);
  if (kids.length) return wmean(kids.map(k => [catValue(s, k.id, gs), k.weight]));
  const v = gs.filter(g => g.cat === catId && g.value != null && !g.excused).map(g => g.value);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
const halfValue = (s, gs) => wmean(topCats(s).map(k => [catValue(s, k.id, gs), k.weight]));
function averages(sid, s, half = viewHalf) {
  const gs = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id);
  const g1 = gs.filter(g => halfOf(g.date) === 1), g2 = gs.filter(g => halfOf(g.date) === 2);
  const h1 = halfValue(s, g1), h2 = halfValue(s, g2), cur = half === 2 ? g2 : g1;
  const per = {}; s.cats.forEach(k => { per[k.id] = catValue(s, k.id, cur); });
  return { per, h1, h2, half: half === 2 ? h2 : h1, total: wmean([[h1, 1], [h2, 1]]), count: gs.length };
}
const openAbsences = (s, sid) => db.grades.filter(g => g.subjectId === s.id && g.absent && !g.excused && (!sid || g.studentId === sid));
function excuseGrade(g) { g.excused = true; g.value = null; g.label = '/'; }
function unexcuseGrade(g) { g.excused = false; g.value = 6; g.label = '6'; }

// ---------- Bemerkungen: Leistung / Arbeitsverhalten / Sozialverhalten ----------
const NOTE_KINDS = [{ id: 'leistung', name: 'Leistung / Noten', icon: '📝' }, { id: 'arbeit', name: 'Arbeitsverhalten', icon: '🎒' }, { id: 'sozial', name: 'Sozialverhalten', icon: '🤝' }];
const SOZ_RX = /stör|streit|respekt|beleidig|hilfsbereit|freundlich|höflich|prügel|schläg|schlägt|mobb|frech|provoz|aggress|rücksicht|teamfähig|sozial|mitschüler|klassenkamerad|unterbrich|reinruf|ruft rein/i;
const ARB_RX = /hausaufgabe|vergessen|zu spät|verspät|pünktlich|material|heft|mappe|konzentr|arbeitet|abgelenkt|handy|ordentlich|sorgfält|ausdauer|selbstständig|motiviert|mitarbeit/i;
const guessNoteKind = t => SOZ_RX.test(t) ? 'sozial' : ARB_RX.test(t) ? 'arbeit' : 'leistung';
const noteKind = n => n.kind || guessNoteKind(n.text || '');
const kindOf = k => NOTE_KINDS.find(x => x.id === k) || NOTE_KINDS[0];

// ---------- UI-Grundgerüst ----------
let view = 'grades';
function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
function renderClassSel() {
  const sel = $('#classSel'); const cur = cls(), cs = subj();
  sel.innerHTML = db.classes.slice().sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })).map(c =>
    `<optgroup label="${esc(c.name)}${c.own ? ' – meine Klasse' : ''}">${graded(c).map(s => `<option value="${c.id}|${s.id}" ${cur && cs && c.id === cur.id && s.id === cs.id ? 'selected' : ''}>${esc(label(c, s))}</option>`).join('') ||
      `<option value="${c.id}|" ${cur && c.id === cur.id ? 'selected' : ''}>${esc(c.name)} (kein Fach)</option>`}</optgroup>`).join('') +
    `<optgroup label="Neu">${cur ? `<option value="__subj">＋ Fach zur ${esc(cur.name)} …</option>` : ''}<option value="__new">＋ Neue Klasse …</option></optgroup>`;
  if (!db.classes.length) sel.value = '__new';
}
$('#classSel').addEventListener('change', e => {
  const v = e.target.value;
  if (v === '__new') { newClass(); return; }
  if (v === '__subj') { addSubject(cls()); return; }
  const [cid, sid] = v.split('|'); select(cid, sid || null); manualPick = Date.now(); render();
});
$$('#nav button').forEach(b => b.addEventListener('click', () => { view = b.dataset.v; if (view === 'voice') autoPick(); render(); }));

function newClass() {
  const name = prompt('Name der Klasse (z. B. 7b):');
  if (!name || !name.trim()) { renderClassSel(); return; }
  const subs = prompt('Welche Fächer unterrichtest du in der ' + name.trim() + '?\n(mehrere mit Komma trennen, z. B. Mathe, Physik)') || '';
  const c = { id: uid(), name: name.trim(), subjects: subs.split(',').map(x => x.trim()).filter(Boolean).map(n => newSubject(n)) };
  if (!c.subjects.length) c.subjects.push(newSubject('Fach'));
  db.classes.push(c); select(c.id, c.subjects[0].id); view = 'students'; render();
}
function addSubject(c) {
  if (!c) return;
  const name = prompt(`Neues Fach für ${c.name}:`);
  if (!name || !name.trim()) { renderClassSel(); return; }
  if (c.subjects.some(s => P.fold(s.name) === P.fold(name))) { toast('Das Fach gibt es in der ' + c.name + ' schon.'); renderClassSel(); return; }
  // Bewertungsschema vom gleichnamigen Fach einer anderen Klasse übernehmen, falls vorhanden
  const twin = db.classes.flatMap(x => x.subjects).find(s => P.fold(s.name) === P.fold(name));
  const s = newSubject(name); if (twin) { s.cats = JSON.parse(JSON.stringify(twin.cats)); s.absentCat = twin.absentCat; s.aliases = (twin.aliases || []).slice(); }
  c.subjects.push(s); select(c.id, s.id); save(); render(); toast(`${s.name} zur ${c.name} hinzugefügt`);
}

function render() {
  renderClassSel();
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.v === view));
  const v = $('#view');
  if (!cls() && view !== 'more' && view !== 'plan') {
    v.innerHTML = `<div class="card empty"><p style="font-size:40px;margin:0">📒</p><h2>Willkommen im Notenbuch</h2>
      <p><b>Einrichtungslink bekommen?</b> Link kopieren und hier einfügen – Klassen, Kurse und Stundenplan werden angelegt.</p>
      ${setupPasteHTML()}
      <p class="muted" style="margin-top:18px">Oder selbst anlegen:</p>
      <div class="row" style="justify-content:center"><button class="btn" id="nc">＋ Klasse anlegen</button><button class="btn" id="gplan">📅 Mit Stundenplan starten</button><button class="btn" id="demo">Beispieldaten laden</button></div>
      <p class="muted" style="margin-top:16px">Alle Daten bleiben ausschließlich auf diesem Gerät.</p></div>`;
    bindSetupPaste(); $('#nc').onclick = newClass; $('#demo').onclick = loadDemo; $('#gplan').onclick = () => { view = 'plan'; render(); }; return;
  }
  if (!subj() && !['more', 'students', 'plan'].includes(view)) view = 'students';
  ({ grades: renderGrades, plan: renderPlan, voice: renderVoice, students: renderStudents, more: renderMore })[view]();
}

// ---------- Noten ----------
let gradeSort = 'name';
// Spalten einer Kategorie: eine Spalte je Datum + Bezeichnung (wie die Spalten in TeacherTool), neueste zuerst
function columnsOf(s, catId, half) {
  const seen = new Map();
  db.grades.filter(g => g.subjectId === s.id && g.cat === catId && halfOf(g.date) === half).forEach(g => {
    const key = g.date + '|' + (g.kind || ''); if (!seen.has(key)) seen.set(key, { key, date: g.date, kind: g.kind || '', cat: catId });
  });
  return [...seen.values()].sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
}
const inCol = (g, col) => g.cat === col.cat && g.date === col.date && (g.kind || '') === col.kind;

function renderGrades() {
  const c = cls(), s = subj(); const list = courseStudents(c, s);
  const mode = db.settings.gradeMode || 'table';
  if (!list.length) { $('#view').innerHTML = `<div class="card empty">Noch keine Schüler in ${esc(label(c, s))}.<br><br><button class="btn primary" id="gostu">Schüler hinzufügen</button></div>`; $('#gostu').onclick = () => { view = 'students'; render(); }; return; }
  const rows = list.map(st => ({ st, a: averages(st.id, s) }));
  if (gradeSort === 'avg') rows.sort((x, y) => (x.a.total ?? 9) - (y.a.total ?? 9));
  const withAvg = rows.filter(r => r.a.total != null);
  const cavg = withAvg.length ? withAvg.reduce((a, r) => a + r.a.total, 0) / withAvg.length : null;
  const open = openAbsences(s).filter(g => list.some(st => st.id === g.studentId)).sort((a, b) => b.date.localeCompare(a.date));
  const hasH2 = db.grades.some(g => g.subjectId === s.id && halfOf(g.date) === 2);
  $('#view').innerHTML = `
    ${graded(c).length > 1 ? `<div class="tabs">${graded(c).map(x => `<button data-sub="${x.id}" class="${x.id === s.id ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
    <div class="card"><div class="row"><div class="grow"><h2 style="margin:0">${esc(label(c, s))}</h2>
      <span class="muted">${list.length} Schüler · Ø ${fmtNum(cavg)} · ${topCats(s).map(k => esc(k.name) + ' ' + k.weight).join(' : ')}</span></div>
      <div class="tabs" style="margin:0"><button data-mode="table" class="${mode === 'table' ? 'on' : ''}">Tabelle</button><button data-mode="list" class="${mode === 'list' ? 'on' : ''}">Liste</button></div></div>
      <div class="row" style="margin-top:8px"><div class="tabs" style="margin:0"><button data-half="1" class="${viewHalf === 1 ? 'on' : ''}">1. Hj</button><button data-half="2" class="${viewHalf === 2 ? 'on' : ''}">2. Hj${hasH2 ? '' : ' (leer)'}</button></div>
        <span class="grow"></span><button class="btn small" id="sortb">${gradeSort === 'avg' ? 'nach Ø' : 'A–Z'}</button><button class="btn small primary" id="newcol">＋ Spalte</button></div></div>
    ${open.length ? `<div class="card" style="border-color:var(--bad)"><h2>Unentschuldigt gefehlt (= 6) · ${open.length}</h2>
      <p class="muted" style="margin-top:-6px">Wenn die Entschuldigung in EduPage da ist: antippen → zählt nicht mehr.</p>
      <ul class="list">${open.slice(0, 8).map(g => `<li><span class="grow">${fmtDate(g.date)} · ${esc(fullName(stuById(g.studentId)))} <span class="muted">${esc(catName(s, g.cat))}</span></span><button class="btn small" data-exc="${g.id}">entschuldigt</button></li>`).join('')}</ul>
      ${open.length > 8 ? `<p class="muted">… und ${open.length - 8} weitere</p>` : ''}</div>` : ''}
    <div id="gbody"></div>`;
  $$('[data-sub]').forEach(b => b.onclick = () => { select(c.id, b.dataset.sub); render(); });
  $$('[data-mode]').forEach(b => b.onclick = () => { db.settings.gradeMode = b.dataset.mode; save(); render(); });
  $$('[data-half]').forEach(b => b.onclick = () => { viewHalf = +b.dataset.half; render(); });
  $('#sortb').onclick = () => { gradeSort = gradeSort === 'avg' ? 'name' : 'avg'; render(); };
  $('#newcol').onclick = () => newColumn(c, s);
  $$('[data-exc]').forEach(b => b.onclick = () => { const g = db.grades.find(x => x.id === b.dataset.exc); excuseGrade(g); save(); toast('Entschuldigt – zählt nicht mehr'); render(); });
  if (mode === 'list') renderGradeList(c, s, rows); else renderGradeTable(c, s, rows);
}

function cellHTML(gs) {
  if (!gs.length) return '';
  return gs.map(g => `<span class="${g.absent ? (g.excused ? 'exc' : 'abs') : ''} gv ${gradeClass(g)}${g.comment ? ' cm' : ''}"${g.comment ? ` title="${esc(g.comment)}"` : ''}>${esc(g.label)}</span>`).join(' ');
}
function renderGradeTable(c, s, rows) {
  const half = viewHalf;
  // Spaltenaufbau: Endnote | Halbjahr | je Kategorie: Ø + Einzelspalten (Gruppen enthalten ihre Unterkategorien)
  const cols = [];
  const addCat = (k, depth) => {
    cols.push({ type: 'cat', cat: k, depth });
    const kids = kidsOf(s, k.id);
    if (kids.length) kids.forEach(x => addCat(x, depth + 1));
    else columnsOf(s, k.id, half).forEach(col => cols.push({ type: 'col', col, k }));
  };
  topCats(s).forEach(k => addCat(k, 0));
  const hue = i => [210, 50, 280, 120, 20, 330, 170, 90][i % 8];
  const catHue = {}; s.cats.forEach((k, i) => { catHue[k.id] = hue(i); });
  const head = `<tr><th class="sticky">Name</th><th class="avgc end">Endnote</th><th class="avgc">${half}. Hj</th>${cols.map(x => x.type === 'cat'
    ? `<th class="avgc cath" style="--h:${catHue[x.cat.id]}" data-cath="${x.cat.id}" title="Gewicht ${x.cat.weight}">${'↳'.repeat(x.depth)}${esc(x.cat.name)}<small>⚖ ${x.cat.weight}</small></th>`
    : `<th class="colh" style="--h:${catHue[x.k.id]}" data-col="${x.k.id}|${x.col.date}|${esc(x.col.kind)}">${fmtDate(x.col.date).slice(0, 5)}${x.col.kind ? `<small>${esc(x.col.kind)}</small>` : ''}</th>`).join('')}</tr>`;
  const body = rows.map(({ st, a }) => {
    const gs = db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id && halfOf(g.date) === half);
    return `<tr><th class="sticky stu" data-id="${st.id}">${esc(st.last)}<small>${esc(st.first)}</small></th>
      <td class="avgc end">${avgHTML(a.total)}</td><td class="avgc">${avgHTML(a.half)}</td>
      ${cols.map(x => x.type === 'cat' ? `<td class="avgc cath" style="--h:${catHue[x.cat.id]}">${avgHTML(a.per[x.cat.id])}</td>`
        : `<td class="gc" data-cell="${st.id}|${x.k.id}|${x.col.date}|${esc(x.col.kind)}">${cellHTML(gs.filter(g => inCol(g, x.col)))}</td>`).join('')}</tr>`;
  }).join('');
  $('#gbody').innerHTML = `<div class="card" style="padding:0;overflow:hidden"><div class="tablewrap"><table class="gtab">${head}${body}</table></div></div>
    <p class="muted">Zelle antippen = Note ändern · Spaltenkopf antippen = Notenreihe für alle · Kategorie antippen = neue Spalte. ✗ = unentschuldigt gefehlt (6), / = entschuldigt.</p>`;
  $$('.gtab .stu').forEach(el => el.onclick = () => openStudent(el.dataset.id));
  $$('.gtab [data-cell]').forEach(el => el.onclick = () => { const [sid, cat, date, kind] = el.dataset.cell.split('|'); openCell(c, s, sid, { cat, date, kind }); });
  $$('.gtab [data-col]').forEach(el => el.onclick = () => { const [cat, date, kind] = el.dataset.col.split('|'); gradeRun(c, s, { cat, date, kind }); });
  $$('.gtab [data-cath]').forEach(el => el.onclick = () => { if (kidsOf(s, el.dataset.cath).length) return; newColumn(c, s, el.dataset.cath); });
}
function renderGradeList(c, s, rows) {
  $('#gbody').innerHTML = `<div class="card" style="padding:4px 12px"><ul class="list">${rows.map(({ st, a }) => {
    const gs = db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id && halfOf(g.date) === viewHalf).sort((x, y) => x.date.localeCompare(y.date)).slice(-12);
    return `<li class="stu" data-id="${st.id}"><div class="grow"><div class="name">${esc(st.last)}, ${esc(st.first)}</div>
      <div class="chips">${gs.map(g => `<span class="g ${gradeClass(g)} ${g.absent && !g.excused ? 'abs' : ''}" title="${esc(catName(s, g.cat))} ${fmtDate(g.date)}">${esc(g.label)}</span>`).join('') || '<span class="muted">keine Noten</span>'}</div></div>
      <div class="avg">${avgHTML(a.total)}<div class="muted">${topCats(s).map(k => esc(k.name.slice(0, 3)) + ' ' + gradeSym(a.per[k.id])).join(' · ')}</div></div></li>`;
  }).join('')}</ul></div>
  <p class="muted">Tippe auf einen Namen, um Noten einzutragen.</p>`;
  $$('#gbody .stu').forEach(li => li.onclick = () => openStudent(li.dataset.id));
}

// Notenblock (Ziffern, +/−, gefehlt, entschuldigt) – gemeinsam für Zelle, Notenreihe und Schülerblatt
function padHTML(sel) {
  return `<div class="pad">${[1, 2, 3, 4, 5, 6].map(n => `<button data-n="${n}" class="${sel && sel.num === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mods"><button data-m="+">${'+'}</button><button data-m="">glatt</button><button data-m="-">−</button></div>
    <div class="mods" style="margin-top:6px"><button data-abs="1" class="absbtn">✗ gefehlt (6)</button><button data-exc="1">/ entschuldigt</button><button data-clear="1">leer</button></div>`;
}
// Liest Ziffer + Tendenz: Ziffer antippen speichert sofort „glatt“, +/− ändert die zuletzt getippte Ziffer
function bindPad(root, onGrade) {
  let last = null;
  $$('[data-n]', root).forEach(b => b.onclick = () => { last = +b.dataset.n; onGrade({ num: last, mod: '' }); });
  $$('[data-m]', root).forEach(b => b.onclick = () => { if (last != null) onGrade({ num: last, mod: b.dataset.m, adjust: true }); });
  $('[data-abs]', root).onclick = () => onGrade({ absent: true });
  $('[data-exc]', root).onclick = () => onGrade({ excused: true });
  $('[data-clear]', root).onclick = () => onGrade({ clear: true });
}
function gradeFrom(p) {
  if (p.absent) return { value: 6, label: '6', absent: true, excused: false };
  if (p.excused) return { value: null, label: '/', absent: true, excused: true };
  return { value: P.gradeValue(p.num, p.mod, db.settings.tendency), label: p.num + p.mod, absent: false, excused: false };
}
// Note für Schüler in einer Spalte setzen (ersetzt vorhandene Note dieser Spalte)
function setCell(c, s, sid, col, p) {
  const prev = db.grades.find(g => g.studentId === sid && g.subjectId === s.id && inCol(g, col) && g.comment);
  db.grades = db.grades.filter(g => !(g.studentId === sid && g.subjectId === s.id && inCol(g, col)));
  if (!p.clear) db.grades.push(Object.assign({ id: uid(), studentId: sid, classId: c.id, subjectId: s.id, cat: col.cat, kind: col.kind || '', date: col.date, src: 'manual' }, prev ? { comment: prev.comment } : {}, gradeFrom(p)));
  save();
}
function sheet(html, onClose) {
  const sh = document.createElement('div'); sh.className = 'sheet';
  sh.innerHTML = `<div class="inner">${html}</div>`;
  const close = () => { sh.remove(); onClose ? onClose() : render(); };
  sh.addEventListener('click', e => { if (e.target === sh) close(); });
  document.body.appendChild(sh); return { sh, close };
}
function openCell(c, s, sid, col) {
  const st = stuById(sid);
  const cur = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id && inCol(g, col));
  const { sh, close } = sheet(`<div class="row"><h2 class="grow" style="margin:0">${esc(fullName(st))}</h2><button class="btn small" data-x>Fertig</button></div>
    <p class="muted">${esc(catName(s, col.cat))} · ${fmtDate(col.date)}${col.kind ? ' · ' + esc(col.kind) : ''} · jetzt: <b id="curv">${cur.map(g => esc(g.label)).join(' ') || 'leer'}</b></p>${padHTML()}
    <input type="text" id="gcm" style="width:100%;margin-top:10px" placeholder="📝 Anmerkung zur Note (optional, z. B. „Rechenweg fehlt“)" value="${esc((cur.find(g => g.comment) || {}).comment || '')}">`);
  $('[data-x]', sh).onclick = close;
  $('#gcm', sh).onchange = e => { const t = e.target.value.trim(); db.grades.filter(g => g.studentId === sid && g.subjectId === s.id && inCol(g, col)).forEach(g => { if (t) g.comment = t; else delete g.comment; }); save(); };
  bindPad(sh, p => { setCell(c, s, sid, col, p); const now = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id && inCol(g, col)); $('#curv', sh).textContent = now.map(g => g.label).join(' ') || 'leer'; if (!p.num || p.adjust) setTimeout(close, 250); });
}
// Neue Spalte: Kategorie, Datum, Bezeichnung → danach Notenreihe
function newColumn(c, s, catId) {
  const leaves = leafCats(s);
  const def = catId || (db.settings.lastCat || {})[s.id] || leaves[0].id;
  const { sh, close } = sheet(`<h2>Neue Spalte · ${esc(label(c, s))}</h2>
    <div class="tabs">${leaves.map(k => `<button data-cat="${k.id}" class="${k.id === def ? 'on' : ''}">${esc(k.name)}</button>`).join('')}</div>
    <div class="row"><input type="date" id="ncd" value="${todayISO()}"><input type="text" id="nck" class="grow" placeholder="Bezeichnung (optional, z. B. Potenzen und Wurzeln)"></div>
    <div class="row" style="margin-top:12px"><button class="btn primary grow" id="ncgo">Noten eintragen ▶</button><button class="btn" data-x>Abbrechen</button></div>`);
  let cat = def;
  $$('[data-cat]', sh).forEach(b => b.onclick = () => { cat = b.dataset.cat; $$('[data-cat]', sh).forEach(x => x.classList.toggle('on', x === b)); });
  $('[data-x]', sh).onclick = close;
  $('#ncgo', sh).onclick = () => { const col = { cat, date: $('#ncd', sh).value || todayISO(), kind: $('#nck', sh).value.trim() }; sh.remove(); gradeRun(c, s, col); };
}
// Notenreihe: alle Schüler nacheinander für eine Spalte
function gradeRun(c, s, col) {
  const list = courseStudents(c, s); let i = 0;
  db.settings.lastCat = Object.assign({}, db.settings.lastCat, { [s.id]: col.cat }); save();
  const { sh, close } = sheet('');
  const draw = () => {
    if (i >= list.length) { close(); toast('Notenreihe fertig'); return; }
    const st = list[i], cur = db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id && inCol(g, col));
    $('.inner', sh).innerHTML = `<div class="row"><span class="muted grow">${esc(catName(s, col.cat))} · ${fmtDate(col.date)}${col.kind ? ' · ' + esc(col.kind) : ''}</span><span class="muted">${i + 1}/${list.length}</span><button class="btn small" data-x>Fertig</button></div>
      <h2 style="font-size:24px;margin:10px 0 2px">${esc(st.first)} ${esc(st.last)}</h2>
      <p class="muted" style="margin:0">bisher: <b id="runcur">${cur.map(g => esc(g.label)).join(' ') || '–'}</b></p>${padHTML()}
      <div class="row" style="margin-top:10px"><button class="btn" id="rb" ${i ? '' : 'disabled'}>◀ zurück</button><span class="grow"></span><button class="btn" id="rn">weiter ▶</button></div>
      <p class="muted">Ziffer tippen = speichern & weiter. Für 2+ / 2− danach + oder − tippen.</p>`;
    $('[data-x]', sh).onclick = close;
    $('#rb', sh).onclick = () => { i = Math.max(0, i - 1); draw(); };
    $('#rn', sh).onclick = () => { i++; draw(); };
    // Ziffer speichert sofort und springt nach kurzer Pause weiter – außer es folgt noch + oder −
    let timer = null, num = null;
    const next = () => { clearTimeout(timer); i++; draw(); };
    $$('[data-n]', sh).forEach(b => b.onclick = () => {
      num = +b.dataset.n; setCell(c, s, st.id, col, { num, mod: '' }); $('#runcur', sh).textContent = num;
      clearTimeout(timer); timer = setTimeout(next, 900);
    });
    $$('[data-m]', sh).forEach(b => b.onclick = () => { if (num == null) return; setCell(c, s, st.id, col, { num, mod: b.dataset.m }); next(); });
    $('[data-abs]', sh).onclick = () => { setCell(c, s, st.id, col, { absent: true }); next(); };
    $('[data-exc]', sh).onclick = () => { setCell(c, s, st.id, col, { excused: true }); next(); };
    $('[data-clear]', sh).onclick = () => { setCell(c, s, st.id, col, { clear: true }); next(); };
  };
  draw();
}

function openStudent(sid) {
  const c = cls(), s = subj(), st = stuById(sid);
  const lastCat = (db.settings.lastCat || {})[s.id];
  const leaves = leafCats(s);
  let cat = leaves.some(k => k.id === lastCat) ? lastCat : leaves[0]?.id, lastId = null, nkind = 'leistung';
  const sh = document.createElement('div'); sh.className = 'sheet';
  const draw = () => {
    const a = averages(sid, s);
    const gs = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id).sort((x, y) => y.date.localeCompare(x.date));
    const notes = db.notes.filter(n => n.studentId === sid).sort((x, y) => y.date.localeCompare(x.date));
    const others = graded(c).filter(x => x.id !== s.id && (!x.members || x.members.includes(sid))).map(x => ({ x, t: averages(sid, x).total })).filter(o => o.t != null);
    sh.innerHTML = `<div class="inner">
      <div class="row"><h2 class="grow" style="margin:0">${esc(fullName(st))} <span class="muted" style="font-weight:400">· ${esc(s.name)}</span></h2><button class="btn small" data-x>Schließen</button></div>
      <div class="row" style="margin:8px 0"><button class="btn primary grow" id="bog">📄 Schülerbogen & Elternbrief</button></div>
      <p class="muted">Endnote <b>${gradeSym(a.total)}</b> (${fmtNum(a.total)}) · 1. Hj ${fmtNum(a.h1)} · 2. Hj ${fmtNum(a.h2)}<br>${topCats(s).map(k => esc(k.name) + ' ' + fmtNum(a.per[k.id])).join(' · ')}
      ${others.length ? '<br>Andere Fächer: ' + others.map(o => esc(o.x.name) + ' ' + gradeSym(o.t)).join(' · ') : ''}</p>
      <div class="tabs">${leaves.map(k => `<button data-cat="${k.id}" class="${k.id === cat ? 'on' : ''}">${esc(k.name)}</button>`).join('')}</div>
      <div class="row"><input type="text" id="gk" class="grow" placeholder="Bezeichnung (optional)"><input type="date" id="gd" value="${todayISO()}"></div>
      ${padHTML()}
      <h3 style="font-size:15px;margin:18px 0 6px">Noten in ${esc(s.name)}</h3>
      ${gs.length ? `<table class="grid">${gs.map(g => `<tr><td><span class="g ${gradeClass(g)}">${esc(g.label)}</span></td><td>${esc(catName(s, g.cat))}${g.kind ? ' – ' + esc(g.kind) : ''}${g.src === 'voice' ? ' 🎙️' : ''}${g.absent ? (g.excused ? ' · <span class="tag ok">entschuldigt</span>' : ' · <span class="tag bad">unentsch. gefehlt</span>') : ''}${g.comment ? `<div class="muted">📝 ${esc(g.comment)}</div>` : ''}</td><td class="muted">${fmtDate(g.date)}</td>
        <td style="text-align:right;white-space:nowrap"><button class="btn small" data-cm="${g.id}" title="Anmerkung zur Note">📝</button>${g.absent ? `<button class="btn small" data-tog="${g.id}">${g.excused ? '→ 6' : '→ /'}</button>` : ''}<button class="btn small danger" data-del="${g.id}">✕</button></td></tr>`).join('')}</table>` : '<p class="muted">Noch keine Noten.</p>'}
      <h3 style="font-size:15px;margin:18px 0 6px">Bemerkungen</h3>
      ${NOTE_KINDS.map(k => { const list = notes.filter(n => noteKind(n) === k.id); return list.length ? `<div class="muted" style="margin:8px 0 2px;font-weight:600">${k.icon} ${k.name}</div>` + list.map(n => { const ns = subjById(c, n.subjectId); return `<div class="row" style="margin-bottom:4px"><span class="muted">${fmtDate(n.date)}${ns ? ' · ' + esc(ns.name) : ''}</span><span class="grow">${esc(n.text)}</span><button class="btn small" data-nk="${n.id}" title="Art ändern">${k.icon}</button><button class="btn small danger" data-deln="${n.id}">✕</button></div>`; }).join('') : ''; }).join('')}
      <div class="tabs" style="margin-top:10px">${NOTE_KINDS.map(k => `<button data-kind="${k.id}" class="${k.id === nkind ? 'on' : ''}">${k.icon} ${k.name}</button>`).join('')}</div>
      <div class="row"><input type="text" id="nt" class="grow" placeholder="Neue Bemerkung: ${esc(kindOf(nkind).name)}"><button class="btn" id="ns">＋</button></div>
    </div>`;
    $('[data-x]', sh).onclick = () => { sh.remove(); render(); };
    $$('[data-cat]', sh).forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(); });
    // Ziffer = neue Note; + / − ändert die gerade eingetragene Note; „leer“ nimmt sie zurück
    const add = p => {
      const g = Object.assign({ id: uid(), studentId: sid, classId: c.id, subjectId: s.id, cat, kind: $('#gk', sh).value.trim(), date: $('#gd', sh).value || todayISO(), src: 'manual' }, gradeFrom(p));
      db.grades.push(g); db.settings.lastCat = Object.assign({}, db.settings.lastCat, { [s.id]: cat });
      save(); toast(`${g.label} für ${st.first} gespeichert`); return g;
    };
    $$('[data-n]', sh).forEach(b => b.onclick = () => { lastId = add({ num: +b.dataset.n, mod: '' }).id; draw(); });
    $$('[data-m]', sh).forEach(b => b.onclick = () => {
      const g = db.grades.find(x => x.id === lastId); if (!g || g.absent) return;
      Object.assign(g, gradeFrom({ num: parseInt(g.label, 10), mod: b.dataset.m })); save(); draw();
    });
    $('[data-abs]', sh).onclick = () => { add({ absent: true }); lastId = null; draw(); };
    $('[data-exc]', sh).onclick = () => { add({ excused: true }); lastId = null; draw(); };
    $('[data-clear]', sh).onclick = () => { if (lastId) { db.grades = db.grades.filter(g => g.id !== lastId); lastId = null; save(); draw(); } };
    $$('[data-tog]', sh).forEach(b => b.onclick = () => { const g = db.grades.find(x => x.id === b.dataset.tog); g.excused ? unexcuseGrade(g) : excuseGrade(g); save(); draw(); });
    $$('[data-del]', sh).forEach(b => b.onclick = () => { if (confirm('Note löschen?')) { db.grades = db.grades.filter(g => g.id !== b.dataset.del); save(); draw(); } });
    $$('[data-deln]', sh).forEach(b => b.onclick = () => { db.notes = db.notes.filter(n => n.id !== b.dataset.deln); save(); draw(); });
    $('#ns', sh).onclick = () => { const t = $('#nt', sh).value.trim(); if (!t) return; db.notes.push({ id: uid(), studentId: sid, classId: c.id, subjectId: s.id, date: todayISO(), text: t, kind: nkind }); save(); draw(); };
    $$('[data-kind]', sh).forEach(b => b.onclick = () => { const t = $('#nt', sh).value; nkind = b.dataset.kind; draw(); $('#nt', sh).value = t; });
    $$('[data-nk]', sh).forEach(b => b.onclick = () => { const n = db.notes.find(x => x.id === b.dataset.nk); const i = NOTE_KINDS.findIndex(k => k.id === noteKind(n)); n.kind = NOTE_KINDS[(i + 1) % NOTE_KINDS.length].id; save(); draw(); });
    $$('[data-cm]', sh).forEach(b => b.onclick = () => { const g = db.grades.find(x => x.id === b.dataset.cm); const t = prompt('Anmerkung zur Note ' + g.label + ' (leer = löschen):', g.comment || ''); if (t == null) return; if (t.trim()) g.comment = t.trim(); else delete g.comment; save(); draw(); });
    $('#bog', sh).onclick = () => openDossier(sid);
  };
  sh.addEventListener('click', e => { if (e.target === sh) { sh.remove(); render(); } });
  document.body.appendChild(sh); draw();
}

// ---------- Schülerbogen: alles zu einem Kind, über alle Kurse ----------
const nameKey = st => P.fold(st.first) + '|' + P.fold(st.last);
const GRADE_WORD = ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend'];
const gradeWord = v => v == null ? '–' : `${GRADE_WORD[Math.min(6, Math.max(1, Math.round(v)))]} (${gradeSym(v)})`;
const fmtLong = iso => new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
function dossierData(sid) {
  const st = stuById(sid);
  const recs = db.students.filter(x => nameKey(x) === nameKey(st));
  const ids = new Set(recs.map(x => x.id));
  const subjects = [];
  recs.forEach(r => {
    const c = clsById(r.classId); if (!c) return;
    graded(c).filter(s => !s.members || s.members.includes(r.id)).forEach(s => {
      const gs = db.grades.filter(g => g.studentId === r.id && g.subjectId === s.id).sort((x, y) => x.date.localeCompare(y.date));
      subjects.push({ c, s, r, a: averages(r.id, s), gs, absU: gs.filter(g => g.absent && !g.excused), absE: gs.filter(g => g.absent && g.excused), comments: gs.filter(g => g.comment) });
    });
  });
  const notes = db.notes.filter(n => ids.has(n.studentId)).sort((x, y) => x.date.localeCompare(y.date));
  const home = recs.map(r => clsById(r.classId)).filter(Boolean).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || a.name.length - b.name.length)[0];
  return { st, recs, subjects, notes, home };
}
const subjLabel = x => `${x.s.name} (${x.c.name})`;
// Gleiche Bemerkungen zusammenfassen: „Hausaufgaben vergessen – 3× (02.11., 05.11., 12.11.)“
function groupNotes(list, d) {
  const m = new Map();
  list.forEach(n => { const k = P.fold(n.text); if (!m.has(k)) m.set(k, { text: n.text, items: [] }); m.get(k).items.push(n); });
  return [...m.values()].map(g => {
    const subs = [...new Set(g.items.map(n => { const x = d.subjects.find(y => y.s.id === n.subjectId); return x ? x.s.name : ''; }).filter(Boolean))];
    const dates = [...new Set(g.items.map(n => fmtDate(n.date).slice(0, 6)))].join(', ');
    return `${g.text}${g.items.length > 1 ? ` – ${g.items.length}×` : ''} (${dates}${subs.length ? '; ' + subs.join(', ') : ''})`;
  });
}
function openDossier(sid) {
  const d = dossierData(sid), st = d.st;
  const { sh, close } = sheet('');
  const draw = () => {
    $('.inner', sh).innerHTML = `<div class="row"><h2 class="grow" style="margin:0">📄 ${esc(fullName(st))}</h2><button class="btn small" data-x>Schließen</button></div>
      <p class="muted">${d.recs.map(r => esc((clsById(r.classId) || {}).name)).join(' · ')} · Stand ${fmtDate(todayISO())} · ${viewHalf}. Halbjahr</p>
      <button class="btn primary" id="mkletter" style="width:100%;margin-bottom:12px">✉️ Elternbrief für den Elternsprechtag erstellen</button>
      ${d.subjects.map(x => `<div class="card" style="padding:10px 12px">
        <div class="row"><b class="grow">${esc(subjLabel(x))}</b><span class="avg">${avgHTML(x.a.half)}<small>${viewHalf}. Hj · Endnote ${gradeSym(x.a.total)}</small></span></div>
        <div class="muted">${topCats(x.s).map(k => esc(k.name) + ' ' + gradeSym(x.a.per[k.id])).join(' · ')}</div>
        <div class="chips" style="margin-top:6px">${x.gs.map(g => `<span class="g ${gradeClass(g)} ${g.absent && !g.excused ? 'abs' : ''}${g.comment ? ' cm' : ''}" title="${esc(catName(x.s, g.cat))} ${fmtDate(g.date)}${g.comment ? ' – ' + esc(g.comment) : ''}">${esc(g.label)}</span>`).join('') || '<span class="muted">noch keine Noten</span>'}</div>
        ${x.absU.length || x.absE.length ? `<div class="muted" style="margin-top:4px">Fehlzeiten: ${x.absU.length} unentschuldigt (6) · ${x.absE.length} entschuldigt</div>` : ''}
        ${x.comments.map(g => `<div class="muted">📝 ${fmtDate(g.date)} ${esc(catName(x.s, g.cat))} ${esc(g.label)}: ${esc(g.comment)}</div>`).join('')}
      </div>`).join('') || '<p class="muted">Keine Kurse mit Noten.</p>'}
      ${NOTE_KINDS.map(k => { const list = d.notes.filter(n => noteKind(n) === k.id); return `<div class="card" style="padding:10px 12px"><b>${k.icon} ${k.name}</b>${list.length ? `<ul style="margin:6px 0 0;padding-left:18px">${groupNotes(list, d).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<div class="muted">Keine Einträge.</div>'}</div>`; }).join('')}
      <p class="muted">Bemerkungen trägst du im Notenblatt des Kindes ein (Name in der Notentabelle antippen) oder per Diktat: „Tom Sozialverhalten hilft anderen“.</p>`;
    $('[data-x]', sh).onclick = close;
    $('#mkletter', sh).onclick = () => openLetter(d);
  };
  draw();
}
function letterHTML(d, o) {
  const S = db.settings, st = d.st, first = st.nick || st.first, half = viewHalf;
  const klasse = d.home ? d.home.name : '';
  const rows = d.subjects.filter(x => x.gs.length);
  const absU = d.subjects.flatMap(x => x.absU.map(g => ({ g, x }))), absE = d.subjects.reduce((n, x) => n + x.absE.length, 0);
  const lei = d.subjects.flatMap(x => x.comments.map(g => `${x.s.name}, ${catName(x.s, g.cat)} (${fmtDate(g.date)}, Note ${g.label}): ${g.comment}`))
    .concat(groupNotes(d.notes.filter(n => noteKind(n) === 'leistung'), d));
  const arb = groupNotes(d.notes.filter(n => noteKind(n) === 'arbeit'), d), soz = groupNotes(d.notes.filter(n => noteKind(n) === 'sozial'), d);
  const ul = list => `<ul>${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  const blank = '<p class="lines">&nbsp;</p>';
  return `<div class="lhead"><div><b>${esc(S.school || '[Schule]')}</b>${S.address ? '<br>' + esc(S.address) : ''}<br>${esc(S.teacherName || '[Ihr Name]')}</div><div>${esc(S.place ? S.place + ', ' : '')}${fmtLong(todayISO())}</div></div>
    <h3>Elternsprechtag: Rückmeldung zu ${esc(fullName(st))}${klasse ? ', Klasse ' + esc(klasse) : ''}</h3>
    <p>Sehr geehrte Eltern und Erziehungsberechtigte,</p>
    <p>zum Elternsprechtag erhalten Sie eine Übersicht über den aktuellen Leistungsstand von ${esc(first)} in den Fächern, die ich unterrichte (Stand: ${fmtDate(todayISO())}, ${half}. Halbjahr).</p>
    ${rows.length ? `<table class="ltab"><tr><th>Fach</th><th>aktuelle Note</th>${o.parts ? '<th>Teilnoten</th>' : ''}</tr>
      ${rows.map(x => `<tr><td>${esc(subjLabel(x))}</td><td>${esc(gradeWord(x.a.half != null ? x.a.half : x.a.total))}</td>${o.parts ? `<td>${topCats(x.s).filter(k => x.a.per[k.id] != null).map(k => esc(k.name) + ': ' + gradeSym(x.a.per[k.id])).join(', ') || '–'}</td>` : ''}</tr>`).join('')}</table>` : '<p>Bisher liegen noch keine Noten vor.</p>'}
    ${o.abs && (absU.length || absE) ? `<h4>Fehlzeiten</h4><p>${absU.length ? `${esc(first)} hat ${absU.length === 1 ? 'einmal' : absU.length + '-mal'} unentschuldigt gefehlt (${absU.map(y => fmtDate(y.g.date).slice(0, 6) + ' ' + esc(y.x.s.name)).join(', ')}). Unentschuldigtes Fehlen wird jeweils mit der Note 6 bewertet.` : ''}${absE ? ` Entschuldigt gefehlt: ${absE}-mal (zählt nicht in die Note).` : ''}</p>` : ''}
    ${o.lei && lei.length ? `<h4>Anmerkungen zu den Leistungen</h4>${ul(lei)}` : ''}
    ${o.arb && arb.length ? `<h4>Arbeitsverhalten</h4>${ul(arb)}` : ''}
    ${o.soz && soz.length ? `<h4>Sozialverhalten</h4>${ul(soz)}` : ''}
    ${o.agree ? `<h4>Vereinbarungen / Empfehlungen</h4>${blank}${blank}${blank}` : ''}
    <p>Gerne bespreche ich alles Weitere mit Ihnen beim Elternsprechtag.</p>
    <p>Mit freundlichen Grüßen</p><p class="sig">${esc(S.teacherName || '[Ihr Name]')}</p>
    ${o.slip ? `<div class="slip"><p>✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</p>
      <p>Ich / Wir habe(n) die Rückmeldung zu ${esc(fullName(st))}${klasse ? ' (Klasse ' + esc(klasse) + ')' : ''} zur Kenntnis genommen.</p>
      <p class="sigline"><span>Datum</span><span>Unterschrift Erziehungsberechtigte</span></p></div>` : ''}`;
}
function openLetter(d) {
  const o = Object.assign({ parts: true, abs: true, lei: true, arb: true, soz: true, agree: true, slip: true }, db.settings.letterOpts || {});
  const OPTS = [['parts', 'Teilnoten'], ['abs', 'Fehlzeiten'], ['lei', 'Leistung'], ['arb', 'Arbeitsverh.'], ['soz', 'Sozialverh.'], ['agree', 'Vereinbarungen'], ['slip', 'Rückmeldezettel']];
  const w = document.createElement('div'); w.className = 'letterwrap';
  w.innerHTML = `<div class="letterbar"><div class="row"><b class="grow">✉️ Elternbrief</b><button class="btn small" id="lclose">Schließen</button></div>
    <div class="row" style="margin-top:6px;font-size:14px">${OPTS.map(([k, n]) => `<label><input type="checkbox" data-o="${k}" ${o[k] ? 'checked' : ''}> ${n}</label>`).join(' ')}</div>
    <div class="row" style="margin-top:8px"><button class="btn primary" id="lprint">🖨 Drucken / PDF</button><button class="btn" id="lshare">📤 Teilen</button><button class="btn" id="ldoc">⬇︎ Word</button></div>
    <p class="muted" style="margin:6px 0 0">Text direkt im Brief antippen und ändern. Häkchen zuerst setzen – sie bauen den Brief neu auf.${db.settings.teacherName ? '' : ' Name und Schule unter ⚙️ Mehr → Elternbriefe eintragen.'}</p></div>
    <div class="letter" contenteditable="true"></div>`;
  document.body.appendChild(w);
  const L = $('.letter', w), build = () => { L.innerHTML = letterHTML(d, o); };
  build();
  $$('[data-o]', w).forEach(x => x.onchange = () => { o[x.dataset.o] = x.checked; db.settings.letterOpts = Object.assign({}, o); save(); build(); });
  $('#lclose', w).onclick = () => w.remove();
  $('#lprint', w).onclick = () => window.print();
  const fname = 'Elternbrief ' + fullName(d.st);
  $('#lshare', w).onclick = async () => {
    const text = L.innerText;
    try { if (navigator.share) { await navigator.share({ title: fname, text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Brief als Text kopiert'); } catch (e) { toast('Teilen nicht möglich – bitte Drucken/PDF nutzen'); }
  };
  $('#ldoc', w).onclick = () => download(fname + '.doc', `<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11pt}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 6px;text-align:left}.lhead{display:flex;justify-content:space-between}</style></head><body>${L.innerHTML}</body></html>`, 'application/msword');
}

// ---------- Klasse: Schüler, Fächer, Gewichtung ----------
function renderStudents() {
  const c = cls(), s = subj(); const list = studentsOf(c.id);
  $('#view').innerHTML = `
    <div class="card"><h2>Schüler in der ${esc(c.name)} (${list.length})</h2>
      <p class="muted" style="margin-top:-6px">Die Schülerliste gilt für alle Fächer der Klasse – Kurse mit nur einem Teil der Klasse über 👥 einschränken.</p>
      <ul class="list">${list.map(st => `<li><span class="grow"><span class="name">${esc(st.last)}, ${esc(st.first)}</span>${st.nick ? ` <span class="muted">„${esc(st.nick)}“</span>` : ''}</span>
        <button class="btn small" data-bog="${st.id}" title="Schülerbogen & Elternbrief">📄</button><button class="btn small" data-ed="${st.id}">✎</button><button class="btn small danger" data-rm="${st.id}">✕</button></li>`).join('') || '<li class="muted">Noch keine Schüler.</li>'}</ul>
      <div class="row" style="margin-top:10px"><input type="text" id="sf" class="grow" placeholder="Vorname"><input type="text" id="sl" class="grow" placeholder="Nachname"><button class="btn primary" id="sa">＋</button></div>
      ${list.length ? `<div class="row" style="margin-top:8px"><button class="btn" id="goimp">📋 Ganze Liste einfügen</button></div>` : ''}
    </div>
    <div class="card" id="impcard"><h2>📋 Schülerliste einfügen</h2>
      <p class="muted">Eine Zeile pro Schüler: <code>Nachname, Vorname</code> oder <code>Nachname;Vorname</code> (z. B. aus EduPage, Excel oder einem TeacherTool-Export kopiert).</p>
      <textarea id="bulk" placeholder="Müller, Max&#10;Schmidt, Lisa"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn" id="bi">Importieren</button><label class="btn">CSV-Datei …<input type="file" id="bf" accept=".csv,.txt" hidden></label></div>
    </div>
    <div class="card"><h2>Fächer in der ${esc(c.name)}</h2>
      <ul class="list">${c.subjects.map(x => `<li style="flex-wrap:wrap"><span class="grow" style="min-width:100%"><span class="name">${esc(x.name)}</span>
        <span class="muted">· ${x.plain ? 'nur Stundenplan' : db.grades.filter(g => g.subjectId === x.id).length + ' Noten'}${x.aliases && x.aliases.length ? ` · Diktat auch: ${esc(x.aliases.join(', '))}` : ''}</span></span>
        ${x.plain ? '' : x.id === s?.id ? '<span class="tag ok">gewählt</span>' : `<button class="btn small" data-pick="${x.id}">wählen</button>`}
        ${x.plain ? '' : `<button class="btn small" data-mem="${x.id}" title="Teilnehmer">👥 ${x.members ? x.members.length : 'alle'}</button>`}
        <button class="btn small" data-plain="${x.id}" title="Mit Noten / nur im Stundenplan">${x.plain ? '📅' : '📊'}</button>
        <button class="btn small" data-sed="${x.id}">✎</button><button class="btn small danger" data-srm="${x.id}">✕</button></li>`).join('') || '<li class="muted">Noch kein Fach.</li>'}</ul>
      <div class="row" style="margin-top:10px"><button class="btn" id="sadd">＋ Fach hinzufügen</button></div>
      <p class="muted">👥 = Teilnehmer (z. B. Technik nur mit einem Teil der Klasse) · 📊 = mit Noten · 📅 = nur im Stundenplan (z. B. Klassenlehrerstunde).</p>
    </div>
    ${s ? `<div class="card"><h2>Bewertung ${esc(label(c, s))}</h2>
      <div class="row" style="margin-bottom:8px"><span class="muted">Vorlage:</span><select id="schemeSel" class="grow"><option value="">— Vorlage anwenden … —</option>${Object.entries(SCHEMES).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('')}</select></div>
      <div style="overflow-x:auto"><table class="grid"><tr><th>Kategorie</th><th>Gewicht</th><th>gehört zu</th><th>Sprach-Stichwörter</th><th></th></tr>
      ${s.cats.map((k, i) => `<tr><td><input type="text" data-cn="${i}" value="${esc(k.name)}" style="width:130px"></td><td><input type="number" min="0" step="1" data-cw="${i}" value="${k.weight}" style="width:58px"></td>
        <td><select data-cp="${i}"><option value="">—</option>${s.cats.filter(x => x !== k && !x.parent).map(x => `<option value="${x.id}" ${k.parent === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></td>
        <td><input type="text" data-ck="${i}" value="${esc((k.keywords || []).join(', '))}" style="min-width:140px;width:100%"></td><td>${s.cats.length > 1 ? `<button class="btn small danger" data-cr="${i}">✕</button>` : ''}</td></tr>`).join('')}</table></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="ca">＋ Kategorie</button><button class="btn primary" id="csave">Speichern</button><button class="btn" id="ccopy">Auf ${esc(s.name)} in allen Klassen übertragen</button></div>
      <p class="muted">Gewichte sind Verhältnisse (z. B. 3 : 1 : 4). „gehört zu“ bildet Gruppen wie „Sonstige Mitarbeit“. Gewichte in % gehen genauso (40 : 20 : 15 : 15 : 10). Die Stichwörter erkennt das Diktat („Max Test 2“).</p>
    </div>` : ''}
    <div class="card"><h2>Klasse</h2>
      <div class="row"><input type="text" id="cn" value="${esc(c.name)}" class="grow" style="min-width:140px"><button class="btn" id="cren">Umbenennen</button><button class="btn danger" id="cdel">Klasse löschen</button></div>
      <div class="row" style="margin-top:10px"><span class="grow">Kürzel für die Wochenübersicht</span><input type="text" id="cshort" value="${esc(c.short || '')}" placeholder="${esc(c.name)}" style="width:110px"></div>
      <label class="row" style="margin-top:10px"><input type="checkbox" id="cown" ${c.own ? 'checked' : ''}> <span class="grow">★ Meine Klasse (Klassenleitung)</span></label>
    </div>`;

  // Fächer
  $('#sadd').onclick = () => addSubject(c);
  $$('[data-pick]').forEach(b => b.onclick = () => { select(c.id, b.dataset.pick); render(); });
  $$('[data-mem]').forEach(b => b.onclick = () => editMembers(c, subjById(c, b.dataset.mem)));
  const gi = $('#goimp'); if (gi) gi.onclick = () => { $('#impcard').scrollIntoView({ behavior: 'smooth' }); $('#bulk').focus(); };
  $$('[data-plain]').forEach(b => b.onclick = () => { const x = subjById(c, b.dataset.plain); x.plain = !x.plain; if (x.plain && db.settings.currentSubject === x.id) db.settings.currentSubject = graded(c)[0]?.id || null; save(); render(); });
  $$('[data-sed]').forEach(b => b.onclick = () => {
    const x = subjById(c, b.dataset.sed);
    const n = prompt('Name des Fachs', x.name); if (n == null) return;
    const al = prompt('Andere Namen/Kürzel fürs Diktat (optional, mit Komma), z. B. „Mathematik, M“', (x.aliases || []).join(', ')); if (al == null) return;
    x.name = n.trim() || x.name; x.aliases = al.split(',').map(v => v.trim()).filter(Boolean); save(); render();
  });
  $$('[data-srm]').forEach(b => b.onclick = () => {
    const x = subjById(c, b.dataset.srm); const n = db.grades.filter(g => g.subjectId === x.id).length;
    if (!confirm(`${x.name} aus der ${c.name} entfernen?${n ? `\n${n} Noten werden mitgelöscht!` : ''}`)) return;
    c.subjects = c.subjects.filter(y => y.id !== x.id); db.grades = db.grades.filter(g => g.subjectId !== x.id);
    db.timetable = db.timetable.filter(e => e.subjectId !== x.id);
    if (db.settings.currentSubject === x.id) db.settings.currentSubject = graded(c)[0]?.id || null; save(); render();
  });

  // Schüler
  $('#sa').onclick = () => { const f = $('#sf').value.trim(), l = $('#sl').value.trim(); if (!f && !l) return; db.students.push({ id: uid(), classId: c.id, first: f, last: l }); save(); render(); $('#sf').focus(); };
  $('#sl').onkeydown = e => { if (e.key === 'Enter') $('#sa').click(); };
  $$('[data-rm]').forEach(b => b.onclick = () => {
    const st = stuById(b.dataset.rm); if (!confirm(`${fullName(st)} mit allen Noten (alle Fächer) löschen?`)) return;
    db.students = db.students.filter(x => x.id !== st.id); db.grades = db.grades.filter(g => g.studentId !== st.id); db.notes = db.notes.filter(g => g.studentId !== st.id); save(); render();
  });
  $$('[data-bog]').forEach(b => b.onclick = () => openDossier(b.dataset.bog));
  $$('[data-ed]').forEach(b => b.onclick = () => {
    const st = stuById(b.dataset.ed);
    const f = prompt('Vorname', st.first); if (f == null) return; const l = prompt('Nachname', st.last); if (l == null) return;
    const n = prompt('Rufname / so spricht man ihn aus (optional, hilft der Spracherkennung)', st.nick || '');
    Object.assign(st, { first: f.trim(), last: l.trim(), nick: (n || '').trim() }); save(); render();
  });
  const importText = txt => {
    let n = 0;
    txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
      let parts = line.split(/[;,\t]/).map(x => x.replace(/^"|"$/g, '').trim()).filter(Boolean);
      if (parts.length === 1) { const w = parts[0].split(/\s+/); parts = w.length > 1 ? [w.slice(-1)[0], w.slice(0, -1).join(' ')] : [w[0], '']; }
      const [last, first] = parts;
      if (/^(nachname|name|schüler)$/i.test(last)) return; // Kopfzeile
      if (db.students.some(x => x.classId === c.id && x.last === last && x.first === first)) return;
      db.students.push({ id: uid(), classId: c.id, first: first || '', last: last || '' }); n++;
    });
    save(); toast(n + ' Schüler importiert'); render();
  };
  $('#bi').onclick = () => importText($('#bulk').value);
  $('#bf').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => importText(r.result); r.readAsText(f, 'utf-8'); };

  // Bewertung
  if (s) {
    const readCats = () => s.cats.forEach((k, i) => {
      k.name = $(`[data-cn="${i}"]`).value.trim() || k.name; k.weight = Math.max(0, +$(`[data-cw="${i}"]`).value || 0);
      k.keywords = $(`[data-ck="${i}"]`).value.split(',').map(x => P.fold(x)).filter(Boolean);
      const p = $(`[data-cp="${i}"]`).value; if (p) k.parent = p; else delete k.parent;
    });
    $('#schemeSel').onchange = e => {
      const key = e.target.value; if (!key) return;
      const n = db.grades.filter(g => g.subjectId === s.id).length;
      if (n && !confirm(`Es gibt schon ${n} Noten. Vorlage trotzdem anwenden? Noten in Kategorien, die es in der Vorlage nicht gibt, werden der ersten Kategorie zugeordnet.`)) { e.target.value = ''; return; }
      const old = s.cats; applyScheme(s, key);
      db.grades.filter(g => g.subjectId === s.id).forEach(g => { const nm = (old.find(k => k.id === g.cat) || {}).name; const hit = leafCats(s).find(k => P.fold(k.name) === P.fold(nm || '')); g.cat = hit ? hit.id : leafCats(s)[0].id; });
      save(); toast('Vorlage angewendet'); render();
    };
    $('#ca').onclick = () => { readCats(); s.cats.push({ id: uid(), name: 'Neu', weight: 1, keywords: [] }); save(); render(); };
    $$('[data-cr]').forEach(b => b.onclick = () => {
      const k = s.cats[+b.dataset.cr]; if (db.grades.some(g => g.subjectId === s.id && g.cat === k.id) && !confirm('Es gibt Noten in dieser Kategorie. Trotzdem löschen?')) return;
      s.cats.splice(+b.dataset.cr, 1); s.cats.forEach(x => { if (x.parent === k.id) delete x.parent; }); if (s.absentCat === k.id) s.absentCat = leafCats(s)[0]?.id; save(); render();
    });
    $('#csave').onclick = () => { readCats(); save(); toast('Bewertung gespeichert'); render(); };
    $('#ccopy').onclick = () => {
      readCats();
      const twins = db.classes.flatMap(x => x.subjects).filter(y => y !== s && P.fold(y.name) === P.fold(s.name));
      if (!twins.length) { save(); toast(`Kein anderes Fach „${s.name}“ gefunden.`); return; }
      if (!confirm(`Bewertung auf ${twins.length} weitere ${s.name}-Kurse übertragen? (Bestehende Noten bleiben, Kategorien werden über die Namen zugeordnet.)`)) return;
      twins.forEach(t => {
        const map = {}; s.cats.forEach(k => { const old = t.cats.find(o => P.fold(o.name) === P.fold(k.name)); map[k.id] = old ? old.id : k.id; });
        t.cats = s.cats.map(k => Object.assign({}, k, { id: map[k.id], parent: k.parent ? map[k.parent] : undefined, keywords: k.keywords.slice() }));
        t.absentCat = map[s.absentCat];
      });
      save(); toast('Übertragen');
    };
  }

  // Klasse
  $('#cshort').onchange = e => { c.short = e.target.value.trim(); save(); };
  $('#cown').onchange = e => { c.own = e.target.checked; save(); renderClassSel(); };
  $('#cren').onclick = () => { const n = $('#cn').value.trim(); if (n) { c.name = n; save(); render(); toast('Umbenannt'); } };
  $('#cdel').onclick = () => {
    if (!confirm(`Klasse ${c.name} mit allen Fächern, Schülern und Noten löschen?`)) return;
    const ids = new Set(db.students.filter(x => x.classId === c.id).map(x => x.id));
    db.classes = db.classes.filter(x => x.id !== c.id); db.students = db.students.filter(x => x.classId !== c.id);
    db.grades = db.grades.filter(g => !ids.has(g.studentId)); db.notes = db.notes.filter(g => !ids.has(g.studentId));
    db.timetable = db.timetable.filter(e => e.classId !== c.id);
    const n = db.classes[0]; select(n?.id || null, graded(n)[0]?.id || null); view = 'grades'; render();
  };
}

function editMembers(c, s) {
  const all = studentsOf(c.id); let sel = new Set(s.members || all.map(x => x.id));
  const { sh, close } = sheet('');
  const draw = () => {
    $('.inner', sh).innerHTML = `<div class="row"><h2 class="grow" style="margin:0">Teilnehmer ${esc(label(c, s))}</h2><button class="btn small primary" data-x>Fertig</button></div>
      <p class="muted">${sel.size} von ${all.length} Schülern der ${esc(c.name)}. <button class="btn small" id="mall">alle</button> <button class="btn small" id="mnone">keine</button></p>
      <ul class="list">${all.map(st => `<li><label class="row grow" style="cursor:pointer"><input type="checkbox" data-m="${st.id}" ${sel.has(st.id) ? 'checked' : ''}> <span class="grow">${esc(st.last)}, ${esc(st.first)}</span></label></li>`).join('') || '<li class="muted">Erst Schüler in der Klasse anlegen.</li>'}</ul>`;
    $$('[data-m]', sh).forEach(cb => cb.onchange = () => { cb.checked ? sel.add(cb.dataset.m) : sel.delete(cb.dataset.m); $('.inner p', sh).firstChild.textContent = `${sel.size} von ${all.length} Schülern der ${c.name}. `; });
    $('#mall', sh).onclick = () => { sel = new Set(all.map(x => x.id)); draw(); };
    $('#mnone', sh).onclick = () => { sel = new Set(); draw(); };
    $('[data-x]', sh).onclick = () => { s.members = sel.size === all.length ? null : [...sel]; save(); close(); };
  };
  draw();
}

// ---------- Stundenplan ----------
const DAYNAMES = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const SHORT = { mathe: 'M', mathematik: 'M', technik: 'Tc', erdkunde: 'Ek', wirtschaft: 'Wi', physik: 'Ph', kunst: 'Ku', foerderunterricht: 'Fö',
  klassenlehrerstunde: 'KL', deutsch: 'D', englisch: 'E', chemie: 'Ch', biologie: 'Bio', geschichte: 'Ge', politik: 'Pk', sport: 'Sp', musik: 'Mu', religion: 'Rel' };
const shortName = s => s.short || SHORT[P.fold(s.name)] || s.name.slice(0, 3);
const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const hue = id => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
let manualPick = 0, planDay = Math.min(5, Math.max(1, new Date().getDay())), planEdit = false;
const periodTxt = b => b.from === b.to ? `${b.from}. Std.` : `${b.from}.–${b.to}. Std.`;

// Stunden eines Wochentags, Doppelstunden zusammengefasst
function lessonsOn(day) {
  const per = db.settings.periods, blocks = [];
  db.timetable.filter(e => e.day === day && subjById(clsById(e.classId), e.subjectId)).sort((a, b) => a.period - b.period).forEach(e => {
    const p = per.find(x => x.n === e.period); if (!p) return;
    const last = blocks[blocks.length - 1];
    if (last && last.classId === e.classId && last.subjectId === e.subjectId && (last.room || '') === (e.room || '') && last.to === e.period - 1) { last.to = e.period; last.end = p.end; }
    else blocks.push({ classId: e.classId, subjectId: e.subjectId, room: e.room || '', from: e.period, to: e.period, start: p.start, end: p.end });
  });
  return blocks;
}
const isPlain = b => { const s = subjById(clsById(b.classId), b.subjectId); return !s || s.plain; };
// Was läuft gerade / was war zuletzt? (+ Reihenfolge der Klassen für das Diktat). Stunden ohne Noten zählen nicht als Vorschlag.
function timetableNow(now = new Date()) {
  const m = now.getHours() * 60 + now.getMinutes(), bl = lessonsOn(now.getDay()), gb = bl.filter(b => !isPlain(b));
  const running = b => toMin(b.start) - 5 <= m && m <= toMin(b.end);
  const current = gb.find(running) || null;
  const past = gb.filter(b => toMin(b.end) < m), last = past[past.length - 1] || null;
  const order = [], push = id => { if (!order.includes(id)) order.push(id); };
  if (current) push(current.classId); past.slice().reverse().forEach(b => push(b.classId)); gb.forEach(b => push(b.classId));
  return { current, last, suggestion: current || last, blocks: bl, nowBlock: bl.find(running) || null, order };
}
// Beim Öffnen von Diktat/Auto-Modus den Kurs aus dem Stundenplan wählen (außer man hat gerade selbst umgestellt)
function autoPick() {
  const t = timetableNow();
  if (!t.suggestion || Date.now() - manualPick < 20 * 60 * 1000) return;
  select(t.suggestion.classId, t.suggestion.subjectId);
}
function planHint() {
  const t = timetableNow(), c = cls(), s = subj();
  if (!t.suggestion || !c || !s || t.suggestion.classId !== c.id || t.suggestion.subjectId !== s.id) return '';
  return t.current ? ' (läuft gerade)' : ` (zuletzt, ${periodTxt(t.suggestion)})`;
}
function planBanner() {
  const t = timetableNow(), c = cls(), s = subj();
  if (!t.suggestion) return '';
  const sc = clsById(t.suggestion.classId), ss = subjById(sc, t.suggestion.subjectId);
  if (c && s && sc.id === c.id && ss.id === s.id) return '';
  return `<div class="card" style="border-color:var(--accent)"><div class="row"><span class="grow">📅 Laut Stundenplan ${t.current ? 'läuft gerade' : 'zuletzt'}: <b>${esc(label(sc, ss))}</b> (${periodTxt(t.suggestion)})</span>
    <button class="btn small" onclick="select('${sc.id}','${ss.id}');manualPick=0;render()">Übernehmen</button></div></div>`;
}
// Klasse/Fach suchen oder anlegen (für Stundenplan & Einrichtungslink)
function ensureCourse(cname, sname, opts = {}) {
  let c = db.classes.find(x => P.fold(x.name) === P.fold(cname));
  if (!c) { c = { id: uid(), name: cname.trim(), subjects: [] }; db.classes.push(c); }
  if (opts.own != null) c.own = !!opts.own;
  if (opts.classAliases) c.aliases = opts.classAliases;
  if (opts.short) c.short = opts.short;
  let s = c.subjects.find(x => P.fold(x.name) === P.fold(sname));
  if (!s) {
    const twin = db.classes.flatMap(x => x.subjects).find(x => P.fold(x.name) === P.fold(sname));
    s = newSubject(sname, opts.aliases); if (twin) s.cats = JSON.parse(JSON.stringify(twin.cats));
    c.subjects.push(s);
  } else if (opts.aliases) s.aliases = opts.aliases;
  if (opts.plain != null) s.plain = !!opts.plain;
  if (opts.scheme && (s.scheme !== opts.scheme || !db.grades.some(g => g.subjectId === s.id))) {
    // Vorlage wechseln; Kategorien, in denen schon Noten stehen, bleiben erhalten
    const used = new Set(db.grades.filter(g => g.subjectId === s.id).map(g => g.cat)), old = s.cats || [];
    applyScheme(s, opts.scheme);
    old.forEach(k => { if (used.has(k.id) && !s.cats.some(x => x.id === k.id)) s.cats.push(k); });
  }
  return { c, s };
}
// Kursliste wie „Andere Kurse“ in TeacherTool: Farbe, Schülerzahl, Ø, nächste Stunde
function nextLessonOf(cid, sid) {
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  for (let k = 0; k < 8; k++) {
    const d = (now.getDay() + k) % 7, b = lessonsOn(d).find(x => x.classId === cid && x.subjectId === sid && (k > 0 || toMin(x.start) >= m));
    if (b) { const dt = new Date(now); dt.setDate(dt.getDate() + k); return k === 0 ? `heute ${b.start}` : k === 1 ? `morgen ${b.start}` : `${DAYNAMES[d].slice(0, 2)}, ${dt.getDate()}.${dt.getMonth() + 1}.`; }
  }
  return '';
}
function courseOverview() {
  const items = db.classes.flatMap(c => graded(c).map(s => ({ c, s }))); if (!items.length) return '';
  return `<div class="card"><h2>Kurse</h2><ul class="list">${items.map(({ c, s }) => {
    const st = courseStudents(c, s), av = st.map(x => averages(x.id, s).total).filter(v => v != null);
    const avg = av.length ? av.reduce((a, b) => a + b, 0) / av.length : null, open = openAbsences(s).length;
    return `<li class="stu" data-go="${c.id}|${s.id}" style="border-left:5px solid hsl(${hue(c.id)} 55% 55%);padding-left:10px"><span class="grow"><span class="name">${esc(s.name)} ${esc(c.name)}${c.own ? ' ★' : ''}</span>
      <br><span class="muted">👥 ${st.length}${nextLessonOf(c.id, s.id) ? ' · 📅 ' + nextLessonOf(c.id, s.id) : ''}${open ? ` · <span style="color:var(--bad)">✗ ${open} offen</span>` : ''}</span></span><span class="avg">${avgHTML(avg)}</span></li>`;
  }).join('')}</ul></div>`;
}
// Nächster Tag mit Unterricht (heute, falls noch etwas kommt)
function nextSchoolDay() {
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  for (let k = 0; k < 8; k++) {
    const d = (now.getDay() + k) % 7, bl = lessonsOn(d);
    if (bl.length && (k > 0 || bl.some(b => toMin(b.end) >= m))) return { day: d, k, blocks: bl };
  }
  return null;
}
function lessonRow(b, tag) {
  const c = clsById(b.classId), s = subjById(c, b.subjectId);
  return `<li class="stu" data-go="${c.id}|${s.id}" style="border-left:5px solid hsl(${hue(c.id)} 55% 55%);padding-left:10px">
    <span class="muted" style="width:92px;flex:none">${periodTxt(b)}<br>${b.start}–${b.end}</span>
    <span class="grow"><span class="name">${esc(c.name)}${c.own ? ' ★' : ''} · ${esc(s.name)}</span>${b.room ? `<br><span class="muted">📍 ${esc(b.room)}</span>` : ''}</span>${tag || ''}</li>`;
}
function renderPlan() {
  const t = timetableNow(), per = db.settings.periods, today = new Date().getDay();
  const nx = nextSchoolDay();
  const showToday = nx && nx.k === 0;
  const dayBlocks = showToday ? t.blocks : nx ? nx.blocks : [];
  const used = db.timetable.length ? Math.max(...db.timetable.map(e => e.period)) : 0;
  const rows = per.filter(p => p.n <= Math.max(used, 6));
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  const cell = (d, p) => {
    const e = db.timetable.find(x => x.day === d && x.period === p.n); if (!e) return '<td></td>';
    const c = clsById(e.classId), s = subjById(c, e.subjectId); if (!s) return '<td></td>';
    const now = d === today && toMin(p.start) - 5 <= m && m <= toMin(p.end);
    return `<td><div class="wc ${now ? 'now' : ''} ${s.plain ? 'plain' : ''}" style="--h:${hue(c.id)}" data-go="${c.id}|${s.id}" title="${esc(c.name + ' · ' + s.name + (e.room ? ' · ' + e.room : ''))}"><b>${esc(c.short || c.name)}</b><span>${esc(shortName(s))}${e.room ? ' · ' + esc(e.room) : ''}</span></div></td>`;
  };
  const courses = db.classes.flatMap(c => c.subjects.map(s => ({ c, s })));
  $('#view').innerHTML = `
    <div class="card"><h2>${nx ? (showToday ? 'Heute' : nx.k === 1 ? 'Morgen' : 'Nächster Schultag') + ' · ' + DAYNAMES[nx ? nx.day : today] : 'Stundenplan'}</h2>
      ${dayBlocks.length ? `<ul class="list">${dayBlocks.map(b => lessonRow(b,
        showToday && b === t.nowBlock ? '<span class="tag ok">jetzt</span>' : showToday && toMin(b.end) < m ? '<span class="tag">vorbei</span>' : '')).join('')}</ul>`
        : '<p class="muted">Noch kein Stundenplan eingetragen – unten auf „Bearbeiten“ tippen.</p>'}
    </div>
    ${courseOverview()}
    <div class="card"><div class="row"><h2 class="grow" style="margin:0">Woche</h2><button class="btn small ${planEdit ? 'primary' : ''}" id="pedit">${planEdit ? 'Fertig' : '✎ Bearbeiten'}</button></div>
      ${planEdit ? '' : `<div style="overflow-x:auto;margin-top:10px"><table class="week"><tr><th></th>${[1, 2, 3, 4, 5].map(d => `<th class="${d === today ? 'today' : ''}">${DAYNAMES[d].slice(0, 2)}</th>`).join('')}</tr>
        ${rows.map(p => `<tr><th><b>${p.n}</b><span>${p.label ? esc(p.label) : p.start}</span></th>${[1, 2, 3, 4, 5].map(d => cell(d, p)).join('')}</tr>`).join('')}</table></div>
        <p class="muted">Antippen öffnet die Noten des Kurses. Grau = ohne Noten.</p>`}
    </div>
    ${planEdit ? `<div class="card"><h2>Stundenplan bearbeiten</h2>
      <div class="tabs">${[1, 2, 3, 4, 5].map(d => `<button data-day="${d}" class="${d === planDay ? 'on' : ''}">${DAYNAMES[d].slice(0, 2)}</button>`).join('')}</div>
      <table class="grid">${per.map(p => { const e = db.timetable.find(x => x.day === planDay && x.period === p.n); return `<tr><td style="white-space:nowrap"><b>${p.n}.</b> <span class="muted">${p.start}${p.label ? '<br>' + esc(p.label) : ''}</span></td>
        <td><select data-slot="${p.n}" style="width:100%"><option value="">— frei —</option>${courses.map(({ c, s }) => `<option value="${c.id}|${s.id}" ${e && e.classId === c.id && e.subjectId === s.id ? 'selected' : ''}>${esc(label(c, s))}</option>`).join('')}<option value="__new">＋ Neue Klasse/Fach …</option></select>
        ${e ? `<input type="text" data-room="${p.n}" value="${esc(e.room || '')}" placeholder="Raum/Ort" style="width:100%;margin-top:4px">` : ''}</td></tr>`; }).join('')}</table>
      <p class="muted">Doppelstunden in beide Zeilen eintragen. Beim Öffnen von Diktat/Auto-Modus wird automatisch der Kurs gewählt, der gerade läuft oder zuletzt war (Stunden ohne Noten werden übersprungen).</p>
    </div>
    <div class="card"><h2>Klingelzeiten</h2>
      <table class="grid">${per.map((p, i) => `<tr><td><b>${p.n}.</b></td><td><input type="time" data-ps="${i}" value="${p.start}"></td><td><input type="time" data-pe="${i}" value="${p.end}"></td><td><input type="text" data-pl="${i}" value="${esc(p.label || '')}" placeholder="z. B. Mittag" style="width:90px"></td></tr>`).join('')}</table>
      <div class="row" style="margin-top:8px"><button class="btn" id="padd">＋ Stunde</button><button class="btn" id="prm" ${per.length > 1 ? '' : 'disabled'}>− letzte</button><button class="btn primary" id="psave">Speichern</button></div>
    </div>` : ''}`;
  $$('[data-go]').forEach(el => el.onclick = () => {
    const [c, s] = el.dataset.go.split('|'); const x = subjById(clsById(c), s);
    if (x.plain) { toast(`${clsById(c).name} · ${x.name}: nur im Stundenplan (ohne Noten)`); return; }
    select(c, s); manualPick = Date.now(); view = 'grades'; render();
  });
  $('#pedit').onclick = () => { planEdit = !planEdit; render(); };
  if (!planEdit) return;
  $$('[data-day]').forEach(b => b.onclick = () => { planDay = +b.dataset.day; render(); });
  $$('[data-slot]').forEach(sel => sel.onchange = () => {
    const n = +sel.dataset.slot; let v = sel.value;
    if (v === '__new') {
      const cn = prompt('Klasse oder Kurs (z. B. 7a, 9c oder „WP 9“):'); if (!cn || !cn.trim()) { render(); return; }
      const sn = prompt('Fach (z. B. Mathe):'); if (!sn || !sn.trim()) { render(); return; }
      const { c, s } = ensureCourse(cn, sn); v = c.id + '|' + s.id;
      if (!cls()) select(c.id, s.id);
    }
    const old = db.timetable.find(x => x.day === planDay && x.period === n);
    db.timetable = db.timetable.filter(x => x !== old);
    if (v) { const [classId, subjectId] = v.split('|'); db.timetable.push({ day: planDay, period: n, classId, subjectId, room: old ? old.room || '' : '' }); }
    save(); render();
  });
  $$('[data-room]').forEach(inp => inp.onchange = () => { const e = db.timetable.find(x => x.day === planDay && x.period === +inp.dataset.room); if (e) { e.room = inp.value.trim(); save(); } });
  const readTimes = () => per.forEach((p, i) => { p.start = $(`[data-ps="${i}"]`).value || p.start; p.end = $(`[data-pe="${i}"]`).value || p.end; p.label = $(`[data-pl="${i}"]`).value.trim(); });
  $('#psave').onclick = () => { readTimes(); save(); toast('Klingelzeiten gespeichert'); render(); };
  $('#padd').onclick = () => { readTimes(); const l = per[per.length - 1]; const e = toMin(l.end); const f = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); per.push({ n: l.n + 1, start: l.end, end: f(e + 45) }); save(); render(); };
  $('#prm').onclick = () => { readTimes(); const l = per.pop(); db.timetable = db.timetable.filter(x => x.period !== l.n); save(); render(); };
}
// Einrichtungslink: …/notenbuch/#setup=<JSON> legt Klassen, Fächer und Stundenplan an (bestehende Noten bleiben erhalten)
// Format: {classes:[{name,short?,own?,aliases?,was?,students?:[[vorname,nachname]],subjects:[{name,aliases?,plain?,scheme?,members?:[[vorname,nachname]]}]}], periods?:[[start,end,bezeichnung?],…], timetable:[[tag,stunde,klasse,fach,ort?],…]}
function checkSetupLink() {
  if (!/^#setup=/.test(location.hash)) return;
  const h = location.hash; history.replaceState(null, '', location.pathname + location.search);
  applySetup(h);
}
// Einrichtung aus Link oder eingefügtem Text übernehmen (iPhone: die Home-Bildschirm-App hat einen eigenen Speicher,
// dort wird der Link deshalb eingefügt statt geöffnet)
function applySetup(text) {
  text = String(text || '').trim();
  const m = text.match(/#setup=([^\s]+)/);
  let d; try { d = JSON.parse(m ? decodeURIComponent(m[1]) : text); } catch (e) { toast('Das ist kein gültiger Einrichtungslink – bitte den ganzen Link kopieren.'); return false; }
  if (!d || !Array.isArray(d.classes)) { toast('Das ist kein gültiger Einrichtungslink.'); return false; }
  const n = (d.classes || []).reduce((a, c) => a + (c.subjects || []).length, 0), ns = (d.classes || []).reduce((a, c) => a + (c.students || []).length, 0);
  const rmTxt = (d.classes || []).filter(c => (c.remove || []).length).map(c => `${c.name}: ${c.remove.map(([f, l]) => f + ' ' + l).join(', ')}`).join('\n');
  if (!confirm(`Einrichtung übernehmen?\n${(d.classes || []).map(c => c.name + ': ' + (c.subjects || []).map(s => s.name).join(', ')).join('\n')}${rmTxt ? `\n\nAus der Klasse entfernen (mit ihren Noten und Bemerkungen dort):\n${rmTxt}` : ''}\n\n${n} Kurse${ns ? ` + ${ns} Schüler` : ''}${d.timetable ? ' + Stundenplan' : ''}${d.classes.some(c => (c.subjects || []).some(s => s.grades)) ? ' + Noten' : ''}. Vorhandene Noten und Schüler bleiben erhalten${d.classes.some(c => (c.subjects || []).some(s => s.grades)) ? ' (mitgeschickte Notenspalten werden ersetzt)' : ''}.`)) return false;
  // Umbenennen: {name:'7a/b GK', was:['7a']} – Schüler und Noten wandern mit
  (d.classes || []).forEach(c => { if (db.classes.some(x => P.fold(x.name) === P.fold(c.name))) return;
    const old = db.classes.find(x => (c.was || []).some(w => P.fold(w) === P.fold(x.name))); if (old) old.name = c.name; });
  // Briefkopf: {settings:{school, address, place, teacherName}} – nur diese Felder
  if (d.settings) ['school', 'address', 'place', 'teacherName'].forEach(k => { if (typeof d.settings[k] === 'string' && d.settings[k].trim()) db.settings[k] = d.settings[k].trim(); });
  const ids = {};
  (d.classes || []).forEach(c => (c.subjects || []).forEach(s => { const r = ensureCourse(c.name, s.name, { own: c.own, short: c.short, classAliases: c.aliases, aliases: s.aliases, plain: s.plain, scheme: s.scheme }); ids[P.fold(c.name) + '|' + P.fold(s.name)] = r; }));
  // Schüler: {students:[[Vorname, Nachname], …]} – schon vorhandene (gleicher Name) werden nicht doppelt angelegt
  const key = (f, l) => P.fold(f) + '|' + P.fold(l);
  (d.classes || []).forEach(c => {
    const cl = db.classes.find(x => P.fold(x.name) === P.fold(c.name)); if (!cl || !c.students) return;
    const have = new Set(studentsOf(cl.id).map(x => key(x.first, x.last)));
    // [Vorname, Nachname, Rufname?, früherer Vorname?]: ein mitgeschickter Rufname ('' = keiner) wird übernommen;
    // mit früherem Vorname wird der vorhandene Schüler umbenannt (Noten bleiben dran)
    const find = (f, l) => studentsOf(cl.id).find(x => key(x.first, x.last) === key(f, l));
    // 5. Feld: früherer Nachname (Schreibweise korrigiert, z. B. „Chiki“ → „Chikhi“)
    c.students.forEach(([f, l, n, old, oldLast]) => {
      let st = find(f, l);
      if (!st && (old || oldLast)) { st = find(old || f, oldLast || l); if (st) { st.first = f; st.last = l; have.add(key(f, l)); } }
      if (!st) { db.students.push({ id: uid(), classId: cl.id, first: f, last: l, nick: n || '' }); have.add(key(f, l)); }
      else if (n != null) st.nick = n;
    });
  });
  // Abgänge: {remove:[[Vorname, Nachname], …]} – Schüler verlässt die Klasse, seine Noten und Bemerkungen dort werden gelöscht
  (d.classes || []).forEach(c => {
    const cl = db.classes.find(x => P.fold(x.name) === P.fold(c.name)); if (!cl || !c.remove) return;
    c.remove.forEach(([f, l]) => {
      const st = studentsOf(cl.id).find(x => key(x.first, x.last) === key(f, l)); if (!st) return;
      db.students = db.students.filter(x => x.id !== st.id); db.grades = db.grades.filter(g => g.studentId !== st.id); db.notes = db.notes.filter(g => g.studentId !== st.id);
      cl.subjects.forEach(sj => { if (sj.members) sj.members = sj.members.filter(id => id !== st.id); });
    });
  });
  (d.classes || []).forEach(c => {
    const cl = db.classes.find(x => P.fold(x.name) === P.fold(c.name)); if (!cl || !c.students) return;
    // Teilnehmer eines Kurses: {members:[[Vorname, Nachname], …]}
    (c.subjects || []).forEach(sd => {
      if (!sd.members) return; const sj = cl.subjects.find(x => P.fold(x.name) === P.fold(sd.name)); if (!sj) return;
      const want = new Set(sd.members.map(([f, l]) => key(f, l)));
      sj.members = studentsOf(cl.id).filter(x => want.has(key(x.first, x.last))).map(x => x.id);
    });
  });
  // Gewichte und Noten übernehmen (z. B. aus TeacherTool abgeschrieben):
  // {weights:{catId:Gewicht}, order:['Nachname' | 'Vorname Nachname', …], grades:[[catId, 'JJJJ-MM-TT', Bezeichnung, '2 3+ / 6 …'], …]}
  // Eine Spalte (Kategorie + Datum + Bezeichnung) wird jeweils komplett ersetzt – erneutes Einspielen legt nichts doppelt an.
  let nGrades = 0;
  (d.classes || []).forEach(c => (c.subjects || []).forEach(sd => {
    const r = ids[P.fold(c.name) + '|' + P.fold(sd.name)]; if (!r) return; const { c: cl, s: sj } = r;
    if (sd.weights) sj.cats.forEach(k => { if (sd.weights[k.id] != null) k.weight = sd.weights[k.id]; });
    if (!sd.grades || !sd.order) return;
    const roster = courseStudents(cl, sj);
    const who = sd.order.map(n => { const f = P.fold(n); return roster.find(x => P.fold(x.last) === f || P.fold(x.first + ' ' + x.last) === f) || null; });
    sd.grades.forEach(([cat, date, kind, vals]) => {
      if (!sj.cats.some(k => k.id === cat)) return;
      const col = { cat, date, kind: kind || '' };
      // Benannte Spalte (z. B. Klassenarbeit „Zuordnungen“) mit neuem Datum: die früher importierte Fassung wird ersetzt
      db.grades = db.grades.filter(g => !(g.subjectId === sj.id && (inCol(g, col) || (col.kind && g.src === 'import' && g.cat === cat && g.kind === col.kind))));
      String(vals).trim().split(/\s+/).forEach((lab, i) => {
        const st = who[i]; if (!st || lab === '-' || lab === '') return;
        const m = lab.match(/^([1-6])([+-]?)$/);
        const gv = lab === '/' ? { value: null, label: '/', absent: false, excused: true } : m ? gradeFrom({ num: +m[1], mod: m[2] }) : null;
        if (!gv) return;
        db.grades.push(Object.assign({ id: uid(), studentId: st.id, classId: cl.id, subjectId: sj.id, cat, kind: col.kind, date, src: 'import' }, gv)); nGrades++;
      });
    });
  }));
  if (d.periods) db.settings.periods = d.periods.map((p, i) => ({ n: i + 1, start: p[0], end: p[1], label: p[2] || '' }));
  if (d.timetable) {
    const days = new Set(d.timetable.map(e => e[0]));
    db.timetable = db.timetable.filter(e => !days.has(e.day)); // nur die mitgeschickten Tage ersetzen
    d.timetable.forEach(([day, period, cn, sn, room]) => { const r = ids[P.fold(cn) + '|' + P.fold(sn)] || ensureCourse(cn, sn); db.timetable.push({ day, period, classId: r.c.id, subjectId: r.s.id, room: room || '' }); });
  }
  if (!subj() && db.classes.find(c => graded(c).length)) { const c = db.classes.find(c => graded(c).length); select(c.id, graded(c)[0].id); }
  save(); view = nGrades ? 'grades' : 'plan'; toast(nGrades ? nGrades + ' Noten übernommen' : 'Einrichtung übernommen');
  return true;
}
function setupPasteHTML() {
  return `<textarea id="supaste" placeholder="Einrichtungslink hier einfügen (https://…#setup=…)" style="min-height:70px"></textarea>
    <div class="row" style="margin-top:8px;justify-content:center"><button class="btn" id="supclip">📋 Aus Zwischenablage</button><button class="btn primary" id="supgo">Übernehmen</button></div>`;
}
function bindSetupPaste() {
  const go = t => { if (applySetup(t)) render(); };
  const clip = $('#supclip'); if (clip) clip.onclick = async () => {
    try { const t = await navigator.clipboard.readText(); $('#supaste').value = t; go(t); }
    catch (e) { toast('Bitte lange ins Feld tippen und „Einsetzen“ wählen.'); $('#supaste').focus(); }
  };
  const b = $('#supgo'); if (b) b.onclick = () => go($('#supaste').value);
}

// ---------- Sprache ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, recording = false, pending = null, finalText = '';

function speak(text) {
  return new Promise(res => {
    if (!db.settings.speak || !window.speechSynthesis) return res();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 1.05;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('de')); if (v) u.voice = v;
    u.onend = res; u.onerror = res; speechSynthesis.speak(u);
    setTimeout(res, 15000);
  });
}
function listenOnce({ onInterim, continuous = true } = {}) {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('nosr'));
    rec = new SR(); rec.lang = 'de-DE'; rec.interimResults = true; rec.continuous = continuous; rec.maxAlternatives = 1;
    let text = '';
    rec.onresult = e => {
      let fin = '', intr = '';
      for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t + ' '; else intr += t; }
      text = fin || intr; onInterim && onInterim(fin + intr);
    };
    rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') reject(new Error(e.error)); };
    rec.onend = () => { rec = null; resolve(text.trim()); };
    rec.start();
  });
}
function stopListening() { if (rec) try { rec.stop(); } catch (e) {} }

function ctx() {
  return { classes: db.classes.map(c => Object.assign({}, c, { subjects: graded(c).map(s => Object.assign({}, s, { cats: leafCats(s) })) })), students: db.students, currentClassId: db.settings.currentClass, currentSubjectId: subj()?.id,
    defaultCats: db.settings.lastCat || {}, preferClassIds: timetableNow().order, tendency: db.settings.tendency, today: todayISO() };
}
function parseText(t) {
  const r = P.parse(t, ctx());
  const s = subjById(clsById(r.classId), r.subjectId);
  const out = [];
  for (const a of r.actions) {
    if (a.type === 'note' && !a.kind) a.kind = guessNoteKind(a.text);
    if (a.type !== 'att') { out.push(a); continue; }
    // „fehlt“ = 6 in der Fehlen-Kategorie des Fachs, „fehlt entschuldigt“ = „/“ (zählt nicht)
    if (a.status === 'absent') out.push(Object.assign({}, a, { type: 'grade', cat: a.cat || (s && leafCats(s)[0].id), absent: true, excused: !!a.excused, value: a.excused ? null : 6, label: a.excused ? '/' : '6' }));
    else if (a.status === 'late') out.push(Object.assign({}, a, { type: 'note', kind: 'arbeit', text: 'zu spät' + (a.minutes ? ` (${a.minutes} min)` : '') }));
  }
  r.actions = out;
  return r;
}
// „Ben entschuldigt“: alle unentschuldigten Fehl-6en des Tages (gesagtes Datum, sonst letzter Fehltag) werden zu „/“
function excuseTargets(a) {
  const mine = db.grades.filter(g => g.studentId === a.studentId && g.absent && !g.excused);
  if (!mine.length) return [];
  const day = a.date !== todayISO() || mine.some(g => g.date === a.date) ? a.date : mine.map(g => g.date).sort().pop();
  return mine.filter(g => g.date === day);
}
function describe(a) {
  const st = stuById(a.studentId); const s = subjById(clsById(pending.classId), pending.subjectId);
  const who = st ? fullName(st) : (a.candidates.length > 1 ? 'Wer? ' + a.candidates.map(id => fullName(stuById(id))).join(' oder ') : '?');
  let what = '';
  if (a.type === 'grade') what = a.absent ? (a.excused ? 'fehlt entschuldigt (zählt nicht)' : `fehlt unentschuldigt: 6 in ${catName(s, a.cat)}`) : `${catName(s, a.cat)}: ${a.label}`;
  if (a.type === 'note') what = kindOf(a.kind).name + ': ' + a.text;
  if (a.type === 'excuse') { const t = st ? excuseTargets(a) : []; what = t.length ? `entschuldigt: ${t.length === 1 ? 'die Fehl-6' : t.length + ' Fehl-6'} vom ${fmtDate(t[0].date)} ${t.length === 1 ? 'zählt' : 'zählen'} nicht mehr` : 'entschuldigt – keine offene Fehl-6 gefunden'; }
  return { who, what };
}
function spokenSummary() {
  if (!pending.actions.length) return 'Ich habe nichts erkannt.';
  const c = clsById(pending.classId), s = subjById(c, pending.subjectId);
  return `${c.name}, ${s.name}. ` + pending.actions.map(a => { const d = describe(a); return `${d.who}, ${d.what.replace(/(\d)\+/g, '$1 plus').replace(/(\d)-(?!\d)/g, '$1 minus').replace(/(\d)-(\d)/g, '$1 bis $2').replace(/Fehl-6/g, 'Fehlstunden')}`; }).join('. ') + '.';
}
function commit() {
  let n = 0;
  for (const a of pending.actions) {
    if (!a.studentId) continue;
    if (a.type === 'grade') db.grades.push({ id: uid(), studentId: a.studentId, classId: pending.classId, subjectId: pending.subjectId, cat: a.cat, value: a.value, label: a.label, kind: '', date: a.date, src: 'voice', absent: !!a.absent, excused: !!a.excused });
    if (a.type === 'note') db.notes.push({ id: uid(), studentId: a.studentId, classId: pending.classId, subjectId: pending.subjectId, date: a.date, text: a.text, kind: a.kind || guessNoteKind(a.text) });
    if (a.type === 'excuse') excuseTargets(a).forEach(excuseGrade);
    n++;
  }
  if (pending.classId) select(pending.classId, pending.subjectId);
  save(); pending = null; return n;
}

function renderVoice() {
  const c = cls(), s = subj();
  const otherClass = db.classes.find(x => x.id !== c.id);
  $('#view').innerHTML = `
    <div class="card"><div class="micwrap">
      <div class="status" id="vs">${SR ? 'Tippen und sprechen' : 'Spracherkennung wird von diesem Browser nicht unterstützt – nutze das Mikrofon der Tastatur im Feld unten.'}</div>
      <button class="bigmic ${recording ? 'rec' : ''}" id="mic" ${SR ? '' : 'disabled'} aria-label="Aufnahme starten">🎙️</button>
      <div class="transcript" id="tr">${esc(finalText)}</div>
      <div class="row" style="width:100%"><input type="text" id="ti" class="grow" placeholder="…oder hier tippen / diktieren"><button class="btn" id="tp">Auswerten</button></div>
      <button class="btn" id="drive">🚗 Auto-Modus (freihändig)</button>
    </div></div>
    ${planBanner()}
    <div id="pv"></div>
    <div class="card help"><h2>So sprichst du</h2>
      <p>Gerade gewählt: <b>${esc(label(c, s))}</b>${planHint()}. Klasse und/oder Fach kannst du am Satzanfang nennen – dann wird automatisch umgeschaltet.</p>
      <ul>
        <li><code>${esc(otherClass ? otherClass.name : '8a')} ${esc(graded(otherClass || c)[0]?.name || 'Deutsch')} mündlich: Max zwei plus, Lisa eins minus</code></li>
        <li><code>Technik: Max Test 3-</code> – ein Fach, das es nur in einer Klasse gibt, reicht als Angabe</li>
        <li><code>Sophie Test 3-</code> · <code>Emre Referat zwei bis drei</code></li>
        <li><code>Ben fehlt</code> / <code>Ben fehlt Lernverhalten</code> → 6 (in der genannten oder zuletzt benutzten Kategorie, in der Vorschau änderbar) · <code>Ben fehlt entschuldigt</code> → / · später <code>Ben entschuldigt</code> → die 6 zählt nicht mehr</li>
        <li><code>Mia Hausaufgaben vergessen</code> · <code>Tim Notiz hat toll präsentiert</code></li>
      </ul>
      <p class="muted">Nennst du nur die Klasse, nimmt die App das gleiche Fach wie zuletzt (falls es das dort gibt). Ohne Kategorie-Stichwort wird die zuletzt genutzte Kategorie des Fachs verwendet. Vor dem Speichern siehst/hörst du immer eine Zusammenfassung. Die Fehlzeit selbst trägst du wie gewohnt in EduPage ein.</p>
    </div>`;
  $('#mic').onclick = toggleRec;
  $('#tp').onclick = () => { finalText = $('#ti').value; handleText(finalText); };
  $('#ti').onkeydown = e => { if (e.key === 'Enter') $('#tp').click(); };
  $('#drive').onclick = startDrive;
  renderPreview();
}
async function toggleRec() {
  if (recording) { stopListening(); return; }
  recording = true; finalText = ''; pending = null; renderVoice(); $('#vs').textContent = 'Ich höre zu … (zum Beenden nochmal tippen)';
  try {
    const t = await listenOnce({ onInterim: x => { const el = $('#tr'); if (el) el.textContent = x; } });
    recording = false; finalText = t; handleText(t);
  } catch (e) { recording = false; renderVoice(); toast(micError(e)); }
}
function micError(e) {
  if (e.message === 'not-allowed' || e.message === 'service-not-allowed') return 'Mikrofon/Spracherkennung nicht erlaubt. iPhone: Einstellungen → Safari → Mikrofon, und Siri & Diktieren aktivieren.';
  if (e.message === 'network') return 'Spracherkennung braucht eine Internetverbindung.';
  return 'Spracherkennung: ' + e.message;
}
function handleText(t) { pending = parseText(t); if (view === 'voice') renderVoice(); }
function renderPreview() {
  const box = $('#pv'); if (!box || !pending) return;
  const c = clsById(pending.classId), s = c && subjById(c, pending.subjectId);
  box.innerHTML = `<div class="card"><h2>Vorschau${c ? ' · ' + esc(label(c, s)) : ''}${pending.date !== todayISO() ? ' · ' + fmtDate(pending.date) : ''}</h2>
    ${c && graded(c).length > 1 ? `<div class="row" style="margin-bottom:8px"><span class="muted">Fach:</span><select id="psub">${graded(c).map(x => `<option value="${x.id}" ${x.id === pending.subjectId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>` : ''}
    ${pending.warnings.map(w => `<div class="warn">⚠️ ${esc(w)}</div>`).join('')}
    ${pending.actions.map((a, i) => { const d = describe(a); return `<div class="action ${a.studentId ? '' : 'need'}"><div class="what">
      ${a.studentId ? `<b>${esc(d.who)}</b>` : `<select data-pick="${i}"><option value="">Schüler wählen…</option>${(a.candidates.length ? a.candidates : (s ? courseStudents(c, s) : studentsOf(pending.classId)).map(x => x.id)).map(id => `<option value="${id}">${esc(fullName(stuById(id)))}</option>`).join('')}</select>`}
      <div>${esc(d.what)}</div>${a.type === 'note' ? `<select data-pk="${i}" style="margin-top:4px">${NOTE_KINDS.map(k => `<option value="${k.id}" ${k.id === a.kind ? 'selected' : ''}>${k.icon} ${k.name}</option>`).join('')}</select>` : ''}${a.type === 'grade' && s ? `<select data-pc="${i}" style="margin-top:4px">${leafCats(s).map(k => `<option value="${k.id}" ${k.id === a.cat ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select>` : ''}</div><button class="btn small danger" data-drop="${i}">✕</button></div>`; }).join('')}
    ${pending.actions.length ? `<div class="row"><button class="btn primary grow" id="ok">Alle speichern</button><button class="btn" id="no">Verwerfen</button></div>` : ''}</div>`;
  const ps = $('#psub', box); if (ps) ps.onchange = () => {
    const ns = subjById(c, ps.value), os = subjById(c, pending.subjectId);
    // Kategorien über den Namen zuordnen
    pending.actions.forEach(a => { if (a.type === 'grade') { const nm = catName(os, a.cat); a.cat = (leafCats(ns).find(k => k.name === nm) || leafCats(ns)[0]).id; } });
    pending.subjectId = ns.id; renderPreview();
  };
  $$('[data-pick]', box).forEach(x => x.onchange = () => { pending.actions[+x.dataset.pick].studentId = x.value || null; renderPreview(); });
  $$('[data-pc]', box).forEach(x => x.onchange = () => { pending.actions[+x.dataset.pc].cat = x.value; renderPreview(); });
  $$('[data-pk]', box).forEach(x => x.onchange = () => { pending.actions[+x.dataset.pk].kind = x.value; renderPreview(); });
  $$('[data-drop]', box).forEach(b => b.onclick = () => { pending.actions.splice(+b.dataset.drop, 1); renderPreview(); });
  const ok = $('#ok', box); if (ok) ok.onclick = () => {
    if (pending.actions.some(a => !a.studentId) && !confirm('Einträge ohne Schüler werden übersprungen. Fortfahren?')) return;
    const n = commit(); finalText = ''; toast(n + (n === 1 ? ' Eintrag' : ' Einträge') + ' gespeichert'); render();
  };
  const no = $('#no', box); if (no) no.onclick = () => { pending = null; finalText = ''; render(); };
}

// Auto-Modus: großer Knopf, Sprachausgabe, Bestätigung per „Ja/Nein“
let driving = false;
function startDrive() {
  if (!SR) { toast('Spracherkennung nicht verfügbar.'); return; }
  driving = true; autoPick();
  // iPhone/Safari: Sprachausgabe muss einmal durch ein Antippen freigeschaltet werden
  try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
  const d = document.createElement('div'); d.className = 'drive'; d.id = 'drv';
  d.innerHTML = `<div class="status" id="ds">Tippe auf den Knopf und sprich</div>
    <button class="bigmic" id="dm">🎙️</button><div class="say" id="dt">${cls() ? 'Gewählt: ' + esc(label(cls(), subj())) + planHint() : 'Noch keine Klasse angelegt'}<br><small>Andere Klasse/Fach einfach am Anfang sagen</small></div>
    <button class="btn" id="dx" style="background:#222;color:#fff;border-color:#444">Auto-Modus beenden</button>`;
  document.body.appendChild(d);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { d._lock = l; }).catch(() => {}); } catch (e) {}
  $('#dx').onclick = () => { driving = false; stopListening(); window.speechSynthesis && speechSynthesis.cancel(); if (d._lock) d._lock.release(); d.remove(); render(); };
  $('#dm').onclick = () => { if (rec) { stopListening(); return; } driveCycle(); };
}
async function driveCycle() {
  const st = $('#ds'), tx = $('#dt'), mic = $('#dm');
  const set = (s, t, on) => { if (!driving) return; st.textContent = s; if (t != null) tx.textContent = t; mic.classList.toggle('rec', !!on); };
  try {
    set('Ich höre zu …', '', true);
    const t = await listenOnce({ onInterim: x => { if (driving) tx.textContent = x; } });
    if (!driving) return;
    if (!t) { set('Nichts gehört. Nochmal tippen.', '', false); return; }
    pending = parseText(t);
    const valid = pending.actions.filter(a => a.studentId);
    const unclear = pending.actions.length - valid.length;
    if (!valid.length) { set('Nicht verstanden', t, false); await speak((pending.warnings[0] || 'Ich habe keinen Eintrag erkannt.') + ' Bitte nochmal.'); return; }
    pending.actions = valid;
    const sum = spokenSummary();
    set('Richtig? Sag „Ja“ oder „Nein“', sum + (unclear ? ` (${unclear} unklar, übersprungen)` : ''), false);
    await speak(sum + (unclear ? ` ${unclear} Eintrag unklar.` : '') + ' Speichern?');
    if (!driving) return;
    if (!db.settings.handsfree) { set('Bitte am Bildschirm bestätigen', null, false); showDriveConfirm(); return; }
    for (let tries = 0; tries < 2; tries++) {
      set('Ja oder Nein?', null, true);
      const ans = P.parseConfirm(await listenOnce({ continuous: false }));
      if (!driving) return;
      if (ans === 'yes') { const n = commit(); set(`✓ ${n} gespeichert`, '', false); await speak('Gespeichert.'); return; }
      if (ans === 'no') { pending = null; set('Verworfen', '', false); await speak('Verworfen.'); return; }
      if (ans === 'again') { pending = null; return driveCycle(); }
      await speak('Bitte Ja oder Nein.');
    }
    set('Nicht bestätigt – nichts gespeichert', null, false); pending = null; await speak('Nichts gespeichert.');
  } catch (e) { set(micError(e), '', false); }
}
function showDriveConfirm() {
  const tx = $('#dt');
  const r = document.createElement('div'); r.className = 'row'; r.style.justifyContent = 'center';
  r.innerHTML = '<button class="btn primary" style="font-size:22px;padding:16px 30px">✓ Ja</button><button class="btn" style="font-size:22px;padding:16px 30px;background:#222;color:#fff">✗ Nein</button>';
  tx.after(r);
  r.children[0].onclick = () => { const n = commit(); r.remove(); $('#ds').textContent = `✓ ${n} gespeichert`; };
  r.children[1].onclick = () => { pending = null; r.remove(); $('#ds').textContent = 'Verworfen'; };
}

// ---------- Mehr / Einstellungen ----------
function renderMore() {
  const s = db.settings, c = cls();
  $('#view').innerHTML = `
    <div class="card"><h2>Einstellungen</h2>
      <div class="row"><span class="grow">Tendenz (+/−) zählt</span><select id="ten">${[0.25, 0.3, 0.33].map(v => `<option value="${v}" ${s.tendency == v ? 'selected' : ''}>± ${String(v).replace('.', ',')} (2+ = ${String(2 - v).replace('.', ',')})</option>`).join('')}</select></div>
      <label class="row" style="margin-top:10px"><input type="checkbox" id="spk" ${s.speak ? 'checked' : ''}> <span class="grow">Zusammenfassung vorlesen</span></label>
      <label class="row" style="margin-top:6px"><input type="checkbox" id="hf" ${s.handsfree ? 'checked' : ''}> <span class="grow">Auto-Modus: per „Ja“/„Nein“ bestätigen (sonst per Tippen)</span></label>
    </div>
    <div class="card"><h2>Elternbriefe</h2>
      <p class="muted" style="margin-top:-6px">Steht im Briefkopf und unter dem Brief. Bleibt nur auf diesem Gerät.</p>
      <div class="row"><input type="text" id="lteach" class="grow" placeholder="Ihr Name (z. B. Herr Muster)" value="${esc(s.teacherName || '')}"></div>
      <div class="row" style="margin-top:6px"><input type="text" id="lschool" class="grow" placeholder="Schule (z. B. Gesamtschule …)" value="${esc(s.school || '')}"><input type="text" id="lplace" style="width:130px" placeholder="Ort" value="${esc(s.place || '')}"></div>
      <div class="row" style="margin-top:6px"><input type="text" id="laddr" class="grow" placeholder="Adresse der Schule (Straße, PLZ Ort)" value="${esc(s.address || '')}"></div>
    </div>
    <div class="card"><h2>Übersicht</h2>
      <p class="muted">${db.classes.length} Klassen · ${db.classes.reduce((a, x) => a + x.subjects.length, 0)} Kurse · ${db.students.length} Schüler · ${db.grades.length} Noten</p>
      ${c ? `<div class="row"><button class="btn" id="csv">Notenliste ${esc(label(c, subj()))} (CSV)</button><button class="btn" id="csvall">Alle Fächer der ${esc(c.name)} (CSV)</button></div>` : ''}
    </div>
    <div class="card"><h2>Einrichtungslink einfügen</h2>
      <p class="muted">Für Klassen, Kurse, Stundenplan (und ggf. Schülerlisten) aus einem Link. Noten bleiben erhalten.</p>
      ${setupPasteHTML()}
    </div>
    <div class="card"><h2>Datensicherung</h2>
      <p class="muted">Die Daten liegen nur in diesem Browser auf diesem Gerät. Bitte regelmäßig ein Backup exportieren (z. B. in die Dateien-App/iCloud). Safari-Verlauf & Websitedaten löschen = Noten weg!</p>
      <div class="row"><button class="btn" id="bx">Backup exportieren</button><label class="btn">Backup einspielen …<input type="file" id="bm" accept=".json,application/json" hidden></label></div>
    </div>
    <div class="card"><h2>Sonstiges</h2>
      <div class="row"><button class="btn" id="demo">Beispieldaten laden</button><button class="btn danger" id="wipe">Alle Daten löschen</button></div>
      <p class="muted" style="margin-top:10px">iPhone: In Safari auf „Teilen“ → „Zum Home-Bildschirm“ tippen, dann startet das Notenbuch wie eine App.</p>
    </div>`;
  bindSetupPaste();
  $('#ten').onchange = e => { s.tendency = +e.target.value; save(); };
  $('#spk').onchange = e => { s.speak = e.target.checked; save(); };
  $('#lteach').onchange = e => { s.teacherName = e.target.value.trim(); save(); };
  $('#lschool').onchange = e => { s.school = e.target.value.trim(); save(); };
  $('#lplace').onchange = e => { s.place = e.target.value.trim(); save(); };
  $('#laddr').onchange = e => { s.address = e.target.value.trim(); save(); };
  $('#hf').onchange = e => { s.handsfree = e.target.checked; save(); };
  $('#bx').onclick = () => download(`notenbuch-backup-${todayISO()}.json`, JSON.stringify(db, null, 1), 'application/json');
  $('#bm').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result); if (!d.classes || !d.students) throw new Error('Kein Notenbuch-Backup'); if (!confirm('Aktuelle Daten durch das Backup ersetzen?')) return; db = migrate(d); save(); toast('Backup eingespielt'); render(); } catch (err) { toast('Fehler: ' + err.message); } };
    r.readAsText(f);
  };
  if (c) { $('#csv').onclick = () => exportCSV(c, subj()); $('#csvall').onclick = () => exportClassCSV(c); }
  $('#demo').onclick = loadDemo;
  $('#wipe').onclick = () => { if (confirm('Wirklich ALLE Klassen, Schüler und Noten löschen?') && confirm('Sicher? Das kann nicht rückgängig gemacht werden.')) { db = blank(); save(); render(); } };
}
function download(name, content, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const csvJoin = rows => '﻿' + rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
function exportCSV(c, s) {
  if (!s) return;
  const head = ['Nachname', 'Vorname', ...leafCats(s).map(k => 'Noten ' + k.name), ...s.cats.map(k => 'Ø ' + k.name), 'Ø 1. Hj', 'Ø 2. Hj', 'Endnote', 'Endnote (Zeichen)'];
  const rows = courseStudents(c, s).map(st => {
    const a = averages(st.id, s);
    return [st.last, st.first, ...leafCats(s).map(k => db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id && g.cat === k.id).sort((x, y) => x.date.localeCompare(y.date)).map(g => g.label).join(' ')),
      ...s.cats.map(k => fmtNum(a.per[k.id])), fmtNum(a.h1), fmtNum(a.h2), fmtNum(a.total), gradeSym(a.total)];
  });
  download(`noten-${c.name}-${s.name}-${todayISO()}.csv`, csvJoin([head, ...rows]), 'text/csv');
}
function exportClassCSV(c) {
  const head = ['Nachname', 'Vorname', ...graded(c).map(s => 'Ø ' + s.name)];
  const rows = studentsOf(c.id).map(st => [st.last, st.first, ...graded(c).map(s => s.members && !s.members.includes(st.id) ? '' : fmtNum(averages(st.id, s).total))]);
  download(`noten-${c.name}-alle-faecher-${todayISO()}.csv`, csvJoin([head, ...rows]), 'text/csv');
}
function loadDemo() {
  if (db.classes.length && !confirm('Beispielklassen zusätzlich anlegen?')) return;
  const t = todayISO();
  const mk = (name, subjects, names) => {
    const c = { id: uid(), name, subjects: subjects.map(newSubject) }; db.classes.push(c);
    names.forEach(([f, l], i) => {
      const st = { id: uid(), classId: c.id, first: f, last: l }; db.students.push(st);
      c.subjects.forEach((s, si) => {
        const base = 1.5 + ((i + si * 2) % 5) * 0.7;
        const lv = leafCats(s);
        [[0, -20], [1, -14], [1, -6], [0, -3]].forEach(([ci, d], j) => { const cat = lv[ci % lv.length].id;
          const n = Math.min(6, Math.max(1, Math.round(base + ((i + j) % 3 - 1) * 0.6))); const mod = ['', '+', '-'][(i + j) % 3];
          db.grades.push({ id: uid(), studentId: st.id, classId: c.id, subjectId: s.id, cat, value: P.gradeValue(n, mod, db.settings.tendency), label: n + mod, kind: '', date: shift(t, d - si), src: 'manual' });
        });
      });
    });
    return c;
  };
  const c = mk('7b', ['Mathe', 'Physik'], [['Max', 'Müller'], ['Lisa', 'Schmidt'], ['Ben', 'Yılmaz'], ['Sophie', 'Wagner'], ['Emre', 'Kaya'], ['Mia', 'Becker'], ['Jonas', 'Hoffmann'], ['Lea', 'Schneider'], ['Noah', 'Fischer'], ['Emma', 'Weber']]);
  mk('9a', ['Mathe', 'Deutsch', 'Englisch'], [['Leon', 'Schulz'], ['Hannah', 'Koch'], ['Paul', 'Richter'], ['Lina', 'Klein'], ['Finn', 'Wolf'], ['Ella', 'Neumann'], ['Elias', 'Schwarz'], ['Clara', 'Zimmermann']]);
  select(c.id, c.subjects[0].id); view = 'grades'; render();
}

// ---------- Start ----------
checkSetupLink();
if (!cls() && db.classes[0]) select(db.classes[0].id, graded(db.classes[0])[0]?.id || null);
if (db.timetable.length) view = 'plan'; // mit Stundenplan startet die App im Plan
save(); // speichert ggf. umgewandelte Daten aus älteren Versionen
render();
if (window.speechSynthesis) speechSynthesis.getVoices();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
