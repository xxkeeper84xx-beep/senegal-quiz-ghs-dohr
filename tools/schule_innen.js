/* ================= Schule innen (Fotos vom 24.11.) =================
   Weg: Eingangstür auf der Hofseite (Erweiterungsbau, Laubengang) → Windfang → 5 Stufen hoch → Flur geradeaus →
   Glastür → im Treppenhaus rechts um die Ecke → Klassenraum.
   Windfang: dunkle Holzdecke, Glaswand mit grauen Rahmen, roter Klinkerboden, Fußmatte, Backsteinpfeiler, Glas-Doppeltür mit Notausgangsschild.
   Flur: gelbliche Wände, Terrazzoboden, Rasterdecke mit Leuchten, blaue Türzargen, Pinnwand, Heizkörper, blaues Geländer, Nischen links,
     am Ende Glastür mit dunkelblauem Rahmen. Treppenhaus: Treppe mit rotem Handlauf und schwarzem Schmiedegeländer, blaue Türen,
     Hakenleiste, schwarze Sockelleiste, Fenster. Klassenraum nach Fotos vom 30.11. mit Nebenraum; an der Tafel gibt es Aufgaben.
   Maße in Schulkoordinaten (x Osten, z Süden). Betreten/Verlassen wie bei der Sporthalle (E / Tippen an der Tür).
   Böden ab dem Flur 0,8 m höher (car.alt), die Stufen dazwischen steigen gleichmäßig an. */
const SI={door:[-270.8,-106.6],inV:[-270.8,-104.6],up:.8,
  rooms:[{id:"wind",x0:-274,x1:-268,z0:-106,z1:-100,h:3.0},{id:"flur",x0:-273,x1:-268,z0:-100,z1:-90,h:3.4},{id:"treppe",x0:-279,x1:-268,z0:-90,z1:-80,h:3.8},{id:"klasse",x0:-293,x1:-279,z0:-90,z1:-78,h:3.4},{id:"neben",x0:-282.2,x1:-279,z0:-84.6,z1:-78,h:3.4}],
  gaps:[{x0:-272.2,x1:-269.6,z0:-90.6,z1:-89.4},{x0:-279.6,x1:-278.4,z0:-87.3,z1:-85.1}],steps:{z0:-101.6,z1:-100,n:5}};
