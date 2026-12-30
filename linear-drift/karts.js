// Eigene 3D-Modelle der 24 Figuren und Fahrzeuge, nach den Bildvorlagen in assets/ gebaut.
// Blick nach vorn ist −z. Der Fahrer sitzt bei (0 | 0,9 | 0), der Kopf bei etwa y = 1,9.
'use strict';
const SCHWARZ = '#1b1c22',
  GUMMI = '#24242a',
  CHROM = '#c9ced6',
  STAHL = '#8d949e',
  CREME = '#f1e4c8';

// ---------- Fahrzeuge ----------
function radNetz(r, w, felge, nabe, noppen, klein) {
  return geo(['rad', r, w, felge, nabe, noppen, klein].join('_'), () => {
    const b = new Bau(),
      n = klein ? 16 : 28,
      h = w / 2,
      dreh = mat4(0, 0, 0, 1, 1, 1, 0, 0, -PI / 2),
      profil = (P) => new T.LatheGeometry(P.map(([a, y]) => new T.Vector2(a, y)), n);
    const R = noppen ? r * 0.94 : r;
    b.teil(
      profil([
        [r * 0.58, -h * 0.9], [r * 0.66, -h], [r * 0.84, -h], [R * 0.95, -h * 0.84], [R, -h * 0.52], [R * 1.005, 0],
        [R, h * 0.52], [R * 0.95, h * 0.84], [r * 0.84, h], [r * 0.66, h], [r * 0.58, h * 0.9],
      ]),
      GUMMI, 'gummi', dreh,
    );
    // Profil: Stollen oder Rillen
    const z = noppen ? (klein ? 11 : 16) : klein ? 0 : 26;
    for (let i = 0; i < z; i++) {
      const a = (i / z) * TAU;
      if (noppen)
        for (const s of [-1, 1]) {
          const q = a + (s > 0 ? PI / z : 0);
          klein
            ? b.b(GUMMI, 'gummi', s * h * 0.5, R * cos(q), R * sin(q), w * 0.44, r * 0.17, ((TAU * r) / z) * 0.56, q)
            : b.q(GUMMI, 'gummi', s * h * 0.5, R * cos(q), R * sin(q), w * 0.44, r * 0.17, ((TAU * r) / z) * 0.56, 0.03, q);
          b.b(GUMMI, 'gummi', s * h * 0.96, R * 0.86 * cos(q), R * 0.86 * sin(q), w * 0.12, r * 0.24, ((TAU * r) / z) * 0.42, q);
        }
      else
        zwei((s) => b.b('#17171b', 'gummi', s * h * 0.45, R * 0.997 * cos(a), R * 0.997 * sin(a), w * 0.4, 0.014, 0.018, a, s * 0.45));
    }
    zwei((s) => {
      const M = (x) => mat4(s * x, 0, 0, 1, 1, 1, 0, 0, (-s * PI) / 2);
      b.teil(profil([[0.001, h * 0.42], [r * 0.4, h * 0.44], [r * 0.5, h * 0.8], [r * 0.6, h * 0.99], [r * 0.655, h * 1.02], [r * 0.66, h * 0.9]]), felge, 'lack', M(0));
      const sp = 5;
      for (let i = 0; i < sp && !klein; i++) {
        const a = (i / sp) * TAU;
        b.q(felge, 'lack', s * h * 0.66, r * 0.33 * cos(a), r * 0.33 * sin(a), h * 0.34, r * 0.42, r * 0.15, 0.02, a);
        b.k('#26272d', 'metall', s * h * 0.96, r * 0.17 * cos(a + 0.6), r * 0.17 * sin(a + 0.6), 0.014, 0.014, 0.014, 0, 0, 0, 6);
      }
      b.teil(profil([[0.001, h * 1.06], [r * 0.12, h * 1.04], [r * 0.2, h * 0.9], [r * 0.24, h * 0.42]]), nabe, 'lack', M(0));
    });
    return b.geometrie();
  });
}
const lampe = (b, x, y, z, w, h, f = '#ff2a1c', rand = SCHWARZ) => {
  b.q(rand, 'plast', x, y, z, w + 0.07, h + 0.07, 0.1, 0.04);
  b.q(f, 'licht', x, y, z + 0.045, w, h, 0.06, 0.028);
  b.q('#ffd9cf', 'licht', x, y + h * 0.2, z + 0.074, w * 0.7, h * 0.16, 0.012, 0.005);
};
const scheinwerfer = (b, x, y, z, r, rand) => {
  b.k(rand, 'lack', x, y, z, r * 1.22, r * 1.22, r * 0.9);
  b.k('#fff3c4', 'licht', x, y, z - r * 0.42, r, r, r * 0.62);
};
const auspuff = (b, x, y, z, r, l, art = CHROM, neig = 0) => {
  b.s(art, 'metall', x, y - neig, z - l, x, y, z, r, r, 14);
  b.ring(art, 'metall', x, y, z, r, r * 0.2, 0, 0, 0, 1, 1, 1, 16);
  b.k('#0b0b0e', 'matt', x, y, z - 0.01, r * 0.86, r * 0.86, 0.02);
};
const motor = (b, y, z, w = 0.62) => {
  b.q('#4a4d55', 'metall', 0, y, z, w, 0.34, 0.36, 0.06);
  for (let i = -2; i <= 2; i++) b.q(STAHL, 'metall', 0, y + 0.02 + i * 0.062, z + 0.02, w * 1.1, 0.022, 0.4, 0.01);
  zwei((s) => b.s(SCHWARZ, 'gummi', s * w * 0.3, y + 0.15, z, s * w * 0.34, y + 0.42, z - 0.16, 0.035));
};
const sitz = (b, y, z, f = SCHWARZ) => {
  b.q(f, 'leder', 0, y, z, 0.86, 0.86, 0.17, 0.085, 0.16);
  zwei((s) => b.q(f, 'leder', s * 0.42, y - 0.08, z - 0.1, 0.13, 0.62, 0.32, 0.06, 0.16));
  b.q(f, 'leder', 0, y - 0.42, z - 0.36, 0.84, 0.16, 0.7, 0.07);
};
const lenkrad = (b, y, z) => {
  b.ring(SCHWARZ, 'gummi', 0, y, z, 0.235, 0.036, -0.95);
  b.s('#3d4048', 'metall', 0, y, z, 0, y - 0.3, z - 0.38, 0.035);
  b.k('#3d4048', 'plast', 0, y, z, 0.08, 0.04, 0.08);
};
const lenker = (b, y, z, w, f = STAHL) => {
  b.teil(rohr([[-w, y, z + 0.1], [-w * 0.5, y + 0.03, z], [0, y - 0.04, z - 0.06], [w * 0.5, y + 0.03, z], [w, y, z + 0.1]], 0.034), f, 'metall');
  zwei((s) => b.s(SCHWARZ, 'gummi', s * w * 0.62, y + 0.02, z + 0.03, s * w * 1.06, y - 0.01, z + 0.12, 0.052));
};
const FAHRZEUG = {
  kart(b, o) {
    const S = [
      [-1.72, 0.12, 0.05, 0.45, 2.4], [-1.58, 0.38, 0.13, 0.49, 2.6], [-1.15, 0.52, 0.23, 0.6, 2.8], [-0.7, 0.56, 0.25, 0.66, 3],
      [-0.42, 0.6, 0.2, 0.58, 3.4], [0.2, 0.62, 0.17, 0.5, 4], [0.75, 0.62, 0.2, 0.53, 4], [1.08, 0.56, 0.2, 0.58, 3.4], [1.2, 0.4, 0.12, 0.58, 3],
    ];
    b.teil(rumpf(S), o.c, 'lack');
    if (o.streif) b.teil(streifen(S, 0.13, 0, 0.012, -1.6, -0.45), o.streif, 'lack');
    if (o.streif2) zwei((s) => b.teil(streifen(S, 0.055, s * 0.12, 0.012, -1.6, -0.45), o.streif2, 'lack'));
    b.q('#2c2e36', 'plast', 0, 0.31, 0, 1.36, 0.1, 2.3, 0.05);
    zwei((s) => {
      b.q(o.d, 'lack', s * 0.74, 0.48, 0.02, 0.36, 0.3, 1.12, 0.12);
      b.q('#22242b', 'plast', s * 0.925, 0.5, -0.08, 0.03, 0.12, 0.5, 0.01);
      b.q(o.c, 'lack', s * 0.6, 0.72, 0.42, 0.22, 0.22, 0.95, 0.1, 0.1);
      scheinwerfer(b, s * 0.36, 0.7, -1.32, 0.1, o.d);
      b.s('#4c4f58', 'metall', s * 0.4, 0.42, -1.0, s * 0.8, 0.42, -1.0, 0.045);
      b.s('#4c4f58', 'metall', s * 0.3, 0.46, 0.94, s * 0.84, 0.46, 0.94, 0.06);
      lampe(b, s * 0.47, 0.8, 1.17, 0.25, 0.1);
    });
    b.teil(rohr([[-0.7, 0.4, -1.12], [-0.72, 0.4, -1.62], [-0.45, 0.4, -1.82], [0.45, 0.4, -1.82], [0.72, 0.4, -1.62], [0.7, 0.4, -1.12]], 0.075, 10), o.d, o.dArt || 'lack');
    // Heck
    b.q(o.d, 'lack', 0, 0.8, 1.02, 1.3, 0.24, 0.3, 0.1);
    motor(b, 0.6, 1.1);
    b.teil(rohr([[-0.62, 0.42, 1.05], [-0.62, 0.36, 1.42], [-0.3, 0.36, 1.52], [0.3, 0.36, 1.52], [0.62, 0.36, 1.42], [0.62, 0.42, 1.05]], 0.05, 9), o.d, o.dArt || 'lack');
    sitz(b, 1.02, 0.5);
    lenkrad(b, 1.1, -0.56);
    b.haus = 0;
    if (o.fluegel) {
      zwei((s) => {
        b.q(SCHWARZ, 'plast', s * 0.46, 1.14, 1.0, 0.09, 0.62, 0.2, 0.04, -0.22);
        b.q(o.ende || o.c, 'lack', s * 0.98, 1.47, 1.13, 0.2, 0.34, 0.64, 0.09, 0.08);
      });
      b.q(o.fluegel, 'lack', 0, 1.46, 1.13, 1.84, 0.13, 0.5, 0.06, 0.12);
      b.q(SCHWARZ, 'plast', 0, 1.53, 1.36, 1.72, 0.05, 0.05, 0.02);
    }
    if (o.extra) o.extra(b);
    const jets = o.rohre || [[-0.34, 0.6, 1.62], [0.34, 0.6, 1.62]];
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.105, 0.42, o.rohrFarbe);
    return { jets, h: 0, raeder: [[-0.93, 0.92, 0.46, 0.44], [0.93, 0.92, 0.46, 0.44], [-0.88, -1.0, 0.4, 0.34, 1], [0.88, -1.0, 0.4, 0.34, 1]], griff: [0.21, 1.12, -0.54], breit: 1 };
  },
  buggy(b, o) {
    const S = [
      [-1.55, 0.3, 0.14, 0.72, 2.6], [-1.4, 0.46, 0.24, 0.8, 2.8], [-1.0, 0.52, 0.28, 0.88, 2.8], [-0.62, 0.56, 0.24, 0.86, 3.2],
      [-0.4, 0.6, 0.16, 0.7, 4], [0.5, 0.62, 0.16, 0.7, 4], [0.85, 0.6, 0.26, 0.82, 3.4], [1.2, 0.52, 0.24, 0.84, 3], [1.32, 0.4, 0.16, 0.82, 3],
    ];
    b.teil(rumpf(S), o.c, 'lack');
    if (o.streif) b.teil(streifen(S, 0.15, 0, 0.012, -1.45, -0.55), o.streif, 'lack');
    b.q('#2c2e36', 'plast', 0, 0.5, 0, 1.2, 0.14, 2.4, 0.06);
    zwei((s) => {
      const k = o.kot || o.c;
      b.teil(fluegel(0.66, 0.27, 0.05, 28, 168), k, 'lack', mat4(s * 0.98, 0.53, 0.98));
      b.teil(fluegel(0.64, 0.25, 0.05, 20, 160), k, 'lack', mat4(s * 0.95, 0.52, -1.02));
      b.teil(rohr([[s * 0.62, 0.62, 0.62], [s * 0.72, 0.6, 0.1], [s * 0.7, 0.78, -0.42], [s * 0.6, 1.02, -0.62]], 0.075, 9), o.rahmen, o.rArt || 'lack');
      // Federbeine
      b.s(STAHL, 'metall', s * 0.52, 1.0, 0.84, s * 0.78, 0.5, 0.96, 0.04);
      for (let i = 0; i < 5; i++) b.ring(o.feder || '#e8b21c', 'lack', s * (0.56 + i * 0.045), 0.93 - i * 0.085, 0.855 + i * 0.02, 0.085, 0.02, PI / 2, 0, 0, 1, 1, 1, 14);
      b.s('#4c4f58', 'metall', s * 0.3, 0.54, 0.98, s * 0.85, 0.5, 0.98, 0.06);
      b.s('#4c4f58', 'metall', s * 0.3, 0.54, -1.02, s * 0.85, 0.5, -1.02, 0.05);
      scheinwerfer(b, s * 0.44, 0.9, -1.42, 0.13, o.rahmen);
      lampe(b, s * 0.4, 0.94, 1.3, 0.2, 0.11);
    });
    b.teil(rohr([[-0.45, 0.62, -1.42], [-0.44, 0.58, -1.74], [0.44, 0.58, -1.74], [0.45, 0.62, -1.42]], 0.07, 9), o.rahmen, o.rArt || 'lack');
    // Überrollbügel, oben offen für die Sicht auf den Fahrer
    if (o.buegel !== 0) {
      const y = o.buegel || 1.98;
      b.teil(rohr([[-0.62, 0.86, 0.95], [-0.66, 1.4, 0.95], [-0.6, y - 0.12, 0.92], [-0.44, y, 0.9], [0.44, y, 0.9], [0.6, y - 0.12, 0.92], [0.66, 1.4, 0.95], [0.62, 0.86, 0.95]], 0.066, 9), o.rahmen, o.rArt || 'lack');
      zwei((s) => b.s(o.rahmen, o.rArt || 'lack', s * 0.63, 1.5, 0.94, s * 0.5, 0.94, 1.28, 0.045));
    }
    motor(b, 0.8, 1.22, 0.5);
    b.teil(rohr([[-0.56, 0.66, 1.2], [-0.5, 0.58, 1.55], [0.5, 0.58, 1.55], [0.56, 0.66, 1.2]], 0.06, 9), o.rahmen, o.rArt || 'lack');
    sitz(b, 1.2, 0.5, o.sitz);
    lenkrad(b, 1.32, -0.56);
    if (o.extra) o.extra(b);
    const jets = [[-0.24, 0.72, 1.66], [0.24, 0.72, 1.66]];
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.09, 0.4, o.rohrFarbe);
    return { jets, h: 0.22, raeder: [[-1.0, 0.98, 0.53, 0.46], [1.0, 0.98, 0.53, 0.46], [-0.97, -1.02, 0.52, 0.42, 1], [0.97, -1.02, 0.52, 0.42, 1]], griff: [0.21, 1.12, -0.54], breit: 1.06 };
  },
  quad(b, o) {
    const S = [
      [-1.42, 0.24, 0.12, 0.98, 2.6], [-1.25, 0.36, 0.2, 1.02, 2.8], [-0.8, 0.36, 0.24, 1.04, 2.6], [-0.4, 0.26, 0.2, 0.98, 2.6],
      [0.1, 0.27, 0.16, 0.94, 2.8], [0.8, 0.36, 0.18, 0.96, 3], [1.2, 0.34, 0.12, 1.0, 3], [1.3, 0.22, 0.07, 1.0, 3],
    ];
    b.teil(rumpf(S), o.c, 'lack');
    b.q('#33353d', 'metall', 0, 0.62, 0, 0.6, 0.4, 1.5, 0.1);
    b.q(SCHWARZ, 'leder', 0, 1.13, 0.42, 0.5, 0.17, 1.15, 0.08);
    zwei((s) => {
      b.teil(fluegel(0.68, 0.31, 0.05, 24, 170), o.kot, 'lack', mat4(s * 0.92, 0.52, 0.94));
      b.teil(fluegel(0.66, 0.29, 0.05, 14, 158), o.kot, 'lack', mat4(s * 0.9, 0.52, -0.98));
      b.q(o.kot, 'lack', s * 0.5, 1.08, 0.95, 0.5, 0.08, 0.7, 0.04);
      b.q(o.kot, 'lack', s * 0.5, 1.06, -0.95, 0.5, 0.08, 0.6, 0.04);
      b.s(STAHL, 'metall', s * 0.3, 1.0, 0.9, s * 0.74, 0.5, 0.94, 0.04);
      for (let i = 0; i < 5; i++) b.ring(o.feder, 'lack', s * (0.38 + i * 0.075), 0.93 - i * 0.085, 0.92, 0.085, 0.02, PI / 2, 0, 0, 1, 1, 1, 14);
      b.s('#4c4f58', 'metall', s * 0.2, 0.54, 0.94, s * 0.8, 0.52, 0.94, 0.06);
      scheinwerfer(b, s * 0.24, 1.05, -1.32, 0.11, SCHWARZ);
      lampe(b, s * 0.5, 0.94, 1.3, 0.24, 0.1);
      b.q('#2c2e36', 'plast', s * 0.52, 0.5, 0, 0.3, 0.07, 0.9, 0.03);
    });
    b.teil(rohr([[-0.42, 1.16, 0.95], [-0.42, 1.24, 1.4], [0.42, 1.24, 1.4], [0.42, 1.16, 0.95]], 0.04, 8), o.rahmen, 'metall');
    b.teil(rohr([[-0.34, 0.9, -1.35], [-0.34, 0.72, -1.7], [0.34, 0.72, -1.7], [0.34, 0.9, -1.35]], 0.05, 8), o.rahmen, 'metall');
    b.q(SCHWARZ, 'plast', 0, 0.8, 1.32, 0.66, 0.24, 0.1, 0.04);
    lenker(b, 1.42, -0.56, 0.5);
    if (o.extra) o.extra(b);
    const jets = [[0.26, 0.72, 1.56], [-0.26, 0.72, 1.56]];
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.1, 0.5, o.rohrFarbe);
    return { jets, h: 0.3, raeder: [[-0.92, 0.94, 0.54, 0.48], [0.92, 0.94, 0.54, 0.48], [-0.9, -0.98, 0.52, 0.44, 1], [0.9, -0.98, 0.52, 0.44, 1]], griff: [0.44, 1.16, -0.5], breit: 1, rad: 1 };
  },
  rad(b, o) {
    const sport = o.sport,
      heckH = sport ? 0.16 : 0;
    // Tank, Sitzbank und Heck
    const tank = [[-0.78, 0.1, 0.08, 1.02, 2.4], [-0.62, 0.23, 0.18, 1.04, 2.4], [-0.32, 0.28, 0.23, 1.06, 2.4], [-0.02, 0.2, 0.17, 1.0, 2.4], [0.12, 0.1, 0.1, 0.96, 2.4]];
    b.teil(rumpf(tank), o.tank || o.c, 'lack');
    if (o.streif) b.teil(streifen(tank, 0.06, 0, 0.01, -0.7, 0), o.streif, 'lack');
    const heck = [[0.1, 0.17, 0.1, 0.92, 2.6], [0.55, 0.23, 0.13, 0.96 + heckH * 0.3, 2.6], [1.0, 0.21, 0.12, 1.03 + heckH, 2.6], [1.32, 0.11, 0.06, 1.1 + heckH * 1.4, 2.6]];
    b.teil(rumpf(heck), o.heck || o.c, 'lack');
    b.q(o.sitz || SCHWARZ, 'leder', 0, 1.05 + heckH * 0.25, 0.42, 0.4, 0.13, 0.8, 0.06, -0.05 - heckH * 0.4);
    // Motorblock mit Kühlrippen
    b.q('#3b3d45', 'metall', 0, 0.56, -0.02, 0.4, 0.42, 0.62, 0.1);
    for (let i = 0; i < 5; i++) b.q(STAHL, 'metall', 0, 0.62 + i * 0.055, -0.12, 0.46, 0.024, 0.36, 0.01, 0.2);
    zwei((s) => {
      b.k(STAHL, 'metall', s * 0.22, 0.5, 0.12, 0.07, 0.17, 0.17);
      b.teil(rohr([[s * 0.17, 0.92, -0.5], [s * 0.2, 0.55, -0.3], [s * 0.2, 0.42, 0.2], [s * 0.17, 0.62, 0.75], [s * 0.14, 0.96, 0.85]], 0.036, 7), o.rahmen || '#3b3d45', 'metall');
      // Schwinge, Federbein, Gabel
      b.s('#575b66', 'metall', s * 0.2, 0.52, 0.2, s * 0.21, 0.46, 1.06, 0.05);
      b.s(CHROM, 'metall', s * 0.22, 0.6, 0.98, s * 0.19, 0.96, 0.66, 0.032);
      for (let i = 0; i < 5; i++) b.ring(o.feder || CHROM, 'metall', s * 0.21, 0.66 + i * 0.05, 0.92 - i * 0.046, 0.062, 0.014, 1.0, 0, 0, 1, 1, 1, 12);
      b.s(o.gabel || CHROM, 'metall', s * 0.17, 0.44, -1.16, s * 0.15, 1.16, -0.74, 0.042);
    });
    // Schutzbleche schmal am Rad
    b.teil(fluegel(0.52, 0.15, 0.03, sport ? 70 : 50, 172), o.blech || o.c, 'lack', mat4(0, 0.46, 1.04));
    b.teil(fluegel(0.52, 0.14, 0.03, 30, 140), o.blech || o.c, 'lack', mat4(0, 0.45, -1.14));
    if (sport) {
      const V = [[-1.32, 0.06, 0.04, 0.92, 2.4], [-1.1, 0.2, 0.16, 0.98, 2.4], [-0.8, 0.3, 0.26, 0.98, 2.4], [-0.52, 0.28, 0.24, 0.9, 2.4], [-0.4, 0.2, 0.16, 0.86, 2.4]];
      b.teil(rumpf(V), o.c, 'lack');
      zwei((s) => {
        b.q(o.akz || o.d, 'lack', s * 0.29, 0.72, -0.42, 0.06, 0.2, 0.66, 0.03, 0.35);
        b.q('#fff3c4', 'licht', s * 0.13, 0.98, -1.17, 0.13, 0.06, 0.08, 0.025, 0, s * 0.35);
      });
      b.q(o.akz || o.d, 'lack', 0, 1.2, 1.12, 0.26, 0.05, 0.4, 0.02, -0.25);
    } else scheinwerfer(b, 0, 1.0, -1.0, 0.16, o.lampe || o.c);
    lampe(b, 0, 0.98 + heckH * 1.1, 1.3 - (sport ? 0 : 0.04), 0.22, 0.09);
    b.q('#30333b', 'plast', 0, 0.72, 1.44, 0.24, 0.16, 0.03, 0.012, -0.25);
    lenker(b, sport ? 1.17 : 1.3, -0.66, sport ? 0.42 : 0.5, o.gabel);
    if (o.extra) o.extra(b);
    const jets = o.rohre || (sport ? [[0.25, 0.86, 1.22]] : [[-0.27, 0.44, 1.32], [0.27, 0.44, 1.32]]);
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.085, sport ? 0.5 : 0.85, o.rohrFarbe, sport ? 0.18 : 0);
    return { jets, h: 0.06, raeder: [[0, 1.04, 0.46, sport ? 0.3 : 0.27], [0, -1.16, 0.45, 0.22, 1]], griff: [0.42, sport ? 1.1 : 1.22, -0.56], breit: 0.45, rad: 1 };
  },
  roller(b, o) {
    const S = [[0.0, 0.16, 0.14, 0.72, 3], [0.25, 0.27, 0.3, 0.72, 3], [0.7, 0.34, 0.34, 0.74, 2.8], [1.1, 0.29, 0.28, 0.78, 2.6], [1.32, 0.14, 0.13, 0.82, 2.4]];
    b.teil(rumpf(S), o.c, 'lack');
    b.q(o.d, 'leder', 0, 1.12, 0.56, 0.44, 0.17, 0.98, 0.08);
    b.q(o.d, 'lack', 0, 0.4, -0.18, 0.56, 0.1, 0.8, 0.05);
    const V = [[-0.86, 0.12, 0.34, 0.8, 2.8], [-0.76, 0.36, 0.42, 0.82, 2.6], [-0.66, 0.42, 0.46, 0.82, 2.6], [-0.6, 0.38, 0.42, 0.82, 2.6]];
    b.teil(rumpf(V), o.c, 'lack');
    b.teil(rohr([[-0.42, 0.42, -0.64], [-0.44, 0.9, -0.64], [-0.2, 1.24, -0.66], [0.2, 1.24, -0.66], [0.44, 0.9, -0.64], [0.42, 0.42, -0.64]], 0.03), o.d, 'lack');
    b.teil(fluegel(0.44, 0.17, 0.04, 20, 160), o.c, 'lack', mat4(0, 0.4, -1.06));
    zwei((s) => {
      for (let i = 0; i < 3; i++) b.q('#4d4690', 'plast', s * 0.338, 0.66 + i * 0.09, 0.72, 0.03, 0.035, 0.3, 0.012);
      b.s(CHROM, 'metall', s * 0.12, 0.4, -1.08, s * 0.1, 1.0, -0.78, 0.04);
      b.k('#ffa51f', 'licht', s * 0.3, 0.86, 1.16, 0.055, 0.055, 0.05);
    });
    scheinwerfer(b, 0, 1.2, -0.86, 0.17, o.c);
    lampe(b, 0, 0.92, 1.3, 0.22, 0.12);
    lenker(b, 1.34, -0.68, 0.46, CHROM);
    const jets = [[0.3, 0.38, 1.26]];
    auspuff(b, 0.3, 0.38, 1.26, 0.09, 0.6);
    return { jets, h: 0.1, raeder: [[0, 0.98, 0.4, 0.28], [0, -1.06, 0.39, 0.24, 1]], griff: [0.4, 1.24, -0.58], breit: 0.45, rad: 1 };
  },
  trike(b, o) {
    const S = [[-0.7, 0.12, 0.1, 1.02, 2.6], [-0.4, 0.26, 0.2, 0.98, 2.6], [0, 0.3, 0.2, 0.84, 2.8], [0.5, 0.5, 0.24, 0.78, 3], [1.05, 0.56, 0.22, 0.8, 3], [1.25, 0.4, 0.12, 0.8, 3]];
    b.teil(rumpf(S), o.c, 'lack');
    zwei((s) => {
      b.teil(fluegel(0.62, 0.3, 0.05, 20, 170), o.c, 'lack', mat4(s * 0.9, 0.5, 0.92));
      b.teil(rohr([[s * 0.16, 1.02, -0.7], [s * 0.24, 0.62, -0.42], [s * 0.3, 0.52, 0.2], [s * 0.36, 0.62, 0.5]], 0.06, 8), o.d, 'lack');
      b.s(CHROM, 'metall', s * 0.18, 0.46, -1.3, s * 0.16, 1.2, -0.82, 0.045);
      b.s('#4c4f58', 'metall', s * 0.2, 0.5, 0.92, s * 0.8, 0.5, 0.92, 0.06);
      lampe(b, s * 0.4, 0.86, 1.24, 0.22, 0.1);
    });
    b.teil(fluegel(0.54, 0.17, 0.04, 26, 150), o.d, 'lack', mat4(0, 0.48, -1.3));
    scheinwerfer(b, 0, 1.12, -1.06, 0.19, o.d);
    b.q(SCHWARZ, 'leder', 0, 1.02, 0.42, 0.66, 0.16, 0.8, 0.07);
    b.q(SCHWARZ, 'leder', 0, 1.22, 0.84, 0.66, 0.36, 0.14, 0.06, -0.2);
    b.q('#2c2e36', 'plast', 0, 0.62, 1.22, 0.8, 0.22, 0.12, 0.05);
    lenker(b, 1.36, -0.74, 0.52, CHROM);
    const jets = [[-0.3, 0.56, 1.5], [0.3, 0.56, 1.5]];
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.1, 0.5);
    return { jets, h: 0.08, raeder: [[-0.92, 0.92, 0.5, 0.42], [0.92, 0.92, 0.5, 0.42], [0, -1.3, 0.47, 0.28, 1]], griff: [0.44, 1.26, -0.62], breit: 0.98, rad: 1 };
  },
  schweb(b, o) {
    const S = [[-1.7, 0.3, 0.05, 0.42, 2.2], [-1.4, 0.8, 0.12, 0.44, 2.4], [-0.7, 1.06, 0.15, 0.46, 2.6], [0.3, 1.12, 0.16, 0.46, 2.6], [1.0, 0.96, 0.15, 0.46, 2.6], [1.35, 0.5, 0.08, 0.46, 2.4]];
    b.teil(rumpf(S, 28), o.d, 'lack');
    const O = S.map(([z, w, h, y, e]) => [z * 0.94, w * 0.9, h * 1.05, y + 0.14, e]);
    b.teil(rumpf(O, 28), o.c, 'lack');
    b.teil(rumpf([[-1.35, 0.2, 0.05, 0.66], [-1.0, 0.42, 0.18, 0.72], [-0.6, 0.44, 0.2, 0.74], [-0.45, 0.3, 0.12, 0.72]]), o.d, 'lack');
    zwei((s) => {
      b.ring(o.c, 'lack', s * 1.12, 0.6, 0.72, 0.46, 0.15, PI / 2, 0, 0, 1, 1, 1.1);
      b.ring('#7fe9ff', 'licht', s * 1.12, 0.45, 0.72, 0.43, 0.035, PI / 2);
      for (let i = 0; i < 5; i++) b.q(o.f, 'lack', s * 1.12 + 0.2 * cos(i * 1.257), 0.62, 0.72 + 0.2 * sin(i * 1.257), 0.36, 0.03, 0.13, 0.014, 0.3, -i * 1.257);
      b.k(o.f, 'lack', s * 1.12, 0.65, 0.72, 0.11, 0.07, 0.11);
      b.q('#fff3c4', 'licht', s * 0.52, 0.55, -1.5, 0.3, 0.07, 0.1, 0.03, 0, -s * 0.4);
      lampe(b, s * 0.4, 0.62, 1.24, 0.3, 0.09);
      b.s('#3d4048', 'metall', s * 0.3, 0.8, -0.45, s * 0.26, 1.12, -0.5, 0.035);
      b.k(SCHWARZ, 'gummi', s * 0.26, 1.15, -0.5, 0.07, 0.09, 0.07);
    });
    b.teil(rumpf([[0.5, 0.42, 0.42, 1.0, 3], [0.62, 0.5, 0.5, 1.02, 2.8], [0.76, 0.44, 0.44, 1.02, 2.8], [0.82, 0.3, 0.3, 1.02, 2.8]]), o.c, 'lack');
    b.q(SCHWARZ, 'leder', 0, 1.0, 0.47, 0.74, 0.76, 0.14, 0.06);
    const jets = [[-0.32, 0.46, 1.42], [0.32, 0.46, 1.42]];
    for (const [x, y, z] of jets) auspuff(b, x, y, z, 0.1, 0.3);
    return { jets, h: 0, raeder: [], schwebt: 1, griff: [0.26, 1.16, -0.5], breit: 1.3 };
  },
  keil(b, o) {
    const eckig = (P, f, art) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3));
      g.computeVertexNormals();
      b.teil(g, f, art);
    };
    // Facettierter Rumpf wie geschliffener Kristall
    zwei((s) => {
      const a = [0, 0.42, -1.95], q = [s * 0.75, 0.5, -0.55], r = [s * 1.02, 0.42, 1.05], t = [s * 0.42, 0.86, -0.5], u = [s * 0.55, 0.92, 1.05], m = [0, 0.8, -0.95], h = [0, 0.95, 1.05], l = [s * 0.8, 0.25, 0.9], n = [0, 0.28, -1.6], v = [0, 0.25, 1.05];
      const d = (x, y, z, f = o.c) => eckig(s > 0 ? [x, z, y] : [x, y, z], f, 'lack');
      d(a, t, q);
      d(a, m, t, o.d);
      d(q, t, u, '#a45cf5');
      d(q, u, r);
      d(m, h, u, '#7a33d6');
      d(m, u, t, '#8b45ea');
      d(a, q, l, '#5b24a8');
      d(q, r, l, '#5b24a8');
      d(a, l, n, '#3d1a78');
      d(n, l, v, '#3d1a78');
      d(r, u, h, '#6b2fc0');
      d(r, h, v, '#4b1f8c');
      d(r, v, l, '#4b1f8c');
      b.s('#4f2496', 'lack', s * 1.12, 0.56, -0.25, s * 1.12, 0.56, 1.12, 0.3, 0.27, 12);
      b.ring('#d9b8ff', 'metall', s * 1.12, 0.56, 1.12, 0.27, 0.05);
      b.k('#c98dff', 'licht', s * 1.12, 0.56, 1.08, 0.2, 0.2, 0.05);
      b.k('#1d0d38', 'matt', s * 1.12, 0.56, -0.24, 0.24, 0.24, 0.05);
      b.q('#fff3c4', 'licht', s * 0.36, 0.6, -1.3, 0.3, 0.04, 0.1, 0.015, 0.3, s * 0.7);
      lampe(b, s * 0.42, 0.72, 1.08, 0.3, 0.09);
      b.q('#7fdcff', 'licht', s * 0.5, 0.24, 0.3, 0.12, 0.04, 1.4, 0.015);
    });
    b.q(o.d, 'lack', 0, 1.12, 0.74, 0.98, 0.72, 0.3, 0.12, 0.12);
    b.q('#4b1f8c', 'leder', 0, 1.1, 0.56, 0.8, 0.7, 0.14, 0.06, 0.12);
    lenkrad(b, 1.12, -0.56);
    return { jets: [[-1.12, 0.56, 1.16], [1.12, 0.56, 1.16]], h: 0.02, raeder: [], schwebt: 1, griff: [0.21, 1.14, -0.54], breit: 1.35 };
  },
  schlitten(b, o) {
    const S = [[-1.75, 0.1, 0.06, 0.78, 2.4], [-1.5, 0.32, 0.18, 0.84, 2.4], [-1.05, 0.46, 0.28, 0.9, 2.6], [-0.6, 0.42, 0.28, 0.9, 2.8], [-0.2, 0.36, 0.2, 0.84, 3], [0.7, 0.42, 0.18, 0.84, 3.4], [1.25, 0.38, 0.14, 0.88, 3], [1.36, 0.26, 0.08, 0.88, 3]];
    b.teil(rumpf(S), o.c, 'lack');
    b.teil(streifen(S, 0.1, 0, 0.012, -1.7, -0.6), '#eef4fa', 'lack');
    zwei((s) => {
      b.q(o.d, 'lack', s * 0.42, 0.98, -0.9, 0.08, 0.12, 0.95, 0.04, -0.12, s * 0.14);
      // Kufen
      b.teil(rohr([[s * 0.68, 0.34, -2.05], [s * 0.68, 0.12, -1.85], [s * 0.68, 0.075, -1.4], [s * 0.68, 0.075, -0.75]], 0.06, 8), o.c, 'lack', mat4(0, 0, 0, 1, 1, 1));
      b.q(o.c, 'lack', s * 0.68, 0.09, -1.3, 0.26, 0.05, 1.05, 0.025);
      b.s(STAHL, 'metall', s * 0.68, 0.12, -1.25, s * 0.34, 0.74, -1.1, 0.045);
      for (let i = 0; i < 5; i++) b.ring(o.d, 'lack', s * (0.61 - i * 0.05), 0.24 + i * 0.09, -1.22 + i * 0.02, 0.075, 0.018, PI / 2, 0, 0, 1, 1, 1, 12);
      scheinwerfer(b, s * 0.2, 0.98, -1.44, 0.11, SCHWARZ);
      lampe(b, s * 0.26, 0.93, 1.34, 0.22, 0.1);
      b.q('#2c2e36', 'plast', s * 0.5, 0.44, 0.1, 0.24, 0.07, 1, 0.03);
    });
    // Raupe mit Laufrollen
    const L = 26;
    for (let i = 0; i < L; i++) {
      const t = (i / L) * (2 * 1.5 + TAU * 0.3);
      let y, z, a;
      if (t < 1.5) (y = 0.03), (z = -0.3 + t), (a = 0);
      else if (t < 1.5 + PI * 0.3) (a = (t - 1.5) / 0.3), (z = 1.2 + 0.3 * sin(a)), (y = 0.33 - 0.3 * cos(a));
      else if (t < 3 + PI * 0.3) (y = 0.63), (z = 1.2 - (t - 1.5 - PI * 0.3)), (a = 0);
      else (a = (t - 3 - PI * 0.3) / 0.3), (z = -0.3 - 0.3 * sin(a)), (y = 0.33 + 0.3 * cos(a));
      b.q(GUMMI, 'gummi', 0, y, z, 0.74, 0.07, 0.17, 0.025, -a);
      b.q('#111116', 'gummi', 0, y + (y - 0.33) * 0.08, z + (a ? (z - (z > 0.4 ? 1.2 : -0.3)) * 0.1 : 0), 0.66, 0.08, 0.05, 0.015, -a);
    }
    zwei((s) => {
      for (const z of [-0.28, 0.22, 0.7, 1.18]) {
        b.s(STAHL, 'metall', s * 0.3, 0.33, z, s * 0.4, 0.33, z, z === 0.22 || z === 0.7 ? 0.2 : 0.24, undefined, 14);
        b.s(SCHWARZ, 'gummi', s * 0.38, 0.33, z, s * 0.41, 0.33, z, 0.1);
      }
      b.q('#3a4254', 'plast', s * 0.42, 0.62, 0.45, 0.07, 0.14, 1.3, 0.03);
    });
    b.q(SCHWARZ, 'leder', 0, 1.06, 0.42, 0.56, 0.2, 1.1, 0.09);
    b.teil(rohr([[-0.36, 0.98, 1.1], [-0.38, 1.36, 1.24], [0.38, 1.36, 1.24], [0.36, 0.98, 1.1]], 0.06, 9), o.d, 'lack');
    b.q(SCHWARZ, 'gummi', 0, 0.5, 1.55, 0.7, 0.34, 0.05, 0.02, -0.15);
    lenker(b, 1.36, -0.6, 0.46);
    const jets = [[0.3, 0.72, 1.46]];
    auspuff(b, 0.3, 0.72, 1.46, 0.09, 0.4);
    return { jets, h: 0.16, raeder: [], griff: [0.42, 1.2, -0.52], breit: 0.85, rad: 1 };
  },
};

