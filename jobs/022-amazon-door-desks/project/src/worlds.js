import * as THREE from 'three';
import {INK, rng, toon, box, cyl, sign, facade, lampPost, crate, ground, sidewalk, cloud, paintTex, ink} from './kit.js';
import {character} from './char.js';
import {wordT} from './camera.js';
import * as P from './props.js';

export const LOC = {work: 0, garage: 150, street: 300, grown: 600, talk: 900, award: 1050, modern: 1200};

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


// a flat house door (panels + knob hole), lying in the x/z plane
function doorSlab(len = 2.5, dep = 1.1, color = '#e3a862') {
  const g = new THREE.Group(); const kx = len / 2.5, kz = dep / 1.1;
  g.add(box(len, 0.12, dep, color, {thick: 0.028}));
  // six raised door panels with dark mouldings
  for (const [x, pw] of [[-0.86, 0.52], [-0.22, 0.58], [0.43, 0.54]]) for (const z of [-0.255, 0.255]) {
    g.add(box(pw * kx, 0.022, 0.4 * kz, '#7c4824', {x: x * kx, y: 0.066, z: z * kz, thick: 0.007}));
    g.add(box((pw - 0.13) * kx, 0.026, 0.28 * kz, '#c9884a', {x: x * kx, y: 0.076, z: z * kz, thick: 0.007}));
  }
  const kn = len / 2 - 0.2;
  g.add(box(0.17, 0.02, 0.36 * kz, '#d9a933', {x: kn, y: 0.07, thick: 0.008}), cyl(0.045, 0.045, 0.09, '#d9a933', {x: kn, y: 0.11, z: -0.06 * kz, thick: 0.008}));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 12), toon('#ffd65a')); ball.position.set(kn, 0.19, -0.06 * kz); ink(ball, 0.012, false); g.add(ball);
  g.add(cyl(0.025, 0.025, 0.012, '#2b1d17', {x: kn, y: 0.086, z: 0.1 * kz, thick: 0.002}));
  return g;
}
const post = () => box(0.15, 0.9, 0.15, '#ecca8c', {thick: 0.018});
function doorDesk(len = 2.5, dep = 1.1) {
  const g = new THREE.Group();
  const top = doorSlab(len, dep); top.position.y = 0.96; g.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (len / 2 - 0.14), z = sz * (dep / 2 - 0.13);
    const p = post(); p.position.set(x, 0.45, z); g.add(p);
    g.add(box(0.26, 0.05, 0.19, '#9aa3ab', {x: x - sx * 0.12, y: 0.875, z, thick: 0.008}), box(0.05, 0.24, 0.19, '#9aa3ab', {x: x - sx * 0.1, y: 0.78, z, thick: 0.008}));
  }
  return g;
}
function computer() {
  const g = new THREE.Group();
  g.add(box(0.56, 0.44, 0.42, '#e8dfc6', {y: 0.3}), box(0.44, 0.31, 0.02, '#3f7f9a', {y: 0.31, z: 0.215, thick: 0.006}), box(0.28, 0.08, 0.28, '#d8ceb2', {y: 0.04}), box(0.52, 0.04, 0.2, '#d8ceb2', {y: 0.02, z: 0.38}));
  for (let i = 0; i < 4; i++) g.add(box(0.3 - (i % 2) * 0.08, 0.018, 0.005, '#cfeef5', {x: -0.04, y: 0.4 - i * 0.06, z: 0.228, edges: false, thick: 0.001}));
  return g;
}
function books(n, seed) {
  const g = new THREE.Group(); const r = rng(seed); const cols = ['#c43d32', '#2f6db3', '#4f8a4a', '#d9a441', '#7a4f73', '#e6d9b8'];
  for (let i = 0; i < n; i++) g.add(box(0.5 + r() * 0.15, 0.11, 0.36, cols[Math.floor(r() * 6)], {x: (r() - 0.5) * 0.1, y: 0.06 + i * 0.115, ry: (r() - 0.5) * 0.5, thick: 0.01}));
  return g;
}
function plant(x, z, W) { const g = new THREE.Group(); g.add(cyl(0.32, 0.25, 0.6, '#b35a3a', {y: 0.3})); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), toon(i % 2 ? '#4f8a4a' : '#62a257')); l.position.set(Math.cos(i * 1.7) * 0.25, 0.8 + (i % 3) * 0.22, Math.sin(i * 1.7) * 0.25); ink(l, 0.015, false); g.add(l); } g.position.set(x, 0.05, z); W.add(g); }

