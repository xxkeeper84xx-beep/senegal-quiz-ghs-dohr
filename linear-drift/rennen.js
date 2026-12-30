// Linear Drift • Lokales Einzelrennen. Simulation und Darstellung sind getrennt.
'use strict';
const $ = (id) => document.getElementById(id),
  isTouch = matchMedia('(pointer:coarse)').matches,
  reduce = matchMedia('(prefers-reduced-motion:reduce)').matches,
  fx = $('fx'),
  ctx = fx.getContext('2d'),
  ui = { w: 1, h: 1, ratio: 1, t: 0, mode: 'load', driver: 7, mute: true, debug: false, quality: 1.45 };
let game = null,
  person = null,
  training = [],
  prevClock = 0,
  lastPaint = -1,
  roster = [],
  dust = [],
  perf = 0,
  countFrames = 0;
const icon = (id) => '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>';
const secs = (x) =>
  Math.floor(x / 60) + ':' + ((Math.floor(x) % 60) + '').padStart(2, '0') + ',' + (Math.floor(x * 10) % 10);
const fmt = (x) => x.toLocaleString('de-DE'),
  positions = [0, 1, 2, 3],
  buttons = [];
function textAt(id, value) {
  let b = $(id),
    s = String(value);
  if (b.textContent !== s) b.textContent = s;
}
function visible(id, b) {
  if ($(id).hidden === !!b) $(id).hidden = !b;
}
function openScreen(to) {
  for (let q of ['home', 'hud', 'garage', 'how', 'breaktime', 'finish', 'splash', 'waiting']) {
    let shown =
      q === to ||
      (q === 'home' && ['garage', 'how'].includes(to)) ||
      (q === 'hud' && ['run', 'breaktime', 'count', 'coast'].includes(to));
    visible(q, shown);
  }
  ui.mode = to;
  lastPaint = -1;
}
function fit() {
  ui.w = innerWidth;
  ui.h = innerHeight;
  ui.ratio = innerWidth / innerHeight;
  let dpr = min(window.devicePixelRatio || 1, ui.quality, sqrt(1900000 / (ui.w * ui.h)));
  render.setPixelRatio(dpr);
  render.setSize(ui.w, ui.h, false);
  let k = min(devicePixelRatio || 1, 1.67);
  fx.width = Math.floor(ui.w * k);
  fx.height = Math.floor(ui.h * k);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  camera.aspect = ui.ratio;
  camera.updateProjectionMatrix();
  lastPaint = -1;
}
addEventListener('resize', fit);
function choose(n) {
  ui.driver = mod(n, garage.length);
  const f = garage[ui.driver];
  $('photo').src = f.kart;
  $('photo').alt = f.name + ' · ' + f.type;
  textAt('name', f.name);
  textAt('type', f.type);
  for (let [i, b] of roster.entries()) b.classList.toggle('chosen', i === ui.driver);
  if (!reduce && ui.mode === 'home')
    $('photo').animate(
      [
        { opacity: 0.34, transform: 'translateX(-4%) scale(.97)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 208 },
    );
}
function controls() {
  for (let [i, entry] of garage.entries()) {
    let b = document.createElement('button');
    b.innerHTML = '<img alt="" loading="lazy" src="' + entry.kart + '"><span>' + entry.name + '</span>';
    b.setAttribute('aria-label', entry.name + ' im Fahrzeug ' + entry.type);
    b.onclick = () => {
      choose(i);
      openScreen('home');
    };
    roster.push(b);
    $('lineup').append(b);
  }
  $('prev').onclick = () => choose(ui.driver - 1);
  $('next').onclick = () => choose(ui.driver + 1);
  $('garageOpen').onclick = () => {
    openScreen('garage');
    roster[ui.driver].scrollIntoView({ block: 'nearest' });
  };
  $('help').onclick = () => openScreen('how');
  for (let b of document.querySelectorAll('[data-back]')) b.onclick = () => openScreen('home');
  $('start').onclick = () => startRace();
  $('again').onclick = () => startRace();
  $('restart').onclick = () => startRace(training);
  $('redo').onclick = () => startRace(game.lessons.mistakes());
  $('menu').onclick = $('abort').onclick = () => goHome();
  $('pause').onclick = $('resume').onclick = pause;
  $('sound').onclick = $('sound2').onclick = toggleSound;
  themenListe($('topic'));
  $('topic').onchange = () => {
    $('pace').value = tempoFuer($('topic').value) || $('pace').value;
  };
  for (let i of positions) {
    let b = document.createElement('button');
    b.style.setProperty('--c', laneCols[i]);
    b.innerHTML = '<i>' + (i + 1) + '</i><span></span>';
    $('pad').append(b);
    buttons.push(b);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      requestLane(i);
    });
    b.addEventListener('click', (e) => {
      if (e.detail === 0) requestLane(i);
    });
  }
  $('hud').addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button')) spin();
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    let k = e.key.toLowerCase();
    if (cup && ['garage', 'waiting', 'finish'].includes(ui.mode)) return;
    if (k === 'escape' && ['garage', 'how'].includes(ui.mode)) {
      openScreen('home');
      return;
    }
    if (k === 'escape' || k === 'p') {
      if (!e.repeat) pause();
      return;
    }
    if (ui.mode === 'home') {
      if (k === 'arrowleft' || k === 'arrowright') {
        e.preventDefault();
        choose(ui.driver + (k === 'arrowleft' ? -1 : 1));
      }
      if (k === 'enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        startRace();
      }
      return;
    }
    if (ui.mode !== 'run' && ui.mode !== 'count') return;
    if (['1', '2', '3', '4', 'arrowleft', 'arrowright', 'a', 'd', ' '].includes(k)) {
      e.preventDefault();
      if (e.repeat) return;
      if (k === ' ') spin();
      else if (/^[1-4]$/.test(k)) requestLane(+k - 1);
      else requestLane(clamp(game.target + (k === 'a' || k === 'arrowleft' ? -1 : 1), 0, 3));
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ['run', 'count'].includes(ui.mode)) pause();
  });
}
function requestLane(num) {
  if (!['run', 'count'].includes(ui.mode) || num < 0 || num > 3) return;
  if (game.target !== num) beep(370, 180, 0.055, 0.11);
  game.target = num;
  highlight();
}
function highlight() {
  for (let [j, b] of buttons.entries()) {
    b.classList.toggle('active', game.target === j);
    b.setAttribute('aria-pressed', j === game.target ? 'true' : 'false');
  }
}
function setButtons(q) {
  $('pad').classList.toggle('waiting', !q);
  for (let [i, b] of buttons.entries()) {
    const v = q ? zahl(q.answers[i]) : '';
    b.querySelector('span').innerHTML = q ? v : icon('go');
    b.setAttribute('aria-label', 'Spur ' + (i + 1) + (q ? ' · ' + v : ''));
  }
  highlight();
}
function pause() {
  if (cup) return;
  if (ui.mode === 'breaktime') {
    openScreen(game.before);
    prevClock = performance.now();
    soundInit();
  } else if (ui.mode === 'run' || ui.mode === 'count') {
    game.before = ui.mode;
    openScreen('breaktime');
  }
  engineState();
}
const pool = new Map();
function car(n, mini) {
  const id = n + (mini ? 100 : 0);
  if (!pool.has(id)) pool.set(id, makeKart(n, mini));
  let m = pool.get(id);
  m.root.visible = true;
  return m;
}
function clean() {
  for (let k of pool.values()) k.root.visible = false;
  hoop.visible = false;
  stars.forEach((a) => (a.visible = false));
  dust = [];
  wolkenWeg();
  ctx.clearRect(0, 0, ui.w, ui.h);
}
function goHome() {
  clean();
  person = null;
  game = null;
  training = [];
  openScreen('home');
  engineState();
  choose(ui.driver);
}
function startRace(practice = [], fixedSeed) {
  clean();
  training = practice.slice();
  soundInit();
  document.activeElement?.blur();
  const time = Number($('pace').value),
    v = 114 / time;
  const seed = fixedSeed ?? (Math.random() * 4294967296) >>> 0;
  game = {
    s: -7,
    x: -2,
    target: 1,
    cx: -2,
    vx: 0,
    kx: -2,
    dir: 0,
    v: 0,
    base: v,
    roundTime: time,
    clock: 0,
    left: 3,
    boost: 0,
    brake: 0,
    boostFX: 0,
    q: null,
    idx: 0,
    feedback: 0,
    elapsed: 0,
    rank: 6,
    score: 0,
    combo: 0,
    best: 0,
    right: 0,
    tokens: 0,
    coinsAt: 0,
    lastRamp: -1,
    trick: false,
    angle: 0,
    air: null,
    land: 0,
    camH: 0,
    stuntTime: 0,
    spinPending: false,
    lessons: drawTasks($('topic').value, seed, practice),
    type: $('topic').value,
    rivals: [],
    pickup: [],
    done: false,
  };
  person = car(ui.driver, false);
  const selectIds = [1, 2, 14, 11, 8, 7, 5].filter((n) => n !== ui.driver).slice(0, 5);
  if (!cup)
    for (let i = 0; i < 5; i++) {
      let n = selectIds[i],
        l = [2, 0, 3, 1, 2][i],
        s = [-5, -3, 0.5, 2.7, 5.6][i];
      game.rivals.push({
        n,
        k: car(n, true),
        s,
        x: lane(l),
        l,
        bias: [0.93, 0.972, 0.996, 1.015, 1.035][i],
        phase: i * 4.128,
        steer: 0,
        versatz: 0,
        wunsch: null,
        ansage: 0,
        next: 33 + i * 39,
      });
    }
  person.f = null;
  for (const b of game.rivals) b.k.f = null;
  game.pickup = Array.from({ length: 12 }, (_, i) => ({
    s: step * i + (i % 2 === 0 ? 62 : 67),
    l: [2, 1, 0, 3, 2, 0, 1, 2, 3, 1, 0, 2][i],
    got: [false, false, false, false, false],
  }));
  for (let id of ['graph', 'quiz', 'message', 'feedback', 'streak', 'repeat']) visible(id, false);
  visible('raceStart', true);
  visible('pad', true);
  textAt('raceStart', '3');
  textAt('meter', 'Tor 1 / 12');
  textAt('score', '0');
  textAt('coins', '0');
  setButtons(null);
  showNextGate();
  openScreen('count');
  beep(392, 360, 0.172, 0.31);
  prevClock = performance.now();
}
function showNextGate() {
  if (game.idx >= gateCount) {
    hoop.visible = false;
    game.next = null;
    return;
  }
  game.next = game.lessons.next(game.idx);
  showTask(game.idx, game.next.answers);
}
function activate() {
  let r = game,
    q = (r.q = r.next);
  r.elapsed = 0;
  r.v = r.base;
  r.boost = 0;
  r.brake = 0;
  r.s = gateAt(r.idx) - 114;
  r.feedback = 0;
  visible('quiz', true);
  visible('raceStart', false);
  visible('feedback', false);
  visible('repeat', q.repeat);
  $('problem').classList.toggle('long', !!(q.sub || q.kopf));
  $('problem').classList.toggle('daten', /\d/.test(q.kopf || ''));
  graphZeigen(q.graph);
  $('problem').innerHTML = q.kopf
    ? '<em>' + q.kopf + '</em>' + q.zeile
    : q.sub
    ? '<em>Katheten a und b · Hypotenuse c</em>' + q.text.replace('   ', ', ') + ' &nbsp; c = ?'
    : q.text + ' = ?';
  setButtons(q);
}
// Graph einer Aufgabe als kleine Tafel links unter der Platzierung
function graphZeigen(f) {
  $('graph').hidden = !f;
  if (f) $('graph').innerHTML = graphBild(f);
}
function grade() {
  const r = game,
    q = r.q;
  // Sobald eine Zahl gewählt ist, zählt sie auch beim letzten Lenkeinschlag.
  const ok = r.lessons.submit(q, r.target);
  r.q = null;
  r.idx++;
  const extra = r.combo >= 2 ? 30 : 0;
  let gain = 150 + extra;
  if (ok) {
    r.right++;
    r.combo++;
    r.best = max(r.combo, r.best);
    r.score += gain;
    r.boost = min(1.48, r.roundTime * 0.24);
    r.brake = 0;
    klang.turbo();
    sprinkle(31, true);
  } else {
    r.combo = 0;
    r.brake = 1.25;
    r.boost = 0;
    klang.falsch();
  }
  r.feedback = ok ? min(1.48, r.roundTime * 0.243) : 1.97;
  let fb = $('feedback');
  fb.className = ok ? 'good' : 'bad';
  fb.innerHTML = (ok ? 'Richtig! +' + gain : 'Lösung') + '<small>' + solution(q) + '</small>';
  visible('feedback', true);
  visible('quiz', false);
  graphZeigen(null);
  setButtons(null);
  r.gateCleared = r.s + 12;
  textAt('meter', r.idx >= gateCount ? 'Ziel' : 'Tor ' + (r.idx + 1) + ' / ' + gateCount);
}
function spin() {
  if (ui.mode !== 'run') return;
  let g = game;
  if (g.air && g.air.t < g.air.life * 0.58 && !g.trick) {
    g.trick = true;
    g.trickFrom = g.air.t;
    beep(240, 680, 0.19, 0.16);
  } else if (ramps.some((s) => s >= g.s && s - g.s <= 14)) g.spinPending = true;
}
function jump(dt) {
  let g = game;
  g.land = max(0, g.land - dt);
  const next = ramps[g.lastRamp + 1],
    atRamp = next - g.s < 13 && next >= g.s;
  if (next !== undefined && g.s >= next) {
    g.lastRamp++;
    // Absprung aus Rampenwinkel und Tempo, danach freier Flug
    const b = flugbahn(g.v);
    g.air = { t: 0, life: b.life, vy: b.vy, gravity: b.g };
    g.trick = false;
    if (g.spinPending) {
      g.spinPending = false;
      spin();
    }
    klang.absprung();
  }
  let h = 0,
    tilt = 0,
    twist = 0;
  if (atRamp) {
    let x = 1 - (next - g.s) / 13;
    h = 1.59 * x * x;
    tilt = 0.24 * x;
  }
  if (g.air) {
    const a = g.air;
    a.t += dt;
    h = 1.59 + a.vy * a.t - 0.5 * a.gravity * a.t * a.t;
    tilt = lin(0.24, -0.07, smooth(a.t / a.life));
    if (g.trick) twist = TAU * smooth((a.t - g.trickFrom) / (a.life - g.trickFrom));
    if (a.t >= a.life) {
      h = 0;
      tilt = 0;
      g.air = null;
      g.land = 0.28;
      twist = 0;
      g.stoss = 1.5 + 0.16 * a.gravity * a.life;
      klang.landung();
      if (g.trick) {
        g.score += 50;
        g.stuntTime = 0.92;
        sprinkle(12, true);
        beep(700, 1070, 0.16, 0.22);
      }
    }
  }
  g.h = h;
  g.tilt = tilt;
  g.angle = twist;
  g.camH = lin(g.camH, h, 1 - Math.exp(-7 * dt));
  g.stuntTime = max(0, g.stuntTime - dt);
  let hint = atRamp || (g.air && g.air.t < g.air.life * 0.58 && !g.trick);
  visible('message', (hint || g.stuntTime > 0) && !g.feedback);
  if (hint || g.stuntTime)
    textAt('message', g.stuntTime ? '360°  +50' : isTouch ? 'Für Trick tippen' : 'Trick mit Leertaste');
}
function pickups() {
  let g = game,
    b = g.pickup[g.coinsAt];
  if (!b) return;
  for (let i = 0; i < 5; i++) {
    let delta = b.s + 4 * i - g.s;
    if (!b.got[i] && delta < 1.12 && delta > -1.64 && abs(g.x - lane(b.l)) < 1.66) {
      b.got[i] = true;
      g.score += 10;
      g.tokens++;
      klang.muenze();
      sprinkle(6, false);
    }
  }
  if (g.s > b.s + 21) g.coinsAt++;
}
function traffic(dt) {
  let g = game;
  if (cup) return cup.move(g, dt);
  const frei = (b, j) =>
    !g.rivals.some((t) => t !== b && abs(t.s - b.s) < 8 && (t.l === j || t.wunsch === j)) &&
    !(abs(b.s - g.s) < 8 && (j === g.target || abs(g.x - lane(j)) < 2.2));
  for (let [i, b] of g.rivals.entries()) {
    let dist = b.s - g.s;
    let v = g.base * b.bias * (1 + 0.043 * sin(g.clock * 1.24 + b.phase)),
      factor = clamp(1.02 - dist * 0.00074, 0.926, 1.072);
    if (g.clock < 1) v *= 0.72 + 0.28 * g.clock;
    // Fast auf gleicher Höhe und seitlich zu nah: Abstand schaffen, statt ineinander zu fahren
    const nah = abs(dist) < 4.2 && abs(b.x - g.x) < 2.35;
    b.druck = lin(b.druck || 0, nah ? (dist >= 0 ? 1 : -1) * (4.4 - abs(dist)) * 3.2 : 0, 1 - Math.exp(-7 * dt));
    for (const t of g.rivals)
      if (t !== b && t.l === b.l && t.s > b.s && t.s - b.s < 5.4) v *= 0.9;
    b.v = v * factor + b.druck;
    b.s += dt * b.v;
    // Spurwechsel erst ankündigen (Blinker), dann fahren
    if (b.wunsch === null && b.s > b.next) {
      const wanted = b.l + (b.l === 0 ? 1 : b.l === 3 ? -1 : i % 2 ? 1 : -1);
      b.next = b.s + 156 + 17 * i;
      if (abs(dist) > 8 && frei(b, wanted)) {
        b.wunsch = wanted;
        b.ansage = 0.75;
      }
    }
    // Dem eigenen Fahrzeug die gewählte Spur und die Sicht auf die Zahl freigeben
    if (dist > -17 && dist < 17 && (b.wunsch ?? b.l) === g.target) {
      const ziel = positions.filter((j) => j !== g.target && abs(j - b.l) === 1 && frei(b, j));
      if (ziel.length) {
        b.wunsch = ziel.sort((x, y) => abs(x - 1.5) - abs(y - 1.5))[0];
        b.ansage = min(b.ansage > 0 ? b.ansage : 9, abs(dist) < 6 ? 0.12 : 0.45);
      }
    }
    if (b.wunsch !== null) {
      b.ansage -= dt;
      if (b.ansage <= 0) {
        if (frei(b, b.wunsch)) b.l = b.wunsch;
        b.wunsch = null;
        b.ansage = 0;
      }
    }
    b.versatz = lin(b.versatz, nah ? (b.x >= g.x ? 1 : -1) * 0.55 : 0, 1 - Math.exp(-6 * dt));
    b.vx = b.vx || 0;
    const dx = clamp(lane(b.l) + b.versatz, -6.6, 6.6) - b.x;
    b.vx += (dx * 20 - b.vx * 8.6) * dt;
    b.x += b.vx * dt;
  }
  if (!g.done) g.rank = 1 + g.rivals.filter((b) => b.s > g.s).length;
}
function update(dt) {
  let g = game;
  if (ui.mode === 'count') {
    let prev = Math.ceil(g.left);
    g.left -= dt;
    let now = Math.ceil(g.left);
    if (now !== prev && now > 0) {
      textAt('raceStart', now);
      beep(392, 360, 0.172, 0.31);
    }
    if (now <= 0) {
      textAt('raceStart', 'LOS!');
      openScreen('run');
      beep(700, 950, 0.4, 0.36);
    }
    return;
  }
  if (ui.mode === 'coast') {
    g.clock += dt;
    g.coast += dt;
    g.s += g.v * dt;
    g.v *= Math.exp(-2.2 * dt);
    traffic(dt);
    if (g.coast > 1.17) results();
    return;
  }
  if (ui.mode !== 'run') return;
  g.clock += dt;
  g.boost = max(0, g.boost - dt);
  g.brake = max(0, g.brake - dt);
  g.feedback = max(0, g.feedback - dt);
  if (!g.feedback) visible('feedback', false);
  if (g.clock > 0.83) visible('raceStart', false);
  // Lenken als gedämpfte Feder: weich anlenken, sauber in der Spurmitte ankommen.
  // Kurz vor dem Tor wird die Bewegung schneller, damit das Fahrzeug durch die gewählte Antwort fährt.
  const zumTor = g.q ? g.roundTime - g.elapsed : 1,
    w = clamp(3.4 / max(0.05, zumTor), 7.4, 34),
    dx = lane(g.target) - g.x,
    grenze = max(17, abs(dx) / max(0.06, zumTor));
  g.vx = clamp(g.vx + (dx * w * w - 2 * w * 0.94 * g.vx) * dt, -grenze, grenze);
  g.x += g.vx * dt;
  g.cx = lin(g.cx, g.x, 1 - Math.exp(-5.4 * dt));
  g.kx = lin(g.kx, g.x, 1 - Math.exp(-9 * dt));
  if (g.q) {
    g.elapsed = min(g.elapsed + dt, g.roundTime);
    g.v = g.base;
    g.s = gateAt(g.idx) - 114 + g.v * g.elapsed;
    if (g.elapsed >= g.roundTime - 1e-6) grade();
  } else {
    let factor = g.boost > 0 ? 1.66 : g.brake > 0 ? 0.47 : 1;
    g.v = lin(g.v, g.base * factor, 1 - Math.exp(-(g.boost > 0 ? 5 : 3.4) * dt));
    g.s += g.v * dt;
    if (g.gateCleared && g.s >= g.gateCleared) {
      showNextGate();
      g.gateCleared = 0;
    }
    if (g.idx < gateCount && g.s >= gateAt(g.idx) - 114) activate();
  }
  g.boostFX = lin(g.boostFX, g.boost > 0 ? 1 : 0, 1 - Math.exp(-dt * (g.boost > 0 ? 7 : 2.6)));
  jump(dt);
  pickups();
  traffic(dt);
  if (g.s >= len) {
    g.finalTime = g.clock;
    g.coast = 0;
    g.done = true;
    openScreen('coast');
    visible('raceStart', true);
    textAt('raceStart', 'ZIEL!');
    visible('pad', false);
    visible('message', false);
    visible('feedback', false);
    sprinkle(92, true);
    klang.ziel();
  }
}

