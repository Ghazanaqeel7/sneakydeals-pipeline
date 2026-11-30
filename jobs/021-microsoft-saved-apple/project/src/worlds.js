import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, signTex, facade, tower, lampPost, crate, ground, sidewalk, arrow, cloud, paintTex, ink} from './kit.js';
import {character} from './char.js';
import {wordT} from './camera.js';
import {dressStreet, dressPlaza} from './dress.js';
import * as P from './props.js';

export const LOC = {apple: 0, hall: 300, ms: 600, city: 900};

// smooth 0..1 between a and b (seconds)
export const ease = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

function street(ox, {lit = false, seed = 1} = {}) {
  const g = new THREE.Group();
  g.add(ground(260, 200, lit ? '#3b3a48' : '#9c958a', {x: ox, z: -30, seed: seed + 2, repeat: 20}));
  // road stripe
  const road = new THREE.Mesh(new THREE.BoxGeometry(260, 0.05, 9), toon(lit ? '#34303e' : '#6e6670'));
  road.position.set(ox, 0.03, 12); g.add(road);
  for (let i = 0; i < 8; i++) g.add(box(0.7, 0.06, 7.6, '#efe7d2', {x: ox - 15.5 + (i % 4) * 1.1 + (i < 4 ? 0 : 31), y: 0.07, z: 12, edges: false, thick: 0.001}));
  for (let i = -12; i < 12; i++) g.add(box(3, 0.06, 0.35, '#e8d28a', {x: ox + i * 10, y: 0.08, z: 12, edges: false, thick: 0.001}));
  g.add(sidewalk(260, {x: ox, z: 5.5, w: 4}));
  g.add(sidewalk(260, {x: ox, z: 18.5, w: 4}));
  // low buildings along the street (both sides of the plaza)
  const cols = ['#c98f6b', '#b8775e', '#d1a47a', '#a86f5c', '#c4a27c', '#9e7b66'];
  const r = rng(seed);
  for (let i = 0; i < 7; i++) {
    for (const side of [-1, 1]) {
      const w = 9 + r() * 3, h = 9 + r() * 10;
      const f = facade({w, h, color: cols[(i + (side > 0 ? 2 : 0)) % cols.length], cols: 3, rows: Math.floor(h / 3.6), seed: seed + i * 7 + side, lit, interior: lit ? '#ffcf7d' : '#3b2b33'});
      f.position.set(ox + side * (18 + i * 12.5), 0, 3);
      g.add(f);
      // side wall + roof to give depth
      g.add(box(w, h, 8, '#8f6c5e', {x: ox + side * (18 + i * 12.5), y: h / 2, z: -1.4, thick: 0.04}));
    }
  }
  // far side of the street
  for (let i = -6; i < 7; i++) {
    const w = 10 + r() * 3, h = 8 + r() * 9;
    const f = facade({w, h, color: cols[(i + 9) % cols.length], cols: 3, rows: Math.floor(h / 3.6), seed: seed + 100 + i, lit, interior: lit ? '#ffcf7d' : '#3b2b33'});
    f.position.set(ox + i * 13, 0, 22); f.rotation.y = Math.PI; g.add(f);
    g.add(box(w, h, 8, '#8f6c5e', {x: ox + i * 13, y: h / 2, z: 26.4, thick: 0.04}));
  }
  // lamp posts
  for (let i = -5; i <= 5; i++) g.add(lampPost(ox + i * 11 + 4, 6.8, 5.5));
  // distant skyline blocks behind the tower
  for (let i = 0; i < 14; i++) {
    const h = 25 + r() * 45, w = 10 + r() * 10;
    g.add(box(w, h, 10, lit ? '#3a3658' : '#b9c3c9', {x: ox - 90 + i * 14 + r() * 4, y: h / 2, z: -80 - r() * 30, thick: 0.08}));
  }
  return g;
}