// ---------- Figuren ----------
// E: Ellipsoid, C: Kapsel. Alle Formen einer Figur verschmelzen zu einer glatten Oberfläche.
function figur(o, fz, klein) {
  const F = [],
    b = Object.assign(new Bau(), { grob: klein }),
    E = (...a) => F.push(eForm(...a)),
    C = (...a) => F.push(cForm(...a)),
    [gx, gy, gz] = fz.griff,
    k = o.koerper,
    voll = k.voll || 1;
  // Rumpf, Hüfte, Beine
  const art = k.art || 'stoff';
  E(0, 1.08, 0.12, 0.34 * voll, 0.42, 0.27 * voll, k.anzug, art, 0.05);
  E(0, 1.3, 0.1, 0.35 * voll, 0.17, 0.24 * voll, k.anzug, art, 0.1);
  E(0, 0.78, 0.16, 0.33 * voll, 0.2, 0.3, k.hose || k.anzug, k.hoseArt || art, 0.05);
  const knie = fz.rad ? [0.42, 0.74, -0.34] : [0.24, 0.86, -0.4],
    fuss = fz.rad ? [0.36, 0.34, -0.16] : [0.22, 0.68, -0.85];
  zwei((s) => {
    const r = 0.13 * (0.6 + 0.4 * voll);
    C(s * 0.18, 0.78, 0.08, s * knie[0], knie[1], knie[2], r * 1.12, r, k.hose || k.anzug, k.hoseArt || art, 0.05);
    C(s * knie[0], knie[1], knie[2], s * fuss[0], fuss[1], fuss[2], r, r * 0.86, k.stiefel || k.hose || k.anzug, k.stiefel ? 'leder' : art, 0.03);
    E(s * fuss[0], fuss[1] - 0.05, fuss[2] - 0.08, 0.12, 0.1, 0.2, k.stiefel || SCHWARZ, 'leder', 0.03);
    // Arme: Schulter, Ellenbogen, Griff
    const S = [s * 0.36 * voll, 1.3, 0.06],
      L = [s * (0.44 + gx * 0.42) * (0.55 + 0.45 * voll), 1.02, -0.2],
      a = 0.105 * (0.35 + 0.65 * voll);
    C(...S, ...L, a * 1.18, a, k.aermel || k.anzug, k.aermelArt || art, 0.05);
    C(...L, s * gx, gy, gz, a, a * 0.86, k.unterarm || k.aermel || k.anzug, k.unterArt || k.aermelArt || art, 0.03);
    E(s * gx, gy, gz, a * 1.18, a * 1.08, a * 1.25, k.hand || '#33302f', k.handArt || 'leder', 0.02);
    if (k.streif) C(S[0] + s * a * 0.95, S[1] - 0.02, S[2], L[0] + s * a * 0.95, L[1], L[2], 0.035, 0.032, k.streif, art, 0.012);
  });
  if (k.kragen) b.ring(k.kragen, 'stoff', 0, 1.47, 0.08, 0.235, 0.062, PI / 2 + 0.12, 0, 0, 1, 1, 1.1, 24);
  if (k.guertel) b.ring(k.guertel, 'leder', 0, 0.94, 0.13, 0.335 * voll, 0.045, PI / 2, 0, 0, 1, 0.86, 1);
  C(0, 1.38, 0.08, 0, 1.56, 0.04, 0.15, 0.15, o.haut, o.hArt || 'haut', 0.06);
  o.kopf(E, C, b, klein);
  b.teil(weich(F, klein ? 0.074 : 0.05), '#fff');
  return b;
}
const AUGE = (b, x, y, z, r = 0.105, iris = '#4a2a18', neig = 0.32) =>
  zwei((s) => {
    b.k('#fdfcf8', 'auge', s * x, y, z, r * 0.92, r * 1.12, r * 0.6, 0, -s * neig);
    b.k(iris, 'auge', s * (x - 0.006), y, z - r * 0.4, r * 0.62, r * 0.74, r * 0.34, 0, -s * neig);
    b.k('#0c0a0c', 'auge', s * (x - 0.01), y, z - r * 0.58, r * 0.38, r * 0.48, r * 0.22, 0, -s * neig);
    b.k('#ffffff', 'licht', s * (x - 0.01) + r * 0.2, y + r * 0.3, z - r * 0.78, r * 0.14, r * 0.14, r * 0.08, 0, 0, 0, 8);
  });
