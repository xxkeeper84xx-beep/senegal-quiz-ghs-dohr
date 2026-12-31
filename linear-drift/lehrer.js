// Lehreransicht: läuft nur am Lehrkraft-Rechner und fragt die Tafel jede Sekunde nach dem Stand.
'use strict';
const el = (id) => document.getElementById(id),
  sauber = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
let t = null,
  alt = {},
  namen = {},
  merk = '';
const setze = (id, html) => {
  if (alt[id] === html) return;
  alt[id] = html;
  // Wer gerade einen Namen tippt, behält Feld und Schreibmarke.
  const a = document.activeElement,
    feld = el(id).contains(a) && a.dataset.n,
    [von, bis] = feld ? [a.selectionStart, a.selectionEnd] : [];
  el(id).innerHTML = html;
  if (feld) {
    const neu = el(id).querySelector(`[data-n="${feld}"]`);
    neu?.focus({ preventScroll: true });
    neu?.setSelectionRange(von, bis);
  }
};
const figName = (p) => (p.figur === 'ohne' ? 'Ohne Figur ' + p.nr : garage[p.figur].name + (p.nr > 1 ? ' (' + p.nr + ')' : ''));
const kurz = (p) => sauber(namen[p.k] || figName(p));
const wer = (p) =>
  (p.figur === 'ohne' ? '' : `<img alt="" src="${garage[p.figur].kart}">`) + `<b>${figName(p)}</b>`;
