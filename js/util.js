'use strict';
// ---------- 弦外 Beyond the Strings : shared utilities ----------
const VW = 1280, VH = 720;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash(i, s = 0) { const h = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453; return h - Math.floor(h); }
function noise1(x, s = 0) { const i = Math.floor(x), f = x - i; return lerp(hash(i, s), hash(i + 1, s), smoothstep(f)); }
function fbm1(x, s = 0, oct = 5) {
  let a = .5, f = 1, sum = 0, n = 0;
  for (let o = 0; o < oct; o++) { sum += a * noise1(x * f, s + o * 17); n += a; a *= .5; f *= 2.03; }
  return sum / n;
}
const rr = (r, a, b) => a + (b - a) * r();
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
const ink = a => `rgba(24,21,19,${a})`;
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];

const NOTE_GLYPH = ['宫', '商', '角', '徵', '羽'];
