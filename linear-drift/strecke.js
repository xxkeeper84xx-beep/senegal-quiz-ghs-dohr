// Linear Drift • 3D-Strecke Sonnenpass. Alle Maße in Metern, Zeit in Sekunden.
'use strict';
const step = 160,
  gateCount = 12,
  len = step * gateCount + 90,
  lane = (i) => (i - 1.5) * 4,
  gateAt = (i) => (i + 1) * step,
  lowBound = -80;
const laneCols = ['#0b6fe8', '#8a34dd', '#f0731a', '#00a184'];
const path = [];
function bearing(s) {
  return 0.48 * sin((s - 32) / 72) + 0.21 * sin((s + 42) / 43) + 0.19 * sin(s / 165);
}
function level(s) {
  return 6.7 + 3.9 * sin((s - 26) / 91) + 1.55 * sin((s + 14) / 46) + 0.9 * cos(s / 29);
}
let px = 0,
  pz = 0;
for (let i = lowBound; i < len + 490; i++) {
  let a = bearing(i),
    y = level(i),
    bank = -0.047 * cos((i - 32) / 72) - 0.029 * cos((i + 42) / 43);
  path.push({ x: px, y, z: pz, a, bank, slope: Math.atan((level(i + 1) - level(i - 1)) * 0.5) });
  px += sin(a);
  pz -= cos(a);
}
function loc(s, x = 0, y = 0) {
  let k = clamp(s - lowBound, 0, path.length - 1.01),
    f = k % 1,
    a = path[k | 0],
    b = path[(k | 0) + 1],
    d = lin(a.a, b.a, f);
  return vec(
    lin(a.x, b.x, f) + x * cos(d),
    lin(a.y, b.y, f) + y + x * lin(a.bank, b.bank, f),
    lin(a.z, b.z, f) + x * sin(d),
  );
}
function frame(g, s, x = 0, y = 0) {
  let i = clamp(s - lowBound, 0, path.length - 1.01),
    a = path[i | 0],
    b = path[1 + (i | 0)],
    t = i % 1;
  g.position.copy(loc(s, x, y));
  g.rotation.set(lin(a.slope, b.slope, t), -lin(a.a, b.a, t), lin(a.bank, b.bank, t), 'YXZ');
  return g;
}
const _f = new T.Object3D(),
  rahmen = (s, x = 0, y = 0) => (frame(_f, s, x, y).updateMatrix(), _f.matrix.clone());
// Wie rahmen, aber aufrecht (für Bäume, Häuser und Masten)
function aufrecht(s, x, y = 0, dreh = 0, gr = 1) {
  const p = loc(s, x);
  return mat4(p.x, p.y + y, p.z, gr, gr, gr, 0, dreh - bearing(s), 0);
}

// ---------- Rampen: Flugbahn aus Rampenwinkel, Tempo und Schwerkraft ----------
const ramps = [218, 538, 858, 1178, 1498, 1818],
  RAMPE = { lang: 13, hoch: 1.59 };
function flugbahn(v) {
  const vy = clamp(((2 * RAMPE.hoch) / RAMPE.lang) * v * 1.14, 3.6, 8.2),
    g = 12;
  return { vy, g, life: (vy + sqrt(vy * vy + 2 * g * RAMPE.hoch)) / g };
}

// ---------- Oberflächen ----------
const asphalt = kachel(
    512,
    (x, y) => {
      const k = wolkig(x * 96, y * 96, 3, 96),
        s = rausch(x * 230, y * 230, 230),
        r = abs(wolkig(x * 7 + 3, y * 7, 4, 7) - 0.5);
      return k * 0.6 + s * 0.5 - (r < 0.006 ? 0.45 : 0) + 0.2 * wolkig(x * 5, y * 5, 3, 5);
    },
    (h, x, y) => {
      const f = 92 + (h - 0.62) * 92 + (wolkig(x * 4, y * 4, 4, 4) - 0.5) * 34;
      return [f * 1.0, f * 0.985, f * 0.985];
    },
    1.7,
  ),
  wiese = kachel(
    512,
    (x, y) => wolkig(x * 70, y * 34, 3, 34 * 35) * 0.5 + wolkig(x * 24, y * 24, 4, 24) * 0.7,
    (h, x, y) => {
      const f = 0.55 + 0.75 * h + 0.35 * (wolkig(x * 6, y * 6, 3, 6) - 0.5);
      return [205 * f, 215 * f, 190 * f];
    },
    2.2,
  ),
  wellen = kachel(256, (x, y) => 0.5 * wolkig(x * 9, y * 9, 4, 9) + 0.5 * (1 - abs(2 * wolkig(x * 5 + 0.3, y * 5, 4, 5) - 1)), () => [255, 255, 255], 2.4);
// Ein Asphaltbild für die ganze Breite: Fahrspuren, Flicken, Reifenspuren
const spurbild = canvasTex(512, 1024, (c, w, h) => {
  const im = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const m = (x / w) * 16,
        q = abs((m % 4) - 2),
        lauf = 1 - 0.13 * (stufe(0.45, 0.8, q) - stufe(1.05, 1.5, q)),
        rand = 1 + 0.12 * (stufe(1.2, 0, m) + stufe(14.8, 16, m)),
        f = 255 * clamp(lauf * rand * (0.83 + 0.24 * wolkig((x / w) * 6, (y / h) * 12, 4, 6)));
      im.data.set([f, f, f * 1.0, 255], (y * w + x) * 4);
    }
  c.putImageData(im, 0, 0);
  const r = randomFrom(77);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = `rgba(24,24,30,${0.12 + r() * 0.14})`;
    const b = 40 + r() * 110,
      l = 70 + r() * 200;
    c.fillRect(r() * w, r() * (h - l), b, l);
  }
  // Teernähte
  c.strokeStyle = 'rgba(16,16,22,.6)';
  c.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    let x = r() * w,
      y = r() * h * 0.7;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 12; j++) c.lineTo((x += (r() - 0.5) * 26), (y += 10 + r() * 14));
    c.stroke();
  }
  c.lineWidth = 9;
  for (let i = 0; i < 7; i++) {
    const x = r() * w,
      y = r() * h * 0.6,
      d = (r() - 0.5) * 70;
    for (const o of [0, 42]) {
      const g = c.createLinearGradient(0, y, 0, y + 300);
      g.addColorStop(0, 'rgba(12,12,16,0)');
      g.addColorStop(0.4, 'rgba(12,12,16,.42)');
      g.addColorStop(1, 'rgba(12,12,16,0)');
      c.strokeStyle = g;
      c.beginPath();
      c.moveTo(x + o, y);
      c.quadraticCurveTo(x + o + d * 0.2, y + 150, x + o + d, y + 300);
      c.stroke();
    }
  }
});
spurbild.wrapS = spurbild.wrapT = T.RepeatWrapping;
for (const t of [asphalt.bild, asphalt.nor]) t.repeat.set(4, 1);
const strasse = new T.MeshStandardMaterial({ map: asphalt.bild, normalMap: asphalt.nor, normalScale: new T.Vector2(0.75, 0.75), roughness: 0.86, color: 0xffffff, vertexColors: false });
strasse.onBeforeCompile = (s) => {
  s.uniforms.uSpur = { value: spurbild };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS=vec2(uv.x,uv.y*.21);');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform sampler2D uSpur;varying vec2 vS;')
    .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=texture2D(uSpur,vS).rgb;');
};
const boden = new T.MeshStandardMaterial({ map: wiese.bild, normalMap: wiese.nor, normalScale: new T.Vector2(0.8, 0.8), roughness: 0.96, vertexColors: true });

// ---------- Gelände ----------
const seeSpiegel = -1.7;
const imBereich = (s, a, b, w = 28) => stufe(a - w, a, s) * (1 - stufe(b, b + w, s));
// See: Anteil 0 bis 1 je Seite
function see(s, k) {
  return k > 0 ? stufe(0.22, 0.42, cos((s + 38) / 182)) * (1 - imBereich(s, -90, 60)) : stufe(0.18, 0.4, -cos((s - 25) / 182));
}
// Dorfabschnitte
const DORF = [
    [330, 520],
    [1010, 1170],
    [1640, 1800],
  ],
  dorf = (s) => DORF.reduce((a, [u, v]) => max(a, imBereich(s, u, v)), 0);
