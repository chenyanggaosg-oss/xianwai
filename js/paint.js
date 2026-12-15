'use strict';
// ---------- Procedural ink painting (水墨) ----------
const PAL = {
  paper: [238, 230, 212], azure: [58, 112, 136], green: [84, 134, 98], ochre: [166, 112, 66],
  vermil: [188, 56, 42], pink: [226, 150, 160], jade: [104, 156, 124], gold: [200, 160, 80],
  snow: [250, 250, 252], moon: [236, 240, 248], night: [26, 32, 48], leaf: [120, 160, 84], maple: [196, 78, 40],
};

// ---- primitive brush strokes ----
function strokePoly(ctx, pts, wf) {
  const n = pts.length; if (n < 2) return;
  const Lp = [], Rp = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = wf(i / (n - 1)) * .5;
    Lp.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Rp.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  ctx.beginPath(); ctx.moveTo(Lp[0][0], Lp[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(Lp[i][0], Lp[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(Rp[i][0], Rp[i][1]);
  ctx.closePath(); ctx.fill();
}
function brush(ctx, pts, w, col, ti = .15, to = .4, mn = .12) {
  ctx.fillStyle = col;
  strokePoly(ctx, pts, t => w * Math.max(mn, Math.min(1, ti > 0 ? t / ti : 1, to > 0 ? (1 - t) / to : 1)));
}
function bez(p0, p1, p2, p3, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return out;
}
function quad(p0, c, p1, n = 10) { return bez(p0, [p0[0] + (c[0] - p0[0]) * 2 / 3, p0[1] + (c[1] - p0[1]) * 2 / 3], [p1[0] + (c[0] - p1[0]) * 2 / 3, p1[1] + (c[1] - p1[1]) * 2 / 3], p1, n); }
function wobble(pts, amt, r) { return pts.map((p, i) => i === 0 ? p : [p[0] + rr(r, -amt, amt), p[1] + rr(r, -amt, amt)]); }
function dryBrush(ctx, pts, w, colFn, r, strands = 6) {
  for (let k = 0; k < strands; k++) {
    const off = (k / (strands - 1) - .5) * w;
    const sub = []; let on = true;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
      sub.push([pts[i][0] - dy / l * off, pts[i][1] + dx / l * off]);
    }
    let start = 0;
    for (let i = 1; i < sub.length; i++) {
      if (r() < .12 || i === sub.length - 1) {
        if (on && i - start > 1) brush(ctx, sub.slice(start, i + 1), w / strands * 1.5, colFn(r()), .2, .3, .2);
        on = r() < .75; start = i;
      }
    }
  }
}
function blob(ctx, x, y, rx, ry, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }

// ---- paper ----
function makePaper(w, h, seed = 7) {
  const c = makeCanvas(w, h), x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = rgba(PAL.paper, 1); x.fillRect(0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < w * h / 900; i++) {
    x.strokeStyle = r() < .5 ? 'rgba(255,252,240,.35)' : 'rgba(150,130,100,.08)';
    x.lineWidth = rr(r, .4, 1.1);
    const sx = r() * w, sy = r() * h, a = r() * TAU, l = rr(r, 4, 22);
    x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(a) * l * .5 + rr(r, -3, 3), sy + Math.sin(a) * l * .5 + rr(r, -3, 3), sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 40; i++) blob(x, r() * w, r() * h, rr(r, 20, 90), rr(r, 10, 60), `rgba(140,110,70,${rr(r, .01, .03)})`);
  return c;
}
// a tile of rice-paper fibre: faint speckle and short fibres, mostly transparent
function makeGrain(n, seed = 3) {
  const c = makeCanvas(n, n), x = c.getContext('2d'), r = rng(seed);
  const img = x.createImageData(n, n), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = r(); if (v < .5) { d[i] = d[i + 1] = 90; d[i + 2] = 70; d[i + 3] = (.5 - v) * 34; } else { d[i] = d[i + 1] = 255; d[i + 2] = 246; d[i + 3] = (v - .5) * 30; } }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < n * n / 700; i++) {
    x.strokeStyle = r() < .5 ? 'rgba(255,250,236,.22)' : 'rgba(120,96,70,.07)'; x.lineWidth = rr(r, .4, 1);
    const sx = r() * n, sy = r() * n, a = r() * TAU, l = rr(r, 3, 14);
    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke();
  }
  return c;
}
function makeVignette(w, h) {
  const c = makeCanvas(w, h), x = c.getContext('2d');
  const g = x.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .95);
  g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,.38)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}

// ---- mountains ----
function ridgeY(x, o) {
  const n = fbm1(x * o.freq, o.seed, 5);
  let m = clamp((n - (o.cut ?? .3)) / .48, 0, 1); m = Math.pow(m, o.sharp ?? 1.4);
  return o.baseY - o.height * m - o.height * .06 * noise1(x * o.freq * 7, o.seed + 5);
}
function paintMountains(ctx, w, hgt, o, colored) {
  const r = rng(o.seed * 31 + 1);
  ctx.save();
  if (o.blur) ctx.filter = `blur(${o.blur}px)`;
  const ys = []; const step = 3;
  for (let x = -20; x <= w + 20; x += step) ys.push([x, ridgeY(x, o)]);
  const top = o.baseY - o.height, bot = o.baseY + (o.fade ?? 160);
  const g = ctx.createLinearGradient(0, top, 0, bot), a = o.alpha;
  if (o.snow) {
    if (colored) { g.addColorStop(0, rgba([210, 222, 235], a * .3)); g.addColorStop(.35, rgba([90, 110, 140], a * .55)); g.addColorStop(1, rgba([60, 70, 90], 0)); }
    else { g.addColorStop(0, ink(a * .1)); g.addColorStop(.4, ink(a * .55)); g.addColorStop(1, ink(0)); }
  } else if (colored) {
    const ca = o.ca ?? PAL.azure, cb = o.cb ?? PAL.green, cc = o.cc ?? PAL.ochre;
    g.addColorStop(0, rgba(ca, a * 1.1)); g.addColorStop(.38, rgba(cb, a * .85)); g.addColorStop(.72, rgba(cc, a * .45)); g.addColorStop(1, rgba(cc, 0));
  } else { g.addColorStop(0, ink(a)); g.addColorStop(.45, ink(a * .6)); g.addColorStop(1, ink(0)); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-20, hgt);
  ys.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(w + 20, hgt); ctx.closePath(); ctx.fill();
  // concentrated ink along ridges
  const bandCol = o.snow ? (colored ? [70, 85, 110] : [24, 21, 19]) : colored ? (o.ca ?? PAL.azure) : [24, 21, 19];
  for (let k = 0; k < 3; k++) {
    if (o.snow && k === 0) continue;
    ctx.fillStyle = rgba(bandCol, a * (o.snow ? .22 : .2));
    ctx.beginPath(); ctx.moveTo(ys[0][0], ys[0][1]);
    ys.forEach(p => ctx.lineTo(p[0], p[1]));
    for (let i = ys.length - 1; i >= 0; i--) { const p = ys[i]; ctx.lineTo(p[0], p[1] + (8 + k * 14 + (o.snow ? 24 : 0)) * (.5 + noise1(p[0] * .02, o.seed + k))); }
    ctx.closePath(); ctx.fill();
  }
  // ridge outline
  if (o.line) {
    for (let i = 0; i < ys.length - 6; i += 5) {
      const seg = ys.slice(i, i + 7);
      const lw = o.line * (.5 + noise1(i * .07, o.seed + 9) * 1.1);
      brush(ctx, seg, lw, ink(Math.min(.9, a * 1.6)), .3, .3, .5);
    }
  }
  // cun strokes (披麻皴)
  if (o.cun) {
    const st = 7;
    for (let i = Math.floor(-20 / st); i < (w + 20) / st; i++) {
      if (hash(i, o.seed + 3) > o.cun) continue;
      const x = i * st, ry = ridgeY(x, o);
      if (ry > o.baseY - 6) continue;
      const slope = (ridgeY(x + 5, o) - ridgeY(x - 5, o)) / 10;
      const d0 = hash(i, o.seed + 4) * (o.cunDepth ?? 70) * (o.snow ? 1.4 : 1) + (o.snow ? 18 : 2);
      const len = 10 + hash(i, o.seed + 6) * (o.cunLen ?? 30);
      const dir = Math.sign(slope || 1) * (.35 + Math.abs(slope) * .6);
      const sx = x, sy = ry + d0;
      const pts = [];
      for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([sx + dir * len * t + Math.sin(t * 3 + i) * 2, sy + len * t]); }
      brush(ctx, pts, rr(r, .9, 2.1), colored && !o.snow ? rgba([40, 60, 70], .25 + r() * .2) : ink(.12 + r() * .25), .2, .5, .2);
    }
  }
  // moss dots (点苔)
  if (o.dots) {
    for (let i = -5; i < w / 6; i++) {
      if (hash(i, o.seed + 11) > o.dots) continue;
      const x = i * 6 + hash(i, o.seed + 12) * 6, ry = ridgeY(x, o);
      if (ry > o.baseY - 10) continue;
      const rad = .9 + hash(i, o.seed + 13) * 2.2;
      blob(ctx, x, ry + hash(i, o.seed + 14) * 8 - 1, rad * 1.3, rad, colored ? rgba([30, 70, 50], .7) : ink(.65));
    }
  }
  // tiny distant trees
  if (o.trees) {
    for (let i = 0; i < w / 9; i++) {
      if (hash(i, o.seed + 21) > o.trees) continue;
      const x = i * 9, ry = ridgeY(x, o);
      if (ry > o.baseY - 20) continue;
      const th = 6 + hash(i, o.seed + 22) * 10;
      ctx.strokeStyle = ink(.6); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, ry + 3); ctx.lineTo(x, ry - th); ctx.stroke();
      for (let k = 0; k < 3; k++) blob(ctx, x, ry - th + k * th * .3, 3.5 - k * .6, 1.6, colored ? rgba([40, 80, 60], .6) : ink(.5));
    }
  }
  ctx.restore();
}