function sparks(seed, count = 120) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({color: '#ffcc55', size: 1.1, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
  const pts = new THREE.Points(geo, mat);
  const r = rng(seed);
  const seeds = Array.from({length: count}, () => [r(), r(), r(), r()]);
  pts.userData.update = (t, origins, on = 1) => {
    mat.opacity = on;
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = seeds[i];
      const o = origins[i % origins.length];
      const life = (t * (1.2 + a) + d) % 1;
      pos[i * 3] = o[0] + (b - 0.5) * 3 * life;
      pos[i * 3 + 1] = o[1] + (0.6 - life * 1.6) * 1.8 * c;
      pos[i * 3 + 2] = o[2] + life * 1.5 * a;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

function room(ox, {w = 14, h = 5, d = 10, wall = '#efe0c4', floor = '#a7764e', seed = 4} = {}) {
  const g = new THREE.Group();
  const wt = paintTex(wall, {seed, stains: 14}); wt.repeat.set(2, 1);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon('#ffffff', wt, {side: THREE.BackSide}));
  walls.position.set(ox, h / 2, 0); walls.receiveShadow = true; g.add(walls);
  const ft = paintTex(floor, {seed: seed + 1, stripes: (gg, W, H) => { gg.strokeStyle = 'rgba(60,30,15,0.35)'; gg.lineWidth = 2; for (let i = 0; i < 10; i++) { gg.beginPath(); gg.moveTo(0, i * H / 10); gg.lineTo(W, i * H / 10); gg.stroke(); } }});
  ft.repeat.set(3, 2);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.1, d - 0.02), toon('#ffffff', ft)); fl.position.set(ox, 0.0, 0); fl.receiveShadow = true; g.add(fl);
  // skirting + ceiling beam for depth
  g.add(box(w, 0.25, 0.15, '#6b4a36', {x: ox, y: 0.12, z: -d / 2 + 0.1, thick: 0.01}));
  return g;
}

