'use strict';
// ---------- architecture: tiled roofs with tile-end rows, ridge beasts, dougong, lattice, stone bases ----------
// Everything paints in two moods: ink (monochrome greys) and colour (green-blue landscape palette).
const ARCH_PAPER = [238, 232, 218], ARCH_INK = [26, 23, 21];
function AC(colored, rgb, inkL, a = 1) {
  if (colored) return rgba(rgb, a);
  const m = clamp(inkL, 0, 1); return rgba([lerp(ARCH_PAPER[0], ARCH_INK[0], m), lerp(ARCH_PAPER[1], ARCH_INK[1], m), lerp(ARCH_PAPER[2], ARCH_INK[2], m)], a);
}
const ATONE = {
  tile: [[64, 74, 84], .84], tileHi: [[118, 130, 140], .55], tileLo: [[36, 42, 50], .93],
  col: [[176, 54, 40], .66], colHi: [[214, 104, 76], .5], colLo: [[112, 30, 24], .8],
  wall: [[190, 84, 58], .5], wallLo: [[140, 56, 40], .62], white: [[240, 234, 222], .07], whiteLo: [[208, 202, 190], .2],
  stone: [[176, 170, 156], .3], stoneLo: [[128, 122, 110], .46], stoneHi: [[210, 204, 190], .16],
  wood: [[126, 82, 52], .6], woodLo: [[84, 52, 34], .76], gold: [[206, 166, 84], .38], green: [[60, 120, 110], .5], blue: [[58, 92, 128], .55],
  lattice: [[96, 46, 32], .78], paper: [[236, 226, 200], .1], dark: [[30, 26, 24], .9],
};
const T = (colored, k, a = 1) => AC(colored, ATONE[k][0], ATONE[k][1], a);

