// Linear Drift • Grundlage: Rechenhilfen, Licht, Himmel, Werkstoffe und Formwerkzeuge.
// Alle Modelle entstehen aus Geometrie im Code. Es werden keine fremden Modelle geladen.
'use strict';
const T = THREE,
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, min, max, sqrt, pow } = Math;
const lin = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
  smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t)),
  zwei = (f) => {
    f(-1);
    f(1);
  },
  stufe = (a, b, x) => smooth((x - a) / (b - a)),
  mod = (n, d) => ((n % d) + d) % d;
const rng = randomFrom(48143),
  rand = (a, b) => lin(a, b, rng()),
  one = (items) => items[Math.floor(rng() * items.length)];
// Farbiger Filmton: die Tonwertkurve bleibt weich, die Farben behalten ihre Kraft
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  /(color = ACESOutputMat \* color;)/,
  '$1\n\tcolor = max(vec3(0.), mix(vec3(dot(color, vec3(.2126,.7152,.0722))), color, 1.3));',
);
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 16 / 9, 0.12, 1400);
let render;
try {
  render = new T.WebGLRenderer({
    antialias: true,
    canvas: document.querySelector('#view'),
    powerPreference: 'high-performance',
    alpha: false,
  });
} catch (e) {
  document.getElementById('fail').hidden = false;
  throw e;
}
render.setClearColor(0x9fd4f5);
render.outputColorSpace = T.SRGBColorSpace;
render.toneMapping = T.ACESFilmicToneMapping;
render.toneMappingExposure = 0.86;
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFSoftShadowMap;
scene.fog = new T.FogExp2(0xa6d2ee, 0.0022);

// ---------- Rauschen ----------
const hash2 = (x, y) => {
  const v = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// periode > 0: das Muster wiederholt sich nahtlos (für Kacheltexturen)
function rausch(x, y, periode = 0) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    f = x - X,
    g = y - Y,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    h = periode ? (a, b) => hash2(mod(a, periode), mod(b, periode)) : hash2;
  return lin(lin(h(X, Y), h(X + 1, Y), u), lin(h(X, Y + 1), h(X + 1, Y + 1), u), v);
}
function wolkig(x, y, n = 4, periode = 0) {
  let s = 0,
    a = 0.5,
    t = 0;
  for (let i = 0; i < n; i++) {
    s += a * rausch(x, y, periode);
    t += a;
    x *= 2;
    y *= 2;
    periode *= 2;
    a *= 0.5;
  }
  return s / t;
}