// ---- trees ----
function needleWheel(ctx, cx, cy, R, r, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  const n = 11 + (r() * 5 | 0);
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = Math.PI + .2 + (Math.PI - .4) * k / (n - 1) + rr(r, -.05, .05);
    const l = R * rr(r, .75, 1);
    ctx.moveTo(cx + Math.cos(a) * R * .15, cy + Math.sin(a) * R * .15); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l * .7);
  }
  ctx.stroke();
}
function pineCluster(ctx, cx, cy, R, r, colored, snow) {
  blob(ctx, cx, cy - R * .2, R * 1.35, R * .5, colored ? rgba([70, 120, 90], .35) : ink(.13));
  const k = 3 + (r() * 3 | 0);
  for (let i = 0; i < k; i++) {
    const x = cx + (i - (k - 1) / 2) * R * .55 + rr(r, -4, 4), y = cy + rr(r, -R * .25, R * .1);
    needleWheel(ctx, x, y, R * rr(r, .55, .8), r, colored ? rgba([28, 58, 46], .85) : ink(.8));
  }
  if (snow) blob(ctx, cx, cy - R * .55, R * 1.1, R * .2, 'rgba(252,252,255,.92)');
}
function paintPine(ctx, x, y, s, r, colored, snow) {
  const h = 240 * s, lean = rr(r, -50, 50) * s;
  const pts = bez([x, y], [x + lean * .1, y - h * .4], [x + lean * 1.1, y - h * .6], [x + lean, y - h], 18);
  brush(ctx, pts, 14 * s, ink(.85), 0, 1, .3);
  for (let i = 2; i < pts.length - 2; i += 2) {
    const p = pts[i]; ctx.strokeStyle = 'rgba(240,232,215,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p[0] + rr(r, -2, 2) * s, p[1], 3 * s * (1 - i / pts.length) + 1, .3, 2.8); ctx.stroke();
  }
  const nb = 4 + (r() * 3 | 0);
  for (let b = 0; b < nb; b++) {
    const t = .35 + b / nb * .6, p = pts[Math.floor(t * (pts.length - 1))];
    const dir = (b % 2 ? 1 : -1) * (r() < .2 ? -1 : 1), len = rr(r, 55, 120) * s * (1 - t * .35);
    const end = [p[0] + dir * len, p[1] - rr(r, -12, 26) * s];
    brush(ctx, quad(p, [p[0] + dir * len * .5, p[1] + rr(r, -20, 15) * s], end, 8), 6 * s * (1 - t * .5), ink(.8), 0, 1, .25);
    pineCluster(ctx, end[0], end[1], rr(r, 26, 40) * s, r, colored, snow);
    if (r() < .5) pineCluster(ctx, lerp(p[0], end[0], .5), lerp(p[1], end[1], .5) - 6 * s, rr(r, 18, 28) * s, r, colored, snow);
  }
  pineCluster(ctx, pts[pts.length - 1][0], pts[pts.length - 1][1], 36 * s, r, colored, snow);
}
function branches(ctx, x, y, ang, len, w, depth, r, onEnd) {
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  const mx = (x + ex) / 2 + rr(r, -len * .15, len * .15), my = (y + ey) / 2 + rr(r, -len * .15, len * .15);
  brush(ctx, quad([x, y], [mx, my], [ex, ey], 7), w, ink(.85), 0, 1, .35);
  if (depth <= 0) { onEnd(ex, ey); return; }
  const k = 2 + (r() < .4 ? 1 : 0);
  for (let i = 0; i < k; i++) branches(ctx, ex, ey, ang + rr(r, -.7, .7), len * rr(r, .55, .78), w * .62, depth - 1, r, onEnd);
  if (r() < .5) onEnd(ex, ey);
}
function paintBlossomTree(ctx, x, y, s, r, colored, kind) {
  const ends = [];
  branches(ctx, x, y, -Math.PI / 2 + rr(r, -.25, .25), 90 * s, 12 * s, 3, r, (ex, ey) => ends.push([ex, ey]));
  ends.forEach(([ex, ey]) => {
    const n = 5 + (r() * 7 | 0);
    for (let i = 0; i < n; i++) {
      const bx = ex + rr(r, -26, 26) * s, by = ey + rr(r, -20, 16) * s, br = rr(r, 2.4, 4.4) * s;
      if (kind === 'maple') {
        const c = colored ? [lerp(170, 220, r()), lerp(50, 120, r()), 30] : [30, 26, 24];
        blob(ctx, bx, by, br * 2, br * 1.5, rgba(c, colored ? .65 : .35));
      } else if (colored) {
        blob(ctx, bx, by, br, br, rgba(kind === 'plum' ? PAL.vermil : PAL.pink, .8));
        blob(ctx, bx, by, br * .35, br * .35, rgba([140, 30, 30], .9));
      } else {
        ctx.strokeStyle = ink(.6); ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke();
        blob(ctx, bx, by, .9, .9, ink(.8));
      }
    }
    if (kind === 'plum' && r() < .7) blob(ctx, ex, ey - 3 * s, 12 * s, 3 * s, 'rgba(252,252,255,.9)');
  });
}
function paintWillow(ctx, x, y, s, r, colored) {
  const h = 150 * s, lean = rr(r, -30, 30) * s;
  const trunk = bez([x, y], [x - 10 * s, y - h * .4], [x + lean, y - h * .7], [x + lean * .8, y - h], 14);
  brush(ctx, trunk, 18 * s, ink(.85), 0, 1, .4);
  const top = trunk[trunk.length - 1];
  for (let b = 0; b < 7; b++) {
    const ang = -Math.PI / 2 + rr(r, -1.2, 1.2), len = rr(r, 50, 100) * s;
    const ex = top[0] + Math.cos(ang) * len, ey = top[1] + Math.sin(ang) * len * .6;
    brush(ctx, quad(top, [top[0] + Math.cos(ang) * len * .4, top[1] - 30 * s], [ex, ey], 8), 4 * s, ink(.8), 0, 1, .3);
    const ns = 6 + (r() * 6 | 0);
    for (let k = 0; k < ns; k++) {
      const sx = lerp(top[0], ex, rr(r, .4, 1)), sy = lerp(top[1], ey, .8) - 10 * s, L = rr(r, 70, 170) * s, sw = rr(r, -16, 16) * s;
      const pts = bez([sx, sy], [sx + sw * .3, sy - 18 * s], [sx + sw, sy + L * .4], [sx + sw * .6, sy + L], 12);
      ctx.strokeStyle = colored ? rgba([96, 146, 80], .55) : ink(.32); ctx.lineWidth = 1;
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
      for (let j = 3; j < pts.length; j += 2) blob(ctx, pts[j][0] + 2, pts[j][1], 2.6 * s, 1 * s, colored ? rgba([110, 160, 90], .6) : ink(.3));
    }
  }
}
function paintBamboo(ctx, x, y, s, r, colored) {
  const n = 2 + (r() * 4 | 0);
  const stalkCol = colored ? rgba([60, 110, 80], .85) : ink(.62);
  const leafCol = () => colored ? rgba([30 + r() * 30, 80 + r() * 40, 60], .85) : ink(.7 + r() * .2);
  for (let i = 0; i < n; i++) {
    const bx = x + rr(r, -40, 40) * s, h = rr(r, 280, 460) * s, w = rr(r, 6, 9) * s, bend = rr(r, -40, 40) * s;
    let yy = y;
    const segs = Math.floor(h / (38 * s));
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs, t1 = (k + 1) / segs;
      const x0 = bx + bend * t0 * t0, x1 = bx + bend * t1 * t1, y0 = y - h * t0, y1 = y - h * t1 + 2.5 * s;
      brush(ctx, [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], w * (1 - t0 * .4), stalkCol, .06, .06, .7);
      ctx.strokeStyle = ink(.8); ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x1 - w * .7, y1); ctx.quadraticCurveTo(x1, y1 + 2, x1 + w * .7, y1); ctx.stroke();
      if (k > segs * .4 && r() < .55) {
        const side = r() < .5 ? -1 : 1, lc = 2 + (r() * 3 | 0);
        for (let j = 0; j < lc; j++) {
          const a = (side > 0 ? 0 : Math.PI) + side * rr(r, -.2, .9), L = rr(r, 28, 46) * s;
          const lx = x1 + Math.cos(a) * L, ly = y1 + Math.sin(a) * L * .7 + 10 * s;
          brush(ctx, quad([x1, y1], [lerp(x1, lx, .5), y1 - 4 * s], [lx, ly], 8), rr(r, 5, 7.5) * s, leafCol(), .05, .9, .02);
        }
      }
    }
  }
}
function paintDeadTree(ctx, x, y, s, r) {
  branches(ctx, x, y, -Math.PI / 2 + rr(r, -.3, .3), 80 * s, 14 * s, 4, r, () => { });
}
function paintRockDecor(ctx, x, y, w, h, r, colored, snow) {
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x + w * t, y - h * Math.sin(t * Math.PI) * rr(r, .7, 1.1)]); }
  ctx.beginPath(); ctx.moveTo(x, y); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.lineTo(x + w, y); ctx.closePath();
  const g = ctx.createLinearGradient(0, y - h, 0, y);
  g.addColorStop(0, colored ? rgba(PAL.azure, .55) : ink(.45)); g.addColorStop(1, colored ? rgba(PAL.ochre, .3) : ink(.12));
  ctx.fillStyle = g; ctx.fill();
  brush(ctx, wobble(pts, 1.5, r), 3, ink(.85), .1, .2, .4);
  for (let i = 0; i < w / 10; i++) { const sx = x + r() * w, sy = y - r() * h * .7; brush(ctx, [[sx, sy], [sx + 6, sy + 10], [sx + 8, sy + 16]], 1.6, ink(.4), .2, .5); }
  if (snow) brush(ctx, pts.slice(1, -1).map(p => [p[0], p[1] + 2]), 5, 'rgba(252,252,255,.95)', .2, .2, .3);
}
function paintGrass(ctx, x, y, s, r, colored, autumn) {
  const n = 3 + (r() * 5 | 0);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + rr(r, -.8, .8), L = rr(r, 10, 26) * s;
    const ex = x + Math.cos(a) * L + i * 1.5, ey = y + Math.sin(a) * L;
    const c = autumn ? (colored ? rgba([170, 120, 60], .7) : ink(.5)) : colored ? rgba([70 + r() * 40, 120 + r() * 30, 70], .8) : ink(.6 + r() * .2);
    brush(ctx, quad([x + i * 1.5, y], [x + i * 1.5 + Math.cos(a) * L * .3, y - L * .6], [ex, ey], 6), 2.2 * s, c, 0, 1, .05);
  }
}

