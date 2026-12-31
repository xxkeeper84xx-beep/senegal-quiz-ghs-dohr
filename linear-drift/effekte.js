// Rauch, Funken, Staub, Streckenkarte und alle Klänge. Alles entsteht im Code, ohne fremde Musik.
'use strict';
// ---------- Partikel ----------
function wolkenlager(N, additiv) {
  const g = new T.BufferGeometry(),
    P = new Float32Array(N * 3).fill(-999),
    A = new Float32Array(N * 2),
    C = new Float32Array(N * 3);
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('gr', new T.BufferAttribute(A, 2));
  g.setAttribute('ton', new T.BufferAttribute(C, 3));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additiv ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { h: { value: 700 } },
      vertexShader: 'attribute vec2 gr;attribute vec3 ton;uniform float h;varying float a;varying vec3 t;void main(){a=gr.y;t=ton;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(260.,gr.x*h/max(.4,-q.z));gl_Position=projectionMatrix*q;}',
      fragmentShader: additiv
        ? 'varying float a;varying vec3 t;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float s=exp(-d*d*5.)+.9*exp(-d*d*42.)+.55*max(0.,1.-abs(p.x*p.y)*42.)*smoothstep(1.,.1,d);gl_FragColor=vec4(t*s*1.5,a*smoothstep(1.,.7,d));\n#include <colorspace_fragment>\n}'
        : 'varying float a;varying vec3 t;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float s=smoothstep(1.,.05,d+.16*sin(p.x*7.+a*9.)*cos(p.y*6.));gl_FragColor=vec4(t*(1.-.18*p.y),a*s);\n#include <colorspace_fragment>\n}',
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  scene.add(m);
  return { m, g, P, A, C, N, n: 0, L: Array.from({ length: N }, () => ({ t: 1, l: 0 })) };
}
const rauch = wolkenlager(150, false),
  glut = wolkenlager(150, true),
  _t = new T.Color();
function streue(w, p, v, o) {
  const i = w.n++ % w.N;
  w.P.set([p.x, p.y, p.z], i * 3);
  _t.set(o.f);
  w.C.set([_t.r, _t.g, _t.b], i * 3);
  w.L[i] = { t: 0, l: o.l, v, s: o.s, z: o.z || 0, a: o.a, g: o.g || 0, b: o.b || 0 };
}
function wolkenSchritt(w, dt) {
  for (let i = 0; i < w.N; i++) {
    const q = w.L[i];
    if (q.t >= q.l) {
      w.A[i * 2] = w.A[i * 2 + 1] = 0;
      continue;
    }
    q.t += dt;
    const k = clamp(q.t / q.l);
    q.v.y -= q.g * dt;
    if (q.b) q.v.multiplyScalar(Math.exp(-q.b * dt));
    w.P[i * 3] += q.v.x * dt;
    w.P[i * 3 + 1] += q.v.y * dt;
    w.P[i * 3 + 2] += q.v.z * dt;
    w.A[i * 2] = q.s + q.z * k;
    w.A[i * 2 + 1] = q.a * (1 - k) * min(1, k * 9 + 0.15);
  }
  w.g.attributes.position.needsUpdate = w.g.attributes.gr.needsUpdate = w.g.attributes.ton.needsUpdate = true;
  w.m.material.uniforms.h.value = (render.domElement.height * 0.5) / Math.tan((camera.fov * PI) / 360);
}
function wolkenWeg() {
  for (const w of [rauch, glut]) for (const q of w.L) q.t = q.l = 0;
}
const zf = (a = 1) => (Math.random() * 2 - 1) * a,
  _p = vec();