// eave curve: y offset at u in [-1,1]
const eaveLift = (u, curl) => -curl * Math.pow(Math.abs(u), 5);
// hip-and-gable roof seen from the front.  y = eave line at centre; w = eave span; rise = to ridge; rw = ridge half-width fraction
function tiledRoof(ctx, x, y, w, rise, colored, o = {}) {
  const curl = o.curl ?? rise * .32, rw = o.rw ?? .34, snow = o.snow, r = o.r || rng(Math.round(x * 7 + y));
  const half = w / 2, ridgeY = y - rise, rL = x - half * rw, rR = x + half * rw;
  const eave = u => [x + u * half, y + eaveLift(u, curl)];
  // surface point: from eave (v=0) to ridge (v=1), concave profile
  const surf = (u, v) => {
    const e = eave(u), top = [x + u * half * rw, ridgeY];
    const c = [e[0] * .55 + top[0] * .45, e[1] - (e[1] - top[1]) * .22];
    const a = 1 - v; return [a * a * e[0] + 2 * a * v * c[0] + v * v * top[0], a * a * e[1] + 2 * a * v * c[1] + v * v * top[1]];
  };
  const path = () => {
    ctx.beginPath(); const N = 24;
    for (let i = 0; i <= N; i++) { const p = eave(-1 + 2 * i / N); i ? ctx.lineTo(p[0], p[1] + 2) : ctx.moveTo(p[0], p[1] + 2); }
    for (let i = 0; i <= 10; i++) { const p = surf(1, i / 10); ctx.lineTo(p[0], p[1]); }
    for (let i = 10; i >= 0; i--) { const p = surf(-1, i / 10); ctx.lineTo(p[0], p[1]); }
    ctx.closePath();
  };
  // under-eave shadow (the roof's soffit, seen from below)
  ctx.save();
  ctx.fillStyle = T(colored, 'tileLo', .55);
  ctx.beginPath(); for (let i = 0; i <= 24; i++) { const p = eave(-1 + 2 * i / 24); i ? ctx.lineTo(p[0], p[1] + 2) : ctx.moveTo(p[0], p[1] + 2); }
  for (let i = 24; i >= 0; i--) { const u = -1 + 2 * i / 24, p = eave(u * .94); ctx.lineTo(p[0], p[1] + rise * .12 + 2); } ctx.closePath(); ctx.fill();
  // rafter ends (椽头) under the eave
  const rafters = Math.round(w / 9);
  for (let i = 1; i < rafters; i++) {
    const u = -1 + 2 * i / rafters, p = eave(u * .95);
    blob(ctx, p[0], p[1] + rise * .08, 1.7, 1.7, i % 2 ? T(colored, 'green', .9) : T(colored, 'blue', .9));
  }
  // roof body
  path();
  const g = ctx.createLinearGradient(0, ridgeY, 0, y);
  g.addColorStop(0, T(colored, 'tileLo')); g.addColorStop(.55, T(colored, 'tile')); g.addColorStop(1, T(colored, 'tileLo'));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); path(); ctx.clip();
  // tile channels (筒瓦): alternating ridges, light on the left side of each
  const cols = o.cols ?? Math.round(w / 7);
  for (let i = 0; i <= cols; i++) {
    const u = -1 + 2 * i / cols, pts = []; for (let k = 0; k <= 8; k++) pts.push(surf(u, k / 8));
    ctx.strokeStyle = T(colored, 'tileLo', .9); ctx.lineWidth = Math.max(1, w / cols * .42);
    ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = T(colored, 'tileHi', .55); ctx.lineWidth = Math.max(.6, w / cols * .14);
    ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p[0] - w / cols * .18, p[1]) : ctx.moveTo(p[0] - w / cols * .18, p[1])); ctx.stroke();
  }
  // a soft sheen across the upper slope + weathering streaks
  const sh = ctx.createLinearGradient(x - half, 0, x + half, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.35, 'rgba(255,255,255,.1)'); sh.addColorStop(.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(x - half - 40, ridgeY, w + 80, rise * .6);
  for (let i = 0; i < w / 14; i++) { const u = rr(r, -.9, .9), a = surf(u, rr(r, .2, .9)); ctx.fillStyle = `rgba(20,18,16,${rr(r, .04, .1)})`; ctx.fillRect(a[0], a[1], rr(r, 1, 2.5), rr(r, 4, rise * .35)); }
  if (snow) {
    for (let i = 0; i <= cols; i++) { const u = -1 + 2 * i / cols; const a = surf(u, .15), b = surf(u, .98); brush(ctx, [a, b], w / cols * .45, 'rgba(250,250,254,.5)', .1, .2, .4); }
    const sg = ctx.createLinearGradient(0, ridgeY, 0, ridgeY + rise * .5); sg.addColorStop(0, 'rgba(252,252,255,.9)'); sg.addColorStop(1, 'rgba(252,252,255,0)'); ctx.fillStyle = sg; ctx.fillRect(x - half - 40, ridgeY, w + 80, rise * .5);
  }
  ctx.restore();
  // eave line: tile ends (瓦当) and drip tiles (滴水)
  ctx.strokeStyle = T(colored, 'dark'); ctx.lineWidth = 2.2;
  ctx.beginPath(); for (let i = 0; i <= 24; i++) { const p = eave(-1 + 2 * i / 24); i ? ctx.lineTo(p[0], p[1] + 2) : ctx.moveTo(p[0], p[1] + 2); } ctx.stroke();
  for (let i = 0; i <= cols; i++) {
    const u = -1 + 2 * i / cols, p = eave(u), rad = Math.max(1.4, w / cols * .3);
    blob(ctx, p[0], p[1] + 2, rad, rad, T(colored, 'tileLo')); blob(ctx, p[0] - rad * .25, p[1] + 1.6, rad * .45, rad * .45, T(colored, 'tileHi', .7));
    if (snow) blob(ctx, p[0], p[1] - .5, rad * 1.1, rad * .6, 'rgba(252,252,255,.95)');
  }
  // hip ridges (垂脊) with little beasts at the flying corners
  for (const sd of [-1, 1]) {
    const pts = []; for (let k = 0; k <= 10; k++) pts.push(surf(sd, k / 10));
    brush(ctx, pts, Math.max(2.4, rise * .07), T(colored, 'tileLo'), 0, 0, 1);
    brush(ctx, pts.map(p => [p[0], p[1] - 1]), Math.max(.8, rise * .02), T(colored, 'tileHi', .6), 0, 0, 1);
    const tip = eave(sd);
    // upturned corner (翼角) and its hanging bell
    brush(ctx, [[tip[0] - sd * 10, tip[1] + 3], [tip[0], tip[1] + 1], [tip[0] + sd * 6, tip[1] - 6]], 3.2, T(colored, 'dark'), 0, .6, .3);
    if (o.bells !== false) { ctx.strokeStyle = T(colored, 'dark', .8); ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(tip[0] - sd * 6, tip[1] + 2); ctx.lineTo(tip[0] - sd * 6, tip[1] + 9); ctx.stroke(); blob(ctx, tip[0] - sd * 6, tip[1] + 10, 1.8, 2.4, T(colored, 'gold')); }
    for (let k = 1; k <= 3; k++) { const p = surf(sd, .12 + k * .09); blob(ctx, p[0], p[1] - 3, 1.8, 2.6, T(colored, 'tileLo')); }
  }
  // main ridge (正脊) with owl-tail ends (鸱吻) and a central pearl
  const rh = Math.max(4, rise * .13);
  ctx.fillStyle = T(colored, 'tileLo'); ctx.fillRect(rL - 2, ridgeY - rh, rR - rL + 4, rh + 1.5);
  ctx.fillStyle = T(colored, 'tileHi', .6); ctx.fillRect(rL, ridgeY - rh, rR - rL, Math.max(1, rh * .22));
  ctx.strokeStyle = T(colored, 'tileHi', .35); ctx.lineWidth = .8; for (let xx = rL + 6; xx < rR - 4; xx += 9) { ctx.beginPath(); ctx.moveTo(xx, ridgeY - rh * .65); ctx.lineTo(xx + 4, ridgeY - rh * .65); ctx.stroke(); }
  for (const sd of [-1, 1]) {
    const ex = sd < 0 ? rL : rR, H = rh * 2.6;
    ctx.fillStyle = T(colored, 'tileLo'); ctx.beginPath();
    ctx.moveTo(ex - sd * 4, ridgeY + 1); ctx.lineTo(ex - sd * 4, ridgeY - rh); ctx.quadraticCurveTo(ex - sd * 6, ridgeY - H, ex + sd * 2, ridgeY - H * .95);
    ctx.quadraticCurveTo(ex + sd * 7, ridgeY - H * .7, ex + sd * 3, ridgeY - H * .55); ctx.quadraticCurveTo(ex + sd * 6, ridgeY - rh * .6, ex + sd * 3, ridgeY + 1); ctx.closePath(); ctx.fill();
    blob(ctx, ex + sd * .5, ridgeY - H * .7, .9, .9, T(colored, 'gold'));
  }
  if (o.pearl !== false && rR - rL > 30) { blob(ctx, x, ridgeY - rh - 3, 3, 3, T(colored, 'gold')); ctx.strokeStyle = T(colored, 'gold', .7); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, ridgeY - rh - 3, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  if (snow) { ctx.fillStyle = 'rgba(252,252,255,.95)'; ctx.beginPath(); ctx.ellipse(x, ridgeY - rh, (rR - rL) / 2 + 4, 3, 0, Math.PI, 0); ctx.fill(); }
  ctx.restore();
}
// a row of bracket sets (斗栱) between the column tops and the eave
function dougong(ctx, x0, x1, y, h, n, colored) {
  ctx.fillStyle = T(colored, 'woodLo'); ctx.fillRect(x0, y - h, x1 - x0, h);
  for (let i = 0; i <= n; i++) {
    const cx = lerp(x0 + 6, x1 - 6, i / n), bw = Math.min(14, (x1 - x0) / n * .7);
    ctx.fillStyle = T(colored, 'green'); ctx.fillRect(cx - bw * .25, y - h * .38, bw * .5, h * .38);      // 斗
    ctx.fillStyle = T(colored, 'blue'); ctx.fillRect(cx - bw * .5, y - h * .62, bw, h * .22);            // 栱
    ctx.fillStyle = T(colored, 'green'); ctx.fillRect(cx - bw * .3, y - h * .86, bw * .6, h * .24);
    ctx.fillStyle = T(colored, 'gold', .8); ctx.fillRect(cx - bw * .5, y - h * .63, bw, 1);
  }
  ctx.fillStyle = T(colored, 'dark', .6); ctx.fillRect(x0, y - 1.5, x1 - x0, 1.5);
}
// a round column with cylinder shading and a drum base
function column(ctx, cx, top, bot, d, colored, dim = 0) {
  const g = ctx.createLinearGradient(cx - d / 2, 0, cx + d / 2, 0);
  g.addColorStop(0, T(colored, 'colLo')); g.addColorStop(.32, T(colored, 'colHi')); g.addColorStop(.55, T(colored, 'col')); g.addColorStop(1, T(colored, 'colLo'));
  ctx.fillStyle = g; ctx.fillRect(cx - d / 2, top, d, bot - top);
  if (dim) { ctx.fillStyle = `rgba(20,18,16,${dim})`; ctx.fillRect(cx - d / 2, top, d, bot - top); }
  // AO at the top
  const ao = ctx.createLinearGradient(0, top, 0, top + 26); ao.addColorStop(0, 'rgba(20,16,14,.5)'); ao.addColorStop(1, 'rgba(20,16,14,0)'); ctx.fillStyle = ao; ctx.fillRect(cx - d / 2, top, d, 26);
  // drum base (柱础)
  ctx.fillStyle = T(colored, 'stoneLo'); ctx.beginPath(); ctx.ellipse(cx, bot - 1, d * .85, d * .38, 0, Math.PI, 0); ctx.lineTo(cx + d * .85, bot); ctx.lineTo(cx - d * .85, bot); ctx.fill();
  ctx.fillStyle = T(colored, 'stoneHi', .8); ctx.beginPath(); ctx.ellipse(cx - d * .2, bot - d * .2, d * .35, d * .12, 0, 0, TAU); ctx.fill();
}
// stone platform (台基) with dressed blocks, a step in front and an optional balustrade
function platform(ctx, x, y, w, h, colored, r, o = {}) {
  ctx.fillStyle = T(colored, 'stone'); ctx.fillRect(x - w / 2, y - h, w, h);
  const g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(.25, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,18,16,.22)');
  ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = T(colored, 'stoneLo', .8); ctx.lineWidth = .8;
  const rows = Math.max(1, Math.round(h / 9));
  for (let j = 0; j < rows; j++) {
    const yy = y - h + (j + 1) * h / rows; ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
    for (let xx = x - w / 2 + (j % 2) * 14 + rr(r, 10, 22); xx < x + w / 2 - 6; xx += rr(r, 22, 34)) { ctx.beginPath(); ctx.moveTo(xx, yy - h / rows); ctx.lineTo(xx, yy); ctx.stroke(); }
  }
  ctx.fillStyle = T(colored, 'stoneHi'); ctx.fillRect(x - w / 2 - 3, y - h - 3, w + 6, 4);               // cap stone
  ctx.fillStyle = T(colored, 'stoneLo', .9); ctx.fillRect(x - w / 2 - 3, y - h + 1, w + 6, 1.4);
  for (let i = 0; i < w / 10; i++) { ctx.fillStyle = `rgba(${colored ? '70,90,60' : '30,28,26'},${rr(r, .05, .16)})`; ctx.beginPath(); ctx.ellipse(x + rr(r, -w / 2, w / 2), y - rr(r, 0, h * .35), rr(r, 2, 6), rr(r, 1, 2.5), 0, 0, TAU); ctx.fill(); }
  if (o.steps) {
    const sw = o.steps, n = 3;
    for (let k = 0; k < n; k++) {
      const yy = y - (k + 1) * h / n, ww = sw - k * 6;
      ctx.fillStyle = T(colored, k % 2 ? 'stoneHi' : 'stone'); ctx.fillRect(x - ww / 2, yy, ww, h / n);
      ctx.fillStyle = T(colored, 'stoneLo', .9); ctx.fillRect(x - ww / 2, yy + h / n - 1.4, ww, 1.4);
    }
  }
  if (o.rail) {
    const ry = y - h - 3, rh = o.rail;
    ctx.strokeStyle = T(colored, 'stoneLo'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w / 2, ry - rh); ctx.lineTo(x + w / 2, ry - rh); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - w / 2, ry - rh * .45); ctx.lineTo(x + w / 2, ry - rh * .45); ctx.stroke();
    for (let xx = x - w / 2; xx <= x + w / 2 + .1; xx += w / Math.round(w / 26)) {
      if (o.gap && Math.abs(xx - x) < o.gap / 2) continue;
      ctx.fillStyle = T(colored, 'stone'); ctx.fillRect(xx - 2.5, ry - rh - 5, 5, rh + 5); blob(ctx, xx, ry - rh - 6, 3, 3, T(colored, 'stoneHi'));
      ctx.fillStyle = T(colored, 'stoneLo', .7); ctx.fillRect(xx + 1, ry - rh - 4, 1.5, rh + 4);
    }
  }
}
// lattice window: 步步锦-style nested rectangles
function lattice(ctx, x, y, w, h, colored, kind = 0) {
  ctx.fillStyle = T(colored, 'paper', .95); ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(30,20,10,.25)'); g.addColorStop(1, 'rgba(255,230,180,.05)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = T(colored, 'lattice'); ctx.lineWidth = 1.1;
  ctx.strokeRect(x, y, w, h);
  if (kind === 0) {
    const nx = Math.max(2, Math.round(w / 7)), ny = Math.max(2, Math.round(h / 7));
    for (let i = 1; i < nx; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / nx, y); ctx.lineTo(x + i * w / nx, y + h); ctx.stroke(); }
    for (let j = 1; j < ny; j++) { ctx.beginPath(); ctx.moveTo(x, y + j * h / ny); ctx.lineTo(x + w, y + j * h / ny); ctx.stroke(); }
    ctx.lineWidth = 2; ctx.strokeRect(x + w * .22, y + h * .2, w * .56, h * .6);
  } else {                                              // diagonal 菱花
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); const st = 6;
    for (let k = -h; k < w + h; k += st) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + k + h, y + h); ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); ctx.stroke(); }
    ctx.restore();
  }
  ctx.lineWidth = 2.2; ctx.strokeStyle = T(colored, 'woodLo'); ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
}
// panelled double door with studs
function door(ctx, x, y, w, h, colored) {
  for (const sd of [0, 1]) {
    const dx = x + sd * w / 2, g = ctx.createLinearGradient(dx, 0, dx + w / 2, 0);
    g.addColorStop(0, T(colored, sd ? 'col' : 'colLo')); g.addColorStop(1, T(colored, sd ? 'colLo' : 'col'));
    ctx.fillStyle = g; ctx.fillRect(dx, y, w / 2, h);
    lattice(ctx, dx + 3, y + 4, w / 2 - 6, h * .42, colored, 1);
    ctx.strokeStyle = T(colored, 'colLo'); ctx.lineWidth = 1; ctx.strokeRect(dx + 3, y + h * .55, w / 2 - 6, h * .18); ctx.strokeRect(dx + 3, y + h * .78, w / 2 - 6, h * .18);
    blob(ctx, dx + (sd ? 4 : w / 2 - 4), y + h * .5, 1.8, 1.8, T(colored, 'gold'));
  }
  ctx.fillStyle = T(colored, 'dark', .7); ctx.fillRect(x + w / 2 - .6, y, 1.2, h);
  const ao = ctx.createLinearGradient(0, y, 0, y + 14); ao.addColorStop(0, 'rgba(20,16,14,.45)'); ao.addColorStop(1, 'rgba(20,16,14,0)'); ctx.fillStyle = ao; ctx.fillRect(x, y, w, 14);
}
// carved/painted architrave between columns
function architrave(ctx, x0, x1, y, h, colored) {
  ctx.fillStyle = T(colored, 'blue'); ctx.fillRect(x0, y, x1 - x0, h);
  ctx.fillStyle = T(colored, 'green'); ctx.fillRect(x0, y + h * .5, x1 - x0, h * .5);
  ctx.strokeStyle = T(colored, 'gold', .8); ctx.lineWidth = .9; ctx.strokeRect(x0, y, x1 - x0, h);
  for (let xx = x0 + 10; xx < x1 - 6; xx += 22) { ctx.beginPath(); ctx.ellipse(xx, y + h / 2, 5, h * .32, 0, 0, TAU); ctx.stroke(); }
}