const namensfeld = (p) => `<input data-n="${p.k}" value="${sauber(namen[p.k] || '')}" placeholder="Name" aria-label="Name zu ${figName(p)}">`;
const marke = (s) => `<span class="st ${s}">${STAND[s]}</span>`;
const leute = (xs) => xs.map(kurz).join(', ');
function rennen(A) {
  const live = t.mode !== 'open',
    r = t.runden.at(-1);
  streckeMalen(el('strecke'), live ? t.rows : []);
  el('rTitel').textContent = r
    ? (live ? '' : 'Letztes Rennen: ') + themaName(r.topic)
    : t.rows.length + ' Figuren angemeldet. Das Rennen startest du an der Tafel.';
  if (!r) {
    setze('rTab', t.rows.length ? '<table><tr><th>Figur</th><th>Name</th></tr>' + t.rows.map((z) => person0(z.id)).map((p) => `<tr><td>${wer(p)}</td><td>${namensfeld(p)}</td></tr>`).join('') + '</table>' : '');
    return setze('rFehler', '');
  }
  const zeilen = r.rows.map((z, i) => {
    const p = A.alle.find((p) => p.k === z.id + '.1'),
      tore = p.rennen.at(-1).tore,
      jetzt = t.rows.find((x) => x.id === z.id);
    return `<tr><td class="m"><b>${i + 1}.</b></td><td>${wer(p)}</td><td>${namensfeld(p)}</td><td>${z.done ? 'im Ziel' : live && jetzt ? (jetzt.active ? 'vor Tor ' + Math.min(12, z.gates + 1) : 'keine Verbindung') + `<small>${Math.round((jetzt.distance / 2010) * 100)} % der Strecke</small>` : z.gates + ' Tore gefahren'}</td><td><b>${z.correct} von ${z.gates}</b></td><td><span class="tor" role="img" aria-label="${tore.filter((x) => x.ok).length} richtig, ${tore.filter((x) => !x.ok).length} falsch">${Array.from({ length: 12 }, (_, j) => (tore[j] ? `<i class="${tore[j].ok ? 'j' : 'n'}" title="${sauber(solution(tore[j].q))}">${tore[j].ok ? '✓' : '✗'}</i>` : '<i></i>')).join('')}</span></td></tr>`;
  });
  setze('rTab', `<table><tr><th class="m">Platz</th><th>Figur</th><th>Name</th><th>Position</th><th>Richtig</th><th>Tor 1 bis 12</th></tr>${zeilen.join('')}</table>`);
  const falsch = r.rows
    .map((z) => A.alle.find((p) => p.k === z.id + '.1'))
    .map((p) => [p, p.rennen.at(-1).tore.filter((x) => !x.ok)])
    .filter(([, f]) => f.length);
  setze(
    'rFehler',
    falsch.length
      ? falsch
          .map(([p, f]) => `<div class="k"><h3>${kurz(p)}</h3><ul>${f.map((x) => `<li>${x.q.graph ? x.q.kopf + ' ' + x.q.short.split(' →')[0] : x.q.kopf ? x.q.kopf + ' ' + x.q.zeile : x.q.text}<small>gewählt ${zahl(x.gewaehlt)}, richtig ${zahl(x.q.value)} · ${x.fehler}</small></li>`).join('')}</ul></div>`)
          .join('')
      : '<p>Bisher keine.</p>',
  );
}
const person0 = (id) => ({ k: id + '.1', figur: id, nr: 1 });
function sicherung(A) {
  if (t.sicherungen.length && !t.loesung)
    return setze('sInhalt', '<div id="leer">Gib an der Tafel das Passwort ein, dann erscheint hier die Auswertung.</div>');
  if (!t.sicherungen.length)
    return setze('sInhalt', '<div id="leer">Noch keine Sicherung. Öffne sie an der Tafel mit „Zur Sicherung“.</div>');
  setze(
    'sInhalt',
    [...t.sicherungen]
      .reverse()
      .map((s) => {
        const F = SICHERUNG[s.satz],
          ps = A.alle.filter((p) => p.sicherung.some((x) => x.s === s)),
          ab = s.rows.filter((z) => z.antwort);
        return (
          `<h2>${{ A: 'Lineare Funktionen, Satz A', B: 'Lineare Funktionen, Satz B' }[s.satz] || themaName(s.satz)} · ${ab.length} von ${s.rows.length} abgegeben</h2><div class="rolle"><table><tr><th>Figur</th><th>Name</th>${F.map((f, i) => `<th>${i + 1}. ${f.t}</th>`).join('')}<th class="m">Richtig</th><th>Fühlt sich</th></tr>` +
          ps
            .map((p) => {
              const z = p.sicherung.find((x) => x.s === s).z;
              if (!z.antwort)
                return `<tr><td>${wer(p)}</td><td>${namensfeld(p)}</td><td colspan="${F.length + 2}">${z.nr >= F.length ? 'bei der Selbsteinschätzung' : s.phase === 'offen' ? 'bei Frage ' + (z.nr + 1) : 'nicht abgegeben'}</td></tr>`;
              return `<tr><td>${wer(p)}</td><td>${namensfeld(p)}</td>${F.map((f, i) => `<td>${z.antwort[i] === f.r ? '<span class="st sicher">✓ richtig</span>' : `<span class="st ueben">✗ ${f.a[z.antwort[i]]}</span><small>${f.e[z.antwort[i]]}</small>`}</td>`).join('')}<td class="m"><b>${F.filter((f, i) => z.antwort[i] === f.r).length} von ${F.length}</b></td><td>${EINSCHAETZUNG[z.gefuehl]}</td></tr>`;
            })
            .join('') +
          (ab.length ? `<tr><th colspan="2">Richtig in der Klasse</th>${F.map((f, i) => `<th>${ab.filter((z) => z.antwort[i] === f.r).length} von ${ab.length}</th>`).join('')}<th></th><th></th></tr>` : '') +
          `</table></div><div class="karten fragen">${F.map((f, i) => `<div class="k"><h3>${i + 1}. ${f.t}</h3><p>${[f.f, f.q].filter(Boolean).join(' ')}</p><small>Richtig: ${f.a[f.r].replace(/\.$/, '')}. ${f.w}</small></div>`).join('')}</div>`
        );
      })
      .join(''),
  );
}
const heft = (k, teile) => {
  const s = thema(k);
  return s ? teile.flatMap((x) => s[x]).join(', ') : '';
};
function planung(A) {
  const da = A.uebersicht.filter((u) => u.n);
  if (!da.length) return setze('pInhalt', '<div id="leer">Hier entsteht nach dem ersten Rennen oder der ersten Sicherung ein Vorschlag für die nächste Stunde.</div>');
  const P = planen(A),
    g = P.gemeinsam,
    sg = g && thema(g.k);
  const fehler = (u) => (u.fehler.length ? `<p>Häufige Fehler: ${u.fehler.map(([f, n]) => f + ' (' + n + ')').join(', ')}</p>` : '');
  let h = '<h2>Vorschlag für die nächste Stunde</h2><div class="karten">';
  h += g
    ? `<div class="k gross"><h3>Gemeinsam beginnen: ${themaName(g.k)}</h3><p>${g.ueben.length + g.wackelt.length} von ${g.n} sind hier noch nicht sicher.</p>${fehler(g)}${sg ? `<p>Buch: ${sg.buch === '–' ? 'keine Seite, siehe Arbeitsheft Kapitel ' + sg.n : sg.buch}. Arbeitsheft: ${sg.basis.slice(0, 2).join(', ')}.${sg.hilfe ? ' Hilfekarte „' + sg.hilfe + '“.' : ''}</p>` : ''}</div>`
    : '<div class="k gross"><h3>Kein Thema für alle</h3><p>Die Schwierigkeiten sind verteilt. Beginne direkt mit den Gruppen.</p></div>';
  h += P.gruppen
    .map(([k, ps]) => {
      const s = thema(k),
        u = A.uebersicht.find((u) => u.k === k);
      return `<div class="k"><h3>Gruppe: ${themaName(k)}</h3><p>${leute(ps)}</p>${u === g ? '' : fehler(u)}${s ? `<p>Arbeitsheft: ${heft(k, ['basis'])}, danach ${s.mittel.slice(0, 3).join(', ')}${s.hilfe && u !== g ? '. Hilfekarte „' + s.hilfe + '“' : ''}</p>` : '<p>Im Rennspiel unter „Grundlagen“ üben.</p>'}</div>`;
    })
    .join('');
  if (P.weiter.length) {
    const ex = da.flatMap((u) => thema(u.k)?.extra || []);
    h += `<div class="k"><h3>Kann weitergehen</h3><p>${leute(P.weiter)}</p><p>${ex.length ? 'Arbeitsheft ●●●: ' + ex.slice(0, 4).join(', ') + '. ' : ''}Oder als Hilfe für eine Gruppe einsetzen.</p></div>`;
  }
  h += '</div><h2 class="seite">Stand nach Themen</h2><div class="rolle"><table><tr><th>Figur</th><th>Name</th>' + A.themen.map((k) => `<th>${themaName(k)}</th>`).join('') + '</tr>';
  h += A.alle
    .map(
      (p) =>
        `<tr><td>${wer(p)}</td><td>${namensfeld(p)}</td>${A.themen
          .map((k) => {
            const a = p.arten[k];
            return a
              ? `<td>${marke(a.stand)}<small>${[a.fragen[1] && 'Sicherung ' + a.fragen[0] + '/' + a.fragen[1], a.tore[1] && 'Rennen ' + a.tore[0] + '/' + a.tore[1]].filter(Boolean).join(', ')}</small></td>`
              : '<td>–</td>';
          })
          .join('')}</tr>`,
    )
    .join('');
  h += '</table></div><small>So wird gerechnet: Eine Antwort in der Sicherung zählt doppelt so viel wie ein Tor im Rennen. Ab 80 % steht „sicher“, ab 50 % „wackelt“, darunter „üben“. Einzelne Antworten können geraten sein. Nimm den Stand als Hinweis, nicht als Note.</small>';
  setze('pInhalt', h);
}
function malen() {
  const A = auswerten(t.runden, t.loesung ? t.sicherungen : []);
  el('lage').textContent = { open: 'Warten auf den Start', racing: 'Rennen läuft', end: 'Rennen beendet' }[t.mode] + (t.sicherung.phase === 'offen' ? ' · Sicherung läuft' : '');
  rennen(A);
  sicherung(A);
  planung(A);
}
function zeige(s) {
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-selected', b.dataset.s === s);
  for (const x of document.querySelectorAll('main section')) x.hidden = x.id !== 's-' + s;
  location.hash = s;
}
document.querySelector('nav').onclick = (e) => e.target.dataset.s && zeige(e.target.dataset.s);
document.oninput = (e) => {
  const k = e.target.dataset.n;
  if (!k) return;
  namen[k] = e.target.value.trim();
  try {
    sessionStorage.setItem(merk, JSON.stringify(namen));
  } catch {}
};
el('druck').onclick = () => print();
// Die Tafel im selben Browser antwortet über einen Kanal, der diesen Rechner nicht verlässt.
const kanal = new BroadcastChannel('LinearDrift.lehrer');
const tafel = new URLSearchParams(location.search).get('tafel');
let zuletzt = 0;
kanal.onmessage = ({ data }) => {
  if (!data.stand || data.von !== tafel) return;
  zuletzt = Date.now();
  t = data.stand;
  if (t.loesung) for (const k in t.loesung) loesungDazu(k, t.loesung[k]);
  if (merk !== 'LinearDrift.namen.' + t.sitzung) {
    merk = 'LinearDrift.namen.' + t.sitzung;
    namen = {};
    try {
      namen = JSON.parse(sessionStorage.getItem(merk)) || {};
    } catch {}
  }
  malen();
};
function holen() {
  kanal.postMessage({ frage: tafel });
  if (Date.now() - zuletzt > 4000) el('lage').textContent = 'Keine Verbindung. Öffne die Tafel im selben Browser.';
}
zeige(['rennen', 'sicherung', 'planung'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'rennen');
holen();
setInterval(holen, 1000);