const siL=(x,y)=>typeof hallL==="function"?hallL(x,y):[x,y],siR=(x,z)=>typeof hallR==="function"?hallR(x,z):[x,z];
function siRoomAt(x,y,m=0){const [lx,lz]=siL(x,y);let best=null,ba=1e9;for(const r of SI.rooms)if(lx>r.x0-m&&lx<r.x1+m&&lz>r.z0-m&&lz<r.z1+m){const a=(r.x1-r.x0)*(r.z1-r.z0);if(a<ba){ba=a;best=r}}return best}
function siFloor(x,y){const [lx,lz]=siL(x,y),S=SI.steps;if(!siRoomAt(x,y))return 0;if(lz<S.z0)return 0;if(lz<S.z1)return SI.up*Math.ceil((lz-S.z0)/(S.z1-S.z0)*S.n)/S.n;return SI.up}
function siBuild(){if(SI.G||typeof hallR!=="function"||!MG.FX)return;const G=new THREE.Group();G.name="schule_innen";G.visible=false;
  const o=siR(-270,-95),e1=siR(-269,-95),A=Math.atan2(e1[1]-o[1],e1[0]-o[0]);
  const T=(w,h,f,rep)=>{const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(rep)t.repeat.set(...rep);return t};
  const lit=(o)=>{const m=new THREE.MeshLambertMaterial(o);if(o.map){m.emissive=new THREE.Color(1,1,1);m.emissiveMap=o.map;m.emissiveIntensity=.45}else{m.emissive=new THREE.Color(o.color||0xffffff);m.emissiveIntensity=.45}return m};
  const C=c=>new THREE.Color(c).convertSRGBToLinear();
  const tex={
    klinker:T(256,256,(g,w,h)=>{g.fillStyle="#6b3a30";g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=-64;x<w;x+=64){const o=(y/32)%2*32;g.fillStyle=`hsl(8,${38+((x+y)%9)}%,${33+((x*3+y)%7)}%)`;g.fillRect(x+o+2,y+2,60,28)}},[3,3]),
    terrazzo:T(256,256,(g,w,h)=>{g.fillStyle="#8f8a80";g.fillRect(0,0,w,h);for(let i=0;i<3200;i++){g.fillStyle=["#6a665e","#b3ada2","#55524c","#9a927f"][i%4];g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle="rgba(0,0,0,.12)";for(let x=0;x<w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.moveTo(0,x);g.lineTo(w,x);g.stroke()}},[2,2]),
    holz:T(256,256,(g,w,h)=>{for(let x=0;x<w;x+=16){g.fillStyle=`hsl(18,40%,${16+((x/16)%3)*3}%)`;g.fillRect(x,0,16,h);g.fillStyle="rgba(0,0,0,.35)";g.fillRect(x,0,1,h)}},[3,1]),
    wand:T(128,128,(g,w,h)=>{g.fillStyle="#e3cf9c";g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=i%2?"rgba(110,90,50,.07)":"rgba(255,245,215,.05)";g.fillRect(Math.random()*w,Math.random()*h,2,2)}},[4,2]),
    decke:T(256,256,(g,w,h)=>{g.fillStyle="#d6d4cb";g.fillRect(0,0,w,h);g.strokeStyle="#b2b0a6";g.lineWidth=2;for(let x=0;x<=w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}},[3,3]),
    draussen:T(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#bcd6ec");gr.addColorStop(.6,"#e6eef2");gr.addColorStop(.61,"#cfcac0");gr.addColorStop(1,"#8f8b83");g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle="#7f8d5f";for(let i=0;i<8;i++){g.beginPath();g.arc(i*36+10,h*.55,18,0,7);g.fill()}}),
    stufe:T(64,64,(g,w,h)=>{g.fillStyle="#3c3e42";g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.fillStyle="rgba(255,255,255,.06)";g.fillRect(Math.random()*w,Math.random()*h,1,1)}})};
  const M={kl:lit({map:tex.klinker}),tz:(()=>{const m=lit({map:tex.terrazzo});m.emissiveIntensity=.12;m.color.setRGB(.7,.7,.72);return m})(),holz:(()=>{const m=lit({map:tex.holz});m.side=THREE.DoubleSide;return m})(),wand:(()=>{const m=lit({map:tex.wand});m.emissiveIntensity=.22;m.color.setRGB(.96,.9,.82);return m})(),decke:(()=>{const m=lit({map:tex.decke});m.emissiveIntensity=.22;m.color.setRGB(.85,.85,.85);return m})(),sockel:lit({color:C(0x1c1c1e)}),sockelG:lit({color:C(0x7b7f84)}),out:new THREE.MeshBasicMaterial({map:tex.draussen}),
    grau:lit({color:C(0xa8adb0)}),dgrau:lit({color:C(0x3c3e42)}),blau:lit({color:C(0x1f3f9a)}),dblau:lit({color:C(0x1b2a44)}),rot:lit({color:C(0xc8231d)}),schw:lit({color:C(0x1b1b1d)}),
    ziegel:lit({color:C(0x8a3e2e)}),matte:lit({color:C(0x4a4b4e)}),weiss:lit({color:C(0xf3f3ef)}),glas:new THREE.MeshLambertMaterial({color:C(0xcfe3ee),transparent:true,opacity:.25,depthWrite:false}),
    leuchte:new THREE.MeshBasicMaterial({color:0xfffbe8}),gruen:lit({color:C(0x0f8a3c)}),tafel:lit({color:C(0x24403a)}),tisch:lit({color:C(0xc9a36b)}),stuhl:lit({color:C(0x2f5f9a)}),kork:lit({color:C(0x24356b)})};
  M.wandK=M.wand.clone();
  const B0=BASE_Y;
  const put=(geo,m,x,y,z,ry=0)=>{const me=new THREE.Mesh(geo,m),p=siR(x,z);me.position.set(p[0],B0+y,p[1]);me.rotation.y=-A+ry;G.add(me);return me};
  const box=(m,x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxGeometry(Math.max(.01,x1-x0),Math.max(.01,y1-y0),Math.max(.01,z1-z0));if(m.map){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(x1-x0,z1-z0)/2,uv.getY(i)*(y1-y0)/2)}return put(g,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)};
  const floor=(m,x0,x1,z0,z1,y)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/3,uv.getY(i)*(z1-z0)/3);return put(g,m,(x0+x1)/2,y,(z0+z1)/2)};
  const ceil=(m,x0,x1,z0,z1,y)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/3,uv.getY(i)*(z1-z0)/3);return put(g,m,(x0+x1)/2,y,(z0+z1)/2)};
  const t=.12;// Wandstärke
  /* Wand mit Öffnungen: entlang x (bei z) oder entlang z (bei x); holes=[[a,b,yTop]] */
  const sock=(m,y1,a0,a1,f)=>{const sm=m===M.wand?M.sockel:m===M.wandK?M.sockelG:null;if(!sm||a1-a0<.05)return;const fy=y1<3.5?0:up;f(fy,fy+.1,sm)};
  const wallX=(m,x0,x1,z,y0,y1,holes=[])=>{const sk=(a0,a1)=>sock(m,y1,a0,a1,(b,c,sm)=>box(sm,a0,a1,b,c,z-t/2-.015,z+t/2+.015));let a=x0;for(const [h0,h1,ht] of holes.sort((p,q)=>p[0]-q[0])){if(h0>a){box(m,a,h0,y0,y1,z-t/2,z+t/2);sk(a,h0)}box(m,h0,h1,y0+ht,y1,z-t/2,z+t/2);a=h1}if(a<x1){box(m,a,x1,y0,y1,z-t/2,z+t/2);sk(a,x1)}};
  const wallZ=(m,z0,z1,x,y0,y1,holes=[])=>{const sk=(a0,a1)=>sock(m,y1,a0,a1,(b,c,sm)=>box(sm,x-t/2-.015,x+t/2+.015,b,c,a0,a1));let a=z0;for(const [h0,h1,ht] of holes.sort((p,q)=>p[0]-q[0])){if(h0>a){box(m,x-t/2,x+t/2,y0,y1,a,h0);sk(a,h0)}box(m,x-t/2,x+t/2,y0+ht,y1,h0,h1);a=h1}if(a<z1){box(m,x-t/2,x+t/2,y0,y1,a,z1);sk(a,z1)}};
  const up=SI.up;
  /* ---- Windfang ---- */
  {const R=SI.rooms[0];floor(M.kl,R.x0,R.x1,-106,SI.steps.z0,0.035);box(M.matte,-272.6,-269.6,0,.02,-105.4,-103.2);
    const g=new THREE.BufferGeometry(),v=[R.x0,3.1,-106, R.x1,3.1,-106, R.x1,2.6,-100, R.x0,2.6,-100];// schräge Holzdecke
    const P=v.map((q,i)=>q);const ps=[];for(const [x,y,z] of [[R.x0,3.1,-106],[R.x1,3.1,-106],[R.x1,2.6,-100],[R.x0,2.6,-100]]){const w=siR(x,z);ps.push(w[0],B0+y,w[1])}
    g.setAttribute("position",new THREE.Float32BufferAttribute([...ps.slice(0,3),...ps.slice(6,9),...ps.slice(3,6),...ps.slice(0,3),...ps.slice(9,12),...ps.slice(6,9)],3));g.setAttribute("uv",new THREE.Float32BufferAttribute([0,0,1,1,1,0,0,0,0,1,1,1],2));g.computeVertexNormals();const dk=new THREE.Mesh(g,M.holz);G.add(dk);
    box(M.leuchte,-271.6,-270,2.9,2.95,-103.6,-103.2);
    // Westwand: Glas mit grauen Rahmen und Blick nach draußen
    box(M.out,R.x0-.3,R.x0-.25,0,3.1,-106,-101);for(let z=-106;z<=-101;z+=1.25)box(M.grau,R.x0-.06,R.x0+.06,0,3.1,z-.05,z+.05);for(const y of [.05,1.1,2.1,3.05])box(M.grau,R.x0-.06,R.x0+.06,y-.05,y+.05,-106,-101);box(M.glas,R.x0-.01,R.x0+.01,0,3.1,-106,-101);
    box(M.grau,R.x0+.08,R.x0+.12,.9,.95,-106,-101);
    // Nordwand: Glas-Doppeltür (ein Flügel offen) mit Notausgangsschild
    wallX(M.grau,R.x0,R.x1,-106,0,3.1,[[-272.3,-269.4,2.4]]);box(M.out,-272.3,-269.4,0,2.4,-106.4,-106.35);
    box(M.grau,-272.3,-270.85,0,2.4,-106.06,-105.98);box(M.glas,-272.15,-271,0.35,2.25,-106.05,-105.99);
    const fl=box(M.grau,-270.8,-269.5,0,2.4,-106,-105.95);fl.rotation.y-=1.1;
    box(M.gruen,-271.3,-270.4,2.5,2.75,-105.98,-105.94);
    // Ostseite: Backsteinpfeiler, gelbe Wand
    wallZ(M.wand,-106,SI.steps.z0,R.x1,0,3.1);box(M.ziegel,R.x1-.35,R.x1-.05,0,3.0,-102.4,-101.8);
    // Absperrung links vor den Stufen
    wallZ(M.wand,SI.steps.z0,-100,R.x0,0,3.1)}
  /* ---- Stufen ---- */
  {const S=SI.steps,n=S.n,d=(S.z1-S.z0)/n;for(let i=0;i<n;i++){const z=S.z0+i*d;box(M.dgrau,-274,-268,0,up*(i+1)/n,z,z+d);box(M.weiss,-268.4,-268.3,up*(i+1)/n,up*(i+1)/n+.01,z,z+.05)}
    for(let i=0;i<=3;i++)box(M.blau,-268.5,-268.42,up+.1,up+1.0,-101+i*.33,-100.95+i*.33);box(M.blau,-268.55,-268.37,up+.95,up+1.02,-101.6,-99.9)}
  /* ---- Flur ---- */
  {const R=SI.rooms[1];floor(M.tz,R.x0,R.x1,R.z0,R.z1,up+.005);ceil(M.decke,R.x0-1,R.x1,R.z0-1.6,R.z1,up+R.h);for(const z of [-97,-93])box(M.leuchte,-271,-270.4,up+R.h-.06,up+R.h-.02,z-.7,z+.7);
    // Westwand mit Nischen (Wandvorlagen)
    wallZ(M.wand,-101.6,R.z1,R.x0,0,up+R.h);for(const z of [-98,-94.5])box(M.wand,R.x0,R.x0+.45,up,up+R.h,z,z+.6);for(const z of [-98,-94.5])box(M.dgrau,R.x0+.06,R.x0+.5,up,up+.12,z-.02,z+.62);
    // Ostwand: blaue Türzargen, Pinnwand, Heizkörper
    wallZ(M.wand,-100,R.z1,R.x1,0,up+R.h);for(const z of [-95.5,-92.5]){box(M.blau,R.x1-.08,R.x1-.02,up,up+2.2,z-.5,z+.5);box(M.blau,R.x1-.12,R.x1-.08,up,up+2.25,z-.55,z-.45);box(M.blau,R.x1-.12,R.x1-.08,up,up+2.25,z+.45,z+.55)}
    box(M.weiss,R.x1-.06,R.x1-.02,up+1.6,up+2.9,-99.7,-98.1);box(M.kork,R.x1-.08,R.x1-.06,up+1.68,up+2.82,-99.6,-98.2);box(M.weiss,R.x1-.18,R.x1-.04,up+.2,up+1.1,-99.5,-98.3);
    box(M.dgrau,R.x0,R.x1,up,up+.1,R.z0-.02,R.z0+.02);
    // Querband an der Decke (Unterzug) und Endwand mit Glastür
    box(M.wand,R.x0,R.x1,up+R.h-.5,up+R.h,-100.1,-99.8);wallX(M.wand,R.x0,R.x1,R.z1,0,up+R.h,[[-272.2,-269.6,up+2.3]]);
    for(const x of [-272.2,-271.0,-269.7])box(M.dblau,x-.05,x+.05,up,up+2.3,R.z1-.06,R.z1+.06);box(M.dblau,-272.2,-269.6,up+2.25,up+2.35,R.z1-.06,R.z1+.06);box(M.dblau,-272.2,-269.6,up+1.0,up+1.06,R.z1-.06,R.z1+.06)}
  /* ---- Treppenhaus ---- */
  {const R=SI.rooms[2];floor(M.tz,R.x0,R.x1,R.z0,R.z1,up+.005);ceil(M.decke,R.x0,R.x1,R.z0,R.z1,up+R.h);box(M.leuchte,-274.5,-272.5,up+R.h-.06,up+R.h-.02,-85.4,-85);
    wallX(M.wand,R.x0,-272.2,R.z0,0,up+R.h);wallX(M.wand,-269.6,R.x1,R.z0,0,up+R.h);wallZ(M.wand,R.z0,R.z1,R.x1,0,up+R.h);wallX(M.wand,R.x0,R.x1,R.z1,0,up+R.h);
    wallZ(M.wand,R.z0,R.z1,R.x0,0,up+R.h,[[-87.3,-85.1,up+2.2]]);
    for(const [a,b,x,z] of [[R.x0,R.x1,null,R.z1],[R.x0,R.x1,null,R.z0]])box(M.schw,a,b,up,up+.1,z-.02,z+.02);box(M.schw,R.x1-.02,R.x1+.02,up,up+.1,R.z0,R.z1);
    // Treppe an der Nordwand, steigt nach Westen; Stufen dunkelbraun mit rot-weißen Markierungen
    const n=14,x0=-272.5,x1=-278.6,w=2.4,rise=2.6/n;for(let i=0;i<n;i++){const xa=x0+(x1-x0)*i/n,xb=x0+(x1-x0)*(i+1)/n;box(lit({color:C(0x4a3a30)}),Math.min(xa,xb),Math.max(xa,xb),up,up+rise*(i+1),R.z0+.05,R.z0+w);box(M.rot,(xa+xb)/2-.08,(xa+xb)/2+.08,up+rise*(i+1),up+rise*(i+1)+.005,R.z0+1.1,R.z0+1.3)}
    // Geländer: schwarze Stäbe, roter Handlauf, Wandhandlauf
    for(let i=0;i<=n;i+=1){const x=x0+(x1-x0)*i/n;box(M.schw,x-.02,x+.02,up+rise*i,up+rise*i+.95,R.z0+w-.04,R.z0+w)}
    {const s=siR(x0,R.z0+w),e=siR(x1,R.z0+w),L=Math.hypot(e[0]-s[0],e[1]-s[1]),hr=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(L,2.6),.07,.07),M.rot);hr.position.set((s[0]+e[0])/2,B0+up+1.3+1.0,(s[1]+e[1])/2);hr.rotation.order="YXZ";hr.rotation.y=-A+Math.PI;hr.rotation.z=-Math.atan2(2.6,L);G.add(hr)}
    box(M.rot,x1,x0,up+1.1,up+1.15,R.z0+.06,R.z0+.1);
    // Fenster oben am Treppenabsatz (Westwand), blaue Türen (Südwand), Hakenleiste
    box(M.out,R.x0+.04,R.x0+.06,up+2.4,up+3.5,-89.4,-88.2);box(lit({color:C(0x9a6a3a)}),R.x0+.06,R.x0+.12,up+2.35,up+3.55,-89.45,-88.15);
    box(M.blau,-276.5,-275.5,up,up+2.1,R.z1-.07,R.z1-.03);box(M.blau,-270.6,-269.6,up,up+2.1,R.z1-.07,R.z1-.03);box(lit({color:C(0xd8c39a)}),-275,-271,up+1.6,up+1.66,R.z1-.08,R.z1-.04);
    // Klassenraumtür in der Westwand (blau, offen)
    box(M.blau,R.x0+.06,R.x0+.1,up,up+2.15,-85.05,-84.05);box(M.weiss,R.x0+.06,R.x0+.09,up+1.5,up+1.8,-83.7,-83.3)}
  /* ---- Klassenraum (Fotos vom 30.11.) ----
     Südwand: drei Rundbogenfenster mit Holzrahmen in tiefen Laibungen, senfgelbe Vorhänge dazwischen, Heizkörper darunter.
     Westwand: Tafelanlage mit großem Bildschirm oben und grüner Kreidetafel davor. Lehrertisch mit PC und Schubladenturm am Fenster.
     Einzeltische (helles Holz, schwarze/blaue Gestelle), Stühle hochgestellt. Ostseite: Nebenraum hinter einer Wand mit Holztür
     und zwei Innenfenstern (graue Rahmen); dort Fliesenspiegel mit Waschbecken, Schubladenturm, iPad-Wagen, Regal, Fenster mit
     blau-gelb gestreiftem Vorhang. Boden: heller Linoleum, Decke: Rasterdecke mit Lichtpaneelen. */
  {const R=SI.rooms[3],NR=SI.rooms[4],H=up+R.h,RX=-286,RZ=-84;
    const o2=siR(-270,-94),zs=Math.sign((o2[0]-o[0])*(-Math.sin(A))+(o2[1]-o[1])*Math.cos(A))||1;
    const L=(c,e=.25)=>{const m=lit({color:C(c)});m.emissiveIntensity=e;return m};
    const LT=(t,e=.2,k=1)=>{const m=lit({map:t});m.emissiveIntensity=e;m.color.setScalar(k);return m};
    const MB=new Map(),mbox=(m,x0,x1,y0,y1,z0,z1)=>{let g=new THREE.BoxGeometry(Math.max(.01,x1-x0),Math.max(.01,y1-y0),Math.max(.01,z1-z0));if(m.map){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(x1-x0,z1-z0)/2,uv.getY(i)*(y1-y0)/2)}g=g.toNonIndexed();g.translate((x0+x1)/2-RX,(y0+y1)/2,zs*((z0+z1)/2-RZ));if(!MB.has(m))MB.set(m,[]);MB.get(m).push(g)};
    const mflush=()=>{for(const [m,gs] of MB){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),Nn=new Float32Array(n*3),U=new Float32Array(n*2);let k=0;
      for(const g of gs){P.set(g.attributes.position.array,k*3);Nn.set(g.attributes.normal.array,k*3);U.set(g.attributes.uv.array,k*2);k+=g.attributes.position.count;g.dispose()}
      const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(P,3));geo.setAttribute("normal",new THREE.BufferAttribute(Nn,3));geo.setAttribute("uv",new THREE.BufferAttribute(U,2));geo.computeBoundingSphere();put(geo,m,RX,0,RZ)}MB.clear()};
    const tx={
      lino:T(256,256,(g,w,h)=>{g.fillStyle="#c3b698";g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=["rgba(120,105,80,.16)","rgba(255,250,235,.14)","rgba(90,80,60,.10)"][i%3];g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}g.strokeStyle="rgba(80,70,50,.12)";g.strokeRect(.5,.5,w-1,h-1)}),
      vorhang:T(64,256,(g,w,h)=>{for(let x=0;x<w;x++){const k=.72+.28*Math.sin(x/w*Math.PI*2*3);g.fillStyle=`rgb(${Math.round(205*k)},${Math.round(160*k)},${Math.round(40*k)})`;g.fillRect(x,0,1,h)}}),
      streifen:T(64,256,(g,w,h)=>{for(let y=0;y<h;y+=32){g.fillStyle=(y/32)%2?"#e3bd48":"#4d6a90";g.fillRect(0,y,w,32)}for(let x=0;x<w;x++){g.fillStyle=`rgba(0,0,0,${(.14+.14*Math.sin(x/w*Math.PI*6)).toFixed(3)})`;g.fillRect(x,0,1,h)}}),
      heiz:T(128,64,(g,w,h)=>{g.fillStyle="#ecebe6";g.fillRect(0,0,w,h);g.fillStyle="#b9b8b2";for(let x=0;x<w;x+=8)g.fillRect(x,0,2,h)}),
      fliese:T(128,128,(g,w,h)=>{g.fillStyle="#f3f3ef";g.fillRect(0,0,w,h);g.fillStyle="#a9aaa5";const s=w/13;for(let i=0;i<=13;i++){g.fillRect(i*s,0,1.2,h);g.fillRect(0,i*s,w,1.2)}}),
      kreide:T(256,128,(g,w,h)=>{g.fillStyle="#3f6b5e";g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.strokeStyle=`rgba(235,245,240,${(.03+Math.random()*.06).toFixed(3)})`;g.lineWidth=4+Math.random()*10;g.beginPath();const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.bezierCurveTo(x+40,y-30,x+60,y+40,x+Math.random()*120-60,y+Math.random()*60);g.stroke()}}),
      aussen:T(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#d9e1e8");gr.addColorStop(.6,"#eceeec");g.fillStyle=gr;g.fillRect(0,0,w,h);const hz=h*.68;
        for(const [x,ww,hh,c] of [[0,92,120,"#9b5a4a"],[84,70,96,"#cbc5bd"],[150,110,132,"#a6604c"]]){g.fillStyle=c;g.fillRect(x,hz-hh,ww,hh);g.fillStyle="#5f5b58";for(let yy=hz-hh+12;yy<hz-14;yy+=26)for(let xx=x+8;xx<x+ww-12;xx+=22)g.fillRect(xx,yy,10,14)}
        g.fillStyle="#5c4a3a";g.fillRect(40,50,8,hz-50);g.fillRect(200,40,7,hz-40);for(let i=0;i<46;i++){g.fillStyle=["rgba(95,110,60,.55)","rgba(170,145,60,.5)","rgba(70,85,50,.5)"][i%3];g.beginPath();g.arc(Math.random()*w,20+Math.random()*120,10+Math.random()*22,0,7);g.fill()}
        g.fillStyle="#7d8f52";g.fillRect(0,hz,w,h-hz);g.strokeStyle="#1c1c1c";g.lineWidth=2;for(let x=0;x<w;x+=10){g.beginPath();g.moveTo(x,h*.78);g.lineTo(x,h*.95);g.stroke()}g.fillStyle="#1c1c1c";g.fillRect(0,h*.8,w,3);g.fillRect(0,h*.93,w,3)})};
    const K={lino:LT(tx.lino,.12,.82),vorhang:LT(tx.vorhang,.2),streifen:LT(tx.streifen,.2),heiz:LT(tx.heiz,.22,.9),fliese:LT(tx.fliese,.22,.9),kreide:LT(tx.kreide,.15),
      aussen:new THREE.MeshBasicMaterial({map:tx.aussen,color:new THREE.Color(.92,.92,.92)}),
      rahmen:L(0x8a5a2b),stein:L(0x2b2b2d,.1),platte:L(0xd8b682),sitz:L(0xc98c45),schw:L(0x1f2023,.1),navy:L(0x24306b,.15),alu:L(0x9a9ea3),grau:L(0x8f9499),
      monitor:L(0x111214,.05),schub:L(0xd4d8db,.2),blau:L(0x1f4fb0),hell:L(0xc89a62),tuer:L(0xc58a52),weissK:L(0xf1f1ee,.3),wagen:L(0xc9ccd0),wagenD:L(0x55585c,.1),buch:[L(0xb8432f),L(0x2f6db0),L(0xe0b23a),L(0x3d8a4a)]};
    floor(K.lino,R.x0,R.x1,R.z0,R.z1,up+.005);ceil(M.decke,R.x0,R.x1,R.z0,R.z1,H);
    // Lichtpaneele in der Rasterdecke
    for(const x of [-290.6,-287,-283.6])for(const z of [-86.9,-81.8])box(M.leuchte,x-.62,x+.62,H-.03,H-.01,z-.31,z+.31);box(M.leuchte,-281.2,-280,H-.03,H-.01,-81.6,-81);
    // Wände: Nord, West (Tafel), Trennwand zum Nebenraum mit Tür und Innenfenstern
    const wallO=(ax,m,s0,s1,c0,c1,y0,y1,ops=[])=>{const B=(a,b,ya,yb,mm,e=0)=>ax==="x"?box(mm,a,b,ya,yb,c0-e,c1+e):box(mm,c0-e,c1+e,ya,yb,a,b);const S=(a,b)=>sock(m,y1,a,b,(p,q,sm)=>B(a,b,p,q,sm,.015));
      let a=s0;for(const [h0,h1,bo,tp] of ops.sort((p,q)=>p[0]-q[0])){if(h0>a){B(a,h0,y0,y1,m);S(a,h0)}if(bo>y0){B(h0,h1,y0,bo,m);if(bo>up+.3)S(h0,h1)}if(tp<y1)B(h0,h1,tp,y1,m);a=h1}if(a<s1){B(a,s1,y0,y1,m);S(a,s1)}};
    wallX(M.wandK,R.x0,R.x1,R.z0,0,H);wallZ(M.wandK,R.z0,R.z1,R.x0,0,H);
    const PX=NR.x0,dz0=-84.0,dz1=-82.9,IW=[[-82.3,-80.7],[-80.2,-78.6]];
    wallO("z",M.wandK,NR.z0,NR.z1,PX-t/2,PX+t/2,0,H,[[dz0,dz1,up,up+2.05],...IW.map(([a,b])=>[a,b,up+1.0,up+2.0])]);
    wallX(M.wandK,NR.x0,NR.x1,NR.z0,0,H);box(M.wandK,R.x1-t/2,R.x1+t/2,0,H,-80,R.z1);
    for(const [a,b] of IW){for(const x of [PX-t/2-.03,PX+t/2+.03]){box(K.grau,x-.03,x+.03,up+.96,up+1.04,a-.04,b+.04);box(K.grau,x-.03,x+.03,up+1.96,up+2.04,a-.04,b+.04);box(K.grau,x-.03,x+.03,up+.96,up+2.04,a-.04,a+.04);box(K.grau,x-.03,x+.03,up+.96,up+2.04,b-.04,b+.04)}box(M.glas,PX-.01,PX+.01,up+1.0,up+2.0,a,b)}
    for(const x of [PX-t/2-.03,PX+t/2+.03]){box(K.grau,x-.03,x+.03,up,up+2.1,dz0-.06,dz0);box(K.grau,x-.03,x+.03,up,up+2.1,dz1,dz1+.06);box(K.grau,x-.03,x+.03,up+2.04,up+2.1,dz0-.06,dz1+.06)}
    box(K.tuer,PX+t/2,PX+t/2+1.0,up,up+2.0,dz0+.01,dz0+.05);box(K.alu,PX+t/2+.85,PX+t/2+.9,up+1.0,up+1.04,dz0+.05,dz0+.12);
    // Südwand: dicke Außenwand mit Rundbogenfenstern
    const ZA=R.z1-.45,ZB=R.z1+.08,sill=up+.85,spr=up+2.45,top=up+2.95,WIN=[[-291.55,-289.65],[-288.55,-286.65],[-285.55,-283.65],[-281.35,-279.85]];
    wallO("x",M.wandK,R.x0,R.x1,ZA,ZB,0,H,WIN.map(([a,b])=>[a,b,sill,top]));
    const arch=(a,b,s,tp,n=14)=>{const w=b-a,r=tp-s,Rr=(w*w/4+r*r)/(2*r),cx=(a+b)/2,p=[];for(let i=0;i<=n;i++){const x=a+w*i/n;p.push([x,s+Math.sqrt(Math.max(0,Rr*Rr-(x-cx)**2))-(Rr-r)])}return p};
    const outline=(P,a,b,y0,s,tp,cx)=>{P.moveTo(a-cx,y0);P.lineTo(b-cx,y0);for(const [x,y] of arch(a,b,s,tp).reverse())P.lineTo(x-cx,y);P.lineTo(a-cx,y0);return P};
    const ext=(sh,d)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:4});g.translate(0,0,-d/2);return g};
    const zc=(ZA+ZB)/2,zF=R.z1-.02;
    for(const [a,b] of WIN){const cx=(a+b)/2;
      {const sh=new THREE.Shape();sh.moveTo(a-cx,top+.002);sh.lineTo(b-cx,top+.002);for(const [x,y] of arch(a,b,spr,top).reverse())sh.lineTo(x-cx,y);sh.lineTo(a-cx,top+.002);put(ext(sh,ZB-ZA),M.wandK,cx,0,zc)}
      {const sh=outline(new THREE.Shape(),a,b,sill,spr,top,cx);sh.holes.push(outline(new THREE.Path(),a+.07,b-.07,sill+.07,spr,top-.07,cx));put(ext(sh,.1),K.rahmen,cx,0,zF)}
      {const sh=outline(new THREE.Shape(),a,b,sill,spr,top,cx),g=new THREE.ShapeGeometry(sh,4),uv=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(pp.getX(i)+(b-a)/2)/(b-a),(pp.getY(i)-sill)/(top-sill));
        const v=put(g,K.aussen,cx,0,R.z1+.35);v.material.side=THREE.DoubleSide;const gl=put(new THREE.ShapeGeometry(sh,4),M.glas,cx,0,zF);gl.material.side=THREE.DoubleSide}
      box(K.rahmen,a,b,spr-.04,spr+.04,zF-.05,zF+.05);box(K.rahmen,a,b,sill+.42,sill+.48,zF-.05,zF+.05);box(K.rahmen,cx-.05,cx+.05,sill+.45,spr,zF-.05,zF+.05);
      for(const x of [a+.06,cx-.07,cx+.07,b-.06])box(K.rahmen,x-.025,x+.025,sill+.45,spr,zF-.06,zF+.04);for(const x of [cx-.11,cx+.11])box(M.weiss,x-.015,x+.015,sill+1.0,sill+1.14,zF-.1,zF-.06);
      box(K.stein,a-.06,b+.06,sill-.04,sill,ZA-.08,zF);box(K.heiz,a+.12,b-.12,up+.12,up+.74,ZA-.16,ZA-.04);box(K.alu,a+.12,a+.16,up,up+.12,ZA-.12,ZA-.08);box(K.alu,b-.16,b-.12,up,up+.12,ZA-.12,ZA-.08)}
    // Vorhänge
    box(K.alu,R.x0+.1,PX-.1,H-.1,H-.07,ZA-.24,ZA-.2);for(const [a,b] of [[-289.5,-288.7],[-286.5,-285.7]])box(K.vorhang,a,b,up+.82,H-.08,ZA-.3,ZA-.16);
    box(K.alu,PX+.1,R.x1-.1,H-.1,H-.07,ZA-.24,ZA-.2);box(K.streifen,-281.95,-281.4,up+.82,H-.08,ZA-.3,ZA-.16);
    // Tafelanlage (Westwand): Schienen, Bildschirm, grüne Kreidetafel
    const TX=R.x0+t/2;for(const z of [-87.55,-82.65])box(K.alu,TX,TX+.08,up,H-.05,z-.05,z+.05);
    box(K.alu,TX+.02,TX+.1,up+1.35,up+2.8,-87.35,-82.85);box(L(0x2c3036,.08),TX+.1,TX+.13,up+1.4,up+2.75,-87.3,-82.9);
    box(K.kreide,TX+.15,TX+.19,up+.3,up+1.55,-87.3,-82.9);box(K.alu,TX+.13,TX+.21,up+1.55,up+1.6,-87.35,-82.85);box(K.alu,TX+.13,TX+.33,up+.27,up+.3,-87.35,-82.85);
    box(M.weiss,TX+.01,TX+.03,up+1.0,up+1.7,-81.6,-81.1);
    // Lehrertisch mit PC, Schubladenturm
    {const x0=-291.4,x1=-290.0,z0=ZA-.85,z1=ZA-.15;mbox(K.platte,x0,x1,up+.72,up+.75,z0,z1);for(const x of [x0+.04,x1-.08])for(const z of [z0+.04,z1-.08])mbox(K.schw,x,x+.04,up,up+.72,z,z+.04);
      mbox(K.monitor,-290.95,-290.4,up+.86,up+1.2,z1-.2,z1-.17);mbox(K.monitor,-290.72,-290.64,up+.75,up+.86,z1-.22,z1-.15);mbox(K.monitor,-291.3,-291.1,up+.75,up+.95,z0+.1,z0+.5);mbox(K.weissK,-290.6,-290.25,up+.75,up+.9,z0+.1,z0+.35)}
    {const x0=R.x0+t/2+.05,x1=x0+.42,z0=-80.4,z1=-79.85;mbox(K.schw,x0,x1,up,up+1.12,z0,z1);for(let i=0;i<9;i++)mbox(K.schub,x1,x1+.01,up+.06+i*.115,up+.15+i*.115,z0+.03,z1-.03);mbox(K.weissK,x0+.05,x1-.05,up+1.12,up+1.32,z0+.08,z1-.08)}
    // Einzeltische, Stühle hochgestellt
    const desk=(x0,z0,fr)=>{const x1=x0+.5,z1=z0+.7,zc=(z0+z1)/2;mbox(K.platte,x0,x1,up+.72,up+.75,z0,z1);
      for(const z of [z0+.04,z1-.07]){mbox(fr,x0+.23,x0+.27,up,up+.72,z,z+.03);mbox(fr,x0,x1,up,up+.04,z,z+.03)}mbox(fr,x0+.23,x0+.27,up+.62,up+.66,z0,z1);
      mbox(K.sitz,x0+.08,x1,up+.75,up+.79,zc-.2,zc+.2);mbox(K.sitz,x1,x1+.03,up+.36,up+.68,zc-.2,zc+.2);for(const z of [zc-.17,zc+.15])mbox(fr,x1-.01,x1+.02,up+.36,up+.79,z,z+.02);
      for(const x of [x0+.1,x1-.04])for(const z of [zc-.18,zc+.16])mbox(fr,x,x+.025,up+.79,up+1.2,z,z+.025);for(const z of [zc-.18,zc+.16])mbox(fr,x0+.1,x1-.015,up+1.18,up+1.21,z,z+.025)};
    let di=0;for(const x of [-289.5,-287.4,-285.3])for(const z of [-89.1,-88.4,-86.9,-86.2,-82.9,-82.2,-80.7,-80.0])desk(x,z,(di++%3===1)?K.navy:K.schw);
    // Garderobenschrank, Dienste-Tafel
    mbox(K.hell,-281.7,-280.3,up,up+2.0,R.z0+.06,R.z0+.62);mbox(K.schw,-281.01,-280.99,up+.05,up+1.95,R.z0+.62,R.z0+.63);mbox(K.alu,-281.12,-281.08,up+1.0,up+1.15,R.z0+.62,R.z0+.66);
    mbox(K.weissK,-284.7,-283.5,up+.9,up+2.1,R.z0+.06,R.z0+.08);for(let i=0;i<3;i++)mbox(K.buch[i],-284.5,-283.7,up+1.1+i*.35,up+1.35+i*.35,R.z0+.08,R.z0+.09);
    // ---- Nebenraum ----
    const EX=R.x1-t/2;
    mbox(K.fliese,EX-.02,EX,up+.1,up+1.12,-84.45,-80.6);mbox(K.fliese,EX-.02,EX,up+1.25,up+1.85,-84.45,-81.6);mbox(K.weissK,EX-.08,EX,up+1.12,up+1.25,-84.5,-80.3);mbox(K.alu,EX-.02,EX,up,up+.1,NR.z0,NR.z1);
    mbox(K.weissK,EX-.42,EX-.02,up+.74,up+.88,-84.4,-83.95);
    mbox(K.schw,EX-.44,EX-.02,up,up+1.05,-83.55,-82.85);for(let i=0;i<9;i++)mbox(K.schub,EX-.45,EX-.44,up+.05+i*.11,up+.13+i*.11,-83.5,-82.9);mbox(K.blau,EX-.42,EX-.08,up+1.05,up+1.2,-83.5,-83.05);
    mbox(K.wagen,EX-.62,EX-.04,up+.12,up+1.0,-82.55,-81.65);mbox(K.wagenD,EX-.64,EX-.02,up+1.0,up+1.06,-82.57,-81.63);for(const z of [-82.45,-81.75])for(const x of [EX-.56,EX-.12])mbox(K.schw,x-.04,x+.04,up,up+.12,z-.04,z+.04);
    {const x0=EX-.36,z0=-81.35,z1=-79.55;for(const z of [z0,z1-.03])mbox(K.hell,x0,EX,up,up+1.75,z,z+.03);mbox(K.hell,EX-.03,EX,up,up+1.75,z0,z1);for(let i=0;i<5;i++){const y=up+.05+i*.42;mbox(K.hell,x0,EX,y,y+.025,z0,z1);if(i<4)for(let k=0;k<5;k++){const za=z0+.1+k*.33;mbox(K.buch[(i+k)%4],x0+.05,EX-.05,y+.025,y+.12+((i*3+k)%3)*.07,za,za+.22)}}}
    for(const z of [-81.0,-79.9])desk(PX+t/2+.02,z,K.navy);
    mflush()}

  G.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=true}});scene.add(G);SI.G=G;siGrid()}
