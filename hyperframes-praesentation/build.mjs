// Generator für die HyperFrames-Slideshow "Konjunktur"
// Erzeugt: deck/composition/index.html (HyperFrames-Komposition) und deck/index.html (Slideshow-Wrapper)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const K = "/tmp/claude-0/-home-user-senegal-quiz-ghs-dohr/158d10c0-db70-5f5a-9935-e6ba6188d9f8/scratchpad/k/node_modules/";
const React = require(K + "react");
const RDS = require(K + "react-dom/server");
const fa = require(K + "react-icons/fa");

const OUT = "deck";
fs.mkdirSync(`${OUT}/composition/assets`, { recursive: true });
fs.mkdirSync(`${OUT}/vendor`, { recursive: true });

const icon = (Comp, color = "#FFFFFF", size = 64) =>
  RDS.renderToStaticMarkup(React.createElement(Comp, { color, size: String(size), "aria-hidden": "true" }));

const COL = { petrol: "#0F3D4C", ink: "#1D2A30", light: "#EEF3F4", gray: "#5F7177", orange: "#C8541A", amber: "#E09A2B", white: "#FFFFFF" };
const PH = ["#23877B", "#A9650B", "#C9533D", "#3D5A80"];
const PHASES = ["Aufschwung", "Hochkonjunktur", "Abschwung", "Tiefstand"];
const PHASES_ALT = ["Expansion", "Boom", "Rezession", "Depression"];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- Szenenverwaltung ----------
const SLIDE = 10; // Sekunden pro Szene
const scenes = [];
const island = { slides: [] };
function scene(id, label, html, { notes = "", fragments = [], autoplay = false, dark = false } = {}) {
  const i = scenes.length;
  const start = i * SLIDE;
  scenes.push({ id, label, start, html, dark });
  const fr = fragments.map((k) => +(start + 0.5 + k * 0.5).toFixed(2));
  const s = { sceneId: id, notes };
  if (fr.length) s.fragments = fr;
  if (autoplay) s.autoplay = true;
  island.slides.push(s);
  return { start, frag: (k) => fr[k] };
}
// Hilfsfunktion: Fragmentzeit für die gerade entstehende Szene (vor dem Aufruf von scene())
const fragTime = (k) => +(scenes.length * SLIDE + 0.5 + k * 0.5).toFixed(2);
const F = (k, type = "up") => `data-frag="${fragTime(k)}" data-frag-type="${type}"`;

// ---------- gemeinsame Bausteine ----------
const footer = () => "";
const head = (title, kicker = "", kickerColor = COL.orange) => `
  <header class="head${kicker ? " k" : ""}" data-anim>
    ${kicker ? `<div class="kicker" style="color:${kickerColor}">${kicker}</div>` : ""}
    <h1>${title}</h1>
  </header>`;
const nameLine = `<div class="nameline" data-anim>Name: ______________________<br/>Klasse: ________ Datum: __________</div>`;

