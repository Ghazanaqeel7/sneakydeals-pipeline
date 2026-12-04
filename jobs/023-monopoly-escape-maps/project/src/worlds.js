import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, crate, ground, cloud, paintTex, ink} from './kit.js';
import {character} from './char.js';
import {wordT} from './camera.js';
import * as P from './props.js';

export const LOC = {table: 0, camp: 150, post: 180, rain: 210, work: 300, secret: 600, gate: 750, hut: 900, archive: 1050};
export const ease = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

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


function books(n, seed) {
  const g = new THREE.Group(); const r = rng(seed); const cols = ['#c43d32', '#2f6db3', '#4f8a4a', '#d9a441', '#7a4f73', '#e6d9b8'];
  for (let i = 0; i < n; i++) g.add(box(0.5 + r() * 0.15, 0.11, 0.36, cols[Math.floor(r() * 6)], {x: (r() - 0.5) * 0.1, y: 0.06 + i * 0.115, ry: (r() - 0.5) * 0.5, thick: 0.01}));
  return g;
}
function plant(x, z, W) { const g = new THREE.Group(); g.add(cyl(0.32, 0.25, 0.6, '#b35a3a', {y: 0.3})); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), toon(i % 2 ? '#4f8a4a' : '#62a257')); l.position.set(Math.cos(i * 1.7) * 0.25, 0.8 + (i % 3) * 0.22, Math.sin(i * 1.7) * 0.25); ink(l, 0.015, false); g.add(l); } g.position.set(x, 0.05, z); W.add(g); }


