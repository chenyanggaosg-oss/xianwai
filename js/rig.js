'use strict';
// ---------- A-Yin's rig: two-bone IK legs that plant on the ground, eased poses, verlet cloth ----------
// Local space: feet at (0,0), facing +x, y down (canvas). One local unit = RIG_K world px.
const RIG_K = 1.28;
const BONE = { thigh: 12, shin: 11.4, torso: 15.5, neck: 3.4, headR: 5.9, upper: 8.8, fore: 8.2 };

class Chain {
  constructor(n, seg) { this.n = n; this.seg = seg; this.p = []; for (let i = 0; i < n; i++) this.p.push({ x: 0, y: 0, px: 0, py: 0 }); this.live = false; }
  reset(x, y, dx = 0, dy = 1) { this.p.forEach((q, i) => { q.x = q.px = x + dx * this.seg * i; q.y = q.py = y + dy * this.seg * i; }); this.live = true; }
  // anchor: world point; rest(i) → world point the cloth would like to hang at; stiff 0..1
  step(ax, ay, dt, g, damp, rest, stiff, wind = 0) {
    const p = this.p;
    if (!this.live || Math.hypot(p[0].x - ax, p[0].y - ay) > 160) this.reset(ax, ay);
    p[0].x = p[0].px = ax; p[0].y = p[0].py = ay;
    for (let i = 1; i < this.n; i++) {
      const q = p[i], vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp;
      q.px = q.x; q.py = q.y; q.x += vx + wind * dt * dt; q.y += vy + g * dt * dt;
      if (rest) { const r = rest(i); q.x += (r[0] - q.x) * stiff; q.y += (r[1] - q.y) * stiff; }
    }
    for (let k = 0; k < 3; k++) for (let i = 1; i < this.n; i++) {
      const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - this.seg) / d;
      if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f * .5; a.y += dy * f * .5; b.x -= dx * f * .5; b.y -= dy * f * .5; }
    }
  }
}

// two-bone IK: hip → knee → foot; bend +1 puts the knee forward
function ik2(hx, hy, fx, fy, l1, l2, bend) {
  let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy);
  const mx = l1 + l2 - .05;
  if (d > mx) { fx = hx + dx / d * mx; fy = hy + dy / d * mx; dx = fx - hx; dy = fy - hy; d = mx; }
  d = Math.max(d, Math.abs(l1 - l2) + .1);
  const a = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ang = a - bend * A;
  return { kx: hx + Math.cos(ang) * l1, ky: hy + Math.sin(ang) * l1, fx, fy };
}
const easeIO = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

const POSE_KEYS = ['hipX', 'hipY', 'lean', 'head', 'aBs', 'aBe', 'aFs', 'aFe', 'fBx', 'fBy', 'fFx', 'fFy', 'toeB', 'toeF'];
function pose(o) { return Object.assign({ hipX: 0, hipY: 22.6, lean: .03, head: 0, aBs: .12, aBe: .25, aFs: -.05, aFe: .3, fBx: -3.4, fBy: 0, fFx: 3.8, fFy: 0, toeB: 0, toeF: 0 }, o); }