function gelaende(s, x) {
  const k = Math.sign(x),
    a = abs(x),
    w = see(s, k),
    d = dorf(s),
    aus = stufe(10.4, 34, a),
    huegel =
      -0.05 +
      aus * (1 - 0.72 * d) * (2.2 + 3.4 * sin(s * 0.031 + k * 1.3) + 3.4 * wolkig(s * 0.022 + 40 * k + 90, a * 0.03, 3)) +
      stufe(34, 70, a) * (1 - 0.5 * d) * (5 + 9 * wolkig(s * 0.013 + 7 * k + 50, a * 0.012 + 9, 3)) +
      stufe(9.6, 13, a) * 0.5 * (wolkig(s * 0.19 + 60, a * 0.2, 2) - 0.45);
  const p = loc(s, x);
  p.y = lin(p.y + huegel, lin(p.y - 0.05, seeSpiegel - 1.6, stufe(10.2, 24, a)), w);
  if (a > 66) p.y = lin(p.y, seeSpiegel - 2, stufe(66, 104, a)); // Hang läuft im Tal aus
  return p;
}
const RAND = [8.7, 9.7, 10.6, 12.2, 15, 19, 25, 34, 47, 66, 76, 88, 104];
function gelaendeNetz(g, s0, s1, k) {
  const p = [],
    n = [],
    uv = [],
    c = [],
    idx = [],
    ds = 2.5,
    N = Math.round((s1 - s0) / ds),
    m = RAND.length,
    col = new T.Color(),
    c2 = new T.Color();
  for (let j = 0; j <= N; j++)
    for (let i = 0; i < m; i++) {
      const s = s0 + j * ds,
        a = RAND[i],
        P = gelaende(s, a * k),
        A = gelaende(s + 1, a * k).sub(gelaende(s - 1, a * k)),
        B = gelaende(s, (a + 0.8) * k).sub(gelaende(s, (a - 0.4) * k)),
        q = B.cross(A).normalize();
      if (q.y < 0) q.negate();
      p.push(P.x, P.y, P.z);
      n.push(q.x, q.y, q.z);
      uv.push(P.x * 0.19, P.z * 0.19);
      const f = wolkig(P.x * 0.035 + 80, P.z * 0.035 + 80, 3);
      col.set('#5e9a2e').lerp(c2.set('#9dbb48'), stufe(0.35, 0.75, f)).lerp(c2.set('#3f7a2a'), stufe(0.55, 0.3, wolkig(P.x * 0.09, P.z * 0.09 + 70, 2)) * 0.55);
      // Schotterstreifen am Fahrbahnrand, Ufer, steile Hänge
      col.lerp(c2.set('#b3a48a'), stufe(10.9, 9.6, a + 1.4 * (rausch(s * 0.35, k * 9) - 0.5)) * 0.95);
      col.lerp(c2.set('#c9b78d'), stufe(1.6, 0.2, P.y - seeSpiegel) * see(s, k));
      col.lerp(c2.set('#8a8172'), a < 60 ? stufe(0.8, 0.62, q.y) : 0);
      c.push(col.r * 1.25, col.g * 1.25, col.b * 1.25);
      if (j && i) {
        const o = j * m + i;
        k > 0 ? idx.push(o - m - 1, o - m, o - 1, o - 1, o - m, o) : idx.push(o - m - 1, o - 1, o - m, o - 1, o, o - m);
      }
    }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  q.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  q.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  q.setIndex(idx);
  const M = new T.Mesh(q, boden);
  M.receiveShadow = true;
  g.add(M);
}
// Band längs der Strecke
function band(s0, s1, l, r, h = 0, ds = 2, rep = 4) {
  let pts = [],
    nor = [],
    uv = [],
    idx = [],
    N = Math.ceil((s1 - s0) / ds);
  for (let i = 0; i <= N; i++) {
    const s = lin(s0, s1, i / N),
      H = typeof h === 'function' ? h(s) : h,
      A = loc(s + 0.5, 0, typeof h === 'function' ? h(min(s + 0.5, s1)) : 0).sub(loc(s - 0.5, 0, typeof h === 'function' ? h(max(s - 0.5, s0)) : 0)),
      q = loc(s, 1).sub(loc(s, 0)).cross(A).normalize();
    for (const [j, x] of [l, r].entries()) {
      const p = loc(s, x, H);
      pts.push(p.x, p.y, p.z);
      nor.push(q.x, q.y, q.z);
      uv.push(j, (s - s0) / rep);
    }
    const k = i * 2;
    if (i) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------- Pflanzen: Blattbüschel statt Kugeln ----------
const laub = canvasTex(256, 256, (c, w, h) => {
    const r = randomFrom(11);
    for (let i = 0; i < 260; i++) {
      const a = r() * TAU,
        q = pow(r(), 0.6) * 104,
        f = 120 + r() * 135;
      c.save();
      c.translate(128 + q * cos(a), 128 + q * sin(a));
      c.rotate(r() * TAU);
      c.fillStyle = `rgb(${f},${f},${f * 0.92})`;
      c.beginPath();
      c.ellipse(0, 0, 15, 8, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(60,60,50,.35)';
      c.beginPath();
      c.moveTo(-13, 0);
      c.lineTo(13, 0);
      c.stroke();
      c.restore();
    }
  }),
  nadel = canvasTex(256, 256, (c, w) => {
    const r = randomFrom(23);
    c.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const t = pow(r(), 0.8),
        x = 128 + (r() - 0.5) * 236 * (0.35 + 0.65 * t),
        y = 6 + t * 215,
        f = 105 + r() * 140;
      c.strokeStyle = `rgb(${f},${f},${f})`;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (x - 128) * 0.16 + (r() - 0.5) * 9, y + 17 + r() * 16);
      c.stroke();
    }
  }),
  halm = canvasTex(128, 128, (c) => {
    const r = randomFrom(31);
    for (let i = 0; i < 46; i++) {
      const x = 12 + r() * 104,
        f = 120 + r() * 135;
      c.strokeStyle = `rgb(${f},${f},${f * 0.85})`;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, 128);
      c.quadraticCurveTo(x, 80, x + (r() - 0.5) * 46, 14 + r() * 60);
      c.stroke();
    }
  });
for (const t of [laub, nadel, halm]) t.anisotropy = 2;
const blattwerk = (map, rest = {}) => new T.MeshStandardMaterial({ map, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.9, vertexColors: true, ...rest }),
  laubMat = blattwerk(laub),
  nadelMat = blattwerk(nadel),
  halmMat = blattwerk(halm);
