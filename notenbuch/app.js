/* Notenbuch – Lehrer-Notenverwaltung mit Spracheingabe.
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

const DEFAULT_CATS = () => [
  { id: 'schriftlich', name: 'Schriftlich', weight: 50, keywords: ['klassenarbeit', 'ka', 'arbeit', 'test', 'lzk', 'lernzielkontrolle', 'klausur'] },
  { id: 'muendlich', name: 'Mündlich', weight: 50, keywords: ['mitarbeit', 'referat', 'abfrage', 'vortrag', 'praesentation', 'mdl'] },
];

// ---------- Datenhaltung ----------
function blank() {
  return { version: 1, classes: [], students: [], grades: [], attendance: [], notes: [],
    settings: { currentClass: null, tendency: 0.25, speak: true, handsfree: true, edupage: '' } };
}
let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { db = blank(); }
db = Object.assign(blank(), db); db.settings = Object.assign(blank().settings, db.settings);
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Speichern fehlgeschlagen: ' + e.message); } }

const cls = () => db.classes.find(c => c.id === db.settings.currentClass) || null;
const studentsOf = cid => db.students.filter(s => s.classId === cid).sort((a, b) => (a.last + a.first).localeCompare(b.last + b.first, 'de'));
const stuById = id => db.students.find(s => s.id === id);
const fullName = s => s ? `${s.first} ${s.last}`.trim() : '?';
const gradeClass = v => 'c' + Math.min(6, Math.max(1, Math.round(v)));

function averages(sid, c) {
  const gs = db.grades.filter(g => g.studentId === sid && g.classId === c.id);
  const per = {}; let sw = 0, sum = 0;
  for (const cat of c.cats) {
    const vals = gs.filter(g => g.cat === cat.id).map(g => g.value);
    per[cat.id] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    if (per[cat.id] != null && cat.weight > 0) { sw += cat.weight; sum += per[cat.id] * cat.weight; }
  }
  return { per, total: sw ? sum / sw : null, count: gs.length };
}

function absences(sid, cid) {
  const a = db.attendance.filter(x => x.studentId === sid && x.classId === cid);
  return { absent: a.filter(x => x.status === 'absent').length, unexcused: a.filter(x => x.status === 'absent' && !x.excused).length, late: a.filter(x => x.status === 'late').length };
}

// ---------- UI-Grundgerüst ----------
let view = 'grades';
function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
function renderClassSel() {
  const sel = $('#classSel');
  sel.innerHTML = db.classes.map(c => `<option value="${c.id}" ${c.id === db.settings.currentClass ? 'selected' : ''}>${esc(c.name)}${c.subject ? ' · ' + esc(c.subject) : ''}</option>`).join('') +
    '<option value="__new">＋ Neue Klasse …</option>';
  if (!db.classes.length) sel.value = '__new';
}
$('#classSel').addEventListener('change', e => {
  if (e.target.value === '__new') { newClass(); return; }
  db.settings.currentClass = e.target.value; save(); render();
});
$$('#nav button').forEach(b => b.addEventListener('click', () => { view = b.dataset.v; render(); }));

function newClass() {
  const name = prompt('Name der Klasse (z. B. 7b):');
  if (!name) { renderClassSel(); return; }
  const subject = prompt('Fach (optional, z. B. Mathe):') || '';
  const c = { id: uid(), name: name.trim(), subject: subject.trim(), cats: DEFAULT_CATS() };
  db.classes.push(c); db.settings.currentClass = c.id; save(); view = 'students'; render();
}

function render() {
  renderClassSel();
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.v === view));
  const v = $('#view');
  if (!cls() && view !== 'more') {
    v.innerHTML = `<div class="card empty"><p style="font-size:40px;margin:0">📒</p><h2>Willkommen im Notenbuch</h2>
      <p>Lege deine erste Klasse an – oder lade Beispieldaten zum Ausprobieren.</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="nc">＋ Klasse anlegen</button><button class="btn" id="demo">Beispieldaten laden</button></div>
      <p class="muted" style="margin-top:16px">Alle Daten bleiben ausschließlich auf diesem Gerät.</p></div>`;
    $('#nc').onclick = newClass; $('#demo').onclick = loadDemo; return;
  }
  ({ grades: renderGrades, attendance: renderAttendance, voice: renderVoice, students: renderStudents, more: renderMore })[view]();
}

// ---------- Noten ----------
let gradeSort = 'name';
function renderGrades() {
  const c = cls(); const list = studentsOf(c.id);
  if (!list.length) { $('#view').innerHTML = `<div class="card empty">Noch keine Schüler in ${esc(c.name)}.<br><br><button class="btn primary" onclick="view='students';render()">Schüler hinzufügen</button></div>`; return; }
  const rows = list.map(s => ({ s, a: averages(s.id, c), ab: absences(s.id, c.id) }));
  if (gradeSort === 'avg') rows.sort((x, y) => (x.a.total ?? 9) - (y.a.total ?? 9));
  const classAvg = rows.filter(r => r.a.total != null);
  const cavg = classAvg.length ? classAvg.reduce((a, r) => a + r.a.total, 0) / classAvg.length : null;
  $('#view').innerHTML = `
    <div class="card"><div class="row"><div class="grow"><h2 style="margin:0">${esc(c.name)}${c.subject ? ' · ' + esc(c.subject) : ''}</h2>
      <span class="muted">${list.length} Schüler · Klassenschnitt ${fmtNum(cavg)} · ${c.cats.map(k => esc(k.name) + ' ' + k.weight + ' %').join(' / ')}</span></div>
      <div class="tabs" style="margin:0"><button data-s="name" class="${gradeSort === 'name' ? 'on' : ''}">A–Z</button><button data-s="avg" class="${gradeSort === 'avg' ? 'on' : ''}">Ø</button></div></div></div>
    <div class="card" style="padding:4px 12px"><ul class="list">${rows.map(({ s, a, ab }) => {
      const gs = db.grades.filter(g => g.studentId === s.id && g.classId === c.id).sort((x, y) => x.date.localeCompare(y.date)).slice(-10);
      return `<li class="stu" data-id="${s.id}"><div class="grow"><div class="name">${esc(s.last)}, ${esc(s.first)}</div>
        <div class="chips">${gs.map(g => `<span class="g ${gradeClass(g.value)} ${g.cat === c.cats[0]?.id ? 'cat-s' : ''}" title="${esc(catName(c, g.cat))} ${fmtDate(g.date)}">${esc(g.label)}</span>`).join('') || '<span class="muted">keine Noten</span>'}
        ${ab.absent ? `<span class="tag ${ab.unexcused ? 'bad' : ''}">${ab.absent}× gefehlt${ab.unexcused ? ' (' + ab.unexcused + ' unent.)' : ''}</span>` : ''}</div></div>
        <div class="avg"><b>${fmtNum(a.total)}</b><div class="muted">${c.cats.map(k => k.name[0] + ' ' + fmtNum(a.per[k.id])).join(' · ')}</div></div></li>`;
    }).join('')}</ul></div>
    <p class="muted">Tippe auf einen Namen, um Noten einzutragen. Umrandete Noten = ${esc(c.cats[0]?.name || '')}.</p>`;
  $$('.tabs button[data-s]').forEach(b => b.onclick = () => { gradeSort = b.dataset.s; render(); });
  $$('.stu').forEach(li => li.onclick = () => openStudent(li.dataset.id));
}
const catName = (c, id) => (c.cats.find(k => k.id === id) || { name: id }).name;

function openStudent(sid) {
  const c = cls(); const s = stuById(sid);
  let num = null, mod = '', cat = db.settings.lastCat && c.cats.some(k => k.id === db.settings.lastCat) ? db.settings.lastCat : c.cats[0]?.id;
  const sh = document.createElement('div'); sh.className = 'sheet';
  const draw = () => {
    const a = averages(sid, c);
    const gs = db.grades.filter(g => g.studentId === sid && g.classId === c.id).sort((x, y) => y.date.localeCompare(x.date));
    const notes = db.notes.filter(n => n.studentId === sid && n.classId === c.id).sort((x, y) => y.date.localeCompare(x.date));
    const att = db.attendance.filter(x => x.studentId === sid && x.classId === c.id && x.status !== 'present').sort((x, y) => y.date.localeCompare(x.date));
    sh.innerHTML = `<div class="inner">
      <div class="row"><h2 class="grow" style="margin:0">${esc(fullName(s))}</h2><button class="btn small" data-x>Schließen</button></div>
      <p class="muted">Ø gesamt <b>${fmtNum(a.total)}</b> · ${c.cats.map(k => esc(k.name) + ' ' + fmtNum(a.per[k.id])).join(' · ')}</p>
      <div class="tabs">${c.cats.map(k => `<button data-cat="${k.id}" class="${k.id === cat ? 'on' : ''}">${esc(k.name)}</button>`).join('')}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6].map(n => `<button data-n="${n}" class="${num === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="mods"><button data-m="+" class="${mod === '+' ? 'on' : ''}">+</button><button data-m="" class="${mod === '' ? 'on' : ''}">glatt</button><button data-m="-" class="${mod === '-' ? 'on' : ''}">−</button></div>
      <div class="row" style="margin-top:10px"><input type="text" id="gk" class="grow" placeholder="Bezeichnung (optional, z. B. Test Bruchrechnung)"><input type="date" id="gd" value="${todayISO()}"></div>
      <div class="row" style="margin-top:10px"><button class="btn primary grow" id="gs" ${num ? '' : 'disabled'}>Note ${num ? num + mod : ''} speichern</button></div>
      <h3 style="font-size:15px;margin:18px 0 6px">Noten</h3>
      ${gs.length ? `<table class="grid">${gs.map(g => `<tr><td><span class="g ${gradeClass(g.value)}">${esc(g.label)}</span></td><td>${esc(catName(c, g.cat))}${g.kind ? ' – ' + esc(g.kind) : ''}${g.src === 'voice' ? ' 🎙️' : ''}</td><td class="muted">${fmtDate(g.date)}</td><td style="text-align:right"><button class="btn small danger" data-del="${g.id}">✕</button></td></tr>`).join('')}</table>` : '<p class="muted">Noch keine Noten.</p>'}
      ${att.length ? `<h3 style="font-size:15px;margin:18px 0 6px">Fehlzeiten</h3><table class="grid">${att.map(x => `<tr><td>${fmtDate(x.date)}</td><td>${x.status === 'absent' ? 'gefehlt' : 'verspätet' + (x.minutes ? ' ' + x.minutes + ' min' : '')}</td><td>${x.excused ? '<span class="tag ok">entschuldigt</span>' : '<span class="tag bad">offen</span>'}</td></tr>`).join('')}</table>` : ''}
      <h3 style="font-size:15px;margin:18px 0 6px">Bemerkungen</h3>
      ${notes.map(n => `<div class="row" style="margin-bottom:4px"><span class="muted">${fmtDate(n.date)}</span><span class="grow">${esc(n.text)}</span><button class="btn small danger" data-deln="${n.id}">✕</button></div>`).join('')}
      <div class="row"><input type="text" id="nt" class="grow" placeholder="Neue Bemerkung"><button class="btn" id="ns">＋</button></div>
    </div>`;
    $('[data-x]', sh).onclick = () => { sh.remove(); render(); };
    $$('[data-cat]', sh).forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(); });
    $$('[data-n]', sh).forEach(b => b.onclick = () => { num = +b.dataset.n; draw(); });
    $$('[data-m]', sh).forEach(b => b.onclick = () => { mod = b.dataset.m; draw(); });
    $('#gs', sh).onclick = () => {
      db.grades.push({ id: uid(), studentId: sid, classId: c.id, cat, value: P.gradeValue(num, mod, db.settings.tendency), label: num + mod, kind: $('#gk', sh).value.trim(), date: $('#gd', sh).value || todayISO(), src: 'manual' });
      db.settings.lastCat = cat; save(); toast(`${num}${mod} für ${s.first} gespeichert`); num = null; mod = ''; draw();
    };
    $$('[data-del]', sh).forEach(b => b.onclick = () => { if (confirm('Note löschen?')) { db.grades = db.grades.filter(g => g.id !== b.dataset.del); save(); draw(); } });
    $$('[data-deln]', sh).forEach(b => b.onclick = () => { db.notes = db.notes.filter(n => n.id !== b.dataset.deln); save(); draw(); });
    $('#ns', sh).onclick = () => { const t = $('#nt', sh).value.trim(); if (!t) return; db.notes.push({ id: uid(), studentId: sid, classId: c.id, date: todayISO(), text: t }); save(); draw(); };
  };
  sh.addEventListener('click', e => { if (e.target === sh) { sh.remove(); render(); } });
  document.body.appendChild(sh); draw();
}

// ---------- Anwesenheit ----------
let attDate = todayISO();
function attOf(sid, cid, date) { return db.attendance.find(x => x.studentId === sid && x.classId === cid && x.date === date); }
function setAtt(sid, cid, date, patch) {
  let a = attOf(sid, cid, date);
  if (!a) { a = { id: uid(), studentId: sid, classId: cid, date, status: 'present', excused: false, minutes: null, edupage: false }; db.attendance.push(a); }
  Object.assign(a, patch);
  if (a.status === 'present') db.attendance = db.attendance.filter(x => x !== a); // "anwesend" ist der Normalfall – nicht speichern
  save();
}
function renderAttendance() {
  const c = cls(); const list = studentsOf(c.id);
  const missing = db.attendance.filter(x => x.classId === c.id && x.status !== 'present' && !x.edupage);
  $('#view').innerHTML = `
    <div class="card"><div class="row"><h2 class="grow" style="margin:0">Anwesenheit ${esc(c.name)}</h2>
      <button class="btn small" id="dp">◀</button><input type="date" id="ad" value="${attDate}"><button class="btn small" id="dn">▶</button></div>
      <p class="muted" style="margin:8px 0 0">Standard ist „anwesend“. ✗ = fehlt, ⏱ = verspätet. „E“ = entschuldigt.</p></div>
    <div class="card" style="padding:4px 12px"><ul class="list">${list.map(s => {
      const a = attOf(s.id, c.id, attDate); const st = a ? a.status : 'present';
      return `<li><div class="grow"><div class="name">${esc(s.last)}, ${esc(s.first)}</div>${a && a.minutes ? `<span class="muted">${a.minutes} min</span>` : ''}</div>
        <div class="att" data-id="${s.id}"><button class="p ${st === 'present' ? 'on' : ''}" data-st="present" title="anwesend">✓</button><button class="a ${st === 'absent' ? 'on' : ''}" data-st="absent" title="fehlt">✗</button><button class="l ${st === 'late' ? 'on' : ''}" data-st="late" title="verspätet">⏱</button>
        <button data-ex ${st === 'present' ? 'disabled style="opacity:.3"' : ''} class="${a && a.excused ? 'on p' : ''}" title="entschuldigt">E</button></div></li>`;
    }).join('')}</ul></div>
    <div class="card"><h2>EduPage-Abgleich</h2>
      ${missing.length ? `<p class="muted">Diese Fehlzeiten sind noch nicht als „in EduPage“ markiert:</p><ul class="list">${missing.sort((x, y) => y.date.localeCompare(x.date)).map(x => `<li><span class="grow">${fmtDate(x.date)} · ${esc(fullName(stuById(x.studentId)))} · ${x.status === 'absent' ? 'fehlt' : 'verspätet'}${x.excused ? ' (ent.)' : ''}</span><button class="btn small" data-ep="${x.id}">in EduPage ✓</button></li>`).join('')}</ul>` : '<p class="muted">Alles abgeglichen.</p>'}
      ${db.settings.edupage ? `<a class="btn" href="https://${esc(db.settings.edupage)}.edupage.org" target="_blank" rel="noopener">EduPage öffnen ↗</a>` : '<p class="muted">Tipp: Unter „Mehr“ deine EduPage-Schuladresse hinterlegen.</p>'}
    </div>`;
  $('#ad').onchange = e => { attDate = e.target.value || todayISO(); render(); };
  $('#dp').onclick = () => { attDate = shift(attDate, -1); render(); };
  $('#dn').onclick = () => { attDate = shift(attDate, 1); render(); };
  $$('.att').forEach(box => {
    const sid = box.dataset.id;
    $$('[data-st]', box).forEach(b => b.onclick = () => {
      const patch = { status: b.dataset.st };
      if (b.dataset.st === 'late') { const m = prompt('Wie viele Minuten zu spät? (leer lassen = unbekannt)'); patch.minutes = m ? parseInt(m, 10) || null : null; }
      setAtt(sid, c.id, attDate, patch); render();
    });
    $('[data-ex]', box).onclick = () => { const a = attOf(sid, c.id, attDate); if (a) { setAtt(sid, c.id, attDate, { excused: !a.excused }); render(); } };
  });
  $$('[data-ep]').forEach(b => b.onclick = () => { const a = db.attendance.find(x => x.id === b.dataset.ep); if (a) { a.edupage = true; save(); render(); } });
}
function shift(iso, d) { const x = new Date(iso + 'T12:00:00'); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); }

// ---------- Klasse / Schüler ----------
function renderStudents() {
  const c = cls(); const list = studentsOf(c.id);
  $('#view').innerHTML = `
    <div class="card"><h2>Schüler in ${esc(c.name)} (${list.length})</h2>
      <ul class="list">${list.map(s => `<li><span class="grow"><span class="name">${esc(s.last)}, ${esc(s.first)}</span>${s.nick ? ` <span class="muted">„${esc(s.nick)}“</span>` : ''}</span>
        <button class="btn small" data-ed="${s.id}">✎</button><button class="btn small danger" data-rm="${s.id}">✕</button></li>`).join('') || '<li class="muted">Noch keine Schüler.</li>'}</ul>
      <div class="row" style="margin-top:10px"><input type="text" id="sf" class="grow" placeholder="Vorname"><input type="text" id="sl" class="grow" placeholder="Nachname"><button class="btn primary" id="sa">＋</button></div>
    </div>
    <div class="card"><h2>Liste einfügen / importieren</h2>
      <p class="muted">Eine Zeile pro Schüler: <code>Nachname, Vorname</code> oder <code>Nachname;Vorname</code> (z. B. aus einer Excel-/CSV-Liste, aus EduPage oder einem TeacherTool-Export kopiert).</p>
      <textarea id="bulk" placeholder="Müller, Max&#10;Schmidt, Lisa"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn" id="bi">Importieren</button><label class="btn">CSV-Datei …<input type="file" id="bf" accept=".csv,.txt" hidden></label></div>
    </div>
    <div class="card"><h2>Klasse & Gewichtung</h2>
      <div class="row"><input type="text" id="cn" value="${esc(c.name)}" placeholder="Klasse"><input type="text" id="cs" value="${esc(c.subject || '')}" placeholder="Fach"></div>
      <table class="grid" style="margin-top:10px"><tr><th>Kategorie</th><th>Gewicht %</th><th>Sprach-Stichwörter</th><th></th></tr>
      ${c.cats.map((k, i) => `<tr><td><input type="text" data-cn="${i}" value="${esc(k.name)}" style="width:110px"></td><td><input type="number" data-cw="${i}" value="${k.weight}" style="width:70px"></td><td><input type="text" data-ck="${i}" value="${esc((k.keywords || []).join(', '))}" style="width:100%"></td><td>${c.cats.length > 1 ? `<button class="btn small danger" data-cr="${i}">✕</button>` : ''}</td></tr>`).join('')}</table>
      <div class="row" style="margin-top:10px"><button class="btn" id="ca">＋ Kategorie</button><button class="btn primary" id="csave">Speichern</button><span class="grow"></span><button class="btn danger" id="cdel">Klasse löschen</button></div>
      <p class="muted">Die Stichwörter erkennt das Diktat, z. B. „Max Test 2“ → Kategorie mit Stichwort „test“.</p>
    </div>`;
  $('#sa').onclick = () => { const f = $('#sf').value.trim(), l = $('#sl').value.trim(); if (!f && !l) return; db.students.push({ id: uid(), classId: c.id, first: f, last: l }); save(); render(); $('#sf').focus(); };
  $('#sl').onkeydown = e => { if (e.key === 'Enter') $('#sa').click(); };
  $$('[data-rm]').forEach(b => b.onclick = () => {
    const s = stuById(b.dataset.rm); if (!confirm(`${fullName(s)} mit allen Noten löschen?`)) return;
    db.students = db.students.filter(x => x.id !== s.id); db.grades = db.grades.filter(g => g.studentId !== s.id);
    db.attendance = db.attendance.filter(g => g.studentId !== s.id); db.notes = db.notes.filter(g => g.studentId !== s.id); save(); render();
  });
  $$('[data-ed]').forEach(b => b.onclick = () => {
    const s = stuById(b.dataset.ed);
    const f = prompt('Vorname', s.first); if (f == null) return; const l = prompt('Nachname', s.last); if (l == null) return;
    const n = prompt('Rufname / so spricht man ihn aus (optional, hilft der Spracherkennung)', s.nick || '');
    Object.assign(s, { first: f.trim(), last: l.trim(), nick: (n || '').trim() }); save(); render();
  });
  const importText = txt => {
    let n = 0;
    txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
      let parts = line.split(/[;,\t]/).map(x => x.replace(/^"|"$/g, '').trim()).filter(Boolean);
      if (parts.length === 1) { const w = parts[0].split(/\s+/); parts = w.length > 1 ? [w.slice(-1)[0], w.slice(0, -1).join(' ')] : [w[0], '']; }
      const [last, first] = parts;
      if (/^(nachname|name|schüler)$/i.test(last)) return; // Kopfzeile
      if (db.students.some(s => s.classId === c.id && s.last === last && s.first === first)) return;
      db.students.push({ id: uid(), classId: c.id, first: first || '', last: last || '' }); n++;
    });
    save(); toast(n + ' Schüler importiert'); render();
  };
  $('#bi').onclick = () => importText($('#bulk').value);
  $('#bf').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => importText(r.result); r.readAsText(f, 'utf-8'); };
  $('#ca').onclick = () => { c.cats.push({ id: uid(), name: 'Neu', weight: 0, keywords: [] }); save(); render(); };
  $$('[data-cr]').forEach(b => b.onclick = () => { const k = c.cats[+b.dataset.cr]; if (db.grades.some(g => g.classId === c.id && g.cat === k.id) && !confirm('Es gibt Noten in dieser Kategorie. Trotzdem löschen?')) return; c.cats.splice(+b.dataset.cr, 1); save(); render(); });
  $('#csave').onclick = () => {
    c.name = $('#cn').value.trim() || c.name; c.subject = $('#cs').value.trim();
    c.cats.forEach((k, i) => { k.name = $(`[data-cn="${i}"]`).value.trim() || k.name; k.weight = +$(`[data-cw="${i}"]`).value || 0; k.keywords = $(`[data-ck="${i}"]`).value.split(',').map(x => P.fold(x)).filter(Boolean); });
    save(); toast('Gespeichert'); render();
  };
  $('#cdel').onclick = () => {
    if (!confirm(`Klasse ${c.name} mit allen Schülern und Noten löschen?`)) return;
    const ids = new Set(db.students.filter(s => s.classId === c.id).map(s => s.id));
    db.classes = db.classes.filter(x => x.id !== c.id); db.students = db.students.filter(s => s.classId !== c.id);
    db.grades = db.grades.filter(g => !ids.has(g.studentId)); db.attendance = db.attendance.filter(g => !ids.has(g.studentId)); db.notes = db.notes.filter(g => !ids.has(g.studentId));
    db.settings.currentClass = db.classes[0]?.id || null; save(); view = 'grades'; render();
  };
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
      text = fin; onInterim && onInterim(fin + intr);
    };
    rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') reject(new Error(e.error)); };
    rec.onend = () => { rec = null; resolve(text.trim()); };
    rec.start();
  });
}
function stopListening() { if (rec) try { rec.stop(); } catch (e) {} }

function ctx() {
  return { classes: db.classes, students: db.students, currentClassId: db.settings.currentClass, defaultCat: db.settings.lastCat, tendency: db.settings.tendency, today: todayISO() };
}
function describe(a) {
  const s = stuById(a.studentId); const c = db.classes.find(x => x.id === pending.classId);
  const who = s ? fullName(s) : (a.candidates.length > 1 ? 'Wer? ' + a.candidates.map(id => stuById(id).first + ' ' + stuById(id).last).join(' oder ') : '?');
  let what = '';
  if (a.type === 'grade') what = `${catName(c, a.cat)}: ${a.label}`;
  if (a.type === 'att') what = (a.status === 'absent' ? 'fehlt' : a.status === 'late' ? 'verspätet' + (a.minutes ? ' ' + a.minutes + ' Minuten' : '') : 'anwesend') + (a.status !== 'present' ? (a.excused ? ', entschuldigt' : ', unentschuldigt') : '');
  if (a.type === 'excuse') what = 'Fehlzeit entschuldigen';
  if (a.type === 'note') what = 'Bemerkung: ' + a.text;
  return { who, what };
}
function spokenSummary() {
  const n = pending.actions.length;
  if (!n) return 'Ich habe nichts erkannt.';
  const parts = pending.actions.map(a => { const d = describe(a); return `${d.who}, ${d.what.replace(/(\d)\+/g, '$1 plus').replace(/(\d)-(?!\d)/g, '$1 minus').replace(/(\d)-(\d)/g, '$1 bis $2')}`; });
  return parts.join('. ') + '.';
}
function commit() {
  let n = 0;
  for (const a of pending.actions) {
    if (!a.studentId) continue;
    const cid = pending.classId;
    if (a.type === 'grade') db.grades.push({ id: uid(), studentId: a.studentId, classId: cid, cat: a.cat, value: a.value, label: a.label, kind: '', date: a.date, src: 'voice' });
    if (a.type === 'att') setAtt(a.studentId, cid, a.date, { status: a.status, excused: a.excused, minutes: a.minutes });
    if (a.type === 'excuse') { const x = db.attendance.filter(y => y.studentId === a.studentId && y.classId === cid && y.status !== 'present').sort((p, q) => q.date.localeCompare(p.date))[0]; if (x) x.excused = true; }
    if (a.type === 'note') db.notes.push({ id: uid(), studentId: a.studentId, classId: cid, date: a.date, text: a.text });
    n++;
  }
  if (pending.classId) db.settings.currentClass = pending.classId;
  save(); pending = null; return n;
}

function renderVoice() {
  const c = cls();
  $('#view').innerHTML = `
    <div class="card"><div class="micwrap">
      <div class="status" id="vs">${SR ? 'Tippen und sprechen' : 'Spracherkennung wird von diesem Browser nicht unterstützt – nutze die Tastatur-Diktierfunktion unten.'}</div>
      <button class="bigmic ${recording ? 'rec' : ''}" id="mic" ${SR ? '' : 'disabled'} aria-label="Aufnahme starten">🎙️</button>
      <div class="transcript" id="tr">${esc(finalText)}</div>
      <div class="row" style="width:100%"><input type="text" id="ti" class="grow" placeholder="…oder hier tippen / diktieren"><button class="btn" id="tp">Auswerten</button></div>
      <button class="btn" id="drive">🚗 Auto-Modus (freihändig)</button>
    </div></div>
    <div id="pv"></div>
    <div class="card help"><h2>So sprichst du</h2>
      <p>Aktuelle Klasse: <b>${esc(c.name)}</b> – du kannst sie am Satzanfang wechseln („<code>7b …</code>“).</p>
      <ul>
        <li><code>Mündlich: Max zwei plus, Lisa Schmidt eins minus</code></li>
        <li><code>Sophie Test 3-</code> · <code>Emre Referat zwei bis drei</code></li>
        <li><code>Ben fehlt entschuldigt</code> · <code>Gestern Kaya krank</code></li>
        <li><code>Jonas zu spät 10 Minuten</code> · <code>Ben entschuldigt</code></li>
        <li><code>Mia Hausaufgaben vergessen</code> · <code>Tim Notiz hat toll präsentiert</code></li>
      </ul>
      <p class="muted">Kategorie-Stichwörter änderst du unter „Klasse“. Ohne Stichwort wird die zuletzt genutzte Kategorie verwendet. Vor dem Speichern siehst/hörst du immer eine Zusammenfassung.</p>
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
  if (e.message === 'not-allowed') return 'Mikrofon-Zugriff verweigert. Bitte in den Browser-Einstellungen erlauben.';
  if (e.message === 'network') return 'Spracherkennung braucht eine Internetverbindung.';
  return 'Spracherkennung: ' + e.message;
}
function handleText(t) {
  pending = P.parse(t, ctx());
  if (view === 'voice') { renderVoice(); }
}
function renderPreview() {
  const box = $('#pv'); if (!box || !pending) return;
  const c = db.classes.find(x => x.id === pending.classId);
  box.innerHTML = `<div class="card"><h2>Vorschau${c ? ' · ' + esc(c.name) : ''}${pending.date !== todayISO() ? ' · ' + fmtDate(pending.date) : ''}</h2>
    ${pending.warnings.map(w => `<div class="warn">⚠️ ${esc(w)}</div>`).join('')}
    ${pending.actions.map((a, i) => { const d = describe(a); return `<div class="action ${a.studentId ? '' : 'need'}"><div class="what">
      ${a.studentId ? `<b>${esc(d.who)}</b>` : `<select data-pick="${i}"><option value="">Schüler wählen…</option>${(a.candidates.length ? a.candidates : studentsOf(pending.classId).map(s => s.id)).map(id => `<option value="${id}">${esc(fullName(stuById(id)))}</option>`).join('')}</select>`}
      <div>${esc(d.what)}</div></div><button class="btn small danger" data-drop="${i}">✕</button></div>`; }).join('')}
    ${pending.actions.length ? `<div class="row"><button class="btn primary grow" id="ok">Alle speichern</button><button class="btn" id="no">Verwerfen</button></div>` : ''}</div>`;
  $$('[data-pick]', box).forEach(s => s.onchange = () => { pending.actions[+s.dataset.pick].studentId = s.value || null; renderPreview(); });
  $$('[data-drop]', box).forEach(b => b.onclick = () => { pending.actions.splice(+b.dataset.drop, 1); renderPreview(); });
  const ok = $('#ok', box); if (ok) ok.onclick = () => {
    if (pending.actions.some(a => !a.studentId) && !confirm('Einträge ohne Schüler werden übersprungen. Fortfahren?')) return;
    const n = commit(); finalText = ''; toast(n + ' Einträge gespeichert'); render();
  };
  const no = $('#no', box); if (no) no.onclick = () => { pending = null; finalText = ''; render(); };
}

// Auto-Modus: großer Knopf, Sprachausgabe, Bestätigung per „Ja/Nein“
let driving = false;
function startDrive() {
  if (!SR) { toast('Spracherkennung nicht verfügbar.'); return; }
  driving = true;
  // iPhone/Safari: Sprachausgabe muss einmal durch ein Antippen freigeschaltet werden
  try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
  const d = document.createElement('div'); d.className = 'drive'; d.id = 'drv';
  d.innerHTML = `<div class="status" id="ds">Tippe auf den Knopf und sprich</div>
    <button class="bigmic" id="dm">🎙️</button><div class="say" id="dt">Klasse: ${esc(cls()?.name || '')}</div>
    <button class="btn" id="dx" style="background:#222;color:#fff;border-color:#444">Auto-Modus beenden</button>`;
  document.body.appendChild(d);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { d._lock = l; }).catch(() => {}); } catch (e) {}
  $('#dx').onclick = () => { driving = false; stopListening(); speechSynthesis && speechSynthesis.cancel(); if (d._lock) d._lock.release(); d.remove(); render(); };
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
    pending = P.parse(t, ctx());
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
  const s = db.settings;
  $('#view').innerHTML = `
    <div class="card"><h2>Einstellungen</h2>
      <div class="row"><span class="grow">Tendenz (+/−) zählt</span><select id="ten">${[0.25, 0.3, 0.33].map(v => `<option value="${v}" ${s.tendency == v ? 'selected' : ''}>± ${String(v).replace('.', ',')} (2+ = ${String(2 - v).replace('.', ',')})</option>`).join('')}</select></div>
      <label class="row" style="margin-top:10px"><input type="checkbox" id="spk" ${s.speak ? 'checked' : ''}> <span class="grow">Zusammenfassung vorlesen</span></label>
      <label class="row" style="margin-top:6px"><input type="checkbox" id="hf" ${s.handsfree ? 'checked' : ''}> <span class="grow">Auto-Modus: per „Ja“/„Nein“ bestätigen (sonst per Tippen)</span></label>
      <div class="row" style="margin-top:10px"><span class="grow">EduPage-Adresse</span><input type="text" id="ep" value="${esc(s.edupage)}" placeholder="meineschule" style="width:140px"><span class="muted">.edupage.org</span></div>
    </div>
    <div class="card"><h2>Datensicherung</h2>
      <p class="muted">Die Daten liegen nur in diesem Browser auf diesem Gerät. Bitte regelmäßig ein Backup exportieren (z. B. auf den Schul-Cloud-Speicher). Browserdaten löschen = Noten weg!</p>
      <div class="row"><button class="btn" id="bx">Backup exportieren</button><label class="btn">Backup einspielen …<input type="file" id="bm" accept=".json" hidden></label><button class="btn" id="csv">Notenliste als CSV</button></div>
    </div>
    <div class="card"><h2>EduPage & TeacherTool</h2>
      <p class="muted">Schülerlisten lassen sich unter „Klasse“ per Copy & Paste aus EduPage oder einer TeacherTool-/Excel-Liste übernehmen. Ein automatischer Abgleich der Fehlzeiten mit EduPage braucht einen kleinen Zusatzdienst (EduPage hat keine offene Schnittstelle für Browser-Apps) – siehe README.</p>
    </div>
    <div class="card"><h2>Sonstiges</h2>
      <div class="row"><button class="btn" id="demo">Beispieldaten laden</button><button class="btn danger" id="wipe">Alle Daten löschen</button></div>
      <p class="muted" style="margin-top:10px">Tipp: Über das Browser-Menü „Zum Startbildschirm hinzufügen“ wird das Notenbuch zur App und funktioniert offline (die Spracherkennung selbst braucht je nach Gerät Internet).</p>
    </div>`;
  $('#ten').onchange = e => { s.tendency = +e.target.value; save(); };
  $('#spk').onchange = e => { s.speak = e.target.checked; save(); };
  $('#hf').onchange = e => { s.handsfree = e.target.checked; save(); };
  $('#ep').onchange = e => { s.edupage = e.target.value.trim().replace(/^https?:\/\//, '').replace(/\.edupage\.org.*$/, ''); save(); };
  $('#bx').onclick = () => download(`notenbuch-backup-${todayISO()}.json`, JSON.stringify(db, null, 1), 'application/json');
  $('#bm').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result); if (!d.classes || !d.students) throw new Error('Kein Notenbuch-Backup'); if (!confirm('Aktuelle Daten durch das Backup ersetzen?')) return; db = Object.assign(blank(), d); save(); toast('Backup eingespielt'); render(); } catch (err) { toast('Fehler: ' + err.message); } };
    r.readAsText(f);
  };
  $('#csv').onclick = exportCSV;
  $('#demo').onclick = loadDemo;
  $('#wipe').onclick = () => { if (confirm('Wirklich ALLE Klassen, Schüler und Noten löschen?') && confirm('Sicher? Das kann nicht rückgängig gemacht werden.')) { db = blank(); save(); render(); } };
}
function download(name, content, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportCSV() {
  const c = cls(); if (!c) return;
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const head = ['Nachname', 'Vorname', ...c.cats.map(k => 'Noten ' + k.name), ...c.cats.map(k => 'Ø ' + k.name), 'Ø gesamt', 'Fehltage', 'davon unentschuldigt', 'Verspätungen'];
  const rows = studentsOf(c.id).map(s => {
    const a = averages(s.id, c), ab = absences(s.id, c.id);
    return [s.last, s.first, ...c.cats.map(k => db.grades.filter(g => g.studentId === s.id && g.classId === c.id && g.cat === k.id).sort((x, y) => x.date.localeCompare(y.date)).map(g => g.label).join(' ')),
      ...c.cats.map(k => fmtNum(a.per[k.id])), fmtNum(a.total), ab.absent, ab.unexcused, ab.late];
  });
  download(`noten-${c.name}-${todayISO()}.csv`, '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n'), 'text/csv');
}
function loadDemo() {
  if (db.classes.length && !confirm('Beispielklasse zusätzlich anlegen?')) return;
  const c = { id: uid(), name: '7b', subject: 'Mathe', cats: DEFAULT_CATS() };
  db.classes.push(c); db.settings.currentClass = c.id;
  const names = [['Max', 'Müller'], ['Lisa', 'Schmidt'], ['Ben', 'Yılmaz'], ['Sophie', 'Wagner'], ['Emre', 'Kaya'], ['Mia', 'Becker'], ['Jonas', 'Hoffmann'], ['Lea', 'Schneider'], ['Noah', 'Fischer'], ['Emma', 'Weber']];
  const t = todayISO();
  names.forEach(([f, l], i) => {
    const s = { id: uid(), classId: c.id, first: f, last: l }; db.students.push(s);
    const base = 1.5 + (i % 5) * 0.7;
    [['schriftlich', -20], ['muendlich', -14], ['muendlich', -6], ['schriftlich', -3]].forEach(([cat, d], j) => {
      const n = Math.min(6, Math.max(1, Math.round(base + ((i + j) % 3 - 1) * 0.6))); const mod = ['', '+', '-'][(i + j) % 3];
      db.grades.push({ id: uid(), studentId: s.id, classId: c.id, cat, value: P.gradeValue(n, mod, db.settings.tendency), label: n + mod, kind: '', date: shift(t, d), src: 'manual' });
    });
  });
  save(); view = 'grades'; render();
}

// ---------- Start ----------
if (!db.settings.currentClass && db.classes[0]) db.settings.currentClass = db.classes[0].id;
render();
if (window.speechSynthesis) speechSynthesis.getVoices();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
