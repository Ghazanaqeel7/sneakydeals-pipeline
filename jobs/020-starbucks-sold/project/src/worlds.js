import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, signTex, facade, tower, lampPost, crate, ground, sidewalk, arrow, cloud, paintTex, ink} from './kit.js';
import {character} from './char.js';
import {wordT} from './camera.js';
import {dressStreet, dressOffice} from './dress.js';
import * as P from './props.js';

export const LOC = {shop: 0, day: 300, office: 600, yard: 700, board: 800, row: 1000};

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


const GREEN = '#1e6b4a', CREAM = '#f4ead4';
const pop = (o, t, t0, base = 1) => { o.visible = t >= t0; const k = ease(t, t0, t0 + 0.35); o.scale.setScalar(Math.max(0.001, base * k * (1 + 0.12 * Math.sin(Math.min(1, (t - t0) / 0.35) * Math.PI)))); };
function cafeFront(name, awn, bg = GREEN, fg = CREAM) {
  const s = new THREE.Group();
  s.add(box(7, 3, 0.3, '#c9a87c', {y: 1.5, thick: 0.02}));
  s.add(box(4.4, 1.8, 0.05, '#9fd0e6', {x: -0.8, y: 1.5, z: 0.18, thick: 0.015}));
  s.add(box(1.2, 2.3, 0.08, '#6b3f37', {x: 2.4, y: 1.15, z: 0.18, thick: 0.015}));
  const a = box(7.2, 0.2, 1.4, awn, {y: 3.1, z: 0.7, thick: 0.02}); a.rotation.x = 0.25; s.add(a);
  const sg = sign(name, 5.2, 0.95, {bg, fg, w: 700, h: 130, font: 'bold 84px Arial'}); sg.position.set(0, 3.95, 0.25); s.add(sg);
  for (let i = 0; i < 4; i++) { const c = cyl(0.12, 0.09, 0.28, CREAM, {x: -2.6 + i * 1.0, y: 0.75, z: 0.05}); s.add(c); s.add(cyl(0.125, 0.11, 0.1, GREEN, {x: -2.6 + i * 1.0, y: 0.78, z: 0.05})); }
  return s;
}
function boardTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const redraw = (...a) => { draw(g, ...a); tex.needsUpdate = true; };
  return {tex, redraw};
}
function panel(w, h, tex, frame = '#5a3a26') {
  const b = box(w, h, 0.12, '#ffffff', {thick: 0.02}); const f = toon(frame);
  b.material = [f, f, f, f, new THREE.MeshBasicMaterial({map: tex}), f]; return b;
}
const bigCup = () => { const g = new THREE.Group(); g.add(cyl(0.36, 0.26, 0.75, CREAM, {y: 0.4})); g.add(cyl(0.375, 0.34, 0.28, GREEN, {y: 0.4})); g.add(cyl(0.4, 0.38, 0.1, '#2b2b2e', {y: 0.82})); return g; };

