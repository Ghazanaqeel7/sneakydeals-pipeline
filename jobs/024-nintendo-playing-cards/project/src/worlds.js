import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, crate, ground, cloud, paintTex, ink} from './kit.js';
import {character} from './char.js';
import {wordT} from './camera.js';
import * as P from './props.js';

export const LOC = {shop: 0, grow: 150, plant: 300, disney: 450, office: 600, arcade: 750};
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

const cardTex = (c1, c2, kind) => tex(160, 256, (g, w, h) => { g.fillStyle = '#fbf3df'; g.fillRect(0, 0, w, h); g.fillStyle = c1; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = c2; g.beginPath(); g.arc(80, 100, 44, 0, 7); g.fill(); g.fillStyle = '#fbf3df'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(80 + Math.cos(i * 1.256) * 30, 100 + Math.sin(i * 1.256) * 30, 15, 0, 7); g.fill(); } g.fillStyle = INK; g.beginPath(); g.arc(80, 100, 11, 0, 7); g.fill(); g.fillRect(40, 180, 80, 12); g.fillRect(50, 205, 60, 10); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
const CC = [['#c8363a', '#f2c12e'], ['#2f6db3', '#e88aa8'], ['#3f8a4a', '#f4ead4'], ['#7a4f73', '#f2a03d'], ['#d9a441', '#c8363a'], ['#2f8f8a', '#fbf3df']];
function card(i = 0, s = 1) { const [a, b] = CC[i % 6]; const m = slab(0.2 * s, 0.012, 0.32 * s, cardTex(a, b), '#fbf3df'); return m; }
function plasticCard(s = 1) { const m = slab(0.22 * s, 0.012, 0.34 * s, cardTex('#2f6db3', '#fbf3df'), '#bfe3f0'); return m; }
function pack(c) { const g = new THREE.Group(); g.add(box(0.2, 0.3, 0.07, c, {y: 0.15, thick: 0.01}), box(0.14, 0.1, 0.075, '#fbf3df', {y: 0.17, thick: 0.004, edges: false})); return g; }
function handheld() { const g = new THREE.Group(); g.add(box(0.2, 0.32, 0.05, '#d9a441', {y: 0.16, thick: 0.01}), box(0.15, 0.1, 0.055, '#cfe3c0', {y: 0.25, thick: 0.004}), box(0.04, 0.04, 0.06, '#c8363a', {x: -0.05, y: 0.1, edges: false, thick: 0.002}), box(0.04, 0.04, 0.06, '#c8363a', {x: 0.05, y: 0.1, edges: false, thick: 0.002})); return g; }
function cabinet(text, c = '#2f6db3') { const g = new THREE.Group(); g.add(box(1.0, 2.0, 0.9, c, {y: 1.0}), box(0.8, 0.6, 0.06, '#101828', {y: 1.35, z: 0.43, thick: 0.01}), box(0.8, 0.25, 0.5, '#c8363a', {y: 0.8, z: 0.4}), box(0.12, 0.12, 0.12, '#ffd84a', {x: -0.2, y: 0.97, z: 0.5, thick: 0.01})); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.52), new THREE.MeshBasicMaterial({color: '#7fe0ff'})); sc.position.set(0, 1.35, 0.47); g.add(sc); const t = sign(text, 0.9, 0.28, {w: 360, h: 112, bg: '#ffd84a', font: 'bold 44px Arial, sans-serif'}); t.position.set(0, 1.85, 0.47); g.add(t); g.userData.screen = sc; return g; }