function results() {
  const r = game;
  openScreen('finish');
  ctx.clearRect(0, 0, ui.w, ui.h);
  dust = [];
  engineState();
  textAt('finTitle', r.rank === 1 && !cup ? 'Sieg am Sonnenpass!' : 'Ziel erreicht!');
  textAt('finScore', fmt(r.score) + ' Punkte');
  $('report').innerHTML = [
    ['Platz', r.rank + ' / ' + (r.total || 6)],
    ['Richtig', r.right + ' / ' + gateCount],
    ['Beste Serie', r.best],
    ['Zeit', secs(r.finalTime)],
  ]
    .map(([label, v]) => '<div><strong>' + v + '</strong><small>' + label + '</small></div>')
    .join('');
  $('winner').src = garage[ui.driver].pilot;
  const missed = r.lessons.mistakes();
  visible('redo', missed.length > 0);
  textAt(
    'reviewTitle',
    missed.length ? 'Zum Nachrechnen' : r.right === gateCount ? 'Alle Tore richtig!' : 'Dein Zwischenstand',
  );
  $('mistakes').innerHTML = missed.length
    ? missed.map((q) => '<span>' + solution(q) + '</span>').join('')
    : r.idx === gateCount
      ? 'Starke Runde, ' + garage[ui.driver].name + '! Du hast ' + r.tokens + ' Blitzmünzen gesammelt.'
      : 'Du hast ' + r.idx + ' von 12 Toren durchfahren.';
}
// Konfetti steigt an den Bildrändern auf; die Mitte mit Straße und Zahlen bleibt frei.
function sprinkle(n, burst) {
  if (reduce) return;
  for (let j = 0; j < n; j++) {
    const k = j % 2 ? 1 : -1;
    dust.push({
      x: ui.w * (0.5 + k * (0.43 + 0.08 * Math.random())),
      y: ui.h * (0.62 + 0.25 * Math.random()),
      vx: -k * ui.h * (0.02 + 0.13 * Math.random()),
      vy: -(0.45 + Math.random() * 0.75) * ui.h,
      phase: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 18,
      t: 0,
      life: 0.7 + Math.random() * 0.8,
      c: burst ? ['#ffdc19', '#00e2c8', '#f6427f', '#fff', '#33b7ff'][j % 5] : '#ffe45a',
      scale: ui.h * (0.005 + 0.004 * Math.random()),
    });
  }
}
function streaks(dt) {
  let g = game;
  ctx.clearRect(0, 0, ui.w, ui.h);
  let w = ui.w,
    h = ui.h;
  if (g.boostFX > 0.03 && !reduce) {
    let a = g.boostFX;
    let grd = ctx.createRadialGradient(w * 0.5, h * 0.47, h * 0.28, w * 0.5, h * 0.47, max(w, h) * 0.61);
    grd.addColorStop(0, 'rgba(0,135,255,0)');
    grd.addColorStop(1, 'rgba(150,220,255,' + 0.26 * a + ')');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      let ang = i * 2.35,
        t = mod(g.clock * 2 + i * 0.411, 1),
        p = 0.74 + t * 0.6;
      let dx = cos(ang) * w * 0.53,
        dy = sin(ang) * h * 0.59;
      ctx.strokeStyle = 'rgba(243,255,255,' + 0.62 * a * sin(t * PI) + ')';
      ctx.lineWidth = (((i % 3) + 1) * h) / 690;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + dx * p, h * 0.47 + dy * p);
      ctx.lineTo(w * 0.5 + dx * (p + 0.19), h * 0.47 + dy * (p + 0.19));
      ctx.stroke();
    }
  }
  for (let d of dust) {
    d.t += dt;
    d.x += d.vx * dt;
    d.vy += 1.36 * h * dt;
    d.y += d.vy * dt;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.phase + d.t * d.spin);
    ctx.globalAlpha = clamp(4 * (1 - d.t / d.life));
    ctx.fillStyle = d.c;
    ctx.fillRect(-d.scale, -d.scale * 0.5, d.scale * 2, d.scale);
    ctx.restore();
  }
  dust = dust.filter((p) => p.t < p.life);
}
function uiUpdate() {
  let g = game;
  textAt('rank', g.rank + '.');
  textAt('score', fmt(g.score));
  textAt('velocity', Math.round(g.v * 3.6));
  textAt('coins', g.tokens);
  karteMalen(g);
  // Nahe am Tor macht die Karte Platz, damit keine Antwort verdeckt wird
  const tor = g.gateCleared ? 0 : g.idx < gateCount ? gateAt(g.idx) - g.s : 99;
  $('karte').classList.toggle('weg', tor < 62);
  $('done').style.transform = 'scaleX(' + clamp(g.s / len) + ')';
  $('tach').firstElementChild.style.transform = 'scaleX(' + clamp(g.v / 54) + ')';
  if (g.q) $('timebar').style.transform = 'scaleX(' + clamp(1 - g.elapsed / g.roundTime) + ')';
  visible('streak', g.combo >= 2);
  if (g.combo >= 2) textAt('streak', g.combo + 'er-Serie');
}
// Höhe und Neigung eines Fahrzeugs an der Stelle s, wenn es ohne Trick über die Rampen fährt
function sprung(s) {
  const b = flugbahn(game.base);
  for (const a of ramps) {
    const d = s - a;
    if (d >= -RAMPE.lang && d <= 0) {
      const x = d / RAMPE.lang + 1;
      return [RAMPE.hoch * x * x, 0.24 * x];
    }
    if (d > 0 && d < b.life * game.base) {
      const u = d / game.base;
      return [max(0, RAMPE.hoch + b.vy * u - 0.5 * b.g * u * u), lin(0.24, -0.07, smooth(u / b.life))];
    }
  }
  return [0, 0];
}
const kurveBei = (s) => (bearing(s + 9) - bearing(s - 3)) * 1.7,
  blick = vec(),
  auge = vec(),
  kam = { fov: 55, ruettel: 0, neu: true };