let rest = 0;
function effekte(g, dt, zuend) {
  if (dt > 0 && person) {
    const f = person.f,
      s = g.s,
      a = bearing(s),
      vor = vec(sin(a), 0, -cos(a)),
      quer = vec(cos(a), 0, sin(a)),
      boden = !(g.h > 0.05),
      rutsch = boden && g.v > 5 ? stufe(8, 14, abs(f.vx)) + stufe(0.13, 0.24, abs(kurveBei(s))) * 0.45 : 0,
      hinten = person.wheels.filter((w) => !w.vorn);
    g.rutsch = lin(g.rutsch || 0, rutsch, 1 - Math.exp(-12 * dt));
    g.driftZeit = rutsch > 0.25 ? (g.driftZeit || 0) + dt : max(0, (g.driftZeit || 0) - 3 * dt);
    rest += dt * 60;
    while (rest >= 1) {
      rest--;
      const stellen = hinten.length ? hinten.map((w) => (w.g.getWorldPosition(_p), vec(_p.x, _p.y - w.r + 0.08, _p.z).addScaledVector(vor, -w.r * 0.8))) : [];
      for (const p of stellen) {
        if (g.rutsch > 0.2 && Math.random() < g.rutsch * (reduce ? 0.2 : 0.55))
          streue(rauch, p.clone(), vor.clone().multiplyScalar(g.v * 0.5).addScaledVector(quer, zf(1.2) - f.vx * 0.12).add(vec(0, 0.6 + Math.random() * 0.6, 0)), { f: '#e9ecef', l: 0.5 + Math.random() * 0.35, s: 0.4, z: 1.7, a: 0.34, b: 2.4 });
        if (!reduce && g.driftZeit > 0.05 && Math.random() < 0.75) {
          const heiss = g.driftZeit > 0.32;
          streue(glut, p.clone(), vor.clone().multiplyScalar(g.v * 0.78).addScaledVector(quer, zf(3.4)).add(vec(0, 1 + Math.random() * 3.4, 0)), { f: heiss ? '#ff9a2a' : '#59c8ff', l: 0.16 + Math.random() * 0.2, s: Math.random() < 0.25 ? 0.95 : 0.34, a: 1, g: 9 });
        }
        if (start_(g) && Math.random() < 0.7) streue(rauch, p.clone(), vor.clone().multiplyScalar(-1.5 - Math.random() * 2).addScaledVector(quer, zf(1.3)).add(vec(0, 0.7, 0)), { f: '#e4e2dc', l: 0.8, s: 0.5, z: 2.2, a: 0.4, b: 2 });
      }
      if ((g.boost > 0 || zuend > 0.3) && !reduce)
        for (const j of person.jets) {
          j.g.getWorldPosition(_p);
          if (Math.random() < 0.8) streue(glut, _p.clone(), vor.clone().multiplyScalar(g.v * 0.72).addScaledVector(quer, zf(1.1)).add(vec(0, zf(0.7) + 0.4, 0)), { f: ['#ffb02e', '#ff7a18', '#ffe07a', '#7fd0ff'][Math.floor(Math.random() * 4)], l: 0.16 + Math.random() * 0.2, s: 0.55, z: -0.3, a: 0.85 });
          if (Math.random() < 0.16) streue(rauch, _p.clone(), vor.clone().multiplyScalar(g.v * 0.4).add(vec(zf(0.6), 0.7, zf(0.6))), { f: '#c9a58a', l: 0.45, s: 0.3, z: 1.3, a: 0.2 });
        }
    }
    if (g.stoss) {
      person.root.getWorldPosition(_p);
      for (let i = 0; i < (reduce ? 6 : 22); i++) {
        const w = (i / 22) * TAU;
        streue(rauch, _p.clone().add(vec(cos(w) * 0.9, 0.12, sin(w) * 0.9)), vec(cos(w) * 3.4, 0.7 + Math.random() * 0.8, sin(w) * 3.4).addScaledVector(vor, g.v * 0.62), { f: '#d8cdbb', l: 0.55 + Math.random() * 0.3, s: 0.5, z: 1.5, a: 0.42, b: 2.6 });
      }
      if (!reduce) for (let i = 0; i < 14; i++) streue(glut, _p.clone().add(vec(zf(0.8), 0.1, zf(0.8))), vor.clone().multiplyScalar(g.v * 0.7).add(vec(zf(4), 1 + Math.random() * 3, zf(4))), { f: '#ffc35a', l: 0.3, s: 0.35, a: 1, g: 10 });
      g.stoss = 0;
    }
  }
  wolkenSchritt(rauch, dt);
  wolkenSchritt(glut, dt);
}
const start_ = (g) => g.clock > 0 && g.clock < 0.55;

