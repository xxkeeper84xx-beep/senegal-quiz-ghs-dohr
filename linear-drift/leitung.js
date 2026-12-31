// Rennleitung: läuft in der Tafelseite und kennt den Stand aller Figuren.
// Schülergeräte erreichen nur anfrage(). hostRuf() ist nur in diesem Browser erreichbar.
'use strict';
const zufall = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => x.toString(16).padStart(2, '0')).join('');
let loesung = null,
  fest = null,
  sitzung = zufall(4),
  netzText = '';
const topics = ['lin', 'zuo', ...STOFF.map((s) => s.k), ...GRUNDLAGEN.map((g) => g[0])],
  paces = ['12', '8', '5.5', '3.8'];
let players = [],
  code,
  mode = 'open',
  round = 0,
  launch = 0,
  seed = 0,
  topic = 'lin',
  pace = '8',
  timer = 0;
// Sicherung nach dem Rennen. Antworten hängen an der Figur, nie an einem Namen, und bleiben in diesem Browserfenster.
const neueSicherung = (satz) => ({ phase: 'zu', satz, lauf: zufall(4), dabei: new Map() });
let check,
  altSicherungen = [],
  runden = [];
const fertig = (c) => [...c.dabei.values()].filter((q) => q.antwort);
function checkSumme() {
  const wahl = SICHERUNG[check.satz].map(() => [0, 0, 0, 0]),
    gefuehl = [0, 0, 0],
    ab = fertig(check);
  for (const q of ab) {
    q.antwort.forEach((a, i) => wahl[i][a]++);
    gefuehl[q.gefuehl]++;
  }
  return { phase: check.phase, satz: check.satz, n: ab.length, dabei: check.dabei.size, wahl, gefuehl };
}
// Nur für die Lehreransicht: alle Rennen und Sicherungen seit dem Öffnen des Raums
const rundeJetzt = () => ({
  round,
  topic,
  pace,
  seed,
  rows: rank().map(({ id, wahl, correct, gates, done, time }) => ({ id, wahl, correct, gates, done, time })),
});
const sicherungSicht = (c) => ({ satz: c.satz, phase: c.phase, lauf: c.lauf, rows: [...c.dabei.values()] });
function reset(wipe) {
  if (!wipe && seed) runden.push(rundeJetzt());
  round++;
  mode = 'open';
  launch = 0;
  timer = 0;
  if (wipe) {
    players = [];
    code = fest || zufall(4).toUpperCase();
    sitzung = zufall(4);
    check = neueSicherung('A');
    altSicherungen = [];
    runden = [];
    seed = 0;
  }
  for (let p of players)
    Object.assign(p, { distance: 0, correct: 0, gates: 0, points: 0, time: 0, lane: 1, done: false, wahl: '' });
}
function rank() {
  return [...players].sort((a, b) =>
    a.done !== b.done
      ? b.done - a.done
      : a.done
        ? a.time - b.time || b.correct - a.correct || b.points - a.points
        : b.distance - a.distance || b.correct - a.correct || b.points - a.points,
  );
}
function state(host = false) {
  let now = Date.now();
  if (mode === 'racing' && (now > timer || players.every((p) => p.done))) mode = 'end';
  const publicRows = (mode === 'open' ? players : rank()).map(({ key, last, wahl, ...row }, i) => ({
    ...row,
    rank: i + 1,
    active: now - last < 6400,
  }));
  return {
    code,
    mode,
    round,
    topic,
    pace,
    seed,
    delay: launch - now,
    remaining: Math.max(0, Math.ceil((timer - now) / 1000)),
    rows: publicRows,
    sichern: check.phase === 'offen',
    ...(host ? { sicherung: checkSumme(), netz: netzText, entsperrt: !!loesung } : {}),
  };
}
const send = (daten, status = 200) => ({ status, daten }),
  reject = (error = 'Ungültige Anfrage.', status = 400) => send({ error }, status);
