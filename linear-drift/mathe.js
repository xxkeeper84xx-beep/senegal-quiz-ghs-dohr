// Unabhängig vom 3D-Teil. Aufgabenbögen lassen sich mit einem gemeinsamen Startwert wiederholen.
'use strict';
function randomFrom(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const LINEAR = ['mb', 'graph', 'wert', 'gleich', 'sach'],
  SCHRITTE = ['punkt', 'prop', 'anti', 'funk', 'start', 'probe', 'steil', 'dreieck', 'zeichnen', 'zwei', 'mess'],
  // Kurze Wiederholung aus Klasse 7/8, zählt als ein Thema
  ZUORDNUNG = ['punkt', 'prop', 'anti'],
  // Gemischtes Rennen: dieselben Aufgabenarten wie in der Klassenarbeit
  GEMISCHT = ['wert', 'mb', 'graph', 'dreieck', 'zeichnen', 'zwei', 'gleich', 'sach'];
// Zahl mit richtigem Minuszeichen, Term m·x + b in Schreibweise des Hefts
const zahl = (v) => String(v).replace('-', '−'),
  klammer = (v) => (v < 0 ? '(' + zahl(v) + ')' : String(v)),
  plus = (v) => (v < 0 ? ' − ' + -v : ' + ' + v),
  term = (m, b) => (m === 1 ? '' : m === -1 ? '−' : zahl(m)) + 'x' + (b ? plus(b) : '');
function drawTasks(type, seed, practice = []) {
  const rnd = randomFrom(seed),
    int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const shuffled = (xs) => {
    let a = xs.slice();
    for (let i = a.length - 1; i > 0; i--) {
      let j = int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const recent = new Set(),
    again = [],
    log = [];
  function options(q, old = null) {
    let candidates = [...new Set(q.near)].filter((x) => Number.isSafeInteger(x) && (q.neg || x >= 0) && x !== q.value);
    for (let i = 1; candidates.length < 3; i++)
      if (!candidates.includes(q.value + i)) candidates.push(q.value + i);
    let a = shuffled([q.value, ...shuffled(candidates).slice(0, 3)]);
    if (old && old.indexOf(q.value) === a.indexOf(q.value)) a.push(a.shift());
    return Object.assign({}, q, { answers: a, correct: a.indexOf(q.value), repeat: !!old });
  }
  function make() {
    let a = int(2, 10),
      b = int(2, 10),
      v,
      text,
      near,
      short = '',
      sub = '';
    const art = type === 'lin' ? GEMISCHT[int(0, 7)] : type === 'zuo' ? ZUORDNUNG[int(0, 2)] : type,
      vz = () => (rnd() < 0.5 ? -1 : 1);
    if (LINEAR.includes(art)) return { ...linear(art, int, vz, rnd), art };
    if (SCHRITTE.includes(art)) return { ...schritt(art, int, vz, rnd), art: type === 'zuo' ? 'zuo' : art };
    switch (type) {
      case 'plus': {
        a = int(13, 64);
        b = int(6, 35);
        let add = rnd() > 0.5;
        if (!add && b > a) [a, b] = [b, a];
        v = add ? a + b : a - b;
        text = a + (add ? ' + ' : ' − ') + b;
        near = [v - 10, v + 10, v + 1, v - 1, v + 2, v - 2];
        break;
      }
      case 'div':
        v = b;
        text = a * b + ' : ' + a;
        near = [b + 1, b - 1, b + 2, b - 2, a];
        break;
      case 'pot':
        a = int(2, 15);
        v = a * a;
        text = a + '²';
        near = [2 * a, (a + 1) ** 2, (a - 1) ** 2, v - 1, v + 1, v - a, v + a];
        break;
      case 'wurzel':
        v = int(2, 15);
        text = '√' + v * v;
        near = [v - 1, v + 1, v + 2, v - 2, v + 3];
        break;
      case 'pyth': {
        const triples = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [9, 12, 15],
          [8, 15, 17],
          [12, 16, 20],
          [7, 24, 25],
          [15, 20, 25],
          [10, 24, 26],
          [20, 21, 29],
          [18, 24, 30],
          [16, 30, 34],
          [12, 35, 37],
          [9, 40, 41],
          [24, 32, 40],
          [27, 36, 45],
        ];
        [a, b, v] = triples[int(0, triples.length - 1)];
        sub = 'Rechter Winkel zwischen a und b';
        text = 'a = ' + a + '   b = ' + b;
        short = 'a = ' + a + ', b = ' + b + ' → c';
        near = [v + 1, v - 1, a + b, b - a, b, v + 2];
        break;
      }
      default:
        v = a * b;
        text = a + ' · ' + b;
        near = [v + a, v - a, v + b, v - b, a + b, v + 1, v - 1];
        break;
    }
    return { text, value: v, near, short, sub, art };
  }
  // Aufgaben zu linearen Funktionen. Die falschen Antworten folgen typischen Fehlern:
  // m und b vertauscht, Vorzeichen übersehen, Startwert vergessen.
  function linear(art, int, vz, rnd) {
    let m, b, x, v;
    if (art === 'mb' || art === 'graph') {
      // Jeder dritte Graph hat Achsen in Zweierschritten, wie in der Klassenarbeit
      const zweier = art === 'graph' && rnd() < 0.34;
      do {
        m = vz() * int(1, art === 'mb' ? 6 : 3);
        b = vz() * (zweier ? 2 * int(1, 2) : int(1, art === 'mb' ? 9 : 3));
      } while (Math.abs(m) === Math.abs(b) || (zweier && Math.abs(m) === Math.abs(b) / 2));
      const s = rnd() < 0.5,
        n = s ? 'm' : 'b';
      v = s ? m : b;
      return {
        text: (art === 'mb' ? 'y = ' + term(m, b) : 'Graph ' + term(m, b) + (zweier ? ' in Zweierschritten' : '')) + ' · ' + n,
        kopf: s ? 'Wie groß ist die Steigung?' : 'Wie groß ist der Startwert?',
        zeile: (art === 'mb' ? 'y = ' + term(m, b) + ', &nbsp;' : '') + n + ' = ?',
        short: 'y = ' + term(m, b) + ' → ' + n,
        graph: art === 'graph' ? { m, b, ...(zweier ? { e: 2 } : {}) } : null,
        value: v,
        near: [...(zweier && !s ? [b / 2] : []), s ? b : m, -v, s ? -b : -m],
        fehl: [[s ? b : m, 'm und b vertauscht'], [-v, 'Vorzeichen falsch'], [s ? -b : -m, 'm und b vertauscht'], ...(zweier && !s ? [[b / 2, 'Zweierschritte an der Achse übersehen']] : [])],
        neg: true,
        m,
        b,
      };
    }
    if (art === 'wert') {
      m = vz() * int(2, 5);
      b = vz() * int(1, 9);
      x = m < 0 ? int(1, 5) : vz() * int(1, 5);
      v = m * x + b;
      return {
        text: 'y = ' + term(m, b) + ' · x = ' + zahl(x),
        kopf: 'Wie groß ist y für x = ' + zahl(x) + '?',
        zeile: 'y = ' + term(m, b),
        short: zahl(m) + ' · ' + klammer(x) + plus(b),
        value: v,
        near: [-m * x + b, m * x - b, m + x + b, m * (x + b), v + 1, v - 1],
        fehl: [[-m * x + b, 'Minus beim Malnehmen verloren'], [m * x - b, 'Vorzeichen von b falsch'], [m + x + b, 'plus statt mal gerechnet'], [m * (x + b), 'erst plus, dann mal gerechnet']],
        neg: true,
        m,
        b,
        x,
      };
    }
    if (art === 'gleich') {
      m = int(2, 6);
      x = rnd() < 0.3 ? -int(1, 4) : int(1, 8);
      b = vz() * int(1, 9);
      return {
        text: term(m, b) + ' = ' + zahl(m * x + b),
        kopf: 'Löse die Gleichung.',
        zeile: term(m, b) + ' = ' + zahl(m * x + b) + ', &nbsp;x = ?',
        short: term(m, b) + ' = ' + zahl(m * x + b) + ' → x',
        value: x,
        near: [x + 1, x - 1, -x, x + 2, m * x],
        fehl: [[-x, 'Vorzeichen falsch'], [m * x, 'nicht durch die Zahl vor dem x geteilt']],
        neg: true,
        m,
        b,
        x,
      };
    }
    const k = int(0, 3),
      faellt = k > 1;
    x = int(2, 6);
    m = int(2, 5);
    b = faellt ? m * x + int(2, 12) : int(1, 9);
    while (!faellt && b === m) b = int(1, 9);
    v = faellt ? b - m * x : m * x + b;
    const [kopf, zeile] = [
      ['Taxi: ' + b + ' € Grundpreis, ' + m + ' € pro km', x + ' km kosten ? €'],
      ['Bowling: Schuhe ' + b + ' €, jedes Spiel ' + m + ' €', x + ' Spiele kosten ? €'],
      ['Kerze: ' + b + ' cm hoch, jede Stunde ' + m + ' cm kürzer', 'nach ' + x + ' Stunden: ? cm'],
      ['Tank: ' + b + ' Liter, pro Runde ' + m + ' Liter weniger', 'nach ' + x + ' Runden: ? Liter'],
    ][k];
    return {
      text: kopf + ' · ' + zeile,
      kopf,
      zeile,
      short: faellt ? b + ' − ' + m + ' · ' + x : m + ' · ' + x + ' + ' + b,
      value: v,
      near: faellt ? [b + m * x, m * x, b - m - x, v + m, (b - m) * x] : [(m + b) * x, m * x, b * x + m, v + m, v - m],
      fehl: faellt
        ? [[b + m * x, 'Abnahme als Zunahme gerechnet'], [m * x, 'Startwert vergessen'], [(b - m) * x, 'Startwert und Änderung vermischt']]
        : [[m * x, 'Startwert vergessen'], [(m + b) * x, 'Startwert und Änderung vermischt'], [b * x + m, 'Startwert und Änderung verwechselt']],
      m: faellt ? -m : m,
      b,
      x,
    };
  }
  // Je Stunde der Reihe eine Aufgabenart. fehl: [falsche Antwort, dahinterstehender Fehler]
  function schritt(art, int, vz, rnd) {
    const wahl = (xs) => xs[int(0, xs.length - 1)],
      auf = (text, kopf, zeile, short, value, fehl, rest = {}) => ({
        text,
        kopf,
        zeile,
        short,
        value,
        fehl,
        near: fehl.map((f) => f[0]),
        neg: true,
        ...rest,
      });
    let m, b, x, y, v, a, c, p;
    switch (art) {
      case 'punkt': {
        do {
          x = vz() * int(1, 4);
          y = vz() * int(1, 4);
        } while (Math.abs(x) === Math.abs(y));
        const s = rnd() < 0.5;
        return auf(
          'Punkt ' + zahl(x) + '|' + zahl(y) + ' · ' + (s ? 'x' : 'y'),
          'Lies den Punkt P ab.',
          (s ? 'x' : 'y') + '-Koordinate = ?',
          'P(' + zahl(x) + ' | ' + zahl(y) + ') → ' + (s ? 'x' : 'y'),
          s ? x : y,
          [[s ? y : x, 'x und y vertauscht'], [s ? -x : -y, 'Vorzeichen falsch'], [s ? -y : -x, 'x und y vertauscht']],
          { graph: { p: [x, y] } },
        );
      }
      case 'prop': {
        p = int(2, 6);
        a = int(2, 5);
        do c = int(2, 9);
        while (c === a);
        const d = wahl(['Eis', 'Hefte', 'Tickets', 'Kinokarten']);
        return auf(
          a + ' ' + d + ' kosten ' + a * p + ' € · ' + c + ' ' + d,
          a + ' ' + d + ' kosten ' + a * p + ' €.',
          c + ' ' + d + ' kosten ? €',
          c + ' · ' + p,
          c * p,
          [[a * p + c - a, 'plus statt mal gerechnet'], [c * a * p, 'nicht auf 1 gerechnet'], [c * p + p, 'verrechnet'], [c * p - p, 'verrechnet']],
          { neg: false },
        );
      }
      case 'anti': {
        const [P, t] = wahl([[12, [2, 3, 4, 6]], [24, [2, 3, 4, 6, 8]], [36, [3, 4, 6, 9]], [20, [2, 4, 5, 10]], [30, [2, 3, 5, 6, 10]], [40, [4, 5, 8, 10]], [60, [4, 5, 6, 10, 12]]]);
        a = wahl(t);
        do c = wahl(t);
        while (c === a);
        const d = wahl(['Pumpen', 'Helfer', 'Maschinen']);
        return auf(
          a + ' ' + d + ' brauchen ' + P / a + ' Stunden · ' + c + ' ' + d,
          a + ' ' + d + ' brauchen ' + P / a + ' Stunden.',
          c + ' ' + d + ' brauchen ? Stunden',
          a + ' · ' + P / a + ' : ' + c,
          P / c,
          [[(P / a / a) * c, 'proportional gerechnet'], [P, 'nicht durch die neue Zahl geteilt'], [P / a + (c > a ? a - c : a - c), 'minus statt geteilt'], [P / c + 1, 'verrechnet'], [P / c + 2, 'verrechnet']].filter(([z]) => z > 0),
          { neg: false },
        );
      }
      case 'funk': {
        const xs = [],
          ys = [];
        while (xs.length < 3) if (!xs.includes((x = int(1, 9)))) xs.push(x);
        while (ys.length < 4) if (!ys.includes((y = int(1, 9))) && !xs.includes(y)) ys.push(y);
        if (rnd() < 0.5) {
          const T = shuffled([[xs[0], ys[0]], [xs[1], ys[1]], [xs[0], ys[2]], [xs[2], ys[3]]]).map((q) => q.join(' → ')).join(', ');
          return auf('Doppelt ' + T, 'Keine Funktion! Welches x hat zwei y-Werte?', T, 'zwei Pfeile bei x', xs[0], [[xs[1], 'x mit nur einem y-Wert gewählt'], [xs[2], 'x mit nur einem y-Wert gewählt'], [ys[0], 'x und y vertauscht']], { neg: false });
        }
        const T = [0, 1, 2].map((i) => xs[i] + ' → ' + ys[i]).join(', ');
        return auf('Zu ' + xs[1] + ' in ' + T, 'Welches y gehört zu x = ' + xs[1] + '?', T, xs[1] + ' → y', ys[1], [[ys[0], 'falsche Zeile gelesen'], [ys[2], 'falsche Zeile gelesen'], [xs[1], 'x statt y genannt']], { neg: false });
      }
      case 'start': {
        do {
          m = vz() * int(1, 5);
          b = m < 0 ? -3 * m + int(0, 5) : int(1, 9);
        } while (Math.abs(m) === b);
        const s = rnd() < 0.5,
          T = [0, 1, 2, 3].map((i) => m * i + b).join(', ');
        return auf('Tabelle ' + T + ' · ' + (s ? 'm' : 'b'), 'Zu x = 0, 1, 2, 3 gehört y = ' + T + '.', s ? 'Änderung pro Schritt = ?' : 'Startwert = ?', s ? 'Änderung' : 'Startwert', s ? m : b, [[s ? b : m, 'Startwert und Änderung verwechselt'], s ? [-m, 'steigen und fallen verwechselt'] : [m + b, 'y bei x = 1 genommen'], s ? [m + b, 'y-Wert statt Änderung genannt'] : [3 * m + b, 'letzten statt ersten Wert genommen']]);
      }
      case 'probe': {
        do {
          m = vz() * int(1, 4);
          b = m < 0 ? -3 * m + int(1, 5) : int(1, 6);
        } while (Math.abs(m) === b);
        if (rnd() < 0.5) {
          const T = [0, 1, 2, 3].map((i) => m * i + b),
            i = int(0, 3);
          let z;
          do z = T[i] + vz() * int(1, 2);
          while (T.includes(z) || z < 0);
          T[i] = z;
          return auf('Stört ' + T.join(', '), 'Zu x = 0, 1, 2, 3 gehört y = ' + T.join(', ') + '.', 'Welches y passt nicht zur Geraden?', 'passt nicht', z, T.filter((y) => y !== z).map((y) => [y, 'Änderung nicht überall geprüft']), { neg: false });
        }
        x = int(2, 5);
        v = m * x + b;
        return auf('P(' + x + ' | ?) auf y = ' + term(m, b), 'P(' + x + ' | ?) liegt auf dem Graphen.', 'y = ' + term(m, b), zahl(m) + ' · ' + x + plus(b), v, [[-m * x + b, 'Vorzeichen von m falsch'], [m * x, 'b vergessen'], [m + x + b, 'plus statt mal gerechnet'], [v + 1, 'verrechnet'], [v - 1, 'verrechnet']]);
      }
      case 'steil': {
        const z = [];
        while (z.length < 4) if (!z.includes((x = int(1, 9)))) z.push(x);
        if (rnd() < 0.5) {
          const w = z.map((q) => vz() * q),
            r = w.reduce((p, q) => (Math.abs(q) > Math.abs(p) ? q : p));
          return auf('Steilste ' + w.map(zahl).join('; '), 'Welche Gerade ist am steilsten?', 'm = ?', 'am weitesten von 0 entfernt: m', r, w.filter((q) => q !== r).map((q) => [q, r < 0 ? 'fallende Gerade für flach gehalten' : 'Steigungen falsch verglichen']));
        }
        return auf('Fällt ' + z.map((q, i) => (i ? q : '−' + q)).join('; '), 'Welche Gerade fällt?', 'm = ?', 'fällt: m', -z[0], z.slice(1).map((q) => [q, 'steigen und fallen verwechselt']));
      }
      case 'dreieck': {
        m = vz() * int(1, 5);
        const dx = int(2, 4),
          dy = m * dx,
          F = [[-m, 'steigen und fallen verwechselt'], [dy, 'nicht durch die Schritte nach rechts geteilt'], [dx, 'Schritte nach rechts genannt'], [m + 1, 'verrechnet'], [m - 1, 'verrechnet']];
        if (rnd() < 0.5) return auf('Dreieck ' + dx + ' rechts ' + zahl(dy), dx + ' nach rechts, ' + Math.abs(dy) + ' nach ' + (dy > 0 ? 'oben' : 'unten') + '.', 'Steigung m = ?', zahl(dy) + ' : ' + dx, m, F);
        x = int(0, 3);
        y = int(-3, 5);
        return auf('A(' + x + ' | ' + zahl(y) + ') B(' + (x + dx) + ' | ' + zahl(y + dy) + ')', 'Gerade durch A(' + x + ' | ' + zahl(y) + ') und B(' + (x + dx) + ' | ' + zahl(y + dy) + ')', 'Steigung m = ?', zahl(dy) + ' : ' + dx, m, F);
      }
      case 'zeichnen': {
        do {
          m = vz() * int(1, 4);
          b = vz() * int(1, 5);
        } while (Math.abs(m) === Math.abs(b));
        const f = 'y = ' + term(m, b);
        if (rnd() < 0.4) return auf(f + ' · Beginn', 'Du zeichnest ' + f + '.', 'Beginn auf der y-Achse bei ?', f + ' → b', b, [[m, 'm und b vertauscht'], [-b, 'Vorzeichen von b übersehen'], [0, 'immer bei 0 begonnen']]);
        x = int(1, 3);
        return auf(f + ' · ' + x + ' rechts', 'Du zeichnest ' + f + '. Gehe ' + x + ' nach rechts.', 'Hoch (+) oder runter (−): ?', x + ' · ' + klammer(m), m * x, [[-m * x, 'hoch und runter verwechselt'], [b, 'm und b vertauscht'], [m * x + b, 'b noch einmal addiert'], [m, 'nur einen Schritt gerechnet']]);
      }
      // Gleichung aus zwei Punkten: erst m, dann einen Punkt einsetzen und b ausrechnen
      case 'zwei': {
        const dx = int(1, 3);
        do {
          m = vz() * int(1, 3);
          x = int(1, 3);
          b = vz() * int(1, 6);
          y = m * x + b;
        } while (Math.abs(m) === Math.abs(b) || y === b || y === 0);
        const A = 'A(' + x + ' | ' + zahl(y) + ')',
          B = 'B(' + (x + dx) + ' | ' + zahl(y + m * dx) + ')',
          F = [[y + m * x, 'Vorzeichen beim Umstellen falsch'], [m, 'm statt b genannt'], [y, 'm · x nicht abgezogen'], [-b, 'Vorzeichen von b falsch'], [y - m, 'x beim Einsetzen vergessen'], [b + 1, 'verrechnet'], [b - 1, 'verrechnet']].filter(([q], i, l) => q !== b && l.findIndex((z) => z[0] === q) === i);
        if (rnd() < 0.5) return auf('m = ' + zahl(m) + ' durch ' + A + ' · b', 'Eine Gerade hat m = ' + zahl(m) + ' und geht durch ' + A + '.', 'b = ?', zahl(y) + ' = ' + zahl(m) + ' · ' + x + ' + b → b', b, F);
        return auf(A + ' ' + B + ' · b', 'Gerade durch ' + A + ' und ' + B, 'Erst m, dann b = ?', 'm = ' + zahl(m) + ', ' + zahl(y) + ' = ' + zahl(m) + ' · ' + x + ' + b → b', b, F);
      }
      case 'mess': {
        m = int(2, 5);
        b = int(3, 9);
        a = int(1, 3);
        c = a + int(2, 3);
        const A = m * a + b,
          B = m * c + b,
          w = (n) => n + ' Becher';
        const kopf = w(a) + ': ' + A + ' cm hoch, ' + w(c) + ': ' + B + ' cm hoch.';
        if (rnd() < 0.5) return auf('Becher ' + a + ':' + A + ' ' + c + ':' + B, kopf, 'Jeder Becher mehr: ? cm', '(' + B + ' − ' + A + ') : ' + (c - a), m, [[B - A, 'nicht durch die Zahl der Schritte geteilt'], [c - a, 'Schritte statt Höhe genannt'], [m + 1, 'verrechnet'], [m - 1, 'verrechnet']], { neg: false });
        x = c + int(1, 3);
        v = m * x + b;
        return auf('Becher ' + a + ':' + A + ' ' + c + ':' + B + ' ' + x, kopf, w(x) + ': ? cm', B + ' + ' + (x - c) + ' · ' + m, v, [[B + B - A, 'Unterschied falsch weitergeführt'], [m * x, 'Startwert vergessen'], [v + m, 'einen Schritt zu viel'], [v - m, 'einen Schritt zu wenig']], { neg: false });
      }
    }
  }
  return {
    log,
    next(idx) {
      const due = again.findIndex((t) => t.idx <= idx);
      if (due >= 0) {
        let q = again.splice(due, 1)[0].q;
        return options(q, q.answers);
      }
      if (practice.length) {
        let q = practice[idx % practice.length];
        return options(q, q.answers);
      }
      let q = make(),
        n = 0;
      while (recent.has(q.text) && n++ < 100) q = make();
      recent.add(q.text);
      return options(q);
    },
    submit(q, index) {
      let ok = index === q.correct;
      if (!ok) again.push({ q, idx: log.length + 3 });
      log.push({ q, index, ok });
      return ok;
    },
    mistakes() {
      return [...new Map(log.filter((r) => !r.ok).map((r) => [r.q.text, r.q])).values()];
    },
  };
}
function solution(q) {
  return (q.short || q.text) + ' = ' + zahl(q.value);
}
// Welcher Fehler steckt hinter einer falschen Antwort?
const fehlerZu = (q, v) => (q.fehl || []).find((f) => f[0] === v)?.[1] || 'verrechnet';
// Koordinatensystem mit Gerade { m, b } oder Punkt { p: [x, y] }
function graphBild(f, klasse = '') {
  const X = (x) => 100 + x * 20,
    Y = (y) => 110 - y * 20;
  let s = '';
  for (let i = -4; i <= 4; i++) s += `<path d="M${X(i)} ${Y(5)}V${Y(-5)}"/>`;
  for (let i = -5; i <= 5; i++) s += `<path d="M${X(-4)} ${Y(i)}H${X(4)}"/>`;
  return (
    `<svg class="${klasse}" viewBox="0 0 200 220" role="img" aria-label="${f.p ? 'Punkt P im Koordinatensystem' : 'Graph einer linearen Funktion'}"><defs><clipPath id="gk"><rect x="20" y="10" width="160" height="200"/></clipPath></defs><rect width="200" height="220" rx="8" fill="#fff"/>` +
    `<g stroke="#c9d5e6" stroke-width="1.4">${s}</g><g stroke="#14213f" stroke-width="3"><path d="M14 ${Y(0)}H188M${X(0)} 214V6"/></g>` +
    (f.p ? '' : `<path clip-path="url(#gk)" d="M${X(-4)} ${Y(-4 * f.m + f.b)}L${X(4)} ${Y(4 * f.m + f.b)}" stroke="#d63a0a" stroke-width="5"/>`) +
    `<g font-size="17" font-weight="700" fill="#14213f" stroke="#fff" stroke-width="5" paint-order="stroke">${(f.e === 2 ? [2, 4] : [1]).map((n) => `<text x="${X(n) - 4 - (n > 3 ? 4 : 0)}" y="${Y(0) + 18}">${n}</text><text x="${X(0) - 15}" y="${Y(n) + 6}">${n}</text>`).join('')}<text x="184" y="${Y(0) - 7}">x</text><text x="${X(0) + 8}" y="17">y</text>` +
    (f.p ? `<text x="${X(f.p[0]) + 9}" y="${Y(f.p[1]) - 7}" fill="#d63a0a" font-size="20">P</text></g><circle cx="${X(f.p[0])}" cy="${Y(f.p[1])}" r="6.5" fill="#d63a0a" stroke="none"/>` : '</g>') +
    '</svg>'
  );
}
