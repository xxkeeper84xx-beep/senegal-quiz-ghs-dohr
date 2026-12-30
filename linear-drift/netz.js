// Verbindung der Schülergeräte zur Tafel (WebRTC über PeerJS). Kein Konto, keine Datenbank.
'use strict';
const VORSATZ = 'lineardrift1-';
function netz(code) {
  let peer = null,
    con = null,
    nr = 0,
    stumm = 0,
    wecker = 0,
    grund = '';
  const offen = new Map();
  function verloren(p, text) {
    if (p !== peer) return;
    grund = text || grund;
    peer = con = null;
    p.destroy();
    for (const a of offen.values()) a.nein(Error(grund));
    offen.clear();
    clearTimeout(wecker);
    wecker = setTimeout(verbinden, 1500 + Math.random() * 1500);
  }
  function verbinden() {
    clearTimeout(wecker);
    stumm = 0;
    const p = (peer = new Peer(window.PEER_OPT || {}));
    wecker = setTimeout(() => con || verloren(p, 'Die Tafel antwortet nicht. Vielleicht sperrt das Netz die Verbindung.'), 15000);
    p.on('open', () => {
      if (p !== peer || con) return;
      const c = p.connect(VORSATZ + code, { reliable: true });
      c.on('open', () => {
        if (p !== peer) return;
        clearTimeout(wecker);
        con = c;
        grund = '';
      });
      c.on('data', (m) => {
        const a = offen.get(m?.i);
        if (!a) return;
        stumm = 0;
        offen.delete(m.i);
        a.ja({ status: m.s, daten: m.o });
      });
      c.on('close', () => verloren(p, 'Die Verbindung zur Tafel ist weg.'));
      c.on('error', () => verloren(p, 'Die Verbindung zur Tafel ist weg.'));
    });
    p.on('error', (e) => {
      // Steht die Verbindung zur Tafel, wird der Vermittlungsdienst nicht mehr gebraucht.
      if (con) return;
      verloren(p, e.type === 'peer-unavailable' ? 'Die Tafel ist gerade nicht offen.' : 'Keine Verbindung. Vielleicht sperrt das Netz die Verbindung.');
    });
  }
  verbinden();
  return {
    grund: () => grund,
    ruf(weg, daten) {
      if (!con?.open) return Promise.reject(Error(grund));
      const i = ++nr,
        p = peer;
      return new Promise((ja, nein) => {
        offen.set(i, { ja, nein });
        con.send({ i, weg, daten: JSON.stringify(daten) });
        setTimeout(() => {
          if (!offen.delete(i)) return;
          nein(Error('Zeitüberschreitung'));
          if (++stumm >= 3) verloren(p, 'Die Verbindung zur Tafel ist weg.');
        }, 3600);
      });
    },
  };
}