function hostRuf(b) {
  state();
  switch (b.action) {
    case 'start':
      if (mode !== 'open' || !players.length || b.round !== round)
        return reject('Bitte warte auf die Fahrer.');
      if (!topics.includes(b.topic) || !paces.includes(b.pace)) return reject();
      players = players.filter((p) => Date.now() - p.last < 7000);
      if (!players.length) return reject('Noch niemand ist startbereit.');
      seed = crypto.getRandomValues(new Uint32Array(1))[0];
      topic = b.topic;
      pace = b.pace;
      mode = 'racing';
      launch = Date.now() + 3200;
      timer = launch + Math.ceil((Number(pace) * 20 + 53) * 1000);
      break;
    case 'stop':
      if (mode === 'racing' && round === b.round) mode = 'end';
      break;
    case 'again':
      if (mode === 'end' && round === b.round) {
        players = players.filter((p) => Date.now() - p.last < 12000);
        reset(false);
      }
      break;
    case 'new':
      if (round === b.round) reset(true);
      break;
    case 'kick':
      if (mode === 'open') players = players.filter((p) => p.id !== b.remove);
      break;
    case 'sicherung':
      if (!Object.hasOwn(SICHERUNG, b.satz)) return reject();
      if (!loesung) return reject('Gib zuerst das Passwort ein.');
      if (check.phase === 'zu' && b.schritt === 'offen')
        check = { ...neueSicherung(b.satz), phase: 'offen' };
      else if (check.phase === 'offen' && b.schritt === 'loesung') check.phase = 'loesung';
      else if (check.phase === 'loesung' && b.schritt === 'zu') {
        altSicherungen.push(check);
        check = neueSicherung(b.satz);
      }
      break;
    case 'lehrer':
      return send({
        ...state(true),
        runden: mode === 'open' ? runden : [...runden, rundeJetzt()],
        loesung,
        sitzung,
        sicherungen: [...altSicherungen, ...(check.phase === 'zu' ? [] : [check])].map(sicherungSicht),
      });
    case 'state':
      break;
    default:
      return reject();
  }
  merken();
  return send(state(true));
}
function anfrage(weg, b) {
  if (!b || typeof b !== 'object') return reject();
  if (b.code !== code) return reject('Dieser Raum ist geschlossen. Scanne den aktuellen QR-Code.', 404);
  state();
  if (weg === 'sicherung') {
    const im = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
    if (typeof b.key !== 'string' || !/^[0-9a-f]{24}$/.test(b.key)) return reject();
    let q = check.dabei.get(b.key);
    if (check.phase === 'offen' && b.lauf === check.lauf && !q?.antwort) {
      const n = SICHERUNG[check.satz].length;
      if (!q && (b.figur === null || im(b.figur, 24))) {
        if (check.dabei.size >= 60) return reject('Es sind schon zu viele Geräte dabei.');
        check.dabei.set(b.key, (q = { figur: b.figur, nr: 0 }));
      }
      if (q && im(b.nr, n + 1)) q.nr = b.nr;
      if (q && b.antwort !== undefined) {
        if (!Array.isArray(b.antwort) || b.antwort.length !== n || !b.antwort.every((x) => im(x, 4)) || !im(b.gefuehl, 3))
          return reject();
        Object.assign(q, { antwort: b.antwort, gefuehl: b.gefuehl });
      }
    }
    // Zur Auswahl stehen die gefahrenen Figuren, ohne Rennen alle 24.
    const gefahren = [...new Set([...players, ...runden.flatMap((r) => r.rows)].map((p) => p.id))].sort((a, b) => a - b);
    return send({
      phase: check.phase,
      satz: check.satz,
      lauf: check.lauf,
      figur: q ? q.figur : undefined,
      dabei: !!q,
      ab: !!q?.antwort,
      figuren: gefahren.length ? gefahren : null,
      // Erst nach der Freigabe und nur für abgegebene Bögen
      loesung: check.phase === 'loesung' && q?.antwort ? loesung[check.satz].map(({ r, w }) => ({ r, w })) : undefined,
    });
  }
  let mine = players.find((p) => p.key === b.key);
  if (weg === 'join') {
    if (mine) return send({ ...state(), me: mine.id, key: mine.key });
    if (mode !== 'open') return reject('Das Rennen läuft oder ist beendet. Warte auf die nächste Runde.');
    if (players.length >= 24) return reject('Alle 24 Plätze sind belegt.');
    if (!Number.isInteger(b.id) || b.id < 0 || b.id > 23 || players.some((p) => p.id === b.id))
      return reject('Dieser Fahrer ist schon vergeben. Wähle einen anderen.');
    mine = {
      key: zufall(18),
      id: b.id,
      distance: 0,
      correct: 0,
      gates: 0,
      points: 0,
      time: 0,
      lane: 1,
      done: false,
      wahl: '',
      last: Date.now(),
    };
    players.push(mine);
    return send({ ...state(), me: mine.id, key: mine.key });
  }
  if (weg !== 'sync') return reject();
  if (mine) {
    mine.last = Date.now();
    if (b.leave && mode === 'open') {
      players = players.filter((p) => p !== mine);
      mine = null;
    } else if (b.data && b.round === round && mode === 'racing' && Date.now() >= launch && !mine.done) {
      const d = b.data,
        valid = (a, max) => Number.isInteger(a) && a >= 0 && a <= max;
      if (
        !valid(d.gates, 12) ||
        !valid(d.correct, d.gates) ||
        !valid(d.distance, 2010) ||
        !valid(d.points, 3140) ||
        !valid(d.lane, 3) ||
        !/^[0-3]{0,12}$/.test(d.wahl) ||
        d.wahl.length !== d.gates ||
        !valid(d.time, 360000)
      )
        return reject();
      if (d.distance >= mine.distance && d.gates >= mine.gates && d.time >= mine.time) {
        Object.assign(mine, {
          distance: d.distance,
          gates: d.gates,
          correct: d.correct,
          points: d.points,
          lane: d.lane,
          wahl: d.wahl,
          time: d.time,
          done: d.distance === 2010 && d.gates === 12 && d.time > 0 && d.done === true,
        });
      }
    }
  }
  return send({ ...state(), me: mine?.id ?? null });
}
// Nach versehentlichem Neuladen geht es in diesem Tab weiter. Beim Schließen des Tabs ist alles gelöscht.
const ABLAGE = 'LinearDrift.tafel';
const packen = (c) => ({ ...c, dabei: [...c.dabei] }),
  auspacken = (c) => ({ ...c, dabei: new Map(c.dabei) });
function merken() {
  try {
    sessionStorage.setItem(
      ABLAGE,
      JSON.stringify({ players, code, sitzung, mode, round, launch, seed, topic, pace, timer, runden, check: packen(check), alt: altSicherungen.map(packen) }),
    );
  } catch {}
}
reset(true);
try {
  const z = JSON.parse(sessionStorage.getItem(ABLAGE));
  if (z?.code) {
    ({ players, code, sitzung, mode, round, launch, seed, topic, pace, timer, runden } = z);
    check = auspacken(z.check);
    altSicherungen = z.alt.map(auspacken);
  }
} catch {}