const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// flat slab whose top face carries a drawing
function slab(w, h, d, tx, side = '#8a6a48') { const m = box(w, h, d, '#ffffff', {thick: 0.012}); const e = toon(side); const top = new THREE.MeshBasicMaterial({map: tx, color: '#e8e8e8'}); m.material = [e, e, top, e, e, e]; return m; }
const frame = (g, w, h, bg) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); };
// our own silk escape map drawing (invented terrain)
const mapTex = () => tex(512, 400, (g, w, h) => { frame(g, w, h, '#f6e7c1'); const r = rng(12); g.fillStyle = '#b7d7a0'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 50 + r() * 60, 30 + r() * 40, r() * 3, 0, 7); g.fill(); } g.strokeStyle = '#4c8fc4'; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(160, 40, 220, 300, 512, 250); g.stroke(); g.strokeStyle = '#8a5a3b'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(r() * w, 0); g.lineTo(r() * w, h); g.stroke(); } g.setLineDash([22, 14]); g.strokeStyle = '#c8362c'; g.lineWidth = 10; g.beginPath(); g.moveTo(90, 330); g.lineTo(200, 220); g.lineTo(320, 200); g.lineTo(420, 80); g.stroke(); g.setLineDash([]); g.fillStyle = '#c8362c'; g.font = 'bold 74px Arial'; g.fillText('✕', 395, 100); g.fillStyle = INK; g.beginPath(); g.arc(90, 330, 16, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,50,30,0.35)'; g.lineWidth = 3; for (const x of [170, 340]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
// a generic board game: pastel track, not any real board
const boardTex = () => tex(512, 512, (g, w, h) => { frame(g, w, h, '#d9ecd2'); const cols = ['#f2a03d', '#7fc4f0', '#e88aa8', '#f2d36b', '#8fcf8a', '#b79ad8']; let k = 0; const cell = (x, y) => { g.fillStyle = cols[k++ % 6]; g.fillRect(x, y, 66, 66); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x, y, 66, 66); }; for (let i = 0; i < 7; i++) { cell(18 + i * 68, 18); cell(18 + i * 68, 428); } for (let i = 1; i < 6; i++) { cell(18, 18 + i * 68); cell(426, 18 + i * 68); } g.fillStyle = INK; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.fillText('BOARD', 256, 240); g.fillText('GAME', 256, 310); });
const lidTex = () => tex(640, 440, (g, w, h) => { frame(g, w, h, '#2f8f8a'); g.fillStyle = '#f4ead4'; g.fillRect(50, 90, 540, 150); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(50, 90, 540, 150); g.fillStyle = INK; g.textAlign = 'center'; g.font = 'bold 92px Arial'; g.fillText('MONOPOLY', 320, 197); g.fillStyle = '#ffd84a'; g.font = 'bold 44px Arial'; g.fillText('THE BOARD GAME', 320, 320); g.font = 'bold 36px Arial'; g.fillText('MADE IN LEEDS', 320, 385); });
const noteTex = (bg, label, big) => tex(400, 200, (g, w, h) => { frame(g, w, h, bg); g.strokeStyle = 'rgba(30,60,40,0.6)'; g.lineWidth = 4; g.strokeRect(22, 22, w - 44, h - 44); g.beginPath(); g.ellipse(200, 100, 62, 52, 0, 0, 7); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.font = 'bold 60px Arial'; g.fillText(big, 200, 122); g.font = 'bold 28px Arial'; g.fillText(label, 200, 55); });
function note(real) { return slab(0.62, 0.012, 0.31, real ? noteTex('#bfe0b0', 'REAL BANKNOTE', '£') : noteTex('#f7c9d4', 'PLAY MONEY', '★'), real ? '#7fae78' : '#d9a8b4'); }
function compass() { const g = new THREE.Group(); g.add(cyl(0.17, 0.17, 0.07, '#d9a933', {y: 0.035, seg: 24, thick: 0.012})); const face = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshBasicMaterial({map: tex(256, 256, (c) => { c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, 256, 256); c.fillStyle = INK; c.font = 'bold 50px Arial'; c.textAlign = 'center'; c.fillText('N', 128, 56); c.fillText('S', 128, 238); c.fillStyle = '#c8362c'; c.beginPath(); c.moveTo(128, 60); c.lineTo(150, 128); c.lineTo(106, 128); c.fill(); c.fillStyle = '#3e5a7a'; c.beginPath(); c.moveTo(128, 196); c.lineTo(150, 128); c.lineTo(106, 128); c.fill(); })})); face.rotation.x = -Math.PI / 2; face.position.y = 0.075; g.add(face); return g; }
function file() { const g = new THREE.Group(); g.add(box(0.42, 0.035, 0.07, '#aab3bb', {x: 0.1, y: 0.03, thick: 0.008}), box(0.2, 0.06, 0.09, '#b35a3a', {x: -0.21, y: 0.035, thick: 0.008})); return g; }
function gameTable(color = '#8a5a3b', w = 2.6, d = 1.6) { const g = new THREE.Group(); g.add(box(w, 0.12, d, color, {y: 0.94})); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.14, 0.9, 0.14, '#5a3a26', {x: x * (w / 2 - 0.15), y: 0.45, z: z * (d / 2 - 0.15), thick: 0.015})); return g; }
function hutWall(w, h, color) { const g = new THREE.Group(); g.add(box(w, h, 3, color, {y: h / 2, thick: 0.05})); for (let i = 1; i < 6; i++) g.add(box(w + 0.02, 0.05, 0.03, '#4f3626', {y: i * h / 6, z: 1.52, edges: false, thick: 0.002})); g.add(box(w + 0.7, 0.35, 3.7, '#eef3fb', {y: h + 0.15, thick: 0.04})); for (const x of [-w / 4, w / 4]) { g.add(box(0.9, 0.8, 0.08, '#ffd58a', {x, y: h * 0.55, z: 1.53, thick: 0.02})); g.add(box(0.06, 0.8, 0.1, '#4f3626', {x, y: h * 0.55, z: 1.55, thick: 0.004})); } return g; }
function wire(len) { const g = new THREE.Group(); for (let i = 0; i <= len / 2; i++) g.add(box(0.18, 3.4, 0.18, '#6b4a36', {x: -len / 2 + i * 2, y: 1.7, thick: 0.02})); for (let j = 0; j < 7; j++) { g.add(box(len, 0.03, 0.03, '#4b4f55', {y: 0.5 + j * 0.45, edges: false, thick: 0.006})); for (let i = 0; i < len / 0.5; i++) g.add(box(0.03, 0.14, 0.03, '#4b4f55', {x: -len / 2 + i * 0.5, y: 0.5 + j * 0.45, ry: 0.8, edges: false, thick: 0.002})); } return g; }
function watchTower() { const g = new THREE.Group(); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.25, 6, 0.25, '#6b4a36', {x, y: 3, z})); g.add(box(3, 0.25, 3, '#8a5a3b', {y: 6}), box(2.6, 1.3, 2.6, '#a7764e', {y: 6.8}), box(3.4, 0.4, 3.4, '#eef3fb', {y: 8.2})); const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({color: '#ffe9a8'})); l.position.set(0, 7.3, 1.5); g.add(l); return g; }
function pine(s, x, z) { const g = new THREE.Group(); g.add(cyl(0.15, 0.2, 1, '#6b4a36', {y: 0.5})); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.2 - i * 0.3, 1.5, 10), toon(i === 2 ? '#dfeaf2' : '#3f7a5c')); c.position.y = 1.5 + i * 0.85; ink(c, 0.03, false); g.add(c); } g.scale.setScalar(s); g.position.set(x, 0, z); return g; }
function yard(O, W, seed) { W.add(ground(28, 60, '#e9eef7', {x: O, z: -12, seed, repeat: 6})); for (const [x, w] of [[-7, 6], [0.5, 6.5], [8, 6]]) { const h = hutWall(w, 3, x ? '#8a6248' : '#9a6e50'); h.position.set(O + x, 0, -10); W.add(h); } const f = wire(30); f.position.set(O, 0, -6.2); W.add(f); const t = watchTower(); t.position.set(O - 7.5, 0, -15); W.add(t); for (let i = 0; i < 9; i++) W.add(pine(1.3 + (i % 3) * 0.4, O - 14 + i * 3.6, -19 - (i % 2) * 3)); for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.5 + (i % 3) * 0.15, 10, 8), toon('#f6f9ff')); s.scale.y = 0.35; s.position.set(O + (i % 2 ? 1 : -1) * (2.6 + (i % 5) * 0.9), 0.03, 1.5 - i * 0.55); ink(s, 0.015, false); W.add(s); } }