/* Kollision im Inneren: Räume frei, Wände fest, Durchgänge offen */
function siGrid(){const rs=SI.rooms,X0=Math.min(...rs.map(r=>r.x0))-1,X1=Math.max(...rs.map(r=>r.x1))+1,Z0=Math.min(...rs.map(r=>r.z0))-1,Z1=Math.max(...rs.map(r=>r.z1))+1;
  const cells=new Set();for(let x=X0;x<=X1;x+=.25)for(let z=Z0;z<=Z1;z+=.25){const p=siR(x,z),i=gi(p[0],p[1]);if(i<0||cells.has(i))continue;cells.add(i);
    const [cx,cz]=siL(Math.floor(p[0])+.5,Math.floor(p[1])+.5);const inR=rs.some(r=>cx>r.x0+.3&&cx<r.x1-.3&&cz>r.z0+.3&&cz<r.z1-.3)||SI.gaps.some(g=>cx>g.x0&&cx<g.x1&&cz>g.z0&&cz<g.z1)||(cx>-274+.3&&cx<-268-.3&&cz>-101.8&&cz<-99.8);
    const stair=cx>-278.8&&cx<-272.3&&cz>-90&&cz<-87.3;const inW=(cx>-282.75&&cx<-281.65&&cz>-84.9&&cz<-77.7&&!(cz>-84.0&&cz<-82.5))||(cz>-85.15&&cz<-84.05&&cx>-282.75&&cx<-278.7);SI.free=SI.free||new Set();if(inR&&!stair&&!inW){SI.free.add(i)}}
  SI.cells=[...SI.free].map(i=>[i,solid[i],hgt[i]])}