export function buildWorld() {
  const W = new THREE.Group();
  const chars = [];
  const wallSign = (txt, w, h, x, y, z, o = {}) => { const s = sign(txt, w, h, {w: 80 * w * 4, h: 80 * h * 4, font: `bold ${Math.round(h * 80 * 4 * (o.sub ? 0.36 : 0.52))}px Arial, sans-serif`, ...o}); s.position.set(x, y, z); W.add(s); return s; };
  const person = (o, x, z, extra = {}) => { const c = character(o); c.position.set(x, 0.05, z); W.add(c); chars.push(c); return c; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, c, g, redraw: (d) => { d(g, w, h); t.needsUpdate = true; }}; };
  const screenBox = (w, h, tx) => { const m = box(w, h, 0.14, '#ffffff', {thick: 0.03}); m.material = [toon('#2a2a30'), toon('#2a2a30'), toon('#2a2a30'), toon('#2a2a30'), new THREE.MeshBasicMaterial({map: tx}), toon('#2a2a30')]; return m; };
  const deskSet = (x, z, ry = 0, c = '#8a5a3b') => { const d = P.desk(2.4, c); d.position.set(x, 0.05, z); d.rotation.y = ry; W.add(d); W.add(P.at(P.papers(6, Math.abs(x) % 9 + 1), x - 0.4, 1.08, z), P.at(P.mug('#e0533d'), x + 0.7, 1.08, z + 0.2), P.at(P.deskLamp(), x + 0.9, 1.08, z - 0.2)); };
  const ceilingLamps = (O) => { for (const x of [O - 3, O + 3]) { W.add(cyl(0.02, 0.02, 0.8, '#2b2b2e', {x, y: 5.1, z: -1})); W.add(cyl(0.15, 0.45, 0.35, '#2f5d62', {x, y: 4.6, z: -1, seg: 14})); } };

  // ======== APPLE OFFICE 1997 ========
  const A = LOC.apple;
  W.add(room(A, {w: 18, h: 5.5, d: 11, wall: '#cfe3e6', floor: '#9b7048', seed: 8}));
  ceilingLamps(A);
  wallSign('APPLE', 3.2, 1.0, A - 3.5, 4.2, -5.35, {bg: '#f4ead4'});
  const chartT = tex(640, 400, (g, w, h) => { g.fillStyle = '#f7f0de'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a3b'; g.lineWidth = 20; g.strokeRect(0, 0, w, h); g.fillStyle = INK; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('MAC SALES', w / 2, 70); g.strokeStyle = '#d4392d'; g.lineWidth = 14; g.beginPath(); g.moveTo(80, 130); g.lineTo(200, 170); g.lineTo(320, 200); g.lineTo(440, 280); g.lineTo(560, 350); g.stroke(); g.fillStyle = '#d4392d'; g.beginPath(); g.moveTo(590, 360); g.lineTo(520, 355); g.lineTo(560, 300); g.fill(); });
  const chart = screenBox(4.6, 2.9, chartT.t); chart.position.set(A + 3.0, 2.9, -5.35); W.add(chart);
  deskSet(A - 1.2, -1.6); W.add(P.at(P.chair(), A - 1.2, 0.05, -2.7, 0));
  const phone = P.phone(); phone.position.set(A - 0.5, 1.08, -1.4); W.add(phone);
  W.add(P.at(P.wallClock(), A + 7, 4.4, -5.4), P.at(P.bookshelf(4), A - 7, 0.05, -5.15), P.at(P.bookshelf(5), A - 0.5, 0.05, -5.15), P.at(P.filingCabinet(), A + 7.2, 0.05, -4.9), P.at(P.rug(7, 4), A, 0.05, 0.5));
  for (const [x, z] of [[A - 5.6, 3.0], [A + 7.6, 3.2]]) { const pl = new THREE.Group(); pl.add(cyl(0.35, 0.28, 0.7, '#b35a3a', {y: 0.35})); for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), toon('#4f8a4a')); l.position.set(Math.cos(i) * 0.3, 0.9 + (i % 3) * 0.25, Math.sin(i) * 0.3); pl.add(l); } pl.position.set(x, 0.05, z); W.add(pl); }
  deskSet(A + 6.2, -2.4, 0, '#7a4f33');
  const jobs = person({palette: 'navy', hat: 'none', glasses: true, seed: 11}, A - 1.2, -0.2);
  person({palette: 'teal', hat: 'none', seed: 12}, A + 3.4, 0.6);
  person({palette: 'pink', hat: 'none', glasses: true, seed: 13}, A + 5.0, -0.8);
  person({palette: 'mustard', hat: 'none', seed: 14}, A + 1.2, 1.4);
  W.add(box(0.5, 0.35, 0.4, '#e6e1d4', {x: A - 2.0, y: 1.2, z: -1.7})); // old beige computer
  W.add(box(0.42, 0.3, 0.05, '#2a3a4a', {x: A - 2.0, y: 1.25, z: -1.48, edges: false}));

  // ======== MACWORLD BOSTON HALL ========
  const H = LOC.hall;
  W.add(room(H, {w: 30, h: 10, d: 18, wall: '#2c3150', floor: '#4a4358', seed: 19}));
  W.add(box(12, 0.7, 5, '#8a5a3b', {x: H, y: 0.35, z: -5.5, thick: 0.04}));
  const gatesT = tex(768, 480, (g, w, h) => { g.fillStyle = '#4f86b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c9a5'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 230, 130, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c9a15a'; g.beginPath(); g.arc(w / 2, 150, 118, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(w / 2 - 50, 230, 30, 0, 7); g.arc(w / 2 + 50, 230, 30, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 20, 230); g.lineTo(w / 2 + 20, 230); g.stroke(); g.beginPath(); g.arc(w / 2, 290, 40, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('MICROSOFT', w / 2, 450); });
  const bigScreen = screenBox(9, 5.6, gatesT.t); bigScreen.position.set(H, 6.3, -8.2); W.add(bigScreen);
  wallSign('MACWORLD BOSTON', 8, 0.9, H, 9.0, -8.45, {bg: '#f4ead4'});
  const podium = box(1.2, 1.3, 0.8, '#5a3a26', {x: H - 3.2, y: 1.35, z: -4.4}); W.add(podium);
  const dealT = tex(768, 300, (g, w, h) => { g.fillStyle = '#fff4cf'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = INK; g.font = 'bold 56px Arial'; g.textAlign = 'center'; g.fillText('MICROSOFT BUYS', w / 2, 100); g.fillStyle = '#2f8f4a'; g.font = 'bold 104px Arial'; g.fillText('$150M', w / 2, 220); g.fillStyle = INK; g.font = 'bold 36px Arial'; g.fillText('OF APPLE STOCK', w / 2, 270); });
  const dealBoard = screenBox(5.6, 2.2, dealT.t); dealBoard.position.set(H + 4.2, 3.3, -5.8); dealBoard.visible = false; W.add(dealBoard);
  for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({color: '#ffe2a6'})); l.position.set(H - 12 + i * 1.8, 9.2, -1); W.add(l); }
  const jobs2 = person({palette: 'navy', hat: 'none', glasses: true, seed: 21}, H - 2.3, -4.0); jobs2.position.y = 0.75;
  const crowdG = P.crowd(22, H - 11, H + 11, 3.5, 5, chars); W.add(crowdG);
  const crowdG2 = P.crowd(16, H - 9, H + 9, 6.5, 6, chars); W.add(crowdG2);
  W.add(P.at(P.rug(14, 6, '#2e3f6b', '#d9a441'), H, 0.05, 4));

  // ======== MICROSOFT OFFICE ========
  const M = LOC.ms;
  W.add(room(M, {w: 18, h: 5.5, d: 11, wall: '#e3d9c1', floor: '#7d5a40', seed: 28}));
  ceilingLamps(M);
  wallSign('MICROSOFT', 4.2, 1.0, M + 2.6, 4.2, -5.35, {bg: '#e8edf2'});
  const mapOffice = wallSign('OFFICE FOR MAC', 3.4, 1.4, M - 4.2, 3.0, -5.35, {bg: '#f4ead4', sub: '5 YEARS'}); mapOffice.visible = false;
  const ieSign = wallSign('DEFAULT BROWSER', 3.4, 1.4, M - 0.4, 3.0, -5.35, {bg: '#cfe3f0'}); ieSign.visible = false;
  const patSign = wallSign('PATENT DEAL', 3.4, 1.4, M + 1.5, 2.9, -5.35, {bg: '#e6d39a'}); patSign.visible = false;
  deskSet(M - 1.2, -1.8); W.add(P.at(P.chair('#3e5a7a'), M - 1.2, 0.05, -2.9, 0));
  const stack = crate('$150M', {x: M + 0.4, y: 0.8, z: 0.2, color: '#4f8a4a', s: 1.6, fg: '#fff'}); W.add(stack);
  W.add(P.at(P.wallClock(), M - 7, 4.4, -5.4), P.at(P.bookshelf(7), M - 7.5, 0.05, -5.15), P.at(P.filingCabinet('#7d8a8f'), M + 7.4, 0.05, -4.8), P.at(P.rug(7, 4, '#2e3f6b', '#d9a441'), M, 0.05, 0.5));
  deskSet(M + 5.6, -2.4, 0, '#6b4430');
  const gates = person({palette: 'official', hat: 'none', glasses: true, seed: 31}, M - 1.2, -0.3);
  person({palette: 'engineer', hat: 'none', glasses: true, seed: 32}, M + 2.6, 0.8);
  person({palette: 'clerk', hat: 'none', seed: 33}, M + 4.6, -0.6);
  person({palette: 'red', hat: 'none', seed: 34}, M - 4.0, 1.2);
  // handshake pair for s10
  const shA = person({palette: 'navy', hat: 'none', glasses: true, seed: 41}, M + 4.4, 2.3);
  const shB = person({palette: 'official', hat: 'none', glasses: true, seed: 42}, M + 5.6, 2.3);

  // ======== CITY (Apple grows up) ========
  const C = LOC.city;
  W.add(street(C, {seed: 23}));
  const trafficC = dressStreet(W, C, {seed: 23, chars, avoid: [C - 4, C + 4]});
  const tw = tower(); tw.position.set(C - 14, 0, -55); tw.scale.setScalar(1.0); W.add(tw);
  const tw2 = tower(); tw2.position.set(C + 16, 0, -60); W.add(tw2);
  wallSign('APPLE', 9, 2.6, C - 4.5, 6.8, -12, {bg: '#f4ead4'}); wallSign('MICROSOFT', 5, 1.4, C + 5.5, 4.0, -12, {bg: '#e8edf2'});
  for (const x of [C - 8.5, C - 0.5, C + 3.5, C + 7.5]) W.add(cyl(0.12, 0.12, x < C ? 5.6 : 3.4, '#3a3a3a', {x, y: x < C ? 2.8 : 1.7, z: -12.1}));
  dressPlaza(W, C, chars);
  for (let i = 0; i < 6; i++) W.add(cloud(C - 70 + i * 28, 90 + (i % 2) * 10, -120, 6));
  const rival = person({palette: 'official', hat: 'none', glasses: true, seed: 51}, C - 0.9, 6.4); rival.position.y = 0.25;
  const founder = person({palette: 'navy', hat: 'none', glasses: true, seed: 52}, C + 0.9, 6.4); founder.position.y = 0.25;

  const update = (t, cam, shot) => {
    for (const c of chars) c.userData.update(t, cam.position);
    trafficC(t, cam);
    // chart arrow drops on "Mac sales were down"
    chart.visible = true;
    // deal board pops on "one hundred fifty million" (s06)
    const s06 = wordT('s06', 4); dealBoard.visible = shot === 's06' && t > s06; dealBoard.scale.setScalar(Math.max(0.001, ease(t, s06, s06 + 0.4)));
    // crowd boos in s07 (arms up + sway)
    const boo = shot === 's07' ? 1 : 0;
    for (const c of crowdG.children.concat(crowdG2.children)) { if (c.userData.armR) c.userData.armR.rotation.z = boo ? 2.3 + Math.sin(t * 9 + c.position.x) * 0.3 : 0; }
    // Gates on screen is static; phone call: Jobs raises arm in s04
    jobs.userData.armR.rotation.z = shot === 's04' ? 2.2 + Math.sin(t * 6) * 0.1 : 0;
    jobs2.userData.armR.rotation.z = shot === 's05' || shot === 's06' ? 1.6 + Math.sin(t * 5) * 0.2 : 0;
    // microsoft office signs on their words
    mapOffice.visible = (shot === 's08' && t > wordT('s08', 7)); ieSign.visible = (shot === 's09' && t > wordT('s09', 4)); patSign.visible = (shot === 's10' && t > wordT('s10', 3));
    // handshake: arms meet
    const hs = shot === 's10' ? ease(t, wordT('s10', 3), wordT('s10', 3) + 0.5) : 0;
    shA.userData.armR.rotation.z = hs * 1.4; shB.userData.armL.rotation.z = -hs * 1.4;
    // s11/s12 city: founder cheers
    founder.userData.armR.rotation.z = shot === 's12' ? 2.4 + Math.sin(t * 8) * 0.3 : 0;
    stack.rotation.y = Math.sin(t * 1.5) * 0.12;
    gates.userData.armR.rotation.z = shot === 'hook' ? 0.9 + Math.sin(t * 5) * 0.25 : 0;
  };
  return {group: W, update};
}
