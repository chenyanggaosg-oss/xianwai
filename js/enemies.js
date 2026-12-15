'use strict';
// ---------- ink creatures: wisps (ash spirits) and shades (masked wraiths), with cloth-like tendrils ----------
function inkTails(e, n, segs, seg, ax, ay, t) {
  if (!e.tails || e.tails.length !== n) e.tails = Array.from({ length: n }, () => Array.from({ length: segs }, () => ({ x: ax, y: ay, px: ax, py: ay })));
  const dt = Math.min(.05, Math.max(0, t - (e.tt ?? t))); e.tt = t;
  e.tails.forEach((ch, k) => {
    const sp = (k - (n - 1) / 2) / Math.max(1, (n - 1) / 2);              // -1 … 1 across the body
    ch[0].x = ax + sp * e.r * .55; ch[0].y = ay;
    for (let i = 1; i < segs; i++) {
      const q = ch[i], vx = (q.x - q.px) * .9, vy = (q.y - q.py) * .9; q.px = q.x; q.py = q.y;
      q.x += vx + (Math.sin(t * 3.1 + k * 1.7 + i * .6) * 18 + sp * 14) * dt; q.y += vy + 260 * dt * dt * 9;
      if (Math.hypot(q.x - ax, q.y - ay) > 400) { q.x = q.px = ax; q.y = q.py = ay; }
    }
    for (let it = 0; it < 2; it++) for (let i = 1; i < segs; i++) {
      const a = ch[i - 1], b = ch[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d;
      b.x -= dx * f; b.y -= dy * f;
    }
  });
  return e.tails;
}
// a wobbling wash outline
function inkBody(ctx, x, y, rx, ry, t, seed, wob = .12) {
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const a = i / 20 * TAU, k = 1 + wob * (Math.sin(a * 3 + t * 2.2 + seed) * .6 + Math.sin(a * 5 - t * 3.1 + seed * 2) * .4);
    const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k * (a > 0 && a < Math.PI ? 1.15 : 1);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function enemyEyes(ctx, e, x, y, sp, size, t, mood) {
  const P = typeof GAME !== 'undefined' && GAME && GAME.player, lx = P ? clamp((P.x - x) / 200, -1, 1) : (e.face || 1) * .5, ly = P ? clamp((P.y - 40 - y) / 200, -1, 1) : 0;
  const blink = Math.sin(t * 1.3 + e.ph * 7) > .985;
  for (const s of [-1, 1]) {
    const ex = x + s * sp + lx * size * .5, ey = y;
    ctx.save(); ctx.translate(ex, ey);
    if (mood === 'stun') { ctx.strokeStyle = 'rgba(244,236,220,.95)'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let k = 0; k < 14; k++) { const a = k * .7 + t * 8, r = k * .25 * size / 3; k ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(0, 0); } ctx.stroke(); ctx.restore(); continue; }
    const h = blink || mood === 'hit' ? .18 : mood === 'angry' ? .55 : mood === 'alert' ? 1.25 : .9;
    ctx.rotate(mood === 'angry' ? s * -.35 : 0);
    ctx.fillStyle = mood === 'angry' ? 'rgba(236,120,90,.98)' : 'rgba(244,236,220,.96)';
    ctx.beginPath(); ctx.ellipse(0, 0, size * .78, size * h, 0, 0, TAU); ctx.fill();
    if (h > .3) { ctx.fillStyle = mood === 'angry' ? 'rgba(60,8,6,1)' : ink(1); ctx.beginPath(); ctx.ellipse(lx * size * .3, ly * size * .25, size * .32, size * Math.min(h, .9) * .55, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
}
// soft halos are pre-rendered once per size/tint and stamped, rather than built as gradients every frame
const HALO = new Map();
function halo(ctx, x, y, R, rgb, a0) {
  const key = (R | 0) + ':' + rgb + ':' + a0;
  let c = HALO.get(key);
  if (!c) { const s = Math.ceil(R * 2); c = makeCanvas(s, s); const g = c.getContext('2d'), gr = g.createRadialGradient(R, R, R * .15, R, R, R); gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, s, s); HALO.set(key, c); }
  ctx.drawImage(c, x - R, y - R);
}
function drawWisp(ctx, e, t) {
  const big = e.seq.length > 1 || e.r > 20;
  if (big) return drawShade(ctx, e, t);
  const bob = Math.sin(t * 2.4 + e.ph) * 6, x = e.x, y = e.y + bob, R = e.r;
  const dying = e.dying > 0 ? e.dying : 0, a = 1 - dying, hit = Math.max(0, e.hitT || 0);
  const sq = 1 + hit * 2.2, sx = (1 + dying * .9) * sq, sy = (1 + dying * .9) / sq;
  const mood = e.stun > 0 ? 'stun' : hit > 0 ? 'hit' : e.rage > 0 || e.state === 'windup' ? 'angry' : e.state === 'alert' || e.state === 'chase' ? 'alert' : 'idle';
  ctx.save(); ctx.globalAlpha *= a;
  // trailing tendrils of ash
  const tails = inkTails(e, 4, 6, R * .42, x, y + R * .45, t);
  tails.forEach((ch, k) => brush(ctx, ch.map(q => [q.x, q.y]), R * (k % 3 === 0 ? .42 : .5), ink(.55 - k * .05), 0, 1, .02));
  // soft halo, wash body, dry rim
  halo(ctx, x, y, R * 2.3, '24,21,19', .22);
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.translate(-x, -y);
  inkBody(ctx, x, y, R * 1.08, R * 1.02, t, e.ph * 3);
  const g = ctx.createRadialGradient(x - R * .3, y - R * .35, R * .1, x, y, R * 1.2); g.addColorStop(0, 'rgba(70,64,60,.95)'); g.addColorStop(.6, ink(.94)); g.addColorStop(1, ink(.98));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = ink(1); ctx.lineWidth = 2.2; ctx.stroke();
  // ember of the remembered note, glowing inside
  const col = MELODIES[MELODY_ORDER[Math.min(e.seq[0], 3)]].color, pulse = .5 + .5 * Math.sin(t * 4 + e.ph);
  ctx.globalAlpha *= .6 + .4 * pulse; halo(ctx, x, y + R * .35, R * .6, col.join(','), .5); ctx.globalAlpha /= .6 + .4 * pulse;
  // paper-ash flecks orbiting
  for (let k = 0; k < 3; k++) { const an = t * (1.4 + k * .3) + k * 2.1 + e.ph; blob(ctx, x + Math.cos(an) * R * 1.35, y + Math.sin(an) * R * .7, 1.6, 1, 'rgba(236,228,210,.7)'); }
  enemyEyes(ctx, e, x, y - R * .12, R * .38, R * .32, t, mood);
  ctx.restore();
  ctx.restore();
  if (!dying) drawEnemyNotes(ctx, e, x, y - R - 22);
}
// masked wraith: a hooded robe of ink with a paper opera mask; it rears back before it lunges
function drawShade(ctx, e, t) {
  const bob = Math.sin(t * 1.8 + e.ph) * 5, R = e.r, wind = e.state === 'windup', lunge = e.state === 'lunge';
  const lean = wind ? -e.dir * .22 : lunge ? e.dir * .32 : Math.sin(t * .9 + e.ph) * .05;
  const x = e.x, y = e.y + bob, dying = e.dying > 0 ? e.dying : 0, hit = Math.max(0, e.hitT || 0);
  const mood = e.stun > 0 ? 'stun' : hit > 0 ? 'hit' : e.rage > 0 || wind || lunge ? 'angry' : e.state === 'alert' || e.state === 'chase' ? 'alert' : 'idle';
  ctx.save(); ctx.globalAlpha *= 1 - dying;
  // ragged hem streaming behind
  const tails = inkTails(e, 6, 7, R * .36, x, y + R * .6, t);
  tails.forEach((ch, k) => brush(ctx, ch.map(q => [q.x, q.y]), R * .42, ink(.75 - (k % 2) * .2), 0, 1, .02));
  halo(ctx, x, y, R * 2.6, wind ? '120,20,14' : '24,21,19', wind ? .3 : .25);
  const sq = 1 + hit * 1.6;
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale((1 + dying) * sq, (1 + dying) / sq);
  // robe & hood
  ctx.beginPath();
  ctx.moveTo(0, -R * 1.45);
  ctx.bezierCurveTo(R * 1.05, -R * 1.35, R * 1.25, -R * .2, R * 1.15, R * .7);
  for (let k = 0; k <= 6; k++) { const u = k / 6, hx = R * (1.15 - 2.3 * u), hy = R * (.7 + .28 * Math.sin(u * 9 + t * 4 + e.ph)); ctx.lineTo(hx, hy + (k % 2) * R * .22); }
  ctx.bezierCurveTo(-R * 1.25, -R * .2, -R * 1.05, -R * 1.35, 0, -R * 1.45);
  const rg = ctx.createLinearGradient(-R, -R, R, R); rg.addColorStop(0, 'rgba(58,52,50,1)'); rg.addColorStop(.5, ink(.97)); rg.addColorStop(1, ink(1));
  ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = ink(1); ctx.lineWidth = 2.4; ctx.stroke();
  // hood fold lines
  ctx.strokeStyle = 'rgba(110,100,92,.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-R * .55, -R * .9); ctx.quadraticCurveTo(-R * .85, 0, -R * .6, R * .6); ctx.moveTo(R * .5, -R * .95); ctx.quadraticCurveTo(R * .8, 0, R * .55, R * .62); ctx.stroke();
  // hood opening and the mask inside
  ctx.fillStyle = ink(1); ctx.beginPath(); ctx.ellipse(0, -R * .5, R * .62, R * .7, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(0, -R * .48);
  ctx.fillStyle = 'rgba(238,230,214,.97)'; ctx.beginPath(); ctx.moveTo(0, -R * .5); ctx.bezierCurveTo(R * .5, -R * .5, R * .52, R * .15, 0, R * .55); ctx.bezierCurveTo(-R * .52, R * .15, -R * .5, -R * .5, 0, -R * .5); ctx.fill();
  // painted brows and cheek marks (vermilion, like an opera mask)
  ctx.strokeStyle = rgba(PAL.vermil, .95); ctx.lineWidth = R * .07;
  ctx.beginPath(); ctx.moveTo(-R * .36, -R * .2); ctx.quadraticCurveTo(-R * .2, -R * .38, -R * .06, -R * .22); ctx.moveTo(R * .36, -R * .2); ctx.quadraticCurveTo(R * .2, -R * .38, R * .06, -R * .22); ctx.stroke();
  blob(ctx, -R * .28, R * .16, R * .08, R * .05, rgba(PAL.vermil, .7)); blob(ctx, R * .28, R * .16, R * .08, R * .05, rgba(PAL.vermil, .7));
  if (wind || e.rage > 0) { ctx.strokeStyle = 'rgba(150,20,14,.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -R * .5); ctx.lineTo(R * .06, -R * .2); ctx.lineTo(-R * .04, R * .05); ctx.lineTo(R * .05, R * .3); ctx.stroke(); }
  ctx.restore();
  enemyEyes(ctx, e, 0, -R * .52, R * .2, R * .13, t, mood);
  // mouth slit opens when it winds up
  ctx.fillStyle = ink(1); ctx.beginPath(); ctx.ellipse(0, -R * .2, R * .14, wind ? R * .1 : R * .025, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
  if (!dying) drawEnemyNotes(ctx, e, x, y - R * 1.6 - 22);
}
// inkstone spirit (砚灵): Yunsou's old inkstone. The night he burned his paintings the ink in it never dried;
// it squats on the path and spits what it still has to say. A carved stone body, a trembling pool on top, eyes in the ink.
function drawSpit(ctx, e, t) {
  const dying = e.dying > 0 ? e.dying : 0, a = 1 - dying, hit = Math.max(0, e.hitT || 0), f = e.face || 1;
  const sw = e.swell || 0, rc = e.recoil || 0, x = e.x, y = e.y;
  const mood = e.stun > 0 ? 'stun' : hit > 0 ? 'hit' : e.state === 'wind' ? 'angry' : e.alert ? 'alert' : 'idle';
  const colored = GAME && GAME.world && GAME.world.bloom > .5;
  const stone = colored ? [88, 74, 86] : [70, 66, 62], stoneL = colored ? [128, 112, 122] : [108, 103, 97];
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y + 17); ctx.scale(f * (1 + sw * .08 - rc * .06) * (1 + dying * .5), (1 - sw * .06 + rc * .1) * (1 - dying * .4));
  // shadow
  ctx.fillStyle = 'rgba(24,21,19,.22)'; ctx.beginPath(); ctx.ellipse(0, 1, 30, 4, 0, 0, TAU); ctx.fill();
  // body: a squat slab with a bevelled rim and stubby feet
  ctx.fillStyle = rgba(stone, 1);
  ctx.beginPath(); ctx.moveTo(-27, 0); ctx.lineTo(-29, -22); ctx.quadraticCurveTo(-29, -28, -23, -28); ctx.lineTo(23, -28); ctx.quadraticCurveTo(29, -28, 29, -22); ctx.lineTo(27, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(stoneL, 1); ctx.fillRect(-27, -28, 54, 4);
  ctx.strokeStyle = ink(.95); ctx.lineWidth = 2; ctx.stroke();
  // carved cloud pattern on the front face
  ctx.strokeStyle = 'rgba(30,26,24,.55)'; ctx.lineWidth = 1.2;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 13, -11, 5, Math.PI * (s > 0 ? .2 : .8), Math.PI * (s > 0 ? 1.7 : 2.3) * 1, s < 0); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 13 - s * 2, -11, 2, 0, TAU); ctx.stroke(); }
  // the pool (墨池): ink that never dried, trembling and swelling before it spits
  const py = -28 - sw * 7;
  ctx.fillStyle = ink(.97);
  ctx.beginPath(); ctx.moveTo(-22, -27);
  for (let k = 0; k <= 12; k++) { const u = k / 12, xx = -22 + u * 44, bump = Math.sin(u * Math.PI) * (6 + sw * 10) + Math.sin(t * 7 + u * 9 + e.ph) * (1 + sw * 2.5); ctx.lineTo(xx, py - bump + 4); }
  ctx.lineTo(22, -27); ctx.closePath(); ctx.fill();
  // a spout on the front lip
  ctx.beginPath(); ctx.moveTo(22, -27); ctx.quadraticCurveTo(31 + sw * 4, -30 - sw * 3, 32 + sw * 5, -24); ctx.quadraticCurveTo(27, -24, 24, -22); ctx.closePath(); ctx.fill();
  // glint on the ink and the remembered notes' ember beneath
  ctx.fillStyle = 'rgba(244,236,220,.35)'; ctx.beginPath(); ctx.ellipse(-8, py - 6, 5, 1.6, -.2, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= a;
  const ex = x + f * 2, ey = y + 17 - 36 - sw * 9;
  enemyEyes(ctx, e, ex, ey, 7, 4.2, t, mood);
  // drips running down its sides
  for (let k = 0; k < 2; k++) { const dx = x + (k ? 18 : -15) * f, ph = (t * .6 + k * .5 + e.ph) % 1; blob(ctx, dx, y + 17 - 26 + ph * 16, 1.6, 2.4 + ph * 2, ink(.85 * (1 - ph))); }
  ctx.restore();
  if (!dying) drawEnemyNotes(ctx, e, x, y - 46);
}
function drawProj(ctx, b, t) {
  const a = Math.atan2(b.vy, b.vx), sp = Math.min(1.8, Math.hypot(b.vx, b.vy) / 400);
  ctx.save(); ctx.translate(b.x, b.y);
  // trailing spatter
  for (let k = 1; k <= 3; k++) blob(ctx, -b.vx * .012 * k, -b.vy * .012 * k, 4 - k, 3 - k * .6, b.mine ? `rgba(190,160,110,${.5 - k * .12})` : ink(.5 - k * .12));
  ctx.rotate(a); ctx.scale(1 + sp * .35, 1 - sp * .15);
  ctx.fillStyle = b.mine ? 'rgba(150,110,60,1)' : ink(.97); ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(244,236,220,.4)'; ctx.beginPath(); ctx.arc(-b.r * .3, -b.r * .35, b.r * .3, 0, TAU); ctx.fill();
  ctx.restore();
}
