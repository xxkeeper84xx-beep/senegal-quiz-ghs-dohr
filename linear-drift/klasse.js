// Die Klassenversion wird nur beim Öffnen eines gültigen Raumlinks aktiviert.
// Ohne Raumcode gibt es keine Verbindung zu anderen Geräten.
'use strict';
const cup = (() => {
  const code = new URLSearchParams(location.search).get('raum');
  if (!/^([0-9A-F]{8})$/.test(code) ) return null;
  const leitung = netz(code);
  const storage = 'LinearDrift.' + code;
  function get() {
    try {
      return JSON.parse(sessionStorage.getItem(storage)) || {};
    } catch {
      return {};
    }
  }
  function persist(o) {
    try {
      sessionStorage.setItem(storage, JSON.stringify(o));
    } catch {}
  }
  let key = get().key,
    me = null,
    activeRound = -1,
    busy = false,
    pending = false,
    failed = 0,
    err = '';
  function restore(state) {
    const mem = get(),
      r = game;
    if (mem.round !== state.round || mem.key !== key) return;
    r.s = mem.s;
    r.clock = mem.clock;
    r.x = mem.x;
    r.cx = mem.x;
    r.kx = mem.x;
    r.target = mem.target;
    r.left = 0;
    r.v = r.base;
    r.score = mem.score;
    r.tokens = mem.tokens;
    r.combo = mem.combo;
    r.best = mem.best;
    r.right = mem.right;
    for (let ix of mem.picks) {
      r.lessons.submit(r.next, ix);
      r.idx++;
      showNextGate();
    }
    r.coinsAt = r.pickup.filter((item) => item.s + 21 < r.s).length;
    r.lastRamp = ramps.filter((pt) => pt < r.s).length - 1;
    if (mem.done) {
      r.finalTime = mem.time;
      r.done = true;
      results();
      return;
    }
    openScreen('run');
    visible('raceStart', false);
    highlight();
    textAt('meter', r.idx >= 12 ? 'Ziel' : 'Tor ' + (r.idx + 1) + ' / 12');
    if (r.idx < gateCount && r.s >= gateAt(r.idx) - 114) {
      let s = r.s;
      activate();
      r.s = s;
      r.elapsed = (s - gateAt(r.idx) + 114) / r.v;
    }
    r.v = mem.speed || r.base;
    r.boost = mem.boost || 0;
    r.brake = mem.brake || 0;
    if (r.pickup[r.coinsAt]) r.pickup[r.coinsAt].got = mem.picked || [false, false, false, false, false];
  }
  function remember() {
    if (!game || activeRound < 0 || ui.mode === 'count' || me === null) return;
    let r = game;
    persist({
      key,
      round: activeRound,
      s: r.s,
      x: r.x,
      clock: r.clock,
      target: r.target,
      combo: r.combo,
      best: r.best,
      right: r.right,
      score: r.score,
      tokens: r.tokens,
      done: r.done,
      time: r.finalTime,
      picks: r.lessons.log.map((t) => t.index),
      boost: r.boost,
      brake: r.brake,
      speed: r.v,
      picked: r.pickup[r.coinsAt]?.got,
    });
  }
  function status(msg) {
    textAt('cupText', msg);
  }
  function lobby(t) {
    if (activeRound !== -1 || game) {
      clean();
      game = null;
      person = null;
      activeRound = -1;
      engineState();
    }
    if (me === null) {
      if (ui.mode !== 'garage') {
        openScreen('garage');
        $('garage').querySelector('h2').textContent = 'Freie Figur wählen';
      }
      for (let [i, b] of roster.entries()) {
        let taken = t.rows.some((p) => i === p.id);
        b.disabled = taken;
        b.classList.toggle('chosen', false);
        b.title = taken ? 'Bereits vergeben' : garage[i].name;
        b.onclick = () => sync('join', { id: i });
      }
      textAt('seatInfo', err || 'Klassencup · ' + t.rows.length + ' von 24 Plätzen belegt');
      return;
    }
    if (ui.mode !== 'waiting' || ui.driver !== me) {
      choose(me);
      openScreen('waiting');
      $('cupKart').src = garage[me].kart;
    }
    visible('change', true);
    textAt('cupName', garage[me].name);
    status('Du bist bereit. Die Lehrkraft startet das Rennen.');
    textAt('cupCount', t.rows.filter((p) => p.active).length + ' von 24 bereit');
  }
  function syncRivals(t) {
    if (!game) return;
    let o = t.rows.find((p) => p.id === me);
    if (!o) return;
    game.rank = o.rank;
    game.total = t.rows.length;
    textAt('maxDrivers', '/ ' + t.rows.length);
    let nearest = t.rows
      .filter(
        (p) => p.id !== me && !p.done && p.active && p.distance - game.s < 123 && p.distance - game.s > -10,
      )
      .sort((a, b) => abs(a.distance - game.s) - abs(b.distance - game.s))
      .slice(0, 5);
    for (let a of game.rivals) if (!nearest.some((b) => a.n === b.id)) a.k.root.visible = false;
    game.rivals = nearest.map((p) => {
      const alt = game.rivals.find((x) => x.n === p.id);
      if (!alt) car(p.id, true).f = null;
      let b = alt || {
        n: p.id,
        k: car(p.id, true),
        s: p.distance,
        x: lane(p.lane),
        steer: 0,
      };
      b.dest = p.distance;
      b.l = p.lane;
      b.fresh = 0;
      return b;
    });
  }
  function show(t) {
    me = t.me;
    visible('cupNet', false);
    if (t.mode === 'open') {
      lobby(t);
      return;
    }
    if (me === null) {
      if (game) {
        clean();
        game = null;
        person = null;
        activeRound = -1;
        engineState();
      }
      openScreen('waiting');
      textAt('cupName', 'Klassencup');
      $('cupKart').src = garage[ui.driver].kart;
      visible('change', false);
      status('Dein Platz ist noch nicht reserviert. Warte auf die nächste Runde.');
      textAt('cupCount', '');
      return;
    }
    if (activeRound !== t.round) {
      if (t.mode === 'end' && get().round !== t.round) {
        openScreen('waiting');
        textAt('cupName', 'Runde beendet');
        visible('change', false);
        $('cupKart').src = garage[me].kart;
        status('Warte auf die nächste Runde.');
        textAt('cupCount', '');
        return;
      }
      activeRound = t.round;
      choose(me);
      $('pace').value = t.pace;
      $('topic').value = t.topic;
      startRace([], t.seed);
      game.total = t.rows.length;
      game.left = clamp(t.delay / 1000, 0.001, 3.2);
      game.rank = t.rows.find((p) => p.id === me)?.rank || 1;
      textAt('maxDrivers', '/ ' + game.total);
      restore(t);
    }
    $('zurSicherung').href = 'sicherung.html?raum=' + code;
    visible('zurSicherung', !!t.sichern && ui.mode === 'finish');
    syncRivals(t);
    if (ui.mode === 'count') {
      game.left = min(game.left, max(t.delay * 0.001, 0.001));
      textAt('raceStart', min(3, Math.ceil(game.left)));
    }
    if (t.mode === 'end' && ui.mode !== 'finish') {
      if (!game.done) game.finalTime = game.clock;
      results();
    }
    if (ui.mode === 'finish') {
      let n = t.rows.filter((p) => p.done).length;
      textAt(
        'cupResult',
        t.mode === 'end'
          ? 'Runde beendet. Die nächste Runde startet an der Tafel.'
          : n + ' von ' + t.rows.length + ' im Ziel. Warte auf die anderen.',
      );
      textAt(
        'finTitle',
        game.done
          ? t.mode === 'end' && game.rank === 1
            ? 'Sieg am Sonnenpass!'
            : 'Ziel erreicht!'
          : 'Runde beendet',
      );
      $('report').querySelector('strong').textContent = game.done ? game.rank + ' / ' + game.total : '–';
    }
  }
  async function sync(route = 'sync', fields = {}) {
    if (busy) {
      if (route === 'join' || fields.leave) {
        if (!pending)
          pending = setTimeout(() => {
            pending = false;
            sync(route, fields);
          }, 160);
      }
      return;
    }
    busy = true;
    try {
      let r = game,
        data = null;
      if (activeRound !== -1 && r && ui.mode !== 'count' && (ui.mode !== 'finish' || r.done)) {
        remember();
        data = {
          distance: clamp(Math.floor(r.s), 0, len),
          lane: r.target,
          gates: r.idx,
          correct: r.right,
          wahl: r.lessons.log.map((t) => t.index).join(''),
          points: r.score,
          time: Math.round((r.done ? r.finalTime : r.clock) * 1000),
          done: r.done,
        };
      }
      let res = await leitung.ruf(route, { code, key, round: activeRound, data, ...fields });
      let t = res.daten;
      if (res.status !== 200) {
        if (res.status === 404) {
          clean();
          game = null;
          person = null;
          activeRound = -1;
          openScreen('waiting');
          engineState();
          visible('change', false);
          $('cupKart').src = garage[ui.driver].kart;
          textAt('cupName', 'Raum geschlossen');
          textAt('cupCount', '');
          status(t.error);
          return;
        }
        err = t.error;
        textAt('seatInfo', err);
        setTimeout(() => {
          err = '';
        }, 3200);
        return;
      }
      failed = 0;
      if (t.key) {
        key = t.key;
        persist({ key });
      }
      if (t.me === null && key) {
        key = null;
        persist({});
      }
      show(t);
    } catch (e) {
      if (++failed >= 2) {
        visible('cupNet', true);
        textAt('cupNet', game ? 'Verbindung wird wiederhergestellt …' : leitung.grund() || 'Verbindung zur Tafel wird aufgebaut …');
      }
    } finally {
      busy = false;
    }
  }
  function bootRoom() {
    $('garage').querySelector('button[data-back]').hidden = true;
    $('pause').hidden = true;
    $('finish').querySelector('.buttons').hidden = true;
    visible('cupResult', true);
    $('change').onclick = () => sync('sync', { leave: true });
    $('cupSound').onclick = () => {
      toggleSound();
      textAt('cupSound', ui.mute ? 'Ton einschalten' : 'Ton ausschalten');
    };
    openScreen('waiting');
    $('cupKart').src = garage[7].kart;
    status('Plätze werden geladen …');
    sync();
    setInterval(() => sync(), 420);
    addEventListener('online', () => sync());
    addEventListener('pagehide', remember);
  }
  function move(g, dt) {
    for (let b of g.rivals) {
      b.fresh += dt;
      // Auf gleicher Höhe in derselben Spur nebeneinander statt ineinander darstellen
      const nah = abs(b.s - g.s) < 4 && b.l === g.target;
      b.versatz = lin(b.versatz || 0, nah ? (b.l === 3 || (b.l && b.x < g.x) ? -2.2 : 2.2) : 0, 1 - Math.exp(-6 * dt));
      let dx = lane(b.l) + b.versatz - b.x;
      b.x += clamp(dx * 8, -18, 18) * dt;
      b.steer = lin(b.steer, clamp(dx * 0.34, -0.87, 0.87), 1 - Math.exp(-7 * dt));
      b.s = lin(b.s, b.dest + min(b.fresh, 0.49) * g.base, 1 - Math.exp(-7 * dt));
    }
  }
  return { bootRoom, move, remember };
})();