// Doppelseitige Blätter sollen auf beiden Seiten gleich beleuchtet sein
for (const m of [laubMat, nadelMat, halmMat]) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  m.customProgramCacheKey = () => 'blatt';
}
function karten(liste) {
  const p = [],
    n = [],
    uv = [],
    c = [],
    idx = [];
  for (const { M, N, f, u = [0, 1] } of liste) {
    const o = p.length / 3;
    [[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [-0.5, 0.5, 0, 1], [0.5, 0.5, 1, 1]].forEach(([x, y, a, b]) => {
      const v = vec(x, y, 0).applyMatrix4(M),
        q = N(v);
      p.push(v.x, v.y, v.z);
      n.push(q.x, q.y, q.z);
      uv.push(lin(u[0], u[1], a), b);
      const h = f(v);
      c.push(...h);
    });
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  return g;
}
const laubbaum = (saat) => {
    const r = randomFrom(saat),
      L = [],
      ball = [[0, 5.6, 0, 1.9], [1.35, 4.7, 0.3, 1.45], [-1.3, 4.9, -0.3, 1.5], [0.2, 4.6, 1.2, 1.4], [-0.1, 4.6, -1.3, 1.4], [0.5, 6.9, -0.2, 1.2]];
    for (const [x, y, z, R] of ball)
      for (let i = 0; i < 9; i++) {
        const u = r() * 2 - 0.85,
          a = r() * TAU,
          q = sqrt(max(0, 1 - min(1, u * u))),
          d = vec(q * cos(a), clamp(u, -1, 1), q * sin(a)),
          m = new T.Matrix4().compose(
            vec(x, y, z).addScaledVector(d, R * 0.62),
            new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), d.clone().add(vec(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)).normalize()),
            vec(R * 1.5, R * 1.5, 1),
          );
        L.push({
          M: m,
          N: (v) => v.clone().sub(vec(0, 4.6, 0)).multiply(vec(1, 1.25, 1)).normalize(),
          f: (v) => {
            const k = 0.42 + 0.7 * stufe(3.2, 7.2, v.y) + 0.12 * (r() - 0.5);
            return [k, k, k];
          },
        });
      }
    return karten(L);
  },
  tanne = (saat) => {
    const r = randomFrom(saat),
      L = [];
    for (let e = 0; e < 9; e++) {
      const t = e / 8,
        y = 1.5 + t * 7.0,
        R = 2.25 * (1 - t) ** 0.85 + 0.32,
        n = Math.round(9 - 4 * t);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + e * 0.7 + r() * 0.3,
          m = new T.Matrix4()
            .makeRotationY(a)
            .setPosition(0, y + (r() - 0.5) * 0.25, 0)
            .multiply(new T.Matrix4().makeRotationX(-1.02 - 0.1 * r()))
            .multiply(new T.Matrix4().makeTranslation(0, -R * 0.55, 0))
            .multiply(new T.Matrix4().makeScale(R * 1.08, -R * 1.25, 1));
        L.push({
          M: m,
          N: (v) => vec(v.x, 0.9 + 0.1 * R, v.z).normalize(),
          f: (v) => {
            const k = 0.42 + 0.62 * clamp(sqrt(v.x * v.x + v.z * v.z) / R) + 0.1 * t;
            return [k, k, k];
          },
        });
      }
    }
    return karten(L);
  },
  LAUB = [laubbaum(3), laubbaum(9)],
  TANNE = [tanne(4), tanne(8)],
  GRAS = karten(
    [0, 1.05, 2.1].map((a) => ({
      M: new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeTranslation(0, 0.42, 0)).multiply(new T.Matrix4().makeScale(1.15, 0.9, 1)),
      N: () => vec(0, 1, 0),
      f: (v) => {
        const k = 0.55 + 0.6 * clamp(v.y / 0.8);
        return [k, k, k];
      },
    })),
  ),
  STAMM = (() => {
    const b = new Bau();
    b.teil(rohr([[0, -0.6, 0], [0.05, 1.5, 0], [0, 3, 0.05], [0.1, 5, 0]], 0.24, 7), '#6d5140', 'grob');
    b.s('#6d5140', 'grob', 0, 2.8, 0, 1.2, 4.4, 0.2, 0.13, 0.07, 6);
    b.s('#6d5140', 'grob', 0, 3, 0, -1.1, 4.6, -0.2, 0.12, 0.07, 6);
    return b.geometrie();
  })(),
  STAMM2 = (() => {
    const b = new Bau();
    b.s('#5d4535', 'grob', 0, -0.6, 0, 0, 7.6, 0, 0.22, 0.05, 7);
    return b.geometrie();
  })();
function saeen(g, geom, mat, liste, farben, schatten = true) {
  if (!liste.length) return;
  const m = new T.InstancedMesh(geom, mat, liste.length),
    c = new T.Color();
  liste.forEach((M, i) => {
    m.setMatrixAt(i, M);
    if (farben) m.setColorAt(i, c.set(one(farben)).multiplyScalar(rand(0.85, 1.18)));
  });
  m.computeBoundingSphere();
  m.castShadow = schatten;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// ---------- Bauwerke ----------
function haus(b, M, art = 0) {
  b.basis = M;
  const putz = one(['#f3ead6', '#efe0c2', '#f6efe2', '#e9dcc8', '#f0d9c0']),
    holz = one(['#5e3b24', '#6e4529', '#4b2f1e']),
    ziegel = one(['#a8432c', '#8f3a28', '#7a3b2c', '#9c4a30']),
    laden = one(['#2f6b4a', '#355f8c', '#8a3630', '#5e3b24']),
    W = rand(6.4, 8),
    H = rand(4.7, 5.6),
    D = rand(6, 7.5);
  b.b('#8d877c', 'grob', 0, -0.5, 0, W + 0.3, 2.2, D + 0.3);
  b.b(putz, 'grob', 0, H / 2 + 0.3, 0, W, H, D);
  b.b(holz, 'grob', 0, H + 0.1, 0, W + 0.1, 1.0, D + 0.1);
  // Giebel
  const g = new T.BufferGeometry(),
    h = W * 0.36,
    y = H + 0.6;
  const P = [];
  zwei((s) => {
    const z = (s * D) / 2;
    s > 0 ? P.push(-W / 2, y, z, W / 2, y, z, 0, y + h, z) : P.push(W / 2, y, z, -W / 2, y, z, 0, y + h, z);
  });
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  b.teil(g, holz, 'grob');
  // Dach aus Ziegelreihen
  const wi = Math.atan2(h, W / 2),
    L = Math.hypot(h, W / 2) + 1.2,
    n = 9;
  zwei((s) => {
    for (let i = 0; i < n; i++) {
      const q = ((i + 0.5) / n) * L;
      b.b(i % 2 ? ziegel : _c.set(ziegel).multiplyScalar(0.88).getHex(), 'grob', s * (q * cos(wi)), y + h + 0.16 - q * sin(wi), 0, L / n + 0.1, 0.13, D + 1.9, 0, 0, -s * (wi + 0.06));
    }
    b.b(holz, 'grob', s * (W * 0.29 + 0.25), y + h * 0.42 - 0.12, D / 2 + 0.86, L * 0.98, 0.24, 0.1, 0, 0, -s * wi);
  });
  b.b('#6b2c20', 'grob', 0, y + h + 0.22, 0, 0.36, 0.2, D + 1.9);
  b.b('#b9ac98', 'grob', W * 0.24, y + h * 0.9, -D * 0.2, 0.8, 2, 0.8);
  b.b('#7d7468', 'grob', W * 0.24, y + h * 0.9 + 1.05, -D * 0.2, 1, 0.16, 1);
  // Fenster mit Läden und Blumenkästen, vorn und an beiden Seiten
  const fenster = (x, Y, z, ry, bl) => {
    const alt = b.basis;
    b.basis = alt.clone().multiply(mat4(x, Y, z, 1, 1, 1, 0, ry));
    b.b('#f4efe4', 'matt', 0, 0, 0, 1.16, 1.4, 0.12);
    b.b('#33475a', 'auge', 0, 0, 0.05, 0.96, 1.2, 0.08);
    b.b('#f4efe4', 'matt', 0, 0, 0.1, 0.07, 1.2, 0.05);
    b.b('#f4efe4', 'matt', 0, 0.12, 0.1, 0.96, 0.07, 0.05);
    zwei((s) => b.b(laden, 'matt', s * 0.86, 0, 0.05, 0.5, 1.42, 0.09));
    if (bl) {
      b.b(holz, 'grob', 0, -0.82, 0.24, 1.4, 0.22, 0.34);
      for (let i = 0; i < 6; i++) b.k(one(['#d8323a', '#e8566a', '#f2c230', '#d8323a']), 'matt', -0.58 + i * 0.23, -0.63, 0.26 + 0.05 * (i % 2), 0.15, 0.14, 0.14, 0, 0, 0, 5);
    }
    b.basis = alt;
  };
  for (const x of [-W * 0.29, W * 0.29]) {
    fenster(x, 4.0, D / 2 + 0.02, 0, true);
    fenster(x, 1.7, D / 2 + 0.02, 0, false);
  }
  zwei((s) => {
    for (const z of [-D * 0.24, D * 0.24]) fenster(s * (W / 2 + 0.02), 3.6, z, (s * PI) / 2, true);
  });
  b.b(holz, 'grob', 0, 1.35, D / 2 + 0.04, 1.2, 2.3, 0.14);
  b.b('#d9b45a', 'metall', 0.4, 1.3, D / 2 + 0.14, 0.08, 0.16, 0.06);
  if (art === 1) {
    // Balkon
    b.b(holz, 'grob', 0, 2.72, D / 2 + 0.65, W * 0.96, 0.16, 1.4);
    for (let i = -7; i <= 7; i++) b.b(holz, 'grob', i * W * 0.064, 3.2, D / 2 + 1.28, 0.13, 0.85, 0.07);
    b.b(holz, 'grob', 0, 3.64, D / 2 + 1.28, W * 0.96, 0.12, 0.14);
    for (let i = -8; i <= 8; i++) b.k(one(['#d8323a', '#e8566a', '#c9252e']), 'matt', i * W * 0.057, 3.32 + 0.06 * (i % 2), D / 2 + 1.42, 0.24, 0.19, 0.18, 0, 0, 0, 5);
  }
  b.basis = null;
}
function kirche(b, M) {
  b.basis = M;
  b.b('#f2eada', 'grob', 0, 3, -5, 7, 7, 12);
  const wi = 0.85;
  zwei((s) => b.b('#5a4a44', 'grob', s * 2.1, 8.1, -5, 5.8, 0.25, 12.8, 0, 0, -s * wi));
  b.b('#f5eee0', 'grob', 0, 7, 2.6, 4.4, 15, 4.4);
  b.b('#c9b896', 'grob', 0, 14.2, 2.6, 4.8, 0.4, 4.8);
  b.b('#c9b896', 'grob', 0, 10.4, 2.6, 4.6, 0.25, 4.6);
  b.teil(new T.ConeGeometry(3.5, 9, 4), '#3f7a66', 'grob', mat4(0, 18.8, 2.6, 1, 1, 1, 0, PI / 4));
  b.k('#f0c040', 'gold', 0, 23.5, 2.6, 0.32);
  for (const [x, z, r] of [[0, 4.86, 0], [2.26, 2.6, PI / 2], [-2.26, 2.6, -PI / 2]]) {
    b.teil(new T.CylinderGeometry(1.15, 1.15, 0.12, 24), '#f8f4ea', 'matt', mat4(x, 12.2, z, 1, 1, 1, PI / 2, r));
    b.basis = M.clone().multiply(mat4(x, 12.2, z, 1, 1, 1, 0, r));
    b.b('#23242c', 'matt', 0, 0.35, 0.09, 0.12, 0.8, 0.04);
    b.b('#23242c', 'matt', 0.25, -0.05, 0.09, 0.6, 0.12, 0.04, 0, 0, 0.3);
    b.b('#3a4a5a', 'auge', 0, -4, 0.06, 0.9, 2.2, 0.08);
    b.basis = M;
  }
  zwei((s) => {
    for (const z of [-9, -6, -3]) b.b('#3a4a5a', 'auge', s * 3.54, 3.4, z, 0.08, 2.8, 1);
  });
  b.b('#5e3b24', 'grob', 0, 1.4, 4.84, 1.8, 2.8, 0.15);
  b.basis = null;
}
function segelboot(b, M, f) {
  b.basis = M;
  b.teil(rumpf([[-3, 0.05, 0.3, 0.35, 2.4], [-1.8, 0.7, 0.4, 0.3, 2.4], [0.5, 0.95, 0.42, 0.28, 2.6], [2.2, 0.8, 0.4, 0.3, 3], [2.6, 0.7, 0.36, 0.3, 3]]), '#f6f3ea', 'lack');
  b.b('#a8703c', 'grob', 0, 0.68, 0.7, 1.4, 0.06, 2.8);
  b.s('#e8e4da', 'metall', 0, 0.5, -0.4, 0, 8, -0.4, 0.06);
  for (const [z0, z1, h, c] of [[-0.25, 2.5, 7.4, '#fdfbf4'], [-0.55, -2.8, 6.4, f]]) {
    const g = new T.BufferGeometry(),
      q = [0, 1.2, z0, 0, 1.2, z1, 0, h, z0, 0.5, 2.4, (z0 + z1) / 2];
    g.setAttribute('position', new T.Float32BufferAttribute(q, 3));
    g.setIndex([0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 3, 1, 1, 3, 2, 2, 3, 0]);
    g.computeVertexNormals();
    b.teil(g, c, 'matt');
  }
  b.basis = null;
}
// Heißluftballon als gedrehte Form mit Streifen
function ballon(b, M, f, f2) {
  b.basis = M;
  const g = new T.SphereGeometry(4, 24, 16),
    p = g.attributes.position,
    c = [],
    A = farbe(f),
    B = farbe(f2);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 0) {
      const k = 1 - 0.62 * pow(-y / 4, 1.6);
      p.setXYZ(i, p.getX(i) * k * 1.12, y * 1.25, p.getZ(i) * k * 1.12);
    }
    c.push(...(Math.floor((i % 25) / 2) % 2 ? A : B));
  }
  g.computeVertexNormals();
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  b.teil(g, '#fff', 'plast');
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) b.s('#4a3a2a', 'grob', x * 2, -4.6, z * 2, x, -6.4, z, 0.03, 0.03, 4);
  b.b('#8a5a30', 'grob', 0, -6.9, 0, 1.3, 1, 1.3);
  b.b('#5e3b24', 'grob', 0, -6.36, 0, 1.45, 0.14, 1.45);
  b.basis = null;
}

