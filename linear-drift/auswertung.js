// Rechnet aus Rennen und Sicherungen aus, wer welches Thema schon kann.
'use strict';
// Die Tafel speichert nur die gewählten Spuren. Aufgabe und Fehler entstehen hier neu aus dem Startwert der Runde.
function rennenNachspielen(runde, wahl) {
  const L = drawTasks(runde.topic, runde.seed);
  return [...(wahl || '')].map((c, i) => {
    const q = L.next(i),
      ok = L.submit(q, +c);
    return { q, ok, art: q.art, wieder: q.repeat, fehler: ok ? null : fehlerZu(q, q.answers[+c]), gewaehlt: q.answers[+c] };
  });
}
const STAND = { sicher: 'sicher', wackelt: 'wackelt', ueben: 'üben', offen: 'zu wenig Daten' };
// Eine ruhige Antwort in der Sicherung zählt doppelt so viel wie ein Tor unter Zeitdruck.
// Wiederholte Aufgaben im Rennen zählen nicht, weil die Lösung schon zu sehen war.
function standAus(punkte, gewicht) {
  if (gewicht < 2) return 'offen';
  const p = punkte / gewicht;
  return p >= 0.8 ? 'sicher' : p >= 0.5 ? 'wackelt' : 'ueben';
}
function auswerten(runden, sicherungen) {
  const leute = new Map(),
    person = (figur, nr = 1) => {
      const k = figur + '.' + nr;
      if (!leute.has(k)) leute.set(k, { k, figur, nr, rennen: [], sicherung: [], arten: {} });
      return leute.get(k);
    },
    zaehle = (p, art, ok, gewicht, fehler) => {
      const a = (p.arten[art] ||= { punkte: 0, gewicht: 0, fehler: [], tore: [0, 0], fragen: [0, 0] });
      a.punkte += ok ? gewicht : 0;
      a.gewicht += gewicht;
      const z = gewicht === 2 ? a.fragen : a.tore;
      z[0] += ok;
      z[1]++;
      if (fehler) a.fehler.push(fehler);
    };
  runden.forEach((r) => {
    for (const z of r.rows) {
      const p = person(z.id),
        tore = rennenNachspielen(r, z.wahl);
      p.rennen.push({ r, z, tore });
      for (const t of tore) if (!t.wieder) zaehle(p, t.art, t.ok, 1, t.fehler);
    }
  });
  sicherungen.forEach((s) => {
    const n = {};
    for (const z of s.rows) {
      const f = z.figur ?? 'ohne';
      n[f] = (n[f] || 0) + 1;
      const p = person(f, n[f]);
      p.sicherung.push({ s, z });
      if (z.antwort) SICHERUNG[s.satz].forEach((q, i) => zaehle(p, q.art, z.antwort[i] === q.r, 2, q.e[z.antwort[i]]));
    }
  });
  const alle = [...leute.values()],
    themen = [...STOFF.map((s) => s.k), ...GRUNDLAGEN.map((g) => g[0])].filter((k) => alle.some((p) => p.arten[k]));
  for (const p of alle)
    for (const k of themen) {
      const a = p.arten[k];
      if (a) a.stand = standAus(a.punkte, a.gewicht);
    }
  // Je Thema: wer braucht Übung, welche Fehler sind häufig
  const uebersicht = themen
    .map((k) => {
      const mit = alle.filter((p) => p.arten[k] && p.arten[k].stand !== 'offen'),
        gruppe = (s) => mit.filter((p) => p.arten[k].stand === s),
        z = new Map();
      for (const p of alle) for (const f of new Set(p.arten[k]?.fehler || [])) if (f !== 'verrechnet') z.set(f, (z.get(f) || 0) + 1);
      const ueben = gruppe('ueben'),
        wackelt = gruppe('wackelt');
      return {
        k,
        n: mit.length,
        ueben,
        wackelt,
        sicher: gruppe('sicher'),
        anteil: mit.length ? (ueben.length + wackelt.length * 0.5) / mit.length : 0,
        fehler: [...z].sort((a, b) => b[1] - a[1]).slice(0, 3),
      };
    })
    .sort((a, b) => b.anteil - a.anteil);
  return { alle, themen, uebersicht };
}
// Vorschlag: höchstens ein Thema gemeinsam, dann Gruppen nach dem schwächsten Thema jeder Person
function planen({ alle, uebersicht }) {
  const gemeinsam = uebersicht.find((u) => u.n >= 3 && u.anteil >= 0.4) || null,
    gruppen = new Map(),
    weiter = [];
  for (const p of alle) {
    const schwach = Object.entries(p.arten)
      .filter(([, a]) => a.stand === 'ueben' || a.stand === 'wackelt')
      .sort((a, b) => a[1].punkte / a[1].gewicht - b[1].punkte / b[1].gewicht || b[1].gewicht - a[1].gewicht);
    if (schwach.length) {
      const k = schwach[0][0];
      gruppen.set(k, [...(gruppen.get(k) || []), p]);
    } else if (Object.values(p.arten).some((a) => a.stand === 'sicher')) weiter.push(p);
  }
  return { gemeinsam, gruppen: [...gruppen].sort((a, b) => b[1].length - a[1].length), weiter };
}