function drawRun(dt) {
  const g = game,
    s = g.s,
    narrow = clamp((1.26 - ui.ratio) / 0.82),
    kurve = kurveBei(s),
    start = ui.mode === 'count',
    zuend = g.clock > 0 && g.clock < 0.75 && !g.boost ? 1.15 * (1 - g.clock / 0.75) + 0.2 : 0,
    drehzahl = start && g.left < 2.1 ? 0.35 : 0;
  g.zeit = (g.zeit || 0) + dt;
  moveKart(person, {
    s, x: g.x, h: g.h || 0, tilt: g.tilt || 0, dreh: g.angle || 0, v: g.v, boost: g.boost > 0, clock: g.zeit, dt, kurve,
    stoss: g.stoss, zuend: zuend || drehzahl,
  });
  if (g.stoss) kam.ruettel = 1;
  for (let b of g.rivals) {
    let delta = b.s - s;
    // Zwischen Kamera und eigenem Fahrzeug darf niemand die Sicht verdecken
    const weg = (delta < -2.4 && abs(b.x - g.cx) < 3.1) || (abs(delta) < 1.4 && abs(b.x - g.x) < 1.25);
    b.k.root.visible = delta > -5.4 && delta < 190 && !weg;
    if (b.k.root.visible) {
      const [h, tilt] = sprung(b.s);
      moveKart(b.k, {
        s: b.s, x: b.x, h, tilt, v: g.clock > 0 ? b.v || g.base : 0, clock: g.zeit, dt, kurve: kurveBei(b.s),
        blink: b.wunsch !== null && b.wunsch !== undefined ? Math.sign(b.wunsch - b.l) : 0, zuend: g.clock > 0 && g.clock < 0.6 ? 1 : 0,
      });
    } else if (b.k.f) b.k.f.x = null;
  }
  let b = g.pickup[g.coinsAt];
  for (let i = 0; i < 5; i++) {
    let star = stars[i],
      ss = b ? b.s + i * 4 : 0;
    star.visible = !!b && !b.got[i] && ss > s - 3 && ss < s + 120;
    if (star.visible) {
      frame(star, ss, lane(b.l), 1.12 + sprung(ss)[0] + 0.07 * sin(g.clock * 5 + i));
      star.rotation.y += g.clock * 3.6 + i * 0.54;
    }
  }
  effekte(g, dt, zuend);
  // Kamera: tief, ruhig, leicht verzögert; der Blick läuft in die Kurvenausfahrt voraus.
  const breit = clamp((ui.ratio - 1.34) / 0.7),
    dist = 8.5 + narrow * 2.6 + 0.5 * g.boostFX * (reduce ? 0 : 1);
  kam.fov = 57 + narrow * 17 - breit * 5 + (reduce ? 0 : g.boostFX * 9);
  camera.fov = kam.fov;
  camera.updateProjectionMatrix();
  kam.ruettel *= Math.exp(-7 * dt);
  const wackel = reduce ? 0 : 0.05 * kam.ruettel * sin(g.zeit * 58) + 0.012 * g.boostFX * sin(g.zeit * 47),
    hoch = 3.0 + narrow * 1.15 + g.camH * 0.62 + wackel,
    off = g.cx * (0.95 - 0.04 * narrow),
    vor = 15 + 45 * abs(kurve);
  auge.copy(loc(s - dist, off, hoch));
  auge.y = lin(auge.y, loc(s).y + hoch, 0.45);
  blick.copy(loc(s + vor, lin(off, g.kx * 0.95, 0.5), 1.72 + narrow * 0.35 + g.camH * 0.55));
  if (start && !reduce && g.left > 1.05) {
    // Vorstellung am Start: von vorn um das Fahrzeug herum in die Fahrposition
    const p = smooth((3 - g.left) / 1.95),
      a = lin(PI * 0.93, 0, p),
      r = lin(5.1 + narrow * 1.6, dist, p),
      k = loc(s - r * cos(a), g.x - r * sin(a), lin(1.55, hoch, p) + 2.1 * sin(p * PI));
    auge.lerp(k, 1 - stufe(0.9, 1, p));
    blick.lerp(loc(s, g.x, 1.25), 1 - stufe(0.35, 1, p));
  }
  // Schilder ausblenden, bevor die Kamera hindurchfährt
  if (hoop.visible && s - dist > hoop.s - 3.4) hoop.visible = false;
  camera.position.copy(auge);
  camera.up.set(0, 1, 0);
  camera.lookAt(blick);
  if (!reduce) camera.rotateZ(-kurve * 0.09 - g.vx * 0.0011);
  if (start || g.clock < 2.4) ampelSetz(start ? clamp(4 - Math.ceil(g.left), 0, 3) : 4);
  world(s, g.zeit);
  render.render(scene, camera);
  uiUpdate();
  streaks(dt);
}
function drawHome() {
  let a = reduce ? 0 : sin(ui.t * 0.234),
    s = 300 + 5.6 * a;
  camera.fov = 51 + clamp(1.2 - ui.ratio) * 17;
  camera.updateProjectionMatrix();
  camera.position.copy(loc(s - 8, 1.3, 3.3 + 0.2 * a));
  camera.lookAt(loc(s + 26, -1.34 + 0.5 * a, 2.6));
  world(s, ui.t);
  render.render(scene, camera);
}
function simulate(dt) {
  let left = dt;
  while (left > 0.000001) {
    let piece = min(1 / 90, left);
    update(piece);
    left -= piece;
  }
}
function mainLoop(now) {
  if (ui.debug) return;
  requestAnimationFrame(mainLoop);
  const diff = (now - prevClock) * 0.001,
    dt = clamp(diff, 0, cup ? 2 : 0.25);
  prevClock = now;
  ui.t += dt;
  if (['home', 'garage', 'how', 'waiting'].includes(ui.mode)) {
    if (lastPaint < 0 || (ui.mode === 'home' && !reduce && now - lastPaint > 53)) {
      drawHome();
      lastPaint = now;
    }
    return;
  }
  if (['breaktime', 'finish'].includes(ui.mode)) {
    if (lastPaint < 0) {
      drawRun(0);
      lastPaint = now;
    }
    return;
  }
  if (!['count', 'run', 'coast'].includes(ui.mode)) return;
  simulate(dt);
  if (ui.mode !== 'finish') drawRun(dt);
  engineState();
  if (ui.mode === 'run' && diff > 0 && diff < 0.4) {
    perf += diff;
    countFrames++;
    if (countFrames > 45) {
      let fps = countFrames / perf;
      // Bei Ruckeln zuerst Umgebungsdetails, dann Auflösung, zuletzt Schatten verringern
      if (fps < 34) {
        if (detailStufe > 0) detailStufe--;
        else if (ui.quality > 0.77) {
          ui.quality = max(0.75, ui.quality * 0.82);
          fit();
        } else if (sun.castShadow) {
          sun.castShadow = false;
          render.shadowMap.enabled = false;
          scene.traverse((o) => o.material && (o.material.needsUpdate = true));
        }
      }
      perf = 0;
      countFrames = 0;
    }
  }
}
async function boot() {
  fit();
  controls();
  choose(7);
  const fonts = [
    ['Racing', 'assets/racing-sans-one.woff2', '400', 'normal'],
    ['Exo', 'assets/exo-2.woff2', '900', 'italic'],
    ['Barlow', 'assets/barlow.woff2', '700', 'normal'],
  ];
  await Promise.allSettled(
    fonts.map(async ([name, url, weight, style]) => {
      let f = new FontFace(name, 'url(' + url + ')', { weight, style });
      await f.load();
      document.fonts.add(f);
    }),
  );
  schriftenNeu();
  clean();
  await $('photo')
    .decode()
    .catch(() => {});
  if (cup) cup.bootRoom();
  else openScreen('home');
  prevClock = performance.now();
  mainLoop(prevClock);
}
boot().catch((err) => {
  console.error(err);
  visible('fail', true);
});