// ---------- Schilder ----------
function drawLogo(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1b3f86');
  g.addColorStop(1, '#0d1a3c');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  checkers(c, 0, 0, h / 4, 4, 4);
  checkers(c, w - h, 0, h / 4, 4, 4);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = 'italic 900 ' + h * 0.56 + 'px Exo,Arial,sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = h * 0.09;
  c.strokeStyle = '#081230';
  for (const [t, x, m, f] of [['LINEAR', w * 0.365, w * 0.33, '#fffdf2'], ['DRIFT', w * 0.68, w * 0.26, '#ffc814']]) {
    c.strokeText(t, x, h * 0.53, m);
    c.fillStyle = f;
    c.fillText(t, x, h * 0.53, m);
  }
}
const logo = flat(canvasTex(1024, 176, drawLogo));
const werbung = [
    ['SONNENPASS', '#f4b81a', '#14213f'],
    ['STEIGUNG 12 %', '#14407e', '#ffffff'],
    ['BLITZ-REIFEN', '#1d1e26', '#ffd21c'],
    ['BERGWERK 07', '#b3232f', '#fff4dc'],
    ['ALPENMILCH', '#f7f4ea', '#1c6b4a'],
    ['STARTWERT-ÖL', '#157a68', '#fdf6d8'],
  ],
  malWerbung = (c, w, h) =>
    werbung.forEach(([t, a, f], i) => {
      const H = h / 6,
        y = i * H;
      c.fillStyle = a;
      c.fillRect(0, y, w, H);
      c.fillStyle = 'rgba(255,255,255,.12)';
      c.beginPath();
      c.moveTo(w * 0.72, y);
      c.lineTo(w, y);
      c.lineTo(w, y + H);
      c.lineTo(w * 0.62, y + H);
      c.fill();
      c.fillStyle = f;
      c.font = 'italic 900 ' + H * 0.62 + 'px Exo,Arial,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, w / 2, y + H * 0.54, w * 0.9);
    }),
  werbeBild = canvasTex(1024, 1024, malWerbung),
  schildMat = new T.MeshStandardMaterial({ map: werbeBild, roughness: 0.6 });
function schriftenNeu() {
  drawLogo(logo.map.image.getContext('2d'), 1024, 176);
  logo.map.needsUpdate = true;
  malWerbung(werbeBild.image.getContext('2d'), 1024, 1024);
  werbeBild.needsUpdate = true;
}
const pfeilBild = canvasTex(256, 176, (c, w, h) => {
    c.fillStyle = '#b81f28';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fffaf0';
    for (let j = 0; j < 2; j++) {
      const x = 16 + j * 112;
      c.beginPath();
      for (const [a, b] of [[0, 20], [55, 20], [109, 88], [55, 156], [0, 156], [49, 88]]) c.lineTo(x + a, b);
      c.fill();
    }
  }),
  pfeilMat = new T.MeshStandardMaterial({ map: pfeilBild, roughness: 0.5, side: T.DoubleSide }),
  zielMat = new T.MeshStandardMaterial({ map: canvasTex(1024, 128, (c) => checkers(c, 0, 0, 32, 32, 4, '#f3f1ea', '#1b1c22')), roughness: 0.75, side: T.DoubleSide }),
  rampenMat = new T.MeshStandardMaterial({
    roughness: 0.62,
    side: T.DoubleSide,
    map: canvasTex(384, 640, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#e8401c');
      g.addColorStop(1, '#f7a30c');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = hash2(i, 1) > 0.5 ? 'rgba(60,20,0,.10)' : 'rgba(255,240,200,.10)';
        c.fillRect(hash2(i, 2) * w, hash2(i, 3) * h, 3, 5);
      }
      c.fillStyle = '#fff6d2';
      for (let i = 0; i < 4; i++) {
        const y = 20 + 160 * i;
        c.beginPath();
        for (const [a, b] of [[20, 94], [192, 0], [364, 94], [364, 144], [192, 50], [20, 144]]) c.lineTo(a, y + b);
        c.fill();
      }
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 8, h);
      c.fillRect(376, 0, 8, h);
    }),
  });
