/* Notenbuch – Lehrer-Notenverwaltung mit Spracheingabe.
 * Aufbau: Klasse (mit Schülerliste) → beliebig viele Fächer (je eigene Gewichtung) → Noten.
 * Fehlzeiten werden bewusst NICHT geführt – die laufen über EduPage.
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

const DEFAULT_CATS = () => [
  { id: 'schriftlich', name: 'Schriftlich', weight: 50, keywords: ['klassenarbeit', 'ka', 'arbeit', 'test', 'lzk', 'lernzielkontrolle', 'klausur'] },
  { id: 'muendlich', name: 'Mündlich', weight: 50, keywords: ['mitarbeit', 'referat', 'abfrage', 'vortrag', 'praesentation', 'mdl'] },
];
// Übliche Kürzel/Synonyme, damit das Diktat Fächer auch so erkennt (pro Fach änderbar)
const SUBJECT_ALIASES = {
  mathe: ['mathematik'], erdkunde: ['ek', 'geographie', 'geografie'], wirtschaft: ['wahlpflicht', 'wp'], technik: ['tc'],
  physik: ['ph'], chemie: ['ch'], biologie: ['bio'], bio: ['biologie'], geschichte: ['ge'], politik: ['pk', 'sowi'],
  informatik: ['if', 'info'], religion: ['reli'], sport: ['sp'], kunst: ['ku'], musik: ['mu'], gesellschaftslehre: ['gl'],
};
const newSubject = (name, aliases) => ({ id: uid(), name: name.trim(), aliases: aliases || (SUBJECT_ALIASES[P.fold(name)] || []).slice(), cats: DEFAULT_CATS() });
// Klingelzeiten (in „Plan“ änderbar)
const DEFAULT_PERIODS = () => [['08:10', '08:55'], ['09:00', '09:45'], ['10:05', '10:50'], ['10:55', '11:40'], ['12:00', '12:45'], ['12:45', '13:30'],
  ['13:30', '14:15', 'Mittag'], ['14:15', '15:00']].map(([start, end, label], i) => ({ n: i + 1, start, end, label: label || '' }));

// ---------- Datenhaltung ----------
function blank() {
  return { version: 2, classes: [], students: [], grades: [], notes: [], timetable: [],
    settings: { currentClass: null, currentSubject: null, tendency: 0.25, speak: true, handsfree: true, periods: DEFAULT_PERIODS(), lastCat: {} } };
}
function migrate(d) {
  d = Object.assign(blank(), d); d.settings = Object.assign(blank().settings, d.settings);
  if ((d.version || 1) < 2) {
    for (const c of d.classes) {
      if (!c.subjects) {
        const s = { id: uid(), name: c.subject || 'Fach', aliases: [], cats: c.cats || DEFAULT_CATS() };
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
  if (!Array.isArray(d.timetable)) d.timetable = [];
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
const stuById = id => db.students.find(s => s.id === id);
const fullName = s => s ? `${s.first} ${s.last}`.trim() : '?';
const gradeClass = v => 'c' + Math.min(6, Math.max(1, Math.round(v)));
const catName = (s, id) => ((s && s.cats.find(k => k.id === id)) || { name: id }).name;
const label = (c, s) => `${c.name}${c.own ? ' ★' : ''}${s ? ' · ' + s.name : ''}`;
function select(cid, sid) { db.settings.currentClass = cid; db.settings.currentSubject = sid; save(); }

function averages(sid, s) {
  const gs = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id);
  const per = {}; let sw = 0, sum = 0;
  for (const cat of s.cats) {
    const vals = gs.filter(g => g.cat === cat.id).map(g => g.value);
    per[cat.id] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    if (per[cat.id] != null && cat.weight > 0) { sw += cat.weight; sum += per[cat.id] * cat.weight; }
  }
  return { per, total: sw ? sum / sw : null, count: gs.length };
}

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
  const c = { id: uid(), name: name.trim(), subjects: subs.split(',').map(x => x.trim()).filter(Boolean).map(newSubject) };
  if (!c.subjects.length) c.subjects.push(newSubject('Fach'));
  db.classes.push(c); select(c.id, c.subjects[0].id); view = 'students'; render();
}
function addSubject(c) {
  if (!c) return;
  const name = prompt(`Neues Fach für ${c.name}:`);
  if (!name || !name.trim()) { renderClassSel(); return; }
  if (c.subjects.some(s => P.fold(s.name) === P.fold(name))) { toast('Das Fach gibt es in der ' + c.name + ' schon.'); renderClassSel(); return; }
  // Gewichtung vom gleichnamigen Fach einer anderen Klasse übernehmen, falls vorhanden
  const twin = db.classes.flatMap(x => x.subjects).find(s => P.fold(s.name) === P.fold(name));
  const s = newSubject(name); if (twin) { s.cats = JSON.parse(JSON.stringify(twin.cats)); s.aliases = (twin.aliases || []).slice(); }
  c.subjects.push(s); select(c.id, s.id); save(); render(); toast(`${s.name} zur ${c.name} hinzugefügt`);
}

function render() {
  renderClassSel();
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.v === view));
  const v = $('#view');
  if (!cls() && view !== 'more' && view !== 'plan') {
    v.innerHTML = `<div class="card empty"><p style="font-size:40px;margin:0">📒</p><h2>Willkommen im Notenbuch</h2>
      <p>Lege deine erste Klasse mit ihren Fächern an – oder lade Beispieldaten zum Ausprobieren.</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="nc">＋ Klasse anlegen</button><button class="btn" id="gplan">📅 Mit Stundenplan starten</button><button class="btn" id="demo">Beispieldaten laden</button></div>
      <p class="muted" style="margin-top:16px">Alle Daten bleiben ausschließlich auf diesem Gerät.</p></div>`;
    $('#nc').onclick = newClass; $('#demo').onclick = loadDemo; $('#gplan').onclick = () => { view = 'plan'; render(); }; return;
  }
  if (!subj() && !['more', 'students', 'plan'].includes(view)) view = 'students';
  ({ grades: renderGrades, plan: renderPlan, voice: renderVoice, students: renderStudents, more: renderMore })[view]();
}

// ---------- Noten ----------
let gradeSort = 'name';
function renderGrades() {
  const c = cls(), s = subj(); const list = studentsOf(c.id);
  if (!list.length) { $('#view').innerHTML = `<div class="card empty">Noch keine Schüler in der ${esc(c.name)}.<br><br><button class="btn primary" id="gostu">Schüler hinzufügen</button></div>`; $('#gostu').onclick = () => { view = 'students'; render(); }; return; }
  const rows = list.map(st => ({ st, a: averages(st.id, s) }));
  if (gradeSort === 'avg') rows.sort((x, y) => (x.a.total ?? 9) - (y.a.total ?? 9));
  const withAvg = rows.filter(r => r.a.total != null);
  const cavg = withAvg.length ? withAvg.reduce((a, r) => a + r.a.total, 0) / withAvg.length : null;
  $('#view').innerHTML = `
    ${graded(c).length > 1 ? `<div class="tabs">${graded(c).map(x => `<button data-sub="${x.id}" class="${x.id === s.id ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
    <div class="card"><div class="row"><div class="grow"><h2 style="margin:0">${esc(label(c, s))}</h2>
      <span class="muted">${list.length} Schüler · Schnitt ${fmtNum(cavg)} · ${s.cats.map(k => esc(k.name) + ' ' + k.weight + ' %').join(' / ')}</span></div>
      <div class="tabs" style="margin:0"><button data-s="name" class="${gradeSort === 'name' ? 'on' : ''}">A–Z</button><button data-s="avg" class="${gradeSort === 'avg' ? 'on' : ''}">Ø</button></div></div></div>
    <div class="card" style="padding:4px 12px"><ul class="list">${rows.map(({ st, a }) => {
      const gs = db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id).sort((x, y) => x.date.localeCompare(y.date)).slice(-10);
      return `<li class="stu" data-id="${st.id}"><div class="grow"><div class="name">${esc(st.last)}, ${esc(st.first)}</div>
        <div class="chips">${gs.map(g => `<span class="g ${gradeClass(g.value)} ${g.cat === s.cats[0]?.id ? 'cat-s' : ''}" title="${esc(catName(s, g.cat))} ${fmtDate(g.date)}">${esc(g.label)}</span>`).join('') || '<span class="muted">keine Noten</span>'}</div></div>
        <div class="avg"><b>${fmtNum(a.total)}</b><div class="muted">${s.cats.map(k => esc(k.name[0]) + ' ' + fmtNum(a.per[k.id])).join(' · ')}</div></div></li>`;
    }).join('')}</ul></div>
    <p class="muted">Tippe auf einen Namen, um Noten einzutragen. Umrandete Noten = ${esc(s.cats[0]?.name || '')}.</p>`;
  $$('[data-sub]').forEach(b => b.onclick = () => { select(c.id, b.dataset.sub); render(); });
  $$('.tabs button[data-s]').forEach(b => b.onclick = () => { gradeSort = b.dataset.s; render(); });
  $$('.stu').forEach(li => li.onclick = () => openStudent(li.dataset.id));
}

function openStudent(sid) {
  const c = cls(), s = subj(), st = stuById(sid);
  const lastCat = (db.settings.lastCat || {})[s.id];
  let num = null, mod = '', cat = s.cats.some(k => k.id === lastCat) ? lastCat : s.cats[0]?.id;
  const sh = document.createElement('div'); sh.className = 'sheet';
  const draw = () => {
    const a = averages(sid, s);
    const gs = db.grades.filter(g => g.studentId === sid && g.subjectId === s.id).sort((x, y) => y.date.localeCompare(x.date));
    const notes = db.notes.filter(n => n.studentId === sid).sort((x, y) => y.date.localeCompare(x.date));
    const others = graded(c).filter(x => x.id !== s.id).map(x => ({ x, t: averages(sid, x).total })).filter(o => o.t != null);
    sh.innerHTML = `<div class="inner">
      <div class="row"><h2 class="grow" style="margin:0">${esc(fullName(st))} <span class="muted" style="font-weight:400">· ${esc(s.name)}</span></h2><button class="btn small" data-x>Schließen</button></div>
      <p class="muted">Ø ${esc(s.name)} <b>${fmtNum(a.total)}</b> · ${s.cats.map(k => esc(k.name) + ' ' + fmtNum(a.per[k.id])).join(' · ')}
      ${others.length ? '<br>Andere Fächer: ' + others.map(o => esc(o.x.name) + ' ' + fmtNum(o.t)).join(' · ') : ''}</p>
      <div class="tabs">${s.cats.map(k => `<button data-cat="${k.id}" class="${k.id === cat ? 'on' : ''}">${esc(k.name)}</button>`).join('')}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6].map(n => `<button data-n="${n}" class="${num === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="mods"><button data-m="+" class="${mod === '+' ? 'on' : ''}">+</button><button data-m="" class="${mod === '' ? 'on' : ''}">glatt</button><button data-m="-" class="${mod === '-' ? 'on' : ''}">−</button></div>
      <div class="row" style="margin-top:10px"><input type="text" id="gk" class="grow" placeholder="Bezeichnung (optional, z. B. Test Bruchrechnung)"><input type="date" id="gd" value="${todayISO()}"></div>
      <div class="row" style="margin-top:10px"><button class="btn primary grow" id="gs" ${num ? '' : 'disabled'}>Note ${num ? num + mod : ''} speichern</button></div>
      <h3 style="font-size:15px;margin:18px 0 6px">Noten in ${esc(s.name)}</h3>
      ${gs.length ? `<table class="grid">${gs.map(g => `<tr><td><span class="g ${gradeClass(g.value)}">${esc(g.label)}</span></td><td>${esc(catName(s, g.cat))}${g.kind ? ' – ' + esc(g.kind) : ''}${g.src === 'voice' ? ' 🎙️' : ''}</td><td class="muted">${fmtDate(g.date)}</td><td style="text-align:right"><button class="btn small danger" data-del="${g.id}">✕</button></td></tr>`).join('')}</table>` : '<p class="muted">Noch keine Noten.</p>'}
      <h3 style="font-size:15px;margin:18px 0 6px">Bemerkungen</h3>
      ${notes.map(n => { const ns = subjById(c, n.subjectId); return `<div class="row" style="margin-bottom:4px"><span class="muted">${fmtDate(n.date)}${ns ? ' · ' + esc(ns.name) : ''}</span><span class="grow">${esc(n.text)}</span><button class="btn small danger" data-deln="${n.id}">✕</button></div>`; }).join('')}
      <div class="row"><input type="text" id="nt" class="grow" placeholder="Neue Bemerkung"><button class="btn" id="ns">＋</button></div>
    </div>`;
    $('[data-x]', sh).onclick = () => { sh.remove(); render(); };
    $$('[data-cat]', sh).forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(); });
    $$('[data-n]', sh).forEach(b => b.onclick = () => { num = +b.dataset.n; draw(); });
    $$('[data-m]', sh).forEach(b => b.onclick = () => { mod = b.dataset.m; draw(); });
    $('#gs', sh).onclick = () => {
      db.grades.push({ id: uid(), studentId: sid, classId: c.id, subjectId: s.id, cat, value: P.gradeValue(num, mod, db.settings.tendency), label: num + mod, kind: $('#gk', sh).value.trim(), date: $('#gd', sh).value || todayISO(), src: 'manual' });
      db.settings.lastCat = Object.assign({}, db.settings.lastCat, { [s.id]: cat });
      save(); toast(`${num}${mod} für ${st.first} gespeichert`); num = null; mod = ''; draw();
    };
    $$('[data-del]', sh).forEach(b => b.onclick = () => { if (confirm('Note löschen?')) { db.grades = db.grades.filter(g => g.id !== b.dataset.del); save(); draw(); } });
    $$('[data-deln]', sh).forEach(b => b.onclick = () => { db.notes = db.notes.filter(n => n.id !== b.dataset.deln); save(); draw(); });
    $('#ns', sh).onclick = () => { const t = $('#nt', sh).value.trim(); if (!t) return; db.notes.push({ id: uid(), studentId: sid, classId: c.id, subjectId: s.id, date: todayISO(), text: t }); save(); draw(); };
  };
  sh.addEventListener('click', e => { if (e.target === sh) { sh.remove(); render(); } });
  document.body.appendChild(sh); draw();
}

// ---------- Klasse: Schüler, Fächer, Gewichtung ----------
function renderStudents() {
  const c = cls(), s = subj(); const list = studentsOf(c.id);
  $('#view').innerHTML = `
    <div class="card"><h2>Fächer in der ${esc(c.name)}</h2>
      <ul class="list">${c.subjects.map(x => `<li><span class="grow"><span class="name">${esc(x.name)}</span>${x.aliases && x.aliases.length ? ` <span class="muted">(${esc(x.aliases.join(', '))})</span>` : ''}
        <span class="muted">· ${x.plain ? 'nur Stundenplan' : db.grades.filter(g => g.subjectId === x.id).length + ' Noten'}</span></span>
        ${x.plain ? '' : x.id === s?.id ? '<span class="tag ok">gewählt</span>' : `<button class="btn small" data-pick="${x.id}">wählen</button>`}
        <button class="btn small" data-plain="${x.id}" title="Mit Noten / nur im Stundenplan">${x.plain ? '📅' : '📊'}</button>
        <button class="btn small" data-sed="${x.id}">✎</button><button class="btn small danger" data-srm="${x.id}">✕</button></li>`).join('') || '<li class="muted">Noch kein Fach.</li>'}</ul>
      <div class="row" style="margin-top:10px"><button class="btn" id="sadd">＋ Fach hinzufügen</button></div>
      <p class="muted">📊 = mit Noten · 📅 = nur im Stundenplan (z. B. Klassenlehrerstunde) – antippen zum Umschalten.</p>
    </div>
    <div class="card"><h2>Schüler in der ${esc(c.name)} (${list.length})</h2>
      <p class="muted" style="margin-top:-6px">Die Schülerliste gilt für alle Fächer der Klasse.</p>
      <ul class="list">${list.map(st => `<li><span class="grow"><span class="name">${esc(st.last)}, ${esc(st.first)}</span>${st.nick ? ` <span class="muted">„${esc(st.nick)}“</span>` : ''}</span>
        <button class="btn small" data-ed="${st.id}">✎</button><button class="btn small danger" data-rm="${st.id}">✕</button></li>`).join('') || '<li class="muted">Noch keine Schüler.</li>'}</ul>
      <div class="row" style="margin-top:10px"><input type="text" id="sf" class="grow" placeholder="Vorname"><input type="text" id="sl" class="grow" placeholder="Nachname"><button class="btn primary" id="sa">＋</button></div>
    </div>
    <div class="card"><h2>Liste einfügen / importieren</h2>
      <p class="muted">Eine Zeile pro Schüler: <code>Nachname, Vorname</code> oder <code>Nachname;Vorname</code> (z. B. aus EduPage, Excel oder einem TeacherTool-Export kopiert).</p>
      <textarea id="bulk" placeholder="Müller, Max&#10;Schmidt, Lisa"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn" id="bi">Importieren</button><label class="btn">CSV-Datei …<input type="file" id="bf" accept=".csv,.txt" hidden></label></div>
    </div>
    ${s ? `<div class="card"><h2>Gewichtung ${esc(label(c, s))}</h2>
      <table class="grid"><tr><th>Kategorie</th><th>Gewicht %</th><th>Sprach-Stichwörter</th><th></th></tr>
      ${s.cats.map((k, i) => `<tr><td><input type="text" data-cn="${i}" value="${esc(k.name)}" style="width:110px"></td><td><input type="number" data-cw="${i}" value="${k.weight}" style="width:70px"></td><td><input type="text" data-ck="${i}" value="${esc((k.keywords || []).join(', '))}" style="width:100%"></td><td>${s.cats.length > 1 ? `<button class="btn small danger" data-cr="${i}">✕</button>` : ''}</td></tr>`).join('')}</table>
      <div class="row" style="margin-top:10px"><button class="btn" id="ca">＋ Kategorie</button><button class="btn primary" id="csave">Speichern</button><button class="btn" id="ccopy">Auf ${esc(s.name)} in allen Klassen übertragen</button></div>
      <p class="muted">Die Stichwörter erkennt das Diktat, z. B. „Max Test 2“ → Kategorie mit Stichwort „test“.</p>
    </div>` : ''}
    <div class="card"><h2>Klasse</h2>
      <div class="row"><input type="text" id="cn" value="${esc(c.name)}" class="grow" style="min-width:140px"><button class="btn" id="cren">Umbenennen</button><button class="btn danger" id="cdel">Klasse löschen</button></div>
      <div class="row" style="margin-top:10px"><span class="grow">Kürzel für die Wochenübersicht</span><input type="text" id="cshort" value="${esc(c.short || '')}" placeholder="${esc(c.name)}" style="width:110px"></div>
      <label class="row" style="margin-top:10px"><input type="checkbox" id="cown" ${c.own ? 'checked' : ''}> <span class="grow">★ Meine Klasse (Klassenleitung)</span></label>
    </div>`;

  // Fächer
  $('#sadd').onclick = () => addSubject(c);
  $$('[data-pick]').forEach(b => b.onclick = () => { select(c.id, b.dataset.pick); render(); });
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

  // Gewichtung
  if (s) {
    const readCats = () => s.cats.forEach((k, i) => { k.name = $(`[data-cn="${i}"]`).value.trim() || k.name; k.weight = +$(`[data-cw="${i}"]`).value || 0; k.keywords = $(`[data-ck="${i}"]`).value.split(',').map(x => P.fold(x)).filter(Boolean); });
    $('#ca').onclick = () => { readCats(); s.cats.push({ id: uid(), name: 'Neu', weight: 0, keywords: [] }); save(); render(); };
    $$('[data-cr]').forEach(b => b.onclick = () => { const k = s.cats[+b.dataset.cr]; if (db.grades.some(g => g.subjectId === s.id && g.cat === k.id) && !confirm('Es gibt Noten in dieser Kategorie. Trotzdem löschen?')) return; s.cats.splice(+b.dataset.cr, 1); save(); render(); });
    $('#csave').onclick = () => { readCats(); save(); toast('Gewichtung gespeichert'); render(); };
    $('#ccopy').onclick = () => {
      readCats();
      const twins = db.classes.flatMap(x => x.subjects).filter(y => y !== s && P.fold(y.name) === P.fold(s.name));
      if (!twins.length) { save(); toast(`Kein anderes Fach „${s.name}“ gefunden.`); return; }
      if (!confirm(`Gewichtung auf ${twins.length} weitere ${s.name}-Kurse übertragen? (Bestehende Noten bleiben, Kategorien werden über die Namen zugeordnet.)`)) return;
      twins.forEach(t => {
        t.cats = s.cats.map(k => { const old = t.cats.find(o => P.fold(o.name) === P.fold(k.name)); return Object.assign({}, k, { id: old ? old.id : k.id, keywords: k.keywords.slice() }); });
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
  return { c, s };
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
// Format: {classes:[{name,short?,own?,aliases?,subjects:[{name,aliases?,plain?}]}], periods?:[[start,end,bezeichnung?],…], timetable:[[tag,stunde,klasse,fach,ort?],…]}
function checkSetupLink() {
  const m = location.hash.match(/^#setup=(.+)$/); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  let d; try { d = JSON.parse(decodeURIComponent(m[1])); } catch (e) { toast('Einrichtungslink ist beschädigt.'); return; }
  const n = (d.classes || []).reduce((a, c) => a + (c.subjects || []).length, 0);
  if (!confirm(`Einrichtung übernehmen?\n${(d.classes || []).map(c => c.name + ': ' + (c.subjects || []).map(s => s.name).join(', ')).join('\n')}\n\n${n} Kurse${d.timetable ? ' + Stundenplan' : ''}. Vorhandene Noten und Schüler bleiben erhalten.`)) return;
  const ids = {};
  (d.classes || []).forEach(c => (c.subjects || []).forEach(s => { const r = ensureCourse(c.name, s.name, { own: c.own, short: c.short, classAliases: c.aliases, aliases: s.aliases, plain: s.plain }); ids[P.fold(c.name) + '|' + P.fold(s.name)] = r; }));
  if (d.periods) db.settings.periods = d.periods.map((p, i) => ({ n: i + 1, start: p[0], end: p[1], label: p[2] || '' }));
  if (d.timetable) {
    const days = new Set(d.timetable.map(e => e[0]));
    db.timetable = db.timetable.filter(e => !days.has(e.day)); // nur die mitgeschickten Tage ersetzen
    d.timetable.forEach(([day, period, cn, sn, room]) => { const r = ids[P.fold(cn) + '|' + P.fold(sn)] || ensureCourse(cn, sn); db.timetable.push({ day, period, classId: r.c.id, subjectId: r.s.id, room: room || '' }); });
  }
  if (!subj() && db.classes.find(c => graded(c).length)) { const c = db.classes.find(c => graded(c).length); select(c.id, graded(c)[0].id); }
  save(); view = 'plan'; toast('Einrichtung übernommen');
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
  return { classes: db.classes.map(c => Object.assign({}, c, { subjects: graded(c) })), students: db.students, currentClassId: db.settings.currentClass, currentSubjectId: subj()?.id,
    defaultCats: db.settings.lastCat || {}, preferClassIds: timetableNow().order, tendency: db.settings.tendency, today: todayISO() };
}
function parseText(t) {
  const r = P.parse(t, ctx());
  // Fehlzeiten laufen über EduPage
  const att = r.actions.filter(a => a.type === 'att' || a.type === 'excuse');
  if (att.length) r.warnings.push('Fehlzeiten bitte in EduPage eintragen (' + att.map(a => stuById(a.studentId)?.first || '?').join(', ') + ').');
  r.actions = r.actions.filter(a => a.type !== 'att' && a.type !== 'excuse');
  return r;
}
function describe(a) {
  const st = stuById(a.studentId); const s = subjById(clsById(pending.classId), pending.subjectId);
  const who = st ? fullName(st) : (a.candidates.length > 1 ? 'Wer? ' + a.candidates.map(id => fullName(stuById(id))).join(' oder ') : '?');
  let what = '';
  if (a.type === 'grade') what = `${catName(s, a.cat)}: ${a.label}`;
  if (a.type === 'note') what = 'Bemerkung: ' + a.text;
  return { who, what };
}
function spokenSummary() {
  if (!pending.actions.length) return 'Ich habe nichts erkannt.';
  const c = clsById(pending.classId), s = subjById(c, pending.subjectId);
  return `${c.name}, ${s.name}. ` + pending.actions.map(a => { const d = describe(a); return `${d.who}, ${d.what.replace(/(\d)\+/g, '$1 plus').replace(/(\d)-(?!\d)/g, '$1 minus').replace(/(\d)-(\d)/g, '$1 bis $2')}`; }).join('. ') + '.';
}
function commit() {
  let n = 0;
  for (const a of pending.actions) {
    if (!a.studentId) continue;
    if (a.type === 'grade') db.grades.push({ id: uid(), studentId: a.studentId, classId: pending.classId, subjectId: pending.subjectId, cat: a.cat, value: a.value, label: a.label, kind: '', date: a.date, src: 'voice' });
    if (a.type === 'note') db.notes.push({ id: uid(), studentId: a.studentId, classId: pending.classId, subjectId: pending.subjectId, date: a.date, text: a.text });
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
        <li><code>Mia Hausaufgaben vergessen</code> · <code>Tim Notiz hat toll präsentiert</code></li>
      </ul>
      <p class="muted">Nennst du nur die Klasse, nimmt die App das gleiche Fach wie zuletzt (falls es das dort gibt). Ohne Kategorie-Stichwort wird die zuletzt genutzte Kategorie des Fachs verwendet. Vor dem Speichern siehst/hörst du immer eine Zusammenfassung. Fehlzeiten trägst du wie gewohnt in EduPage ein.</p>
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
      ${a.studentId ? `<b>${esc(d.who)}</b>` : `<select data-pick="${i}"><option value="">Schüler wählen…</option>${(a.candidates.length ? a.candidates : studentsOf(pending.classId).map(x => x.id)).map(id => `<option value="${id}">${esc(fullName(stuById(id)))}</option>`).join('')}</select>`}
      <div>${esc(d.what)}</div></div><button class="btn small danger" data-drop="${i}">✕</button></div>`; }).join('')}
    ${pending.actions.length ? `<div class="row"><button class="btn primary grow" id="ok">Alle speichern</button><button class="btn" id="no">Verwerfen</button></div>` : ''}</div>`;
  const ps = $('#psub', box); if (ps) ps.onchange = () => {
    const ns = subjById(c, ps.value), os = subjById(c, pending.subjectId);
    // Kategorien über den Namen zuordnen
    pending.actions.forEach(a => { if (a.type === 'grade') { const nm = catName(os, a.cat); a.cat = (ns.cats.find(k => k.name === nm) || ns.cats[0]).id; } });
    pending.subjectId = ns.id; renderPreview();
  };
  $$('[data-pick]', box).forEach(x => x.onchange = () => { pending.actions[+x.dataset.pick].studentId = x.value || null; renderPreview(); });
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
    <div class="card"><h2>Übersicht</h2>
      <p class="muted">${db.classes.length} Klassen · ${db.classes.reduce((a, x) => a + x.subjects.length, 0)} Kurse · ${db.students.length} Schüler · ${db.grades.length} Noten</p>
      ${c ? `<div class="row"><button class="btn" id="csv">Notenliste ${esc(label(c, subj()))} (CSV)</button><button class="btn" id="csvall">Alle Fächer der ${esc(c.name)} (CSV)</button></div>` : ''}
    </div>
    <div class="card"><h2>Datensicherung</h2>
      <p class="muted">Die Daten liegen nur in diesem Browser auf diesem Gerät. Bitte regelmäßig ein Backup exportieren (z. B. in die Dateien-App/iCloud). Safari-Verlauf & Websitedaten löschen = Noten weg!</p>
      <div class="row"><button class="btn" id="bx">Backup exportieren</button><label class="btn">Backup einspielen …<input type="file" id="bm" accept=".json,application/json" hidden></label></div>
    </div>
    <div class="card"><h2>Sonstiges</h2>
      <div class="row"><button class="btn" id="demo">Beispieldaten laden</button><button class="btn danger" id="wipe">Alle Daten löschen</button></div>
      <p class="muted" style="margin-top:10px">iPhone: In Safari auf „Teilen“ → „Zum Home-Bildschirm“ tippen, dann startet das Notenbuch wie eine App.</p>
    </div>`;
  $('#ten').onchange = e => { s.tendency = +e.target.value; save(); };
  $('#spk').onchange = e => { s.speak = e.target.checked; save(); };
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
  const head = ['Nachname', 'Vorname', ...s.cats.map(k => 'Noten ' + k.name), ...s.cats.map(k => 'Ø ' + k.name), 'Ø gesamt'];
  const rows = studentsOf(c.id).map(st => {
    const a = averages(st.id, s);
    return [st.last, st.first, ...s.cats.map(k => db.grades.filter(g => g.studentId === st.id && g.subjectId === s.id && g.cat === k.id).sort((x, y) => x.date.localeCompare(y.date)).map(g => g.label).join(' ')),
      ...s.cats.map(k => fmtNum(a.per[k.id])), fmtNum(a.total)];
  });
  download(`noten-${c.name}-${s.name}-${todayISO()}.csv`, csvJoin([head, ...rows]), 'text/csv');
}
function exportClassCSV(c) {
  const head = ['Nachname', 'Vorname', ...graded(c).map(s => 'Ø ' + s.name)];
  const rows = studentsOf(c.id).map(st => [st.last, st.first, ...graded(c).map(s => fmtNum(averages(st.id, s).total))]);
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
        [['schriftlich', -20], ['muendlich', -14], ['muendlich', -6], ['schriftlich', -3]].forEach(([cat, d], j) => {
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