const BRAUE = (b, x, y, z, f) => zwei((s) => b.q(f, 'haar', s * x, y, z, 0.19, 0.045, 0.06, 0.02, 0.2, -s * 0.35, s * -0.03));
const MUND = (b, y, z, w = 0.13) => {
  b.teil(new T.TorusGeometry(w * 1.15, 0.02, 6, 14, PI * 0.86), '#5a1618', 'haut', mat4(0, y + w * 0.55, z, 1, 0.8, 1, 0.1, 0, PI * 1.07));
  b.k('#8c2428', 'haut', 0, y - w * 0.08, z + 0.012, w * 0.72, w * 0.36, 0.04, 0.2);
  b.k('#ff9088', 'haut', 0, y - w * 0.24, z - 0.004, w * 0.42, w * 0.17, 0.035, 0.2);
};
const BRILLE = (b, y, z, rand, glas, band, R = 0.5, neig = 0.5) => {
  b.ring(band, 'leder', 0, y, 0.02, R, 0.05, PI / 2 - 0.2, 0, 0, 1, 1.02, 1.6);
  b.q(CHROM, 'metall', 0, y + R * 0.2, 0.02 + R * 1.02, 0.14, 0.13, 0.05, 0.02);
  zwei((s) => {
    const x = s * 0.185,
      Y = y + 0.1,
      Z = z;
    b.ring(rand, 'lack', x, Y, Z, 0.145, 0.045, neig, -s * 0.28);
    b.k(glas, 'auge', x, Y, Z, 0.135, 0.135, 0.05, neig, -s * 0.28);
    b.k('#ffffff', 'licht', x - 0.04, Y + 0.06, Z - 0.05, 0.03, 0.016, 0.012, neig);
  });
  b.q(rand, 'lack', 0, y + 0.1, z - 0.03, 0.1, 0.05, 0.05, 0.02);
};
const KOPFHOERER = (b, y, buegel, muschel, R = 0.56) => {
  b.teil(new T.TorusGeometry(R, 0.05, 9, 24, PI), buegel, 'lack', mat4(0, y, 0.02));
  zwei((s) => {
    b.s(muschel, 'plast', s * (R - 0.06), y - 0.04, 0.02, s * (R + 0.1), y - 0.04, 0.02, 0.19, undefined, 20);
    b.s(buegel, 'lack', s * (R + 0.08), y - 0.04, 0.02, s * (R + 0.14), y - 0.04, 0.02, 0.13, undefined, 18);
    b.s('#2a2a30', 'stoff', s * (R - 0.12), y - 0.04, 0.02, s * (R - 0.04), y - 0.04, 0.02, 0.2, undefined, 20);
  });
};
const MENSCH = (E, C, b, haut, iris, lippe) => {
  E(0, 1.86, -0.02, 0.42, 0.44, 0.4, haut, 'haut', 0.05);
  E(0, 1.68, -0.1, 0.32, 0.24, 0.3, haut, 'haut', 0.12);
  E(0, 1.83, -0.43, 0.055, 0.05, 0.06, haut, 'haut', 0.06);
  zwei((s) => E(s * 0.43, 1.82, 0.0, 0.06, 0.1, 0.075, haut, 'haut', 0.03));
  AUGE(b, 0.165, 1.9, -0.375, 0.088, iris || '#4a2a18');
  BRAUE(b, 0.17, 2.04, -0.38, '#2a1a16');
  MUND(b, 1.7, -0.38, 0.1);
};
const SCHAL = (E, C, f) => {
  E(0, 1.47, 0.07, 0.31, 0.12, 0.28, f, 'stoff', 0.04);
  C(0.12, 1.45, 0.3, 0.42, 1.46, 0.72, 0.09, 0.11, f, 'stoff', 0.05);
  C(0.42, 1.46, 0.72, 0.66, 1.56, 1.12, 0.11, 0.06, f, 'stoff', 0.05);
  C(0.05, 1.42, 0.3, 0.12, 1.32, 0.78, 0.08, 0.09, f, 'stoff', 0.05);
  C(0.12, 1.32, 0.78, 0.3, 1.38, 1.08, 0.09, 0.05, f, 'stoff', 0.05);
};
const figuren = [
  { // 0 Nova Neon
    typ: 'kart', haut: '#c98254', o: { c: '#e2682a', d: '#3f9fcb', streif: '#f6d9b4', fluegel: '#e8793a', ende: '#f4ddbd' }, f: CREME, n: '#3f9fcb',
    koerper: { anzug: '#d8602a', aermel: '#d8602a', unterarm: '#e07a40', hand: '#4a4348', kragen: '#8e3512', streif: CREME },
    kopf(E, C, b) {
      MENSCH(E, C, b, '#c98254');
      const h = '#3d3566';
      E(0, 1.98, 0.1, 0.48, 0.42, 0.44, h, 'haar', 0.05);
      for (const [x, y, z, X, Y, Z] of [[-0.2, 2.2, 0.1, -0.42, 2.62, 0.4], [0.05, 2.25, 0.1, -0.05, 2.75, 0.42], [0.25, 2.2, 0.15, 0.34, 2.6, 0.5], [-0.3, 2.0, 0.25, -0.72, 2.3, 0.6], [0.3, 1.95, 0.3, 0.66, 2.15, 0.7], [-0.3, 1.8, 0.3, -0.62, 1.82, 0.66], [0.1, 1.8, 0.4, 0.16, 1.82, 0.86], [0.32, 1.72, 0.2, 0.56, 1.6, 0.5], [-0.38, 1.75, 0.0, -0.5, 1.5, 0.1], [0.38, 1.75, 0.0, 0.5, 1.5, 0.1], [-0.05, 2.05, 0.42, -0.12, 2.28, 0.82]])
        C(x, y, z, X, Y, Z, 0.17, 0.025, h, 'haar', 0.06);
      b.ring('#d8602a', 'leder', 0, 2.05, 0.03, 0.475, 0.06, PI / 2 - 0.2, 0, 0, 1, 1, 1.3);
      zwei((s) => b.s('#e8e6e2', 'metall', s * 0.46, 2.02, 0, s * 0.54, 2.02, 0, 0.1, undefined, 16));
      b.teil(new T.CylinderGeometry(0.52, 0.5, 0.2, 24, 1, true, PI * 0.62, PI * 0.76), '#4fd0ee', 'auge', mat4(0, 2.2, 0, 1, 1, 1, -0.35));
      zwei((s) => b.k('#3f9fcb', 'plast', s * 0.36, 1.38, 0.08, 0.19, 0.11, 0.24, 0, 0, -s * 0.3));
    },
  },
  { // 1 Fibi Fennek
    typ: 'rad', haut: '#e8ae62', hArt: 'fell', o: { c: '#83459a', d: CREME, tank: '#83459a', streif: CREME, lampe: '#83459a', rahmen: '#5c3070' }, f: '#d9c6a0', n: '#8d8a86',
    koerper: { anzug: '#7c3f93', hose: '#e6cfa4', stiefel: '#7a4a2c', hand: '#e8ae62', handArt: 'fell', kragen: '#5a2c6e', streif: CREME },
    kopf(E, C, b, klein) {
      const f = '#e8ae62', w = '#fdebcd';
      E(0, 1.86, 0, 0.43, 0.38, 0.38, f, 'fell', 0.05);
      zwei((s) => {
        E(s * 0.25, 1.74, -0.16, 0.2, 0.17, 0.2, w, 'fell', 0.1);
        C(s * 0.3, 1.74, -0.05, s * 0.56, 1.66, 0.06, 0.12, 0.03, w, 'fell', 0.08);
        // große Ohren mit rosa Innenseite
        E(s * 0.52, 2.42, 0.06, 0.25, 0.55, 0.12, f, 'fell', 0.1, 0, 0, -s * 0.38);
        E(s * 0.545, 2.44, -0.09, 0.17, 0.44, 0.1, '#e8968a', 'haut', 0.03, 0, 0, -s * 0.38, true);
        C(s * 0.4, 2.1, -0.06, s * 0.47, 2.36, -0.05, 0.075, 0.02, w, 'fell', 0.03);
      });
      E(0, 1.72, -0.34, 0.15, 0.11, 0.19, w, 'fell', 0.08);
      b.k('#241715', 'auge', 0, 1.77, -0.53, 0.055, 0.042, 0.04);
      AUGE(b, 0.175, 1.92, -0.33, 0.1, '#7a4116');
      BRAUE(b, 0.18, 2.08, -0.33, '#5b3520');
      MUND(b, 1.62, -0.42, 0.075);
      // buschiger Schweif mit heller Spitze
      C(0, 0.98, 0.42, 0.16, 1.02, 0.9, 0.13, 0.24, f, 'fell', 0.08);
      C(0.16, 1.02, 0.9, 0.42, 1.42, 1.18, 0.26, 0.29, f, 'fell', 0.12);
      C(0.42, 1.46, 1.18, 0.44, 1.86, 1.04, 0.26, 0.07, w, 'fell', 0.1);
      b.teil(new T.SphereGeometry(0.3, 18, 10, 0, PI, 0, PI * 0.6), '#d9c3e8', 'auge', mat4(0, 1.12, -0.92, 0.9, 1.15, 0.8, -0.4, PI, 0));
    },
  },
  { // 2 Bolzo
    typ: 'kart', haut: '#4a4d57', hArt: 'metall', o: { c: '#2f86c4', d: '#c2352f', dArt: 'lack', streif: '#e9e4d6',
      extra(b) {
        b.q('#c2352f', 'lack', 0, 1.18, 1.0, 1.02, 0.78, 0.44, 0.11);
        for (const y of [1.05, 1.2, 1.35]) b.q('#a9fff0', 'licht', 0, y, 1.225, 0.52, 0.055, 0.03, 0.015);
        b.teil(rohr([[-0.32, 1.55, 1.0], [-0.3, 1.72, 1.0], [0.3, 1.72, 1.0], [0.32, 1.55, 1.0]], 0.045), '#33363f', 'metall');
        zwei((s) => b.k('#8b8f98', 'metall', s * 0.42, 1.48, 1.22, 0.03, 0.03, 0.02));
      } }, f: CREME, n: '#c2352f',
    koerper: { anzug: '#b8332e', art: 'lack', aermel: '#6a6d76', aermelArt: 'metall', unterarm: '#b8332e', unterArt: 'lack', hand: '#4a4d57', handArt: 'metall' },
    kopf(E, C, b) {
      zwei((s) => E(s * 0.4, 1.34, 0.06, 0.16, 0.15, 0.17, '#2f86c4', 'lack', 0.02));
      b.q('#2f86c4', 'lack', 0, 1.98, 0, 1.06, 0.84, 0.82, 0.24);
      b.q('#e9e4d6', 'lack', 0, 1.97, -0.38, 0.86, 0.62, 0.1, 0.045);
      b.q('#0f1a24', 'auge', 0, 1.97, -0.42, 0.78, 0.54, 0.08, 0.035);
      zwei((s) => {
        b.k('#74ffc4', 'licht', s * 0.17, 2.0, -0.455, 0.065, 0.085, 0.02);
        b.s('#c2352f', 'lack', s * 0.5, 1.98, 0, s * 0.64, 1.98, 0, 0.21, undefined, 20);
        b.ring('#e9e4d6', 'lack', s * 0.64, 1.98, 0, 0.13, 0.03, 0, PI / 2);
      });
      b.q('#74ffc4', 'licht', 0, 1.83, -0.455, 0.16, 0.03, 0.02, 0.008);
      b.q('#23303c', 'plast', 0, 1.98, 0.4, 0.56, 0.4, 0.05, 0.02);
      for (let i = -2; i <= 2; i++) b.q('#6f7a86', 'metall', 0, 1.98 + i * 0.07, 0.43, 0.46, 0.024, 0.02, 0.008);
      b.s('#6a6d76', 'metall', 0, 2.36, 0, 0, 2.62, 0, 0.03);
      b.k('#e0302a', 'lack', 0, 2.7, 0, 0.115);
      b.s('#4a4d57', 'gummi', 0, 1.42, 0.05, 0, 1.62, 0.02, 0.14);
    },
  },
  { // 3 Kian Komet
    typ: 'buggy', haut: '#6b4029', o: { c: '#ece0c8', d: '#8a3a5e', kot: '#8a3a5e', rahmen: '#b9bdc6', rArt: 'metall', feder: '#8a3a5e', sitz: '#6c2c49', buegel: 1.62,
      extra(b) {
        zwei((s) => {
          b.s('#ece0c8', 'lack', s * 0.42, 1.18, 1.12, s * 0.42, 1.18, 1.5, 0.17, undefined, 16);
          b.k('#8a3a5e', 'lack', s * 0.42, 1.18, 1.5, 0.17, 0.17, 0.09);
        });
      } }, f: '#d49a26', n: '#efc35c',
    koerper: { anzug: '#8a3a5e', hose: '#8a3a5e', hand: '#4b2338', streif: CREME, guertel: '#ece0c8' },
    kopf(E, C, b) {
      MENSCH(E, C, b, '#6b4029');
      for (const [x, y, z] of [[0, 2.2, 0.0], [-0.24, 2.14, 0.0], [0.24, 2.14, 0.0], [-0.33, 1.96, 0.16], [0.33, 1.96, 0.16], [0, 2.1, 0.26], [-0.2, 1.92, 0.34], [0.2, 1.92, 0.34], [0, 1.78, 0.36], [-0.12, 2.22, -0.18], [0.13, 2.22, -0.18]]) E(x, y, z, 0.2, 0.18, 0.2, '#2c1d18', 'haar', 0.05);
      b.ring('#b04a7c', 'lack', 0, 1.52, 0.02, 0.5, 0.09, PI / 2);
      b.ring('#e6d9c4', 'metall', 0, 1.6, 0.02, 0.52, 0.03, PI / 2);
      zwei((s) => b.s('#d9d4cc', 'metall', s * 0.56, 1.86, 0.05, s * 0.68, 1.86, 0.05, 0.13, undefined, 16));
      b.q('#e9dcc6', 'lack', 0, 1.2, 0.42, 0.5, 0.56, 0.2, 0.08);
    },
    glas: [0, 1.98, 0.02, 0.64],
  },
  { // 4 Tara Tiefsee
    typ: 'trike', haut: '#2fb0a8', o: { c: '#35aaa4', d: '#eeb024' }, f: '#eeb024', n: '#d08e12',
    koerper: { anzug: '#4a3a78', aermel: '#2fb0a8', aermelArt: 'haut', unterarm: '#2fb0a8', hand: '#2fb0a8', handArt: 'haut', hose: '#2a9790', hoseArt: 'haut', stiefel: '#2a9790', kragen: '#33265c' },
    kopf(E, C, b) {
      const h = '#2fb0a8', d = '#1f8580';
      E(0, 1.98, 0.04, 0.46, 0.48, 0.45, h, 'haut', 0.05);
      E(0, 1.74, -0.06, 0.38, 0.26, 0.34, h, 'haut', 0.12);
      for (const [x, y, z, r] of [[-0.2, 2.32, 0.24, 0.07], [0.12, 2.4, 0.16, 0.055], [0.26, 2.24, 0.3, 0.06], [-0.05, 2.18, 0.45, 0.05], [-0.3, 2.1, 0.34, 0.05]]) E(x, y, z, r, r * 0.8, r, d, 'haut', 0.01);
      AUGE(b, 0.18, 1.95, -0.37, 0.115, '#2c1810');
      MUND(b, 1.7, -0.38, 0.1);
      // Tentakel ringeln sich hinter dem Sitz
      zwei((s) => {
        const P = [[0.24, 0.92, 0.34], [0.52, 0.98, 0.62], [0.8, 1.2, 0.72], [0.86, 1.5, 0.66], [0.7, 1.62, 0.6], [0.6, 1.5, 0.62]];
        for (let i = 0; i < 5; i++) C(s * P[i][0], P[i][1], P[i][2], s * P[i + 1][0], P[i + 1][1], P[i + 1][2], 0.14 - i * 0.02, 0.12 - i * 0.02, h, 'haut', 0.05);
        const Q = [[0.12, 0.9, 0.42], [0.2, 0.86, 0.95], [0.34, 1.02, 1.2], [0.42, 1.24, 1.16], [0.34, 1.32, 1.06]];
        for (let i = 0; i < 4; i++) C(s * Q[i][0], Q[i][1], Q[i][2], s * Q[i + 1][0], Q[i + 1][1], Q[i + 1][2], 0.13 - i * 0.022, 0.11 - i * 0.022, h, 'haut', 0.05);
        for (let i = 1; i < 5; i++) b.k('#bff0e4', 'haut', s * (P[i][0] + 0.02), P[i][1] - 0.02, P[i][2] + 0.13 - i * 0.015, 0.045, 0.045, 0.03, 0, 0, 0, 10);
      });
      KOPFHOERER(b, 2.0, '#eeb024', '#f6c23c', 0.51);
    },
  },
  { // 5 Milo Moos
    typ: 'quad', haut: '#6d7078', hArt: 'grob', o: { c: '#7c9c33', kot: '#dc5a42', rahmen: '#8d949e', feder: '#dc5a42' }, f: '#a9c23c', n: '#6e8222', noppen: 1,
    koerper: { anzug: '#686b73', art: 'grob', voll: 1.42, hand: '#7b7e86', handArt: 'grob', unterarm: '#dc5a42', unterArt: 'lack' },
    kopf(E, C, b, klein) {
      const s1 = '#787b83', m = '#76ad2a', m2 = '#8fc53a';
      E(0, 1.92, -0.06, 0.4, 0.42, 0.38, s1, 'grob', 0.04);
      E(0, 1.74, -0.2, 0.32, 0.2, 0.26, '#858890', 'grob', 0.05);
      const r = randomFrom(7);
      for (let i = 0; i < (klein ? 20 : 34); i++) {
        const a = r() * TAU, t = r();
        E(0.42 * t * cos(a), 2.1 + 0.18 * (1 - t) + 0.1 * r() - 0.3 * max(0, sin(a)) * t, 0.12 + 0.4 * t * sin(a), 0.13 + 0.05 * r(), 0.11, 0.13, r() > 0.5 ? m : m2, 'fell', 0.03);
      }
      for (let i = 0; i < (klein ? 18 : 30); i++) {
        const a = r() * PI, q = r();
        E(0.66 * cos(a), 1.46 - 0.35 * q * q, 0.16 + 0.32 * sin(a), 0.16, 0.12, 0.13, r() > 0.5 ? m : m2, 'fell', 0.03);
      }
      zwei((s) => {
        E(s * 0.56, 1.3, 0.02, 0.24, 0.2, 0.22, '#dc5a42', 'lack', 0.02);
        b.k('#9ed44a', 'plast', s * 0.14, 2.52, 0.08, 0.055, 0.17, 0.03, 0.2, 0, -s * 0.7);
      });
      b.s('#5c8a22', 'plast', 0, 2.25, 0.08, 0, 2.48, 0.08, 0.025);
      AUGE(b, 0.15, 1.95, -0.4, 0.07, '#3a2a18');
    },
  },
  { // 6 Juna Jet
    typ: 'rad', haut: '#b0703f', o: { c: '#bd3f2a', tank: '#efe0c4', streif: '#bd3f2a', sitz: '#7a4a2a', lampe: CHROM }, f: '#e4d4b2', n: '#b9bdc6',
    koerper: { anzug: '#efe0c4', stiefel: '#5b3a72', hand: '#4a3a44', streif: '#c3402c' },
    kopf(E, C, b) {
      MENSCH(E, C, b, '#b0703f');
      const h = '#cfccd2';
      E(0, 2.0, 0.09, 0.47, 0.4, 0.43, h, 'haar', 0.05);
      for (const [x, y, z, X, Y, Z] of [[-0.3, 1.95, 0.1, -0.62, 1.7, 0.3], [0.3, 1.95, 0.1, 0.62, 1.7, 0.3], [-0.2, 1.9, 0.35, -0.42, 1.6, 0.62], [0.2, 1.9, 0.35, 0.42, 1.6, 0.62], [0, 1.95, 0.4, 0, 1.62, 0.66], [-0.2, 2.2, 0.0, -0.5, 2.24, 0.3], [0.2, 2.2, -0.1, 0.5, 2.24, 0.2]]) C(x, y, z, X, Y, Z, 0.19, 0.05, h, 'haar', 0.07);
      BRILLE(b, 2.12, -0.36, '#c96a28', '#5b2f16', '#6b3f22', 0.455, 0.55);
      SCHAL(E, C, '#c8322c');
      zwei((s) => b.ring('#f2c14a', 'gold', s * 0.45, 1.66, 0, 0.06, 0.018));
    },
  },
  { // 7 Piko Pinguin
    typ: 'kart', haut: '#26262f', hArt: 'fell', noppen: 1, o: { c: '#f3ae12', d: '#1b938c', fluegel: '#1b938c', ende: '#f3ae12',
      extra(b) {
        b.teil(rumpf([[-1.28, 0.1, 0.03, 0.88, 3], [-1.1, 0.22, 0.09, 0.9, 3.4], [-0.72, 0.24, 0.1, 0.94, 3.4], [-0.6, 0.18, 0.06, 0.93, 3]]), '#1b938c', 'lack');
        for (const z of [-1.0, -0.86]) b.q('#0e4f4c', 'plast', 0, 1.0 + (z + 1) * 0.05, z, 0.26, 0.03, 0.05, 0.012);
      } }, f: '#f3ae12', n: '#d98f06',
    koerper: { anzug: '#f3b01a', aermel: '#26262f', aermelArt: 'fell', hand: '#26262f', handArt: 'fell', hose: '#f4f0e8', hoseArt: 'fell', stiefel: '#f28c1c', voll: 1.12 },
    kopf(E, C, b) {
      const s0 = '#26262f', w = '#fdfaf4';
      // gesteppte Weste mit Kragen und hellem Streifen
      for (const y of [0.92, 1.08, 1.24]) E(0, y, 0.12, 0.415, 0.1, 0.34, '#f3b01a', 'stoff', 0.02);
      E(0, 1.42, 0.08, 0.33, 0.1, 0.3, '#ffc73c', 'stoff', 0.02);
      E(0, 1.94, 0.02, 0.485, 0.48, 0.44, s0, 'fell', 0.06);
      zwei((s) => {
        E(s * 0.19, 1.95, -0.23, 0.23, 0.29, 0.25, w, 'fell', 0.05);
        E(s * 0.25, 1.72, -0.18, 0.25, 0.2, 0.26, w, 'fell', 0.08);
      });
      E(0, 1.68, -0.24, 0.22, 0.17, 0.2, w, 'fell', 0.06);
      C(0, 1.86, -0.42, 0, 1.8, -0.72, 0.13, 0.035, '#f7901e', 'plast', 0.03);
      C(0, 1.72, -0.42, 0, 1.68, -0.6, 0.1, 0.035, '#e8740f', 'plast', 0.02);
      AUGE(b, 0.185, 2.0, -0.43, 0.108, '#2a2024');
      BRAUE(b, 0.2, 2.17, -0.4, '#1c1c24');
      // Federschopf, Frackschwänzchen
      for (const [x, z, X, Y, Z] of [[-0.08, 0.02, -0.2, 2.6, 0.16], [0.02, 0.0, 0.02, 2.66, 0.12], [0.1, 0.02, 0.22, 2.58, 0.18], [0, 0.1, -0.06, 2.52, 0.36]]) C(x, 2.32, z, X, Y, Z, 0.11, 0.025, s0, 'fell', 0.05);
      BRILLE(b, 2.14, -0.4, '#12a199', '#123c50', '#9a5a2a', 0.475, 0.5);
      b.q('#fff3da', 'stoff', 0, 1.1, 0.468, 0.5, 0.06, 0.03, 0.012);
    },
  },
  { // 8 Berta Blitz
    typ: 'buggy', haut: '#3c3a44', hArt: 'metall', noppen: 1, o: { c: '#e87a16', d: '#3c3a44', kot: '#e87a16', rahmen: '#3c3a44', rArt: 'metall', feder: '#f3a922', buegel: 1.86,
      extra(b) {
        b.q('#3c3a44', 'lack', 0, 1.02, 1.36, 0.52, 0.26, 0.06, 0.025);
        for (let i = -2; i <= 2; i++) b.q('#ffc21a', 'lack', i * 0.1, 1.02, 1.395, 0.045, 0.24, 0.014, 0.006, 0, 0, -0.5);
      } }, f: '#e87a16', n: '#ffb52e',
    koerper: { anzug: '#e87a16', art: 'lack', aermel: '#4a4852', aermelArt: 'metall', unterarm: '#e87a16', unterArt: 'lack', hand: '#4a4852', handArt: 'metall' },
    kopf(E, C, b) {
      zwei((s) => E(s * 0.4, 1.35, 0.06, 0.17, 0.14, 0.18, '#e87a16', 'lack', 0.02));
      b.q('#e87a16', 'lack', 0, 1.98, 0, 0.98, 0.76, 0.76, 0.14);
      b.q('#17151c', 'auge', 0, 1.98, -0.37, 0.72, 0.48, 0.08, 0.035);
      zwei((s) => {
        b.q('#ffe9a8', 'licht', s * 0.16, 2.02, -0.415, 0.09, 0.1, 0.02, 0.008);
        b.s('#4a4852', 'metall', s * 0.46, 1.98, 0, s * 0.62, 1.98, 0, 0.18, undefined, 18);
        b.k('#ffb52e', 'lack', s * 0.62, 1.98, 0, 0.05, 0.1, 0.1);
        for (const y of [1.7, 2.26]) b.k('#4a4852', 'metall', s * 0.4, y, 0.37, 0.03, 0.03, 0.02);
      });
      b.q('#a9530a', 'plast', 0, 1.98, 0.37, 0.6, 0.42, 0.04, 0.015);
      for (let i = -2; i <= 2; i++) b.q('#3c3a44', 'metall', 0, 1.98 + i * 0.075, 0.395, 0.5, 0.03, 0.02, 0.01);
      b.s('#4a4852', 'metall', -0.26, 2.34, 0, -0.26, 2.5, 0, 0.05);
      b.k('#ffb020', 'licht', -0.26, 2.58, 0, 0.1, 0.12, 0.1);
      b.s('#4a4852', 'gummi', 0, 1.42, 0.05, 0, 1.64, 0.02, 0.14);
    },
  },
  { // 9 Rumi Rappe
    typ: 'rad', haut: '#4b404c', hArt: 'fell', o: { c: '#84335a', tank: '#cf9a26', rahmen: '#3b2a36', rohrFarbe: '#e0ab3a', gabel: '#e0b450', blech: '#84335a', lampe: '#cf9a26' }, f: '#d8a62e', n: '#f2ce6a',
    koerper: { anzug: '#74408c', aermel: '#4b404c', aermelArt: 'fell', hose: '#74408c', stiefel: '#5c2c50', hand: '#3a323c', kragen: '#edbf3a' },
    kopf(E, C, b) {
      const f = '#4b404c', m = '#221d2b';
      E(0, 1.95, 0.0, 0.36, 0.4, 0.38, f, 'fell', 0.05);
      C(0, 1.9, -0.2, 0, 1.74, -0.56, 0.24, 0.19, f, 'fell', 0.1);
      E(0, 1.72, -0.62, 0.2, 0.16, 0.15, '#8f7a78', 'fell', 0.06);
      zwei((s) => {
        E(s * 0.22, 2.38, 0.0, 0.095, 0.23, 0.075, f, 'fell', 0.06, 0, 0, -s * 0.2);
        E(s * 0.22, 2.38, -0.07, 0.055, 0.16, 0.05, '#c98a86', 'haut', 0.02, 0, 0, -s * 0.2, true);
        b.k('#2c2226', 'matt', s * 0.08, 1.76, -0.76, 0.03, 0.022, 0.02);
      });
      AUGE(b, 0.24, 1.98, -0.27, 0.088, '#5a3218', 0.8);
      for (const [x, y, z, X, Y, Z, r] of [[0, 2.28, -0.12, 0.1, 2.12, -0.34, 0.13], [0, 2.3, 0.1, 0.16, 2.14, 0.5, 0.2], [0.04, 2.1, 0.34, 0.3, 1.8, 0.64, 0.22], [-0.04, 2.0, 0.34, -0.22, 1.66, 0.6, 0.2], [0.06, 1.8, 0.36, 0.2, 1.4, 0.62, 0.19], [0.24, 1.8, 0.6, 0.4, 1.42, 0.72, 0.16]]) C(x, y, z, X, Y, Z, r, 0.06, m, 'haar', 0.08);
      C(0, 1.0, 0.44, 0.12, 1.16, 0.92, 0.1, 0.17, m, 'haar', 0.06);
      C(0.12, 1.16, 0.92, 0.3, 0.92, 1.36, 0.18, 0.16, m, 'haar', 0.1);
      C(0.3, 0.92, 1.36, 0.38, 0.6, 1.52, 0.16, 0.03, m, 'haar', 0.08);
    },
  },
  { // 10 Kira Kupfer
    typ: 'kart', haut: '#9d5c36', o: { c: '#2749a6', d: '#c06a38', dArt: 'metall', streif2: '#eef2fa', rohrFarbe: '#d98850',
      extra(b) {
        b.s('#2749a6', 'lack', -0.62, 1.12, 1.1, 0.62, 1.12, 1.1, 0.2, undefined, 18);
        zwei((s) => {
          b.s('#d07a44', 'metall', s * 0.4, 1.12, 1.1, s * 0.52, 1.12, 1.1, 0.215, undefined, 18);
          b.s('#d07a44', 'metall', s * 0.62, 1.12, 1.1, s * 0.76, 1.12, 1.1, 0.17, 0.12, 18);
        });
      } }, f: '#c06a38', n: '#e29a68',
    koerper: { anzug: '#2b4fae', aermel: '#2b4fae', unterarm: '#d07a44', unterArt: 'metall', hand: '#33302f', guertel: '#6b3f22', kragen: '#1d3a86' },
    kopf(E, C, b, klein) {
      MENSCH(E, C, b, '#9d5c36');
      const h = '#2a1f22';
      E(0, 1.99, 0.09, 0.465, 0.41, 0.42, h, 'haar', 0.05);
      // gelegte Zöpfchen über den Kopf
      for (let i = -3; i <= 3; i++) for (let j = 0; j < (klein ? 5 : 8); j++) {
        const a = -0.5 + (j / (klein ? 4 : 7)) * 2.3;
        E(i * 0.125 * (1 - 0.1 * abs(a)), 2.0 + 0.4 * cos(a) * sqrt(1 - (i * 0.24) ** 2 * 0.75), 0.09 + 0.42 * sin(a) * sqrt(1 - (i * 0.24) ** 2 * 0.6), 0.066, 0.058, 0.085, '#3a2b2d', 'haar', 0.015);
      }
      const P = [[0.02, 1.98, 0.52], [0.08, 1.82, 0.64], [0.15, 1.64, 0.72], [0.23, 1.46, 0.78], [0.31, 1.29, 0.82], [0.38, 1.14, 0.84]];
      P.forEach((p, i) => zwei((s) => E(p[0] + s * 0.05, p[1], p[2], 0.125 - i * 0.01, 0.125, 0.115 - i * 0.008, h, 'haar', 0.03, 0, 0, s * 0.5)));
      b.ring('#f0c050', 'gold', 0.04, 1.9, 0.6, 0.11, 0.032, 0.9);
      b.ring('#f0c050', 'gold', 0.34, 1.21, 0.83, 0.1, 0.03, 1.2, 0, 0.4);
      C(0.38, 1.12, 0.84, 0.42, 0.98, 0.86, 0.09, 0.03, h, 'haar', 0.02);
      zwei((s) => b.ring('#f2c14a', 'gold', s * 0.45, 1.66, 0, 0.06, 0.018));
    },
  },
  { // 11 Wölkli
    typ: 'schweb', haut: '#b9aef2', o: { c: '#c3b0e0', d: '#1f7f86', f: '#ef8f78' },
    koerper: { anzug: '#1c6470', hand: '#b9aef2', handArt: 'haut', stiefel: '#7a2a55', streif: CREME, kragen: '#134a54', voll: 1.05 },
    kopf(E, C, b) {
      const w = '#bdb2f5';
      for (const [x, y, z, r] of [[0, 1.98, 0, 0.5], [-0.42, 1.88, 0.06, 0.3], [0.42, 1.88, 0.06, 0.3], [-0.3, 2.28, 0.02, 0.28], [0.3, 2.28, 0.02, 0.28], [0, 2.42, 0.04, 0.29], [0, 2.2, 0.36, 0.3], [-0.28, 2.0, 0.36, 0.28], [0.28, 2.0, 0.36, 0.28], [0, 1.78, 0.34, 0.3], [-0.24, 1.66, 0.05, 0.24], [0.24, 1.66, 0.05, 0.24], [-0.52, 2.08, 0.16, 0.2], [0.52, 2.08, 0.16, 0.2]]) E(x, y, z, r, r * 0.92, r, w, 'matt', 0.05);
      AUGE(b, 0.17, 1.98, -0.46, 0.1, '#281c3a', 0.2);
      zwei((s) => b.k('#f08aa8', 'haut', s * 0.33, 1.84, -0.4, 0.075, 0.045, 0.03, 0, -s * 0.5));
      MUND(b, 1.8, -0.48, 0.09);
      KOPFHOERER(b, 2.06, '#e9c4a4', '#ef8f78', 0.7);
    },
  },
  { // 12 Lino Libelle
    typ: 'rad', haut: '#7d50c8', o: { sport: 1, c: '#1fb09c', d: '#5a3a98', akz: '#5a3a98', gabel: '#6a48b0' }, f: '#1fb09c', n: '#7fe8d8',
    koerper: { anzug: '#244064', hand: '#34303a', stiefel: '#4ad0b4', streif: '#58d6c0', guertel: '#5b4630' },
    kopf(E, C, b, klein) {
      E(0, 1.86, -0.03, 0.41, 0.42, 0.4, '#8a5cd6', 'haut', 0.05);
      E(0, 2.0, 0.08, 0.46, 0.4, 0.43, '#8f5228', 'leder', 0.03);
      zwei((s) => {
        E(s * 0.42, 1.78, 0.06, 0.1, 0.17, 0.15, '#8f5228', 'leder', 0.04);
        b.s('#5a3a98', 'plast', s * 0.16, 2.34, 0, s * 0.3, 2.68, 0.08, 0.026);
        b.k('#6e48b8', 'lack', s * 0.31, 2.73, 0.09, 0.085);
        for (const [L, H, y, w, B] of [[0.74, 0.21, 1.58, 0.42, 0.0], [0.6, 0.17, 1.24, -0.18, 0.08]]) {
          b.k('#74e0d2', 'auge', s * (0.24 + L * 0.86), y + w * 0.62, 0.52 + B, L, H, 0.022, 0, s * -0.25, s * w);
          if (!klein) for (const q of [-0.35, 0, 0.35]) b.s('#1c8f86', 'plast', s * 0.26, y, 0.5 + B, s * (0.26 + L * 1.6 * cos(w + q * 0.25)), y + L * 1.6 * sin(w + q * 0.25), 0.72 + B, 0.011, 0.006, 5);
        }
      });
      BRILLE(b, 2.12, -0.36, '#c78848', '#2fbfd0', '#6b3c1e', 0.47, 0.55);
      AUGE(b, 0.165, 1.9, -0.385, 0.09, '#3a1c50');
      MUND(b, 1.7, -0.38, 0.09);
      for (let i = 0; i < 7; i++) E(0, 1.0 + 0.05 * i + 0.012 * i * i, 0.5 + 0.17 * i, 0.17 - 0.013 * i, 0.16 - 0.013 * i, 0.135, i % 2 ? '#3f2a78' : '#9a74e4', 'haut', 0.015);
    },
  },
  { // 13 Mara Motor
    typ: 'kart', haut: '#cf8a5c', o: { c: '#8c1f34', d: '#8c1f34', streif: CREME, rohrFarbe: CHROM,
      extra(b) {
        b.teil(rohr([[-0.54, 0.86, 0.9], [-0.54, 1.42, 0.92], [-0.34, 1.62, 0.92], [0.34, 1.62, 0.92], [0.54, 1.42, 0.92], [0.54, 0.86, 0.9]], 0.06, 9), CHROM, 'metall');
        b.teil(rohr([[-0.7, 0.4, -1.12], [-0.74, 0.5, -1.7], [0, 0.5, -1.92], [0.74, 0.5, -1.7], [0.7, 0.4, -1.12]], 0.05, 9), CHROM, 'metall');
      } }, f: CREME, n: '#8c1f34',
    koerper: { anzug: '#7c1f35', unterarm: '#cf8a5c', unterArt: 'haut', hand: '#e0705a', streif: CREME, guertel: '#e8dcc4' },
    kopf(E, C, b) {
      MENSCH(E, C, b, '#cf8a5c', '#3f5a2a');
      const h = '#a8481f', d = '#8f3a17';
      E(0, 1.99, 0.08, 0.465, 0.4, 0.42, h, 'haar', 0.05);
      C(-0.1, 2.24, -0.2, 0.32, 2.14, -0.24, 0.16, 0.08, h, 'haar', 0.06);
      b.ring('#f0e2c6', 'stoff', 0, 2.26, 0.42, 0.13, 0.045, 0.7);
      for (const [x, y, z, X, Y, Z, r, q, f] of [[0, 2.28, 0.46, 0.04, 2.36, 0.74, 0.16, 0.24, h], [0.04, 2.36, 0.74, -0.14, 2.04, 1.0, 0.25, 0.23, h], [0.1, 2.3, 0.78, 0.26, 1.96, 1.0, 0.22, 0.19, d], [-0.14, 2.04, 1.0, -0.06, 1.66, 1.04, 0.22, 0.17, d], [0.24, 1.96, 1.0, 0.18, 1.6, 1.08, 0.19, 0.12, h], [-0.06, 1.66, 1.04, -0.2, 1.38, 1.0, 0.17, 0.03, h], [0.18, 1.6, 1.08, 0.24, 1.36, 1.04, 0.12, 0.02, d]]) C(x, y, z, X, Y, Z, r, q, f, 'haar', 0.07);
      zwei((s) => {
        C(s * 0.38, 1.98, -0.1, s * 0.44, 1.62, -0.08, 0.07, 0.025, h, 'haar', 0.03);
        b.ring('#f2c14a', 'gold', s * 0.45, 1.66, 0.02, 0.07, 0.018);
        b.s('#e8dcc4', 'leder', s * 0.2, 1.42, 0.3, s * 0.1, 0.98, 0.42, 0.035);
      });
    },
  },
  { // 14 Otti Otter
    typ: 'buggy', haut: '#7c4a2c', hArt: 'fell', noppen: 1, o: { c: '#1f7042', d: CREME, kot: '#2d8a50', streif: CREME, rahmen: '#eadfc2', feder: '#9cc22e', buegel: 1.72,
      extra(b) {
        zwei((s) => {
          for (const z of [-1.0, -0.86, -0.72]) b.q('#0f3f26', 'plast', s * 0.3, 1.13 - abs(z + 0.95) * 0.06, z, 0.15, 0.03, 0.05, 0.012, 0, 0, -s * 0.2);
          b.s('#9cc22e', 'lack', s * 0.6, 1.0, 1.12, s * 0.74, 1.0, 1.12, 0.13, undefined, 16);
        });
      } }, f: '#eadfc2', n: '#9cc22e',
    koerper: { anzug: '#1f7a48', aermel: '#7c4a2c', aermelArt: 'fell', hand: '#6a3d24', handArt: 'fell', hose: '#6a3d24', hoseArt: 'fell', stiefel: '#5a3220', kragen: '#a3cb34', guertel: '#a3cb34', voll: 1.1 },
    kopf(E, C, b) {
      const f = '#82502f', w = '#ecd3ab', d = '#5c341f';
      zwei((s) => {
        b.ring('#a3cb34', 'stoff', s * 0.365, 1.28, 0.07, 0.15, 0.028, 0, PI / 2 - s * 0.3);
        b.q('#e8e2d0', 'leder', s * 0.17, 1.2, 0.41, 0.07, 0.44, 0.03, 0.012, -0.08);
      });
      E(0, 1.92, 0.02, 0.47, 0.41, 0.42, f, 'fell', 0.06);
      E(0, 1.68, 0.0, 0.36, 0.26, 0.33, f, 'fell', 0.12);
      E(0, 1.66, -0.16, 0.3, 0.2, 0.25, w, 'fell', 0.06);
      zwei((s) => {
        E(s * 0.15, 1.76, -0.38, 0.165, 0.12, 0.14, w, 'fell', 0.05);
        E(s * 0.44, 2.16, 0.05, 0.13, 0.13, 0.08, d, 'fell', 0.05);
        E(s * 0.45, 2.16, -0.03, 0.075, 0.075, 0.05, '#b98560', 'fell', 0.02);
        for (const q of [-0.12, 0, 0.12]) b.s('#2c1a12', 'haar', s * 0.22, 1.76 + q * 0.3, -0.46, s * 0.58, 1.76 + q * 1.1, -0.36, 0.008, 0.004, 4);
      });
      b.k('#2a1814', 'auge', 0, 1.87, -0.49, 0.1, 0.07, 0.06);
      AUGE(b, 0.175, 2.0, -0.36, 0.095, '#6b3a16');
      BRAUE(b, 0.18, 2.14, -0.36, '#3a2014');
      MUND(b, 1.64, -0.42, 0.1);
      // kräftiger Ruderschwanz neben der Lehne
      C(0.08, 0.9, 0.5, 0.34, 1.0, 0.82, 0.16, 0.2, f, 'fell', 0.08);
      C(0.34, 1.0, 0.82, 0.52, 1.36, 0.88, 0.2, 0.18, f, 'fell', 0.1);
      C(0.52, 1.36, 0.88, 0.5, 1.72, 0.76, 0.18, 0.06, f, 'fell', 0.1);
    },
  },
  { // 15 Arlo Gürteltier
    typ: 'quad', haut: '#8a7794', hArt: 'haut', noppen: 1, o: { c: '#b57a26', kot: '#5f3f80', rahmen: '#c9a04a', feder: '#8a5cc0', rohrFarbe: '#d8a640' }, f: '#d19a30', n: '#8a5cc0',
    koerper: { anzug: '#5f3f80', unterarm: '#b57a26', unterArt: 'leder', hand: '#4a3a5a', voll: 1.05, streif: '#d8a640' },
    kopf(E, C, b) {
      const h = '#8a7794', g = '#c08a38', g2 = '#a06c24';
      E(0, 1.94, -0.04, 0.36, 0.36, 0.38, h, 'haut', 0.05);
      C(0, 1.86, -0.25, 0, 1.76, -0.62, 0.2, 0.1, h, 'haut', 0.1);
      E(0, 1.77, -0.68, 0.08, 0.07, 0.06, '#d98a92', 'haut', 0.03);
      zwei((s) => {
        E(s * 0.27, 2.36, 0.08, 0.13, 0.28, 0.07, h, 'haut', 0.06, 0, 0, -s * 0.3);
        E(s * 0.28, 2.37, 0.01, 0.08, 0.2, 0.05, '#d99aa4', 'haut', 0.02, 0, 0, -s * 0.3, true);
      });
      for (let i = 0; i < 4; i++) E(0, 2.18 - i * 0.12, 0.02 + i * 0.13, 0.34 + i * 0.025, 0.12, 0.17, i % 2 ? g2 : g, 'leder', 0.012, 0.75);
      AUGE(b, 0.2, 1.98, -0.31, 0.085, '#5a3218', 0.6);
      // Panzer aus überlappenden Ringen
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        E(0, 1.62 - t * 0.98, 0.36 + 0.16 * sin(t * PI), 0.34 + 0.2 * sin(t * PI * 0.86 + 0.35), 0.105, 0.3 + 0.1 * sin(t * PI), i % 2 ? g2 : g, 'leder', 0.012, 0.25);
      }
      const P = [[0.1, 0.82, 0.8], [0.22, 0.9, 1.12], [0.4, 1.08, 1.34], [0.54, 1.34, 1.42]];
      for (let i = 0; i < 3; i++) C(...P[i], ...P[i + 1], 0.12 - i * 0.032, 0.09 - i * 0.032, i % 2 ? '#75637f' : h, 'haut', 0.03);
    },
  },
  { // 16 Yuki Yeti
    typ: 'schlitten', haut: '#a4c8ec', hArt: 'fell', o: { c: '#3a88c8', d: '#ee7d1e' },
    koerper: { anzug: '#a4c8ec', art: 'fell', voll: 1.45, hand: '#3d7fc0', handArt: 'leder', stiefel: '#2f6cab' },
    kopf(E, C, b, klein) {
      const f = '#a9ccee', d = '#8fb8e2';
      E(0, 1.86, -0.02, 0.44, 0.42, 0.4, f, 'fell', 0.05);
      E(0, 1.62, -0.2, 0.36, 0.24, 0.24, '#d2e6f8', 'fell', 0.08);
      const r = randomFrom(19);
      for (let i = 0; i < (klein ? 22 : 40); i++) {
        const a = r() * TAU, y = 0.72 + r() * 0.72, R = 0.47 + 0.05 * sin(y * 4);
        C(R * cos(a), y, 0.12 + R * 0.78 * sin(a), R * 1.24 * cos(a), y - 0.16, 0.12 + R * 1.0 * sin(a), 0.11, 0.02, i % 3 ? f : d, 'fell', 0.05);
      }
      zwei((s) => {
        for (let i = 0; i < 4; i++) C(s * (0.52 + i * 0.05), 1.3 - i * 0.09, -0.02 - i * 0.07, s * (0.76 + i * 0.03), 1.12 - i * 0.09, 0.04 - i * 0.07, 0.13, 0.03, i % 2 ? d : f, 'fell', 0.05);
        C(s * 0.36, 1.7, -0.02, s * 0.56, 1.5, 0.02, 0.15, 0.03, f, 'fell', 0.06);
      });
      E(0, 1.12, 0.14, 0.53, 0.33, 0.44, '#ea7418', 'stoff', 0.02);
      for (const y of [1.0, 1.16, 1.32]) E(0, y, 0.15, 0.555 - abs(y - 1.14) * 0.3, 0.085, 0.47 - abs(y - 1.14) * 0.3, '#f2842a', 'stoff', 0.015);
      b.q('#4a2f1c', 'leder', 0, 1.2, 0.635, 0.5, 0.06, 0.03, 0.012);
      E(0, 2.06, 0.06, 0.5, 0.4, 0.46, '#17706c', 'lack', 0.02);
      b.ring('#d9d2c0', 'leder', 0, 2.1, 0.05, 0.505, 0.05, PI / 2 - 0.22, 0, 0, 1, 0.94, 1.5);
      b.q('#e8791c', 'lack', 0, 2.2, -0.37, 0.72, 0.3, 0.14, 0.065, 0.35);
      b.q('#ffb84a', 'auge', 0, 2.21, -0.43, 0.6, 0.2, 0.08, 0.035, 0.35);
      zwei((s) => {
        b.k('#d9d2c0', 'lack', s * 0.5, 1.98, 0.05, 0.06, 0.14, 0.14);
        b.k('#ffffff', 'auge', s * 0.09, 1.62, -0.44, 0.035, 0.05, 0.03);
      });
      AUGE(b, 0.16, 1.9, -0.4, 0.085, '#2a3a66');
      b.k('#4a6da0', 'haut', 0, 1.79, -0.44, 0.08, 0.055, 0.05);
      MUND(b, 1.62, -0.43, 0.12);
    },
  },
  { // 17 Suri Solar
    typ: 'kart', haut: '#a5602e', o: { c: '#f2b81a', d: '#3f8a34', streif: '#3f8a34',
      extra(b) {
        zwei((s) => {
          b.q('#c9ced6', 'metall', s * 0.52, 1.3, 1.08, 0.94, 0.05, 0.78, 0.02, -0.5, 0, 0);
          b.q('#173a86', 'auge', s * 0.52, 1.327, 1.095, 0.86, 0.03, 0.7, 0.01, -0.5);
          for (let i = -1; i <= 1; i++) b.q('#9fc3f0', 'metall', s * 0.52 + i * 0.215, 1.343, 1.103, 0.012, 0.012, 0.7, 0.004, -0.5);
          for (let i = -1; i <= 1; i++) b.q('#9fc3f0', 'metall', s * 0.52, 1.343 - i * 0.084, 1.103 - i * 0.154, 0.86, 0.012, 0.012, 0.004, -0.5);
          b.s(STAHL, 'metall', s * 0.5, 0.86, 0.98, s * 0.5, 1.26, 1.08, 0.045);
        });
      } }, f: '#f2b81a', n: '#3f8a34',
    koerper: { anzug: '#6b2447', aermel: '#4f8c34', aermelArt: 'haut', hand: '#4f8c34', handArt: 'haut', stiefel: '#6b2447', kragen: '#8c3560' },
    kopf(E, C, b) {
      E(0, 1.95, -0.08, 0.4, 0.4, 0.28, '#a5602e', 'haut', 0.05);
      E(0, 1.95, 0.14, 0.38, 0.38, 0.17, '#4f8c34', 'haut', 0.03);
      for (const [n, R, f, z, L] of [[14, 0.54, '#ffb612', 0.02, 0.27], [14, 0.5, '#f59b0a', 0.11, 0.24]])
        for (let i = 0; i < n; i++) {
          const a = ((i + (z > 0.05 ? 0.5 : 0)) / n) * TAU;
          b.k(f, 'haut', R * sin(a), 1.95 + R * cos(a), z + 0.02, 0.105, L, 0.04, 0.16, 0, -a);
        }
      C(0, 1.3, 0.3, 0, 1.72, 0.2, 0.09, 0.09, '#3f7a2a', 'haut', 0.03);
      zwei((s) => b.k('#5da83c', 'haut', s * 0.42, 1.46, 0.34, 0.34, 0.035, 0.17, 0.35, s * 0.4, s * 0.45));
      AUGE(b, 0.16, 1.99, -0.32, 0.09, '#4a2410');
      BRAUE(b, 0.17, 2.12, -0.3, '#6b3514');
      MUND(b, 1.79, -0.33, 0.1);
    },
  },
  { // 18 Nia Nitro
    typ: 'rad', haut: '#7a4629', o: { sport: 1, c: '#4c2585', d: '#a6d80f', akz: '#a6d80f' }, f: '#a6d80f', n: '#4c2585',
    koerper: { anzug: '#4a2a86', hand: '#2b2433', stiefel: '#33244f', streif: '#a6d80f' },
    kopf(E, C, b) {
      MENSCH(E, C, b, '#7a4629');
      const h = '#2b1f1d', r = randomFrom(5);
      E(0, 1.99, 0.09, 0.46, 0.39, 0.42, h, 'haar', 0.05);
      for (let i = 0; i < 30; i++) {
        const u = r() * 2 - 1, a = r() * TAU, q = sqrt(1 - u * u);
        E(0.34 * q * cos(a), 2.5 + 0.27 * u, 0.26 + 0.31 * q * sin(a), 0.125, 0.115, 0.125, i % 3 ? h : '#3f2d28', 'haar', 0.025);
      }
      b.ring('#b9e81c', 'stoff', 0, 2.14, 0.04, 0.455, 0.065, PI / 2 - 0.3, 0, 0, 1, 1, 1.5);
      C(0.05, 1.98, 0.5, 0.2, 1.74, 0.68, 0.06, 0.09, '#a6d80f', 'stoff', 0.02);
      C(-0.02, 1.98, 0.5, -0.1, 1.72, 0.64, 0.06, 0.08, '#a6d80f', 'stoff', 0.02);
      b.k('#a6d80f', 'stoff', 0.02, 2.0, 0.5, 0.08, 0.065, 0.06);
      b.q('#a6d80f', 'stoff', 0, 1.2, 0.39, 0.46, 0.09, 0.03, 0.012);
    },
  },
  { // 19 Pax Prisma
    typ: 'keil', haut: '#9a4df0', hArt: 'lack', o: { c: '#8b45ea', d: '#eadccb' },
    koerper: { anzug: '#eadccb', aermel: '#8b45ea', aermelArt: 'lack', hand: '#a866f8', handArt: 'lack', hose: '#6b2fc0', hoseArt: 'lack', kragen: '#c9b8a2' },
    kopf(E, C, b) {
      const g = new T.CylinderGeometry(0, 0.62, 0.62, 6, 1).toNonIndexed(),
        u = new T.CylinderGeometry(0.62, 0, 0.48, 6, 1).toNonIndexed(),
        T1 = ['#b06cff', '#9a4df0', '#8338dc', '#a45cf5', '#c78bff', '#7a2fd0'];
      for (const [q, y] of [[g, 2.3], [u, 1.75]]) {
        q.computeVertexNormals();
        const c = [];
        for (let i = 0; i < q.attributes.position.count; i += 3) {
          const f = farbe(T1[Math.floor(i / 3) % 6]);
          c.push(...f, ...f, ...f);
        }
        q.setAttribute('color', new T.Float32BufferAttribute(c, 3));
        b.teil(q, '#fff', 'auge', mat4(0, y, 0, 1, 1, 0.92, 0, PI / 6));
      }
      AUGE(b, 0.17, 2.03, -0.49, 0.1, '#2c1048', 0.2);
      MUND(b, 1.84, -0.44, 0.09);
    },
  },
  { // 20 Rudi Waschbär
    typ: 'buggy', haut: '#8b8690', hArt: 'fell', noppen: 1, o: { c: '#b3243a', d: '#2b2a31', kot: '#34333b', rahmen: '#b3243a', feder: '#b3243a', streif: '#efe6d4', buegel: 1.8,
      extra(b) {
        zwei((s) => {
          b.s(SCHWARZ, 'plast', s * 0.26, 1.94, 0.82, s * 0.26, 1.94, 0.98, 0.13, undefined, 18);
          b.k('#fff0b4', 'licht', s * 0.26, 1.94, 0.82, 0.11, 0.11, 0.04);
          b.ring(CHROM, 'metall', s * 0.26, 1.94, 0.99, 0.09, 0.02);
        });
      } }, f: '#e6dac0', n: '#8d8a86',
    koerper: { anzug: '#a8293c', aermel: '#8b8690', aermelArt: 'fell', hand: '#33303a', handArt: 'fell', hose: '#8b8690', hoseArt: 'fell', stiefel: '#33303a', kragen: '#6c1626' },
    kopf(E, C, b) {
      const g = '#8f8a94', d = '#36323c', w = '#f3eee6';
      E(0, 1.92, 0.02, 0.45, 0.4, 0.4, g, 'fell', 0.05);
      zwei((s) => {
        E(s * 0.27, 1.75, -0.12, 0.22, 0.17, 0.22, w, 'fell', 0.08);
        C(s * 0.3, 1.8, 0.0, s * 0.58, 1.7, 0.08, 0.14, 0.04, g, 'fell', 0.07);
        E(s * 0.2, 1.9, -0.26, 0.19, 0.13, 0.17, d, 'fell', 0.03, 0, 0, s * 0.3);
        E(s * 0.3, 2.3, 0.04, 0.155, 0.2, 0.08, d, 'fell', 0.05, 0, 0, -s * 0.35);
        E(s * 0.31, 2.31, -0.04, 0.09, 0.13, 0.05, '#d8cfd0', 'fell', 0.02, 0, 0, -s * 0.35);
      });
      E(0, 1.74, -0.36, 0.14, 0.1, 0.17, w, 'fell', 0.07);
      b.k('#1e1a20', 'auge', 0, 1.8, -0.54, 0.06, 0.045, 0.04);
      AUGE(b, 0.175, 1.93, -0.41, 0.085, '#7a4116');
      MUND(b, 1.64, -0.43, 0.08);
      const P = [[0.06, 0.92, 0.5], [0.3, 1.0, 0.82], [0.54, 1.2, 0.96], [0.66, 1.5, 0.94], [0.62, 1.8, 0.8]];
      for (let i = 0; i < 9; i++) {
        const t = (i / 8) * 3.99, j = Math.floor(t), q = t - j, a = P[j], c = P[j + 1];
        E(lin(a[0], c[0], q), lin(a[1], c[1], q), lin(a[2], c[2], q), 0.2 - 0.012 * abs(i - 4) - (i > 7 ? 0.06 : 0), 0.15, 0.2 - 0.012 * abs(i - 4), i % 2 ? d : '#d9d2ca', 'fell', 0.03);
      }
    },
  },
  { // 21 Bibi Blase
    typ: 'roller', haut: '#9287e6', o: { c: '#857ad8', d: '#ee6d60' }, f: '#ee6d60', n: '#f6e2d6',
    koerper: { anzug: '#28305c', hand: '#9287e6', handArt: 'haut', unterarm: '#28305c', stiefel: '#ee6d60', streif: '#f3efe6', kragen: '#1a2046' },
    kopf(E, C, b, klein) {
      const f = '#988dea', p = '#f0608a';
      E(0, 1.92, 0, 0.5, 0.42, 0.42, f, 'haut', 0.05);
      E(0, 1.74, -0.12, 0.44, 0.24, 0.32, '#a89ef0', 'haut', 0.12);
      for (const [x, y, z] of [[-0.18, 2.26, 0.2], [0.1, 2.3, 0.12], [0.24, 2.16, 0.3], [-0.05, 2.1, 0.4]]) E(x, y, z, 0.06, 0.045, 0.06, '#7468cc', 'haut', 0.01);
      zwei((s) => [[2.16, 0.62], [1.94, 0.1], [1.72, -0.42]].forEach(([y, w]) => {
        const X = s * (0.42 + 0.46 * cos(w)), Y = y + 0.46 * sin(w);
        C(s * 0.4, y, 0.08, X, Y, 0.18, 0.075, 0.035, p, 'haut', 0.03);
        for (let i = 1; i <= (klein ? 4 : 6); i++) for (const q of [-1, 1]) {
          const t = i / (klein ? 4.4 : 6.5), x = lin(s * 0.42, X, t), h = lin(y, Y, t);
          b.k('#ff86a8', 'haut', x - s * q * 0.055 * sin(w) , h + q * 0.07, lin(0.08, 0.18, t), 0.026, 0.07, 0.026, 0, 0, -s * q * 0.5 + s * w, 8);
        }
      }));
      AUGE(b, 0.2, 1.95, -0.36, 0.1, '#241a40');
      MUND(b, 1.72, -0.41, 0.11);
      C(0, 1.0, 0.44, 0.16, 1.06, 0.86, 0.12, 0.09, f, 'haut', 0.05);
      b.k('#b9aef6', 'haut', 0.34, 1.2, 1.12, 0.05, 0.2, 0.36, -0.5, 0.5);
      b.k('#f3a0bc', 'haut', 0.4, 1.32, 1.24, 0.035, 0.17, 0.27, -0.5, 0.5);
    },
  },
  { // 22 Duna Drift
    typ: 'buggy', haut: '#e0903f', hArt: 'grob', noppen: 1, reifen: '#5a3d28', o: { c: '#8f2436', d: '#c48a32', kot: '#8f2436', rahmen: '#d09a3e', rArt: 'metall', feder: '#d0342c', sitz: '#6c1a2a', buegel: 1.6 }, f: '#c99436', n: '#8f5c1c',
    koerper: { anzug: '#e39a4c', art: 'grob', hand: '#f0d6a8', guertel: '#6b3f22' },
    kopf(E, C, b) {
      const a = '#e59645', d = '#c9752e', h = '#f2b566';
      E(0, 1.92, -0.04, 0.45, 0.37, 0.4, a, 'grob', 0.06);
      // vom Wind gezogene Sandschichten
      for (const [y, w, l, f, q] of [[2.2, 0.36, 0.55, h, 0.2], [2.08, 0.45, 0.75, d, 0.24], [1.95, 0.48, 0.9, a, 0.26], [1.81, 0.44, 0.76, h, 0.22], [1.69, 0.34, 0.55, d, 0.18]]) E(0.02 * l, y + 0.02, q, w, 0.095, l * 0.72, f, 'grob', 0.035, 0.1);
      C(0.05, 2.0, 0.7, 0.16, 2.1, 1.16, 0.13, 0.015, a, 'grob', 0.08);
      C(-0.1, 1.84, 0.62, -0.16, 1.88, 1.0, 0.11, 0.015, d, 'grob', 0.08);
      C(0, 2.18, 0.5, 0.02, 2.38, 0.86, 0.11, 0.015, h, 'grob', 0.08);
      SCHAL(E, C, '#8c2038');
      AUGE(b, 0.17, 1.95, -0.4, 0.095, '#4a2410');
      MUND(b, 1.75, -0.4, 0.11);
      for (const y of [0.98, 1.14]) b.ring(d, 'grob', 0, y, 0.12, 0.325, 0.035, PI / 2, 0, 0, 1, 0.82, 1);
    },
  },
  { // 23 Enno Elch
    typ: 'kart', haut: '#9a5a30', hArt: 'fell', o: { c: '#1f8f8e', d: '#1f8f8e', streif: CREME,
      extra(b) {
        zwei((s) => {
          b.s(CREME, 'lack', s * 0.46, 1.06, 0.9, s * 0.46, 1.06, 1.32, 0.17, undefined, 18);
          b.k(CHROM, 'metall', s * 0.46, 1.06, 1.32, 0.17, 0.17, 0.08);
        });
        b.teil(rohr([[-0.7, 0.4, -1.12], [-0.74, 0.5, -1.7], [0, 0.5, -1.92], [0.74, 0.5, -1.7], [0.7, 0.4, -1.12]], 0.05, 9), CHROM, 'metall');
        b.teil(rohr([[-0.5, 0.9, 0.82], [-0.5, 1.5, 0.84], [0.5, 1.5, 0.84], [0.5, 0.9, 0.82]], 0.05, 9), CHROM, 'metall');
      } }, f: CREME, n: CHROM,
    koerper: { anzug: '#1f8f8e', hand: '#5f3820', handArt: 'fell', streif: CREME, kragen: '#136a69' },
    kopf(E, C, b) {
      const f = '#a5632f', d = '#6b4226', w = '#cf9766';
      E(0, 1.96, 0.02, 0.36, 0.38, 0.37, f, 'fell', 0.05);
      C(0, 1.88, -0.2, 0, 1.72, -0.52, 0.23, 0.22, w, 'fell', 0.1);
      E(0, 1.7, -0.6, 0.23, 0.17, 0.16, '#dba878', 'fell', 0.06);
      for (const [x, z] of [[-0.1, 0], [0.04, -0.06], [0.12, 0.04]]) C(x, 2.26, z, x * 1.8, 2.48, z + 0.1, 0.1, 0.025, d, 'fell', 0.05);
      zwei((s) => {
        E(s * 0.47, 2.08, 0.08, 0.2, 0.09, 0.07, f, 'fell', 0.05, 0, 0, s * 0.15);
        E(s * 0.48, 2.08, 0.03, 0.13, 0.05, 0.04, '#d9a586', 'haut', 0.02, 0, 0, s * 0.15);
        b.k('#4a2a1a', 'matt', s * 0.1, 1.74, -0.75, 0.035, 0.028, 0.02);
        // Schaufelgeweih
        const g = '#6e4a34';
        C(s * 0.24, 2.24, 0.04, s * 0.5, 2.4, 0.06, 0.08, 0.075, g, 'grob', 0.03);
        E(s * 0.78, 2.56, 0.08, 0.32, 0.17, 0.065, g, 'grob', 0.08, 0, 0, s * 0.45);
        for (const [x, y, X, Y] of [[0.56, 2.56, 0.5, 2.82], [0.72, 2.66, 0.72, 2.96], [0.9, 2.74, 0.98, 3.0], [1.0, 2.66, 1.2, 2.84], [0.96, 2.5, 1.18, 2.52]]) C(s * x, y, 0.08, s * X, Y, 0.08, 0.075, 0.04, g, 'grob', 0.05);
      });
      AUGE(b, 0.21, 2.0, -0.29, 0.095, '#4a2410', 0.6);
      MUND(b, 1.58, -0.6, 0.1);
    },
  },
];