// Farbige Antwortspuren: Farbauftrag, durch den der Asphalt sichtbar bleibt
const spurMat = laneCols.map((c, i) => {
  const t = canvasTex(256, 1024, (k, w, h) => {
    k.fillStyle = '#fff';
    k.fillRect(0, 0, w, h);
    // Abrieb in den Fahrlinien
    for (let j = 0; j < 9000; j++) {
      const x = hash2(j, i) * w;
      k.fillStyle = `rgba(30,30,40,${0.05 + 0.2 * hash2(j, 5)})`;
      k.fillRect(x, hash2(j, 7) * h, 2, 3 + 10 * hash2(j, 8));
    }
    const g = k.createLinearGradient(0, h, 0, h - 190);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    k.globalCompositeOperation = 'destination-out';
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'source-over';
  });
  return new T.MeshStandardMaterial({ map: t, color: c, transparent: true, opacity: 0.84, roughness: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
});
const zifferMat = [1, 2, 3, 4].map(
  (n) =>
    new T.MeshStandardMaterial({
      transparent: true,
      depthWrite: false,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      map: canvasTex(256, 512, (c, w, h) => {
        c.fillStyle = 'rgba(255,255,255,.92)';
        c.font = '900 250px Arial,sans-serif';
        c.textAlign = 'center';
        c.save();
        c.translate(w / 2, h * 0.92);
        c.scale(0.9, 1.35);
        c.fillText(n, 0, 0);
        c.restore();
        c.beginPath();
        for (const [x, y] of [[0.5, 0], [0.86, 0.17], [0.62, 0.15], [0.62, 0.26], [0.38, 0.26], [0.38, 0.15], [0.14, 0.17]]) c.lineTo(x * w, y * h);
        c.fill();
      }),
    }),
);

// ---------- Streckenabschnitte ----------
const blocks = [];
function segment(start) {
  const end = start + 80,
    g = group(scene),
    b = new Bau(), // feste Teile
    detail = group(g), // kann bei schwacher Leistung entfallen
    fern = group(g);
  const add = (geom, mat, wirft = false) => {
    const m = new T.Mesh(geom, mat);
    m.receiveShadow = true;
    m.castShadow = wirft;
    g.add(m);
    return m;
  };
  add(band(start, end, -8, 8, 0, 1.25, 4), strasse);
  for (let i = -1; i <= 1; i++) for (let s = start; s < end; s += 8) b.teil(band(s, s + 3.8, i * 4 - 0.075, i * 4 + 0.075, 0.012, 2), '#e9e8e2', 'matt');
  const laubB = [[], []],
    tannen = [[], []],
    stamm = [],
    stamm2 = [],
    gras = [],
    schilder = [];
  for (const k of [-1, 1]) {
    gelaendeNetz(g, start, end, k);
    const X = k * 8,
      seite = (x, y) => (k < 0 ? [y, x] : [x, y]);
    b.teil(band(start, end, ...seite(k * 7.62, k * 7.78), 0.012, 2), '#f2f1ec', 'matt');
    // Randsteine: leicht erhöht, abgerundet
    for (let s = start; s < end; s += 2) {
      const f = mod(s, 4) === 0 ? '#c3202a' : '#efece2';
      b.basis = rahmen(s + 1, X + k * 0.44, 0);
      b.b(f, 'plast', 0, -0.06, 0, 0.9, 0.2, 1.995, 0, 0, k * 0.1);
      b.basis = null;
    }
    // Leitplanke: verzinktes Profil mit Pfosten
    const ST = 4;
    for (let s = start; s < end; s += ST) {
      const M = rahmen(s + ST / 2, k * 9.75),
        L = ST + 0.06;
      b.basis = M;
      b.b('#6f757e', 'metall', k * 0.12, 0.38, -ST / 2 + 0.1, 0.12, 1.0, 0.09);
      for (const [y, h, x] of [[0.83, 0.11, -0.05], [0.72, 0.13, 0.02], [0.6, 0.13, -0.05], [0.49, 0.1, 0.0]]) b.b('#b4bac3', 'metall', k * x, y, 0, 0.055, h, L, 0, 0, k * (y === 0.72 ? 0 : (0.66 - y) * 2.2));
      if (mod(s, 16) === 0) b.b('#ff8a1c', 'licht', k * -0.09, 0.72, 0, 0.02, 0.07, 0.12);
      b.basis = null;
    }
    // Leitpfosten mit schwarzer Banderole und Rückstrahler
    for (let s = start + 4; s < end; s += 16) {
      b.basis = rahmen(s, k * 9.05);
      b.q('#f7f6f1', 'plast', 0, 0.5, 0, 0.13, 1.05, 0.1, 0.04);
      b.b('#17181d', 'plast', 0, 0.84, 0, 0.14, 0.17, 0.11, 0, 0, k * 0.2);
      b.b(k > 0 ? '#ff7a1c' : '#fffbe8', 'licht', 0, 0.84, 0.06, 0.05, 0.11, 0.012);
      b.basis = null;
    }
    // Kurventafeln, Reifenstapel und Bandenwerbung an der Außenseite
    for (let s = start; s < end; s += 16) {
      const kurve = (bearing(s + 20) - bearing(s - 4)) * k;
      if (kurve < -0.13) {
        const M = rahmen(s + 6, k * 10.5).multiply(mat4(0, 0, 0, 1, 1, 1, 0, k * 0.42));
        b.basis = M;
        zwei((q) => b.s('#8d949e', 'metall', q * 0.7, -0.4, 0, q * 0.7, 2.2, 0, 0.05, 0.05, 6));
        b.b('#2a2c34', 'matt', 0, 1.75, -0.03, 2.3, 1.5, 0.05);
        b.basis = null;
        const p = new T.PlaneGeometry(2.2, 1.4);
        if (k > 0) p.rotateZ(PI);
        p.applyMatrix4(M.clone().multiply(mat4(0, 1.75, 0.01)));
        schilder.push([p, 'pfeil']);
      } else if (mod(s, 48) === 0 && see(s, k) < 0.5) {
        const i = Math.floor(rng() * 6),
          p = new T.PlaneGeometry(5.4, 0.9),
          uv = p.attributes.uv;
        for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / 6);
        const M = rahmen(s + 8, k * 10.35).multiply(mat4(0, 0, 0, 1, 1, 1, 0, (-k * PI) / 2 + k * 0.12));
        p.applyMatrix4(M.clone().multiply(mat4(0, 0.86, 0.03)));
        schilder.push([p, 'werbung']);
        b.basis = M;
        b.b('#5c626c', 'matt', 0, 0.86, -0.02, 5.5, 1, 0.06);
        for (const x of [-2, 0, 2]) b.b('#5c626c', 'metall', x, 0.3, -0.08, 0.08, 1.2, 0.08);
        b.basis = null;
      }
      if (kurve < -0.15) {
        for (let i = 0; i < 7; i++) {
          b.basis = rahmen(s + i * 0.82, k * 10.3);
          for (let j = 0; j < 3; j++) b.ring(j === 1 ? '#e9e5da' : '#212228', 'gummi', 0, 0.16 + j * 0.27, 0, 0.27, 0.125, PI / 2, 0, 0, 1, 1, 1, 12);
        }
        b.basis = null;
      }
    }
    // Bewuchs
    const wasser = (s) => see(s, k) > 0.12,
      ort = (s, x) => {
        const p = gelaende(s, x * k);
        return p.y > seeSpiegel + 0.5 ? p : null;
      };
    for (let q = 0; q < 38; q++) {
      const s = rand(start, end),
        im = dorf(s) > 0.3,
        x = im ? rand(34, 64) : lerpNah(rng()),
        p = ort(s, x);
      if (!p || wasser(s)) continue;
      if (wolkig(s * 0.03 + 9 * k + 30, x * 0.05, 2) < (x < 20 ? 0.46 : 0.36)) continue;
      const h = rand(0.85, 1.45),
        nadelbaum = wolkig(s * 0.018 + 5 * k + 70, 3, 2) > 0.48 ? rng() < 0.82 : rng() < 0.22,
        M = mat4(p.x, p.y - 0.15, p.z, h, h * rand(0.92, 1.2), h, 0, rand(0, TAU));
      (nadelbaum ? tannen : laubB)[q % 2].push(M);
      (nadelbaum ? stamm2 : stamm).push(M);
    }
    for (let q = 0; q < 150; q++) {
      const s = rand(start, end),
        x = 10.7 + 15 * rng() ** 2,
        p = ort(s, x);
      if (!p) continue;
      const h = rand(0.6, 1.25);
      gras.push(mat4(p.x, p.y - 0.06, p.z, h * 1.25, h, h * 1.25, 0, rand(0, TAU)));
    }
    // Blumen, Steine, Büsche
    for (let q = 0; q < 30; q++) {
      const s = rand(start, end),
        x = rand(10.9, 19),
        p = ort(s, x),
        f = one(['#f7d21c', '#fdfbf4', '#f06a86', '#a05ad8', '#e8432e']);
      if (!p || wasser(s)) continue;
      for (let i = 0; i < 4; i++) b.k(f, 'matt', p.x + rand(-0.5, 0.5), p.y + rand(0.3, 0.55), p.z + rand(-0.5, 0.5), 0.085, 0.05, 0.085, 0, 0, 0, 5);
    }
    for (let q = 0; q < 9; q++) {
      const s = rand(start, end),
        x = rand(11.4, 30),
        p = ort(s, x) || gelaende(s, x * k),
        r = rand(0.3, 1.2),
        G = geo('fels' + (q % 3), () => {
          const g = new T.IcosahedronGeometry(1, 2),
            P = g.attributes.position;
          for (let i = 0; i < P.count; i++) {
            const v = vec().fromBufferAttribute(P, i),
              m = 0.72 + 0.6 * wolkig(v.x * 1.4 + 9 + (q % 3) * 7, v.y * 1.4 + v.z * 1.9 + 9, 3);
            P.setXYZ(i, v.x * m, v.y * m * 0.8, v.z * m);
          }
          g.computeVertexNormals();
          return g;
        });
      if (p.y > seeSpiegel - 0.8) b.teil(G, one(['#8d8a84', '#9a958c', '#7d7d7a']), 'grob', mat4(p.x, p.y + r * 0.1, p.z, r * 1.2, r, r, 0, rand(0, 6)));
    }
    // Dorf
    if (dorf(start + 40) > 0.4) {
      for (let j = 0; j < 4; j++) {
        const s = start + 10 + j * 20 + rand(-2, 2);
        if (dorf(s) < 0.6 || wasser(s)) continue;
        const x = j % 2 ? rand(21, 24) : rand(18.5, 20.5),
          p = gelaende(s, x * k);
        haus(b, mat4(p.x, p.y, p.z, 1, 1, 1, 0, -bearing(s) - (k * PI) / 2 + k * rand(0.25, 0.75)), j % 2);
        if (rng() > 0.35) {
          const q = gelaende(s + 9, 38 * k);
          haus(b, mat4(q.x, q.y, q.z, 1, 1, 1, 0, -bearing(s) - (k * PI) / 2 + k * rand(0.2, 1)), 0);
        }
      }
      // Holzzaun
      for (let s = start; s < end; s += 2.5) {
        const p = gelaende(s, 13.4 * k),
          q = gelaende(s + 2.5, 13.4 * k);
        if (wasser(s)) continue;
        b.s('#8a6a48', 'grob', p.x, p.y - 0.2, p.z, p.x, p.y + 1.05, p.z, 0.07, 0.06, 6);
        for (const h of [0.45, 0.85]) b.s('#a5845c', 'grob', p.x, p.y + h, p.z, q.x, q.y + h, q.z, 0.045, 0.045, 5);
      }
    }
    // Boote auf dem See
    if (see(start + 40, k) > 0.8)
      for (let q = 0; q < 2; q++) {
        const p = loc(start + 20 + q * 38, k * rand(36, 72));
        segelboot(b, mat4(p.x, seeSpiegel, p.z, 1, 1, 1, 0, rand(0, 6)), one(['#e2572c', '#2f7fd0', '#e8b21c']));
      }
  }
  // Kirchen an den Dörfern
  for (const [u] of DORF)
    if (u + 70 >= start && u + 70 < end) {
      const k = see(u + 70, -1) > 0.1 ? 1 : -1,
        p = gelaende(u + 70, 43 * k);
      kirche(b, mat4(p.x, p.y - 0.4, p.z, 1.05, 1.05, 1.05, 0, -bearing(u + 70) - (k * PI) / 2 + k * 0.7));
    }
  if (start === 0) startbogen(g, b, 9);
  if (start === 2000) startbogen(g, b, len);
  if (start === 0 || start === 1920) tribuene(b, start === 0 ? 34 : 1968);
  if (mod(start, 240) === 80) {
    const s = start + 60,
      k = start % 480 === 80 ? -1 : 1,
      p = loc(s, 46 * k, rand(27, 36));
    ballon(b, mat4(p.x, p.y, p.z, rand(0.9, 1.3)), one(['#d8323a', '#1f6fc4', '#7a3cc0']), '#f8f0dc');
  }
  for (const s of ramps)
    if (s >= start && s < end) {
      for (let j = 0; j < 4; j++) {
        const R = band(s - RAMPE.lang, s, lane(j) - 1.96, lane(j) + 1.96, (n) => 0.03 + 1.56 * ((n - s + RAMPE.lang) / RAMPE.lang) ** 2, 1, RAMPE.lang);
        add(R, rampenMat, true);
      }
      b.basis = rahmen(s);
      b.b('#c96a08', 'plast', 0, 0.74, 0.06, 15.9, 1.55, 0.14);
      for (let j = 0; j < 9; j++) b.b('#5c626c', 'metall', -8 + j * 2, 0.7, 0.16, 0.12, 1.5, 0.12);
      zwei((k) => {
        b.b('#f4f1e8', 'plast', k * 8.02, 0.55, 2.6, 0.1, 1.1, 5);
      });
      b.basis = null;
    }
  for (let j = 0; j < gateCount; j++) {
    const s = gateAt(j);
    if (s !== end) continue;
    for (let k = 0; k < 4; k++) {
      const x = lane(k);
      add(band(s - 58, s + 2, x - 1.95, x + 1.95, 0.006, 1, 60), spurMat[k]).renderOrder = 1;
      for (const [d, h] of [[44, 5.4], [16, 5.4]]) {
        const z = add(band(s - d, s - d + h, x - 0.95, x + 0.95, 0.01, 1, h), zifferMat[k]);
        z.renderOrder = 2;
      }
    }
  }
  if (schilder.length)
    for (const art of ['pfeil', 'werbung'])
      for (const [p, a] of schilder) if (a === art) add(p, art === 'pfeil' ? pfeilMat : schildMat, false);
  const m = b.netz(g, werk2);
  m.castShadow = m.receiveShadow = true;
  laubB.forEach((l, i) => saeen(g, LAUB[i], laubMat, l, ['#7fae3a', '#94bd45', '#6a9e34', '#a9c04a', '#86a83a', '#d0a63c']));
  tannen.forEach((l, i) => saeen(g, TANNE[i], nadelMat, l, ['#4d8448', '#3f7544', '#5c9150', '#477c3c']));
  saeen(g, STAMM, werk, stamm);
  saeen(g, STAMM2, werk, stamm2, null, false);
  saeen(detail, GRAS, halmMat, gras, ['#8fb43c', '#a8bd4c', '#77a334', '#bcc060'], false);
  g.visible = false;
  blocks.push({ g, start, detail, fern });
}
const lerpNah = (t) => (t < 0.35 ? lin(13.5, 22, t / 0.35) : lin(22, 66, (t - 0.35) / 0.65));

// Gitterträger
function traeger(b, x, y, z, X, Y, Z, w, f = '#c9ced6') {
  const d = vec(X - x, Y - y, Z - z),
    l = d.length(),
    alt = b.basis,
    M = new T.Matrix4().compose(vec(x, y, z), new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.normalize()), vec(1, 1, 1));
  b.basis = alt ? alt.clone().multiply(M) : M;
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.s(f, 'metall', a * w, 0, c * w, a * w, l, c * w, 0.065, 0.065, 6);
  const n = Math.max(2, Math.round(l / (w * 2.2)));
  for (let i = 0; i < n; i++) {
    const u = (i / n) * l,
      v = ((i + 1) / n) * l,
      q = i % 2 ? 1 : -1;
    b.s(f, 'metall', -w * q, u, w, w * q, v, w, 0.035, 0.035, 5);
    b.s(f, 'metall', -w * q, u, -w, w * q, v, -w, 0.035, 0.035, 5);
    b.s(f, 'metall', w, u, -w * q, w, v, w * q, 0.035, 0.035, 5);
    b.s(f, 'metall', -w, u, -w * q, -w, v, w * q, 0.035, 0.035, 5);
  }
  b.basis = alt;
}
const ampel = { g: group(scene), lampen: [] };
{
  const b = new Bau();
  b.q('#1b1c22', 'plast', 0, 0, 0, 3.1, 1.12, 0.5, 0.2);
  for (let i = -1; i <= 1; i++) {
    b.ring('#33353e', 'metall', i * 0.95, 0, 0.26, 0.39, 0.06);
    const m = new T.Mesh(kugel(20), new T.MeshBasicMaterial({ color: 0x25262e, toneMapped: false }));
    m.position.set(i * 0.95, 0, 0.24);
    m.scale.set(0.35, 0.35, 0.12);
    ampel.g.add(m);
    const h = flaeche(ampel.g, new T.MeshBasicMaterial({ map: scheinRot.map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), i * 0.95, 0, 0.42, 1.8, 1.8);
    ampel.lampen.push([m, h]);
  }
  zwei((s) => b.s('#5c626c', 'metall', s * 1.1, 0.5, 0, s * 1.1, 1.5, 0, 0.05, 0.05, 6));
  b.netz(ampel.g);
  frame(ampel.g, 9, 0, 5.45);
}
// n = Zahl der roten Lampen, 4 = grün
function ampelSetz(n) {
  if (ampel.n === n) return;
  ampel.n = n;
  ampel.lampen.forEach(([m, h], i) => {
    const an = n === 4 || i < n;
    m.material.color.set(n === 4 ? '#3dff8a' : an ? '#ff4a1c' : '#25262e');
    h.visible = an;
    h.material.color.set(n === 4 ? '#00ff66' : '#ffffff');
    h.material.map = n === 4 ? scheinGruen : scheinRot.map;
  });
}
const scheinGruen = spot('40,255,120', 0.8);
ampelSetz(0);
function startbogen(g, b, s) {
  const M = rahmen(s);
  b.basis = M;
  zwei((k) => {
    traeger(b, k * 10.6, -0.5, 0, k * 10.6, 7.2, 0, 0.42);
    b.q('#9aa0a8', 'grob', k * 10.6, 0.1, 0, 1.7, 0.9, 1.7, 0.15);
    for (let i = 0; i < 4; i++) b.b(i % 2 ? '#f4f1e8' : '#b81f28', 'plast', k * 10.6, 1.4 + i * 0.7, 0.5, 1.1, 0.7, 0.06);
  });
  b.basis = null;
  // Gewölbtes Schild
  const n = 28,
    schild = (z, innen) => {
      const p = [],
        uv = [],
        idx = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = lin(-1, 1, t),
          x = a * 11.4,
          y = 8.9 - 1.75 * a * a;
        p.push(x, y - 1.25, z, x, y + 1.25, z);
        uv.push(innen ? 1 - t : t, 0, innen ? 1 - t : t, 1);
        if (i) {
          const o = i * 2;
          idx.push(o - 2, o, o - 1, o - 1, o, o + 1);
        }
      }
      const q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      q.setIndex(idx);
      q.computeVertexNormals();
      q.applyMatrix4(M);
      const m = new T.Mesh(q, logo);
      g.add(m);
    };
  schild(0.5, false);
  schild(-0.5, true);
  const kante = (d, r, f) =>
    b.teil(rohr(Array.from({ length: 13 }, (_, i) => {
      const a = lin(-1, 1, i / 12);
      return [a * 11.45, 8.9 - 1.75 * a * a + d, 0];
    }), r, 8), f, 'lack', M);
  kante(1.34, 0.32, '#f4b81a');
  kante(-1.34, 0.32, '#f4b81a');
  g.add(Object.assign(new T.Mesh(band(s - 1.2, s + 1.2, -7.6, 7.6, 0.014, 0.6, 2.4), zielMat), { receiveShadow: true }));
  // Startplätze
  if (s < 100)
    for (let i = 0; i < 8; i++) {
      const q = s - 5 - i * 2.4,
        x = lane(i % 4);
      b.teil(band(q, q + 0.16, x - 1.3, x + 1.3, 0.014, 0.16), '#f2f1ec', 'matt');
      zwei((k) => b.teil(band(q - 1.2, q + 0.16, x + k * 1.22 - 0.07, x + k * 1.22 + 0.07, 0.014, 1.3), '#f2f1ec', 'matt'));
    }
}
function tribuene(b, s) {
  for (const k of [-1, 1]) {
    b.basis = rahmen(s, k * 12.2).multiply(mat4(0, 0, 0, 1, 1, 1, 0, (-k * PI) / 2));
    const kl = ['#e2432e', '#f4b81a', '#2f7fd0', '#3da35a', '#f6f1e6', '#8a4bc8', '#f07a9a', '#2a3350'],
      ha = ['#e9b48c', '#b97a50', '#7a4a30', '#f0c8a4'];
    for (let r = 0; r < 5; r++) {
      b.b(r % 2 ? '#aeb4bd' : '#9aa1ab', 'grob', 0, 0.35 + r * 0.62, -r * 1.15, 26, 0.7 + r * 0.02, 1.2);
      b.b('#24508f', 'plast', 0, 0.82 + r * 0.62, -r * 1.15 - 0.2, 26, 0.1, 0.5);
      for (let i = 0; i < 24; i++) {
        if (rng() < 0.16) continue;
        const x = -12.4 + i * 1.08 + rand(-0.15, 0.15),
          y = 1.25 + r * 0.62,
          z = -r * 1.15 - 0.2,
          f = one(kl);
        b.k(f, 'stoff', x, y, z, 0.26, 0.4, 0.2, 0, 0, 0, 5);
        b.k(one(ha), 'haut', x, y + 0.55, z, 0.17, 0.19, 0.17, 0, 0, 0, 5);
        b.k(one(['#2b1d18', '#6b3f22', '#d8b060', '#b8332a', '#f4f1e8']), 'haar', x, y + 0.62, z - 0.03, 0.18, 0.16, 0.18, 0, 0, 0, 5);
        if (rng() > 0.5) zwei((q) => b.s(f, 'stoff', x + q * 0.22, y + 0.2, z, x + q * 0.36, y + 0.72, z + 0.05, 0.07, 0.06, 5));
      }
    }
    for (const x of [-12.6, 0, 12.6]) b.s('#8d949e', 'metall', x, -0.5, -6, x, 6.6, -5.6, 0.12, 0.12, 8);
    b.b('#f4f1e8', 'plast', 0, 6.7, -3.4, 27, 0.16, 6.4, 0.12);
    b.b('#c3202a', 'plast', 0, 6.62, -0.2, 27, 0.5, 0.12);
    b.basis = null;
  }
}