// ---- architecture ----
function roofPath(ctx, x, y, w, rise, tip, curl) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - curl, y - curl * .9);
  ctx.quadraticCurveTo(x - w / 2 + curl * .2, y + 3, x - w * .3, y + 2);
  ctx.lineTo(x + w * .3, y + 2);
  ctx.quadraticCurveTo(x + w / 2 - curl * .2, y + 3, x + w / 2 + curl, y - curl * .9);
  ctx.quadraticCurveTo(x + w * .25, y - rise * .25, x + tip, y - rise);
  ctx.lineTo(x - tip, y - rise);
  ctx.quadraticCurveTo(x - w * .25, y - rise * .25, x - w / 2 - curl, y - curl * .9);
  ctx.closePath();
}
function paintPavilion(ctx, x, y, s, colored, snow) {
  const pillar = colored ? rgba(PAL.vermil, .85) : ink(.75);
  ctx.fillStyle = colored ? rgba([150, 140, 125], .6) : ink(.3);
  ctx.fillRect(x - 95 * s, y - 16 * s, 190 * s, 16 * s);
  brush(ctx, [[x - 100 * s, y - 16 * s], [x + 100 * s, y - 16 * s]], 2.5 * s, ink(.85), .05, .05, .6);
  for (const px of [-72, -28, 28, 72]) {
    const back = Math.abs(px) < 40;
    ctx.fillStyle = back ? (colored ? rgba(PAL.vermil, .45) : ink(.35)) : pillar;
    ctx.fillRect(x + px * s - 3.5 * s, y - 128 * s, 7 * s, 112 * s);
  }
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.5 * s;
  ctx.beginPath(); ctx.moveTo(x - 75 * s, y - 42 * s); ctx.lineTo(x + 75 * s, y - 42 * s);
  for (let i = -70; i <= 70; i += 10) { ctx.moveTo(x + i * s, y - 42 * s); ctx.lineTo(x + i * s, y - 18 * s); }
  ctx.stroke();
  roofPath(ctx, x, y - 128 * s, 230 * s, 68 * s, 6 * s, 22 * s);
  ctx.fillStyle = colored ? rgba([50, 70, 80], .92) : ink(.88); ctx.fill();
  ctx.strokeStyle = 'rgba(240,232,215,.35)'; ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 18 * s, y - 128 * s); ctx.lineTo(x + i * 3 * s, y - 192 * s); ctx.stroke(); }
  blob(ctx, x, y - 200 * s, 5 * s, 8 * s, ink(.9));
  if (snow) { roofPath(ctx, x, y - 140 * s, 200 * s, 52 * s, 5 * s, 16 * s); ctx.fillStyle = 'rgba(250,250,253,.85)'; ctx.fill(); }
}
function paintTemple(ctx, x, y, s, colored, snow) {
  ctx.fillStyle = colored ? rgba([160, 150, 130], .7) : ink(.32); ctx.fillRect(x - 170 * s, y - 24 * s, 340 * s, 24 * s);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = ink(.25 + i * .05); ctx.fillRect(x - 40 * s + i * 6 * s, y - (6 * i) * s, (80 - i * 12) * s, 6 * s); }
  ctx.fillStyle = colored ? rgba([178, 60, 44], .78) : ink(.55); ctx.fillRect(x - 140 * s, y - 150 * s, 280 * s, 126 * s);
  ctx.fillStyle = colored ? rgba([90, 30, 24], .9) : ink(.85); ctx.fillRect(x - 28 * s, y - 120 * s, 56 * s, 96 * s);
  ctx.strokeStyle = colored ? rgba([210, 170, 90], .8) : 'rgba(240,232,215,.4)'; ctx.lineWidth = 1.2;
  for (const wx of [-100, 70]) { ctx.strokeRect(x + wx * s, y - 120 * s, 30 * s, 40 * s); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + wx * s + k * 7.5 * s, y - 120 * s); ctx.lineTo(x + wx * s + k * 7.5 * s, y - 80 * s); ctx.stroke(); } }
  roofPath(ctx, x, y - 150 * s, 360 * s, 70 * s, 110 * s, 26 * s); ctx.fillStyle = colored ? rgba([46, 60, 70], .94) : ink(.9); ctx.fill();
  ctx.fillStyle = colored ? rgba([178, 60, 44], .7) : ink(.5); ctx.fillRect(x - 90 * s, y - 250 * s, 180 * s, 34 * s);
  roofPath(ctx, x, y - 216 * s, 260 * s, 64 * s, 60 * s, 20 * s); ctx.fillStyle = colored ? rgba([46, 60, 70], .94) : ink(.9); ctx.fill();
  if (snow) { roofPath(ctx, x, y - 226 * s, 230 * s, 50 * s, 55 * s, 14 * s); ctx.fillStyle = 'rgba(250,250,253,.85)'; ctx.fill(); roofPath(ctx, x, y - 160 * s, 320 * s, 54 * s, 100 * s, 18 * s); ctx.fill(); }
  // plaque
  ctx.fillStyle = colored ? rgba([30, 40, 50], .95) : ink(.9); ctx.fillRect(x - 26 * s, y - 210 * s, 52 * s, 22 * s);
  ctx.fillStyle = colored ? rgba(PAL.gold, 1) : 'rgba(240,232,215,.9)'; ctx.font = `${15 * s}px XWBrush`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('听山', x, y - 199 * s);
}
function paintHut(ctx, x, y, s, r, colored) {
  ctx.fillStyle = colored ? rgba([150, 120, 80], .55) : ink(.3); ctx.fillRect(x - 55 * s, y - 70 * s, 110 * s, 70 * s);
  ctx.fillStyle = ink(.75); ctx.fillRect(x - 12 * s, y - 50 * s, 24 * s, 50 * s);
  ctx.beginPath(); ctx.moveTo(x - 80 * s, y - 62 * s); ctx.lineTo(x, y - 120 * s); ctx.lineTo(x + 80 * s, y - 62 * s); ctx.closePath();
  ctx.fillStyle = colored ? rgba([170, 140, 80], .8) : ink(.55); ctx.fill();
  for (let i = 0; i < 40; i++) { const t = r(); const sx = lerp(x - 78 * s, x + 78 * s, t), sy = y - 64 * s - (1 - Math.abs(t - .5) * 2) * 52 * s * r(); brush(ctx, [[sx, sy], [sx + rr(r, -4, 4), sy + 14 * s]], 1.4, ink(.5), .2, .4); }
}
function paintMoonGate(ctx, x, y, s, colored, snow) {
  const w = 300 * s, h = 250 * s, R = 92 * s;
  ctx.save();
  ctx.beginPath(); ctx.rect(x - w / 2, y - h, w, h); ctx.arc(x, y - R - 6 * s, R, 0, TAU, true);
  ctx.fillStyle = colored ? 'rgba(236,230,218,.96)' : 'rgba(232,226,212,.96)'; ctx.fill('evenodd');
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x, y - R - 6 * s, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1.6 * s; ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = colored ? rgba([46, 60, 70], .95) : ink(.88);
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 20 * s, y - h); ctx.quadraticCurveTo(x, y - h - 10 * s, x + w / 2 + 20 * s, y - h); ctx.lineTo(x + w / 2, y - h - 26 * s); ctx.lineTo(x - w / 2, y - h - 26 * s); ctx.closePath(); ctx.fill();
  if (snow) { ctx.fillStyle = 'rgba(252,252,255,.92)'; ctx.fillRect(x - w / 2, y - h - 32 * s, w, 8 * s); }
  ctx.restore();
}
function paintPagoda(ctx, x, y, s, a) {
  ctx.fillStyle = ink(a);
  for (let i = 0; i < 7; i++) {
    const yy = y - i * 26 * s, w = (70 - i * 7) * s;
    ctx.fillRect(x - w * .35, yy - 22 * s, w * .7, 22 * s);
    roofPath(ctx, x, yy - 18 * s, w, 12 * s, w * .3, 6 * s); ctx.fill();
  }
  ctx.fillRect(x - 1.5 * s, y - 7 * 26 * s - 24 * s, 3 * s, 26 * s);
}
function paintBridgeArch(ctx, x, y, w, s, a) {
  ctx.strokeStyle = ink(a); ctx.lineWidth = 2.5 * s;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y - w * .5, x + w / 2, y); ctx.stroke();
  ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(x - w / 2 + 10, y - 2); ctx.quadraticCurveTo(x, y - w * .62, x + w / 2 - 10, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + w * .05, w * .22, Math.PI, 0); ctx.stroke();
}