const glasNetz = new T.MeshStandardMaterial({ color: 0xe6d3ee, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false });
// Flamme: Verlauf von weiß über blau nach orange, additiv
const flammenBild = canvasTex(128, 256, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const t = y / h,
          q = abs(x / w - 0.5) * 2,
          br = 0.32 + 0.5 * sin(min(1, t * 2.4) * PI * 0.5) * (1 - t) + 0.1,
          k = clamp(1 - q / br),
          a = pow(k, 1.3) * pow(1 - t, 0.75) * (0.7 + 0.5 * wolkig(x / 15, y / 26, 3)),
          h0 = stufe(0.0, 0.42, t);
        const r = lin(120 + 135 * k, 255, h0),
          g = lin(190 + 60 * k, 110 + 120 * k * k, h0),
          b = lin(255, 20 + 60 * k * k, h0);
        im.data.set([r, g, b, 255 * clamp(a * 1.5)], (y * w + x) * 4);
      }
    c.putImageData(im, 0, 0);
  }),
  flamme = new T.MeshBasicMaterial({ map: flammenBild, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }),
  flammenNetz = (() => {
    const p = [],
      uv = [],
      idx = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI,
        o = p.length / 3,
        X = cos(a) * 0.5,
        Y = sin(a) * 0.5;
      p.push(-X, -Y, 0, X, Y, 0, -X, -Y, 1, X, Y, 1);
      uv.push(0, 1, 1, 1, 0, 0, 1, 0);
      idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new T.Float32BufferAttribute(p.map(() => 0.57), 3));
    g.setIndex(idx);
    return g;
  })();