export function buildWorld() {
  const W = new THREE.Group();
  const chars = [];
  const wallSign = (txt, w, h, x, y, z, o = {}) => { const s = sign(txt, w, h, {w: 80 * w * 4, h: 80 * h * 4, font: `bold ${Math.round(h * 80 * 4 * (o.sub ? 0.36 : 0.52))}px Arial, sans-serif`, ...o}); s.position.set(x, y, z); W.add(s); return s; };
  const person = (o, x, z, y = 0.05) => { const c = character(o); c.position.set(x, y, z); W.add(c); chars.push(c); return c; };
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; W.add(o); return o; };
  const lamps = (O, y = 5.6) => { for (const x of [O - 2.6, O + 2.6]) { W.add(cyl(0.02, 0.02, 0.9, '#2b2b2e', {x, y: y - 0.2, z: -2})); W.add(cyl(0.15, 0.45, 0.35, '#b8362c', {x, y: y - 0.75, z: -2, seg: 14})); const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({color: '#fff1c0'})); b.position.set(x, y - 0.95, -2); W.add(b); } };
  const hideSign = (s) => { s.visible = false; return s; };
  const lantern = (x, y, z) => { const g = new THREE.Group(); g.add(cyl(0.02, 0.02, 0.5, '#2b2b2e', {y: 0.25}), cyl(0.28, 0.28, 0.5, '#e0533d', {y: -0.1, seg: 14, thick: 0.015})); add(g, x, y, z); };

  // ===== A: KYOTO CARD SHOP (hook, s02, s03, s12, s13) =====
  const A = LOC.shop;
  W.add(room(A, {w: 16, h: 6, d: 11, wall: '#d9b98a', floor: '#8a5a3b', seed: 8}));
  lamps(A); lantern(A - 4.4, 4.6, -4); lantern(A + 4.4, 4.6, -4);
  add(gameTable('#a8683f', 3.0, 1.8), A, 0.05, -0.2);
  W.add(P.at(P.bookshelf(4), A - 3.2, 0.05, -5.15), P.at(P.bookshelf(5), A + 3.2, 0.05, -5.15), P.at(P.rug(5, 3, '#8a2f2f', '#d9a441'), A, 0.05, -0.4), P.at(P.chair(), A - 1.9, 0.05, 0.9, 2.4), P.at(P.chair('#3e5a7a'), A + 1.9, 0.05, 0.9, -2.4), crate('CARDS', {x: A + 2.6, y: 0.35, z: 0.2, s: 0.65}), crate('CARDS', {x: A - 2.7, y: 0.3, z: -0.1, s: 0.55}), P.at(P.deskLamp(), A - 1.25, 1.06, -0.75), P.at(P.mug('#d9a441'), A + 1.3, 1.06, -0.7), P.at(P.wallClock(), A + 1.5, 4.3, -5.4));
  W.add(box(3.2, 1.2, 0.06, '#c8363a', {x: A, y: 3.5, z: -5.3, thick: 0.01}));
  wallSign('NINTENDO CARDS', 2.9, 0.75, A, 3.5, -5.2, {bg: '#c8363a', fg: '#ffffff', font: 'bold 80px Arial'});
  const maker = person({palette: 'mustard', hat: 'cap', seed: 11}, A - 0.1, -1.7);
  person({palette: 'teal', seed: 12}, A - 2.0, -2.6); person({palette: 'pink', glasses: true, seed: 13}, A + 2.0, -2.7);
  const aCards = []; for (let i = 0; i < 10; i++) { const c = card(i); add(c, A - 0.9 + (i % 5) * 0.45, 1.06, -0.55 + Math.floor(i / 5) * 0.4, (i % 3 - 1) * 0.1); aCards.push(c); }
  const stack = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = card(i); c.position.y = i * 0.014; c.rotation.y = i * 0.15; stack.add(c); } add(stack, A + 1.2, 1.06, 0.15);
  const noGames = hideSign(wallSign('NOT VIDEO GAMES', 2.2, 0.46, A, 2.75, -1.2, {bg: '#f4ead4'}));
  const hana = hideSign(wallSign('HANAFUDA CARDS', 2.2, 0.46, A, 2.75, -1.2, {bg: '#ffd84a'}));
  const y1889 = hideSign(wallSign('KYOTO 1889', 1.9, 0.5, A, 2.75, -1.2, {bg: '#f4ead4'}));
  const hookT = hideSign(wallSign('STARTED WITH CARDS', 2.6, 0.5, A, 2.8, -1.2, {bg: '#ffd84a'}));
  const yrs = hideSign(wallSign('92 YEARS', 1.5, 0.5, A - 1.0, 2.75, -1.2, {bg: '#f4ead4'}));
  const hit = hideSign(wallSign('BIGGEST HIT', 1.9, 0.5, A + 0.9, 2.3, -1.0, {bg: '#ffd84a'}));
  const follow = hideSign(wallSign('FOLLOW', 2.1, 0.95, A, 2.85, -1.1, {bg: '#e0533d', fg: '#ffffff', sub: 'MORE SNEAKY DEALS'}));
  const kart = new THREE.Group(); kart.add(box(0.3, 0.1, 0.3, '#2b2b2e', {y: 0.05}), cyl(0.07, 0.07, 0.08, '#c8363a', {y: 0.12})); add(kart, A + 0.9, 1.5, -0.4);

  // ===== B: GROWING SHOP (s04) =====
  const B = LOC.grow;
  W.add(room(B, {w: 18, h: 6, d: 11, wall: '#9ec3d4', floor: '#8a6f58', seed: 21}));
  lamps(B);
  W.add(P.at(P.shopFront ? P.bookshelf(7) : P.bookshelf(7), B - 4.5, 0.05, -5.15), P.at(P.bookshelf(2), B + 4.5, 0.05, -5.15), P.at(P.bookshelf(9), B - 1.5, 0.05, -5.15), P.at(P.bookshelf(3), B + 1.5, 0.05, -5.15), P.at(P.rug(6, 3, '#2e3f6b', '#d9a441'), B, 0.05, -0.4));
  add(gameTable('#8a5a3b', 4.2, 1.2), B, 0.05, -1.6);
  const bBoxes = []; for (let i = 0; i < 12; i++) { const b = box(0.5, 0.35, 0.4, ['#c4965f', '#b98a52', '#cfa56e'][i % 3], {thick: 0.012}); add(b, B - 1.8 + (i % 6) * 0.72, 1.2 + Math.floor(i / 6) * 0.36, -1.6); bBoxes.push(b); }
  const bPeople = [person({palette: 'navy', seed: 31}, B - 2.0, -0.4), person({palette: 'pink', seed: 32}, B + 0.2, -0.2), person({palette: 'student', hat: 'cap', seed: 33}, B + 2.2, -0.5), person({palette: 'clerk', glasses: true, seed: 34}, B - 0.4, -3.0), person({palette: 'engineer', seed: 35}, B + 1.6, -3.0)];
  W.add(crate('CARDS', {x: B - 3.6, y: 0.35, z: -0.6, s: 0.65}), crate('CARDS', {x: B + 3.6, y: 0.35, z: -0.8, s: 0.65}), crate('CARDS', {x: B + 3.7, y: 1.05, z: -0.8, s: 0.5}));
  wallSign('NINTENDO CARDS', 2.9, 0.6, B, 4.1, -5.2, {bg: '#c8363a', fg: '#ffffff', font: 'bold 70px Arial'});
  const decades = hideSign(wallSign('DECADES OF CARDS', 2.5, 0.5, B, 2.9, -2.4, {bg: '#ffd84a'}));
  const noGame = hideSign(wallSign('NO VIDEO GAMES YET', 2.6, 0.46, B, 2.35, -2.2, {bg: '#f4ead4'}));

  // ===== C: PLASTIC CARD FACTORY (s05) =====
  const C = LOC.plant;
  W.add(room(C, {w: 18, h: 6, d: 11, wall: '#8fb0c9', floor: '#6f7a7d', seed: 41}));
  lamps(C);
  const mach = new THREE.Group(); mach.add(box(3.2, 1.0, 1.3, '#3e5a7a', {y: 0.55}), box(0.4, 1.6, 1.0, '#c8363a', {x: -1.2, y: 1.3}), box(0.4, 1.6, 1.0, '#c8363a', {x: 1.2, y: 1.3}), box(2.8, 0.25, 1.0, '#8d9199', {y: 2.15})); add(mach, C, 0.05, -2.4);
  const belt = box(4.6, 0.12, 0.7, '#2b2b2e', {thick: 0.012}); add(belt, C, 0.95, -0.9);
  const rolls = [0, 1, 2, 3].map((i) => { const r = cyl(0.1, 0.1, 0.72, '#aab3bb', {seg: 12, thick: 0.01}); r.rotation.x = Math.PI / 2; add(r, C - 2.0 + i * 1.33, 0.95, -0.9); return r; });
  const plastics = []; for (let i = 0; i < 8; i++) { const c = plasticCard(1.4); add(c, C, 1.06, -0.9); plastics.push(c); }
  W.add(P.at(P.barrel('#c43d32'), C + 4.2, 0.05, -2.8), P.at(P.barrel('#2f6db3'), C - 4.2, 0.05, -2.8), P.at(P.toolRack(5), C + 3.4, 2.2, -5.35), P.at(P.toolRack(2), C - 3.4, 2.2, -5.35), crate('PLASTIC', {x: C + 3.4, y: 0.35, z: -0.6, s: 0.65}), crate('PLASTIC', {x: C - 3.4, y: 0.35, z: -0.4, s: 0.65}));
  const worker = person({palette: 'welder', hat: 'cap', seed: 51}, C - 1.1, 0.3); const worker2 = person({palette: 'teal', seed: 52}, C + 1.4, 0.35);
  const y1953 = hideSign(wallSign('1953', 1.1, 0.5, C - 1.6, 2.9, -0.2, {bg: '#f4ead4'}));
  const firstJ = hideSign(wallSign('FIRST IN JAPAN', 2.3, 0.46, C + 0.2, 3.45, -0.2, {bg: '#ffd84a'}));
  const plasticT = hideSign(wallSign('PLASTIC CARDS', 2.2, 0.46, C + 0.2, 2.9, -0.2, {bg: '#bfe3f0'}));

  // ===== D: DISNEY CARDS (s06) =====
  const D = LOC.disney;
  W.add(room(D, {w: 18, h: 6, d: 11, wall: '#e7a6b8', floor: '#8a6f58', seed: 61}));
  lamps(D);
  add(gameTable('#fbf3df', 4.4, 1.5), D, 0.05, -1.2);
  const packs = []; const pc = ['#c8363a', '#2f6db3', '#f2c12e', '#3f8a4a', '#7a4f73', '#f2a03d']; for (let i = 0; i < 18; i++) { const p = pack(pc[i % 6]); add(p, D - 1.9 + (i % 6) * 0.76, 1.0 + Math.floor(i / 6) * 0.28, -1.2 + (Math.floor(i / 6) % 2) * 0.05, (i % 3 - 1) * 0.1); packs.push(p); }
  W.add(P.at(P.bookshelf(11), D - 4.5, 0.05, -5.15), P.at(P.bookshelf(12), D + 4.5, 0.05, -5.15), P.at(P.rug(6, 3, '#33607a', '#d9a441'), D, 0.05, 0.2), crate('CARDS', {x: D - 3.6, y: 0.35, z: -0.4, s: 0.65}), crate('CARDS', {x: D + 3.6, y: 0.35, z: -0.4, s: 0.65}));
  const sell = [person({palette: 'mustard', hat: 'cap', seed: 61}, D - 0.1, -2.5), person({palette: 'navy', seed: 62}, D - 2.4, 0.5), person({palette: 'pink', glasses: true, seed: 63}, D + 2.4, 0.5)];
  wallSign('NINTENDO CARDS', 2.9, 0.6, D, 4.2, -5.2, {bg: '#c8363a', fg: '#ffffff', font: 'bold 70px Arial'});
  const dis = hideSign(wallSign('DISNEY CARDS', 2.4, 0.55, D, 3.0, -2.9, {bg: '#2f6db3', fg: '#ffffff'}));
  const sixK = hideSign(wallSign('ABOUT 600,000 PACKS', 3.0, 0.5, D, 2.4, -2.6, {bg: '#ffd84a'}));

  // ===== E: TRYING EVERYTHING (s07, s08) =====
  const E = LOC.office;
  W.add(room(E, {w: 18, h: 6, d: 11, wall: '#7fb7a6', floor: '#a7764e', seed: 71}));
  lamps(E);
  add(gameTable('#6b4430', 4.2, 1.5), E, 0.05, -0.8);
  const boss = person({palette: 'official', glasses: true, seed: 71}, E, -2.0);
  W.add(P.at(P.filingCabinet(), E - 4.2, 0.05, -4.8), P.at(P.filingCabinet('#8f7d6a'), E + 4.2, 0.05, -4.8), P.at(P.bookshelf(14), E - 1.8, 0.05, -5.15), P.at(P.bookshelf(15), E + 1.8, 0.05, -5.15), P.at(P.rug(6, 3, '#2e3f6b', '#d9a441'), E, 0.05, 0.2), P.at(P.deskLamp(), E - 1.5, 1.06, -1.2), P.at(P.papers(6, 3), E + 1.4, 1.06, -0.5), P.at(P.wallClock(), E + 3.2, 4.0, -5.4));
  person({palette: 'clerk', seed: 72}, E - 3.0, -1.6); person({palette: 'teal', hat: 'cap', seed: 73}, E + 3.0, -1.7);
  const eTaxi = P.car('#f2c12e', {taxi: true}); eTaxi.scale.setScalar(0.17); add(eTaxi, E - 1.3, 1.06, -0.3, 0.5);
  const rice = new THREE.Group(); rice.add(box(0.36, 0.26, 0.36, '#f4ead4', {y: 0.13, thick: 0.01}), box(0.37, 0.09, 0.37, '#c8363a', {y: 0.14, thick: 0.004, edges: false})); add(rice, E + 0.2, 1.06, -0.2);
  const toy = card(2, 1.1); add(toy, E + 1.5, 1.06, -0.1);
  const y60 = hideSign(wallSign('1960s', 1.3, 0.5, E - 1.6, 2.95, -2.6, {bg: '#f4ead4'}));
  const tryAll = hideSign(wallSign('TRYING EVERYTHING', 2.8, 0.5, E + 0.3, 2.95, -2.6, {bg: '#ffd84a'}));
  const taxiT = hideSign(wallSign('TAXI COMPANY', 1.8, 0.42, E - 1.3, 1.95, -0.2, {bg: '#f2c12e'}));
  const riceT = hideSign(wallSign('INSTANT RICE', 1.8, 0.42, E + 0.4, 1.95, -0.2, {bg: '#f4ead4'}));
  const notFut = hideSign(wallSign('NOT THE FUTURE', 2.5, 0.5, E, 3.45, -2.3, {bg: '#c8463a', fg: '#ffffff'}));
  const xs = [-1.3, 0.4].map((dx) => hideSign(wallSign('X', 0.7, 0.7, E + dx, 1.3, 0.35, {bg: '#c8463a', fg: '#ffffff'})));

  // ===== F: ARCADE (s09, s10, s11) =====
  const F = LOC.arcade;
  W.add(room(F, {w: 18, h: 6, d: 11, wall: '#3b3a6a', floor: '#2d2c48', seed: 81}));
  lamps(F);
  for (const x of [-5, 5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 0.1), new THREE.MeshBasicMaterial({color: x < 0 ? '#ff5fa2' : '#4fe0ff'})); l.position.set(F + x, 2.5, -5.3); W.add(l); }
  add(gameTable('#5a3a26', 3.2, 1.3), F, 0.05, -0.4);
  const hh = [0, 1, 2, 3, 4].map((i) => { const h = handheld(); add(h, F - 0.9 + i * 0.45, 1.06, -0.35 + (i % 2) * 0.12, (i - 2) * 0.12); return h; });
  const cabs = [cabinet('DONKEY KONG', '#c8363a'), cabinet('ARCADE', '#2f6db3'), cabinet('ARCADE', '#3f8a4a')]; add(cabs[0], F, 0.05, -3.4); add(cabs[1], F - 3.1, 0.05, -3.6); add(cabs[2], F + 3.1, 0.05, -3.6);
  const barrelsKong = []; for (let i = 0; i < 3; i++) { const b = cyl(0.05, 0.05, 0.07, '#d9a441', {seg: 10, thick: 0.006}); b.rotation.z = Math.PI / 2; cabs[0].add(b); barrelsKong.push(b); }
  W.add(P.at(P.rug(6, 3, '#6b3a8a', '#4fe0ff'), F, 0.05, 0.4));
  const gamers = [person({palette: 'student', hat: 'cap', seed: 81}, F - 1.7, -1.4), person({palette: 'pink', seed: 82}, F + 1.7, -1.5), person({palette: 'teal', seed: 83}, F - 0.2, -2.1), person({palette: 'mustard', hat: 'cap', seed: 84}, F + 3.1, -2.0), person({palette: 'navy', glasses: true, seed: 85}, F - 3.1, -2.1)];
  const y1980 = hideSign(wallSign('1980', 1.2, 0.5, F - 1.6, 2.9, -0.3, {bg: '#f4ead4'}));
  const gw = hideSign(wallSign('GAME & WATCH', 2.3, 0.5, F + 0.3, 2.9, -0.3, {bg: '#ffd84a'}));
  const pocket = hideSign(wallSign('POCKET GAMES', 2.2, 0.46, F + 0.3, 2.4, -0.3, {bg: '#bfe3f0'}));
  const y1981 = hideSign(wallSign('1981', 1.2, 0.5, F - 1.5, 3.2, -0.5, {bg: '#f4ead4'}));
  const dk = hideSign(wallSign('ARCADE HIT', 2.0, 0.46, F + 0.5, 3.2, -0.5, {bg: '#ffd84a'}));
  const giant = hideSign(wallSign('VIDEO GAME GIANT', 3.0, 0.55, F, 3.55, -1.0, {bg: '#ffd84a'}));

  for (let i = 0; i < 4; i++) W.add(cloud(A + 40 + i * 210, 62, -110, 5));

  const pop = (s, t, at, on = true) => { s.visible = on && t >= at; if (s.visible) { const k = ease(t, at, at + 0.22); s.scale.setScalar(0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.18); } };
  const hop = (o, t, at, y, on, s = 1) => { o.visible = on && t >= at; const k = ease(t, at, at + 0.28); o.position.y = y - (1 - k) * 0.3 + Math.sin(k * Math.PI) * 0.15; o.scale.setScalar(s * (0.4 + 0.6 * k)); };
  const update = (t, cam, shot) => {
    for (const c of chars) c.userData.update(t, cam.position, c.userData.yaw || 0);
    const in_ = (...a) => a.includes(shot);
    const wt = (k, i) => wordT(k, i);
    // A shop
    aCards.forEach((c, i) => { const at = shot === 'hook' ? 0.2 + i * 0.12 : -9; c.visible = in_('hook', 's02', 's03', 's12', 's13') && (shot !== 'hook' || t >= at); const k = shot === 'hook' ? ease(t, at, at + 0.3) : 1; c.position.y = 1.06 + (1 - k) * 0.5; c.rotation.y = (i % 3 - 1) * 0.1 + (1 - k) * 2; });
    stack.visible = in_('hook', 's02', 's03', 's12', 's13');
    pop(hookT, t, wt('hook', 3), in_('hook'));
    pop(noGames, t, wt('s02', 0), in_('s02') && t < wt('s02', 7)); pop(hana, t, wt('s02', 9), in_('s02'));
    pop(y1889, t, wt('s03', 3), in_('s03')); 
    maker.userData.armR.rotation.z = in_('hook', 's02', 's03') ? 1.0 + Math.sin(t * 6) * 0.35 : maker.userData.armR.rotation.z;
    pop(yrs, t, wt('s12', 0), in_('s12')); pop(hit, t, wt('s12', 9), in_('s12'));
    kart.visible = in_('s12') && t >= wt('s12', 6); kart.position.y = 1.5 + Math.sin(t * 3) * 0.04; kart.rotation.y = t * 2;
    pop(follow, t, wt('s13', 0), in_('s13'));
    if (in_('s13')) maker.userData.armR.rotation.z = 2.4 + Math.sin(t * 8) * 0.3;
    // B growing shop
    bBoxes.forEach((b, i) => { b.visible = !in_('s04') || t >= wt('s04', 0) + i * 0.2; });
    bPeople.forEach((c, i) => { c.position.y = 0.05 + (in_('s04') ? Math.abs(Math.sin(t * 3 + i * 1.3)) * 0.03 : 0); });
    pop(decades, t, wt('s04', 3), in_('s04')); pop(noGame, t, wt('s04', 8), in_('s04'));
    // C plant
    plastics.forEach((c, i) => { const f = (t * 0.35 + i / 8) % 1; c.visible = in_('s05'); c.position.set(C - 2.2 + f * 4.4, 1.06, -0.9); });
    rolls.forEach((r) => { r.rotation.y = t * 4; });
    worker.userData.armR.rotation.z = in_('s05') ? 1.1 + Math.sin(t * 6) * 0.3 : 0; worker2.userData.armL.rotation.z = in_('s05') ? -1.1 - Math.sin(t * 5) * 0.3 : 0;
    pop(y1953, t, wt('s05', 1), in_('s05')); pop(firstJ, t, wt('s05', 6), in_('s05')); pop(plasticT, t, wt('s05', 12), in_('s05'));
    // D disney
    packs.forEach((p, i) => { p.visible = !in_('s06') || t >= wt('s06', 2) + i * 0.18; });
    sell.forEach((c, i) => { c.position.y = 0.05 + (in_('s06') ? Math.abs(Math.sin(t * 4 + i)) * 0.03 : 0); });
    pop(dis, t, wt('s06', 2), in_('s06')); pop(sixK, t, wt('s06', 9), in_('s06'));
    // E office
    pop(y60, t, wt('s07', 3), in_('s07')); pop(tryAll, t, wt('s07', 6), in_('s07'));
    eTaxi.visible = in_('s07', 's08') && (shot === 's07' ? t >= wt('s07', 7) : true); rice.visible = in_('s07', 's08') && (shot === 's07' ? t >= wt('s07', 8) : true); toy.visible = in_('s07', 's08');
    eTaxi.rotation.y = 0.5 + Math.sin(t * 2) * 0.15;
    pop(taxiT, t, wt('s08', 1), in_('s08')); pop(riceT, t, wt('s08', 3), in_('s08')); pop(notFut, t, wt('s08', 5), in_('s08'));
    xs.forEach((x, i) => pop(x, t, wt('s08', 5) + 0.1 + i * 0.15, in_('s08')));
    boss.userData.armR.rotation.z = in_('s07', 's08') ? 0.9 + Math.sin(t * 3) * 0.2 : 0;
    // F arcade
    hh.forEach((h, i) => hop(h, t, wt('s09', 7) + i * 0.15, 1.06, in_('s09')));
    pop(y1980, t, wt('s09', 5), in_('s09')); pop(pocket, t, wt('s09', 8), in_('s09')); pop(gw, t, wt('s09', 12), in_('s09'));
    cabs.forEach((c, i) => { c.visible = in_('s10', 's11') ? true : false; if (in_('s10') && i === 0) { const k = ease(t, wt('s10', 5), wt('s10', 6)); c.visible = t >= wt('s10', 5); c.scale.setScalar(0.5 + 0.5 * k); } if (in_('s10') && i > 0) c.visible = false; });
    barrelsKong.forEach((b, i) => { const f = (t * 0.5 + i / 3) % 1; b.position.set(-0.3 + f * 0.6, 1.5 - f * 0.3, 0.5); b.rotation.x = t * 6; });
    pop(y1981, t, wt('s10', 1), in_('s10')); pop(dk, t, wt('s10', 9), in_('s10'));
    pop(giant, t, wt('s11', 9), in_('s11'));
    gamers.forEach((c, i) => { c.visible = in_('s09') ? i < 2 : true; c.userData.armR.rotation.z = in_('s10', 's11') ? 0.8 + Math.sin(t * 5 + i * 2) * 0.45 : 0; });
  };
  return {group: W, update};
}
