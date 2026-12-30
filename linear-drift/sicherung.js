// Schülerseite der Sicherung. Antworten hängen an der Figur und gehen nur an die Tafel der Lehrkraft.
'use strict';
const m = document.getElementById('m'),
  code = new URLSearchParams(location.search).get('raum') || '';
const leitung = netz(code);
let stand = null,
  nr = 0,
  wahl = [],
  gefuehl = null,
  runde = null,
  ab = false,
  figur,
  sicht = '',
  laden = false;
const merk = 'LinearDrift.sicherung.' + code;
let key = '';
try {
  const z = JSON.parse(sessionStorage.getItem(merk)) || {};
  ({ key = '', wahl = [], gefuehl = null, runde = null, ab = false, nr = 0 } = z);
} catch {}
if (!key) key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('');
function sichern() {
  try {
    sessionStorage.setItem(merk, JSON.stringify({ key, wahl, gefuehl, runde, ab, nr }));
  } catch {}
}
const kopf = (r) => `<div class="kopf"><span>Linear Drift · Sicherung</span><span>${r}</span></div>`;
function zeige(html, name) {
  if (sicht === name) return;
  sicht = name;
  m.innerHTML = html;
  scrollTo(0, 0);
}
function malen() {
  if (!stand) return;
  if (stand.phase === 'zu') return zeige(kopf('') + '<h1>Gleich geht es los.</h1><p>Warte, bis deine Lehrkraft die Abfrage öffnet.</p>', 'zu');
  const F = SICHERUNG[stand.satz];
  if (stand.phase === 'loesung') {
    if (!ab || F[0].r === undefined) return zeige(kopf('') + '<h1>Die Abfrage ist beendet.</h1><p>Schau an die Tafel.</p>', 'ende');
    const n = F.filter((f, i) => wahl[i] === f.r).length;
    return zeige(
      kopf('') +
        `<h1>${n} von ${F.length} richtig</h1>` +
        F.map((f, i) => {
          const ok = wahl[i] === f.r;
          return `<div class="erg ${ok ? 'ok' : 'nein'}"><span>${i + 1}. ${f.t}: ${ok ? 'richtig' : 'noch einmal ansehen'}</span>${ok ? '' : `<small>Deine Antwort: ${f.a[wahl[i]]}</small><small>Richtig: ${f.a[f.r]}</small>`}<small>${f.w}</small></div>`;
        }).join(''),
      'loesung' + stand.lauf,
    );
  }
  if (ab) return zeige(kopf('') + '<h1>Abgeschickt.</h1><p>Wir besprechen die Antworten gleich an der Tafel.</p>', 'ab');
  if (!stand.dabei)
    return zeige(
      kopf('Vor dem Start') +
        `<h1>Welche Figur bist du gefahren?</h1><p>Deine Lehrkraft sieht deine Antworten bei deiner Figur. So weiß sie, was ihr noch üben müsst. Die Klasse sieht nicht, wer was geantwortet hat. Es gibt keine Note.</p><div class="figuren">${(stand.figuren || garage.map((g, i) => i)).map((i) => `<button data-f="${i}"><img alt="" src="${garage[i].kart}">${garage[i].name}</button>`).join('')}</div><button data-f="x">Ich bin nicht gefahren</button>`,
      'figur' + (stand.figuren || ''),
    );
  if (nr < F.length) {
    const f = F[nr];
    zeige(
      kopf(`Frage ${nr + 1} von ${F.length}`) +
        (f.g ? graphBild(f.g, 'gr') : '') +
        (f.f ? `<div class="f ${f.f.length > 24 ? 'lang' : ''}">${f.f}</div>` : '') +
        `<h2>${f.q}</h2><div class="wahl">${f.a.map((a, i) => `<button data-a="${i}" aria-pressed="${wahl[nr] === i}" class="${wahl[nr] === i ? 'an' : ''}">${a}</button>`).join('')}</div>` +
        `<div class="zeile">${nr ? '<button class="zur" data-z>Zurück</button>' : ''}<button class="weiter" data-w ${wahl[nr] == null ? 'disabled' : ''}>Weiter</button></div>`,
      'f' + nr + stand.lauf + '.' + wahl[nr],
    );
  } else
    zeige(
      kopf('Zum Schluss') +
        `<h1>Wie sicher fühlst du dich bei diesem Thema?</h1><div class="wahl">${EINSCHAETZUNG.map((a, i) => `<button data-g="${i}" aria-pressed="${gefuehl === i}" class="${gefuehl === i ? 'an' : ''}">${a}</button>`).join('')}</div>` +
        `<div class="zeile"><button class="zur" data-z>Zurück</button><button class="weiter" data-s ${gefuehl == null ? 'disabled' : ''}>Abschicken</button></div>`,
      'g' + gefuehl,
    );
}
m.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.f !== undefined) {
    figur = d.f === 'x' ? null : +d.f;
    m.querySelectorAll('button').forEach((x) => (x.disabled = true));
    sicht = '';
    return void holen({ figur, antwort: undefined }, true);
  }
  if (d.a !== undefined) wahl[nr] = +d.a;
  else if (d.g !== undefined) gefuehl = +d.g;
  else if (d.z !== undefined) nr--;
  else if (d.w !== undefined) nr++;
  else if (d.s !== undefined) {
    b.disabled = true;
    b.textContent = 'Wird gesendet …';
    return void holen({ antwort: wahl, gefuehl });
  }
  sichern();
  malen();
  if (d.w !== undefined || d.z !== undefined) holen();
};
async function holen(daten = {}, wichtig = !!daten.antwort) {
  if (laden) return void (wichtig && setTimeout(() => holen(daten, wichtig), 150));
  laden = true;
  try {
    const { status, daten: t } = await leitung.ruf('sicherung', { code, key, lauf: stand?.lauf, nr, ...daten });
    if (status !== 200) return zeige(kopf('') + `<h1>${t.error}</h1>`, 'fehler' + t.error);
    stand = t;
    if (t.loesung) loesungDazu(t.satz, t.loesung);
    if (runde !== t.lauf) {
      wahl = [];
      gefuehl = null;
      nr = 0;
      runde = t.lauf;
    }
    ab = t.ab;
    sichern();
    if (wichtig) sicht = '';
    malen();
  } catch {
    if (wichtig) {
      sicht = '';
      malen();
    }
    if (!stand) zeige(kopf('') + `<h1>${leitung.grund() ? 'Keine Verbindung.' : 'Verbindung zur Tafel wird aufgebaut …'}</h1><p>${leitung.grund()}</p>`, 'netz' + leitung.grund());
  } finally {
    laden = false;
  }
}
holen();
setInterval(() => holen(), 1500);