export function buildWorld() {
  const W = new THREE.Group();
  const chars = [];
  const mk = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; W.add(o); return o; };
  const person = (pal, hat, seed, x, y, z, glasses = false) => { const c = character({palette: pal, hat, glasses, seed}); c.position.set(x, y, z); W.add(c); chars.push(c); return c; };
  const pendants = (cx, zz = -1, xs = [-3, 3]) => { for (const dx of xs) { W.add(cyl(0.02, 0.02, 0.8, '#2b2b2e', {x: cx + dx, y: 5.1, z: zz})); W.add(cyl(0.15, 0.45, 0.35, GREEN, {x: cx + dx, y: 4.6, z: zz, seg: 14})); const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({color: '#fff1c0'})); b.position.set(cx + dx, 4.45, zz); W.add(b); } };

  // ======== SHOP (hook) ========
  const S = LOC.shop;
  W.add(room(S, {w: 16, h: 5.5, d: 11, wall: '#d9c7a0', floor: '#8a5a3b', seed: 5}));
  W.add(P.at(P.rug(7, 4, '#2f5d4a', '#e0b04a'), S + 1.5, 0.06, 1.5));
  const counter = box(6.4, 1.1, 1.3, '#7a4f33', {x: S - 1, y: 0.6, z: -1.5}); W.add(counter);
  W.add(box(6.6, 0.12, 1.5, '#e8dcc0', {x: S - 1, y: 1.2, z: -1.5}));
  W.add(box(1.1, 0.7, 0.7, '#9aa0a8', {x: S - 3.2, y: 1.6, z: -1.7}), box(0.9, 0.25, 0.5, '#2b2b2e', {x: S - 3.2, y: 2.05, z: -1.7}));
  for (let i = 0; i < 5; i++) W.add(P.at(P.mug(i % 2 ? GREEN : '#e8dcc0'), S - 2 + i * 0.5, 1.26, -1.2));
  const cup = bigCup(); mk(cup, S - 0.4, 1.26, -1.1);
  const tag = sign('$3,800,000', 1.9, 0.75, {bg: '#f2c12e', w: 560, h: 220, font: 'bold 96px Arial'}); mk(tag, S + 0.7, 2.1, -0.7);
  W.add(box(0.04, 0.6, 0.04, '#2b2b2e', {x: S + 0.7, y: 1.55, z: -0.7}));
  const wallSign = sign('STARBUCKS', 5.4, 1.5, {bg: GREEN, fg: CREAM, w: 760, h: 210, font: 'bold 110px Arial'}); mk(wallSign, S - 1, 4.05, -5.38);
  const menu = sign('COFFEE', 2.2, 1.7, {bg: '#2b2b2e', fg: CREAM, w: 420, h: 320, font: 'bold 70px Arial', sub: 'TEA  ·  BEANS'}); mk(menu, S + 4.4, 3.2, -5.4);
  W.add(P.at(P.bookshelf(7, 2.6, 2.8), S - 5.6, 0.05, -5.1), P.at(P.bookshelf(8, 2.6, 2.8), S + 1.8, 0.05, -5.1));
  W.add(P.at(P.wallClock(), S + 6.3, 4.5, -5.4));
  for (const [x, z] of [[S + 3.2, 2.2], [S - 4.2, 2.6], [S + 5.4, 0.6]]) { W.add(P.at(P.desk(1.1, '#6b4430'), x, 0.05, z), P.at(P.chair('#2f5d4a'), x - 0.8, 0.05, z, 1.2), P.at(P.mug('#e8dcc0'), x, 1.06, z)); }
  pendants(S, 0, [-4, 0, 4]);
  person('green', 'none', 101, S - 2.8, 1.18, -2.5);
  person('red', 'cap', 102, S + 2.2, 0.05, 0.0); person('teal', 'none', 103, S + 5.0, 0.05, -2.8); person('mustard', 'bowler', 104, S - 4.8, 0.05, 0.4, true);

  // ======== SEATTLE STREET (s03, s10) ========
  const D = LOC.day;
  W.add(street(D, {seed: 23}));
  const traffic = dressStreet(W, D, {seed: 23, chars, avoid: [D - 5, D + 6]});
  W.add(facade({w: 26, h: 10, color: '#a98a6a', cols: 5, rows: 2, door: false, seed: 91}).translateX(D).translateZ(3));
  W.add(box(26, 10, 8, '#8f6c5e', {x: D, y: 5, z: -1.4, thick: 0.04}));
  mk(cafeFront('STARBUCKS', '#4f8a4a'), D - 6, 0, 3.75);
  mk(cafeFront('IL GIORNALE', '#d9a441', '#f2e6cc', '#2b2b2e'), D + 6, 0, 3.75);
  for (let i = 0; i < 6; i++) W.add(cloud(D - 80 + i * 30, 100 + (i % 3) * 10, -130, 7));
  const schultz = character({palette: 'green', hat: 'none', seed: 111}); W.add(schultz); chars.push(schultz);
  const clip = box(0.35, 0.45, 0.03, '#f7f0de', {thick: 0.01}); clip.position.set(0.18, -0.4, 0.06); schultz.userData.armR.add(clip);

  // ======== OFFICE (s04, s05) ========
  const O = LOC.office;
  W.add(room(O, {w: 16, h: 5.5, d: 11, wall: '#bfe0db', seed: 8}));
  const desk = new THREE.Group();
  desk.add(box(4.2, 0.18, 2, '#8a5a3b', {y: 1.05}));
  for (const [x, z] of [[-1.9, -0.8], [1.9, -0.8], [-1.9, 0.8], [1.9, 0.8]]) desk.add(box(0.15, 1.0, 0.15, '#6b4430', {x, y: 0.5, z}));
  desk.position.set(O - 2.5, 0, 0.5); W.add(desk);
  dressOffice(W, O, chars);
  const offCup = bigCup(); offCup.scale.setScalar(0.75); mk(offCup, O - 2.55, 1.14, 0.5);
  const forSale = sign('FOR SALE', 1.1, 0.4, {bg: '#c43d32', fg: '#fff4dc', w: 450, h: 165, font: 'bold 80px Arial'}); mk(forSale, O - 2.55, 1.5, 1.0);
  const wallStar = sign('STARBUCKS', 3.2, 0.9, {bg: GREEN, fg: CREAM, w: 640, h: 180, font: 'bold 96px Arial'}); mk(wallStar, O - 6.0, 3.6, -5.4);
  const price = sign('$3.8 MILLION', 3.6, 1.1, {bg: '#f2c12e', w: 720, h: 220, font: 'bold 100px Arial'}); mk(price, O - 2.5, 4.0, -5.38);
  const hurry = sign('FIND IT FAST', 2.6, 0.8, {bg: '#c43d32', fg: '#fff4dc', w: 600, h: 190, font: 'bold 78px Arial'}); mk(hurry, O + 1.6, 3.0, -5.38);
  const founder = person('official', 'bowler', 121, O - 3.5, 0.05, 2.0, true);

  // ======== BOARDROOM (s06-s08) ========
  const B = LOC.board;
  W.add(room(B, {w: 16, h: 5.5, d: 11, wall: '#c9d7e6', floor: '#6b4a36', seed: 31}));
  W.add(P.at(P.rug(8, 5, '#3e5a7a', '#d9a441'), B, 0.06, -0.4));
  W.add(box(7.4, 0.14, 2.3, '#7a4f33', {x: B, y: 1.02, z: -3.4}));
  for (const [x, z] of [[-3.3, -4.3], [3.3, -4.3], [-3.3, -2.5], [3.3, -2.5]]) W.add(box(0.2, 1.0, 0.2, '#5a3a26', {x: B + x, y: 0.5, z}));
  W.add(P.at(P.papers(8, 41), B - 1.5, 1.1, -3.6), P.at(P.papers(6, 42), B + 0.8, 1.1, -3.2), P.at(P.mug('#c43d32'), B - 0.2, 1.1, -3.5), P.at(P.mug('#2f6db3'), B + 2.0, 1.1, -3.8), P.at(P.deskLamp(), B - 3.0, 1.1, -3.9));
  W.add(P.at(P.bookshelf(9, 2.6, 2.8), B - 6.0, 0.05, -5.1), P.at(P.filingCabinet(), B + 7.0, 0.05, -5.0), P.at(P.filingCabinet('#8f7d6a'), B + 7.7, 0.05, -5.0));
  W.add(P.at(P.wallClock(), B + 0.5, 4.6, -5.4)); pendants(B, -0.4, [-3.5, 3.5]);
  const gauge = boardTex(360, 520, (g, p) => {
    g.fillStyle = '#f4ead4'; g.fillRect(0, 0, 360, 520); g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 350, 510);
    g.fillStyle = INK; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('MONEY RAISED', 180, 62);
    g.fillStyle = '#d8d0bc'; g.fillRect(120, 100, 120, 380); g.fillStyle = '#4f8a4a'; g.fillRect(120, 480 - 380 * p, 120, 380 * p);
    g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(120, 100, 120, 380);
    g.fillStyle = INK; g.font = 'bold 36px Arial'; g.textAlign = 'left'; g.fillText('$3.8M', 252, 124); g.fillText('0', 252, 482);
  });
  const gaugeBoard = panel(2.4, 3.4, gauge.tex); mk(gaugeBoard, B + 3.9, 3.0, -5.38);
  const cal = boardTex(360, 300, (g) => { g.fillStyle = '#f7f0de'; g.fillRect(0, 0, 360, 300); g.fillStyle = '#c43d32'; g.fillRect(0, 0, 360, 90); g.fillStyle = '#fff'; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.fillText('AUGUST', 180, 66); g.fillStyle = INK; g.font = 'bold 120px Arial'; g.fillText('1987', 180, 220); });
  cal.redraw(); const calBoard = panel(2.4, 2.0, cal.tex, '#2b2b2e'); mk(calBoard, B - 3.6, 3.3, -5.38);
  const nameplate = sign('BILL GATES SR.', 1.5, 0.4, {bg: '#f2e6cc', w: 600, h: 160, font: 'bold 58px Arial'}); mk(nameplate, B + 2.4, 2.35, -1.0);
  const inv1 = person('clerk', 'top', 131, B - 3.2, 0.05, -1.1), inv2 = person('red', 'none', 132, B - 0.6, 0.05, -1.1, true), inv3 = person('mustard', 'bowler', 133, B + 0.9, 0.05, -1.1);
  const gates = person('official', 'none', 134, B + 2.4, 0.05, -1.5, true);

  // ======== ROASTING YARD (s09) ========
  const Y = LOC.yard;
  W.add(ground(70, 50, '#b39a72', {x: Y, z: -5, seed: 14, repeat: 8}));
  W.add(facade({w: 22, h: 9, color: '#a86f5c', cols: 4, rows: 2, door: true, seed: 71}).translateX(Y).translateZ(-8));
  W.add(box(22, 9, 10, '#8f6c5e', {x: Y, y: 4.5, z: -13.2, thick: 0.04}));
  const plantSign = sign('ROASTING PLANT', 8, 1.3, {bg: GREEN, fg: CREAM, w: 900, h: 150, font: 'bold 84px Arial'}); mk(plantSign, Y, 7.7, -7.1);
  W.add(cyl(1.0, 1.2, 14, '#9a7a68', {x: Y + 8.5, y: 7, z: -9.5, seg: 14}), cyl(1.15, 1.15, 0.5, '#6b4a3a', {x: Y + 8.5, y: 14.2, z: -9.5, seg: 14}));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + (i % 2); j++) W.add(crate('COFFEE', {x: Y - 7 + i * 1.3, y: 0.6 + j * 1.2, z: -3.2 + (i % 2) * 0.2, ry: (i - 1) * 0.08, color: '#c8a56a'}));
  for (let i = 0; i < 3; i++) { W.add(P.at(P.pallet(), Y + 6 + i * 1.4, 0.05, -3.4)); W.add(P.at(P.barrel([GREEN, '#c43d32', '#d9a441'][i]), Y + 6 + i * 1.4, 0.2, -3.4)); }
  W.add(P.at(P.cone(), Y - 4.4, 0.05, 3.4), P.at(P.cone(), Y + 5.4, 0.05, 3.0), P.at(P.fence(16), Y - 14, 0.05, -2, Math.PI / 2), P.at(P.fence(16), Y + 14, 0.05, -2, Math.PI / 2));
  const truck = P.car(GREEN); truck.scale.set(1.5, 1.4, 1.3); mk(truck, Y - 11, 0, 4, 0.4);
  const ts = sign('COFFEE CO.', 2.6, 0.6, {bg: CREAM, w: 520, h: 120, font: 'bold 64px Arial'}); mk(ts, Y - 10.4, 1.2, 5.35, 0.4);
  for (let i = 0; i < 4; i++) W.add(P.at(P.tree(1.3, 740 + i), Y - 22 + i * 14, 0.05, -11));
  person('mustard', 'cap', 733, Y + 4.2, 0.05, -1.2); person('red', 'cap', 734, Y - 5.0, 0.05, -1.4);
  const popsY = [['THE NAME', Y - 4], ['THE PLANT', Y], ['6 STORES', Y + 4]].map(([txt, x]) => { const s = sign(txt, 3.3, 1.0, {bg: '#f2c12e', w: 660, h: 200, font: 'bold 88px Arial'}); mk(s, x, 2.9, 0.6); const p = cyl(0.06, 0.06, 2.6, '#3a3a3a', {x, y: 1.3, z: 0.55}); W.add(p); s.userData.pole = p; return s; });
  const soldSign = sign('SOLD', 2.2, 1.0, {bg: '#c43d32', fg: '#fff4dc', w: 440, h: 200, font: 'bold 120px Arial'}); mk(soldSign, Y, 5.4, -7.1);

  // ======== ROW OF SHOPS (s02, s11) ========
  const R = LOC.row, NS = 24;
  W.add(ground(420, 220, '#9c958a', {x: R + 100, z: 20, seed: 4, repeat: 30}));
  W.add(box(320, 0.05, 8, '#6e6670', {x: R + 80, y: 0.03, z: 12, edges: false, thick: 0.001}));
  W.add(sidewalk(320, {x: R + 80, z: 5.5, w: 4}));
  const shops = [];
  for (let i = 0; i < NS; i++) {
    const g = new THREE.Group(); g.position.set(R + i * 8.4, 0, 0);
    g.add(cafeFront('STARBUCKS', i % 2 ? '#4f8a4a' : '#2f6d4a'));
    g.add(box(7.4, 6 + (i % 3) * 2, 6, ['#b8775e', '#c98f6b', '#a86f5c'][i % 3], {y: 3 + (i % 3), z: -3.2, thick: 0.03}));
    W.add(g); shops.push(g);
    if (i % 2 === 0) W.add(P.at(P.tree(1.0, 300 + i), R + i * 8.4 + 3.9, 0.25, 6.6));
    if (i % 3 === 0) W.add(lampPost(R + i * 8.4 - 3.9, 6.2, 5));
  }
  for (let i = 0; i < 12; i++) { const h = 20 + (i % 5) * 9; W.add(box(14, h, 12, ['#b9c3c9', '#a9b4bb', '#c4cdd2'][i % 3], {x: R - 20 + i * 24, y: h / 2, z: -40 - (i % 2) * 10, thick: 0.05})); }
  for (let i = 0; i < 9; i++) W.add(cloud(R - 40 + i * 30, 90 + (i % 3) * 10, -110, 7));
  const seattle = sign('SEATTLE', 5.2, 1.4, {bg: '#2f6db3', fg: '#fff', w: 700, h: 190, font: 'bold 100px Arial'}); mk(seattle, R + 14, 5.0, 7.4); W.add(cyl(0.08, 0.08, 4.2, '#3a3a3a', {x: R + 14, y: 2.1, z: 7.4}));
  const nums = [1, 2, 3, 4, 5, 6].map((n, i) => { const s = sign(String(n), 1.3, 1.3, {bg: '#c43d32', fg: '#fff', w: 220, h: 220, font: 'bold 150px Arial'}); mk(s, R + i * 8.4, 6.0, 0.6); return s; });
  const check = sign('$3,800,000', 15, 5.4, {bg: '#f4ead4', w: 1200, h: 430, font: 'bold 190px Arial', sub: 'PAY TO: STARBUCKS OWNERS'}); mk(check, R + 52, 16, 12);
  for (let i = 0; i < 6; i++) person(['green', 'red', 'teal', 'clerk', 'mustard', 'pink'][i], i % 2 ? 'cap' : 'none', 500 + i, R + 4 + i * 8.4, 0.25, 2.4 + (i % 2) * 0.6);

  // ======== per-frame update ========
  const update = (t, cam, shot) => {
    for (const c of chars) c.userData.update(t, cam.position);
    traffic(t, cam);
    // hook: price tag pops on "three"
    pop(tag, t, wordT('hook', 4)); tag.visible = shot === 'hook' ? t >= wordT('hook', 4) : true;
    // schultz moves between locations
    const sp = schultz.position;
    if (shot === 's03') sp.set(cam.position.x + 0.7, 0.25, 6.4);
    else if (shot === 's04' || shot === 's05') sp.set(O - 1.6, 0.05, 2.0);
    else if (shot === 's06' || shot === 's07' || shot === 's08') sp.set(B - 3.8, 0.05, 0.9);
    else if (shot === 's09') sp.set(Y - 1.6, 0.05, 2.4);
    else if (shot === 's10') sp.set(D - 3.4, 0.25, 6.5);
    else sp.set(D - 3.6, 0.25, 6.4);
    schultz.userData.armR.rotation.z = shot === 's08' ? (t > wordT('s08', 6) ? 2.4 : 0) : shot === 's10' ? 2.2 + Math.sin(t * 5) * 0.15 : shot === 's05' ? 0.3 : 0;
    founder.userData.armR.rotation.z = shot === 's04' && t > wordT('s04', 5) ? 1.3 : 0;
    // s02 numbers
    nums.forEach((n, i) => pop(n, t, wordT('s02', 3.6) + i * 0.09, 1));
    // s05
    pop(hurry, t, wordT('s05', 11)); hurry.visible = shot === 's05' ? t >= wordT('s05', 11) : false;
    pop(price, t, wordT('s05', 3)); price.visible = shot === 's05' ? t >= wordT('s05', 3) : shot !== 's04';
    // gauge fills slowly, then complete
    const gp = shot === 's06' ? 0.5 * ease(t, wordT('s06', 4), wordT('s06', 8)) : shot === 's07' ? 0.5 + 0.1 * ease(t, wordT('s07', 6), wordT('s07', 13)) : shot === 's08' ? 0.6 + 0.4 * ease(t, wordT('s08', 5), wordT('s08', 8.5)) : 0;
    if (gp !== gauge._last) { gauge.redraw(gp); gauge._last = gp; }
    // s08 calendar
    pop(calBoard, t, wordT('s08', 1)); calBoard.visible = shot === 's08' ? t >= wordT('s08', 1) : false;
    // s09 pop signs
    popsY.forEach((s, i) => { const t0 = wordT('s09', [3, 6, 9][i]); pop(s, t, t0); s.userData.pole.visible = t >= t0; });
    pop(soldSign, t, wordT('s09', 1)); soldSign.visible = t >= wordT('s09', 1);
    // s11: shops multiply, check appears
    shops.forEach((g, i) => { if (i < 6) return; const t0 = wordT('s11', 4) + (i - 6) * 0.05; const k = shot === 's11' ? ease(t, t0, t0 + 0.4) : 0; g.visible = k > 0.01; g.scale.set(1, Math.max(0.001, k), 1); });
    pop(check, t, wordT('s11', 9)); check.visible = shot === 's11' ? t >= wordT('s11', 9) : false;
  };
  return {group: W, update};
}