export function buildWorld() {
  const W = new THREE.Group();
  const chars = [];
  const wallSign = (txt, w, h, x, y, z, o = {}) => { const s = sign(txt, w, h, {w: 80 * w * 4, h: 80 * h * 4, font: `bold ${Math.round(h * 80 * 4 * (o.sub ? 0.36 : 0.52))}px Arial, sans-serif`, ...o}); s.position.set(x, y, z); W.add(s); return s; };
  const person = (o, x, z, y = 0.05) => { const c = character(o); c.position.set(x, y, z); W.add(c); chars.push(c); return c; };
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; W.add(o); return o; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const board = (w, h, tx) => { const m = box(w, h, 0.1, '#ffffff', {thick: 0.03}); const e = toon('#6b4a36'); m.material = [e, e, e, e, new THREE.MeshBasicMaterial({map: tx}), e]; return m; };
  const lamps = (O, y = 5.6) => { for (const x of [O - 3, O + 3]) { W.add(cyl(0.02, 0.02, 0.9, '#2b2b2e', {x, y: y - 0.2, z: -2})); W.add(cyl(0.15, 0.45, 0.35, '#2f5d62', {x, y: y - 0.75, z: -2, seg: 14})); } };
  const founderLook = (seed) => ({palette: 'navy', hat: 'none', glasses: false, seed});
  const deskStuff = (d, seed) => { const c = computer(); c.position.set(-0.55, 1.03, -0.12); c.rotation.y = 0.25; const pp = P.papers(5, seed); pp.position.set(0.1, 1.035, 0.12); const m = P.mug('#e0533d'); m.position.set(0.45, 1.03, 0.2); m.scale.setScalar(1.4); d.add(c, pp, m); return {c, pp, m}; };

  // ======== 1995 WORKROOM ========
  const A = LOC.work;
  W.add(room(A, {w: 18, h: 6, d: 11, wall: '#8fc4c0', floor: '#a7764e', seed: 8}));
  lamps(A, 6);
  const main = add(doorDesk(), A, 0.05, -0.4); const stuff = deskStuff(main, 3);
  wallSign('AMAZON.COM', 3.8, 0.95, A - 0.2, 3.75, -5.35, {bg: '#f4ead4'});
  const cal = wallSign('1995', 1.8, 1.15, A + 2.9, 2.9, -2.9, {bg: '#fff4cf', sub: 'SUMMER'}); cal.visible = false;
  const online = wallSign('BOOKS ONLINE', 2.7, 0.7, A + 0.9, 2.1, -2.4, {bg: '#bfe3f0'}); online.visible = false;
  W.add(P.at(P.bookshelf(4), A - 3.4, 0.05, -5.15), P.at(P.bookshelf(5), A + 3.4, 0.05, -5.15), P.at(P.bookshelf(6), A - 6.2, 0.05, -5.15), P.at(P.bookshelf(9), A + 6.2, 0.05, -5.15), P.at(P.wallClock(), A + 1.9, 4.9, -5.4), P.at(P.rug(4.4, 2.4, '#33607a', '#d9a441'), A, 0.05, -0.5));
  [[-2.3, -0.6, 7], [-2.9, 0.4, 4], [2.2, -1.2, 9], [2.9, 0.2, 5], [-1.7, -3.2, 8], [1.5, -3.6, 6], [-4.2, -2, 10], [4.4, -2.4, 8]].forEach(([x, z, n], i) => add(books(n, 20 + i), A + x, 0.05, z));
  for (const [x, y, z, s, lb] of [[3.9, 0.4, -0.9, 0.75, 'BOOKS'], [-3.8, 0.4, -0.4, 0.75, 'BOOKS'], [-3.7, 1.1, -0.5, 0.6, 'SHIP'], [2.0, 0.28, 0.9, 0.5, 'BOOKS']]) W.add(crate(lb, {x: A + x, y, z, s, ry: x * 0.1}));
  W.add(P.at(P.poster('READ!', 0.9, 1.2), A - 1.9, 2.5, -5.38), P.at(P.poster('SHIP IT', 0.9, 1.2, '#e8a98a'), A + 1.7, 2.5, -5.38));
  const boss = person(founderLook(11), A + 0.12, -1.45);
  const team = [person({palette: 'teal', seed: 12}, A - 1.35, -1.7), person({palette: 'pink', glasses: true, seed: 13}, A + 1.2, -1.8), person({palette: 'mustard', hat: 'cap', seed: 14}, A - 1.9, 0.0), person({palette: 'engineer', seed: 15}, A + 1.85, -0.3)];
  const nameTag = wallSign('JEFF BEZOS', 1.5, 0.36, A - 0.15, 2.5, -1.4, {bg: '#ffffff'}); nameTag.visible = false;
  const handT = tex(400, 400, (g, w, h) => { g.fillStyle = '#fff4cf'; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.lineCap = 'round'; const fingers = [[130, 215, 95, 90], [175, 200, 165, 55], [225, 200, 235, 60], [272, 215, 305, 100], [130, 285, 60, 215]]; for (const [col, lw] of [[INK, 54], ['#f2c9a5', 34]]) { g.strokeStyle = col; g.lineWidth = lw; for (const [a, b, c, d] of fingers) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } } g.fillStyle = '#f2c9a5'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(200, 270, 95, 85, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.fillText('TINY TEAM', 200, 385); });
  const hand = board(1.4, 1.4, handT); add(hand, A + 0.9, 3.35, -2.2); hand.visible = false;
  const legTag = wallSign('WOODEN LEGS', 0.92, 0.24, A + 0.4, 1.58, -0.1, {bg: '#ffd84a'}); legTag.visible = false;
  const wob = [wallSign('WOBBLE!', 1.35, 0.46, A - 0.8, 2.85, -0.7, {bg: '#ffd84a'}), wallSign('SHAKE!', 1.2, 0.46, A + 0.9, 2.45, -0.6, {bg: '#f2a03d'}), wallSign('RATTLE!', 1.3, 0.46, A - 0.1, 3.4, -0.8, {bg: '#e0533d', fg: '#ffffff'})]; wob.forEach((s) => { s.visible = false; });

  // ======== GARAGE BUILD CORNER ========
  const G = LOC.garage;
  W.add(room(G, {w: 16, h: 6, d: 11, wall: '#e2a766', floor: '#8d8b86', seed: 15}));
  lamps(G, 6);
  W.add(P.at(P.toolRack(3), G - 2.6, 2.4, -5.35), P.at(P.toolRack(7), G + 2.6, 2.4, -5.35), P.at(P.ladder(3.2), G - 4.3, 0.05, -4.6), P.at(P.toolbox(), G - 1.8, 0.05, 0.7), P.at(P.barrel('#2f6db3'), G + 4.2, 0.05, -3.8), P.at(P.barrel('#c43d32'), G - 4.4, 0.05, -1.4), P.at(P.wallClock(), G, 4.8, -5.4), P.at(P.bookshelf(12), G + 5.4, 0.05, -5.15), P.at(P.filingCabinet(), G - 6, 0.05, -4.8));
  for (let i = 0; i < 4; i++) W.add(box(2.6, 0.12, 0.18, '#ecca8c', {x: G - 1.2 + i * 0.12, y: 0.15 + i * 0.13, z: -4.3, thick: 0.012}));
  [[-3.2, -2.8, 6], [3.1, -1.8, 8], [2.7, 0.6, 3]].forEach(([x, z, n], i) => add(books(n, 40 + i), G + x, 0.05, z));
  W.add(crate('BOOKS', {x: G + 3.9, y: 0.45, z: -0.8, s: 0.8}), crate('BOOKS', {x: G - 3.3, y: 0.45, z: 0.2, s: 0.8}));
  W.add(P.at(P.poster('BUILD IT', 1.0, 1.3, '#bfe3f0'), G + 0.2, 2.7, -5.38));
  W.add(P.at(P.rug(5.2, 3.2, '#33607a', '#d9a441'), G + 0.2, 0.05, 0.0), P.at(P.toolbox(), G - 0.9, 0.12, 0.85, 0.3), P.at(P.barrel('#4f8a4a'), G + 2.6, 0.05, 0.3), P.at(P.cone(), G - 2.2, 0.05, 1.1));
  add(books(4, 45), G + 1.2, 0.1, 0.9);
  const builder = person(founderLook(21), G + 1.7, -1.3);
  // door carried upright
  const carried = new THREE.Group(); const cs = doorSlab(2.2, 1.0); cs.rotation.set(Math.PI / 2, 0, 0); const cs2 = new THREE.Group(); cs2.add(cs); cs2.rotation.z = Math.PI / 2; cs2.position.y = 1.15; carried.add(cs2); W.add(carried);
  const bPosts = [[-1.11, 0.42], [1.11, 0.42], [-1.11, -0.42], [1.11, -0.42]].map(([x, z]) => { const p = post(); p.position.set(G + x, 0.5, -0.4 + z); W.add(p); return p; });
  const bTop = doorSlab(); W.add(bTop);
  const legsTag = wallSign('+ LEGS', 1.0, 0.4, G - 0.6, 2.35, -0.6, {bg: '#ffd84a'}); legsTag.visible = false;
  const done = wallSign('DONE!', 1.5, 0.6, G - 0.2, 2.4, -0.5, {bg: '#4f8a4a', fg: '#ffffff'}); done.visible = false;

  // ======== STREET: HOME DEPOT ACROSS THE ROAD ========
  const S = LOC.street;
  W.add(street(S, {seed: 23}));
  W.add(box(13, 7.6, 0.5, '#c9774a', {x: S, y: 3.8, z: 21.0, thick: 0.05}), box(13.6, 0.5, 1.2, '#8c5a4a', {x: S, y: 7.8, z: 20.8}));
  const front = (m) => { m.rotation.y = Math.PI; return m; };
  front(wallSign('THE HOME DEPOT', 7.6, 1.25, S, 4.9, 20.65, {bg: '#f7efd9'}));
  front(wallSign('HARDWARE  •  LUMBER', 5.2, 0.55, S, 3.75, 20.68, {bg: '#2f5d62', fg: '#ffffff'}));
  for (const x of [-4.8, 4.8]) W.add(box(2.2, 2.0, 0.1, '#9fd0dd', {x: S + x, y: 1.5, z: 20.68}));
  W.add(box(11, 0.18, 1.5, '#3e5a7a', {x: S, y: 3.15, z: 20.1}));
  [0.75, 1.5, 2.25].forEach((x, i) => { const d = new THREE.Group(); const sl = doorSlab(2.2, 0.68, ['#d08f4e', '#b9763c', '#dca262'][i]); sl.rotation.set(-Math.PI / 2, 0, 0); const h = new THREE.Group(); h.add(sl); h.rotation.z = Math.PI / 2; d.add(h); add(d, S + x, 1.35, 20.1); });
  const fancy = new THREE.Group(); fancy.add(box(1.7, 0.14, 0.8, '#6b2f26', {y: 1.05}), box(0.45, 0.98, 0.72, '#7d3a2c', {x: -0.58, y: 0.5}), box(0.45, 0.98, 0.72, '#7d3a2c', {x: 0.58, y: 0.5})); for (const x of [-0.58, 0.58]) for (let i = 0; i < 3; i++) fancy.add(box(0.2, 0.05, 0.04, '#e6bd52', {x, y: 0.28 + i * 0.28, z: -0.39, thick: 0.004})); add(fancy, S - 1.55, 0.25, 19.5);
  const tagD = front(wallSign('DOORS: $', 2.0, 0.72, S + 1.5, 2.9, 19.3, {bg: '#7ed07a'})); tagD.visible = false;
  const tagF = front(wallSign('DESKS: $$$', 2.1, 0.68, S - 1.45, 2.05, 19.0, {bg: '#e0533d', fg: '#ffffff'})); tagF.visible = false;
  const shopper = person(founderLook(31), S + 0.05, 18.5, 0.25);
  const walkers = [person({palette: 'red', seed: 32}, S - 3.6, 18.6, 0.25), person({palette: 'teal', hat: 'cap', seed: 33}, S + 5, 17.6, 0.25), person({palette: 'pink', seed: 34}, S - 6, 17.8, 0.25)];
  W.add(P.at(P.tree(1.1, 4), S - 5.2, 0.25, 17.2), P.at(P.tree(1.0, 5), S + 6.4, 0.25, 17.4), P.at(P.hydrant(), S - 2.9, 0.25, 17.0), P.at(P.trashCan(), S + 4.1, 0.25, 19.9), P.at(P.bench(), S - 4.6, 0.25, 19.8), P.at(P.newsBox(), S + 6.0, 0.25, 7.0));
  W.add(P.at(P.pallet(), S - 3.5, 0.25, 17.8), P.at(P.beamStack(4, 1.6), S - 3.5, 0.45, 17.8), P.at(P.cone(), S - 1.7, 0.25, 17.4), P.at(P.cone(), S + 1.7, 0.25, 17.3), P.at(P.toolbox(), S + 3.0, 0.25, 17.8));
  W.add(crate('LUMBER', {x: S - 3.1, y: 0.75, z: 19.2, s: 1.0}), crate('NAILS', {x: S + 3.5, y: 0.65, z: 19.6, s: 0.8}));
  for (const c of [shopper, ...walkers]) { c.rotation.y = Math.PI; c.userData.yaw = Math.PI; }
  const cars = [add(P.car('#2f6db3', {seed: 3}), S - 7.5, 0.05, 14.4), add(P.car('#d9a441', {taxi: true, seed: 4}), S + 8, 0.05, 9.8)];
  for (let i = 0; i < 6; i++) W.add(cloud(S - 70 + i * 28, 70 + (i % 2) * 10, 130, 6));

  // ======== GROWN OFFICE: ROWS OF DOOR DESKS ========
  const R = LOC.grown;
  W.add(room(R, {w: 20, h: 7, d: 16, wall: '#9db7d9', floor: '#9b7048', seed: 28}));
  for (const x of [-6, -2, 2, 6]) { W.add(box(2.4, 2.2, 0.1, '#cdeefb', {x: R + x, y: 3.4, z: -7.9})); W.add(box(0.1, 2.2, 0.12, '#f4ead4', {x: R + x, y: 3.4, z: -7.86})); }
  wallSign('AMAZON.COM', 4.2, 0.95, R, 5.6, -7.85, {bg: '#f4ead4'});
  const rows = []; let k = 0;
  for (const z of [1.0, -2.0, -5.0]) for (const x of [-3.1, 0, 3.1]) {
    const g = new THREE.Group(); const d = doorDesk(2.3, 1.05); deskStuff(d, 50 + k); g.add(d);
    const c = character({palette: ['teal', 'pink', 'mustard', 'engineer', 'red', 'clerk', 'welder', 'student', 'official'][k], glasses: k % 3 === 0, seed: 60 + k}); c.position.set(0.2, 0, -0.85); g.add(c); chars.push(c);
    add(g, R + x, 0.05, z); rows.push(g); k++;
  }
  for (const x of [-6.2, 6.2]) { W.add(P.at(P.bookshelf(13), R + x, 0.05, -7.6)); plant(R + x, -0.5, W); add(books(8, 70 + x), R + x * 0.8, 0.05, -3.4); W.add(crate('BOOKS', {x: R + x * 0.85, y: 0.45, z: 1.6, s: 0.8})); }
  const still = wallSign('STILL DOOR DESKS', 3.3, 0.65, R, 3.55, -2.6, {bg: '#ffd84a'}); still.visible = false;

  // ======== INTERVIEW SET ========
  const T = LOC.talk;
  W.add(room(T, {w: 18, h: 7, d: 11, wall: '#3d4a7a', floor: '#6a4b58', seed: 37}));
  for (const x of [-5, -3.9, 3.9, 5]) W.add(box(0.8, 6.4, 0.3, '#a8433a', {x: T + x, y: 3.2, z: -5.2}));
  W.add(P.at(P.rug(7, 4, '#2e3f6b', '#d9a441'), T, 0.05, 0));
  const tdesk = add(doorDesk(2.2, 1.0), T - 0.35, 0.05, -0.4); const mic = cyl(0.03, 0.03, 0.35, '#2b2b2e', {x: 0.35, y: 1.2}); tdesk.add(mic, box(0.12, 0.16, 0.12, '#2b2b2e', {x: 0.35, y: 1.42})); const tm = P.mug('#d9a441'); tm.position.set(-0.6, 1.03, 0.1); tm.scale.setScalar(1.5); tdesk.add(tm);
  const speaker = person(founderLook(41), T - 0.5, -1.3);
  person({palette: 'clerk', glasses: true, seed: 42}, T + 1.2, -0.4);
  const tv = new THREE.Group(); tv.add(box(0.5, 0.4, 0.7, '#2b2b2e', {y: 1.45}), cyl(0.13, 0.13, 0.25, '#55606a', {y: 1.45, z: -0.45}), cyl(0.03, 0.03, 1.3, '#55606a', {y: 0.65}), box(0.9, 0.06, 0.1, '#55606a', {y: 0.05}), box(0.1, 0.07, 0.07, '#e0533d', {x: 0.2, y: 1.7})); add(tv, T - 2.2, 0.05, 0.4, 0.8);
  for (const x of [-3, 3]) { W.add(cyl(0.04, 0.04, 2.8, '#2b2b2e', {x: T + x, y: 1.4, z: -2})); W.add(box(0.6, 0.5, 0.3, '#2b2b2e', {x: T + x, y: 2.95, z: -2})); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.36), new THREE.MeshBasicMaterial({color: '#fff0b8'})); l.position.set(T + x, 2.95, -1.84); W.add(l); }
  plant(T + 2.9, -3.2, W); plant(T - 2.9, -3.6, W); W.add(P.at(P.bookshelf(15), T, 0.05, -5.15));
  const symbol = wallSign('A SYMBOL', 2.2, 0.62, T - 0.05, 4.1, -2.5, {bg: '#ffd84a'}); symbol.visible = false;
  const yes = wallSign('CUSTOMERS ✓', 1.65, 0.6, T + 0.9, 3.15, -2.4, {bg: '#4f8a4a', fg: '#ffffff', font: 'bold 70px Arial'}); yes.visible = false;
  const no = wallSign('FANCY STUFF ✗', 1.65, 0.6, T - 1.0, 3.15, -2.4, {bg: '#c8463a', fg: '#ffffff', font: 'bold 64px Arial'}); no.visible = false;

  // ======== AWARD STAGE ========
  const D = LOC.award;
  W.add(room(D, {w: 18, h: 7, d: 11, wall: '#7a4f73', floor: '#8a5a3b', seed: 44}));
  W.add(box(5, 0.35, 3, '#a8433a', {x: D, y: 0.2, z: -1.4}), box(0.9, 1.0, 0.7, '#f4ead4', {x: D, y: 0.85, z: -0.7}));
  const trophy = new THREE.Group(); const ts = doorSlab(1.05, 0.58, '#f0b54a'); ts.rotation.set(Math.PI / 2, 0, 0); const th = new THREE.Group(); th.add(ts); th.rotation.z = Math.PI / 2; th.position.y = 0.66; trophy.add(th, box(0.75, 0.14, 0.4, '#5a3a26', {y: 0.07})); add(trophy, D, 1.36, -0.7);
  const awardSign = wallSign('DOOR DESK AWARD', 3.6, 0.75, D, 3.95, -2.4, {bg: '#f2d36b'}); awardSign.visible = false;
  const prices = wallSign('LOWER PRICES ↓', 1.9, 0.48, D + 0.55, 3.0, -1.5, {bg: '#7ed07a'}); prices.visible = false;
  const winner = person({palette: 'teal', glasses: true, seed: 51}, D - 1.35, -0.8, 0.38);
  const fan = person({palette: 'mustard', seed: 52}, D + 1.35, -0.9, 0.38);
  person({palette: 'pink', seed: 53}, D - 2.4, -2.2, 0.38); person({palette: 'red', glasses: true, seed: 54}, D + 2.4, -2.3, 0.38);
  const bulbs = []; for (let i = 0; i < 17; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({color: '#ffe2a6'})); l.position.set(D - 4 + i * 0.5, 5.0 + Math.sin(i * 0.8) * 0.18, -3); W.add(l); bulbs.push(l); }
  for (const x of [-4.3, -3.5, 3.5, 4.3]) W.add(box(0.7, 6.6, 0.3, '#a8433a', {x: D + x, y: 3.3, z: -4.9}));
  const conf = []; const cr = rng(9); for (let i = 0; i < 70; i++) { const m = box(0.07, 0.1, 0.01, ['#ffd84a', '#e0533d', '#7ed07a', '#7fc4f0'][i % 4], {edges: false, thick: 0.001}); m.userData.s = [cr(), cr(), cr()]; W.add(m); conf.push(m); }

  // ======== MODERN OFFICE ========
  const M = LOC.modern;
  W.add(room(M, {w: 18, h: 6, d: 11, wall: '#e9dcc3', floor: '#7d5a40', seed: 61}));
  const cityT = tex(1400, 700, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f9be0'); gr.addColorStop(1, '#ffd9a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 26; i++) { const bw = 60 + r() * 60, bh = 150 + r() * 400, x = i * 55 - 20; g.fillStyle = ['#5c6f95', '#7a86a8', '#8e6f86', '#4d5c80'][i % 4]; g.fillRect(x, h - bh, bw, bh); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, h - bh, bw, bh); g.fillStyle = '#ffe2a6'; for (let y = h - bh + 15; y < h - 20; y += 32) for (let xx = x + 10; xx < x + bw - 14; xx += 24) if (r() > 0.45) g.fillRect(xx, y, 10, 14); } });
  add(board(8, 4, cityT), M, 3.1, -5.35); for (const x of [-4, -1.33, 1.33, 4]) W.add(box(0.14, 4.1, 0.14, '#4b4f55', {x: M + x, y: 3.1, z: -5.25}));
  const mdesk = add(doorDesk(), M, 0.05, -0.4); deskStuff(mdesk, 66);
  const rich = person(founderLook(61), M + 0.25, -1.45);
  plant(M - 2.3, -2.2, W); plant(M + 2.4, -2.6, W); W.add(P.at(P.bookshelf(17), M - 5.8, 0.05, -5.15), P.at(P.bookshelf(18), M + 5.8, 0.05, -5.15), P.at(P.rug(6, 3.6, '#2e3f6b', '#d9a441'), M, 0.05, 0.2), P.at(P.filingCabinet(), M - 3.6, 0.05, -3.4));
  add(books(6, 80), M + 2.1, 0.05, -0.6); add(books(4, 81), M - 2.0, 0.05, 0.2);
  person({palette: 'pink', glasses: true, seed: 62}, M - 3.1, -1.6); person({palette: 'teal', seed: 63}, M + 3.3, -1.2);
  const stillT = wallSign('STILL A DOOR', 2.1, 0.5, M, 2.85, -1.6, {bg: '#ffd84a'}); stillT.visible = false;
  const follow = wallSign('FOLLOW', 2.7, 1.2, M, 3.3, -1.5, {bg: '#e0533d', fg: '#ffffff', sub: 'MORE SNEAKY DEALS'}); follow.visible = false;

  const pop = (s, t, at, on = true) => { s.visible = on && t >= at; if (s.visible) { const k = ease(t, at, at + 0.22); s.scale.setScalar(0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.18); } };
  const update = (t, cam, shot) => {
    for (const c of chars) c.userData.update(t, cam.position, c.userData.yaw || 0);
    const in_ = (...a) => a.includes(shot);
    // workroom
    pop(legTag, t, wordT('s02', 3), in_('s02'));
    pop(cal, t, wordT('s03', 4), in_('s03')); pop(online, t, wordT('s03', 13), in_('s03'));
    pop(nameTag, t, wordT('s04', 0), in_('s04')); pop(hand, t, wordT('s04', 6), in_('s04'));
    team.forEach((c, i) => { c.visible = !in_('hook', 's02'); if (in_('s02')) c.visible = i < 2; });
    const shaking = shot === 's08' ? ease(t, wordT('s08', 3), wordT('s08', 4)) : 0;
    main.rotation.z = Math.sin(t * 23) * 0.06 * shaking; main.rotation.x = Math.sin(t * 31) * 0.025 * shaking;
    stuff.m.position.y = 1.03 + Math.abs(Math.sin(t * 17)) * 0.22 * shaking; stuff.m.rotation.z = Math.sin(t * 19) * 0.5 * shaking;
    stuff.pp.position.y = 1.035 + Math.abs(Math.sin(t * 13)) * 0.12 * shaking; stuff.c.rotation.z = Math.sin(t * 21) * 0.09 * shaking;
    [4, 6, 8].forEach((n, i) => pop(wob[i], t, wordT('s08', n), in_('s08')));
    boss.userData.armR.rotation.z = shot === 's08' ? 2.3 + Math.sin(t * 9) * 0.25 : shot === 'hook' ? 1.0 + Math.sin(t * 5) * 0.2 : boss.userData.armR.rotation.z;
    boss.userData.armL.rotation.z = shot === 's08' ? -2.3 - Math.sin(t * 9) * 0.25 : boss.userData.armL.rotation.z;
    // garage: carry the door in, then build
    const walk = shot === 's06' ? ease(t, wordT('s06', 0) - 0.4, wordT('s06', 6)) : 1;
    builder.position.x = G + 2.9 - walk * 1.2; builder.position.y = 0.05 + (shot === 's06' && walk < 1 ? Math.abs(Math.sin(t * 8)) * 0.08 : 0);
    carried.visible = shot === 's06'; carried.position.set(builder.position.x - 0.85, builder.position.y + 0.1, -0.7); carried.rotation.z = Math.sin(t * 8) * 0.04 * (1 - walk);
    bPosts.forEach((p, i) => {
      if (shot === 's07') pop(p, t, wordT('s07', i) - 0.08);
      else { p.visible = shot === 's06' && t >= wordT('s06', 7) + i * 0.08; p.scale.setScalar(1); }
    });
    const drop = ease(t, wordT('s07', 4), wordT('s07', 6));
    bTop.visible = shot === 's07' && t >= wordT('s07', 4); bTop.position.set(G, 1.01 + (1 - drop) * 1.7, -0.4);
    pop(legsTag, t, wordT('s06', 7), in_('s06')); pop(done, t, wordT('s07', 9) - 0.05, in_('s07'));
    builder.userData.armR.rotation.z = shot === 's07' && t > wordT('s07', 8) ? 2.4 + Math.sin(t * 8) * 0.2 : 0;
    builder.userData.armL.rotation.z = shot === 's06' ? -1.5 : 0;
    // street
    pop(tagD, t, wordT('s05', 12), in_('s05')); pop(tagF, t, wordT('s05', 14), in_('s05'));
    shopper.userData.armL.rotation.z = shot === 's05' ? -1.6 - Math.sin(t * 5) * 0.2 : 0;
    walkers.forEach((c, i) => { c.position.x = S + [-3.9, 5.2, -6.2][i] + (shot === 's05' ? (t - wordT('s05', 0)) * [0.25, -0.35, 0.4][i] : 0); });
    cars[0].position.x = S - 9 + (t - wordT('s05', 0)) * 0.8;
    // grown office: desks arrive one by one
    rows.forEach((g, i) => { const at = wordT('s09', 0) - 0.3 + [3, 4, 5, 0, 1, 2, 6, 7, 8].indexOf(i) * 0.14; g.visible = i < 3 || t >= at; const k = i < 3 ? 1 : ease(t, at, at + 0.25); g.position.y = 0.05 + (1 - k) * 1.5; });
    pop(still, t, wordT('s09', 6), in_('s09'));
    // interview
    pop(symbol, t, wordT('s10', 4), in_('s10')); pop(yes, t, wordT('s10', 11), in_('s10')); pop(no, t, wordT('s10', 15), in_('s10'));
    speaker.userData.armR.rotation.z = shot === 's10' ? 1.1 + Math.sin(t * 4) * 0.35 : 0;
    // award
    const up = ease(t, wordT('s11', 2), wordT('s11', 5));
    trophy.position.y = 1.36 + (1 - up) * 0.25 + Math.sin(t * 3) * 0.03; trophy.rotation.y = Math.sin(t * 1.8) * 0.45;
    pop(awardSign, t, wordT('s11', 4), in_('s11')); pop(prices, t, wordT('s11', 11), in_('s11'));
    winner.userData.armR.rotation.z = 2.2 + Math.sin(t * 8) * 0.3; fan.userData.armL.rotation.z = -2.2 - Math.sin(t * 8 + 1) * 0.3;
    bulbs.forEach((b, i) => b.scale.setScalar(1 + 0.25 * Math.sin(t * 6 + i)));
    conf.forEach((m) => { const [a, b, c] = m.userData.s; const f = (t * (0.18 + 0.12 * a) + b) % 1; m.visible = shot === 's11' && t > wordT('s11', 4); m.position.set(D - 3 + a * 6, 5.5 - f * 5.4, -2.2 + c * 3); m.rotation.set(t * 3 * c, t * 2 * a, t * 4 * b); });
    // modern office
    pop(stillT, t, wordT('s12', 10), in_('s12')); pop(follow, t, wordT('s13', 0), in_('s13'));
    rich.userData.armR.rotation.z = shot === 's13' ? 2.4 + Math.sin(t * 8) * 0.3 : shot === 's12' ? 0.9 + Math.sin(t * 4) * 0.2 : 0;
  };
  return {group: W, update};
}