class HeroRig {
  constructor() {
    this.cur = pose({}); this.hold = 0; this.sw = 0; this.ph = 0; this.landT = 0; this.wasG = true; this.pluck = 0;
    this.skirt = [-7.2, -3.6, 0, 3.6, 7.2].map(() => new Chain(5, 4.6 * RIG_K));
    this.sleeveB = [new Chain(3, 3.6 * RIG_K), new Chain(4, 3.4 * RIG_K)];
    this.sleeveF = [new Chain(3, 3.6 * RIG_K), new Chain(4, 3.4 * RIG_K)];
    this.sash = [new Chain(5, 3.4 * RIG_K), new Chain(5, 3 * RIG_K)];
    this.ribbon = new Chain(9, 4.6 * RIG_K); this.lock = new Chain(4, 2.6 * RIG_K); this.tassel = new Chain(3, 2.2 * RIG_K); this.qinTassel = new Chain(4, 2.4 * RIG_K);
    this.J = null;
  }
  target(P, t, dt) {
    const onG = P.onGround, spd = Math.min(1.25, Math.abs(P.vx) / PHYS.RUN);
    if (P.onWall) return pose({ hipY: 22.4, hipX: -.5, lean: -.06, head: -.12, aBs: 1.95, aBe: .7, aFs: 2.55, aFe: .35, fBx: 1.5, fBy: 3, fFx: 5.5, fFy: 8, toeB: .3, toeF: -.4 });
    if (P.dashT > 0) return pose({ hipY: 21.5, lean: .55, head: -.25, aBs: -1.5, aBe: .2, aFs: -1.15, aFe: .35, fBx: -10, fBy: 4, fFx: 2, fFy: 7, toeB: .5, toeF: .3 });
    if ((P.hurtT || 0) > 0) return pose({ hipY: 22.0, lean: -.38, head: -.35, aBs: -1.1, aBe: .5, aFs: -.5, aFe: .8, fBx: -5, fBy: onG ? 0 : 3, fFx: 6, fFy: onG ? 1.5 : 5 });
    if (P.gliding) { const fl = Math.sin(t * 9) * .08; return pose({ hipY: 23.3, lean: .16, head: -.08, aBs: -1.75 + fl, aBe: .05, aFs: 1.62 - fl, aFe: -.05, fBx: -9, fBy: 3.5, fFx: -5, fFy: 5.5, toeB: .6, toeF: .5 }); }
    if (!onG) {
      if (P.vy < -150) return pose({ hipY: 23.2, lean: .08, head: -.05, aBs: -.55, aBe: .7, aFs: .55, aFe: .9, fBx: -4.5, fBy: 3, fFx: 4.2, fFy: 8.5, toeB: .4, toeF: .2 });
      const f = clamp((P.vy - 50) / 700, 0, 1);
      return pose({ hipY: 23.6, lean: .02 - f * .06, head: .05 * f, aBs: -.5 - f * .7, aBe: .35, aFs: .45 + f * .6, aFe: .3, fBx: -3.6, fBy: 1.5 + (1 - f) * 2, fFx: 3.6, fFy: 3 - f * 1.5, toeB: .3, toeF: .25 });
    }
    // on the ground
    let p;
    if (spd > .06) {
      const S = 3.4 + 5.6 * Math.min(1, spd), lift = 2.6 + 4.6 * Math.min(1, spd);
      const foot = ph => {
        ph = ((ph % 1) + 1) % 1;
        if (ph < .5) { const u = ph / .5; return [S * (1 - 2 * u), 0, 0]; }
        const u = (ph - .5) / .5; return [-S + 2 * S * easeIO(u), lift * Math.sin(Math.PI * u), .5 * Math.sin(Math.PI * u) - .2 * u];
      };
      const a = foot(this.ph), b = foot(this.ph + .5), sw = Math.cos(this.ph * TAU) * Math.min(1, spd);
      p = pose({
        hipY: 22.3 - Math.min(1, spd) * (.9 + .9 * Math.cos(this.ph * 4 * Math.PI)), hipX: .6 * spd, lean: .1 + .12 * Math.min(1, spd), head: -.07 * spd,
        fFx: a[0], fFy: a[1], toeF: a[2], fBx: b[0], fBy: b[1], toeB: b[2],
        aFs: -.75 * sw + .12, aFe: .45 + .35 * Math.max(0, sw), aBs: .75 * sw + .12, aBe: .45 + .35 * Math.max(0, -sw),
      });
    } else {
      const br = Math.sin(t * 2.1);
      p = pose({ hipY: 22.6 + br * .22, lean: .025 + br * .01, head: Math.sin(t * .7) * .04, aBs: .1 + br * .02, aFs: -.04 - br * .02 });
    }
    if (this.landT > 0) { const k = this.landT / .16; p.hipY -= 4.6 * k; p.lean += .16 * k; p.aBs += .3 * k; p.aFs += .35 * k; p.head += .08 * k; }
    if (P.playT > 0 || this.pluck > 0 || (P.holdT || 0) > 0) {
      // the qin cradled across the forearms: back hand steadies the head, front hand plucks
      p.aBs = .42; p.aBe = 1.42; p.aFs = .9; p.aFe = .98 + Math.sin(t * 40) * .08 * this.pluck; p.head = .1 + .04 * this.pluck;
      if (!P.onGround) { p.aBs += .25; p.aFs += .2; }
    }
    return p;
  }
  update(P, dt, t) {
    if (dt <= 0) return;
    const spd = Math.abs(P.vx);
    if (P.onGround && spd > 15) { const S = 3.4 + 5.6 * Math.min(1, spd / PHYS.RUN); this.ph += dt * spd / (4 * S * RIG_K); }
    if (P.onGround && !this.wasG) this.landT = .16; this.wasG = P.onGround;
    if (this.landT > 0) this.landT -= dt;
    if (P.playT > .25) this.pluck = 1; this.pluck = Math.max(0, this.pluck - dt * 3);
    const tg = this.target(P, t, dt), c = this.cur;
    const k = 1 - Math.exp(-dt * (P.onGround && spd > 15 ? 26 : 15));
    for (const key of POSE_KEYS) c[key] += (tg[key] - c[key]) * k;
    const holding = P.playT > 0 || (P.holdT || 0) > 0 || (P.swingT || 0) > 0;
    this.hold += ((holding ? 1 : 0) - this.hold) * (1 - Math.exp(-dt * (holding ? 16 : 6)));
    this.sw += (((P.swingT || 0) > .02 ? 1 : 0) - this.sw) * (1 - Math.exp(-dt * 30));
    if ((P.swingT || 0) > 0) {
      // two-handed sweep: raise the qin overhead and bring it down in front like a staff
      const u = 1 - P.swingT / .32, wind = u < .22 ? easeIO(u / .22) : 1, cut = u < .22 ? 0 : Math.min(1, easeIO((u - .22) / .3));
      const s = lerp(lerp(c.aFs, P.swingDown ? 2.2 : 3.3, wind), P.swingDown ? -.15 : .5, cut);
      c.aFs = s; c.aFe = .18; c.aBs = s - .2; c.aBe = .42;
      c.lean = lerp(c.lean, -.08, wind * (1 - cut)) + .24 * cut * (1 - Math.max(0, u - .7) / .3);
      c.hipY -= 1.6 * cut * (1 - u); c.head = -.1 * wind + .1 * cut;
    }
    this.solve(P);
    this.cloth(P, dt, t);
  }
  // local → world
  W(P, lx, ly) { const F = P.fvis ?? P.facing; return [P.x + lx * RIG_K * F, P.y + ly * RIG_K]; }
  solve(P) {
    const c = this.cur, J = {};
    const hip = [c.hipX, -c.hipY], up = [Math.sin(c.lean), -Math.cos(c.lean)], n = [Math.cos(c.lean), Math.sin(c.lean)];
    const neck = [hip[0] + up[0] * BONE.torso, hip[1] + up[1] * BONE.torso];
    const ha = c.lean + c.head, hc = [neck[0] + Math.sin(ha) * (BONE.neck + BONE.headR), neck[1] - Math.cos(ha) * (BONE.neck + BONE.headR)];
    const waist = [hip[0] + up[0] * 3.2, hip[1] + up[1] * 3.2];
    const legB = ik2(hip[0] - 1.6, hip[1], c.fBx, -c.fBy, BONE.thigh, BONE.shin, 1);
    const legF = ik2(hip[0] + 1.6, hip[1], c.fFx, -c.fFy, BONE.thigh, BONE.shin, 1);
    const arm = (sh, s, e) => {
      const el = [sh[0] + Math.sin(s) * BONE.upper, sh[1] + Math.cos(s) * BONE.upper], wr = [el[0] + Math.sin(s + e) * BONE.fore, el[1] + Math.cos(s + e) * BONE.fore];
      const d = [Math.sin(s + e), Math.cos(s + e)]; let nn = [-d[1], d[0]]; if (nn[1] < 0) nn = [-nn[0], -nn[1]];
      const d0 = [Math.sin(s), Math.cos(s)]; let n0 = [-d0[1], d0[0]]; if (n0[1] < 0) n0 = [-n0[0], -n0[1]];
      return { sh, el, wr, a: s, b: s + e, d, nn, n0, elB: [el[0] + nn[0] * 2.4, el[1] + nn[1] * 2.4], cuffB: [wr[0] + d[0] * 1.2 + nn[0] * 3, wr[1] + d[1] * 1.2 + nn[1] * 3] };
    };
    const shB = [neck[0] - n[0] * 1.8 + up[0] * -1.6, neck[1] - n[1] * 1.8 + up[1] * -1.6], shF = [neck[0] + n[0] * 1.6 + up[0] * -1.8, neck[1] + n[1] * 1.6 + up[1] * -1.8];
    Object.assign(J, { hip, up, n, neck, hc, ha, waist, legB, legF, armB: arm(shB, c.aBs, c.aBe), armF: arm(shF, c.aFs, c.aFe), lean: c.lean });
    this.J = J;
  }
  cloth(P, dt, t) {
    const J = this.J, c = this.cur, Wd = (x, y) => this.W(P, x, y), F = P.fvis ?? P.facing;
    const g = 1500, damp = Math.pow(.86, dt * 60), stiff = 1 - Math.exp(-dt * 16), wind = (Math.sin(t * 1.3) * 160 + Math.sin(t * 3.7) * 70) * F;
    // skirt: five strands hanging from the waist, kept outside the legs
    const offs = [-7.2, -3.6, 0, 3.6, 7.2];
    const kneeMax = Math.max(J.legB.kx, J.legF.kx), kneeMin = Math.min(J.legB.kx, J.legF.kx);
    const footMax = Math.max(J.legB.fx, J.legF.fx), footMin = Math.min(J.legB.fx, J.legF.fx);
    this.skirt.forEach((ch, j) => {
      const o = offs[j], ax = J.waist[0] + J.n[0] * o, ay = J.waist[1] + J.n[1] * o + Math.abs(o) * .12;
      const [wx, wy] = Wd(ax, ay);
      ch.step(wx, wy, dt, g, damp, i => {
        let rx = ax + o * .14 * i, ry = ay + 4.6 * i - Math.abs(o) * .05 * i;
        const lim = i >= 3 ? [footMin - 1.5, footMax + 1.5] : [kneeMin - 2.2, kneeMax + 2.2];
        if (o > 0) rx = Math.max(rx, lim[1] - (2 - j) * .2); else if (o < 0) rx = Math.min(rx, lim[0]);
        return Wd(rx, ry);
      }, stiff * (j === 2 ? .7 : 1), wind * .4);
    });
    // sleeves: drape hanging from elbow and wrist
    for (const [arm, chs] of [[J.armB, this.sleeveB], [J.armF, this.sleeveF]]) {
      chs.forEach((ch, j) => {
        const pnt = j === 0 ? arm.elB : arm.cuffB;
        const [wx, wy] = Wd(pnt[0], pnt[1]);
        ch.step(wx, wy, dt, g, damp, i => Wd(pnt[0] - .5 * i, pnt[1] + 3.3 * i), stiff * .35, wind * .6);
      });
    }
    // sash tails from the back of the waist
    this.sash.forEach((ch, j) => { const p0 = [J.waist[0] - J.n[0] * 5.4, J.waist[1] - J.n[1] * 5.4 + j]; const [wx, wy] = Wd(p0[0], p0[1]); ch.step(wx, wy, dt, g, damp, i => Wd(p0[0] - 1.4 * i, p0[1] + 3 * i), stiff * .3, wind); });
    // hair: ribbon from the bun, a side lock, the hairpin tassel
    const bun = this.bunPos(), [bx, by] = Wd(bun[0], bun[1]);
    this.ribbon.step(bx, by, dt, g * .5, Math.pow(.93, dt * 60), i => Wd(bun[0] - 2.4 * i + Math.sin(t * 2.6 - i * .9) * i * .55, bun[1] + 3.2 * i + Math.cos(t * 2.1 - i * .7) * i * .25), stiff * .12, wind * 1.8);
    const lk = [J.hc[0] - 3.4, J.hc[1] + 2.4], [lx, ly] = Wd(lk[0], lk[1]);
    this.lock.step(lx, ly, dt, g, damp, i => Wd(lk[0] - .5 * i, lk[1] + 2.6 * i), stiff * .4, wind * .5);
    const pin = [bun[0] + 4.2, bun[1] - 1.8], [tx, ty] = Wd(pin[0], pin[1]);
    this.tassel.step(tx, ty, dt, g, damp, null, 0, wind * .4);
    const qb = this.qinEnds()[1], [qx, qy] = Wd(qb[0], qb[1]);
    this.qinTassel.step(qx, qy, dt, g, damp, null, 0, wind * .5);
  }
  bunPos() { const J = this.J, a = J.ha; return [J.hc[0] - Math.cos(a) * 3.6 + Math.sin(a) * 6.6, J.hc[1] - Math.sin(a) * 3.6 - Math.cos(a) * 6.6]; }
  qinBack() { const J = this.J, u = J.up, n = J.n; return [[J.neck[0] - n[0] * 5.2 + u[0] * 6.5, J.neck[1] - n[1] * 5.2 + u[1] * 6.5], [J.hip[0] - n[0] * 9.5 - u[0] * 1, J.hip[1] - n[1] * 9.5 - u[1] * 1]]; }
  qinEnds() {
    const J = this.J, bk = this.qinBack(); if (this.hold < .01 && this.sw < .01) return bk;
    const L = Math.hypot(bk[0][0] - bk[1][0], bk[0][1] - bk[1][1]);
    const bw = J.armB.wr, fw = J.armF.wr, cx = (bw[0] + fw[0]) / 2 + 1.5, cy = (bw[1] + fw[1]) / 2 + 2.2, dx = Math.cos(-.12), dy = Math.sin(-.12);
    const held = [[cx + dx * L * .55, cy + dy * L * .55], [cx - dx * L * .45, cy - dy * L * .45]];
    const d = J.armF.d, g = J.armF.wr, swing = [[g[0] + d[0] * L * .92, g[1] + d[1] * L * .92], [g[0] - d[0] * L * .08, g[1] - d[1] * L * .08]];
    const mix = (a, b, k) => a.map((p, i) => [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k)]);
    return mix(mix(bk, held, this.hold), swing, this.sw);
  }
  // where note bolts leave from: the middle of the strings, in world space
  qinMid(P) { const [a, b] = this.qinEnds(); return this.W(P, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.2); }

  // ---------- drawing (world space) ----------
  draw(ctx, P, t) {
    if (!this.J) this.solve(P);
    const J = this.J, Wd = (p) => this.W(P, p[0], p[1]), K = RIG_K, F = P.fvis ?? P.facing;
    const hurt = (P.hurtT || 0) > 0, blinkOn = hurt || (P.blink !== undefined && P.blink < 0);
    const LINE = ink(.86), lw = 1.25 * K;
    const poly = (pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); };
    const smooth = (pts, close) => {      // quadratic smoothing through midpoints
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      const L = pts[pts.length - 1]; ctx.lineTo(L[0], L[1]); if (close) ctx.closePath();
    };
    const chainPts = ch => ch.p.map(q => [q.x, q.y]);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // ribbon & sash tails (behind)
    const rb = chainPts(this.ribbon); brush(ctx, rb, 6.2, rgba(PAL.vermil, .95), .05, 1, .08); brush(ctx, rb.slice(0, 6).map(p => [p[0], p[1] + 1.2]), 1.8, 'rgba(110,26,20,.45)', 0, 1, .1);
    for (const ch of this.sash) { const pts = chainPts(ch); brush(ctx, pts, 3.2 * K, rgba([176, 46, 36], .95), .2, .95, .12); }
    // qin on the back
    const [q0, q1] = this.qinEnds().map(Wd), qd = [q1[0] - q0[0], q1[1] - q0[1]], ql = Math.hypot(qd[0], qd[1]), qa = Math.atan2(qd[1], qd[0]);
    ctx.save(); ctx.translate(q0[0], q0[1]); ctx.rotate(qa);
    const qw = 3.1 * K, qg = ctx.createLinearGradient(0, -qw, 0, qw); qg.addColorStop(0, 'rgba(120,74,44,1)'); qg.addColorStop(.5, 'rgba(92,54,32,1)'); qg.addColorStop(1, 'rgba(64,36,22,1)');
    ctx.fillStyle = qg; ctx.beginPath(); ctx.moveTo(0, -qw * .8); ctx.quadraticCurveTo(ql * .5, -qw * 1.15, ql, -qw * .9); ctx.lineTo(ql, qw * .9); ctx.quadraticCurveTo(ql * .5, qw * 1.15, 0, qw * .8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink(.85); ctx.lineWidth = .9 * K; ctx.stroke();
    ctx.strokeStyle = 'rgba(236,214,160,.7)'; ctx.lineWidth = .35 * K; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(ql * .06, k * .9 * K * .6); ctx.lineTo(ql * .95, k * .9 * K * .6); ctx.stroke(); }
    for (let k = 0; k < 7; k++) blob(ctx, ql * (.15 + k * .1), -qw * .75, .45 * K, .45 * K, 'rgba(236,222,190,.9)');
    ctx.restore();
    brush(ctx, chainPts(this.qinTassel), 1.6 * K, rgba(PAL.vermil, .9), .2, .8, .2);
    // limbs
    const sleeve = (arm, chs, front) => {
      const P2 = q => Wd(q), K2 = K;
      const sh = Wd(arm.sh), el = Wd(arm.el), wr = Wd(arm.wr);
      const off = (p, v, k) => Wd([p[0] + v[0] * k, p[1] + v[1] * k]);
      const e0 = chs[0].p, e1 = chs[1].p, L0 = e0[e0.length - 1], L1 = e1[e1.length - 1];
      const cuffT = off(arm.wr, arm.d, 1.6), cuffTop = Wd([arm.wr[0] + arm.d[0] * 1.6 - arm.nn[0] * 1.9, arm.wr[1] + arm.d[1] * 1.6 - arm.nn[1] * 1.9]);
      // hand first (it pokes out of the cuff)
      const hd = off(arm.wr, arm.d, 3.1);
      blob(ctx, hd[0], hd[1], 1.25 * K, 1.45 * K, front ? 'rgba(240,222,200,1)' : 'rgba(222,202,180,1)');
      const pts = [
        Wd([arm.sh[0] - arm.n0[0] * 2.2, arm.sh[1] - arm.n0[1] * 2.2]),
        Wd([arm.el[0] - arm.nn[0] * 1.9, arm.el[1] - arm.nn[1] * 1.9]),
        cuffTop,
        Wd([arm.wr[0] + arm.d[0] * 2 + arm.nn[0] * .6, arm.wr[1] + arm.d[1] * 2 + arm.nn[1] * .6]),
        ...e1.slice(1).map(q => [q.x, q.y]),
        [(L1.x + L0.x) / 2 + 1, Math.max(L1.y, L0.y) + .8 * K],
        [L0.x, L0.y],
        ...e0.slice(0, -1).reverse().map(q => [q.x, q.y]),
        Wd([arm.sh[0] + arm.n0[0] * 2.6, arm.sh[1] + arm.n0[1] * 2.6]),
      ];
      smooth(pts, true);
      const gS = ctx.createLinearGradient(sh[0], sh[1] - 4, L1.x, L1.y + 4);
      gS.addColorStop(0, front ? 'rgba(253,251,246,1)' : 'rgba(222,218,208,1)'); gS.addColorStop(.7, front ? 'rgba(238,234,224,1)' : 'rgba(204,200,190,1)'); gS.addColorStop(1, front ? 'rgba(206,210,212,1)' : 'rgba(182,186,190,1)');
      ctx.fillStyle = gS; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke();
      // inner lining at the cuff + fold lines following the drape
      ctx.strokeStyle = 'rgba(140,164,182,1)'; ctx.lineWidth = 1.3 * K; ctx.beginPath(); ctx.moveTo(cuffTop[0], cuffTop[1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
      ctx.strokeStyle = ink(.28); ctx.lineWidth = .6 * K;
      const m1 = e1[1], m0 = e0[1];
      ctx.beginPath(); ctx.moveTo(el[0], el[1] + 1.2 * K); ctx.quadraticCurveTo(m0.x, m0.y, (L0.x + L1.x) / 2, (L0.y + L1.y) / 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wr[0], wr[1] + 1.5 * K); ctx.quadraticCurveTo(m1.x - 1, m1.y, L1.x - 1.5 * K, L1.y - .5 * K); ctx.stroke();
    };
    const leg = (L, toe, front) => {
      const h = Wd([L === J.legB ? J.hip[0] - 1.6 : J.hip[0] + 1.6, J.hip[1]]), kn = Wd([L.kx, L.ky]), ft = Wd([L.fx, L.fy]);
      brush(ctx, [h, kn, ft], 4.4 * K, LINE, .02, .25, .62);
      brush(ctx, [h, kn, ft], 3.1 * K, front ? 'rgba(206,212,220,1)' : 'rgba(176,182,192,1)', .02, .25, .62);
      // slipper, toe pointing down when the foot swings
      ctx.save(); ctx.translate(ft[0], ft[1]); ctx.scale(F, 1); ctx.rotate(toe);
      ctx.fillStyle = ink(.95); ctx.beginPath(); ctx.moveTo(-2.2 * K, -1.4 * K); ctx.quadraticCurveTo(1 * K, -2.4 * K, 4.2 * K, -.9 * K); ctx.quadraticCurveTo(5 * K, -.4 * K, 4.6 * K, .1 * K); ctx.lineTo(-2.4 * K, .2 * K); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    ctx.globalAlpha *= 1;
    sleeve(J.armB, this.sleeveB, false);
    leg(J.legB, this.cur.toeB, false); leg(J.legF, this.cur.toeF, true);
    // robe: torso + skirt in one silhouette
    const n = J.n, nk = J.neck, wa = J.waist;
    const L = (o, p) => Wd([p[0] + n[0] * o, p[1] + n[1] * o]);
    const sk = this.skirt.map(chainPts);
    const out = [L(-4.4, nk), L(-6.2, [(nk[0] + wa[0]) / 2, (nk[1] + wa[1]) / 2]), L(-6.6, wa), ...sk[0].slice(1), sk[1][4], sk[2][4], sk[3][4], ...sk[4].slice(1).reverse(), L(6.4, wa), L(6.2, [(nk[0] + wa[0]) / 2, (nk[1] + wa[1]) / 2]), L(4.2, nk)];
    smooth(out, true);
    const back = L(-7, wa), frontP = L(7, wa), gR = ctx.createLinearGradient(back[0], back[1], frontP[0], frontP[1]);
    gR.addColorStop(0, 'rgba(206,202,192,1)'); gR.addColorStop(.45, 'rgba(250,248,242,1)'); gR.addColorStop(1, 'rgba(240,236,226,1)');
    ctx.fillStyle = gR; ctx.fill();
    // inner hem (a second layer peeking out) and folds that follow the cloth
    ctx.save(); ctx.clip();
    const hem = [sk[0][3], sk[1][4], sk[2][4], sk[3][4], sk[4][3]];
    ctx.strokeStyle = 'rgba(150,170,186,.75)'; ctx.lineWidth = 1.6 * K; smooth(hem.map(p => [p[0], p[1] - 1.4 * K])); ctx.stroke();
    ctx.strokeStyle = ink(.2); ctx.lineWidth = .75 * K;
    for (const j of [1, 2, 3]) { const pts = sk[j].slice(0); pts[0] = [pts[0][0], pts[0][1] + 2 * K]; smooth(pts); ctx.stroke(); }
    // a shadow down the back
    const gB = ctx.createLinearGradient(back[0], back[1], back[0] + (frontP[0] - back[0]) * .4, back[1]); gB.addColorStop(0, 'rgba(120,112,100,.18)'); gB.addColorStop(1, 'rgba(120,112,100,0)');
    ctx.fillStyle = gB; ctx.fillRect(Math.min(back[0], frontP[0]) - 20, nk[1] * 0 + P.y - 60 * K, 60 * K, 70 * K);
    ctx.restore();
    smooth(out, true); ctx.strokeStyle = LINE; ctx.lineWidth = lw; ctx.stroke();
    // crossed collar (交领) and inner collar
    const c0 = L(-3.6, nk), c1 = L(3.4, nk), cw = L(3.2, [(nk[0] * .35 + wa[0] * .65), (nk[1] * .35 + wa[1] * .65)]);
    ctx.strokeStyle = 'rgba(150,170,186,1)'; ctx.lineWidth = 2.2 * K; ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(cw[0], cw[1]); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.vermil, .9); ctx.lineWidth = 1 * K; ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(cw[0], cw[1]); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(cw[0] - n[0] * F, cw[1]); ctx.stroke();
    // sash band with a knot
    const s0 = L(-6.8, [wa[0], wa[1] - 1.4]), s1 = L(6.6, [wa[0], wa[1] - 1.4]), s2 = L(6.6, [wa[0], wa[1] + 2.2]), s3 = L(-6.9, [wa[0], wa[1] + 2.2]);
    poly([s0, s1, s2, s3]); ctx.closePath(); const gs = ctx.createLinearGradient(s0[0], s0[1], s3[0], s3[1]); gs.addColorStop(0, 'rgba(206,70,52,1)'); gs.addColorStop(1, 'rgba(150,36,28,1)'); ctx.fillStyle = gs; ctx.fill();
    ctx.strokeStyle = ink(.7); ctx.lineWidth = .8 * K; ctx.stroke();
    const kn = L(-5.6, [wa[0], wa[1] + .4]); blob(ctx, kn[0], kn[1], 1.8 * K, 1.6 * K, 'rgba(160,40,30,1)');
    sleeve(J.armF, this.sleeveF, true);
    // ---- head
    const hc = Wd(J.hc), R = BONE.headR * K, ha = J.ha;
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.scale(F, 1); ctx.rotate(ha);
    // neck
    ctx.fillStyle = 'rgba(234,218,196,1)'; ctx.fillRect(-1.6 * K, R * .55, 3.4 * K, 3.4 * K);
    // hair mass behind
    ctx.fillStyle = ink(.96); ctx.beginPath(); ctx.ellipse(-1.4 * K, -.3 * K, R * 1.03, R * 1.04, 0, 0, TAU); ctx.fill();
    // face (3/4 profile: forehead, nose, lips, chin)
    ctx.fillStyle = 'rgba(246,234,216,1)'; ctx.beginPath();
    ctx.moveTo(-1 * K, -R * .62); ctx.quadraticCurveTo(R * .78, -R * .82, R * .9, -R * .1); ctx.quadraticCurveTo(R * 1.04, R * .12, R * .9, R * .26);
    ctx.quadraticCurveTo(R * .92, R * .46, R * .78, R * .56); ctx.quadraticCurveTo(R * .55, R * .9, R * .05, R * .86); ctx.quadraticCurveTo(-R * .5, R * .75, -R * .55, R * .2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink(.78); ctx.lineWidth = .9 * K; ctx.beginPath(); ctx.moveTo(R * .78, -R * .5); ctx.quadraticCurveTo(R * .92, -R * .2, R * .9, -R * .1); ctx.quadraticCurveTo(R * 1.04, R * .12, R * .9, R * .26); ctx.quadraticCurveTo(R * .92, R * .46, R * .78, R * .56); ctx.quadraticCurveTo(R * .55, R * .9, R * .05, R * .86); ctx.stroke();
    // ear
    // fringe and crown
    ctx.fillStyle = ink(.97); ctx.beginPath(); ctx.moveTo(-R * .95, R * .35); ctx.quadraticCurveTo(-R * 1.1, -R * .9, R * .1, -R * 1.02); ctx.quadraticCurveTo(R * .85, -R * .98, R * .98, -R * .3);
    ctx.quadraticCurveTo(R * .7, -R * .55, R * .45, -R * .32); ctx.quadraticCurveTo(R * .3, -R * .6, R * .02, -R * .42); ctx.quadraticCurveTo(-R * .2, -R * .25, -R * .3, R * .02); ctx.quadraticCurveTo(-R * .5, R * .3, -R * .95, R * .35); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = .8 * K; ctx.beginPath(); ctx.arc(-R * .1, -R * .1, R * .78, -2.5, -1.5); ctx.stroke();
    // eye, brow, mouth, cheek
    const ex = R * .52, ey = -R * .02;
    ctx.strokeStyle = ink(.9); ctx.fillStyle = ink(.95);
    if (hurt) { ctx.lineWidth = .9 * K; ctx.beginPath(); ctx.moveTo(ex - 1.2 * K, ey - 1 * K); ctx.lineTo(ex + .8 * K, ey); ctx.lineTo(ex - 1.2 * K, ey + 1 * K); ctx.stroke(); }
    else if (blinkOn) { ctx.lineWidth = .8 * K; ctx.beginPath(); ctx.moveTo(ex - 1.3 * K, ey + .2 * K); ctx.quadraticCurveTo(ex, ey + 1 * K, ex + 1.2 * K, ey); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.ellipse(ex, ey, 1 * K, 1.35 * K, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = .7 * K; ctx.beginPath(); ctx.moveTo(ex - 1.5 * K, ey - 1.2 * K); ctx.quadraticCurveTo(ex, ey - 1.9 * K, ex + 1.4 * K, ey - 1 * K); ctx.stroke();
      blob(ctx, ex + .35 * K, ey - .5 * K, .38 * K, .38 * K, 'rgba(255,255,255,.95)');
    }
    ctx.strokeStyle = ink(.55); ctx.lineWidth = .7 * K; ctx.beginPath(); ctx.moveTo(ex - 1.6 * K, ey - 2.9 * K); ctx.quadraticCurveTo(ex, ey - 3.5 * K, ex + 1.4 * K, ey - 2.8 * K); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,70,60,.8)'; ctx.lineWidth = .7 * K; ctx.beginPath(); ctx.moveTo(R * .62, R * .55); ctx.lineTo(R * .78, R * .52); ctx.stroke();
    blob(ctx, R * .42, R * .32, 1.6 * K, .8 * K, 'rgba(226,130,118,.35)');
    ctx.restore();
    // bun, hairpin, side lock
    const bun = Wd(this.bunPos());
    blob(ctx, bun[0], bun[1], 4.1 * K, 3.8 * K, ink(.97));
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = .7 * K; ctx.beginPath(); ctx.arc(bun[0], bun[1], 2.8 * K, -2.6, -1.2); ctx.stroke();
    ctx.strokeStyle = rgba(PAL.vermil, .95); ctx.lineWidth = 1.1 * K; ctx.beginPath(); ctx.arc(bun[0], bun[1] + .6 * K, 3.9 * K, .2, 2.8); ctx.stroke();
    const pin = Wd([this.bunPos()[0] + 4.2, this.bunPos()[1] - 1.8]), pin0 = Wd([this.bunPos()[0] - 4.5, this.bunPos()[1] + 1.2]);
    ctx.strokeStyle = 'rgba(206,168,86,1)'; ctx.lineWidth = .9 * K; ctx.beginPath(); ctx.moveTo(pin0[0], pin0[1]); ctx.lineTo(pin[0], pin[1]); ctx.stroke();
    blob(ctx, pin[0], pin[1], 1.1 * K, 1.1 * K, 'rgba(206,168,86,1)');
    const ts = chainPts(this.tassel); brush(ctx, ts, 1.2 * K, rgba(PAL.vermil, .9), .2, .6, .3); blob(ctx, ts[ts.length - 1][0], ts[ts.length - 1][1], .9 * K, 1.4 * K, rgba(PAL.vermil, .95));
    brush(ctx, chainPts(this.lock), 1.6 * K, ink(.92), .05, 1, .1);
    ctx.restore();
  }
}