// ---------- Ferne: Schneegipfel, Vorberge, See ----------
const far = group(scene),
  water = new T.Mesh(
    new T.PlaneGeometry(3400, 4900),
    new T.MeshStandardMaterial({ color: 0x1b7f94, roughness: 0.13, metalness: 0.12, normalMap: wellen.nor, normalScale: new T.Vector2(0.32, 0.32) }),
  );
wellen.nor.repeat.set(210, 300);
water.position.set(0, seeSpiegel, -1100);
water.rotation.x = -PI / 2;
scene.add(water);
function backdrop() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false, envMapIntensity: 0.5 });
  // Ringe aus Höhenfeldern; ferne Töne laufen ins Blau der Luft
  const ringe = (R0, R1, reihen, winkel, hoehe, ton) => {
    const p = [],
      c = [],
      idx = [],
      H = [];
    for (let j = 0; j <= reihen; j++)
      for (let i = 0; i <= winkel; i++) {
        const a = (i / winkel) * TAU,
          r = lin(R0, R1, j / reihen),
          y = hoehe(cos(a), sin(a), j / reihen, r);
        H.push(y);
        p.push(r * sin(a), y, -r * cos(a));
        if (j && i) {
          const o = j * (winkel + 1) + i,
            m = winkel + 1;
          idx.push(o - m - 1, o - m, o - 1, o - 1, o - m, o);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const N = g.attributes.normal;
    // Erste und letzte Spalte liegen aufeinander: Normalen angleichen, sonst sieht man eine Naht
    for (let j = 0; j <= reihen; j++) {
      const u = j * (winkel + 1),
        w = u + winkel,
        q = vec().fromBufferAttribute(N, u).add(vec().fromBufferAttribute(N, w)).normalize();
      N.setXYZ(u, q.x, q.y, q.z);
      N.setXYZ(w, q.x, q.y, q.z);
    }
    for (let i = 0; i < H.length; i++) c.push(...ton(H[i], N.getY(i), p[i * 3], p[i * 3 + 2]));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    far.add(new T.Mesh(g, mat));
  };
  const f1 = new T.Color(),
    f2 = new T.Color(),
    grat = (x, y, n) => {
      let s = 0,
        a = 0.5,
        w = 1;
      for (let i = 0; i < n; i++) {
        const v = 1 - abs(2 * rausch(x, y) - 1);
        s += a * v * v * w;
        w = clamp(v * 1.7);
        x = x * 2.07 + 5.3;
        y = y * 2.07 + 1.9;
        a *= 0.5;
      }
      return s;
    };
  ringe(
    430, 1000, 34, 400,
    (C, S, t, r) => {
      const h = grat(C * r * 0.0052 + 40, S * r * 0.0052 + 40, 7),
        q = stufe(0, 0.42, t) * (1 - 0.6 * stufe(0.66, 1, t));
      return -30 + q * (50 + 330 * h * (0.62 + 0.6 * wolkig(C * 2.3 + 20, S * 2.3 + 20, 2)));
    },
    (y, n, x, z) => {
      const r = wolkig(x * 0.03 + 60, z * 0.03 + 60, 4);
      f1.set('#4d6b4a').lerp(f2.set('#7d7f86'), stufe(45, 95, y + 40 * r)).lerp(f2.set('#6b6e78'), stufe(0.72, 0.45, n) * stufe(40, 80, y));
      f1.lerp(f2.set('#f7fafd'), stufe(118, 142, y + 90 * (r - 0.5) + 130 * (n - 0.6)));
      f1.lerp(f2.set('#a4c8e4'), 0.2 + 0.24 * stufe(120, 0, y));
      // Felsbänder und Rinnen geben den Hängen Struktur
      f1.multiplyScalar(0.8 + 0.4 * grat(x * 0.045 + 90, z * 0.045 + y * 0.02 + 90, 4) + 0.1 * (hash2(Math.round(x * 3), Math.round(z * 3)) - 0.5));
      return [f1.r, f1.g, f1.b];
    },
  );
  ringe(
    215, 400, 16, 260,
    (C, S, t, r) => -14 + sin(min(1, t * 1.35) * PI) * (13 + 58 * wolkig(C * r * 0.0105 + 70, S * r * 0.0105 + 70, 4)) + 4 * rausch(C * r * 0.11 + 200, S * r * 0.11 + 200),
    (y, n, x, z) => {
      const w = wolkig(x * 0.024 + 90, z * 0.024 + 90, 3);
      f1.set('#4c8036').lerp(f2.set('#98b552'), stufe(0.48, 0.6, w)).lerp(f2.set('#2f5f38'), stufe(0.56, 0.47, w));
      f1.multiplyScalar(0.72 + 0.5 * hash2(Math.round(x), Math.round(z)));
      f1.lerp(f2.set('#9cc6de'), 0.13);
      return [f1.r, f1.g, f1.b];
    },
  );
}

// ---------- Antworttor ----------
const hoop = group(scene),
  panels = [],
  panTex = [];
{
  const b = new Bau();
  zwei((k) => {
    traeger(b, k * 8.95, -0.3, 0, k * 8.95, 6.05, 0, 0.36);
    b.q('#9aa0a8', 'grob', k * 8.95, 0.1, 0, 1.3, 0.7, 1.4, 0.12);
    for (let j = 0; j < 4; j++) b.b(j % 2 ? '#ffc814' : '#1b1c22', 'plast', k * 8.95, 0.75 + j * 0.55, 0.42, 0.9, 0.55, 0.05);
  });
  traeger(b, -8.95, 5.86, -0.1, 8.95, 5.86, -0.1, 0.26);
  for (let i = 0; i < 4; i++) {
    b.q('#14182a', 'plast', lane(i), 4.03, 0, 3.92, 2.92, 0.4, 0.16);
    b.q(laneCols[i], 'lack', lane(i), 4.03, 0.16, 3.84, 2.82, 0.2, 0.09);
    zwei((s) => b.s('#5c626c', 'metall', lane(i) + s * 1.2, 5.4, 0, lane(i) + s * 1.2, 5.75, -0.1, 0.05, 0.05, 6));
  }
  const m = b.netz(hoop);
  m.castShadow = true;
  for (let i = 0; i < 4; i++) {
    const t = canvasTex(512, 352, () => {});
    panTex.push(t);
    const f = flaeche(hoop, flat(t, false), lane(i), 4.03, 0.275, 3.68, 2.62);
    panels.push(f);
  }
}
function showTask(index, numbers) {
  frame(hoop, gateAt(index));
  hoop.visible = true;
  hoop.s = gateAt(index);
  numbers.forEach((v, j) => {
    const tex = panTex[j],
      c = tex.image.getContext('2d'),
      g = c.createLinearGradient(0, 0, 0, 352);
    f1_.set(laneCols[j]);
    g.addColorStop(0, '#' + f1_.clone().lerp(f2_.set('#ffffff'), 0.1).getHexString());
    g.addColorStop(1, '#' + f1_.clone().lerp(f2_.set('#081028'), 0.22).getHexString());
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 352);
    c.lineWidth = 9;
    c.strokeStyle = '#ffffff';
    c.beginPath();
    c.roundRect(12, 12, 488, 328, 24);
    c.stroke();
    c.font = 'italic 900 226px "Exo",Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 24;
    c.strokeStyle = '#0b1638';
    c.strokeText(zahl(v), 249, 156, 415);
    c.fillStyle = '#fff';
    c.fillText(zahl(v), 249, 156, 415);
    c.beginPath();
    c.moveTo(208, 278);
    c.lineTo(302, 278);
    c.lineTo(255, 320);
    c.fill();
    tex.needsUpdate = true;
  });
}
const f1_ = new T.Color(),
  f2_ = new T.Color();