function makeKart(n, small = false) {
  const D = figuren[n],
    root = group(scene),
    chassis = group(root),
    karo = group(chassis),
    b = Object.assign(new Bau(), { grob: small });
  chassis.rotation.order = karo.rotation.order = 'YXZ';
  const fz = FAHRZEUG[D.typ](b, D.o);
  b.netz(karo);
  const driver = group(karo),
    fb = figur(D, fz, small),
    dreh = 0.8 + fz.h;
  driver.position.y = dreh;
  fb.netz(driver).position.y = fz.h - dreh;
  if (D.glas) {
    const m = new T.Mesh(kugel(28), glasNetz);
    m.position.set(D.glas[0], D.glas[1] + fz.h - dreh, D.glas[2]);
    m.scale.setScalar(D.glas[3]);
    driver.add(m);
  }
  const wheels = fz.raeder.map(([x, z, r, w, vorn]) => {
    const g = group(chassis),
      m = new T.Mesh(radNetz(r, w, D.f, D.n, !!D.noppen, small), werk);
    g.position.set(x, r, z);
    g.add(m);
    return { g, m, r, vorn: !!vorn, x, z };
  });
  const jets = fz.jets.map(([x, y, z]) => {
    const g = group(karo);
    g.position.set(x, y, z);
    const m = new T.Mesh(flammenNetz, flamme);
    m.scale.set(0.42, 0.42, 1);
    const s = flaeche(g, scheinBlau, 0, 0, 0.06, 0.62, 0.62);
    g.add(m);
    g.visible = false;
    g.renderOrder = 5;
    return { g, m, s };
  });
  const L = D.typ === 'rad' || D.typ === 'roller' ? 1.5 : 2.7,
    blink = [-1, 1].map((s) => {
      const m = flaeche(karo, scheinGelb, s * (fz.breit * 0.72 + 0.05), 0.92 + fz.h * 0.4, 1.42, 0.62, 0.62);
      m.visible = false;
      return m;
    });
  const shadow = flaeche(root, contact, 0, 0.045, 0.05, L, 4.0, true),
    tireShade = flaeche(root, contact, 0, 0.05, 0.05, L * 0.84, 3.4, true),
    unter = fz.schwebt ? flaeche(root, scheinBlau, 0, 0.06, 0.2, 3.2, 3.2, true) : null;
  chassis.traverse((o) => {
    if (o.isMesh && o.material === werk) o.castShadow = o.receiveShadow = true;
  });
  return {
    root, chassis, karo, driver, wheels, jets, blink, shadow, tireShade, unter, n, small, L,
    bike: D.typ === 'rad' || D.typ === 'roller',
    zwei: D.typ === 'rad' || D.typ === 'roller',
    hover: !!fz.schwebt,
    breit: fz.breit,
    // Zustände der Feder- und Lenkbewegung
    f: null,
  };
}
const NEU = () => ({ lenk: 0, roll: 0, rollV: 0, gier: 0, drift: 0, driftV: 0, feder: 0, federV: 0, nick: 0, fahrer: 0, fahrerV: 0, x: null, vx: 0, v: null, h: 0 });
// Bewegt ein Fahrzeug: gedämpfte Federn für Wanken, Drift, Einfedern und Gewichtsverlagerung.
// e: { s, x, h, tilt, v, boost, clock, dt, kurve, dreh, stoss }
function moveKart(k, e) {
  const { s, x, h = 0, tilt = 0, v = 0, boost = false, clock = 0, kurve = 0, dreh = 0 } = e,
    f = (k.f ??= NEU());
  frame(k.root, s, x);
  if (f.x === null || abs(x - f.x) > 6 || e.neu) Object.assign(f, NEU(), { x, v });
  let dt = min(e.dt || 0, 0.1);
  if (e.stoss) f.federV -= e.stoss;
  if (dt > 0) {
    const vx = clamp((x - f.x) / dt, -26, 26),
      a = clamp((v - f.v) / dt, -60, 60);
    f.x = x;
    f.v = v;
    for (let r = dt; r > 1e-6; r -= 1 / 60) {
      const t = min(r, 1 / 60),
        zug = (z, vk, ziel, steif, daempf) => {
          f[vk] += ((ziel - f[z]) * steif - f[vk] * daempf) * t;
          f[z] += f[vk] * t;
        };
      f.vx = lin(f.vx, vx, 1 - Math.exp(-16 * t));
      const lauf = max(v, 12),
        quer = f.vx / lauf;
      f.lenk = lin(f.lenk, clamp(quer * 1.05 + kurve * 0.9, -0.52, 0.52), 1 - Math.exp(-13 * t));
      f.gier = lin(f.gier, clamp(quer * 0.62 + kurve * 0.12, -0.42, 0.42), 1 - Math.exp(-11 * t));
      // Bei schnellen Spurwechseln bricht das Heck kurz aus und fängt sich wieder.
      zug('drift', 'driftV', h > 0.05 ? 0 : clamp((abs(f.vx) > 8 ? quer * 0.62 : 0) + kurve * 0.28, -0.4, 0.4), 70, 11);
      zug('roll', 'rollV', k.bike ? clamp(quer * 1.35 + kurve * 0.95, -0.72, 0.72) : clamp(-quer * 0.3 - kurve * 0.16, -0.17, 0.17), 95, k.bike ? 15 : 11);
      zug('fahrer', 'fahrerV', clamp(quer * 0.6 + kurve * 0.4, -0.3, 0.3), 80, 12);
      zug('feder', 'federV', h > 0.05 ? 0.05 : clamp(-a * 0.0006, -0.03, 0.03), 260, 15);
      f.feder = clamp(f.feder, -0.17, 0.12);
      f.nick = lin(f.nick, h > 0.05 ? 0 : clamp(a * 0.0024, -0.06, 0.07), 1 - Math.exp(-9 * t));
    }
  }
  const c = k.chassis,
    rau = h > 0.05 || !v ? 0 : 0.006 * sin(clock * 43 + k.n) + 0.005 * sin(clock * 27);
  c.position.set(0, h + (k.hover ? 0.12 + 0.045 * sin(clock * 3.1 + k.n) : 0), 0);
  c.rotation.set(tilt, -(f.gier + f.drift) + dreh, k.bike ? -f.roll : 0);
  k.karo.position.y = f.feder + rau;
  k.karo.rotation.set(f.nick, 0, k.bike ? 0 : -f.roll * (k.hover ? -2.2 : 1));
  k.driver.rotation.set(boost ? -0.08 : 0.012 * cos(clock * 9), 0, -f.fahrer * (k.bike ? 0.35 : 1));
  const auf = h > 0.05 ? 0.07 : 0;
  for (const w of k.wheels) {
    w.g.rotation.y = w.vorn ? -clamp(f.lenk + f.drift * 0.9, -0.62, 0.62) + (dreh ? 0 : 0) : 0;
    w.g.position.y = lin(w.g.position.y, w.r - auf, 0.35);
    w.m.rotation.x = -(s / w.r) % TAU;
  }
  const an = boost || e.zuend > 0;
  for (const [i, j] of k.jets.entries()) {
    j.g.visible = !!an;
    if (!an) continue;
    const q = (boost ? 1.45 : 0.8) * (e.zuend || 1) * (0.86 + 0.2 * sin(clock * 61 + i * 2) + 0.12 * sin(clock * 97));
    j.m.scale.set(0.5 * (0.8 + 0.2 * q), 0.5 * (0.8 + 0.2 * q), q);
    j.m.rotation.z = clock * 31 + i;
    j.s.scale.setScalar(0.6 + 0.25 * q);
  }
  k.blink.forEach((b, i) => (b.visible = e.blink === (i ? 1 : -1) && sin(clock * 22) > -0.2));
  k.shadow.scale.x = k.L + h * 0.5;
  k.shadow.material = contact;
  k.tireShade.visible = h < 0.25;
  if (k.unter) k.unter.scale.setScalar(3 - min(h, 1.4));
}
