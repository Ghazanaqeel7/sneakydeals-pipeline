import * as THREE from 'three';
import timing from './timing.json';

// monotone cubic time warp: beat times per path key -> path position 0..1 (ease in/out)
export function warpU(T, t) {
  const n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
  const sec = []; for (let i = 0; i < n - 1; i++) sec.push((1 / (n - 1)) / (T[i + 1] - T[i]));
  const m = [0]; for (let i = 1; i < n - 1; i++) m.push(2 * sec[i - 1] * sec[i] / (sec[i - 1] + sec[i])); m.push(0);
  let i = 0; while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) + (x3 - x2) * h * m[i + 1];
}

const S = Object.fromEntries(timing.shots.map((s) => [s.key, s]));
const keys = timing.shots.map((s) => s.key);
// cut = midway between the end of one sentence and the start of the next
export const CUTS = keys.map((k, i) => (i === 0 ? 0 : (timing.shots[i - 1].end + timing.shots[i].start) / 2));
export const END = timing.duration;
// word time: proportional position of word index (0-based) inside a sentence
export const wordT = (key, idx) => S[key].start + (S[key].end - S[key].start) * idx / S[key].words;

// light presets
export const LIGHTS = {
  night: {sun: '#a9b8ff', si: 1.0, sky: '#4a50a0', gnd: '#2a2030', hi: 1.0, fog: '#232856', near: 120, far: 420, sunOff: [-40, 90, 50], shadow: 70, top: '#0b1030', hor: '#3e3f86', pt: null},
  day: {sun: '#fff0cf', si: 2.6, sky: '#a9d8ff', gnd: '#d9a878', hi: 1.15, fog: '#cfe7f7', near: 160, far: 650, sunOff: [-50, 90, 60], shadow: 80, top: '#3d8fe0', hor: '#cde9f8', pt: null},
  storm: {sun: '#cdd3de', si: 1.1, sky: '#8a95a6', gnd: '#4a4f58', hi: 1.0, fog: '#66738a', near: 45, far: 260, sunOff: [-40, 80, 40], shadow: 80, top: '#3c4454', hor: '#7d889a', pt: null},
  office: {sun: '#fff4e4', si: 1.6, sky: '#f4fbff', gnd: '#b48a62', hi: 1.05, fog: '#efe2cb', near: 30, far: 90, sunOff: [-6, 9, 7], shadow: 10, top: '#7fb7e6', hor: '#d6ecf6', pt: {c: '#ffc77a', i: 7, p: [-2.5, 3.6, 0.5], d: 14}},
  yard: {sun: '#ffe7bd', si: 2.5, sky: '#b5dcff', gnd: '#d1ad7c', hi: 1.15, fog: '#e2e3d4', near: 70, far: 260, sunOff: [-14, 22, 14], shadow: 20, top: '#3d8fe0', hor: '#d9ecf5', pt: null},
  joint: {sun: '#ffe0b0', si: 2.3, sky: '#c4c8dc', gnd: '#5a5662', hi: 1.3, fog: '#4a4a58', near: 30, far: 80, sunOff: [-7, 12, 9], shadow: 12, top: '#222', hor: '#333', pt: {c: '#ffb066', i: 16, p: [-3.2, 4.6, -1.5], d: 12}},
  weather: {sun: '#eef2ff', si: 1.4, sky: '#eef3f6', gnd: '#8f7b66', hi: 1.1, fog: '#e3e7e1', near: 30, far: 90, sunOff: [-6, 9, 7], shadow: 10, top: '#56606e', hor: '#9aa4b0', pt: {c: '#ffd58a', i: 5, p: [0, 3.8, 0], d: 14}},
  hall: {sun: '#fff4e4', si: 1.8, sky: '#dfe6ff', gnd: '#6a5a70', hi: 1.1, fog: '#2c3150', near: 60, far: 160, sunOff: [-8, 14, 10], shadow: 20, top: '#222a4a', hor: '#3a4070', pt: {c: '#ffd9a0', i: 10, p: [0, 6, 2], d: 30}},
  shop: {sun: '#fff0cf', si: 2.5, sky: '#a9d8ff', gnd: '#d9a878', hi: 1.15, fog: '#cfe7f7', near: 160, far: 650, sunOff: [-30, 60, -50], shadow: 30, top: '#3d8fe0', hor: '#cde9f8', pt: null},
  snow: {sun: '#fff3df', si: 2.0, sky: '#cfe2ff', gnd: '#aab4c8', hi: 1.0, fog: '#cdd9ea', near: 40, far: 170, sunOff: [-14, 22, 16], shadow: 22, top: '#6f9fd8', hor: '#dbe6f4', pt: null},
  rain: {sun: '#b9c6ee', si: 1.6, sky: '#7f8fc4', gnd: '#45475a', hi: 1.15, fog: '#47547a', near: 20, far: 90, sunOff: [-10, 20, 14], shadow: 20, top: '#222c4e', hor: '#55648e', pt: {c: '#ffc877', i: 9, p: [-1.6, 2.8, 0.8], d: 12}},
  dusk: {sun: '#ffe3b8', si: 1.4, sky: '#d9d4f0', gnd: '#7a6050', hi: 0.95, fog: '#4a3d48', near: 30, far: 90, sunOff: [-6, 9, 7], shadow: 10, top: '#333', hor: '#555', pt: {c: '#ffc77a', i: 9, p: [-1.8, 3.4, 0.8], d: 14}},
  archive: {sun: '#e8ecff', si: 1.6, sky: '#dfe6ff', gnd: '#6f6478', hi: 1.15, fog: '#3a3f58', near: 30, far: 90, sunOff: [-6, 9, 7], shadow: 10, top: '#333', hor: '#555', pt: {c: '#ffd9a0', i: 6, p: [0.8, 3.2, 0.8], d: 12}},
  morning: {sun: '#ffbf7a', si: 2.5, sky: '#ffe0bd', gnd: '#c08a5a', hi: 1.0, fog: '#f6d9b8', near: 160, far: 650, sunOff: [-60, 40, 50], shadow: 80, top: '#6fa6dd', hor: '#ffd3a1', pt: null},
};

