// Themen in der Reihenfolge des Arbeitshefts: k Kürzel, n Stunde, t Titel, pace empfohlene Sekunden,
// buch Seiten in „Lernstufen 9“, basis/mittel/extra Aufgaben im Arbeitsheft, hilfe passende Hilfekarte
'use strict';
const STOFF = [
  {k: "punkt", n: "1", t: "Zuordnungen lesen und darstellen", pace: "8", buch: "S. 54 Nr. 1; S. 55 Nr. 9", basis: ["1.1","1.2","1.3"], mittel: ["1.4","1.5"], extra: ["1.6"], hilfe: "Punkte im Koordinatensystem"},
  {k: "prop", n: "2", t: "Proportionale Zuordnungen", pace: "12", buch: "S. 54 Nr. 2; S. 56; S. 57 Nr. 1, 2, 3, 5; S. 74 Nr. 1, 2", basis: ["2.1","2.2"], mittel: ["2.3","2.4","2.5","2.6","2.7"], extra: ["2.8"], hilfe: "Dreisatz"},
  {k: "anti", n: "3", t: "Antiproportionale Zuordnungen", pace: "12", buch: "S. 54 Nr. 5; S. 58; S. 59 Nr. 1–4; S. 74 Nr. 3; S. 75 Nr. 9", basis: ["3.1","3.2","3.3"], mittel: ["3.4","3.5","3.6"], extra: ["3.7"], hilfe: "Proportional oder antiproportional?"},
  {k: "dreisatz", n: "4", t: "Dreisatz: Erst entscheiden, dann rechnen", pace: "12", buch: "S. 54 Nr. 3, 4, 6; S. 55 Nr. 7, 8; S. 60/61; S. 74 Nr. 4; S. 75 Nr. 6, 8, 10", basis: ["4.1","4.2"], mittel: ["4.3","4.4","4.5"], extra: ["4.6"], hilfe: "Dreisatz"},
  {k: "funk", n: "5", t: "Was ist eine Funktion?", pace: "8", buch: "S. 64; S. 65 Nr. 1–4; S. 72 Nr. 4, 5; S. 76 Nr. 12, 13", basis: ["5.1","5.2","5.3"], mittel: ["5.4","5.5","5.6"], extra: ["5.7"], hilfe: ""},
  {k: "start", n: "6", t: "Vom Taxi zur linearen Funktion", pace: "8", buch: "S. 66; S. 73 Nr. 7; S. 76 Nr. 11", basis: ["6.1","6.2","6.3"], mittel: ["6.4","6.5","6.6"], extra: ["6.7"], hilfe: "Text → Gleichung"},
  {k: "wert", n: "7", t: "Wertetabelle und Graph", pace: "12", buch: "S. 67 Nr. 1, 2; S. 73 Nr. 6; S. 77 Nr. 15; S. 81 Nr. 9", basis: ["7.1","7.2"], mittel: ["7.3","7.4","7.5","7.6","7.7"], extra: ["7.8"], hilfe: "Einsetzen, auch mit Minus"},
  {k: "probe", n: "8", t: "Linear oder nicht? Und: die Punktprobe", pace: "12", buch: "S. 67 Nr. 4 und „Zum Weiterarbeiten“; S. 77 Nr. 14–16; S. 79 Nr. 26", basis: ["8.1","8.2","8.3"], mittel: ["8.4","8.5","8.6"], extra: ["8.7"], hilfe: "Punktprobe"},
  {k: "steil", n: "9", t: "Die Steigung: steil, flach, steigend, fallend", pace: "8", buch: "S. 68; S. 69 Nr. 1, 2; S. 78 Nr. 20, 22", basis: ["9.1","9.2","9.3"], mittel: ["9.4","9.5","9.6"], extra: ["9.7"], hilfe: "Steigungsdreieck"},
  {k: "dreieck", n: "10", t: "Das Steigungsdreieck", pace: "12", buch: "S. 68; S. 69 Nr. 3–5; S. 73 Nr. 8; S. 78 Nr. 19, 21; S. 81 Nr. 12", basis: ["10.1","10.2","10.3"], mittel: ["10.4","10.5","10.6","10.7","10.8"], extra: ["10.9"], hilfe: "Steigungsdreieck"},
  {k: "mb", n: "11", t: "Die Gleichung y = mx + b", pace: "8", buch: "S. 70; S. 71 Nr. 1, 2; S. 73 Nr. 9; S. 78 Nr. 23; S. 79 Nr. 24; S. 81 Nr. 13", basis: ["11.1","11.2","11.3"], mittel: ["11.4","11.5","11.6","11.7","11.8"], extra: ["11.9"], hilfe: ""},
  {k: "zeichnen", n: "12", t: "Geraden zeichnen mit m und b", pace: "8", buch: "S. 70 Nr. 2; S. 79 Nr. 25; zusätzlich S. 67 Nr. 2 ohne Wertetabelle", basis: ["12.1","12.2"], mittel: ["12.3","12.4","12.5","12.6"], extra: ["12.7"], hilfe: "Gerade zeichnen"},
  {k: "graph", n: "13", t: "Vom Graphen zur Gleichung", pace: "8", buch: "S. 71 Nr. 3; S. 73 Nr. 10; S. 77 Nr. 16", basis: ["13.1","13.2","13.3"], mittel: ["13.4","13.5","13.6","13.7"], extra: ["13.8"], hilfe: "Steigungsdreieck"},
  {k: "gleich", n: "A", t: "Lineare Gleichungen lösen", pace: "12", buch: "–", basis: ["A.1","A.2","A.3"], mittel: ["A.4","A.5","A.6","A.7"], extra: ["A.8"], hilfe: ""},
  {k: "sach", n: "14", t: "Lineare Funktionen im Alltag", pace: "12", buch: "S. 71 Nr. 4; S. 77 Nr. 17, 18; S. 79 Nr. 26; S. 81 Nr. 8, 11", basis: ["14.1","14.2","14.3"], mittel: ["14.4","14.5","14.6"], extra: ["14.7"], hilfe: "Text → Gleichung"},
  {k: "mess", n: "B", t: "Von Messwerten zur Funktion", pace: "12", buch: "–", basis: ["B.1","B.2"], mittel: ["B.3","B.4","B.5"], extra: ["B.6"], hilfe: ""},
  {k: "tarif", n: "15", t: "Tarife vergleichen", pace: "12", buch: "S. 66 Nr. 1b; S. 67 Nr. 3; S. 80 Nr. 4", basis: ["15.1","15.2"], mittel: ["15.3","15.4","15.5"], extra: ["15.6","15.7"], hilfe: "Text → Gleichung"},
];
const GRUNDLAGEN = [['mal', 'Kleines 1×1'], ['plus', 'Plus & Minus'], ['div', 'Division'], ['pot', 'Quadratzahlen'], ['wurzel', 'Wurzeln'], ['pyth', 'Pythagoras']];
const thema = (k) => STOFF.find((s) => s.k === k);
// Auswahlliste für Startseite und Tafel
function themenListe(wahl) {
  const o = (v, t) => '<option value="' + v + '">' + t.replace('&', '&amp;') + '</option>';
  wahl.innerHTML =
    '<optgroup label="Gemischt">' + o('lin', 'Lineare Funktionen') + o('zuo', 'Zuordnungen (Stunde 1–5)') + '</optgroup>' +
    '<optgroup label="Nach jeder Stunde">' + STOFF.map((s) => o(s.k, s.n + ' · ' + s.t)).join('') + '</optgroup>' +
    '<optgroup label="Grundlagen">' + GRUNDLAGEN.map(([k, t]) => o(k, t)).join('') + '</optgroup>';
}
const tempoFuer = (k) => thema(k)?.pace || (k === 'zuo' ? '12' : ['lin', 'pyth'].includes(k) ? '8' : null);
const themaName = (k) =>
  ({ lin: 'Lineare Funktionen gemischt', zuo: 'Zuordnungen gemischt' })[k] || thema(k)?.t || GRUNDLAGEN.find((g) => g[0] === k)?.[1] || k;
if (typeof module !== 'undefined') module.exports = { STOFF, GRUNDLAGEN };