function siSetInside(on){if(!SI.G)return;SI.G.visible=on;for(const m of SI.ext||[])m.visible=!on;for(const [i,s,h] of SI.cells||[]){solid[i]=on?0:s;hgt[i]=on?0:h}}
const siInside=()=>!!(SI.G&&SI.G.visible);
function siTeleport(inside){fade(()=>{siSetInside(inside);const o=siR(-270,-95),e1=siR(-270,-96),aN=Math.atan2(e1[1]-o[1],e1[0]-o[0]);
  const p=inside?siR(...SI.inV):siR(...SI.door);car.x=p[0];car.y=p[1];car.a=inside?aN+Math.PI:aN;car.v=0;car.alt=inside?siFloor(car.x,car.y):0;camYaw=car.a;camPos.set(car.x-Math.cos(car.a)*2.5,car.alt+2,car.y-Math.sin(car.a)*2.5);
  if(inside)toast("🏫 GHS Dohr","Die Stufen hoch, den Flur geradeaus, durch die Glastür und rechts um die Ecke in den Klassenraum.","#ffc933")})}
{const base=interactables;interactables=function(VH){const L=base(VH);if(VH.id!=="walk"||!SI.G)return L;
  if(siInside()){const d=siR(-270.8,-105.4);L.push({x:d[0],y:d[1],r:1.6,label:"🚪 Schule verlassen",act:()=>siTeleport(false)});
    const t=siR(-292.4,-84.5);L.push({x:t[0],y:t[1],r:2.2,label:"📐 Aufgabe an der Tafel",act:siTafel})}
  else{const d=siR(...SI.door);L.push({x:d[0],y:d[1],r:2.4,label:"🏫 Schule betreten",act:()=>siTeleport(true)})}return L}}