// ---------- Himmel: einmal berechnen, dann als Bild und als Spiegelung nutzen ----------
const sonne = vec(-0.62, 0.64, 0.34).normalize();
const himmel = (() => {
  const rt = new T.WebGLRenderTarget(2048, 1024, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: false,
  });
  rt.texture.wrapS = T.RepeatWrapping;
  const s = new T.Scene(),
    m = new T.ShaderMaterial({
      uniforms: { S: { value: sonne } },
      depthTest: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform vec3 S;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float w(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float dichte(vec3 d){vec3 p=vec3(d.x,d.y*2.3,d.z)*3.1;float b=w(p+2.6);
return smoothstep(.535,.63,b+.045*sin(d.x*4.+1.)+.03*smoothstep(.02,.2,d.y)-.12*smoothstep(.4,.95,d.y));}
void main(){float th=(1.-u.y)*3.14159265,ph=u.x*6.2831853;
vec3 d=vec3(-cos(ph)*sin(th),cos(th),sin(ph)*sin(th));
float y=max(d.y,0.);
vec3 c=mix(vec3(.42,.76,.98),vec3(.035,.25,.78),pow(clamp(y*1.25,0.,1.),.52));
float q=max(dot(d,S),0.);
c+=vec3(.5,.40,.22)*pow(q,9.)*.55+vec3(1.,.9,.65)*pow(q,240.)*2.+vec3(14.,12.,8.)*smoothstep(.9993,.9997,q);
float k=dichte(d);float l=dichte(normalize(d+S*.055));
vec3 wk=mix(vec3(1.5,1.46,1.38),vec3(.62,.72,.86),clamp(l*.92-.12,0.,1.));
c=mix(c,wk,k*smoothstep(-.01,.07,d.y)*.96);
c=mix(vec3(.62,.84,.96),c,smoothstep(-.02,.08,d.y));
if(d.y<0.)c=mix(vec3(.72,.88,.96),vec3(.20,.27,.15),smoothstep(0.,-.12,d.y));
gl_FragColor=vec4(c,1.);}`,
    });
  s.add(new T.Mesh(new T.PlaneGeometry(2, 2), m));
  s.children[0].frustumCulled = false;
  render.setRenderTarget(rt);
  const tm = render.toneMapping;
  render.toneMapping = T.NoToneMapping;
  render.render(s, camera);
  render.setRenderTarget(null);
  render.toneMapping = tm;
  rt.texture.mapping = T.EquirectangularReflectionMapping;
  const p = new T.PMREMGenerator(render);
  scene.environment = p.fromEquirectangular(rt.texture).texture;
  p.dispose();
  rt.texture.mapping = T.UVMapping;
  return rt.texture;
})();
const sky = new T.Mesh(
  new T.SphereGeometry(1200, 48, 28),
  new T.MeshBasicMaterial({ map: himmel, side: T.BackSide, depthWrite: false, fog: false }),
);
sky.renderOrder = -10;
scene.add(sky);
const sun = new T.DirectionalLight(0xfff0d2, 3.3),
  hemi = new T.HemisphereLight(0xcfe9ff, 0x7c8f5a, 0.55);
scene.add(hemi, sun, sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 32, bottom: -32, near: 3, far: 150 });
sun.shadow.camera.updateProjectionMatrix();

// ---------- Ein Werkstoff für alles: Rauheit, Metall, Leuchten und Struktur je Eckpunkt ----------
// [Rauheit, Metall, Leuchten, Struktur]  Struktur: 1 Fell, 2 Stoff, 3 grob (Putz, Fels, Rinde), 4 Gummi
const ART = {
  lack: [0.2, 0, 0, 0],
  plast: [0.48, 0, 0, 0],
  haut: [0.6, 0, 0, 0],
  haar: [0.62, 0, 0, 1],
  fell: [0.95, 0, 0, 1],
  stoff: [0.86, 0, 0, 2],
  leder: [0.55, 0, 0, 2],
  gummi: [0.9, 0, 0, 4],
  metall: [0.26, 1, 0, 0],
  gold: [0.24, 1, 0, 0],
  grob: [0.95, 0, 0, 3],
  matt: [0.85, 0, 0, 0],
  auge: [0.08, 0, 0, 0],
  licht: [0.5, 0, 1.15, 0],
};
const STRUKTUR = `
float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function werkstoff(opt = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...opt });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aM;varying vec4 vM;varying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vO=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vM;varying vec3 vO;' + STRUKTUR)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float ab=length(vViewPosition),nah=smoothstep(34.,7.,ab),rs=1.,ns=.5;
if(vM.w>.5&&vM.w<1.5){ns=nn(vO*vec3(46.,13.,46.));rs=1.+(ns-.5)*.42*nah+(nn(vO*6.)-.5)*.16;}
else if(vM.w>1.5&&vM.w<2.5){ns=nn(vO*70.);rs=1.+(ns-.5)*.2*nah+(nn(vO*7.)-.5)*.14;}
else if(vM.w>2.5&&vM.w<3.5){rs=.80+.26*nn(vO*1.7)+.18*nn(vO*7.)*smoothstep(90.,20.,ab);}
else if(vM.w>3.5){rs=.86+.3*nn(vO*22.)*nah;}
diffuseColor.rgb*=rs;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
if(vM.w>.5&&vM.w<1.5)normal=normalize(normal+(ns-.5)*.55*nah*vec3(.6,1.,.6));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*vM.z;
if(vM.w>.5&&vM.w<1.5)totalEmissiveRadiance+=diffuseColor.rgb*.32*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);`,
      );
  };
  m.customProgramCacheKey = () => 'werk';
  return m;
}
const werk = werkstoff(),
  werk2 = werkstoff({ side: T.DoubleSide });

// ---------- Formen ----------
const geos = new Map();
function geo(key, f) {
  if (!geos.has(key)) geos.set(key, f());
  return geos.get(key);
}
const kugel = (n = 16) => geo('k' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.7))),
  walze = (t = 1, n = 16) => geo('w' + t + '_' + n, () => new T.CylinderGeometry(t, 1, 1, n));
// Quader mit echten runden Kanten
function quader(w, h, d, r = min(w, h, d) * 0.3, n = max(w, h, d) > 0.7 && min(w, h, d) > 0.25 ? 3 : 2) {
  return geo('q' + [w, h, d, r, n].map((x) => x.toFixed(3)).join('_'), () => {
    r = min(r, w / 2, h / 2, d / 2);
    const g = new T.BoxGeometry(1, 1, 1, n * 2 - 1, n * 2 - 1, n * 2 - 1),
      p = g.attributes.position,
      q = g.attributes.normal,
      k = 2 * n - 1,
      v = vec();
    const achse = (t, H) => {
      const i = Math.round((t + 0.5) * k),
        halb = i < n;
      return [halb ? -(H - r) : H - r, halb ? i / (n - 1) - 1 : (i - n) / (n - 1)];
    };
    for (let i = 0; i < p.count; i++) {
      const a = achse(p.getX(i), w / 2),
        b = achse(p.getY(i), h / 2),
        c = achse(p.getZ(i), d / 2);
      v.set(a[1], b[1], c[1]).normalize();
      q.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, a[0] + v.x * r, b[0] + v.y * r, c[0] + v.z * r);
    }
    return g;
  });
}
const crom = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// Karosserie aus Querschnitten: [z, halbe Breite, halbe Höhe, Mitte y, Eckigkeit]
function spant(S, fein = 4) {
  const R = [];
  for (let i = 0; i < S.length - 1; i++)
    for (let j = 0; j < fein; j++) {
      const t = j / fein,
        a = S[max(0, i - 1)],
        b = S[i],
        c = S[i + 1],
        d = S[min(S.length - 1, i + 2)];
      R.push([0, 1, 2, 3, 4].map((k) => crom(a[k] ?? 3, b[k] ?? 3, c[k] ?? 3, d[k] ?? 3, t)));
    }
  R.push([0, 1, 2, 3, 4].map((k) => S[S.length - 1][k] ?? 3));
  return R;
}
function rumpf(S, n = 22, fein = 4) {
  const R = spant(S, fein),
    p = [],
    idx = [];
  for (const [z, w, h, y, e] of R)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        C = cos(a),
        s = sin(a);
      p.push(w * Math.sign(C) * abs(C) ** (2 / e), y + h * Math.sign(s) * abs(s) ** (2 / e), z);
    }
  const N = R.length;
  for (let j = 0; j < N - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  for (const j of [0, N - 1]) {
    const o = p.length / 3;
    p.push(0, R[j][3], R[j][0]);
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      j ? idx.push(o, b, a) : idx.push(o, a, b);
    }
  }
  // vorn liegt bei kleinem z; Umlaufsinn so, dass die Flächen nach außen zeigen
  if (R[0][0] < R[N - 1][0]) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Zierstreifen, der der Oberkante einer Karosserie folgt
function streifen(S, halb, x0 = 0, hoch = 0.012, von = -9, bis = 9) {
  const R = spant(S, 4).filter((r) => r[0] >= von && r[0] <= bis),
    p = [],
    idx = [];
  R.forEach(([z, w, h, y, e], j) => {
    for (const x of [x0 - halb, x0, x0 + halb]) {
      const q = clamp(abs(x) / max(w, 0.01));
      p.push(x, y + h * pow(1 - q ** e, 1 / e) + hoch, z);
    }
    if (j) for (const i of [0, 1]) {
      const a = j * 3 + i;
      idx.push(a - 3, a, a - 2, a - 2, a, a + 1);
    }
  });
  if (R[0][0] > R[R.length - 1][0]) idx.reverse();
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function rohr(P, r, n = 8, zu = false) {
  const K = new T.CatmullRomCurve3(
    P.map((p) => vec(...p)),
    zu,
    'centripetal',
  );
  return new T.TubeGeometry(K, P.length * 5, r, n, zu);
}
// Kotflügel: gewölbtes Band um ein Rad (Winkel in Grad, 90 = oben, 0 = vorn)
function fluegel(R, w, dick, von, bis, n = 14) {
  const p = [],
    idx = [],
    m = 10;
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      a = (lin(von, bis, t) * PI) / 180,
      e = 1 - 0.35 * pow(abs(2 * t - 1), 3);
    for (let i = 0; i < m; i++) {
      const b = (i / m) * TAU,
        C = cos(b),
        s = sin(b),
        x = w * e * Math.sign(C) * abs(C) ** 0.55,
        r = R + dick * Math.sign(s) * abs(s) ** 0.7 - 0.12 * w * (x / w) ** 2;
      p.push(x, r * sin(a), -r * cos(a));
    }
    if (j)
      for (let i = 0; i < m; i++) {
        const a0 = (j - 1) * m + i,
          b0 = (j - 1) * m + ((i + 1) % m);
        idx.push(a0, b0, a0 + m, b0, b0 + m, a0 + m);
      }
  }
  for (const j of [0, n])
    for (let i = 1; i < m - 1; i++) {
      const o = j * m;
      j ? idx.push(o, o + i, o + i + 1) : idx.push(o, o + i + 1, o + i);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const mat4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(
    vec(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
    vec(sx, sy, sz),
  );
const _c = new T.Color(),
  farbe = (f) => (_c.set(f), [_c.r, _c.g, _c.b]);
// Sammelt Teile und verschmilzt sie zu einem einzigen Netz
class Bau {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = [];
    this.i = [];
    this.basis = null;
    this.grob = false;
  }
  teil(g, f, art = 'matt', M = null) {
    const o = this.p.length / 3,
      P = g.attributes.position,
      N = g.attributes.normal,
      C = g.attributes.color,
      A = g.attributes.aM,
      col = farbe(f ?? '#fff'),
      a = ART[art];
    if (this.basis) M = M ? this.basis.clone().multiply(M) : this.basis;
    const nm = M && new T.Matrix3().getNormalMatrix(M),
      v = vec();
    for (let j = 0; j < P.count; j++) {
      v.fromBufferAttribute(P, j);
      if (M) v.applyMatrix4(M);
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, j);
      if (M) v.applyMatrix3(nm).normalize();
      this.n.push(v.x, v.y, v.z);
      if (C) this.c.push(C.getX(j), C.getY(j), C.getZ(j));
      else this.c.push(col[0], col[1], col[2]);
      if (A) this.m.push(A.getX(j), A.getY(j), A.getZ(j), A.getW(j));
      else this.m.push(a[0], a[1], a[2], a[3]);
    }
    const spiegel = M && M.determinant() < 0;
    if (g.index) {
      const I = g.index.array;
      for (let j = 0; j < I.length; j += 3)
        spiegel ? this.i.push(o + I[j + 1], o + I[j], o + I[j + 2]) : this.i.push(o + I[j], o + I[j + 1], o + I[j + 2]);
    } else
      for (let j = 0; j < P.count; j += 3)
        spiegel ? this.i.push(o + j + 1, o + j, o + j + 2) : this.i.push(o + j, o + j + 1, o + j + 2);
    return this;
  }
  q(f, art, x, y, z, w, h, d, r, rx = 0, ry = 0, rz = 0) {
    return this.teil(quader(w, h, d, r), f, art, mat4(x, y, z, 1, 1, 1, rx, ry, rz));
  }
  // einfacher Kasten ohne Rundung, sparsam für die Umgebung
  b(f, art, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    return this.teil(geo('box', () => new T.BoxGeometry(1, 1, 1)), f, art, mat4(x, y, z, w, h, d, rx, ry, rz));
  }
  k(f, art, x, y, z, rx, ry = rx, rz = rx, ax = 0, ay = 0, az = 0, n = 16) {
    return this.teil(kugel(this.grob ? min(n, 9) : max(rx, ry, rz) < 0.07 ? min(n, 9) : n), f, art, mat4(x, y, z, rx, ry, rz, ax, ay, az));
  }
  // Walze von Punkt zu Punkt
  s(f, art, x, y, z, X, Y, Z, r, r2 = r, n = 10) {
    const d = vec(X - x, Y - y, Z - z),
      l = d.length(),
      q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.normalize());
    return this.teil(
      walze(+(r2 / r).toFixed(3), this.grob ? min(n, 10) : n),
      f,
      art,
      new T.Matrix4().compose(vec((x + X) / 2, (y + Y) / 2, (z + Z) / 2), q, vec(r, l, r)),
    );
  }
  ring(f, art, x, y, z, R, r, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, n = 28) {
    if (this.grob) n = min(n, 14);
    if (R < 0.12) n = min(n, 10);
    const q = this.grob || r < 0.03 ? 5 : 8;
    return this.teil(
      geo('t' + (r / R).toFixed(3) + '_' + n + '_' + q, () => new T.TorusGeometry(1, r / R, q, n)),
      f,
      art,
      mat4(x, y, z, R * sx, R * sy, R * sz, rx, ry, rz),
    );
  }
  geometrie() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aM', new T.Float32BufferAttribute(this.m, 4));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
  netz(parent, mat = werk) {
    const m = new T.Mesh(this.geometrie(), mat);
    if (parent) parent.add(m);
    return m;
  }
}

// ---------- Weiche Körper: verschmolzene Grundformen, abgetastet zu einem glatten Netz ----------
// Ellipsoid (e) und Kapsel mit zwei Radien (c). weg = Aushöhlung.
function eForm(x, y, z, a, b, c, f, art = 'fell', k = 0.06, rx = 0, ry = 0, rz = 0, weg = false) {
  const R = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).transpose().elements,
    A = 1 / a,
    B = 1 / b,
    C = 1 / c;
  return {
    x, y, z,
    R: max(a, b, c),
    f(X, Y, Z) {
      X -= x;
      Y -= y;
      Z -= z;
      const u = (R[0] * X + R[4] * Y + R[8] * Z) * A,
        v = (R[1] * X + R[5] * Y + R[9] * Z) * B,
        w = (R[2] * X + R[6] * Y + R[10] * Z) * C,
        k0 = sqrt(u * u + v * v + w * w);
      if (k0 < 1e-4) return -min(a, b, c);
      const k1 = sqrt(u * u * A * A + v * v * B * B + w * w * C * C);
      return (k0 * (k0 - 1)) / k1;
    },
    c: farbe(f), m: ART[art], k, weg,
  };
}
function cForm(x, y, z, X, Y, Z, r, r2, f, art = 'fell', k = 0.05) {
  const dx = X - x,
    dy = Y - y,
    dz = Z - z,
    l = 1 / (dx * dx + dy * dy + dz * dz);
  return {
    x: (x + X) / 2, y: (y + Y) / 2, z: (z + Z) / 2,
    R: max(r, r2) + 0.5 / sqrt(l),
    f(a, b, c) {
      a -= x;
      b -= y;
      c -= z;
      const t = clamp((a * dx + b * dy + c * dz) * l);
      a -= dx * t;
      b -= dy * t;
      c -= dz * t;
      return sqrt(a * a + b * b + c * c) - r - (r2 - r) * t;
    },
    c: farbe(f), m: ART[art], k, weg: false,
  };
}
function weich(F, zelle) {
  let lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const f of F)
    if (!f.weg)
      ['x', 'y', 'z'].forEach((a, i) => {
        lo[i] = min(lo[i], f[a] - f.R - 0.08);
        hi[i] = max(hi[i], f[a] + f.R + 0.08);
      });
  const N = lo.map((a, i) => Math.ceil((hi[i] - a) / zelle) + 2),
    [nx, ny, nz] = N,
    G = new Float32Array(nx * ny * nz);
  const wert = (x, y, z) => {
    let d = 9;
    for (const f of F) {
      const g = sqrt((x - f.x) ** 2 + (y - f.y) ** 2 + (z - f.z) ** 2) - f.R;
      if (f.weg) {
        if (g > 0.05) continue;
        const e = -f.f(x, y, z),
          h = max(f.k - abs(d - e), 0) / f.k;
        d = max(d, e) + h * h * f.k * 0.25;
      } else {
        if (g > d + f.k) continue;
        const e = f.f(x, y, z),
          h = max(f.k - abs(d - e), 0) / f.k;
        d = min(d, e) - h * h * f.k * 0.25;
      }
    }
    return d;
  };
  for (let k = 0, i = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nx; l++, i++) G[i] = wert(lo[0] + l * zelle, lo[1] + j * zelle, lo[2] + k * zelle);
  const p = [],
    n = [],
    c = [],
    m = [],
    idx = [],
    V = new Int32Array(G.length).fill(-1),
    E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]],
    dY = nx,
    dZ = nx * ny,
    ecke = [0, 1, dY, dY + 1, dZ, dZ + 1, dZ + dY, dZ + dY + 1],
    e = 0.012;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let l = 0; l < nx - 1; l++) {
        const o = l + j * dY + k * dZ;
        let maske = 0;
        for (let q = 0; q < 8; q++) if (G[o + ecke[q]] < 0) maske |= 1 << q;
        if (maske === 0 || maske === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          anz = 0;
        for (const [a, b] of E) {
          if (((maske >> a) & 1) === ((maske >> b) & 1)) continue;
          const u = G[o + ecke[a]],
            t = u / (u - G[o + ecke[b]]);
          x += lin(a & 1, b & 1, t);
          y += lin((a >> 1) & 1, (b >> 1) & 1, t);
          z += lin(a >> 2, b >> 2, t);
          anz++;
        }
        x = lo[0] + (l + x / anz) * zelle;
        y = lo[1] + (j + y / anz) * zelle;
        z = lo[2] + (k + z / anz) * zelle;
        let g0 = wert(x + e, y, z) - wert(x - e, y, z),
          g1 = wert(x, y + e, z) - wert(x, y - e, z),
          g2 = wert(x, y, z + e) - wert(x, y, z - e),
          L = sqrt(g0 * g0 + g1 * g1 + g2 * g2) || 1;
        g0 /= L;
        g1 /= L;
        g2 /= L;
        const w = wert(x, y, z);
        x -= g0 * w;
        y -= g1 * w;
        z -= g2 * w;
        // Farbe: nächstliegende Form gewinnt, mit schmalem Übergang
        let d = 9,
          r = 1,
          g = 1,
          b = 1,
          mt = F[0].m;
        for (const f of F) {
          const t = f.weg ? -f.f(x, y, z) : f.f(x, y, z),
            h = clamp(0.5 + (0.5 * (f.weg ? t - d : d - t)) / 0.022);
          r += (f.c[0] - r) * h;
          g += (f.c[1] - g) * h;
          b += (f.c[2] - b) * h;
          if (h > 0.5) mt = f.m;
          d = f.weg ? max(d, t) : min(d, t);
        }
        V[o] = p.length / 3;
        p.push(x, y, z);
        n.push(g0, g1, g2);
        c.push(r, g, b);
        m.push(mt[0], mt[1], mt[2], mt[3]);
      }
  const viereck = (a, b, q, r, um) => {
    if (a < 0 || b < 0 || q < 0 || r < 0) return;
    um ? idx.push(a, b, q, a, q, r) : idx.push(a, q, b, a, r, q);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let l = 1; l < nx - 1; l++) {
        const o = l + j * dY + k * dZ,
          i = G[o] < 0;
        if (i !== G[o + 1] < 0) viereck(V[o - dY - dZ], V[o - dZ], V[o], V[o - dY], i);
        if (i !== G[o + dY] < 0) viereck(V[o - 1 - dZ], V[o - 1], V[o], V[o - dZ], i);
        if (i !== G[o + dZ] < 0) viereck(V[o - 1 - dY], V[o - dY], V[o], V[o - 1], i);
      }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  q.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  q.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  q.setAttribute('aM', new T.Float32BufferAttribute(m, 4));
  q.setIndex(idx);
  return q;
}

// ---------- Bilder ----------
function canvasTex(w, h, draw, farbig = true) {
  const cn = document.createElement('canvas');
  cn.width = w;
  cn.height = h;
  draw(cn.getContext('2d', { willReadFrequently: false }), w, h);
  const tex = new T.CanvasTexture(cn);
  if (farbig) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
function flat(tex, trans = false) {
  return new T.MeshBasicMaterial({ map: tex, transparent: trans, depthWrite: !trans, side: T.DoubleSide, toneMapped: false });
}
// Kachel aus einer Höhenfunktion: Farbbild und Normalenbild
function kachel(N, hoehe, ton, kraft) {
  const H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = hoehe(x / N, y / N);
  const bild = canvasTex(N, N, (c) => {
    const im = c.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const f = ton(H[i], (i % N) / N, Math.floor(i / N) / N);
      im.data.set([f[0], f[1], f[2], 255], i * 4);
    }
    c.putImageData(im, 0, 0);
  });
  const nor = canvasTex(
    N,
    N,
    (c) => {
      const im = c.createImageData(N, N);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const a = (H[y * N + mod(x - 1, N)] - H[y * N + mod(x + 1, N)]) * kraft,
            b = (H[mod(y + 1, N) * N + x] - H[mod(y - 1, N) * N + x]) * kraft,
            l = 1 / sqrt(a * a + b * b + 1);
          im.data.set([128 + 127 * a * l, 128 + 127 * b * l, 128 + 127 * l, 255], (y * N + x) * 4);
        }
      c.putImageData(im, 0, 0);
    },
    false,
  );
  for (const t of [bild, nor]) t.wrapS = t.wrapT = T.RepeatWrapping;
  return { bild, nor };
}
const planeGeo = new T.PlaneGeometry(1, 1);
function group(parent) {
  const g = new T.Group();
  if (parent) parent.add(g);
  return g;
}
function spot(rgb = '8,14,26', a = 0.72) {
  return canvasTex(128, 128, (c, w, h) => {
    const gd = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    for (let i = 0; i <= 10; i++) gd.addColorStop(i / 10, `rgba(${rgb},${a * (1 - smooth(i / 10)) ** 1.1})`);
    c.fillStyle = gd;
    c.fillRect(0, 0, w, h);
  });
}
const contact = flat(spot(), true),
  scheinRot = new T.MeshBasicMaterial({ map: spot('255,40,16', 0.8), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }),
  scheinBlau = new T.MeshBasicMaterial({ map: spot('70,200,255', 0.8), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }),
  scheinGelb = new T.MeshBasicMaterial({ map: spot('255,170,20', 1), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
for (const m of [contact, scheinRot, scheinBlau, scheinGelb]) {
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  m.polygonOffsetUnits = -2;
}
function flaeche(g, mat, x, y, z, w, h, liegt = false) {
  const m = new T.Mesh(planeGeo, mat);
  m.position.set(x, y, z);
  m.scale.set(w, h, 1);
  if (liegt) m.rotation.x = -PI / 2;
  if (g) g.add(m);
  return m;
}
function checkers(c, x, y, size, cols, rows, white = '#fff', black = '#172340') {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      c.fillStyle = (j + i) % 2 ? white : black;
      c.fillRect(x + i * size, y + j * size, size + 1, size + 1);
    }
}
