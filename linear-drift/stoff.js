// Themen in der Reihenfolge des Arbeitshefts: k Kürzel, n Stunde, t Titel, pace empfohlene Sekunden,
// buch Seiten in „Lernstufen 9“, basis/mittel/extra Aufgaben im Arbeitsheft, hilfe passende Hilfekarte
'use strict';
const STOFF = [
  {k: "zuo", n: "1", t: "Wiederholung: Punkte und Zuordnungen", pace: "12", buch: "S. 54 Nr. 1–3, 5; S. 55 Nr. 9", basis: ["1.1","1.2","1.3","1.4","1.5"], mittel: ["1.6"], extra: ["1.7"], hilfe: "Proportional oder antiproportional?"},
  {k: "funk", n: "2", t: "Was ist eine Funktion?", pace: "8", buch: "S. 64; S. 65 Nr. 1–4; S. 72 Nr. 4, 5; S. 76 Nr. 12, 13", basis: ["2.1","2.2","2.3"], mittel: ["2.4","2.5","2.6"], extra: ["2.7"], hilfe: ""},
  {k: "start", n: "3", t: "Vom Taxi zur linearen Funktion", pace: "8", buch: "S. 66; S. 73 Nr. 7; S. 76 Nr. 11", basis: ["3.1","3.2","3.3"], mittel: ["3.4","3.5","3.6"], extra: ["3.7"], hilfe: "Text → Gleichung"},
  {k: "wert", n: "4", t: "Wertetabelle und Graph", pace: "12", buch: "S. 67 Nr. 1, 2; S. 73 Nr. 6; S. 77 Nr. 15; S. 81 Nr. 9", basis: ["4.1","4.2"], mittel: ["4.3","4.4","4.5","4.6","4.7"], extra: ["4.8"], hilfe: "Einsetzen, auch mit Minus"},
  {k: "probe", n: "5", t: "Linear oder nicht? Und: die Punktprobe", pace: "12", buch: "S. 67 Nr. 4 und „Zum Weiterarbeiten“; S. 77 Nr. 14–16; S. 79 Nr. 26", basis: ["5.1","5.2","5.3"], mittel: ["5.4","5.5","5.6"], extra: ["5.7"], hilfe: "Punktprobe"},
  {k: "steil", n: "6", t: "Die Steigung: steil, flach, steigend, fallend", pace: "8", buch: "S. 68; S. 69 Nr. 1, 2; S. 78 Nr. 20, 22", basis: ["6.1","6.2","6.3"], mittel: ["6.4","6.5","6.6"], extra: ["6.7"], hilfe: "Steigungsdreieck"},
  {k: "dreieck", n: "7", t: "Das Steigungsdreieck", pace: "12", buch: "S. 68; S. 69 Nr. 3–5; S. 73 Nr. 8; S. 78 Nr. 19, 21; S. 81 Nr. 12", basis: ["7.1","7.2","7.3"], mittel: ["7.4","7.5","7.6","7.7","7.8"], extra: ["7.9"], hilfe: "Steigungsdreieck"},
  {k: "mb", n: "8", t: "Die Gleichung y = mx + b", pace: "8", buch: "S. 70; S. 71 Nr. 1, 2; S. 73 Nr. 9; S. 78 Nr. 23; S. 79 Nr. 24; S. 81 Nr. 13", basis: ["8.1","8.2","8.3"], mittel: ["8.4","8.5","8.6","8.7","8.8"], extra: ["8.9"], hilfe: ""},
  {k: "zeichnen", n: "9", t: "Geraden zeichnen mit m und b", pace: "8", buch: "S. 70 Nr. 2; S. 79 Nr. 25; zusätzlich S. 67 Nr. 2 ohne Wertetabelle", basis: ["9.1","9.2"], mittel: ["9.3","9.4","9.5","9.6"], extra: ["9.7"], hilfe: "Gerade zeichnen"},
  {k: "graph", n: "10", t: "Vom Graphen zur Gleichung", pace: "8", buch: "S. 71 Nr. 3; S. 73 Nr. 10; S. 77 Nr. 16", basis: ["10.1","10.2","10.3"], mittel: ["10.4","10.5","10.6","10.7","10.9"], extra: ["10.8"], hilfe: "Steigungsdreieck"},
  {k: "zwei", n: "11", t: "Gleichung aus zwei Punkten berechnen", pace: "12", buch: "S. 81 Nr. 12 (Vorstufe)", basis: ["11.1","11.2","11.3"], mittel: ["11.4","11.5","11.6"], extra: ["11.7"], hilfe: "Gleichung aus zwei Punkten"},
  {k: "gleich", n: "12", t: "Lineare Gleichungen lösen", pace: "12", buch: "–", basis: ["12.1","12.2","12.3"], mittel: ["12.4","12.5","12.6","12.7"], extra: ["12.8"], hilfe: ""},
  {k: "sach", n: "13", t: "Lineare Funktionen im Alltag", pace: "12", buch: "S. 71 Nr. 4; S. 77 Nr. 17, 18; S. 79 Nr. 26; S. 81 Nr. 8, 11", basis: ["13.1","13.2","13.3"], mittel: ["13.4","13.5","13.6","13.8"], extra: ["13.7","13.9"], hilfe: "Text → Gleichung"},
  {k: "mess", n: "14", t: "Von Messwerten zur Funktion", pace: "12", buch: "–", basis: ["14.1","14.2"], mittel: ["14.3","14.4","14.5"], extra: ["14.6"], hilfe: ""},
];
const GRUNDLAGEN = [['mal', 'Kleines 1×1'], ['plus', 'Plus & Minus'], ['div', 'Division'], ['pot', 'Quadratzahlen'], ['wurzel', 'Wurzeln'], ['pyth', 'Pythagoras']];
const thema = (k) => STOFF.find((s) => s.k === k);
// Auswahlliste für Startseite und Tafel
function themenListe(wahl) {
  const o = (v, t) => '<option value="' + v + '">' + t.replace('&', '&amp;') + '</option>';
  wahl.innerHTML =
    '<optgroup label="Gemischt">' + o('lin', 'Lineare Funktionen, wie in der Klassenarbeit') + '</optgroup>' +
    '<optgroup label="Nach jeder Stunde">' + STOFF.map((s) => o(s.k, s.n + ' · ' + s.t)).join('') + '</optgroup>' +
    '<optgroup label="Grundlagen">' + GRUNDLAGEN.map(([k, t]) => o(k, t)).join('') + '</optgroup>';
}
const tempoFuer = (k) => thema(k)?.pace || (k === 'lin' ? '12' : k === 'pyth' ? '8' : null);
const themaName = (k) =>
  (k === 'lin' && 'Lineare Funktionen gemischt') || thema(k)?.t || GRUNDLAGEN.find((g) => g[0] === k)?.[1] || k;
if (typeof module !== 'undefined') module.exports = { STOFF, GRUNDLAGEN };