// ---------- Streckenkarte ----------
const karte = (() => {
  const P = [],
    n = 90;
  let lo = 1e9,
    hi = -1e9;
  for (let i = 0; i <= n; i++) {
    const p = loc((i / n) * len);
    P.push([p.x, p.z]);
  }
  const [x0, z0] = P[0],
    [x1, z1] = P[n],
    L = Math.hypot(x1 - x0, z1 - z0),
    ux = (x1 - x0) / L,
    uz = (z1 - z0) / L;
  const Q = P.map(([x, z]) => {
    const a = ((x - x0) * ux + (z - z0) * uz) / L,
      q = (x - x0) * -uz + (z - z0) * ux;
    lo = min(lo, q);
    hi = max(hi, q);
    return [q, a];
  }).map(([q, a]) => [14 + (92 * (q - lo)) / (hi - lo), 346 - 332 * a]);
  return (s) => {
    const k = clamp(s / len) * n,
      i = min(n - 1, Math.floor(k));
    return [lin(Q[i][0], Q[i + 1][0], k - i), lin(Q[i][1], Q[i + 1][1], k - i)];
  };
})();
let karteAlt = 0;
function karteMalen(g) {
  const el = document.getElementById('karte');
  if (!el.offsetParent && !el.offsetWidth) return;
  if (g.zeit < karteAlt || g.zeit - karteAlt > 0.09) karteAlt = g.zeit;
  else return;
  const c = el.getContext('2d');
  c.clearRect(0, 0, 120, 360);
  c.lineCap = c.lineJoin = 'round';
  for (const [w, f] of [[13, 'rgba(9,20,48,.75)'], [7, '#f4f6fa']]) {
    c.lineWidth = w;
    c.strokeStyle = f;
    c.beginPath();
    for (let i = 0; i <= 90; i++) c.lineTo(...karte((i / 90) * len));
    c.stroke();
  }
  const punkt = (s, r, f) => {
    c.beginPath();
    c.arc(...karte(s), r, 0, TAU);
    c.fillStyle = f;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = r > 8 ? '#fff' : 'rgba(9,20,48,.8)';
    c.stroke();
  };
  checkers(c, karte(len)[0] - 10, karte(len)[1] - 5, 5, 4, 2, '#fff', '#111');
  for (const b of g.rivals) punkt(b.s, 6, figuren[b.n].o.c);
  punkt(g.s, 10, '#ff3b30');
}

