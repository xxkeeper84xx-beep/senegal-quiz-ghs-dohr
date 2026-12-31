'use strict';
const el = (id) => document.getElementById(id);
themenListe(el('topic'));
let data = null,
  stamp = '',
  lastLink = '',
  busy = false,
  info = '',
  lastTime = 0;
function qr() {
  const url = parent.adresse('./?raum=' + data.code);
  el('netz').textContent = data.netz;
  if (url === lastLink) return;
  lastLink = url;
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  el('qr').innerHTML = code.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  el('link').textContent = url;
}
function write(t) {
  const waiting = t.mode === 'open',
    done = t.mode === 'end',
    s = t.rows,
    online = s.filter((p) => p.active).length,
    N = s.length;
  el('members').textContent = waiting
    ? online + ' / 24 bereit'
    : s.filter((p) => p.done).length + ' / ' + N + ' im Ziel';
  el('stat').textContent = waiting
    ? 'Klassencup'
    : done
      ? 'Zieleinlauf'
      : t.delay > 0
        ? 'Start in ' + Math.ceil(t.delay / 1000)
        : 'Sonnenpass · ' +
          Math.floor(-t.delay / 60000) +
          ':' +
          String(Math.floor(-t.delay / 1000) % 60).padStart(2, '0');
  el('go').textContent = waiting ? 'Rennen starten' : done ? 'Nächste Runde' : 'Rennen beenden';
  el('go').disabled = waiting && online === 0;
  for (let a of ['invite', 'topicBox', 'paceBox']) el(a).hidden = !waiting;
  el('wrap').className = waiting ? '' : 'fill';
  el('new').hidden = el('sichern').hidden = t.mode === 'racing';
  el('info').textContent = waiting
    ? ''
    : el('topic').selectedOptions[0].text +
      ' · ' +
      el('pace').selectedOptions[0].text +
      (done ? ' · Rang nach Zieleinlauf' : ' · 12 Tore');
  el('note').textContent = Date.now() - lastTime < 3600 ? info : '';
  if (waiting) qr();
  let hash = JSON.stringify([t.mode, t.round, s]);
  if (hash === stamp) return;
  stamp = hash;
  let dest = el('board');
  dest.className = waiting ? 'lobby' : done ? 'race compact' : 'race';
  el('strecke').hidden = waiting || done;
  if (!waiting && !done) streckeMalen(el('strecke'), s);
  dest.style.setProperty('--cols', N <= 6 ? 1 : 2);
  dest.style.setProperty('--rows', Math.max(6, N <= 6 ? N : Math.ceil(N / 2)));
  if (waiting) {
    dest.innerHTML = s.length
      ? s
          .map((p) => {
            let f = garage[p.id];
            return (
              '<div class="row ' +
              (p.active ? '' : 'off') +
              '"><img alt="" src="' +
              f.kart +
              '"><div><b>' +
              f.name +
              '</b><span>' +
              (p.active ? 'Bereit' : 'Offline') +
              '</span></div><button title="Platz freigeben" aria-label="' +
              f.name +
              ' entfernen" data-remove="' +
              p.id +
              '">×</button></div>'
            );
          })
          .join('')
      : '<div id="blank">Wer ist zuerst am Start?</div>';
  } else {
    dest.innerHTML = s
      .map((p) => {
        const f = garage[p.id];
        return (
          '<div class="row ' +
          (p.active ? '' : 'off') +
          '"><div class="num">' +
          p.rank +
          '.</div><b class="name">' +
          f.name +
          '<span>' +
          (p.done
            ? (p.time / 1000).toFixed(1).replace('.', ',') + ' s'
            : !p.active
              ? 'Offline'
              : done
                ? 'Offen'
                : 'Tor ' + Math.min(12, p.gates + 1)) +
          ' · ' + p.correct + ' richtig' +
          '</span></b><div class="lane" style="--p:' +
          Math.min(99, (100 * p.distance) / 2010) +
          '%"><i></i><img alt="" src="' +
          f.kart +
          '"></div><div class="pts">' +
          p.points +
          '</div></div>'
        );
      })
      .join('');
  }
  let top = s.filter((x) => x.done).slice(0, 3);
  el('cups').hidden = !done || !top.length;
  if (!el('cups').hidden) {
    el('cups').innerHTML = [top[1], top[0], top[2]]
      .filter(Boolean)
      .map(
        (p) =>
          '<div class="pod c' +
          p.rank +
          '"><img alt="" src="' +
          garage[p.id].kart +
          '">' +
          garage[p.id].name +
          '<b>' +
          p.rank +
          '. Platz</b></div>',
      )
      .join('');
  }
}
async function call(action = 'state', props = {}) {
  if (busy && action === 'state') return;
  if (busy) {
    setTimeout(() => call(action, props), 120);
    return;
  }
  busy = true;
  try {
    const { status, daten: t } = parent.hostRuf({
      action,
      round: data?.round,
      topic: el('topic').value,
      pace: el('pace').value,
      ...props,
    });
    if (status !== 200) throw Error(t.error);
    if (!data || t.mode !== 'open') {
      el('pace').value = t.pace;
      el('topic').value = t.topic;
    }
    data = t;
    write(data);
  } catch (e) {
    info = e.message || 'Keine Verbindung.';
    lastTime = Date.now();
    el('note').textContent = info;
  } finally {
    busy = false;
  }
}
el('topic').onchange = () => {
  el('pace').value = tempoFuer(el('topic').value) || el('pace').value;
};
el('lehrer').onclick = () => parent.lehrer();
el('sichern').onclick = () => parent.zeigen('sicherung');
el('new').onclick = () => {
  if (!data.rows.length || confirm('Neuen QR-Code erzeugen und alle Plätze freigeben? Die Ergebnisse in der Lehreransicht werden dabei gelöscht.')) call('new');
};
el('board').onclick = (e) => {
  let b = e.target.closest('button[data-remove]');
  if (b && confirm('Platz für ' + garage[b.dataset.remove].name + ' freigeben?'))
    call('kick', { remove: Number(b.dataset.remove) });
};
el('go').onclick = () => {
  if (data.mode === 'racing' && !confirm('Rennen für alle jetzt beenden?')) return;
  call({ open: 'start', racing: 'stop', end: 'again' }[data.mode]);
};
async function bootTafel() {
  await Promise.allSettled(
    [
      ['Exo', 'exo-2', '900', 'italic'],
      ['Barlow', 'barlow', '700', 'normal'],
    ].map(async ([name, file, weight, style]) => {
      let x = new FontFace(name, 'url(assets/' + file + '.woff2)', { weight, style });
      await x.load();
      document.fonts.add(x);
    }),
  );
  call();
  setInterval(() => call(), 480);
}
bootTafel();