// ---------- Konjunkturkurve (SVG) ----------
const G = { ox: 90, oy: 790, top: 70, right: 1560, cx: 150, cw: 1350, cy: 140, ch: 590 };
const C0 = -0.15, C1 = 1.65, A = G.ch * 0.22;
const trendY = (u) => G.ch * (0.75 - 0.4 * u);
const pt = (c) => { const u = (c - C0) / (C1 - C0); return { x: G.cx + u * G.cw, y: G.cy + trendY(u) + A * Math.cos(2 * Math.PI * c) }; };
const pathFor = (a, b) => { let d = ""; for (let i = 0; i <= 140; i++) { const p = pt(a + ((b - a) * i) / 140); d += `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)} `; } return d; };
const SPOT = [0.25, 0.5, 0.75, 1.0].map(pt);
const LW = 340, LH = 76;
const LPOS = [
  { x: SPOT[0].x + 34, y: SPOT[0].y + 12 },
  { x: SPOT[1].x - LW / 2, y: SPOT[1].y - LH - 34 },
  { x: SPOT[2].x + 34, y: SPOT[2].y - LH / 2 - 24 },
  { x: SPOT[3].x - LW / 2, y: SPOT[3].y + 34 },
];
/** mode: "full" | "blank"; frags: object of fragment attribute strings per part */
function cycleSVG({ mode = "full", frag = {}, idp = "c" }) {
  const blank = mode === "blank";
  const t0 = pt(0), t1 = pt(1), by = G.oy + 46;
  const fa_ = (k) => frag[k] || "";
  let s = `<svg class="cycle" viewBox="0 0 1600 920" role="img" aria-label="Konjunkturzyklus mit vier Phasen">
  <defs>
    <marker id="${idp}arr" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${COL.ink}"/></marker>
    <marker id="${idp}arrO" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="${COL.orange}"/></marker>
  </defs>
  <g data-draw-entrance>
    <path d="M${G.ox},${G.oy} L${G.ox},${G.top}" class="draw" stroke="${COL.ink}" stroke-width="5" fill="none" pathLength="1" marker-end="url(#${idp}arr)"/>
    <path d="M${G.ox},${G.oy} L${G.right},${G.oy}" class="draw" stroke="${COL.ink}" stroke-width="5" fill="none" pathLength="1" marker-end="url(#${idp}arr)"/>
  </g>`;
  if (blank) {
    s += `<text x="${G.ox + 30}" y="${G.top + 10}" class="svgt">y-Achse: ______________</text>
  <text x="${G.right}" y="${G.oy + 62}" class="svgt" text-anchor="end">x-Achse: __________</text>`;
  } else {
    s += `<text x="${G.ox + 30}" y="${G.top + 10}" class="svgt b">Wirtschaftsleistung (BIP)</text>
  <text x="${G.right}" y="${G.oy + 62}" class="svgt b" text-anchor="end">Zeit</text>`;
  }
  s += `<path d="${pathFor(C0, C1)}" class="${blank ? "" : "draw"}" ${fa_("curve") ? fa_("curve") : ""} stroke="${COL.petrol}" stroke-width="9" fill="none" stroke-linecap="round" pathLength="1"/>`;
  if (!blank) {
    s += `<g ${fa_("trend")}>
    <path d="M${G.cx},${G.cy + trendY(0)} L${G.cx + G.cw},${G.cy + trendY(1)}" stroke="${COL.gray}" stroke-width="5" fill="none" stroke-dasharray="22 16"/>
    <text x="${G.cx + G.cw}" y="${G.cy + trendY(1) + 52}" class="svgt i" text-anchor="end" fill="${COL.gray}">Trend</text></g>`;
  }
  SPOT.forEach((p, i) => {
    if (blank) {
      s += `<circle cx="${p.x}" cy="${p.y}" r="15" fill="#fff" stroke="${COL.ink}" stroke-width="4"/>
      <rect x="${LPOS[i].x}" y="${LPOS[i].y}" width="${LW}" height="${LH}" rx="14" fill="#fff" stroke="${COL.ink}" stroke-width="3"/>
      <text x="${LPOS[i].x + 18}" y="${LPOS[i].y + 50}" class="svgt" fill="${COL.gray}">${i + 1}</text>`;
    } else {
      s += `<g ${fa_("labels" + i) || fa_("labels")}>
      <circle cx="${p.x}" cy="${p.y}" r="16" fill="${PH[i]}" stroke="#fff" stroke-width="4"/>
      <rect x="${LPOS[i].x}" y="${LPOS[i].y}" width="${LW}" height="${LH}" rx="14" fill="${PH[i]}"/>
      <text x="${LPOS[i].x + LW / 2}" y="${LPOS[i].y + LH / 2 + 14}" class="svgt b" fill="#fff" text-anchor="middle">${PHASES[i]}</text></g>`;
    }
  });
  if (!blank) {
    s += `<g ${fa_("cycle")}>
    <line x1="${t0.x}" y1="${t0.y + 20}" x2="${t0.x}" y2="${by}" stroke="${COL.gray}" stroke-width="3" stroke-dasharray="4 8"/>
    <line x1="${t1.x}" y1="${t1.y + 20}" x2="${t1.x}" y2="${by}" stroke="${COL.gray}" stroke-width="3" stroke-dasharray="4 8"/>
    <path d="M${t0.x},${by} L${t1.x},${by}" stroke="${COL.orange}" stroke-width="6" fill="none" marker-start="url(#${idp}arrO)" marker-end="url(#${idp}arrO)"/>
    <text x="${(t0.x + t1.x) / 2}" y="${by + 60}" class="svgt b" fill="${COL.orange}" text-anchor="middle">ein Konjunkturzyklus</text></g>`;
  }
  return s + "</svg>";
}

// =================== FOLIEN ===================

// 1 Titel
{
  let d = ""; for (let i = 0; i <= 160; i++) { const u = i / 160; d += `${i ? "L" : "M"}${(u * 1920).toFixed(1)},${(880 - 120 * u + 80 * Math.cos(2 * Math.PI * 2.2 * u)).toFixed(1)} `; }
  let d2 = ""; for (let i = 0; i <= 160; i++) { const u = i / 160; d2 += `${i ? "L" : "M"}${(u * 1920).toFixed(1)},${(930 - 110 * u + 60 * Math.cos(2 * Math.PI * 2.2 * u + 0.9)).toFixed(1)} `; }
  scene("titel", "Titel", `
  <svg class="bgwave" viewBox="0 0 1920 1080" aria-hidden="true">
    <path d="${d2}" class="draw" stroke="#2A9D8F" stroke-opacity=".55" stroke-width="6" fill="none" pathLength="1" data-draw-entrance/>
    <path d="${d}" class="draw" stroke="${COL.amber}" stroke-width="12" fill="none" pathLength="1" data-draw-entrance/>
  </svg>
  <div class="cover">
    <div class="kicker" style="color:${COL.amber}" data-anim>WAHLPFLICHTFACH WIRTSCHAFT</div>
    <div class="covertitle" data-anim>Konjunktur</div>
    <div class="coversub" data-anim>Das Auf und Ab der Wirtschaft</div>
  </div>`, { dark: true, notes: "Einstieg: Die Wellenlinie als stummer Impuls – Was könnte sie mit Wirtschaft zu tun haben?" });
}