// ---------------- buildings ----------------
function paintPavilion(ctx, x, y, s, colored, snow) {
  const r = rng(Math.round(x));
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); x = 0; y = 0;
  platform(ctx, 0, 0, 200, 18, colored, r, { steps: 46 });
  // bench rail (美人靠) between outer columns
  for (const [a, b] of [[-72, -28], [28, 72]]) {
    ctx.fillStyle = T(colored, 'wood'); ctx.fillRect(a, -44, b - a, 4); ctx.fillRect(a, -30, b - a, 3);
    ctx.strokeStyle = T(colored, 'woodLo'); ctx.lineWidth = 1.2; for (let xx = a + 4; xx < b; xx += 5) { ctx.beginPath(); ctx.moveTo(xx, -42); ctx.quadraticCurveTo(xx - 2, -34, xx, -20); ctx.stroke(); }
  }
  for (const px of [-28, 28]) column(ctx, px, -128, -18, 6.5, colored, .28);   // back columns, in shadow
  for (const px of [-72, 72]) column(ctx, px, -128, -18, 8, colored);
  architrave(ctx, -76, 76, -132, 9, colored);
  // hanging fretwork (挂落)
  ctx.strokeStyle = T(colored, 'woodLo'); ctx.lineWidth = 1.2;
  for (const [a, b] of [[-68, -32], [32, 68]]) { ctx.strokeRect(a, -123, b - a, 10); for (let xx = a + 6; xx < b; xx += 6) { ctx.beginPath(); ctx.moveTo(xx, -123); ctx.lineTo(xx, -113); ctx.stroke(); } }
  dougong(ctx, -82, 82, -132, 12, 8, colored);
  tiledRoof(ctx, 0, -146, 240, 62, colored, { snow, curl: 24, rw: .08, r, pearl: false });
  // gourd finial (宝顶)
  blob(ctx, 0, -214, 5, 6, T(colored, 'gold')); blob(ctx, 0, -223, 3.4, 4, T(colored, 'gold')); ctx.fillStyle = T(colored, 'gold'); ctx.fillRect(-.8, -232, 1.6, 6);
  ctx.restore();
}
function paintTemple(ctx, x, y, s, colored, snow) {
  const r = rng(Math.round(x) + 3);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  platform(ctx, 0, 0, 360, 26, colored, r, { steps: 84, rail: 12, gap: 90 });
  const top = -152, bot = -26;
  // walls: plastered red with a stone dado and shadow under the eave
  ctx.fillStyle = T(colored, 'wall'); ctx.fillRect(-150, top, 300, bot - top);
  const wg = ctx.createLinearGradient(0, top, 0, bot); wg.addColorStop(0, 'rgba(20,14,10,.45)'); wg.addColorStop(.22, 'rgba(20,14,10,0)'); wg.addColorStop(.85, 'rgba(20,14,10,0)'); wg.addColorStop(1, 'rgba(20,14,10,.2)');
  ctx.fillStyle = wg; ctx.fillRect(-150, top, 300, bot - top);
  ctx.fillStyle = T(colored, 'stoneLo'); ctx.fillRect(-150, bot - 16, 300, 16);
  ctx.strokeStyle = T(colored, 'stone', .8); ctx.lineWidth = .8; for (let xx = -150; xx < 150; xx += 18) { ctx.beginPath(); ctx.moveTo(xx, bot - 16); ctx.lineTo(xx, bot); ctx.stroke(); }
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(30,20,14,${rr(r, .03, .09)})`; ctx.fillRect(rr(r, -148, 140), rr(r, top + 20, bot - 30), rr(r, 2, 6), rr(r, 8, 30)); }  // rain streaks
  // bays: 5 columns, a door in the middle, lattice windows either side
  const cx = [-150, -90, -30, 30, 90, 150];
  door(ctx, -26, top + 28, 52, bot - top - 28, colored);
  lattice(ctx, -82, top + 32, 44, 54, colored, 0); lattice(ctx, 38, top + 32, 44, 54, colored, 0);
  lattice(ctx, -142, top + 38, 44, 42, colored, 1); lattice(ctx, 98, top + 38, 44, 42, colored, 1);
  for (const c of cx) column(ctx, c, top, bot, 9, colored);
  architrave(ctx, -154, 154, top - 12, 12, colored);
  dougong(ctx, -164, 164, top - 12, 16, 12, colored);
  tiledRoof(ctx, 0, top - 28, 380, 64, colored, { snow, curl: 26, rw: .62, r, bells: true, pearl: false });
  // upper storey (重檐): short wall band with lattice, then the top roof
  const t2 = top - 94;
  ctx.fillStyle = T(colored, 'wall'); ctx.fillRect(-96, t2, 192, 40);
  for (let i = 0; i < 4; i++) lattice(ctx, -86 + i * 46, t2 + 6, 34, 26, colored, 1);
  for (const c of [-96, -48, 0, 48, 96]) column(ctx, c, t2, t2 + 40, 6, colored);
  dougong(ctx, -104, 104, t2, 12, 9, colored);
  tiledRoof(ctx, 0, t2 - 12, 270, 66, colored, { snow, curl: 22, rw: .5, r });
  // plaque (匾额) under the upper eave
  ctx.fillStyle = T(colored, 'dark'); ctx.fillRect(-30, top - 56, 60, 26);
  ctx.strokeStyle = T(colored, 'gold'); ctx.lineWidth = 1.6; ctx.strokeRect(-27, top - 53, 54, 20);
  ctx.fillStyle = T(colored, 'gold'); ctx.font = `17px XWBrush`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('听山', 0, top - 42);
  ctx.restore();
}
function paintHut(ctx, x, y, s, r, colored) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // low fieldstone footing
  for (let i = 0; i < 9; i++) blob(ctx, -54 + i * 13.5, -4, 8, 5, T(colored, i % 2 ? 'stone' : 'stoneLo'));
  // wattle-and-daub walls with exposed timber frame
  ctx.fillStyle = AC(colored, [196, 172, 136], .32); ctx.fillRect(-56, -70, 112, 64);
  const g = ctx.createLinearGradient(0, -70, 0, -6); g.addColorStop(0, 'rgba(30,20,10,.45)'); g.addColorStop(.3, 'rgba(30,20,10,0)'); ctx.fillStyle = g; ctx.fillRect(-56, -70, 112, 64);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(90,70,40,${rr(r, .08, .2)})`; ctx.beginPath(); ctx.ellipse(rr(r, -52, 52), rr(r, -64, -12), rr(r, 2, 7), rr(r, 1, 3), 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = T(colored, 'wood'); for (const px of [-56, -20, 20, 52]) ctx.fillRect(px, -72, 5, 66);
  ctx.fillRect(-58, -40, 116, 3.5);
  // plank door, slightly ajar, warm light inside
  ctx.fillStyle = 'rgba(40,24,14,.95)'; ctx.fillRect(-12, -52, 26, 46);
  ctx.fillStyle = colored ? 'rgba(255,196,110,.35)' : 'rgba(255,240,210,.18)'; ctx.fillRect(-10, -50, 8, 42);
  ctx.fillStyle = T(colored, 'wood'); ctx.fillRect(-2, -52, 16, 46); ctx.strokeStyle = T(colored, 'woodLo'); ctx.lineWidth = .8; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-2 + k * 4, -52); ctx.lineTo(-2 + k * 4, -6); ctx.stroke(); }
  // round window with bamboo bars
  ctx.fillStyle = 'rgba(40,26,16,.9)'; ctx.beginPath(); ctx.arc(-36, -46, 10, 0, TAU); ctx.fill();
  ctx.strokeStyle = T(colored, 'wood'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-36, -46, 10, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.4; for (const k of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(-36 + k, -55); ctx.lineTo(-36 + k, -37); ctx.stroke(); }
  // thatch: thick layered straw with a ridge roll
  const roof = () => { ctx.beginPath(); ctx.moveTo(-86, -58); ctx.quadraticCurveTo(-46, -96, -8, -124); ctx.quadraticCurveTo(0, -128, 8, -124); ctx.quadraticCurveTo(46, -96, 86, -58); ctx.quadraticCurveTo(0, -64, -86, -58); ctx.closePath(); };
  roof(); const tg = ctx.createLinearGradient(0, -128, 0, -58); tg.addColorStop(0, AC(colored, [150, 120, 70], .55)); tg.addColorStop(1, AC(colored, [196, 162, 98], .4)); ctx.fillStyle = tg; ctx.fill();
  ctx.save(); roof(); ctx.clip();
  for (let row = 0; row < 5; row++) {
    const yy = -122 + row * 14;
    for (let i = 0; i < 46; i++) {
      const xx = rr(r, -90, 90); const lim = -58 - (1 - Math.abs(xx) / 90) * 64; if (yy < lim - 6) continue;
      brush(ctx, [[xx, yy + rr(r, -3, 3)], [xx + xx * .06 + rr(r, -2, 2), yy + rr(r, 14, 20)]], rr(r, 1, 2), rgba(colored ? [110, 80, 40] : [40, 34, 28], rr(r, .25, .6)), .1, .4);
    }
    ctx.fillStyle = 'rgba(40,28,14,.25)'; ctx.fillRect(-90, yy + 12, 180, 2);
  }
  ctx.restore();
  // ragged eave fringe
  for (let xx = -84; xx <= 84; xx += 3) { const yy = -60 + Math.abs(xx) * .02 - (xx * xx) / 7000 * 0; brush(ctx, [[xx, yy - 2], [xx + rr(r, -1.5, 1.5), yy + rr(r, 4, 9)]], 1.3, rgba(colored ? [120, 90, 46] : [40, 34, 28], .6), .1, .4); }
  brush(ctx, [[-14, -122], [0, -127], [14, -122]], 7, AC(colored, [120, 92, 50], .6), .2, .2, .5);
  ctx.restore();
}
function paintMoonGate(ctx, x, y, s, colored, snow) {
  const r = rng(Math.round(x) + 11);
  const w = 300 * s, h = 250 * s, R = 92 * s, cy = y - R - 6 * s;
  ctx.save();
  // whitewashed wall with the round opening
  const wallPath = () => { ctx.beginPath(); ctx.rect(x - w / 2, y - h, w, h); ctx.arc(x, cy, R, 0, TAU, true); };
  wallPath(); ctx.fillStyle = T(colored, 'white', .98); ctx.fill('evenodd');
  ctx.save(); wallPath(); ctx.clip('evenodd');
  const g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(30,26,22,.3)'); g.addColorStop(.12, 'rgba(30,26,22,0)'); g.addColorStop(.8, 'rgba(30,26,22,0)'); g.addColorStop(1, 'rgba(60,70,50,.25)');
  ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
  // damp stains and plaster cracks
  for (let i = 0; i < 18; i++) { const sx = x + rr(r, -w / 2, w / 2), sy = y - h + rr(r, 10, 40) * s; const sg = ctx.createLinearGradient(0, sy, 0, sy + rr(r, 30, 90) * s); sg.addColorStop(0, `rgba(60,56,50,${rr(r, .03, .07)})`); sg.addColorStop(1, 'rgba(60,56,50,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(sx, sy + 30 * s, rr(r, 3, 8) * s, 40 * s, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 4; i++) { let px = x + rr(r, -w / 2, w / 2), py = y - rr(r, 20, h * .8); const pts = [[px, py]]; for (let k = 0; k < 5; k++) { px += rr(r, -6, 6) * s; py += rr(r, 4, 10) * s; pts.push([px, py]); } brush(ctx, pts, .9, ink(.35), .1, .4, .3); }
  // stone plinth
  ctx.fillStyle = T(colored, 'stone'); ctx.fillRect(x - w / 2, y - 22 * s, w, 22 * s);
  ctx.strokeStyle = T(colored, 'stoneLo'); ctx.lineWidth = .8; for (let xx = x - w / 2 + 16 * s; xx < x + w / 2; xx += 30 * s) { ctx.beginPath(); ctx.moveTo(xx, y - 22 * s); ctx.lineTo(xx, y); ctx.stroke(); }
  // leak windows (漏窗) either side
  for (const sd of [-1, 1]) {
    const lx = x + sd * w * .36, ly = y - h * .55, lr = 22 * s;
    ctx.fillStyle = 'rgba(60,70,64,.5)'; ctx.beginPath(); ctx.rect(lx - lr, ly - lr, lr * 2, lr * 2); ctx.fill();
    ctx.strokeStyle = T(colored, 'stoneLo'); ctx.lineWidth = 3 * s; ctx.strokeRect(lx - lr, ly - lr, lr * 2, lr * 2);
    ctx.strokeStyle = T(colored, 'white'); ctx.lineWidth = 2.4 * s;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(lx + k * lr * .6, ly, lr * .5, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(lx, ly - lr * .55, lr * .5, 0, TAU); ctx.arc(lx, ly + lr * .55, lr * .5, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  // dressed-brick ring around the opening (voussoirs)
  const ring = 12 * s;
  ctx.fillStyle = T(colored, 'stone'); ctx.beginPath(); ctx.arc(x, cy, R + ring, 0, TAU); ctx.arc(x, cy, R, 0, TAU, true); ctx.fill('evenodd');
  ctx.strokeStyle = T(colored, 'stoneLo'); ctx.lineWidth = 1;
  for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a) * (R + ring), cy + Math.sin(a) * (R + ring)); ctx.stroke(); }
  ctx.strokeStyle = ink(.8); ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(x, cy, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.arc(x, cy, R + ring, 0, TAU); ctx.stroke();
  const ao = ctx.createRadialGradient(x, cy, R * .82, x, cy, R); ao.addColorStop(0, 'rgba(20,18,16,0)'); ao.addColorStop(1, 'rgba(20,18,16,.25)'); ctx.fillStyle = ao; ctx.beginPath(); ctx.arc(x, cy, R, 0, TAU); ctx.fill();
  // tiled wall cap
  ctx.restore();
  tiledRoof(ctx, x, y - h - 2 * s, w + 40 * s, 30 * s, colored, { snow, curl: 12 * s, rw: .9, r, bells: false, pearl: false, cols: Math.round(w / 7) });
}
function paintPagoda(ctx, x, y, s, a) {
  // distant brick pagoda: tapering tiers with corbelled eaves, dark arched windows, a ringed spire
  ctx.save(); ctx.globalAlpha *= Math.min(1, a / .55);
  const base = ink(Math.min(.9, a)), lite = 'rgba(236,230,216,.35)';
  ctx.fillStyle = base; ctx.fillRect(x - 32 * s, y - 10 * s, 64 * s, 10 * s);
  for (let i = 0; i < 7; i++) {
    const yy = y - 10 * s - i * 26 * s, w = (64 - i * 6.5) * s, bh = (i === 0 ? 24 : 19) * s;
    ctx.fillStyle = base; ctx.fillRect(x - w * .36, yy - bh, w * .72, bh);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - w * .36, yy - bh, w * .12, bh);           // lit side
    ctx.fillStyle = 'rgba(10,8,6,.55)'; ctx.beginPath(); ctx.moveTo(x - 3.5 * s, yy - 2 * s); ctx.lineTo(x - 3.5 * s, yy - bh * .55); ctx.arc(x, yy - bh * .55, 3.5 * s, Math.PI, 0); ctx.lineTo(x + 3.5 * s, yy - 2 * s); ctx.fill();
    // corbelled eave: stepped bands + upturned tips
    const ey = yy - bh;
    for (let k = 0; k < 3; k++) { ctx.fillStyle = base; ctx.fillRect(x - w * (.4 + k * .06), ey - (k + 1) * 2.4 * s, w * (.8 + k * .12), 2.4 * s); }
    ctx.fillStyle = lite; ctx.fillRect(x - w * .52, ey - 7.4 * s, w * 1.04, .8 * s);
    ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(x - w * .58, ey - 9 * s); ctx.quadraticCurveTo(x - w * .4, ey - 6.5 * s, x - w * .3, ey - 7 * s); ctx.lineTo(x + w * .3, ey - 7 * s); ctx.quadraticCurveTo(x + w * .4, ey - 6.5 * s, x + w * .58, ey - 9 * s); ctx.lineTo(x + w * .5, ey - 5 * s); ctx.lineTo(x - w * .5, ey - 5 * s); ctx.fill();
  }
  const ty = y - 10 * s - 7 * 26 * s;
  ctx.fillStyle = base; ctx.beginPath(); ctx.moveTo(x - 10 * s, ty); ctx.quadraticCurveTo(x, ty - 12 * s, x + 10 * s, ty); ctx.fill();
  ctx.fillRect(x - 1.2 * s, ty - 36 * s, 2.4 * s, 36 * s);
  for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x, ty - 10 * s - k * 4.5 * s, (5 - k * .7) * s, 1.2 * s, 0, 0, TAU); ctx.fill(); }
  blob(ctx, x, ty - 38 * s, 2.4 * s, 3 * s, base);
  ctx.restore();
}
function paintBridgeArch(ctx, x, y, w, s, a) {
  // humpbacked stone bridge with voussoirs, a balustrade and a soft reflection
  ctx.save(); ctx.globalAlpha *= Math.min(1, a / .45);
  const rise = w * .32, R = w * .27, deck = t => y - rise * Math.sin(Math.PI * t);
  const top = [], bot = []; for (let i = 0; i <= 20; i++) { const t = i / 20, xx = x - w / 2 + w * t; top.push([xx, deck(t) - 6 * s]); bot.push([xx, deck(t) + 4 * s]); }
  ctx.fillStyle = ink(.42); ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.lineTo(x + w / 2, y + 4); ctx.lineTo(x - w / 2, y + 4); ctx.closePath();
  ctx.moveTo(x + R, y + 4); ctx.arc(x, y + 4, R, 0, Math.PI, true); ctx.closePath(); ctx.fill('evenodd');
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.arc(x, y + 4, R, Math.PI, 0); ctx.stroke();
  ctx.lineWidth = .8; for (let k = 1; k < 14; k++) { const an = Math.PI + k / 14 * Math.PI; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * R, y + 4 + Math.sin(an) * R); ctx.lineTo(x + Math.cos(an) * (R + 6 * s), y + 4 + Math.sin(an) * (R + 6 * s)); ctx.stroke(); }
  ctx.strokeStyle = ink(.8); ctx.lineWidth = 1.6 * s; ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  // balustrade posts
  ctx.lineWidth = 1.2 * s; for (let i = 1; i < 20; i += 2) { const p = top[i]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 7 * s); ctx.stroke(); }
  ctx.lineWidth = .9 * s; ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] - 6 * s) : ctx.moveTo(p[0], p[1] - 6 * s)); ctx.stroke();
  // reflection of the arch: completes the "moon"
  ctx.strokeStyle = ink(.18); ctx.lineWidth = 1.4 * s; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(x, y + 4, R, 0, Math.PI); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