const v = (a) => new THREE.Vector3(...a);
// camera plan: per shot, location light, anchor (for the light), path keys {p, l}, optional beat times
export const PLAN = {
  hook: {light: 'office', anchor: [0, 0, 0], keys: [{p: [0.45, 2.05, 1.15], l: [0, 1.1, -0.1]}, {p: [0.2, 2.3, 1.75], l: [0, 1.2, -0.4]}, {p: [-0.5, 2.45, 3.0], l: [0, 1.55, -1.0]}], beats: 'words:hook:0,3,6'},
  s02: {light: 'office', anchor: [0, 0, 0], keys: [{p: [-1.0, 2.35, 1.75], l: [-0.3, 1.2, -0.3]}, {p: [0.0, 2.3, 1.75], l: [0, 1.25, -0.3]}, {p: [0.8, 2.35, 1.85], l: [0.2, 1.3, -0.35]}]},
  s03: {light: 'snow', anchor: [150, 0, 0], keys: [{p: [152.6, 3.6, 7.2], l: [150, 1.9, -3]}, {p: [150.8, 2.4, 4.8], l: [150, 1.4, -1.5]}, {p: [149.1, 2.0, 3.5], l: [150, 1.25, -1]}]},
  s04: {light: 'snow', anchor: [180, 0, 0], keys: [{p: [178.4, 2.25, 3.1], l: [180, 1.35, -0.6]}, {p: [179.6, 2.35, 3.0], l: [180.1, 1.3, -0.5]}, {p: [181.1, 2.15, 2.7], l: [180.1, 1.35, -0.6]}]},
  s05: {light: 'office', anchor: [300, 0, 0], byKey: true, keys: [{p: [296.8, 2.2, 2.3], l: [296.5, 1.75, -1.4]}, {p: [297.2, 2.2, 2.5], l: [296.8, 1.8, -1.4]}, {p: [303.0, 2.45, 3.9], l: [303.5, 2.1, -2]}, {p: [303.6, 2.4, 3.7], l: [304, 2.2, -2]}], beats: 'words:s05:0,7,11,15'},
  s06: {light: 'office', anchor: [304, 0, 0], keys: [{p: [303.6, 2.4, 3.7], l: [304, 2.2, -2]}, {p: [304.6, 2.35, 2.9], l: [304.1, 1.45, -0.6]}, {p: [305.4, 2.3, 2.5], l: [304.2, 1.3, -0.4]}]},
  s07: {light: 'rain', anchor: [210, 0, 0], keys: [{p: [208.7, 2.1, 2.7], l: [209.8, 1.35, -0.5]}, {p: [209.9, 2.2, 3.2], l: [210.2, 1.45, -1]}, {p: [211.2, 2.15, 3.0], l: [210.2, 1.4, -0.9]}]},
  s08: {light: 'dusk', anchor: [600, 0, 0], keys: [{p: [601.3, 2.5, 2.3], l: [600, 1.25, -0.6]}, {p: [600.3, 2.5, 1.7], l: [600, 1.1, -0.2]}, {p: [599.1, 2.55, 2.0], l: [600, 1.15, -0.3]}]},
  s09: {light: 'office', anchor: [0, 0, 0], keys: [{p: [0.9, 2.3, 1.7], l: [0, 1.25, -0.3]}, {p: [0.1, 2.3, 1.5], l: [0, 1.25, -0.2]}, {p: [-0.6, 2.2, 1.65], l: [0, 1.3, -0.25]}]},
  s10: {light: 'snow', anchor: [750, 0, 0], keys: [{p: [746.6, 2.6, 5.4], l: [748.3, 1.7, -0.6]}, {p: [749.2, 2.7, 5.6], l: [750, 1.8, -0.8]}, {p: [751.8, 2.5, 5.0], l: [750.9, 1.8, -1]}]},
  s11: {light: 'office', anchor: [900, 0, 0], keys: [{p: [901.6, 2.5, 3.0], l: [900, 1.3, -0.6]}, {p: [900.3, 2.45, 2.8], l: [900, 1.35, -0.7]}, {p: [899.0, 2.35, 3.1], l: [900.1, 1.5, -0.9]}]},
  s12: {light: 'archive', anchor: [1050, 0, 0], keys: [{p: [1047.8, 2.5, 3.6], l: [1049.4, 1.7, -1.5]}, {p: [1049.2, 2.2, 3.0], l: [1050, 1.55, -0.8]}, {p: [1050.7, 2.25, 2.5], l: [1050, 1.5, -0.6]}], beats: 'words:s12:0,6,14'},
  s13: {light: 'office', anchor: [0, 0, 0], keys: [{p: [-0.8, 2.3, 2.5], l: [0, 1.6, -0.8]}, {p: [0, 2.4, 3.1], l: [0, 1.85, -1]}, {p: [0.6, 2.5, 3.6], l: [0, 1.9, -1]}]},
};