// ---- figures (for cutscenes & npcs) ----
function paintSeatedFigure(ctx, x, y, s, o = {}) {
  const robe = o.robe || 'rgba(246,242,232,.95)';
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
  ctx.fillStyle = robe; ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6 * s; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 34 * s); ctx.quadraticCurveTo(x - 20 * s, y - 14 * s, x - 26 * s, y); ctx.lineTo(x + 24 * s, y); ctx.quadraticCurveTo(x + 18 * s, y - 16 * s, x + 7 * s, y - 34 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  blob(ctx, x, y - 41 * s, 7 * s, 7.5 * s, 'rgba(240,226,206,1)'); ctx.beginPath(); ctx.arc(x, y - 41 * s, 7 * s, 0, TAU); ctx.stroke();
  blob(ctx, x - 1 * s, y - 46 * s, 7 * s, 4 * s, ink(.92)); blob(ctx, x - 1 * s, y - 52 * s, 3.5 * s, 3.5 * s, ink(.92));
  if (o.beard) brush(ctx, [[x + 2 * s, y - 36 * s], [x + 3 * s, y - 28 * s], [x + 1 * s, y - 20 * s]], 4 * s, 'rgba(230,230,230,.95)', .1, .8);
  if (o.qin) { ctx.fillStyle = 'rgba(92,58,36,.95)'; ctx.save(); ctx.translate(x + 4 * s, y - 14 * s); ctx.rotate(-.05); ctx.fillRect(-30 * s, -3 * s, 60 * s, 6 * s); ctx.strokeStyle = 'rgba(240,230,200,.7)'; ctx.lineWidth = .6; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-28 * s, -2 * s + k * 2 * s); ctx.lineTo(28 * s, -2 * s + k * 2 * s); ctx.stroke(); } ctx.restore(); }
  if (o.brush) { ctx.strokeStyle = ink(.9); ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(x + 10 * s, y - 22 * s); ctx.lineTo(x + 26 * s, y - 34 * s); ctx.stroke(); }
  ctx.restore();
}