// 2 Video
scene("video", "Erklärvideo", `
  ${head("Das Erklärvideo")}
  <div class="videobox" data-anim>
    <video id="erklaervideo" src="assets/erklaervideo.mp4" poster="assets/poster.jpg" controls playsinline preload="auto"
      data-start="${scenes.length * SLIDE}" data-duration="${SLIDE}" data-has-audio="true"></video>
  </div>
  <aside class="card side" data-anim>
    <div class="iconcirc" style="background:${COL.orange}">${icon(fa.FaEye)}</div>
    <h3>Achte beim Schauen auf:</h3>
    <ul class="dots">
      <li>Was bedeutet Konjunktur?</li>
      <li>Wie heißen die vier Phasen?</li>
      <li>Was passiert mit Jobs und Preisen?</li>
    </ul>
  </aside>
  ${footer()}`, { notes: "Video (ca. 2:20 Min.) mit dem Play-Knopf im Video starten. Danach die drei Beobachtungsfragen im Plenum sammeln, dann weiterklicken." });

// 3 Was ist Konjunktur
scene("definition", "Was ist Konjunktur?", `
  ${head("Was ist Konjunktur?")}
  <div class="defcard" data-anim>
    <span class="hl">Konjunktur</span> sind die wiederkehrenden Schwankungen der Wirtschaftsleistung eines Landes.
  </div>
  <p class="deftext" data-anim>Mal wird mehr produziert, gekauft und investiert, mal weniger – wie eine Achterbahn, die langfristig leicht nach oben fährt.</p>
  <div class="facts">
    ${[
      [fa.FaIndustry, "Messgröße: BIP", "Wert aller Waren und Dienst­leistungen eines Jahres"],
      [fa.FaChartLine, "Konjunktur", "kurzfristiges Auf und Ab um den Trend"],
      [fa.FaLongArrowAltRight, "Trend", "die langfristige Entwicklung"],
      [fa.FaUsers, "Betrifft alle", "Jobs, Löhne, Preise, Steuern"],
    ].map(([I, h, t], i) => `<div class="fact" data-anim><div class="iconcirc" style="background:${PH[i]}">${icon(I)}</div><div><h3>${h}</h3><p>${t}</p></div></div>`).join("")}
  </div>
  ${footer()}`, { notes: "Definition sichern. Frage an die Klasse: Woran merkt ihr im Alltag, ob es der Wirtschaft gut geht?" });

// 4 Zyklus mit Fragmenten
{
  const fr = { curve: F(0, "draw"), trend: F(1), labels: F(2, "pop"), cycle: F(3) };
  scene("zyklus", "Der Konjunkturzyklus", `
  ${head("Der Konjunkturzyklus")}
  <div class="graphbig" data-anim-none>${cycleSVG({ frag: fr, idp: "z" })}</div>
  <aside class="card side steps">
    <h3>Klick für Klick</h3>
    <ol>
      <li ${F(0)}>Die Wellenlinie zeigt die Wirtschafts­leistung.</li>
      <li ${F(1)}>Der Trend zeigt die langfristige Entwicklung.</li>
      <li ${F(2)}>Vier Phasen wiederholen sich.</li>
      <li ${F(3)}>Ein Zyklus: von Tiefpunkt zu Tiefpunkt.</li>
    </ol>
  </aside>
  ${footer()}`, { fragments: [0, 1, 2, 3], notes: "Beim Betreten nur die Achsen zeigen und fragen: Was wird hier abgetragen? Dann Klick für Klick: Wellenlinie, Trend, Phasen, ein ganzer Zyklus." });
}

// 5 Vier Phasen
{
  const FACTS = [
    ["Nachfrage und Produktion steigen", "Firmen stellen neue Leute ein", "Stimmung: optimistisch"],
    ["Maschinen voll ausgelastet", "Fachkräfte fehlen", "Preise und Löhne steigen stark"],
    ["Aufträge gehen zurück", "Investitionen gestoppt", "Arbeitslosigkeit steigt"],
    ["Produktion niedrig", "Hohe Arbeitslosigkeit", "Stimmung: pessimistisch"],
  ];
  const IC = [fa.FaArrowUp, fa.FaFire, fa.FaArrowDown, fa.FaSnowflake];
  scene("phasen", "Die vier Phasen", `
  ${head("Die vier Phasen im Überblick")}
  <div class="phasecards">
    ${PHASES.map((p, i) => `<div class="pcard" data-anim style="--c:${PH[i]}">
      <div class="pctop"><div class="iconcirc" style="background:${PH[i]}">${icon(IC[i])}</div><span class="pnum" style="color:${PH[i]}">${i + 1}</span></div>
      <h3>${p}</h3><div class="alt">(${PHASES_ALT[i]})</div>
      <ul class="dots" style="--dot:${PH[i]}">${FACTS[i].map((f) => `<li>${f}</li>`).join("")}</ul>
    </div>`).join("")}
  </div>
  ${footer()}`, { notes: "Rezession meint im engeren Sinn: Das BIP sinkt zwei Quartale nacheinander. Depression ist ein besonders tiefer, langer Tiefstand." });
}

