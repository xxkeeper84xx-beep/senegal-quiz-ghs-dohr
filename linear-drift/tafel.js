// Rahmen der Tafel: hält Verbindung und Rennleitung offen, während Rennen und Sicherung wechseln.
'use strict';
const $ = (id) => document.getElementById(id);
function adresse(rest) {
  return new URL(rest, location.href).href;
}
function geheim() {
  return loesung;
}
function zeigen(was) {
  $('bild').src = 'tafel-' + was + '.html';
}
// ---------- Verbindung zu den Geräten ----------
let peer = null,
  raum = '',
  neustart = 0;
function verbinden() {
  clearTimeout(neustart);
  peer?.destroy();
  raum = code;
  netzText = 'Verbindung wird aufgebaut …';
  let offen = false;
  const p = (peer = new Peer(VORSATZ + raum, window.PEER_OPT || {})),
    nochmal = (text) => {
      if (p !== peer) return;
      netzText = text;
      clearTimeout(neustart);
      neustart = setTimeout(verbinden, 3000);
    };
  p.on('open', () => {
    offen = true;
    if (p === peer) netzText = 'Bereit. Niemand muss sich anmelden.';
  });
  p.on('connection', (c) => {
    c.on('data', (m) => {
      if (p !== peer || !m || typeof m.daten !== 'string' || m.daten.length > 2048) return;
      let a;
      try {
        a = anfrage(m.weg, JSON.parse(m.daten));
      } catch {
        a = reject();
      }
      if (c.open) c.send({ i: m.i, s: a.status, o: a.daten });
    });
  });
  p.on('disconnected', () => {
    if (p !== peer || p.destroyed || !offen) return;
    // Verbundene Geräte fahren weiter, nur neue können gerade nicht dazukommen.
    netzText = 'Der Vermittlungsdienst ist weg. Ich verbinde neu …';
    setTimeout(() => p === peer && !p.destroyed && p.disconnected && p.reconnect(), 2000);
  });
  p.on('error', (e) => {
    if (e.type === 'unavailable-id') nochmal('Der Raum ist noch belegt. Ist die Tafel in einem anderen Fenster oder Gerät offen? Schließe sie dort.');
    else if (p.destroyed || !p.open) nochmal('Keine Verbindung. Vielleicht sperrt das Netz den Dienst. Ich versuche es weiter …');
  });
}
// ---------- Lösungen ----------
const PW = 'LinearDrift.passwort';
let raumFest = null;
async function probieren(text) {
  try {
    const z = await tresorOeffnen(text);
    loesung = z.fragen;
    raumFest = z.raum;
    return true;
  } catch {
    return false;
  }
}
const lesen = (s) => {
    try {
      return s.getItem(PW);
    } catch {
      return null;
    }
  },
  bereit = (async () => {
    const alt = lesen(sessionStorage) || lesen(localStorage);
    if (alt) await probieren(alt);
  })();
async function entsperren() {
  await bereit;
  if (loesung) return true;
  const d = $('tresor');
  $('pw').value = $('falsch').textContent = '';
  d.returnValue = '';
  d.showModal();
  return new Promise((fertig) => {
    d.onclose = () => fertig(!!loesung);
    $('ab').onclick = () => d.close();
    d.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      $('auf').disabled = true;
      const text = $('pw').value;
      if (await probieren(text)) {
        try {
          sessionStorage.setItem(PW, text);
          if ($('merkpw').checked) localStorage.setItem(PW, text);
        } catch {}
        d.close();
      } else $('falsch').textContent = 'Das Passwort stimmt nicht.';
      $('auf').disabled = false;
    };
  });
}
// ---------- Lehreransicht ----------
// Die Kennung hält zwei gleichzeitig geöffnete Tafeln auseinander.
let kennung = zufall(4);
try {
  kennung = sessionStorage.getItem('LinearDrift.kennung') || kennung;
  sessionStorage.setItem('LinearDrift.kennung', kennung);
} catch {}
const kanal = new BroadcastChannel('LinearDrift.lehrer');
kanal.onmessage = ({ data }) => {
  if (data.frage === kennung) kanal.postMessage({ von: kennung, stand: hostRuf({ action: 'lehrer' }).daten });
};
function lehrer() {
  open('lehrer.html?tafel=' + kennung, 'LinearDrift' + kennung);
}
addEventListener('beforeunload', (e) => {
  if (players.length) e.preventDefault();
});
const wach = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && wach());
wach();
// tafel.html?klasse öffnet den festen Raum, dessen QR-Code in der Präsentation steht.
async function starten() {
  if (new URLSearchParams(location.search).has('klasse')) {
    $('wozu').textContent = 'Es öffnet deinen Klassenraum und die Lösungen der Sicherungsfragen.';
    if (await entsperren()) {
      fest = raumFest;
      if (code !== fest) reset(true);
    }
  }
  verbinden();
  setInterval(() => {
    if (raum !== code) verbinden();
    merken();
  }, 1000);
  zeigen(check.phase === 'zu' ? 'rennen' : 'sicherung');
}
starten();