function siTafel(){const ids=["f_len","f_foot","b_rope","e_tv","p_kite","r_check","k_raum","k_kiste"].filter(id=>AUFG.some(a=>a.id===id));if(typeof lnMkTask!=="function")return;
  const t=lnMkTask(pick(ids),AU.diff(),{tag:"🏫 Klassenraum · Tafelaufgabe",deliver:"Weiter",ch:true});if(t)showTask(t)}
/* Höhe (Stufen, Flurebene), Kamera im Raum halten */
{const base=update;update=function(dt){base(dt);if(!siInside())return;const VH=V();if(VH.id!=="walk"){siTeleport(false);return}
  if(!siRoomAt(car.x,car.y,.6)){siTeleport(false);return}car.alt=siFloor(car.x,car.y)}}
{const base=render3D;render3D=function(dt,now){if(siInside()&&V().id==="walk")car.alt=siFloor(car.x,car.y);return base(dt,now)}}
{const base=updateCamera;updateCamera=function(dt,VH){base(dt,VH);if(!siInside())return;const R=siRoomAt(car.x,car.y,0)||siRoomAt(car.x,car.y,.3);if(!R)return;
  const p=camera.position,[lx,lz]=siL(p.x,p.z),cl=(v,a,b)=>Math.min(b,Math.max(a,v));let nx=cl(lx,R.x0+.25,R.x1-.25),nz=cl(lz,R.z0+.25,R.z1-.25);if(R.id==="klasse"&&nx>-282.4&&nz>-84.8){const [cx]=siL(car.x,car.y);if(cx<-282.2)nx=-282.4;else nz=-84.8}if(R.id==="klasse")nz=Math.min(nz,-78.7);const top=BASE_Y+(R.id==="wind"?2.5:SI.up+R.h-.25),ny=Math.min(p.y,top);
  if(nx!==lx||nz!==lz||ny!==p.y){const r=siR(nx,nz);p.set(r[0],ny,r[1]);camera.lookAt(car.x,car.alt+1.3,car.y)}}}
{const base=kitInit;kitInit=async function(){await base.apply(this,arguments);try{siBuild()}catch(e){console.warn("Schule innen",e)}}}

/* Außenhülle der Schule merken (wird drinnen ausgeblendet, sonst stehen ihre Wände im Raum) */
{const base=buildSchool;buildSchool=function(){const before=new Set(scene.children);const r=base.apply(this,arguments);SI.ext=scene.children.filter(o=>!before.has(o)&&o.name!=="sporthalle"&&o.name!=="schule_innen");return r}}