// ---- dynamic world objects (drawn each frame) ----
function drawWater(ctx, wv, t, colored, x0, x1, theme) {
  const top = wv.y, bot = wv.bottom;
  const g = ctx.createLinearGradient(0, top, 0, bot);
  const frozen = theme === 'winter';
  if (colored) { g.addColorStop(0, frozen ? 'rgba(150,180,205,.55)' : 'rgba(70,128,140,.5)'); g.addColorStop(1, 'rgba(30,60,80,.7)'); }
  else { g.addColorStop(0, 'rgba(60,62,66,.38)'); g.addColorStop(1, 'rgba(26,26,28,.62)'); }
  ctx.fillStyle = g;
  const L = Math.max(wv.x, x0), R = Math.min(wv.x + wv.w, x1);
  if (R <= L) return;
  ctx.beginPath(); ctx.moveTo(L, bot);
  for (let x = L; x <= R; x += 8) ctx.lineTo(x, top + Math.sin(x * .03 + t * 2) * 2.2 + Math.sin(x * .011 - t * 1.3) * 1.6);
  ctx.lineTo(R, bot); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = L; x <= R; x += 8) { const y = top + Math.sin(x * .03 + t * 2) * 2.2 + Math.sin(x * .011 - t * 1.3) * 1.6; x === L ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  // classic wave pattern
  ctx.strokeStyle = colored ? 'rgba(230,245,245,.35)' : 'rgba(240,232,215,.3)'; ctx.lineWidth = 1.2;
  for (let row = 1; row < 5; row++) {
    const yy = top + row * 22; if (yy > bot - 6) break;
    ctx.beginPath();
    const off = (t * 18 * (row % 2 ? 1 : -1)) % 48;
    for (let x = L - 48 + off; x < R; x += 48) { if (x + 40 < L) continue; ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 12, yy - 9, x + 24, yy); ctx.quadraticCurveTo(x + 36, yy - 9, x + 48, yy); }
    ctx.stroke();
  }
}
function drawLotus(ctx, x, y, w, t, colored, frozen, flower) {
  if (frozen) {
    ctx.fillStyle = colored ? 'rgba(220,235,245,.95)' : 'rgba(235,232,225,.95)';
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + 10, y - 6); ctx.lineTo(x + w / 2 - 6, y - 7); ctx.lineTo(x + w / 2, y + 2); ctx.lineTo(x + w / 2 - 12, y + 9); ctx.lineTo(x - w / 2 + 8, y + 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.6; ctx.stroke();
    return;
  }
  ctx.fillStyle = colored ? 'rgba(80,140,90,.92)' : ink(.55);
  ctx.beginPath(); ctx.ellipse(x, y + 2, w / 2, 9, 0, .25, TAU - .1); ctx.lineTo(x, y + 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = colored ? 'rgba(200,230,180,.5)' : 'rgba(240,232,215,.35)'; ctx.lineWidth = 1;
  for (let k = 0; k < 7; k++) { const a = .5 + k * .8; ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + Math.cos(a) * w * .45, y + 2 + Math.sin(a) * 8); ctx.stroke(); }
  if (flower) {
    const fx = x - w * .2, fy = y - 6;
    for (let k = -2; k <= 2; k++) brush(ctx, [[fx, fy + 4], [fx + k * 4, fy - 6], [fx + k * 6, fy - 14]], 7, colored ? rgba(PAL.pink, .9) : 'rgba(250,248,240,.95)', .1, .6);
  }
}
function drawPillar(ctx, p, colored, snow) {
  const top = p.base - p.h; if (p.h < 2) return;
  const x = p.x, w = p.w;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, colored ? 'rgba(120,110,95,.95)' : 'rgba(110,104,96,.95)'); g.addColorStop(.5, colored ? 'rgba(170,158,135,.95)' : 'rgba(170,164,152,.95)'); g.addColorStop(1, colored ? 'rgba(90,80,70,.95)' : 'rgba(80,76,72,.95)');
  ctx.fillStyle = g; ctx.fillRect(x, top, w, p.h);
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 2.2; ctx.strokeRect(x, top, w, p.h);
  ctx.strokeStyle = ink(.35); ctx.lineWidth = 1;
  for (let yy = top + 26; yy < p.base; yy += 34) { ctx.beginPath(); ctx.moveTo(x + 3, yy); ctx.lineTo(x + w - 3, yy + 3); ctx.stroke(); }
  ctx.fillStyle = ink(.7); ctx.fillRect(x - 5, top - 6, w + 10, 10);
  if (snow) { ctx.fillStyle = 'rgba(252,252,255,.95)'; ctx.fillRect(x - 5, top - 10, w + 10, 6); }
  ctx.fillStyle = colored ? rgba(PAL.vermil, .9) : ink(.75);
  ctx.font = '26px XWBrush'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (p.h > 40) ctx.fillText('山', x + w / 2, top + 30);
}
function drawFog(ctx, f, t) {
  const a = f.alpha; if (a <= 0) return;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const px = f.x + f.w / 2 + Math.sin(t * .8 + i * 1.7) * f.w * .4, py = f.y + (i + .5) / 9 * f.h + Math.cos(t * .6 + i) * 10;
    const R = f.w * .9 + 20;
    const g = ctx.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, ink(.55 * a)); g.addColorStop(.6, ink(.25 * a)); g.addColorStop(1, ink(0));
    ctx.fillStyle = g; ctx.fillRect(px - R, py - R, R * 2, R * 2);
  }
  ctx.strokeStyle = ink(.5 * a); ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const cy = f.y + f.h * (i + .5) / 5, cx = f.x + f.w / 2;
    ctx.beginPath(); ctx.arc(cx + Math.sin(t + i) * 8, cy, 14 + i % 3 * 6, t * (i % 2 ? 1 : -1) + i, t * (i % 2 ? 1 : -1) + i + 4); ctx.stroke();
  }
  ctx.restore();
}
function drawHidden(ctx, h, t) {
  const a = h.vis;
  if (a < .02) {
    ctx.strokeStyle = 'rgba(200,210,230,.12)'; ctx.setLineDash([3, 9]); ctx.lineWidth = 1.2;
    ctx.strokeRect(h.x, h.y, h.w, 14); ctx.setLineDash([]);
    return;
  }
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, h.y - 10, 0, h.y + 26);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.3, 'rgba(235,240,255,.95)'); g.addColorStop(1, 'rgba(160,175,210,.2)');
  ctx.fillStyle = g; ctx.fillRect(h.x - 6, h.y - 10, h.w + 12, 36);
  ctx.strokeStyle = 'rgba(120,135,170,.9)'; ctx.lineWidth = 1.6; ctx.strokeRect(h.x, h.y, h.w, 12);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 4; i++) blob(ctx, h.x + h.w * (i + .5) / 4 + Math.sin(t * 2 + i) * 3, h.y - 6 + Math.cos(t * 3 + i) * 3, 1.5, 1.5, 'rgba(255,255,255,.9)');
  ctx.restore();
}
function drawGate(ctx, g, colored, snow) {
  if (g.open >= 1) return;
  const h = g.h * (1 - easeInOut(g.open));
  const x = g.x, y = g.y + g.h - h;
  ctx.save();
  ctx.fillStyle = colored ? 'rgba(130,40,30,.95)' : 'rgba(60,54,50,.95)';
  ctx.fillRect(x, y, g.w, h);
  ctx.strokeStyle = colored ? rgba(PAL.gold, .8) : 'rgba(230,222,205,.45)'; ctx.lineWidth = 1.4;
  for (let yy = y + 10; yy < y + h - 4; yy += 16) { ctx.beginPath(); ctx.moveTo(x + 4, yy); ctx.lineTo(x + g.w - 4, yy); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x + g.w / 2, y + 4); ctx.lineTo(x + g.w / 2, y + h - 4); ctx.stroke();
  ctx.strokeStyle = ink(.9); ctx.lineWidth = 2.4; ctx.strokeRect(x, y, g.w, h);
  ctx.fillStyle = ink(.9); ctx.fillRect(x - 10, g.y - 14, g.w + 20, 14);
  if (snow) { ctx.fillStyle = 'rgba(252,252,255,.95)'; ctx.fillRect(x - 10, g.y - 19, g.w + 20, 6); }
  ctx.restore();
}
function drawLantern(ctx, c, t, colored) {
  const x = c.x, y = c.y;
  ctx.fillStyle = 'rgba(120,114,104,.95)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6;
  ctx.fillRect(x - 4, y - 34, 8, 34); ctx.strokeRect(x - 4, y - 34, 8, 34);
  ctx.fillRect(x - 12, y - 4, 24, 4);
  ctx.fillRect(x - 11, y - 54, 22, 20); ctx.strokeRect(x - 11, y - 54, 22, 20);
  ctx.beginPath(); ctx.moveTo(x - 18, y - 54); ctx.quadraticCurveTo(x, y - 62, x + 18, y - 54); ctx.lineTo(x + 8, y - 66); ctx.lineTo(x - 8, y - 66); ctx.closePath(); ctx.fillStyle = ink(.85); ctx.fill();
  if (c.lit) {
    const f = .8 + Math.sin(t * 9 + x) * .1 + Math.sin(t * 13) * .05;
    const g = ctx.createRadialGradient(x, y - 44, 0, x, y - 44, 60 * f);
    g.addColorStop(0, 'rgba(255,190,100,.55)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 60, y - 104, 120, 120);
    blob(ctx, x, y - 44, 5 * f, 7 * f, 'rgba(255,200,110,.95)');
  } else { ctx.fillStyle = ink(.6); ctx.fillRect(x - 6, y - 50, 12, 12); }
}
function drawScrollItem(ctx, s, t) {
  const y = s.y + Math.sin(t * 2 + s.x) * 5;
  const g = ctx.createRadialGradient(s.x, y, 0, s.x, y, 34);
  g.addColorStop(0, 'rgba(255,230,170,.45)'); g.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = g; ctx.fillRect(s.x - 34, y - 34, 68, 68);
  ctx.save(); ctx.translate(s.x, y); ctx.rotate(-.35 + Math.sin(t * 1.3) * .08);
  ctx.fillStyle = 'rgba(244,236,214,1)'; ctx.fillRect(-14, -6, 28, 12);
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.4; ctx.strokeRect(-14, -6, 28, 12);
  ctx.fillStyle = 'rgba(110,70,40,1)'; ctx.fillRect(-17, -7, 4, 14); ctx.fillRect(13, -7, 4, 14);
  ctx.fillStyle = rgba(PAL.vermil, 1); ctx.fillRect(-2, -7, 4, 14);
  ctx.restore();
}
function drawStele(ctx, s, t, revealed, near) {
  const x = s.x, y = s.y, w = 56, h = 96;
  ctx.fillStyle = 'rgba(128,124,116,.97)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + 12); ctx.quadraticCurveTo(x, y - h - 10, x + w / 2, y - h + 12); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(90,86,80,1)'; ctx.fillRect(x - w / 2 - 8, y - 10, w + 16, 10);
  ctx.font = '15px XWBody'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  s.seq.forEach((n, i) => {
    const hid = s.hidden && s.hidden.includes(i) && !revealed;
    ctx.fillStyle = hid ? 'rgba(60,56,50,.35)' : (s.progress > i ? rgba(PAL.vermil, 1) : 'rgba(24,21,19,.9)');
    ctx.fillText(hid ? '?' : NOTE_GLYPH[n], x, y - h + 20 + i * 17);
  });
  if (near) {
    const bx = x, by = y - h - 46;
    ctx.fillStyle = 'rgba(244,238,224,.92)'; ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2;
    const bw = s.seq.length * 40 + 16;
    ctx.fillRect(bx - bw / 2, by - 22, bw, 44); ctx.strokeRect(bx - bw / 2, by - 22, bw, 44);
    ctx.font = '26px XWBrush';
    s.seq.forEach((n, i) => {
      const hid = s.hidden && s.hidden.includes(i) && !revealed;
      ctx.fillStyle = hid ? 'rgba(60,56,50,.4)' : (s.progress > i ? rgba(PAL.vermil, 1) : ink(.9));
      ctx.fillText(hid ? '？' : NOTE_GLYPH[n], bx - bw / 2 + 28 + i * 40, by + 1);
    });
  }
}
function drawThorns(ctx, th, t) {
  for (let x = th.x + 6; x < th.x + th.w; x += 12) {
    const h = 18 + Math.sin(x * 1.7) * 6;
    brush(ctx, [[x - 6, th.y + th.h], [x + Math.sin(t * 2 + x) * 1.5, th.y + th.h - h], [x + 3, th.y + th.h - h - 6]], 5, ink(.9), 0, 1, .02);
    brush(ctx, [[x, th.y + th.h - h * .5], [x + 8, th.y + th.h - h * .7]], 2, ink(.85), 0, 1, .05);
  }
}
function noteBadge(ctx, x, y, n, done, scale = 1) {
  ctx.fillStyle = done ? rgba(PAL.vermil, .95) : 'rgba(244,238,224,.95)';
  ctx.beginPath(); ctx.arc(x, y, 12 * scale, 0, TAU); ctx.fill();
  ctx.strokeStyle = ink(.8); ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = done ? 'rgba(250,245,235,1)' : ink(.92);
  ctx.font = `${17 * scale}px XWBrush`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(NOTE_GLYPH[n], x, y + 1);
}
function drawWisp(ctx, e, t) {
  const x = e.x, y = e.y + Math.sin(t * 2.4 + e.ph) * 6, R = e.r;
  const a = e.dying > 0 ? 1 - e.dying : 1, sc = 1 + (e.dying > 0 ? e.dying * .8 : 0);
  ctx.save(); ctx.globalAlpha = a;
  for (let k = 0; k < 5; k++) {
    const ang = Math.PI / 2 + (k - 2) * .35, L = R * (1.4 + .4 * Math.sin(t * 3 + k));
    const pts = [];
    for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([x + Math.cos(ang) * L * u * sc + Math.sin(t * 4 + k + u * 4) * 4 * u, y + Math.sin(ang) * L * u * sc]); }
    brush(ctx, pts, R * .55, ink(.5), 0, 1, .02);
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6 * sc);
  g.addColorStop(0, ink(.95)); g.addColorStop(.55, ink(.75)); g.addColorStop(1, ink(0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.6 * sc, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(60,56,52,.8)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, R * .7, t * 2, t * 2 + 3.5); ctx.stroke();
  const ex = e.face || 1;
  blob(ctx, x - 5 + ex * 3, y - 2, 2.6, 3.4, 'rgba(240,232,215,.95)'); blob(ctx, x + 5 + ex * 3, y - 2, 2.6, 3.4, 'rgba(240,232,215,.95)');
  ctx.restore();
  if (e.dying <= 0) {
    const seq = e.seq, n = seq.length, by = y - R - 22;
    for (let i = 0; i < n; i++) noteBadge(ctx, x + (i - (n - 1) / 2) * 27, by, seq[i], i < e.prog, n > 1 ? .9 : 1);
  }
}

// ---- the protagonist A-Yin ----
const HERO_SCALE = 1.45;
function drawPlayer(ctx, p, t) {
  const x = p.x, y = p.y, S = HERO_SCALE, F = p.fvis ?? p.facing, st = p.st || 0;
  const hurt = (p.hurtT || 0) > 0, blinkOn = hurt || (p.blink !== undefined && p.blink < 0);
  if (p.inv > 0 && !hurt && Math.floor(p.inv * 14) % 2 === 0) ctx.globalAlpha = .5;
  // Gale Step afterimages
  if (p.dashT > 0) for (let k = 3; k >= 1; k--) { ctx.save(); ctx.globalAlpha = .12 * k; ctx.translate(x - p.dashDir * k * 22, y); ctx.scale(S * p.dashDir, S); blob(ctx, 0, -22, 11, 20, 'rgba(96,150,110,1)'); ctx.restore(); }
  // ribbon (world space)
  const rb = p.ribbon;
  if (rb) { brush(ctx, rb.map(q => [q.x, q.y]), 6, rgba(PAL.vermil, .95), 0, 1, .1); brush(ctx, rb.slice(0, 5).map(q => [q.x, q.y + 1]), 2, 'rgba(120,30,24,.5)', 0, 1, .1); }
  const onG = p.onGround, spd = Math.min(1, Math.abs(p.vx) / PHYS.RUN), running = onG && spd > .08;
  const ph = p.anim * 14, run = running ? Math.sin(ph) : 0;
  const rising = !onG && p.vy < -120, falling = !onG && p.vy > 160;
  const bob = running ? -Math.abs(Math.cos(ph)) * 1.6 * spd : (onG ? Math.sin(t * 2.2) * .35 : 0);
  const flare = falling ? Math.min(1, (p.vy - 160) / 600) : 0;
  const trail = clamp(-p.vx * F * .012, -3, 4) + (onG ? 0 : 1.5);       // cloth trails behind motion
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.lean || 0);
  ctx.scale(S * F * (1 - st * .55), S * (1 + st));
  const W = 'rgba(250,247,240,1)', shade = 'rgba(190,184,172,.55)', line = ink(.9);
  // ---- qin on the back, with a swinging tassel
  ctx.save(); ctx.translate(-8, -27 + bob); ctx.rotate(-1.05 + trail * .02);
  ctx.fillStyle = 'rgba(92,56,34,1)'; ctx.beginPath(); ctx.moveTo(-18, -3.5); ctx.quadraticCurveTo(0, -5.5, 18, -3); ctx.lineTo(18, 3); ctx.quadraticCurveTo(0, 4.5, -18, 3.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,170,.75)'; ctx.lineWidth = .45; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-16, k * 1.4); ctx.lineTo(16, k * 1.4); ctx.stroke(); }
  ctx.strokeStyle = rgba(PAL.vermil, .9); ctx.lineWidth = 1.2; const tx2 = -18, sw2 = Math.sin(t * 4) * 1.5 + trail;
  ctx.beginPath(); ctx.moveTo(tx2, 0); ctx.quadraticCurveTo(tx2 - 3, 5, tx2 - 4 + sw2, 10); ctx.stroke(); blob(ctx, tx2 - 4 + sw2, 11, 1.4, 2.2, rgba(PAL.vermil, .9));
  ctx.restore();
  // ---- legs
  const leg = (hx, fx, fy, kneeF) => {
    const kx = (hx + fx) / 2 + kneeF, ky = (-10 + fy) / 2 - 1;
    brush(ctx, [[hx, -11 + bob], [kx, ky + bob * .5], [fx, fy - 2]], 3.4, ink(.82), .05, .25, .5);
    blob(ctx, fx + 1.6, fy - 1.3, 3.6, 2, ink(.95));
  };
  if (onG) {
    if (running) {
      const a = Math.sin(ph), b = Math.sin(ph + Math.PI);
      leg(-1, a * 8 * spd, -Math.max(0, Math.cos(ph)) * 4 * spd, 2.5);
      leg(1, b * 8 * spd, -Math.max(0, Math.cos(ph + Math.PI)) * 4 * spd, 2.5);
    } else { leg(-2, -4, 0, 1); leg(2, 4.5, 0, 1); }
  } else if (rising) { leg(-1, -3, -6, 3); leg(1, 5, -8, 4); }
  else { leg(-1, -4 + flare * 2, 0, 1); leg(1, 4, -2 + flare * 2, 1.5); }
  // ---- sleeves (back arm first)
  const sleeve = (front) => {
    const s = front ? 1 : -1;
    let ex, ey, cx, cy;                                   // sleeve end and control point
    if (p.gliding) { const fl = Math.sin(t * 18) * 2; ex = s * 26 + 2; ey = -22 + fl; cx = s * 18; cy = -36 + fl; }
    else if (p.playT > 0 && front) { ex = 17; ey = -19; cx = 13; cy = -27; }
    else if (hurt) { ex = -12 + s * 4; ey = -36; cx = -6; cy = -34; }
    else if (rising) { ex = s * 9 - 4; ey = -33; cx = s * 8; cy = -36; }
    else if (falling) { ex = s * 14 - 3; ey = -30 - flare * 4; cx = s * 12; cy = -34; }
    else if (running) { const sw = Math.sin(ph + (front ? Math.PI : 0)) * 6 * spd; ex = 2 + sw - trail; ey = -15; cx = 6 + sw * .5; cy = -24; }
    else { ex = (front ? 5 : -2) - trail * .3; ey = -13 + Math.sin(t * 2.2 + (front ? 0 : 1)) * .4; cx = front ? 9 : 2; cy = -22; }
    const shx = front ? 4 : -3, shy = -30 + bob;
    ctx.fillStyle = front ? W : 'rgba(226,220,206,1)'; ctx.strokeStyle = line; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(shx - 3, shy); ctx.quadraticCurveTo(cx, cy + bob, ex, ey + bob);
    ctx.quadraticCurveTo(ex - 5, ey + bob + 6, ex - 9 + (front ? 0 : 2), ey + bob + 3);
    ctx.quadraticCurveTo(shx - 3, (shy + ey) / 2 + 4, shx - 4, shy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    blob(ctx, ex - 1, ey + bob + 1.5, 2, 1.8, 'rgba(238,222,200,1)');      // hand
  };
  sleeve(false);
  // ---- robe
  const hemY = -7 + flare * -5, hl = -12 - trail * 1.2 - flare * 3, hr = 12 - trail * .6 + flare * 3;
  const hemWave = Math.sin(t * 7 + p.x * .05) * (running || !onG ? 1.4 : .4);
  ctx.fillStyle = W; ctx.strokeStyle = line; ctx.lineWidth = 1.7; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -32 + bob);
  ctx.quadraticCurveTo(-10 - trail * .5, -18 + bob, hl, hemY + hemWave);
  ctx.quadraticCurveTo(-4, hemY + 3 - hemWave, 1, hemY + 1); ctx.quadraticCurveTo(6, hemY + 3 + hemWave, hr, hemY - hemWave);
  ctx.quadraticCurveTo(9, -18 + bob, 7, -32 + bob); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  const g = ctx.createLinearGradient(-12, 0, 10, 0); g.addColorStop(0, shade); g.addColorStop(.55, 'rgba(190,184,172,0)'); ctx.fillStyle = g; ctx.fillRect(-16, -40, 32, 40);
  ctx.strokeStyle = ink(.28); ctx.lineWidth = .9;
  for (const fx of [-4, 3]) { ctx.beginPath(); ctx.moveTo(fx * .3, -24 + bob); ctx.quadraticCurveTo(fx - trail * .4, -14, fx * 1.4 - trail * .6, hemY + 1); ctx.stroke(); }
  ctx.restore();
  ctx.stroke();
  // collar
  ctx.strokeStyle = rgba(PAL.vermil, .85); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-4, -31 + bob); ctx.lineTo(1.5, -25 + bob); ctx.lineTo(6, -31 + bob); ctx.stroke();
  // sash and its tails
  ctx.fillStyle = rgba(PAL.vermil, 1); ctx.beginPath(); ctx.moveTo(-9, -24 + bob); ctx.lineTo(9, -24 + bob); ctx.lineTo(8.5, -20.5 + bob); ctx.lineTo(-9.5, -20.5 + bob); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 2; k++) {
    const L = 9 + k * 3, sw = Math.sin(t * 9 + k * 1.3) * (1 + Math.abs(trail) * .4);
    brush(ctx, quad([-8, -22 + bob], [-11 - trail * 1.5, -18 + bob + k * 2], [-10 - trail * 2.6 - k * 2, -22 + L * .9 + sw + bob], 6), 2.2, rgba(PAL.vermil, .92), .1, .9, .1);
  }
  sleeve(true);
  // ---- head
  const hy = -38 + bob + (rising ? -.5 : 0);
  // hair behind
  blob(ctx, -2.2, hy + 1, 7.6, 7.8, ink(.95));
  const strand = Math.sin(t * 3) * .8 - trail * .6;
  brush(ctx, [[-6, hy - 2], [-8 + strand, hy + 6], [-7 + strand * 1.6, hy + 12]], 2.4, ink(.9), .1, .9, .1);
  // face
  ctx.fillStyle = 'rgba(244,233,216,1)'; ctx.beginPath(); ctx.ellipse(.8, hy + .6, 6.4, 7, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = ink(.8); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(.8, hy + .6, 6.4, 7, 0, -.6, 2.4); ctx.stroke();
  // fringe and bun with a hairpin
  ctx.fillStyle = ink(.95); ctx.beginPath(); ctx.moveTo(-6.4, hy + 1); ctx.quadraticCurveTo(-6, hy - 8.5, 1.5, hy - 7.6); ctx.quadraticCurveTo(7, hy - 6.5, 7.6, hy - 1.5); ctx.quadraticCurveTo(4, hy - 4.6, 1, hy - 3.6); ctx.quadraticCurveTo(-2.5, hy - 2.2, -6.4, hy + 1); ctx.fill();
  blob(ctx, -4.6, hy - 9.4, 4.6, 4.1, ink(.96));
  ctx.strokeStyle = 'rgba(200,160,80,1)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-11, hy - 7.5); ctx.lineTo(1.5, hy - 12); ctx.stroke(); blob(ctx, 1.8, hy - 12.1, 1.3, 1.3, rgba(PAL.vermil, 1));
  // eye
  ctx.strokeStyle = ink(.95); ctx.fillStyle = ink(.95);
  if (hurt) { ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(2.6, hy - 1.2); ctx.lineTo(4.6, hy + .2); ctx.lineTo(2.6, hy + 1.4); ctx.stroke(); }
  else if (blinkOn) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(2.4, hy + .4); ctx.quadraticCurveTo(3.8, hy + 1.2, 5, hy + .3); ctx.stroke(); }
  else { blob(ctx, 3.8, hy + .2, 1.15, 1.55, ink(.95)); blob(ctx, 4.1, hy - .4, .4, .4, 'rgba(255,255,255,.9)'); }
  blob(ctx, 4.6, hy + 3.4, 1.7, .9, 'rgba(222,120,110,.45)');
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawNPC(ctx, n, t, colored, near) {
  const x = n.x, y = n.y;
  if (near) {
    const g = ctx.createRadialGradient(x, y - 40, 0, x, y - 40, 90);
    g.addColorStop(0, 'rgba(255,240,200,.3)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 130, 180, 180);
  }
  if (n.kind === 'fisher') {
    // rock seat
    paintRockDecor(ctx, x - 34, y, 68, 18, rng(4), colored);
    ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 10, y - 30); ctx.quadraticCurveTo(x + 80, y - 110, x + 150, y - 96); ctx.stroke();
    ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x + 150, y - 96); ctx.quadraticCurveTo(x + 158, y - 40, x + 160 + Math.sin(t) * 3, y + 40); ctx.stroke();
    ctx.fillStyle = colored ? 'rgba(150,120,70,.95)' : 'rgba(110,100,85,.95)';
    ctx.beginPath(); ctx.moveTo(x - 22, y - 16); ctx.lineTo(x - 4, y - 46); ctx.lineTo(x + 18, y - 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.4; ctx.stroke();
    for (let i = 0; i < 9; i++) brush(ctx, [[x - 14 + i * 3.5, y - 38 + Math.abs(i - 4) * 2], [x - 20 + i * 5, y - 14]], 1.2, ink(.6), .2, .2);
    blob(ctx, x - 2, y - 52, 6, 6.5, 'rgba(232,214,190,1)');
    brush(ctx, [[x + 1, y - 48], [x + 2, y - 40]], 3.5, 'rgba(235,235,235,.95)', .1, .8);
    ctx.fillStyle = colored ? 'rgba(190,160,90,.98)' : 'rgba(150,140,120,.98)';
    ctx.beginPath(); ctx.moveTo(x - 30, y - 52); ctx.quadraticCurveTo(x - 2, y - 76, x + 26, y - 52); ctx.quadraticCurveTo(x - 2, y - 58, x - 30, y - 52); ctx.fill(); ctx.strokeStyle = ink(.85); ctx.stroke();
  } else if (n.kind === 'crane') {
    const bob = Math.sin(t * 1.5) * 3;
    ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 2, y - 40); ctx.moveTo(x + 6, y); ctx.lineTo(x + 4, y - 40); ctx.stroke();
    blob(ctx, x, y - 58, 30, 18, 'rgba(250,250,248,1)'); ctx.beginPath(); ctx.ellipse(x, y - 58, 30, 18, 0, 0, TAU); ctx.stroke();
    brush(ctx, [[x - 18, y - 60], [x - 34, y - 52], [x - 44, y - 44]], 12, ink(.92), .1, .8);
    const neck = bez([x + 20, y - 66], [x + 34, y - 90], [x + 14, y - 106 + bob], [x + 26, y - 122 + bob], 10);
    brush(ctx, neck, 6, 'rgba(250,250,248,1)', 0, 0, 1);
    ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.3; ctx.beginPath(); neck.forEach((p, i) => i ? ctx.lineTo(p[0] + 3, p[1]) : ctx.moveTo(p[0] + 3, p[1])); ctx.stroke();
    brush(ctx, neck.slice(4, 9), 5, ink(.9), .1, .1);
    blob(ctx, x + 27, y - 124 + bob, 6, 5, 'rgba(250,250,248,1)');
    blob(ctx, x + 27, y - 129 + bob, 3.5, 2.5, colored ? rgba(PAL.vermil, 1) : ink(.7));
    brush(ctx, [[x + 31, y - 124 + bob], [x + 48, y - 119 + bob]], 2.6, colored ? 'rgba(140,120,70,1)' : ink(.8), .05, .9);
  } else if (n.kind === 'monk') {
    const glow = n.awake ? .5 + Math.sin(t * 2) * .1 : 0;
    if (glow) { const g = ctx.createRadialGradient(x, y - 40, 0, x, y - 40, 80); g.addColorStop(0, `rgba(255,220,150,${glow * .5})`); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 80, y - 120, 160, 160); }
    ctx.fillStyle = 'rgba(140,136,126,1)'; ctx.fillRect(x - 36, y - 12, 72, 12);
    paintSeatedFigure(ctx, x, y - 12, 1.25, { robe: colored ? 'rgba(170,120,70,.98)' : 'rgba(150,146,136,1)' });
    blob(ctx, x - 1, y - 75, 8.5, 9, 'rgba(160,156,146,1)');
    if (colored) for (let i = 0; i < 3; i++) blob(ctx, x - 20 + i * 18, y - 14, 6, 3, 'rgba(80,120,70,.6)');
  } else if (n.kind === 'echo') {
    ctx.save(); ctx.globalAlpha = .55 + Math.sin(t * 2.3) * .12;
    paintSeatedFigure(ctx, x, y, 1.25, { qin: true, robe: 'rgba(225,232,245,.9)' });
    ctx.restore();
  }
}
// boss ink wraith
function drawWraith(ctx, b, t) {
  const x = b.x, y = b.y, R = b.r;
  ctx.save(); ctx.globalAlpha = b.alpha;
  for (let k = 0; k < 16; k++) {
    const ang = k / 16 * TAU + Math.sin(t * .7 + k) * .3, L = R * (1.3 + .5 * Math.sin(t * 1.3 + k * 1.7));
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([x + Math.cos(ang + Math.sin(t * 2 + u * 3 + k) * .25 * u) * L * u, y + Math.sin(ang + Math.sin(t * 2 + u * 3 + k) * .25 * u) * L * u * .8]); }
    brush(ctx, pts, R * .4, ink(.55), 0, 1, .02);
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.5);
  g.addColorStop(0, ink(.98)); g.addColorStop(.6, ink(.85)); g.addColorStop(1, ink(0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.5, 0, TAU); ctx.fill();
  if (b.shield > 0) { ctx.strokeStyle = `rgba(200,190,170,${.4 * b.shield})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R * 1.7 + Math.sin(t * 3) * 4, 0, TAU); ctx.stroke(); }
  const blink = Math.sin(t * .9) > .97 ? .2 : 1;
  blob(ctx, x - R * .3, y - R * .1, R * .1, R * .16 * blink, 'rgba(240,232,215,.95)');
  blob(ctx, x + R * .3, y - R * .1, R * .1, R * .16 * blink, 'rgba(240,232,215,.95)');
  ctx.restore();
}
