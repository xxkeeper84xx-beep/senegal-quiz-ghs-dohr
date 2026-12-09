/* Notenbuch – Sprach-Parser
 * Wandelt einen diktierten Satz in Einträge um, z. B.
 *   "7b mündlich: Max Müller zwei plus, Lisa eins minus, Ben fehlt entschuldigt"
 * Reine Funktionen ohne DOM, damit sie auch unter Node getestet werden können.
 */
(function (root) {
  'use strict';

  // ---------- Hilfsfunktionen ----------
  function fold(s) {
    return String(s || '').toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[éèê]/g, 'e').replace(/[áàâ]/g, 'a').replace(/[íìî]/g, 'i').replace(/[óòô]/g, 'o').replace(/[úùû]/g, 'u')
      .replace(/ç/g, 'c').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/[^a-z0-9]/g, '');
  }

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = new Array(n + 1), cur = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      [prev, cur] = [cur, prev];
    }
    return prev[n];
  }

  // Kölner Phonetik – erkennt gleich klingende Namen (Meier/Mayer/Maier, Schmidt/Schmitt)
  function koelner(word) {
    const w = String(word || '').toUpperCase().replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U').replace(/ß/g, 'S').replace(/[^A-Z]/g, '');
    if (!w) return '';
    const out = [];
    for (let i = 0; i < w.length; i++) {
      const c = w[i], p = w[i - 1] || '', n = w[i + 1] || '';
      let code = '';
      if ('AEIJOUY'.includes(c)) code = '0';
      else if (c === 'H') code = '-';
      else if (c === 'B') code = '1';
      else if (c === 'P') code = n === 'H' ? '3' : '1';
      else if (c === 'D' || c === 'T') code = 'CSZ'.includes(n) ? '8' : '2';
      else if ('FVW'.includes(c)) code = '3';
      else if ('GKQ'.includes(c)) code = '4';
      else if (c === 'C') {
        if (i === 0) code = 'AHKLOQRUX'.includes(n) ? '4' : '8';
        else code = ('SZ'.includes(p) || !'AHKOQUX'.includes(n)) ? '8' : '4';
      }
      else if (c === 'X') code = 'CKQ'.includes(p) ? '8' : '48';
      else if (c === 'L') code = '5';
      else if (c === 'M' || c === 'N') code = '6';
      else if (c === 'R') code = '7';
      else if ('SZ'.includes(c)) code = '8';
      out.push(code);
    }
    let s = out.join('').replace(/-/g, '');
    s = s.replace(/(.)\1+/g, '$1');
    return s[0] + s.slice(1).replace(/0/g, '');
  }

  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const base = 1 - lev(a, b) / Math.max(a.length, b.length);
    const pa = koelner(a), pb = koelner(b);
    if (pa && pa === pb && Math.abs(a.length - b.length) <= 2) return Math.max(base, 0.9);
    return base;
  }

  // ---------- Vokabular ----------
  const NUMWORDS = { eins: '1', zwei: '2', zwo: '2', drei: '3', vier: '4', fuenf: '5', funf: '5', sechs: '6', null: '0', sieben: '7', acht: '8', neun: '9', zehn: '10', fuenfzehn: '15', zwanzig: '20', dreissig: '30' };
  const PLUS = new Set(['+', 'plus']);
  const MINUS = new Set(['-', 'minus']);
  const ABSENT = new Set(['fehlt', 'gefehlt', 'abwesend', 'krank', 'fehlend']);
  const LATE = new Set(['spaet', 'verspaetet', 'verspaetung', 'zuspaet']);
  const PRESENT = new Set(['anwesend', 'da']);
  const EXCUSED = new Set(['entschuldigt']);
  const UNEXCUSED = new Set(['unentschuldigt']);
  const MINUTES = new Set(['minuten', 'minute', 'min']);
  const NOTE_START = new Set(['notiz', 'bemerkung', 'anmerkung', 'sozialverhalten', 'arbeitsverhalten', 'leistung']);
  const NOTE_KIND = { sozialverhalten: 'sozial', arbeitsverhalten: 'arbeit', leistung: 'leistung' };
  const FORGOT = new Set(['vergessen', 'nicht', 'gemacht']);
  const YESTERDAY = new Set(['gestern']);
  const STOP = new Set(['bekommt', 'kriegt', 'kriegen', 'hat', 'eine', 'einen', 'ein', 'note', 'die', 'der', 'das', 'den', 'fuer', 'in', 'im', 'mit', 'gibt', 'und', 'dann', 'naechster', 'naechste', 'weiter', 'klasse', 'kurs', 'heute', 'ist', 'war', 'auch', 'noch', 'eintragen', 'bitte', 'zu', 'eine']);

  const HOMEWORK = ['hausaufgaben', 'hausaufgabe', 'ha', 'hue'];
  const MATERIAL = ['material', 'heft', 'buch', 'sportsachen', 'sportzeug'];

  function tokenize(text) {
    let t = String(text || '');
    t = t.replace(/(\d)\s*,\s*(\d)/g, '$1.$2');           // 2,5 -> 2.5
    t = t.replace(/(\d)\s*([+\-])(?=\s|$|[,.;!?])/g, '$1 $2 '); // 2+ -> 2 +
    t = t.replace(/(\d)\s*([+\-])(\d)/g, '$1 $2 $3');     // 2-3 -> 2 - 3
    t = t.replace(/\bzu spät\b/gi, 'zuspät');
    t = t.replace(/[,;:!?„“"()]/g, ' ').replace(/\.(?!\d)/g, ' ');
    const raw = t.split(/\s+/).filter(Boolean);
    return raw.map(r => {
      const f = r === '+' || r === '-' ? r : (/^\d+(\.\d+)?$/.test(r) ? r : fold(r));
      return { raw: r, f: NUMWORDS[f] || f };
    }).filter(tk => tk.f !== '');
  }

  // Note -> Zahlenwert. tendency z. B. 0.25 (2+ = 1,75; 2- = 2,25)
  function gradeValue(num, mod, tendency) {
    let v = num;
    if (mod === '+') v -= tendency;
    if (mod === '-') v += tendency;
    return Math.round(Math.min(6, Math.max(0.7, v)) * 100) / 100;
  }

  function parseGradeText(s, tendency) {
    const m = String(s).trim().replace(',', '.').match(/^([1-6])(?:\.(\d+))?\s*([+\-]|bis\s*[1-6]|-\s*[1-6])?$/i);
    if (!m) return null;
    if (m[2]) { const v = parseFloat(m[1] + '.' + m[2]); return { value: v, label: String(v).replace('.', ',') }; }
    const extra = (m[3] || '').replace(/\s+/g, '');
    if (/^(bis|-)[1-6]$/.test(extra)) {
      const b = parseInt(extra.slice(-1), 10), a = parseInt(m[1], 10);
      return { value: (a + b) / 2, label: a + '-' + b };
    }
    return { value: gradeValue(parseInt(m[1], 10), extra, tendency), label: m[1] + (extra || '') };
  }

  // ---------- Hauptfunktion ----------
  /**
   * @param {string} text  Diktat
   * @param {object} ctx   { classes, students, currentClassId, currentSubjectId, defaultCats, tendency, today }
   *   classes: [{id,name,subjects:[{id,name,aliases:[],cats:[{id,name,keywords:[]}]}]}]
   *   students: [{id,classId,first,last,nick?}], defaultCats: {subjectId: catId}
   * @returns {{classId, subjectId, date, actions:[...], warnings:[...]}}
   */
  function parse(text, ctx) {
    const tendency = ctx.tendency || 0.25;
    let tokens = tokenize(text);
    const warnings = [];

    // Klasse erkennen ("7b", "7 b", "Klasse 10a", "Q1")
    const allClasses = ctx.classes || [];
    let classId = ctx.currentClassId, classSpoken = false;
    const classKeys = allClasses.flatMap(c => [c.name].concat(c.aliases || []).map(n => ({ id: c.id, k: fold(n) }))).filter(c => c.k);
    for (let i = 0; i < tokens.length; i++) {
      for (const len of [3, 2, 1]) {
        if (i + len > tokens.length) continue;
        const joined = tokens.slice(i, i + len).map(t => t.f).join('').replace(/\./g, '');
        const hit = classKeys.find(c => c.k === joined);
        if (hit) {
          classId = hit.id; classSpoken = true;
          tokens.splice(i, len);
          i = tokens.length; break;
        }
      }
    }

    // Fach erkennen ("Mathe", "Deutsch", Kürzel wie "Ek")
    const subjMatch = (f, s) => {
      const keys = [s.name].concat(s.aliases || []).map(fold).filter(Boolean);
      return keys.some(k => k === f || (f.length >= 4 && k.length >= 4 && (k.startsWith(f) || f.startsWith(k))));
    };
    let subjectId = null;
    for (let i = 0; i < tokens.length && !subjectId; i++) {
      // Fach in der genannten bzw. aktuellen Klasse
      const own = allClasses.find(c => c.id === classId);
      let hit = own && (own.subjects || []).find(s => subjMatch(tokens[i].f, s));
      if (!hit && !classSpoken) {
        // Fach gibt es nur in einer anderen Klasse -> dorthin wechseln (bei mehreren: laut Stundenplan bevorzugte)
        const cands = allClasses.flatMap(c => (c.subjects || []).filter(s => subjMatch(tokens[i].f, s)).map(s => ({ c, s })));
        if (cands.length) {
          const pref = ctx.preferClassIds || [];
          cands.sort((a, b) => ((pref.indexOf(a.c.id) + 1) || 999) - ((pref.indexOf(b.c.id) + 1) || 999));
          const prefHit = cands.length === 1 || pref.includes(cands[0].c.id);
          if (!prefHit) warnings.push(cands[0].s.name + ' gibt es in mehreren Klassen – nehme ' + cands[0].c.name + '. Sag die Klasse dazu, z. B. „' + cands[1].c.name + ' ' + cands[1].s.name + '“.');
          classId = cands[0].c.id; hit = cands[0].s;
        }
      }
      if (hit) { subjectId = hit.id; tokens.splice(i, 1); }
    }

    const cls = allClasses.find(c => c.id === classId);
    if (!cls) return { classId: null, subjectId: null, date: ctx.today, actions: [], warnings: ['Keine Klasse ausgewählt.'] };
    const subjects = cls.subjects || [];
    if (!subjectId) {
      const cur = subjects.find(s => s.id === ctx.currentSubjectId);
      const prev = (ctx.classes || []).flatMap(c => c.subjects || []).find(s => s.id === ctx.currentSubjectId);
      const same = prev && subjects.find(s => fold(s.name) === fold(prev.name));
      const pick = cur || same || (subjects.length === 1 ? subjects[0] : null);
      if (pick) subjectId = pick.id;
      else if (subjects.length) { subjectId = subjects[0].id; warnings.push('Kein Fach genannt – trage in ' + subjects[0].name + ' ein.'); }
    }
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return { classId, subjectId: null, date: ctx.today, actions: [], warnings: ['Die Klasse hat noch kein Fach.'] };
    const cats = subject.cats || [];
    const wanted = (ctx.defaultCats || {})[subjectId];
    const defCat = cats.some(c => c.id === wanted) ? wanted : (cats[0] && cats[0].id);
    const catOf = f => {
      for (const c of cats) {
        const keys = [c.name, c.id].concat(c.keywords || []).map(fold).filter(Boolean);
        if (keys.includes(f)) return c.id;
      }
      return null;
    };

    // Namens-Anker finden
    const members = subject.members ? new Set(subject.members) : null;
    const inCourse = id => !members || members.has(id);
    const students = (ctx.students || []).filter(s => s.classId === classId)
      .map(s => {
        // Doppelnamen („Samira Felicitas“, „De la Vega Guerra“): jeder Teil ab 3 Buchstaben zählt einzeln
        const parts = x => String(x || '').split(/[\s-]+/).map(fold).filter(p => p.length >= 3);
        return { s, first: fold(s.first), last: fold(s.last), nick: fold(s.nick), fp: parts(s.first).concat(parts(s.nick)), lp: parts(s.last) };
      });
    const isKeyword = f => /^\d/.test(f) || PLUS.has(f) || MINUS.has(f) || ABSENT.has(f) || LATE.has(f) || EXCUSED.has(f) ||
      UNEXCUSED.has(f) || MINUTES.has(f) || NOTE_START.has(f) || STOP.has(f) || PRESENT.has(f) || catOf(f) || f === 'bis' || f.length < 2;
    const TH = f => f.length <= 3 ? 1 : 0.8;

    function matchOne(f) {
      if (isKeyword(f)) return [];
      const res = [];
      for (const st of students) {
        const sf = Math.max(similarity(f, st.first), st.nick ? similarity(f, st.nick) : 0, ...st.fp.map(p => similarity(f, p))), sl = Math.max(similarity(f, st.last), ...st.lp.map(p => similarity(f, p)));
        const best = Math.max(sf, sl);
        if (best >= TH(f)) res.push({ st, score: best, part: sf >= sl ? 'first' : 'last' });
      }
      return res;
    }

    const anchors = [];
    for (let i = 0; i < tokens.length; i++) {
      const a = tokens[i].f, b = tokens[i + 1] && tokens[i + 1].f;
      // Vor- + Nachname (oder umgekehrt)
      if (b && !isKeyword(a) && !isKeyword(b)) {
        let best = null;
        for (const st of students) {
          const sc = Math.max(
            (similarity(a, st.first) + similarity(b, st.last)) / 2,
            (similarity(a, st.last) + similarity(b, st.first)) / 2);
          if (sc >= 0.82 && (!best || sc > best.sc)) best = { st, sc };
        }
        if (best) { anchors.push({ start: i, end: i + 2, ids: [best.st.s.id], raw: tokens[i].raw + ' ' + tokens[i + 1].raw }); i++; continue; }
      }
      const m = matchOne(a);
      if (m.length) {
        const top = Math.max(...m.map(x => x.score));
        const ids = m.filter(x => x.score >= top - 0.05).map(x => x.st.s.id);
        anchors.push({ start: i, end: i + 1, ids: Array.from(new Set(ids)), raw: tokens[i].raw });
      }
    }
    anchors.forEach(an => {
      const own = an.ids.filter(inCourse);
      if (own.length) an.ids = own;
      else if (an.ids.length) { warnings.push('„' + an.raw + '“ ist nicht in diesem Kurs – bitte Schüler wählen oder Eintrag löschen.'); an.ids = []; }
    });

    // Kontext vor dem ersten Namen: Kategorie, "gestern", Bezeichnung
    const head = tokens.slice(0, anchors.length ? anchors[0].start : tokens.length);
    let globalCat = null, date = ctx.today;
    for (const t of head) {
      const c = catOf(t.f); if (c) globalCat = c;
      if (YESTERDAY.has(t.f)) date = shiftDate(ctx.today, -1);
    }
    if (!anchors.length) {
      if (head.some(t => /^[1-6]/.test(t.f) || ABSENT.has(t.f)))
        warnings.push('Kein Schülername erkannt in: „' + text.trim() + '“');
      else if (text.trim()) warnings.push('Nichts erkannt in: „' + text.trim() + '“');
      return { classId, subjectId, date, actions: [], warnings };
    }

    const actions = [];
    anchors.forEach((an, idx) => {
      const segEnd = idx + 1 < anchors.length ? anchors[idx + 1].start : tokens.length;
      const seg = tokens.slice(an.end, segEnd);
      const base = { studentId: an.ids.length === 1 ? an.ids[0] : null, candidates: an.ids, date };
      const spoken = tokens.slice(an.start, segEnd).map(t => t.raw).join(' ');
      let cat = null, status = null, excused = null, minutes = null, any = false;
      const used = new Set();

      // Notiz: alles nach "Notiz"
      const ni = seg.findIndex(t => NOTE_START.has(t.f));
      let noteText = null;
      let noteKind = null;
      if (ni >= 0) { noteKind = NOTE_KIND[seg[ni].f] || null; noteText = seg.slice(ni + 1).map(t => t.raw).join(' '); seg.splice(ni); }

      for (let k = 0; k < seg.length; k++) {
        const f = seg[k].f;
        const c = catOf(f); if (c) { cat = c; used.add(k); }
        if (ABSENT.has(f)) { status = 'absent'; used.add(k); }
        if (LATE.has(f)) { status = 'late'; used.add(k); }
        if (PRESENT.has(f) && f === 'anwesend') { status = 'present'; used.add(k); }
        if (EXCUSED.has(f)) { excused = true; used.add(k); }
        if (UNEXCUSED.has(f)) { excused = false; used.add(k); }
        if (MINUTES.has(f) && k > 0 && /^\d+$/.test(seg[k - 1].f)) { minutes = parseInt(seg[k - 1].f, 10); used.add(k); used.add(k - 1); if (!status) status = 'late'; }
        if (HOMEWORK.includes(f) && seg.slice(k + 1, k + 3).some(t => FORGOT.has(t.f))) {
          actions.push(Object.assign({ type: 'note', text: 'Hausaufgaben vergessen', kind: 'arbeit', spoken }, base)); any = true; used.add(k);
          seg.slice(k + 1, k + 3).forEach((t, j) => { if (FORGOT.has(t.f)) used.add(k + 1 + j); });
        }
        if (MATERIAL.includes(f) && seg.slice(k + 1, k + 3).some(t => t.f === 'vergessen')) {
          actions.push(Object.assign({ type: 'note', text: seg[k].raw + ' vergessen', kind: 'arbeit', spoken }, base)); any = true; used.add(k);
        }
      }
      // Noten
      for (let k = 0; k < seg.length; k++) {
        if (used.has(k)) continue;
        const f = seg[k].f;
        const m = f.match(/^([1-6])(?:\.(\d+))?$/);
        if (!m) continue;
        let txt = f, n = seg[k + 1] && seg[k + 1].f;
        if (n && (PLUS.has(n) || MINUS.has(n))) {
          const nn = seg[k + 2] && seg[k + 2].f;
          if (MINUS.has(n) && nn && /^[1-6]$/.test(nn) && Math.abs(parseInt(nn, 10) - parseInt(f, 10)) === 1) { txt = f + '-' + nn; k += 2; }
          else { txt = f + (PLUS.has(n) ? '+' : '-'); k += 1; }
        } else if (n === 'bis' && seg[k + 2] && /^[1-6]$/.test(seg[k + 2].f)) { txt = f + '-' + seg[k + 2].f; k += 2; }
        const g = parseGradeText(txt, tendency);
        if (g) {
          actions.push(Object.assign({ type: 'grade', value: g.value, label: g.label, cat: cat || globalCat || defCat, spoken }, base));
          any = true;
        }
      }
      if (status) {
        actions.push(Object.assign({ type: 'att', status, excused: status === 'absent' ? (excused === true) : excused === true, minutes, cat: cat || globalCat || defCat, spoken }, base));
        any = true;
      } else if (excused === true) {
        // "Ben entschuldigt" -> vorhandene Fehlzeit als entschuldigt markieren
        actions.push(Object.assign({ type: 'excuse', spoken }, base)); any = true;
      }
      if (noteText) { actions.push(Object.assign({ type: 'note', text: noteText, kind: noteKind, spoken }, base)); any = true; }
      if (!any) warnings.push('Zu „' + spoken + '“ wurde keine Note/Fehlzeit erkannt.');
    });

    return { classId, subjectId, date, actions, warnings };
  }

  function shiftDate(iso, days) {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // Bestätigung im Freihand-Modus
  function parseConfirm(text) {
    const f = tokenize(text).map(t => t.f);
    if (f.some(w => ['nein', 'abbrechen', 'verwerfen', 'falsch', 'stopp', 'stop', 'loeschen'].includes(w))) return 'no';
    if (f.some(w => ['nochmal', 'wiederholen', 'neu'].includes(w))) return 'again';
    if (f.some(w => ['ja', 'speichern', 'ok', 'okay', 'passt', 'richtig', 'genau', 'jawohl', 'korrekt', 'gespeichert'].includes(w))) return 'yes';
    return null;
  }

  const api = { parse, parseConfirm, parseGradeText, gradeValue, fold, koelner, similarity, tokenize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NotenParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
