// Sonnenpass als Karte, liegend: Start links, Ziel rechts. Punkte aus der Streckenform von strecke.js.
'use strict';
const KARTE = [[0,33],[12,33],[24,37],[35,42],[46,48],[57,55],[68,61],[79,67],[90,73],[102,79],[113,84],[124,90],[136,94],[148,97],[160,99],[172,98],[183,94],[194,88],[205,80],[216,72],[226,65],[238,60],[250,59],[262,60],[273,66],[284,73],[294,81],[304,89],[315,96],[327,100],[339,100],[351,97],[362,91],[373,84],[383,75],[393,67],[403,58],[414,50],[424,43],[435,36],[446,29],[457,23],[469,18],[480,15],[492,13],[504,14],[516,18],[527,25],[537,33],[547,43],[557,52],[567,59],[579,63],[591,64],[603,61],[614,55],[625,48],[635,40],[646,33],[658,29],[669,27],[681,28],[693,32],[704,37],[716,43],[727,50],[738,56],[749,61],[761,66],[772,69],[784,73],[796,76],[808,78],[820,78],[832,77],[843,73],[854,66],[864,56],[873,45],[881,34],[889,22],[898,12],[909,4],[921,0],[933,0],[944,4],[955,10],[966,17],[977,24],[988,29],[1000,33]];
const kartenPunkt = (s) => {
  const k = (Math.max(0, Math.min(2010, s)) / 2010) * 90,
    i = Math.min(89, Math.floor(k)),
    [a, b] = [KARTE[i], KARTE[i + 1]];
  return [45 + 1.55 * (a[0] + (b[0] - a[0]) * (k - i)), 62 + a[1] + (b[1] - a[1]) * (k - i)];
};
function streckeMalen(el, rows) {
  if (!el.firstChild) {
    const d = 'M' + KARTE.map((p, i) => kartenPunkt((i / 90) * 2010).map(Math.round).join(' ')).join('L');
    let s = '<svg viewBox="0 -38 1650 305" role="img" aria-label="Karte der Strecke mit allen Figuren">';
    s += '<path d="' + d + '" fill="none" stroke="#02091c" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#66748c" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="9 9"/>';
    for (let i = 1; i <= 12; i++) {
      const [x, y] = kartenPunkt(i * 160);
      s += '<circle cx="' + x + '" cy="' + y + '" r="11" fill="#ffd21c"/><text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#14213f">' + i + '</text>';
    }
    const [zx, zy] = kartenPunkt(2010);
    s += '<text x="' + zx + '" y="' + (zy - 22) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">Ziel</text><g></g></svg>';
    el.innerHTML = s;
  }
  const g = el.querySelector('g'),
    da = new Map([...g.children].map((n) => [n.dataset.id, n])),
    frei = [-1e9, -1e9, -1e9, -1e9];
  // Figuren dicht beieinander weichen nach oben und unten aus, eine Linie zeigt die genaue Stelle.
  for (const p of [...rows].sort((a, b) => a.distance - b.distance)) {
    let n = da.get(String(p.id));
    if (!n) {
      n = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      n.dataset.id = p.id;
      n.style.transition = 'transform .9s linear';
      n.innerHTML = '<line stroke="#ffd21c" stroke-width="2.5"/><circle r="4.5" fill="#ffd21c"/><image href="' + garage[p.id].kart + '" width="52" height="52" x="-26"/>';
      g.append(n);
    }
    da.delete(String(p.id));
    const [x, y] = kartenPunkt(p.distance);
    let i = frei.findIndex((f) => x - f > 44);
    if (i < 0) i = frei.indexOf(Math.min(...frei));
    frei[i] = x;
    const dy = [-32, 38, -78, 84][i];
    n.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    n.style.opacity = p.active ? 1 : 0.35;
    n.children[0].setAttribute('y2', dy);
    n.children[2].setAttribute('y', dy - 26);
  }
  for (const n of da.values()) n.remove();
}