export function buildWorld() {
  const W = new THREE.Group();
  const chars = [];
  const wallSign = (txt, w, h, x, y, z, o = {}) => { const s = sign(txt, w, h, {w: 80 * w * 4, h: 80 * h * 4, font: `bold ${Math.round(h * 80 * 4 * (o.sub ? 0.36 : 0.52))}px Arial, sans-serif`, ...o}); s.position.set(x, y, z); W.add(s); return s; };
  const person = (o, x, z, y = 0.05) => { const c = character(o); c.position.set(x, y, z); W.add(c); chars.push(c); return c; };
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; W.add(o); return o; };
  const lamps = (O, y = 5.6) => { for (const x of [O - 2.6, O + 2.6]) { W.add(cyl(0.02, 0.02, 0.9, '#2b2b2e', {x, y: y - 0.2, z: -2})); W.add(cyl(0.15, 0.45, 0.35, '#2f5d62', {x, y: y - 0.75, z: -2, seg: 14})); const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({color: '#fff1c0'})); b.position.set(x, y - 0.95, -2); W.add(b); } };
  const hideSign = (s) => { s.visible = false; return s; };

  // ======== GAME TABLE (hook, s02, s09, s13) ========
  const A = LOC.table;
  W.add(room(A, {w: 16, h: 6, d: 11, wall: '#6fa9b0', floor: '#8a5a3b', seed: 8}));
  lamps(A, 5.6);
  add(gameTable('#a8683f', 3.0, 1.8), A, 0.05, -0.2);
  W.add(P.at(P.bookshelf(4), A - 3.2, 0.05, -5.15), P.at(P.bookshelf(5), A + 3.2, 0.05, -5.15), P.at(P.wallClock(), A + 1.5, 4.2, -5.4), P.at(P.rug(5, 3, '#2e3f6b', '#d9a441'), A, 0.05, -0.4), P.at(P.chair(), A - 1.9, 0.05, 0.9, 2.4), P.at(P.chair('#3e5a7a'), A + 1.9, 0.05, 0.9, -2.4), crate('GAMES', {x: A + 2.6, y: 0.35, z: 0.2, s: 0.65}), P.at(P.poster('1940s', 1.0, 1.3, '#f4ead4'), A - 1.2, 2.9, -5.38), P.at(P.filingCabinet(), A - 5.6, 0.05, -4.8), P.at(P.deskLamp(), A - 1.25, 1.06, -0.75), P.at(P.mug('#d9a441'), A + 1.3, 1.06, -0.7));
  const players = [person({palette: 'teal', seed: 11}, A - 0.05, -1.75), person({palette: 'mustard', hat: 'cap', seed: 12}, A - 1.7, -1.3), person({palette: 'pink', glasses: true, seed: 13}, A + 1.7, -1.35)];
  add(books(7, 20), A - 2.5, 0.05, -1.8); add(books(5, 21), A + 2.6, 0.05, -2.2);
  // box base + liftable board lid
  const base = new THREE.Group(); base.add(box(1.0, 0.16, 0.72, '#6b4a36', {y: 0.08})); base.add(box(0.9, 0.02, 0.62, '#2b1d17', {y: 0.165, edges: false, thick: 0.002})); add(base, A, 1.05, -0.15);
  const lid = new THREE.Group(); const lm = slab(1.02, 0.06, 0.74, lidTex(), '#277873'); lm.position.z = 0.37; lid.add(lm); add(lid, A, 1.27, -0.52);
  const peek = slab(0.7, 0.02, 0.5, mapTex(), '#d9c79a'); add(peek, A, 1.23, -0.12);
  const heap = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = cyl(0.05, 0.05, 0.1, ['#c8363a', '#2f6db3', '#f2c12e', '#4f8a4a'][i % 4], {x: (i % 3) * 0.13, y: 0.05, z: Math.floor(i / 3) * 0.14, thick: 0.007}); heap.add(c); } heap.add(box(0.12, 0.12, 0.12, '#fbf7ee', {x: -0.2, y: 0.06, ry: 0.5, thick: 0.008})); add(heap, A + 0.75, 1.06, 0.32);
  // s02 pop items
  const bigMap = slab(0.74, 0.025, 0.56, mapTex(), '#d9c79a'); add(bigMap, A - 0.55, 1.5, -0.15); bigMap.rotation.x = 0.75;
  const comps = [0, 1, 2].map((i) => { const c = compass(); add(c, A + 0.12 + i * 0.26, 1.5 + (i % 2) * 0.14, 0.05 - i * 0.12); c.rotation.x = 0.8; c.scale.setScalar(0.8); return c; });
  const cash = new THREE.Group(); for (let i = 0; i < 4; i++) { const n = note(true); n.position.set((i - 1.5) * 0.1, i * 0.02, 0); n.rotation.y = (i - 1.5) * 0.22; cash.add(n); } add(cash, A + 0.42, 1.34, 0.28); cash.rotation.x = 0.6;
  // s09 money fan
  const money = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); const n = note(i >= 4); n.position.x = 0.2; g.add(n); add(g, A - 0.2, 1.32 + i * 0.025, 0.05); money.push(g); }
  const playTag = hideSign(wallSign('PLAY MONEY', 0.8, 0.22, A - 0.45, 1.98, -0.3, {bg: '#f7c9d4'}));
  const realTag = hideSign(wallSign('REAL MONEY!', 1.05, 0.3, A + 0.2, 1.72, -0.2, {bg: '#7ed07a'}));
  const follow = hideSign(wallSign('FOLLOW', 2.1, 0.95, A, 2.85, -1.1, {bg: '#e0533d', fg: '#ffffff', sub: 'MORE SNEAKY DEALS'}));

  // ======== PRISON CAMP YARD (s03) ========
  const C = LOC.camp;
  yard(C, W, 31);
  const men = [person({palette: 'engineer', hat: 'cap', seed: 21}, C, -1.1), person({palette: 'welder', seed: 22}, C - 1.25, -2.2), person({palette: 'mustard', hat: 'cap', seed: 23}, C + 1.2, -2.0), person({palette: 'navy', seed: 24}, C - 2.4, -3.6), person({palette: 'student', hat: 'cap', seed: 25}, C + 2.3, -3.4), person({palette: 'welder', hat: 'cap', seed: 26}, C + 0.5, -3.9), person({palette: 'engineer', seed: 27}, C - 0.8, -4.4)];
  W.add(crate('', {x: C - 1.9, y: 0.35, z: -0.8, s: 0.65}), P.at(P.barrel('#6b4a36'), C + 2.2, 0.05, -0.9), P.at(P.bench(), C - 3.4, 0.05, -2.4, 0.4));
  const ww2 = hideSign(wallSign('WORLD WAR TWO', 2.5, 0.55, C, 2.85, -2.2, {bg: '#f4ead4'}));
  const stuck = hideSign(wallSign('STUCK IN CAMPS', 2.0, 0.46, C, 2.25, -1.6, {bg: '#ffd84a'}));

  // ======== GUARD PARCEL TABLE (s04) ========
  const G = LOC.post;
  yard(G, W, 44);
  add(gameTable('#8a6248', 2.5, 1.1), G, 0.05, -0.2);
  const parcels = [[-0.8, 0.28, -0.25, 0.42], [-0.28, 0.22, 0.05, 0.34], [0.85, 0.3, -0.2, 0.46]].map(([x, y, z, s], i) => { const g = new THREE.Group(); g.add(box(s, s * 0.7, s, ['#c4965f', '#b98a52', '#cfa56e'][i], {y: s * 0.35, thick: 0.012}), box(s + 0.01, 0.04, 0.06, '#8a4a34', {y: s * 0.7 + 0.005, edges: false, thick: 0.002}), box(0.06, 0.04, s + 0.01, '#8a4a34', {y: s * 0.7 + 0.007, edges: false, thick: 0.002})); return add(g, G + x, 1.06, z, i * 0.3); });
  const openBox = parcels[1];
  const guard = person({palette: 'official', hat: 'cap', seed: 31}, G + 0.35, -1.25);
  const waiting = person({palette: 'engineer', seed: 32}, G - 1.35, -0.9); person({palette: 'welder', hat: 'cap', seed: 33}, G - 2.2, -2.4); person({palette: 'official', hat: 'cap', seed: 34}, G + 1.9, -1.9);
  W.add(crate('MAIL', {x: G + 1.9, y: 0.35, z: -0.3, s: 0.65}), crate('MAIL', {x: G - 2.1, y: 0.3, z: -0.1, s: 0.55}));
  const need = hideSign(wallSign('NEEDED: A MAP', 1.9, 0.46, G - 0.2, 2.55, -1.1, {bg: '#ffd84a'}));
  const searched = hideSign(wallSign('SEARCHED!', 1.7, 0.52, G + 0.2, 2.5, -0.9, {bg: '#c8463a', fg: '#ffffff'}));

  // ======== LONDON OFFICE + LEEDS PRINT WORKS (s05, s06) ========
  const K = LOC.work;
  W.add(room(K + 0.5, {w: 18, h: 6, d: 11, wall: '#d99a63', floor: '#8a6f58', seed: 51}));
  W.add(box(7.9, 5.9, 0.08, '#5f7d9f', {x: K - 4.4, y: 3, z: -5.38, thick: 0.01}), box(0.35, 5.9, 0.5, '#6b4a36', {x: K - 0.4, y: 3, z: -5.2}));
  const L = K - 3.4;
  add(gameTable('#6b4430', 1.9, 1.0), L, 0.05, -0.5);
  const officer = person({palette: 'official', glasses: true, seed: 41}, L - 0.05, -1.35);
  const ph = P.phone(); ph.scale.setScalar(1.5); add(ph, L + 0.45, 1.06, -0.4); add(P.papers(6, 3), L - 0.45, 1.065, -0.35); add(P.deskLamp(), L - 0.75, 1.06, -0.75);
  const handset = box(0.09, 0.34, 0.09, '#2b2b2e', {thick: 0.012}); add(handset, L + 0.27, 1.62, -1.15); handset.rotation.z = 0.5;
  W.add(P.at(P.filingCabinet(), L - 2.0, 0.05, -4.9), P.at(P.filingCabinet('#8f7d6a'), L + 1.9, 0.05, -4.9), P.at(P.bookshelf(7), L - 0.2, 0.05, -5.15));
  wallSign('LONDON', 1.5, 0.42, L, 3.55, -2.9, {bg: '#f4ead4'});
  add(slab(1.6, 1.2, 0.05, mapTex(), '#6b4a36'), L - 1.9, 2.5, -5.28).rotation.x = Math.PI / 2;
  person({palette: 'clerk', seed: 44}, L - 1.35, -1.9); add(books(7, 61), L + 1.25, 0.05, -0.9); W.add(crate('FILES', {x: L - 1.6, y: 0.35, z: 0.1, s: 0.6}), P.at(P.rug(3.6, 2.4, '#2e3f6b', '#d9a441'), L, 0.1, -0.2), P.at(P.rug(4.4, 2.6, '#33607a', '#d9a441'), K + 4.1, 0.1, -0.4));
  const mi = hideSign(wallSign('BRITISH INTELLIGENCE', 2.25, 0.36, L + 0.15, 2.95, -2.3, {bg: '#ffd84a', font: 'bold 62px Arial'}));
  const ring = hideSign(wallSign('RING!', 0.85, 0.34, L + 0.65, 2.25, -0.9, {bg: '#f2a03d'}));
  const R = K + 4.0;
  wallSign('WADDINGTONS', 3.1, 0.68, R, 3.7, -3.2, {bg: '#f4ead4'});
  const leeds = hideSign(wallSign('LEEDS', 1.3, 0.42, R, 3.02, -3.15, {bg: '#2f5d62', fg: '#ffffff'}));
  const makes = hideSign(wallSign('BRITISH MONOPOLY MAKER', 2.4, 0.34, R, 2.5, -2.4, {bg: '#ffd84a', font: 'bold 60px Arial'}));
  // printing press with silk map rolling out
  const press = new THREE.Group(); press.add(box(1.9, 0.75, 1.0, '#3e5a7a', {y: 0.45}), box(1.75, 0.1, 1.5, '#8d9199', {y: 0.9, z: 0.25})); for (const x of [-0.95, 0.95]) press.add(box(0.18, 1.0, 0.4, '#c43d32', {x, y: 1.25, z: -0.3})); add(press, R + 0.15, 0.05, -0.8);
  const rollers = [0, 1].map((i) => { const r = cyl(0.16, 0.16, 1.75, i ? '#d9a441' : '#aab3bb', {seg: 16, thick: 0.015}); r.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.add(r); h.add(box(1.6, 0.04, 0.04, '#5a3a26', {y: 0.17, thick: 0.004})); add(h, R + 0.15, 1.19 + i * 0.36, -1.1); return h; });
  const silk = []; for (let i = 0; i < 3; i++) { const m = slab(0.72, 0.014, 0.52, mapTex(), '#d9c79a'); add(m, R + 0.15, 1.03, -0.6); silk.push(m); }
  const silkTag = hideSign(wallSign('PRINTED ON SILK', 1.9, 0.4, R + 0.1, 2.2, -1.2, {bg: '#bfe3f0'}));
  const printer = person({palette: 'teal', hat: 'cap', seed: 42}, R - 1.25, -1.25); const printer2 = person({palette: 'pink', glasses: true, seed: 43}, R + 1.5, -1.4);
  W.add(crate('SILK', {x: R + 1.6, y: 0.35, z: 0.0, s: 0.65}), crate('INK', {x: R - 1.7, y: 0.3, z: -0.1, s: 0.55}), P.at(P.barrel('#c43d32'), R + 2.4, 0.05, -2.8), P.at(P.barrel('#2f6db3'), R - 2.2, 0.05, -3.4), P.at(P.toolRack(5), R + 2.4, 2.2, -5.35), P.at(P.toolRack(2), R - 2.4, 2.2, -5.35));
  lamps(L, 5.6); lamps(R, 5.6);

  // ======== RAIN IN THE CAMP (s07) ========
  const N = LOC.rain;
  yard(N, W, 61);
  const flyer = person({palette: 'engineer', seed: 51}, N - 0.15, -0.9);
  const back = person({palette: 'official', hat: 'cap', seed: 52}, N + 1.25, -3.2);
  const held = new THREE.Group(); const hm = slab(0.86, 0.02, 0.66, mapTex(), '#d9c79a'); hm.rotation.x = Math.PI / 2 - 0.25; held.add(hm); add(held, N - 0.15, 1.18, -0.52);
  W.add(crate('', {x: N - 1.7, y: 0.35, z: -0.9, s: 0.65}), P.at(P.barrel('#6b4a36'), N + 1.6, 0.05, -0.6));
  const lant = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({color: '#ffd37a'})); add(lant, N - 1.7, 0.9, -0.9);
  const shh = hideSign(wallSign('NO RUSTLE', 1.35, 0.4, N - 0.4, 2.45, -1.0, {bg: '#ffd84a'}));
  const wet = hideSign(wallSign('WET? STILL FINE', 1.9, 0.4, N + 0.1, 2.9, -1.4, {bg: '#7ed07a'}));
  const drops = []; const dr = rng(3); for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.24, 0.012), new THREE.MeshBasicMaterial({color: '#cfe0ff', transparent: true, opacity: 0.65})); m.userData.s = [dr(), dr(), dr()]; W.add(m); drops.push(m); }
  const flakes = []; const fr = rng(8); for (let i = 0; i < 220; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), new THREE.MeshBasicMaterial({color: '#ffffff'})); m.userData.s = [fr(), fr(), fr()]; W.add(m); flakes.push(m); }

  // ======== SECRET WORKSHOP (s08) ========
  const S = LOC.secret;
  W.add(room(S, {w: 14, h: 6, d: 11, wall: '#4f6f6a', floor: '#7d5a40', seed: 71}));
  lamps(S, 5.2);
  add(gameTable('#a8764e', 2.8, 1.7), S, 0.05, -0.2);
  const cut = slab(1.15, 0.12, 1.15, boardTex(), '#6b8a62'); add(cut, S, 1.12, -0.2);
  W.add(box(0.8, 0.012, 0.62, '#2b1d17', {x: S, y: 1.187, z: -0.14, thick: 0.004}));
  const inMap = slab(0.46, 0.02, 0.4, mapTex(), '#d9c79a'); W.add(inMap);
  const inComp = compass(); inComp.scale.setScalar(0.75); W.add(inComp);
  const inFile = file(); inFile.scale.setScalar(0.9); W.add(inFile);
  const cover = slab(0.86, 0.025, 0.68, boardTex(), '#6b8a62'); W.add(cover);
  person({palette: 'teal', glasses: true, seed: 61}, S - 0.5, -1.65); person({palette: 'clerk', seed: 62}, S + 0.85, -1.55); person({palette: 'mustard', hat: 'cap', seed: 63}, S - 2.0, -2.0);
  W.add(P.at(P.toolRack(1), S - 2.0, 2.2, -5.35), P.at(P.toolRack(4), S + 2.0, 2.2, -5.35), P.at(P.bookshelf(22), S, 0.05, -5.15), P.at(P.deskLamp(), S - 1.15, 1.06, -0.65), P.at(P.papers(5, 8), S + 1.05, 1.065, 0.1), P.at(P.mug('#c8463a'), S + 1.15, 1.06, -0.6));
  for (let i = 0; i < 3; i++) W.add(slab(0.5, 0.07, 0.5, boardTex(), '#6b8a62').translateX(S - 1.0).translateY(1.1 + i * 0.075).translateZ(0.1));
  const secretTag = hideSign(wallSign('TOP SECRET', 1.6, 0.44, S, 2.75, -1.6, {bg: '#c8463a', fg: '#ffffff'}));
  const tools = hideSign(wallSign('+ SMALL TOOLS', 1.35, 0.32, S + 0.15, 2.18, -0.9, {bg: '#ffd84a'}));

  // ======== CAMP GATE + TRUCK (s10) ========
  const T = LOC.gate;
  yard(T, W, 81);
  for (const x of [1.4, 4.6]) W.add(box(0.4, 4.2, 0.4, '#5a3a26', {x: T + x, y: 2.1, z: -2.2}));
  wallSign('CAMP GATE', 2.2, 0.55, T + 3.0, 4.2, -2.0, {bg: '#f4ead4'});
  const truck = new THREE.Group(); truck.add(box(2.6, 0.25, 1.5, '#4b4f55', {y: 0.7}), box(1.0, 1.35, 1.5, '#5f7d4f', {x: 1.55, y: 1.35}), box(0.5, 0.55, 1.52, '#cdeefb', {x: 1.82, y: 1.62}));
  for (const x of [-0.8, 1.55]) for (const z of [-0.75, 0.75]) { const wh = cyl(0.42, 0.42, 0.28, '#2b2b2e', {seg: 18}); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.45, z); truck.add(wh); truck.add(box(0.22, 0.22, 0.06, '#aab3bb', {x, y: 0.45, z: z + Math.sign(z) * 0.16, thick: 0.008})); }
  for (const [x, y, s] of [[-0.85, 1.25, 0.8], [0.15, 1.25, 0.8], [-0.35, 2.0, 0.65]]) truck.add(crate('GAMES', {x, y, z: 0.1, s}));
  const label = sign('COMFORT FUND', 2.0, 0.42, {bg: '#f7efd9', w: 640, h: 134, font: 'bold 70px Arial'}); label.position.set(-0.35, 0.72, 0.93); truck.add(label); add(truck, T - 3, 0.05, -0.2);
  const gateGuard = person({palette: 'official', hat: 'cap', seed: 71}, T + 3.4, -1.4); person({palette: 'official', hat: 'cap', seed: 72}, T + 5.0, -3.0);
  W.add(crate('GAMES', {x: T - 1.0, y: 0.3, z: 1.4, s: 0.55}), P.at(P.barrel('#6b4a36'), T + 4.4, 0.05, 0.2));
  const fake = hideSign(wallSign('MADE-UP CHARITY', 2.3, 0.46, T, 3.2, -0.9, {bg: '#ffd84a'}));

  // ======== PRISON HUT TABLE (s11) ========
  const H = LOC.hut;
  W.add(room(H, {w: 13, h: 5.4, d: 10, wall: '#a7764e', floor: '#6b4a36', seed: 91}));
  lamps(H, 5.0);
  add(gameTable('#8a5a3b', 2.4, 1.5), H, 0.05, -0.2);
  add(slab(1.0, 0.05, 1.0, boardTex(), '#6b8a62'), H, 1.08, -0.2);
  const dice = [0, 1].map((i) => { const d = box(0.11, 0.11, 0.11, '#fbf7ee', {thick: 0.01}); W.add(d); return d; });
  for (let i = 0; i < 5; i++) W.add(cyl(0.045, 0.045, 0.1, ['#c8363a', '#2f6db3', '#f2c12e', '#4f8a4a', '#7a4f73'][i], {x: H - 0.35 + i * 0.17, y: 1.16, z: -0.52 + (i % 3) * 0.3, thick: 0.007}));
  const gamers = [person({palette: 'engineer', seed: 81}, H - 1.35, -0.6), person({palette: 'welder', hat: 'cap', seed: 82}, H + 0.1, -1.5), person({palette: 'mustard', seed: 83}, H + 1.4, -0.55)];
  const passer = person({palette: 'official', hat: 'cap', seed: 84}, H - 2.2, -2.8);
  for (const x of [-4.2, 4.2]) { for (const y of [0.6, 1.9]) { W.add(box(1.8, 0.14, 1.0, '#5a3a26', {x: H + x, y, z: -4.2}), box(1.7, 0.18, 0.9, '#9fb4c8', {x: H + x, y: y + 0.15, z: -4.2})); } for (const dx of [-0.9, 0.9]) W.add(box(0.12, 2.6, 0.12, '#5a3a26', {x: H + x + dx, y: 1.3, z: -3.75})); }
  W.add(box(1.7, 1.2, 0.1, '#cdd9ea', {x: H, y: 3.0, z: -4.92}), box(0.07, 1.2, 0.12, '#5a3a26', {x: H, y: 3.0, z: -4.9}), box(1.7, 0.07, 0.12, '#5a3a26', {x: H, y: 3.0, z: -4.9}), crate('', {x: H - 2.1, y: 0.35, z: -0.4, s: 0.65}), P.at(P.barrel('#6b4a36'), H + 2.4, 0.05, -1.6), P.at(P.mug('#2f6db3'), H + 0.85, 1.06, 0.2));
  const just = hideSign(wallSign('JUST A GAME?', 1.75, 0.42, H, 2.55, -1.0, {bg: '#ffd84a'}));

  // ======== ARCHIVE (s12) ========
  const E = LOC.archive;
  W.add(room(E, {w: 14, h: 6, d: 11, wall: '#6a5a7a', floor: '#6b4a36', seed: 95}));
  lamps(E, 5.2);
  for (const x of [-5, -2.6, 2.6, 5]) { W.add(P.at(P.bookshelf(40 + x, 2.2, 3.0), E + x, 0.05, -4.9)); W.add(crate('FILES', {x: E + x * 0.75, y: 0.35, z: -2.8, s: 0.65})); }
  add(box(1.3, 1.0, 0.9, '#8a5a3b'), E, 0.55, -0.6);
  const glassM = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.75, 0.85), new THREE.MeshBasicMaterial({color: '#cdeefb', transparent: true, opacity: 0.16, depthWrite: false})); add(glassM, E, 1.44, -0.6);
  for (const x of [-0.62, 0.62]) for (const z of [-0.42, 0.42]) W.add(box(0.035, 0.76, 0.035, '#d9a933', {x: E + x, y: 1.44, z: -0.6 + z, thick: 0.006}));
  for (const z of [-0.42, 0.42]) W.add(box(1.28, 0.04, 0.04, '#d9a933', {x: E, y: 1.83, z: -0.6 + z, thick: 0.006}));
  const q = hideSign(wallSign('?', 0.34, 0.44, E, 1.4, -0.55, {bg: '#fff4cf'}));
  wallSign('RIGGED SET', 1.15, 0.26, E, 0.8, -0.13, {bg: '#f4ead4'});
  const stamp = hideSign(wallSign('KEPT SECRET', 1.85, 0.46, E - 0.3, 2.85, -1.3, {bg: '#c8463a', fg: '#ffffff'}));
  const none = hideSign(wallSign('NONE SURVIVE', 1.75, 0.42, E, 2.3, -0.8, {bg: '#ffd84a'}));
  const keeper = person({palette: 'clerk', glasses: true, seed: 91}, E - 1.45, -1.3);
  const webs = new THREE.Group(); for (let i = 0; i < 40; i++) { const r = rng(i + 3); const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({color: '#ffe9b8'})); m.userData.s = [r(), r(), r()]; webs.add(m); } W.add(webs);

  for (let i = 0; i < 4; i++) W.add(cloud(C - 30 + i * 200, 40, -90, 5));

  const pop = (s, t, at, on = true) => { s.visible = on && t >= at; if (s.visible) { const k = ease(t, at, at + 0.22); s.scale.setScalar(0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.18); } };
  const hop = (o, t, at, y, on, s = 1) => { o.visible = on && t >= at; const k = ease(t, at, at + 0.28); o.position.y = y - (1 - k) * 0.3 + Math.sin(k * Math.PI) * 0.15 + Math.sin(t * 4) * 0.01; o.scale.setScalar(s * (0.4 + 0.6 * k)); };
  const update = (t, cam, shot) => {
    for (const c of chars) c.userData.update(t, cam.position, c.userData.yaw || 0);
    const in_ = (...a) => a.includes(shot);
    // game table
    const open = shot === 'hook' ? ease(t, 0.35, wordT('hook', 5)) : shot === 's02' ? 1 : 0;
    lid.rotation.x = -open * 1.75; lid.position.y = 1.27 + open * 0.02;
    peek.visible = in_('hook', 's02'); peek.position.y = 1.2 + (shot === 'hook' ? ease(t, wordT('hook', 3), wordT('hook', 6)) * 0.22 : 0.1); peek.rotation.x = shot === 'hook' ? ease(t, wordT('hook', 3), wordT('hook', 6)) * 0.4 : 0.1;
    base.visible = !in_('s09'); lid.visible = !in_('s09'); heap.visible = !in_('s09', 's02');
    if (shot === 's02') peek.visible = t < wordT('s02', 0);
    hop(bigMap, t, wordT('s02', 0), 1.72, in_('s02'));
    comps.forEach((c, i) => hop(c, t, wordT('s02', 1) + i * 0.18, 1.55 + (i % 2) * 0.16, in_('s02'), 0.8));
    hop(cash, t, wordT('s02', 4), 1.35, in_('s02'));
    const fan = ease(t, wordT('s09', 1), wordT('s09', 4));
    money.forEach((g, i) => { g.visible = in_('s09'); const real = i >= 4; const rise = real ? ease(t, wordT('s09', 5), wordT('s09', 6)) : 0; g.rotation.y = 2.1 - i * 0.2 * (0.35 + fan) - (real ? rise * 0.25 : 0); g.rotation.x = 0.35; g.position.y = 1.3 + i * 0.025 + rise * (0.2 + (i - 4) * 0.04); const n = g.children[0]; n.visible = !real || t >= wordT('s09', 4); });
    pop(playTag, t, wordT('s09', 3), in_('s09')); pop(realTag, t, wordT('s09', 5), in_('s09'));
    pop(follow, t, wordT('s13', 0), in_('s13'));
    players[0].userData.armR.rotation.z = shot === 's13' ? 2.4 + Math.sin(t * 8) * 0.3 : shot === 'hook' ? 1.1 + Math.sin(t * 5) * 0.15 : players[0].userData.armR.rotation.z;
    // camp
    pop(ww2, t, wordT('s03', 3), in_('s03')); pop(stuck, t, wordT('s03', 11), in_('s03'));
    men.forEach((c, i) => { c.position.y = 0.05 + (shot === 's03' ? Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.025 : 0); });
    flakes.forEach((m, i) => { const [a, b, c] = m.userData.s; const O = [C, G, T][i % 3]; const f = (t * (0.1 + 0.08 * a) + b) % 1; m.visible = in_('s03', 's04', 's10'); m.position.set(O - 6 + a * 12 + Math.sin(t + i) * 0.15, 5.5 - f * 5.5, -5 + c * 7); if (m.position.distanceTo(cam.position) < 1.4) m.visible = false; });
    // parcels
    pop(need, t, wordT('s04', 4), in_('s04') && t < wordT('s04', 7)); pop(searched, t, wordT('s04', 8), in_('s04'));
    guard.userData.armL.rotation.z = shot === 's04' ? -1.1 - Math.sin(t * 7) * 0.35 : 0; guard.userData.armR.rotation.z = shot === 's04' ? 1.1 + Math.sin(t * 7 + 2) * 0.35 : 0;
    const lift = shot === 's04' ? ease(t, wordT('s04', 8), wordT('s04', 10)) : 0;
    openBox.position.y = 1.06 + lift * 0.42 + lift * Math.sin(t * 16) * 0.03; openBox.rotation.z = lift * Math.sin(t * 12) * 0.2;
    // office + print works
    pop(ring, t, wordT('s05', 4), in_('s05') && t < wordT('s05', 8)); pop(mi, t, wordT('s05', 1), in_('s05')); pop(leeds, t, wordT('s05', 7), in_('s05', 's06')); pop(makes, t, wordT('s05', 12), in_('s05'));
    officer.userData.armR.rotation.z = shot === 's05' ? 2.5 + Math.sin(t * 3) * 0.06 : 0;
    rollers.forEach((r, i) => { r.rotation.x = t * (i ? -4 : 4); });
    silk.forEach((m, i) => { const f = (t * 0.45 + i / 3) % 1; m.visible = true; m.position.set(R + 0.15, 1.06 + i * 0.004 - Math.max(0, f - 0.85) * 1.5, -0.85 + f * 1.1); });
    pop(silkTag, t, wordT('s06', 5), in_('s06'));
    printer.userData.armL.rotation.z = -1.2 - Math.sin(t * 6) * 0.3; printer2.userData.armR.rotation.z = 1.2 + Math.sin(t * 5) * 0.3;
    // rain
    const unfold = ease(t, wordT('s07', 0) - 0.3, wordT('s07', 3)); held.scale.set(0.3 + 0.7 * unfold, 1, 1);
    flyer.userData.armL.rotation.z = -1.25; flyer.userData.armR.rotation.z = 1.25;
    back.position.x = N + 1.9 - (shot === 's07' ? (t - wordT('s07', 0)) * 0.35 : 0); back.userData.yaw = Math.PI; back.rotation.y = Math.PI;
    pop(shh, t, wordT('s07', 2), in_('s07')); pop(wet, t, wordT('s07', 9), in_('s07'));
    drops.forEach((m) => { const [a, b, c] = m.userData.s; const f = (t * (1.3 + 0.5 * a) + b) % 1; m.visible = shot === 's07'; m.position.set(N - 6 + a * 12, 6 - f * 6, -6 + c * 8); if (m.position.distanceTo(cam.position) < 1.6) m.visible = false; });
    // secret workshop: items slide into the cut-out board, then it is covered
    const slide = (o, at, from, to) => { const k = ease(t, at - 0.25, at + 0.3); o.position.set(S + from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 0.35, from[2] + (to[2] - from[2]) * k); };
    slide(inMap, wordT('s08', 2), [-0.95, 1.5, 0.15], [-0.14, 1.205, -0.16]);
    slide(inComp, wordT('s08', 7), [0.95, 1.55, 0.1], [0.24, 1.2, -0.3]);
    slide(inFile, wordT('s08', 10), [0.8, 1.7, 0.45], [0.2, 1.2, 0.04]);
    const shut = ease(t, wordT('s08', 11) + 0.15, wordT('s08', 11) + 0.55);
    cover.visible = shot === 's08' && shut > 0; cover.position.set(S - (1 - shut) * 1.1, 1.26 + (1 - shut) * 0.3, -0.14);
    pop(secretTag, t, wordT('s08', 1), in_('s08')); pop(tools, t, wordT('s08', 10), in_('s08'));
    // truck rolls to the gate
    const drive = shot === 's10' ? ease(t, wordT('s10', 0) - 0.4, wordT('s10', 10)) : 1;
    truck.position.x = T - 3.4 + drive * 3.6; truck.position.y = 0.05 + (drive < 1 ? Math.abs(Math.sin(t * 14)) * 0.025 : 0);
    pop(fake, t, wordT('s10', 5), in_('s10'));
    gateGuard.userData.armL.rotation.z = shot === 's10' && t > wordT('s10', 8) ? -2.1 - Math.sin(t * 7) * 0.3 : 0;
    // hut
    dice.forEach((d, i) => { const k = ease(t, wordT('s11', 3) + i * 0.1, wordT('s11', 6) + i * 0.1); d.position.set(H - 0.6 + k * (0.65 + i * 0.2), 1.17 + Math.abs(Math.sin(k * 9)) * 0.35 * (1 - k), 0.15 - i * 0.2); d.rotation.set((1 - k) * 8, i, (1 - k) * 6); });
    passer.position.x = H - 2.0 + (shot === 's11' ? (t - wordT('s11', 0)) * 1.15 : 0); passer.position.y = 0.05 + Math.abs(Math.sin(t * 7)) * 0.05;
    gamers.forEach((c, i) => { c.userData.armR.rotation.z = shot === 's11' ? 0.8 + Math.sin(t * 5 + i * 2) * 0.45 : 0; });
    pop(just, t, wordT('s11', 7), in_('s11'));
    // archive
    pop(stamp, t, wordT('s12', 3), in_('s12')); pop(none, t, wordT('s12', 13), in_('s12')); pop(q, t, wordT('s12', 9), in_('s12'));
    keeper.userData.armR.rotation.z = shot === 's12' ? 0.9 + Math.sin(t * 3) * 0.2 : 0;
    webs.children.forEach((m, i) => { const [a, b, c] = m.userData.s; m.position.set(E - 2.5 + a * 5 + Math.sin(t * 0.7 + i) * 0.2, 0.6 + ((b + t * 0.04) % 1) * 3.2, -2.5 + c * 3.5); });
  };
  return {group: W, update};
}