// ---------- Blitzmünzen ----------
const stars = [];
{
  const b = new Bau(),
    P = (L) => new T.LatheGeometry(L.map(([r, y]) => new T.Vector2(r, y)), 28);
  b.teil(P([[0.001, -0.05], [0.4, -0.05], [0.43, -0.09], [0.52, -0.09], [0.555, -0.05], [0.555, 0.05], [0.52, 0.09], [0.43, 0.09], [0.4, 0.05], [0.001, 0.05]]), '#ffbe1c', 'gold', mat4(0, 0, 0, 1, 1, 1, PI / 2));
  const s = new T.Shape();
  for (const [x, y] of [[0.05, 0.33], [-0.22, -0.03], [-0.03, -0.03], [-0.09, -0.31], [0.23, 0.07], [0.045, 0.07]]) s.lineTo(x, y);
  const e = new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false });
  e.translate(0, 0, -0.1);
  b.teil(e, '#fff3b0', 'licht');
  const g = b.geometrie();
  for (let i = 0; i < g.attributes.aM.count; i++) if (g.attributes.aM.getY(i) > 0.5) g.attributes.aM.setZ(i, 0.28);
  for (let j = 0; j < 5; j++) {
    const m = new T.Group(),
      n = new T.Mesh(g, werk);
    n.castShadow = true;
    m.add(n);
    scene.add(m);
    stars.push(m);
  }
}

let detailStufe = 2;
function world(s, zeit = 0) {
  const f = loc(s + 13);
  sun.target.position.copy(f);
  sun.position.copy(f).addScaledVector(sonne, 72);
  const weit = detailStufe > 1 ? 330 : detailStufe ? 250 : 190;
  for (const b of blocks) {
    b.g.visible = b.start < s + weit && b.start + 80 > s - 14;
    b.detail.visible = detailStufe > 1 && b.start < s + 62;
  }
  ampel.g.visible = s < 60;
  sky.position.copy(camera.position);
  far.position.set(camera.position.x, camera.position.y * 0.35, camera.position.z);
  wellen.nor.offset.set(zeit * 0.02, zeit * 0.034);
}
backdrop();
for (let start = -80; start < 2240; start += 80) segment(start);