// 6 AB1
scene("ab1", "Arbeitsblatt 1", `
  ${head("Den Konjunkturzyklus beschriften", "ARBEITSBLATT 1")}${nameLine}
  <div class="graphws" data-anim>${cycleSVG({ mode: "blank", idp: "a" })}</div>
  <aside class="side plain" data-anim>
    <h3>Aufgaben</h3>
    <ol class="tasks">
      <li>Beschrifte die Achsen.</li>
      <li>Trage die vier Phasen in die Felder 1–4 ein.</li>
      <li>Zeichne die Trendlinie ein.</li>
      <li>Markiere einen ganzen Zyklus.</li>
    </ol>
  </aside>
  <div class="wordbox wide" data-anim><b>Wortkasten:</b> Abschwung · Zeit · Hochkonjunktur · Tiefstand · Wirtschaftsleistung (BIP) · Aufschwung</div>
  ${footer()}`, { notes: "Einzelarbeit, ca. 10 Minuten." });

// AB2 Tabelle
const INDIC = ["Nachfrage", "Produktion", "Arbeitslosigkeit", "Investitionen", "Preise", "Löhne", "Stimmung", "Steuereinnahmen"];
const SOL2 = [
  ["steigt", "sehr hoch", "sinkt", "niedrig"],
  ["steigt", "voll ausgelastet", "sinkt", "niedrig"],
  ["sinkt", "sehr niedrig", "steigt", "hoch"],
  ["steigen", "hoch", "sinken", "niedrig"],
  ["steigen leicht", "steigen stark", "steigen langsamer", "stabil / sinkend"],
  ["steigen", "steigen stark", "steigen kaum", "stagnieren"],
  ["optimistisch", "euphorisch", "kippt", "pessimistisch"],
  ["steigen", "hoch", "sinken", "niedrig"],
];
function table2(filled) {
  return `<table class="t2" data-anim>
    <thead><tr><th style="background:${COL.petrol}">Merkmal</th>${PHASES.map((p, i) => `<th style="background:${PH[i]}">${p}</th>`).join("")}</tr></thead>
    <tbody>${INDIC.map((m, r) => `<tr><td class="m">${m}</td>${PHASES.map((_, i) => `<td>${filled ? `<span ${F(i)}>${SOL2[r][i]}</span>` : ""}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
scene("ab2", "Arbeitsblatt 2", `
  ${head("Was passiert in welcher Phase?", "ARBEITSBLATT 2")}${nameLine}
  <p class="task" data-anim><b>Aufgabe:</b> Trage ein: ↑ steigt · ↓ sinkt · + hoch · – niedrig (oder Stichworte).</p>
  ${table2(false)}
  ${footer()}`, { notes: "Partnerarbeit, ca. 15 Minuten." });

// AB3 Schlagzeilen
const NEWS = [
  ["Autobauer melden Rekordabsatz – Fabriken im Drei-Schicht-Betrieb", 1],
  ["Erste Firmen stellen wieder ein – Aufträge ziehen an", 0],
  ["Arbeitslosenzahl auf Höchststand – viele Betriebe in Kurzarbeit", 3],
  ["Aufträge brechen ein – Firmen stoppen Investitionen", 2],
  ["Fachkräfte gesucht – Löhne und Preise steigen kräftig", 1],
  ["Verbraucher halten sich zurück – Handel meldet weniger Umsatz", 2],
  ["Stimmung hellt sich auf – Bauaufträge steigen wieder", 0],
  ["Lager voll, Produktion auf Tiefstand", 3],
];
function news(filled) {
  return `<div class="news">${NEWS.map(([t, p], i) => `<div class="ncard" data-anim>
    <div class="nnum">${i + 1}</div><div class="ntext">„${t}“</div>
    ${filled ? `<div class="pill" style="background:${PH[p]}" ${F(i < 4 ? 0 : 1, "pop")}>${PHASES[p]}</div>` : `<div class="blankpill">Phase: ________</div>`}
  </div>`).join("")}</div>`;
}
scene("ab3", "Arbeitsblatt 3", `
  ${head("Schlagzeilen zuordnen", "ARBEITSBLATT 3")}${nameLine}
  <p class="task" data-anim><b>Aufgabe 1:</b> Ordne jede Schlagzeile einer Phase zu. <b>Aufgabe 2:</b> Begründe zwei Zuordnungen im Heft.</p>
  ${news(false)}
  ${footer()}`, { notes: "Einzel- oder Partnerarbeit, ca. 15 Minuten." });

// AB4 Lückentext
const GAP = [
  ["Unter Konjunktur versteht man die ", "Schwankungen", " der Wirtschaft eines Landes. Gemessen wird sie am ", "Bruttoinlandsprodukt", "."],
  ["Die vier Phasen heißen Aufschwung, ", "Hochkonjunktur", ", Abschwung und ", "Tiefstand", "."],
  ["Im Aufschwung steigt die ", "Nachfrage", ". In der Hochkonjunktur sind die Fabriken voll ", "ausgelastet", ", deshalb steigen die ", "Preise", "."],
  ["Im Abschwung nimmt die ", "Arbeitslosigkeit", " zu. Sinkt das BIP zwei Quartale nacheinander, spricht man von einer ", "Rezession", "."],
  ["Die langfristige Entwicklung nennt man ", "Trend", "."],
];
function gaps(filled) {
  return `<div class="gaptext" data-anim>${GAP.map((parts, pi) => `<p>${parts.map((t, k) => {
    if (k % 2) {
      const nxt = parts[k + 1] || ""; const pm = nxt.match(/^[.,]/);
      const g = filled ? `<span class="gap"><span class="ans" ${F(pi)}>${t}</span></span>` : `<span class="gap"></span>`;
      return `<span class="nowrap">${g}${pm ? pm[0] : ""}</span>`;
    }
    return esc(k > 0 && /^[.,]/.test(t) ? t.slice(1) : t);
  }).join("")}</p>`).join("")}</div>`;
}
scene("ab4", "Arbeitsblatt 4", `
  ${head("Lückentext Konjunktur", "ARBEITSBLATT 4")}${nameLine}
  ${gaps(false)}
  <aside class="side plain" data-anim>
    <div class="wordbox"><b>Wortkasten</b><br/>Arbeitslosigkeit · ausgelastet · Brutto­inlands­produkt · Export · Hochkonjunktur · Nachfrage · Preise · Rezession · Schwankungen · Tiefstand · Trend · Urlaub</div>
    <div class="extra"><div class="iconcirc sm" style="background:${COL.orange}">${icon(fa.FaSearch)}</div><div><b>Zusatz:</b> Recherchiere die aktuelle BIP-Entwicklung (destatis.de). In welcher Phase sind wir?</div></div>
  </aside>
  ${footer()}`, { notes: "Zwei Begriffe im Wortkasten bleiben übrig (Export, Urlaub)." });

// Lösungen
scene("l1", "Lösung AB 1", `
  ${head("Den Konjunkturzyklus beschriften", "LÖSUNG ARBEITSBLATT 1", "#1B6E64")}
  <div class="graphws" data-anim-none>${cycleSVG({ idp: "l", frag: { trend: F(1), labels: F(0, "pop"), cycle: F(2) } })}</div>
  <aside class="side plain">
    <ol class="tasks">
      <li data-anim>Achsen: Wirtschafts­leistung (BIP) und Zeit</li>
      <li ${F(0)}>1 Aufschwung · 2 Hochkonjunktur · 3 Abschwung · 4 Tiefstand</li>
      <li ${F(1)}>Trend: gestrichelt, leicht steigend</li>
      <li ${F(2)}>Zyklus: von Tiefpunkt zu Tiefpunkt</li>
    </ol>
  </aside>
  ${footer()}`, { fragments: [0, 1, 2], notes: "Lösungen Klick für Klick aufdecken." });

scene("l2", "Lösung AB 2", `
  ${head("Was passiert in welcher Phase?", "LÖSUNG ARBEITSBLATT 2", "#1B6E64")}
  <p class="task" data-anim><i>Mögliche Lösung – gleichwertige Pfeile oder Stichworte sind ebenfalls richtig. Spalten erscheinen per Klick.</i></p>
  ${table2(true)}
  ${footer()}`, { fragments: [0, 1, 2, 3], notes: "Spalte für Spalte aufdecken und vorher die Klasse fragen." });

scene("l3", "Lösung AB 3", `
  ${head("Schlagzeilen zuordnen", "LÖSUNG ARBEITSBLATT 3", "#1B6E64")}
  <p class="task" data-anim><i>Begründungen nennen Merkmale wie Nachfrage, Auslastung, Arbeitslosigkeit, Preise oder Stimmung.</i></p>
  ${news(true)}
  ${footer()}`, { fragments: [0, 1], notes: "Erster Klick: Schlagzeilen 1–4, zweiter Klick: 5–8." });

scene("l4", "Lösung AB 4", `
  ${head("Lückentext Konjunktur", "LÖSUNG ARBEITSBLATT 4", "#1B6E64")}
  ${gaps(true)}
  <aside class="side plain" data-anim><div class="wordbox"><b>Übrig bleiben:</b><br/>Export, Urlaub</div></aside>
  ${footer()}`, { fragments: [0, 1, 2, 3, 4], notes: "Satz für Satz aufdecken." });

const TOTAL = scenes.length * SLIDE;

// =================== CSS ===================
const css = `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;overflow:hidden;background:#FFFFFF}
body{font-family:"Source Sans 3","Calibri","Segoe UI",Arial,sans-serif;color:${COL.ink}}
.scene-frame{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;background:#FFFFFF}
.scene-frame.dark{background:${COL.petrol};color:#fff}
.scene-frame.sol{background:${COL.light}}
h1,h3,.covertitle{font-family:"Lora","Cambria",Georgia,serif}
.head{position:absolute;left:100px;top:64px;right:640px}
.head h1{font-size:76px;line-height:1.05;color:${COL.petrol};font-weight:700}
.head.k h1{font-size:62px}
.kicker{font-weight:700;font-size:30px;letter-spacing:.14em;margin-bottom:10px}
.nameline{position:absolute;right:100px;top:74px;font-size:30px;line-height:1.6;color:${COL.ink}}
.footer{position:absolute;left:100px;bottom:36px;font-size:28px;color:${COL.gray}}
.bgwave{position:absolute;inset:0;width:1920px;height:1080px}
.cover{position:absolute;left:150px;top:250px}
.covertitle{font-size:230px;font-weight:700;line-height:1;margin:14px 0 26px}
.coversub{font-size:64px;color:${COL.light}}
.draw{stroke-dasharray:1;stroke-dashoffset:0}
.card{background:${COL.light};border-radius:32px;padding:44px}
.scene-frame.sol .card,.scene-frame.sol .wordbox{background:#fff}
.side{position:absolute;right:100px;top:250px;width:520px}
.side h3{font-size:44px;color:${COL.petrol};margin:18px 0 18px}
.side.plain{padding:0}
.iconcirc{width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.iconcirc svg{width:46px;height:46px}
.iconcirc.sm{width:76px;height:76px}.iconcirc.sm svg{width:36px;height:36px}
ul.dots{list-style:none}
ul.dots li{position:relative;padding-left:40px;font-size:40px;line-height:1.25;margin-bottom:22px}
ul.dots li::before{content:"";position:absolute;left:4px;top:.45em;width:18px;height:18px;border-radius:50%;background:var(--dot,${COL.orange})}
.videobox{position:absolute;left:100px;top:250px;width:1160px;height:653px;border-radius:24px;overflow:hidden;background:#000;box-shadow:0 18px 50px rgba(15,61,76,.25)}
.videobox video{width:100%;height:100%;display:block;object-fit:contain;background:#000}
.side.card{top:250px;height:653px}
.defcard{position:absolute;left:100px;top:250px;width:880px;background:${COL.petrol};color:#fff;border-radius:32px;padding:50px 56px;font-family:"Lora","Cambria",Georgia,serif;font-size:52px;line-height:1.25}
.defcard .hl{color:${COL.amber};font-weight:700}
.deftext{position:absolute;left:100px;top:770px;width:880px;font-size:40px;line-height:1.35}
.facts{position:absolute;left:1060px;top:250px;width:760px;display:flex;flex-direction:column;gap:34px}
.fact{display:flex;gap:30px;align-items:center}
.fact h3{font-size:44px;color:${COL.petrol};margin-bottom:4px}
.fact p{font-size:36px;line-height:1.25}
.graphbig{position:absolute;left:80px;top:220px;width:1240px}
.graphbig svg,.graphws svg{width:100%;height:auto;overflow:visible}
.graphws{position:absolute;left:80px;top:235px;width:1080px}
.wordbox.wide{position:absolute;left:100px;top:880px;width:1140px;margin:0;padding:20px 30px;font-size:32px}
.svgt{font-family:"Source Sans 3","Calibri",Arial,sans-serif;font-size:44px;fill:${COL.ink}}
.svgt.b{font-weight:700}.svgt.i{font-style:italic}
.steps ol,.tasks{list-style:none;counter-reset:n}
.steps li,.tasks li{counter-increment:n;position:relative;padding-left:72px;font-size:38px;line-height:1.25;margin-bottom:30px}
.steps li::before,.tasks li::before{content:counter(n);position:absolute;left:0;top:-2px;width:52px;height:52px;border-radius:50%;background:${COL.petrol};color:#fff;font-size:30px;font-weight:700;display:flex;align-items:center;justify-content:center}
.steps{padding:36px 36px 14px}
.steps li{font-size:34px;margin-bottom:24px}
.wordbox{margin-top:30px;background:${COL.light};border:3px dashed #9FB0B5;border-radius:24px;padding:28px 32px;font-size:34px;line-height:1.4}
.extra{display:flex;gap:22px;align-items:flex-start;margin-top:30px;font-size:32px;line-height:1.3}
.phasecards{position:absolute;left:100px;right:100px;top:240px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:36px}
.pcard{background:${COL.light};border-radius:32px;padding:40px 36px;height:700px}
.pctop{display:flex;justify-content:space-between;align-items:center;margin-bottom:28px}
.pnum{font-family:"Lora","Cambria",Georgia,serif;font-size:80px;font-weight:700;line-height:1}
.pcard h3{font-size:41px;color:${COL.petrol}}
.pcard .alt{font-size:32px;color:${COL.gray};margin:6px 0 30px}
.pcard ul.dots li{font-size:36px}
.task{position:absolute;left:100px;right:100px;top:250px;font-size:34px;line-height:1.3}
.task b{color:${COL.orange}}
table.t2{position:absolute;left:100px;right:100px;top:320px;width:1720px;border-collapse:separate;border-spacing:0;font-size:32px;border-radius:20px;overflow:hidden;box-shadow:0 0 0 2px #C9D4D7}
table.t2 th{color:#fff;font-size:34px;padding:16px 12px;text-align:center}
table.t2 th:first-child{text-align:left;padding-left:24px}
table.t2 td{background:#fff;height:70px;border-top:2px solid #D7E0E2;border-left:2px solid #D7E0E2;text-align:center;padding:0 10px}
table.t2 td.m{font-weight:700;color:${COL.petrol};text-align:left;padding-left:24px;border-left:none;width:380px}
.news{position:absolute;left:100px;right:100px;top:330px;display:grid;grid-template-columns:1fr 1fr;gap:24px 36px}
.ncard{background:${COL.light};border-radius:22px;padding:20px 26px;display:flex;align-items:center;gap:22px;height:132px}
.nnum{width:56px;height:56px;border-radius:50%;background:${COL.petrol};color:#fff;font-weight:700;font-size:30px;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.ntext{flex:1;font-size:31px;font-style:italic;line-height:1.25}
.pill{color:#fff;font-weight:700;font-size:28px;padding:12px 18px;border-radius:14px;flex:0 0 250px;text-align:center}
.blankpill{flex:0 0 250px;font-size:28px;color:${COL.gray}}
.scene-frame.sol .ncard{background:#fff}
.gaptext{position:absolute;left:100px;top:250px;width:1140px;font-size:38px;line-height:1.75}
.gaptext p{margin-bottom:14px}
.gap{display:inline-block;min-width:270px;border-bottom:3px solid ${COL.ink};height:1.15em;vertical-align:baseline;text-align:center;line-height:1.1}
.nowrap{white-space:nowrap}
.gap .ans{color:${COL.orange};font-weight:700}
`;

// =================== Komposition ===================
const fragsAll = [];
const compHTML = `<!doctype html>
<html lang="de">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=1920, height=1080"/>
<title>Konjunktur – Komposition</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Source+Sans+3:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet"/>
<script src="vendor/gsap.min.js"></script>
<style>${css}</style>
</head>
<body>
<script type="application/hyperframes-slideshow+json">
${JSON.stringify(island, null, 2)}
</script>
<div id="root" data-composition-id="root" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
${scenes.map((s) => `<div id="scene-${s.id}" class="scene-frame clip${s.dark ? " dark" : ""}${s.id.startsWith("l") && /^l\d$/.test(s.id) ? " sol" : ""}" data-composition-id="${s.id}" data-label="${esc(s.label)}" data-start="${s.start}" data-duration="${SLIDE}" data-width="1920" data-height="1080">${s.html}</div>`).join("\n")}
</div>
<script>
(function () {
  window.__timelines = window.__timelines || {};
  var tl = gsap.timeline({ paused: true });
  tl.to({}, { duration: ${TOTAL} });
  window.__timelines["root"] = tl;
})();
</script>
<script>
(function () {
  var SCENES = ${JSON.stringify(scenes.map((s) => ({ id: "scene-" + s.id, start: s.start, end: s.start + SLIDE })))};
  var lastActive = null;

  function drawIn(paths, dur, delay) {
    gsap.fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, delay: delay || 0, ease: "power2.inOut", stagger: 0.15, overwrite: true });
  }
  function fireEntrance(el) {
    var anim = el.querySelectorAll("[data-anim]");
    if (anim.length) gsap.from(anim, { opacity: 0, y: 34, duration: 0.55, stagger: 0.08, ease: "power3.out", overwrite: true });
    var draws = el.querySelectorAll("[data-draw-entrance] .draw, path[data-draw-entrance]");
    if (draws.length) drawIn(draws, el.classList.contains("dark") ? 2.2 : 0.9, 0.1);
  }
  function showFrag(f, animate) {
    var type = f.getAttribute("data-frag-type");
    f.style.visibility = "visible";
    if (!animate) { gsap.set(f, { opacity: 1, y: 0, scale: 1, strokeDashoffset: 0 }); return; }
    if (type === "draw") { gsap.set(f, { opacity: 1 }); gsap.fromTo(f, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", overwrite: true }); }
    else if (type === "pop") { gsap.fromTo(f, { opacity: 0, scale: 0.85, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.45, stagger: 0.06, ease: "back.out(2)", overwrite: true }); }
    else { gsap.fromTo(f, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", overwrite: true }); }
  }
  function hideFrag(f) {
    gsap.killTweensOf(f);
    if (f.getAttribute("data-frag-type") === "draw") gsap.set(f, { strokeDashoffset: 1 });
    else gsap.set(f, { opacity: 0 });
  }

  function updateVisibility(t) {
    for (var i = 0; i < SCENES.length; i++) {
      var s = SCENES[i];
      var el = document.getElementById(s.id);
      if (!el) continue;
      var active = t >= s.start && t < s.end;
      el.style.opacity = active ? "1" : "0";
      el.style.visibility = active ? "visible" : "hidden";
      el.style.pointerEvents = active ? "auto" : "none";
      var entering = active && lastActive !== s.id;
      if (entering) { lastActive = s.id; fireEntrance(el); }
      var frags = el.querySelectorAll("[data-frag]");
      for (var k = 0; k < frags.length; k++) {
        var f = frags[k];
        var want = active && t >= parseFloat(f.getAttribute("data-frag"));
        var shown = f.getAttribute("data-shown") === "1";
        if (want && !shown) { f.setAttribute("data-shown", "1"); showFrag(f, !entering || true); }
        else if (!want && shown) { f.setAttribute("data-shown", "0"); hideFrag(f); }
        else if (!want && !f.hasAttribute("data-shown")) { f.setAttribute("data-shown", "0"); hideFrag(f); }
      }
      if (!active) {
        var vids = el.querySelectorAll("video");
        for (var v = 0; v < vids.length; v++) { if (!vids[v].paused) vids[v].pause(); }
      }
    }
  }
  window.__hfSetTime = updateVisibility;
  updateVisibility(0);
  var root = window.__timelines && window.__timelines["root"];
  if (root) root.eventCallback("onUpdate", function () { updateVisibility(root.time()); });
})();
</script>
<script>
(function () {
  var scenes = ${JSON.stringify(scenes.map((s) => ({ id: s.id, start: s.start, duration: SLIDE })))};
  function postTimeline() {
    parent.postMessage({ source: "hf-preview", type: "timeline", durationInFrames: ${TOTAL * 30}, scenes: scenes }, "*");
  }
  if (document.readyState === "complete") setTimeout(postTimeline, 300);
  else window.addEventListener("load", function () { setTimeout(postTimeline, 300); });
})();
</script>
</body>
</html>`;
fs.writeFileSync(`${OUT}/composition/index.html`, compHTML);

// =================== Wrapper ===================
const wrapper = `<!doctype html>
<html lang="de">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Konjunktur – Präsentation</title>
<script src="vendor/hyperframes-player.global.js"></script>
<script src="vendor/hyperframes-slideshow.global.js"></script>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%;overflow:hidden;background:#0B2C37}
</style>
</head>
<body>
<hyperframes-slideshow tabindex="0" style="display:block;position:relative;width:100vw;height:100vh">
  <hyperframes-player interactive runtime-src="vendor/hyperframe.runtime.iife.js" style="position:absolute;inset:0" src="composition/index.html"></hyperframes-player>
  <script type="application/hyperframes-slideshow+json">
${JSON.stringify(island, null, 2)}
  </script>
</hyperframes-slideshow>
<script>
  // Fokus auf die Slideshow, damit Pfeiltasten sofort funktionieren
  window.addEventListener("load", function () { var s = document.querySelector("hyperframes-slideshow"); if (s) s.focus(); });
</script>
</body>
</html>`;
fs.writeFileSync(`${OUT}/index.html`, wrapper);

// Vendor-Dateien
fs.mkdirSync(`${OUT}/composition/vendor`, { recursive: true }); fs.copyFileSync("node_modules/gsap/dist/gsap.min.js", `${OUT}/composition/vendor/gsap.min.js`);
fs.copyFileSync("node_modules/@hyperframes/player/dist/hyperframes-player.global.js", `${OUT}/vendor/hyperframes-player.global.js`);
fs.copyFileSync("node_modules/@hyperframes/player/dist/slideshow/hyperframes-slideshow.global.js", `${OUT}/vendor/hyperframes-slideshow.global.js`);
fs.copyFileSync("node_modules/@hyperframes/player/dist/hyperframe.runtime.iife.js", `${OUT}/vendor/hyperframe.runtime.iife.js`);
console.log("Szenen:", scenes.length, "Dauer:", TOTAL);