// precompute curves + beat times
const CURVES = {};
keys.forEach((k, i) => {
  const P = PLAN[k];
  const a = CUTS[i], b = i + 1 < keys.length ? CUTS[i + 1] : END;
  let T;
  if (P.beats && P.beats.startsWith('words:')) {
    const [, key, idx] = P.beats.split(':');
    T = idx.split(',').map(Number).map((n) => wordT(key, n));
    T[0] = a; T[T.length - 1] = b;
  } else T = P.keys.map((_, j) => a + (b - a) * j / (P.keys.length - 1));
  CURVES[k] = {
    p: new THREE.CatmullRomCurve3(P.keys.map((q) => v(q.p)), false, 'centripetal'),
    l: new THREE.CatmullRomCurve3(P.keys.map((q) => v(q.l)), false, 'centripetal'),
    T, a, b,
  };
});

export function shotAt(t) {
  let i = 0; while (i + 1 < CUTS.length && t >= CUTS[i + 1]) i++;
  return keys[i];
}
export function cameraAt(t) {
  const k = shotAt(t); const C = CURVES[k];
  const u = warpU(C.T, t);
  const at = PLAN[k].byKey ? 'getPoint' : 'getPointAt';
  return {key: k, pos: C.p[at](u), look: C.l[at](u), plan: PLAN[k], a: C.a, b: C.b};
}
// dip-to-cream opacity around location changes (0.4 s total)
const CONT = new Set(['s02', 's06']); // these shots continue the previous camera move
export function dipAt(t) {
  let o = 0;
  keys.forEach((k, i) => {
    if (i === 0 || CONT.has(k)) return;
    const c = CUTS[i]; const d = Math.abs(t - c);
    if (d < 0.2) o = Math.max(o, 1 - d / 0.2);
  });
  return o;
}