// ---------- Klang ----------
let ac, master, noiseBuf;
const lauf = {};
function soundInit() {
  if (ui.mute) return;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = 0.32;
      const dyn = ac.createDynamicsCompressor();
      master.connect(dyn).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Motor: drei leicht verstimmte Schwingungen durch ein Tiefpassfilter, das mit der Drehzahl öffnet
      const dichte = ac.createBiquadFilter(),
        vol = ac.createGain();
      dichte.type = 'lowpass';
      dichte.Q.value = 1.2;
      vol.gain.value = 0;
      dichte.connect(vol).connect(master);
      lauf.motor = [['sawtooth', 1, 0.5], ['square', 0.5, 0.34], ['triangle', 2.01, 0.3]].map(([t, k, v]) => {
        const o = ac.createOscillator(),
          g = ac.createGain();
        o.type = t;
        g.gain.value = v;
        o.connect(g).connect(dichte);
        o.start();
        return [o, k];
      });
      lauf.dichte = dichte;
      lauf.vol = vol;
      const rauschen = (typ, f, q) => {
        const n = ac.createBufferSource(),
          b = ac.createBiquadFilter(),
          g = ac.createGain();
        n.buffer = noiseBuf;
        n.loop = true;
        b.type = typ;
        b.frequency.value = f;
        b.Q.value = q;
        g.gain.value = 0;
        n.connect(b).connect(g).connect(master);
        n.start();
        return { b, g };
      };
      lauf.wind = rauschen('bandpass', 700, 0.5);
      lauf.reifen = rauschen('bandpass', 1500, 7);
    }
    ac.resume().catch(() => {});
  } catch {
    ui.mute = true;
  }
}
function toggleSound() {
  ui.mute = !ui.mute;
  soundInit();
  if (master) master.gain.value = ui.mute ? 0 : 0.32;
  for (let id of ['sound', 'sound2']) {
    $(id).innerHTML = icon(ui.mute ? 'mute' : 'speaker');
    $(id).setAttribute('aria-label', ui.mute ? 'Ton einschalten' : 'Ton ausschalten');
  }
  beep(540, 730, 0.12, 0.17);
}
// Einzelton oder gefiltertes Rauschen mit Verzögerung w
function beep(from, to, dur, vol = 0.14, noise = false, w = 0, art = 'triangle') {
  if (!ac || ui.mute) return;
  let v = ac.createGain(),
    t = ac.currentTime + w,
    q;
  if (noise) {
    q = ac.createBufferSource();
    const l = ac.createBiquadFilter();
    q.buffer = noiseBuf;
    l.type = 'bandpass';
    l.frequency.setValueAtTime(from, t);
    l.frequency.exponentialRampToValueAtTime(to, t + dur);
    q.connect(l).connect(v);
  } else {
    q = ac.createOscillator();
    q.frequency.setValueAtTime(from, t);
    q.frequency.exponentialRampToValueAtTime(to, t + dur);
    q.type = art;
    q.connect(v);
  }
  q.start(t);
  q.stop(t + dur + 0.03);
  v.connect(master);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(vol, t + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
const klang = {
  // hell und kurz
  muenze() {
    beep(1760, 1750, 0.09, 0.15, false, 0, 'sine');
    beep(2217, 2210, 0.22, 0.13, false, 0.05, 'sine');
  },
  // anschwellendes Zischen mit aufsteigendem Ton
  turbo() {
    beep(380, 3400, 0.95, 0.42, true);
    beep(170, 620, 0.6, 0.2, false, 0, 'sawtooth');
    beep(660, 990, 0.2, 0.16, false, 0.04);
  },
  absprung() {
    beep(500, 1500, 0.35, 0.2, true);
  },
  // dumpfer Stoß
  landung() {
    beep(120, 40, 0.22, 0.42, false, 0, 'sine');
    beep(900, 240, 0.16, 0.22, true);
  },
  falsch() {
    beep(233, 220, 0.18, 0.18, false, 0, 'square');
    beep(174, 155, 0.34, 0.18, false, 0.17, 'square');
  },
  // kurze eigene Tonfolge
  ziel() {
    [[392, 0], [494, 0.12], [587, 0.24], [784, 0.38], [587, 0.56], [784, 0.7]].forEach(([f, w], i) => {
      beep(f, f, i === 5 ? 0.9 : 0.2, 0.2, false, w);
      beep(f * 1.5, f * 1.5, i === 5 ? 0.9 : 0.2, 0.09, false, w);
    });
  },
};
function engineState() {
  if (!lauf.vol) return;
  const g = game,
    an = ['run', 'count', 'coast'].includes(ui.mode) && !ui.mute && g,
    t = ac.currentTime,
    setz = (p, w, z = 0.06) => p.setTargetAtTime(w, t, z);
  if (!an) {
    setz(lauf.vol.gain, 0, 0.08);
    setz(lauf.wind.g.gain, 0, 0.08);
    setz(lauf.reifen.g.gain, 0, 0.05);
    return;
  }
  const v = g.v / 30,
    luft = g.h > 0.05,
    // Gangsprünge: die Drehzahl steigt innerhalb eines Gangs und fällt beim Schalten
    gang = ui.mode === 'count' ? 0.12 + (g.left < 2 ? 0.3 * abs(sin(g.left * 7)) : 0) : 0.35 + 0.5 * mod(v * 1.7, 1) + v * 0.35 + (luft ? 0.25 : 0),
    f = 46 + 82 * gang;
  for (const [o, k] of lauf.motor) setz(o.frequency, f * k, 0.05);
  setz(lauf.dichte.frequency, 260 + 900 * gang + (g.boost > 0 ? 900 : 0));
  setz(lauf.vol.gain, ui.mode === 'count' ? 0.1 : 0.15);
  setz(lauf.wind.g.gain, clamp(v - 0.3, 0, 1.6) * 0.11 + (luft ? 0.07 : 0), 0.15);
  setz(lauf.wind.b.frequency, 450 + 700 * v, 0.15);
  setz(lauf.reifen.g.gain, clamp((g.rutsch || 0) - 0.15, 0, 1) * 0.3, 0.03);
  setz(lauf.reifen.b.frequency, 1350 + 420 * (g.rutsch || 0) + 50 * sin(ui.t * 31), 0.02);
}
