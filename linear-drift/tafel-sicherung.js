// Tafelansicht der Sicherung: QR-Code, Zahl der Abgaben, danach Auswertung Frage für Frage.
'use strict';
const el = (id) => document.getElementById(id);
el('satz').innerHTML =
  '<optgroup label="Fünf Fragen gemischt"><option value="A">Lineare Funktionen, Satz A</option><option value="B">Lineare Funktionen, Satz B</option><option value="zuo">Zuordnungen (Stunde 1–5)</option></optgroup><optgroup label="Drei Fragen zur Stunde">' +
  STOFF.map((s) => `<option value="${s.k}">${s.n} · ${s.t}</option>`).join('') +
  '</optgroup>';
let gewaehlt = false;
el('satz').onchange = () => (gewaehlt = true, malen());
let t = null,
  seite = 0,
  link = '',
  bild = '';
function qr() {
  const url = parent.adresse('sicherung.html?raum=' + t.code);
  if (url === link) return;
  link = url;
  const c = qrcode(0, 'M');
  c.addData(url);
  c.make();
  el('qr').innerHTML = c.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  el('link').textContent = url;
}
const balken = (text, n, summe, richtig) =>
  `<div class="b ${richtig ? 'r' : ''}"><span>${richtig ? '✓ ' : ''}${text}</span><div><i style="width:${summe ? (100 * n) / summe : 0}%"></i></div><span>${n} von ${summe}</span></div>`;
function malen() {
  const s = t.sicherung,
    F = SICHERUNG[s.satz],
    offen = s.phase === 'offen',
    loes = s.phase === 'loesung',
    ende = F.length + 1;
  // Vorschlag: der Fragensatz zum letzten Rennthema
  if (!gewaehlt && s.phase === 'zu') el('satz').value = SICHERUNG[t.topic] ? t.topic : 'A';
  const anzahl = { 3: 'Drei', 5: 'Fünf' }[SICHERUNG[s.phase === 'zu' ? el('satz').value : s.satz].length];
  qr();
  el('zahl').textContent = s.phase === 'zu' ? '' : s.n + ' von ' + s.dabei + ' abgegeben';
  el('start').hidden = loes;
  el('frage').hidden = !loes;
  el('satzBox').hidden = s.phase !== 'zu';
  el('zur').hidden = el('vor').hidden = !loes;
  el('zur').disabled = seite === 0;
  el('vor').disabled = seite === ende;
  el('titel').textContent = offen ? 'Scanne und antworte.' : 'Was habt ihr mitgenommen?';
  el('text').textContent = offen ? anzahl + ' Fragen, allein und ohne Zeitdruck. Die Klasse sieht nicht, wer was geantwortet hat.' : 'Gleich kommen ' + anzahl.toLowerCase() + ' Fragen. Jede Person antwortet allein.';
  el('go').textContent = { zu: 'Abfrage öffnen', offen: 'Beenden und auswerten', loesung: 'Neue Abfrage' }[s.phase];
  if (!loes || !parent.geheim()) return;
  loesungDazu(s.satz, parent.geheim()[s.satz]);
  const neu = JSON.stringify([seite, s]);
  if (neu === bild) return;
  bild = neu;
  const box = el('frage');
  box.className = '';
  if (seite === 0) {
    box.innerHTML =
      '<div class="q">So viele richtige Antworten gab es</div>' + F.map((f, i) => balken(i + 1 + '. ' + f.t, s.wahl[i][f.r], s.n, false)).join('');
  } else if (seite < ende) {
    const f = F[seite - 1];
    box.className = f.g ? 'mitbild' : '';
    box.innerHTML =
      (f.g ? graphBild(f.g, 'gr') : '') +
      `<div class="t">Frage ${seite}: ${f.t}</div>${f.f ? `<div class="f">${f.f}</div>` : ''}<div class="q">${f.q}</div>` +
      f.a.map((a, i) => balken(a, s.wahl[seite - 1][i], s.n, i === f.r)).join('') +
      `<div class="w">${f.w}</div>`;
  } else
    box.innerHTML =
      '<div class="q">So sicher fühlt ihr euch</div>' +
      EINSCHAETZUNG.map((a, i) => balken(a, s.gefuehl[i], s.n, false)).join('') +
      '<div class="w">Schreibe ins Heft:<br>' +
      (['A', 'B', 'mb'].includes(s.satz)
        ? 'In y = mx + b ist <b>b</b> der … Er zeigt, wo …<br><b>m</b> ist die … Sie zeigt, wie viel …'
        : 'Das Wichtigste heute: …<br>Mein Beispiel dazu: …') +
      '<br>Ich achte beim nächsten Mal auf …</div>';
}
async function ruf(action = 'state', rest = {}) {
  try {
    const { status, daten: j } = parent.hostRuf({ action, round: t?.round, ...rest });
    if (status !== 200) throw Error(j.error);
    t = j;
    el('note').textContent = t.netz.startsWith('Bereit') ? '' : t.netz;
    malen();
  } catch (e) {
    el('note').textContent = e.message;
  }
}
el('rennen').onclick = () => parent.zeigen('rennen');
el('lehrer').onclick = () => parent.lehrer();
el('zur').onclick = () => (seite--, malen());
el('vor').onclick = () => (seite++, malen());
addEventListener('keydown', (e) => {
  if (t?.sicherung.phase !== 'loesung' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowRight' && seite <= SICHERUNG[t.sicherung.satz].length) seite++;
  else if (e.key === 'ArrowLeft' && seite > 0) seite--;
  else return;
  malen();
});
el('go').onclick = async () => {
  const p = t.sicherung.phase;
  if (p === 'loesung' && !confirm('Neue Abfrage vorbereiten? Die Ergebnisse bleiben in der Lehreransicht.')) return;
  if (!(await parent.entsperren())) return;
  seite = 0;
  bild = '';
  if (p === 'loesung') gewaehlt = false;
  ruf('sicherung', { schritt: { zu: 'offen', offen: 'loesung', loesung: 'zu' }[p], satz: el('satz').value });
};
ruf();
setInterval(() => ruf(), 1000);
