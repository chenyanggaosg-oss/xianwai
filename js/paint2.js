'use strict';
// ---------- Ink painting for the newer world objects, bystanders and creatures ----------

// a standing figure in the same hand as paintSeatedFigure
function paintStandingFigure(ctx, x, y, s, o = {}) {
  const robe = o.robe || 'rgba(246,242,232,.97)', skin = 'rgba(240,226,206,1)', t = o.t || 0;
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1; ctx.lineJoin = 'round';
  const H = (o.child ? 40 : 56) * s, sway = Math.sin(t * 1.3) * 1.2 * s;
  // back props
  if (o.prop === 'bundle') {
    ctx.save(); ctx.translate(x - 10 * s, y - H * .72); ctx.rotate(-.25);
    for (let i = 0; i < 6; i++) brush(ctx, [[-4 * s + i * 1.6 * s, -18 * s], [-2 * s + i * 1.6 * s, 16 * s]], 2.4 * s, o.colored ? 'rgba(120,86,50,.95)' : ink(.7), .05, .05);
    ctx.strokeStyle = ink(.8); ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(-8 * s, -4 * s); ctx.lineTo(8 * s, -6 * s); ctx.stroke();
    ctx.restore();
  }
  // legs / feet
  blob(ctx, x - 4 * s, y - 1.5 * s, 3.8 * s, 2 * s, ink(.9)); blob(ctx, x + 5 * s, y - 1.5 * s, 3.8 * s, 2 * s, ink(.9));
  // robe
  ctx.fillStyle = robe; ctx.strokeStyle = ink(.88); ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y - H * .62); ctx.quadraticCurveTo(x - 12 * s - sway, y - H * .25, x - 14 * s - sway, y - 3 * s);
  ctx.quadraticCurveTo(x, y, x + 14 * s - sway, y - 3 * s); ctx.quadraticCurveTo(x + 11 * s, y - H * .3, x + 7 * s, y - H * .62); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = ink(.3); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 1 * s, y - H * .58); ctx.quadraticCurveTo(x - 2 * s, y - H * .3, x - 3 * s - sway, y - 3 * s); ctx.stroke();
  if (o.sash) { ctx.fillStyle = o.sash; ctx.fillRect(x - 8 * s, y - H * .44, 16 * s, 3 * s); }
  // front props held in the right hand
  const hx = x + 10 * s, hy = y - H * .4;
  ctx.strokeStyle = o.colored ? 'rgba(110,80,50,1)' : ink(.85); ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
  if (o.prop === 'broom') {
    ctx.beginPath(); ctx.moveTo(hx, hy - 22 * s); ctx.lineTo(hx + 6 * s, y - 6 * s); ctx.stroke();
    for (let i = -3; i <= 3; i++) brush(ctx, [[hx + 6 * s, y - 8 * s], [hx + 6 * s + i * 2.6 * s, y + 1]], 1.6 * s, ink(.7), .1, .5);
  } else if (o.prop === 'pole') {
    ctx.beginPath(); ctx.moveTo(hx + 2 * s, y - H * 1.25); ctx.lineTo(hx - 2 * s, y + 2); ctx.stroke();
  } else if (o.prop === 'lantern') {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 16 * s, hy - 26 * s); ctx.stroke();
    const lx = hx + 16 * s, ly = hy - 14 * s + Math.sin(t * 2) * 1.5 * s;
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, hy - 26 * s); ctx.lineTo(lx, ly - 6 * s); ctx.stroke();
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 40 * s); g.addColorStop(0, 'rgba(255,210,140,.55)'); g.addColorStop(1, 'rgba(255,210,140,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 40 * s, ly - 40 * s, 80 * s, 80 * s);
    blob(ctx, lx, ly, 5.5 * s, 7 * s, 'rgba(220,90,60,.95)'); blob(ctx, lx, ly, 3 * s, 4 * s, 'rgba(255,220,150,.9)');
  } else if (o.prop === 'flute') {
    ctx.lineWidth = 2.2 * s; ctx.strokeStyle = o.colored ? 'rgba(130,150,80,1)' : ink(.8);
    ctx.beginPath(); ctx.moveTo(x + 3 * s, y - H * .82); ctx.lineTo(x + 20 * s, y - H * .7); ctx.stroke();
  }
  // sleeve
  ctx.fillStyle = robe; ctx.strokeStyle = ink(.88); ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.moveTo(x + 3 * s, y - H * .6); ctx.quadraticCurveTo(x + 9 * s, y - H * .5, hx, hy); ctx.lineTo(hx - 5 * s, hy + 2 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  const hr = (o.child ? 7.5 : 7) * s, hyy = y - H * .62 - hr * .95;
  blob(ctx, x, hyy, hr, hr * 1.06, skin); ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.3 * s; ctx.beginPath(); ctx.arc(x, hyy, hr, 0, TAU); ctx.stroke();
  blob(ctx, x + 3.2 * s, hyy, 1 * s, 1.3 * s, ink(.95));
  if (o.hair === 'buns') { blob(ctx, x - 1 * s, hyy - hr * .6, hr * .95, hr * .55, ink(.95)); blob(ctx, x - 6 * s, hyy - hr * 1.05, 3.4 * s, 3.4 * s, ink(.95)); blob(ctx, x + 5 * s, hyy - hr * 1.05, 3.4 * s, 3.4 * s, ink(.95)); }
  else if (o.hair === 'shaved') { ctx.fillStyle = 'rgba(120,116,110,.25)'; ctx.beginPath(); ctx.arc(x, hyy - 1, hr * .9, Math.PI, TAU); ctx.fill(); blob(ctx, x - 2 * s, hyy - hr * .5, 1, 1, ink(.4)); }
  else if (o.hair === 'white') { blob(ctx, x - 1 * s, hyy - hr * .55, hr, hr * .55, 'rgba(232,232,228,1)'); blob(ctx, x - 4 * s, hyy - hr * 1.05, 3.6 * s, 3.4 * s, 'rgba(232,232,228,1)'); ctx.strokeStyle = ink(.5); ctx.lineWidth = .8; ctx.beginPath(); ctx.arc(x - 4 * s, hyy - hr * 1.05, 3.6 * s, 0, TAU); ctx.stroke(); }
  else { blob(ctx, x - 1 * s, hyy - hr * .55, hr, hr * .55, ink(.95)); blob(ctx, x - 3 * s, hyy - hr * 1.1, 3.4 * s, 3.4 * s, ink(.95)); }
  if (o.beard) brush(ctx, [[x + 2 * s, hyy + hr * .5], [x + 3 * s, hyy + hr * 1.6]], 3.5 * s, 'rgba(230,230,230,.95)', .1, .8);
  if (o.hat === 'straw') {
    ctx.fillStyle = o.colored ? 'rgba(196,166,100,.98)' : 'rgba(160,150,128,.98)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.moveTo(x - 20 * s, hyy - hr * .35); ctx.quadraticCurveTo(x, hyy - hr * 2.6, x + 20 * s, hyy - hr * .35); ctx.quadraticCurveTo(x, hyy - hr * .9, x - 20 * s, hyy - hr * .35); ctx.fill(); ctx.stroke();
  } else if (o.hat === 'kerchief') {
    ctx.fillStyle = o.colored ? 'rgba(70,90,120,.95)' : ink(.7); ctx.beginPath(); ctx.ellipse(x - 1 * s, hyy - hr * .6, hr * 1.05, hr * .55, 0, Math.PI, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawFolk(ctx, n, t, colored) {
  const x = n.x, y = n.y, c = colored;
  switch (n.kind) {
    case 'child': paintStandingFigure(ctx, x, y, 1, { child: true, hair: 'buns', prop: 'flute', robe: c ? 'rgba(150,190,150,.98)' : undefined, sash: c ? rgba(PAL.vermil, .9) : ink(.5), colored: c, t }); break;
    case 'woodcutter': paintStandingFigure(ctx, x, y, 1.1, { hat: 'straw', prop: 'bundle', robe: c ? 'rgba(150,130,100,.98)' : 'rgba(200,194,182,.98)', colored: c, t, beard: true }); break;
    case 'novice': paintStandingFigure(ctx, x, y, .92, { child: true, hair: 'shaved', prop: 'broom', robe: c ? 'rgba(190,130,70,.98)' : 'rgba(186,178,164,.98)', colored: c, t }); break;
    case 'lantern': paintStandingFigure(ctx, x, y, 1, { hair: 'white', hat: 'kerchief', prop: 'lantern', robe: c ? 'rgba(110,120,150,.98)' : 'rgba(190,190,196,.98)', colored: c, t }); break;
    case 'ferryman': paintStandingFigure(ctx, x, y, 1.08, { hat: 'straw', prop: 'pole', robe: c ? 'rgba(120,140,150,.98)' : 'rgba(196,192,184,.98)', colored: c, t }); break;
    case 'memory': paintStandingFigure(ctx, x, y, 1.05, { beard: false, prop: 'pole', alpha: .45 + Math.sin(t * 2) * .1, robe: 'rgba(225,232,245,.85)', t }); break;
    case 'fisher': case 'crane': case 'monk': case 'echo': drawNPC(ctx, n, t, c, false); break;
    default: paintStandingFigure(ctx, x, y, 1, { t, colored: c });
  }
}

// --- note badges above any enemy ---
function drawEnemyNotes(ctx, e, x, y) {
  if (e.dying > 0) return;
  const seq = e.seq, n = seq.length;
  for (let i = 0; i < n; i++) noteBadge(ctx, x + (i - (n - 1) / 2) * 27, y, seq[i], i < e.prog, n > 1 ? .9 : 1);
}

function drawCrow(ctx, e, t) {
  const x = e.x, y = e.y, f = e.face || 1, diving = e.state === 'dive';
  const a = e.dying > 0 ? 1 - e.dying : 1, sc = 1 + (e.dying > 0 ? e.dying * .6 : 0);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(f * sc, sc);
  if (diving) ctx.rotate(.5);
  const flap = Math.sin(t * (diving ? 4 : 11) + e.ph) * (diving ? .25 : 1);
  // tail
  brush(ctx, [[-10, 0], [-22, 3], [-30, 8]], 8, ink(.85), .1, .8);
  // wings
  for (const side of [-1, 1]) {
    const wy = -4 - flap * 16 * side * .5 - (side < 0 ? 4 : 0);
    brush(ctx, quad([-2, -2], [-6, wy - 10], [-24 + side * 4, wy - 4 + flap * 10], 10), 11, ink(side < 0 ? .6 : .92), .1, .9);
  }
  // body & head
  blob(ctx, 0, 0, 15, 9, ink(.95));
  blob(ctx, 13, -4, 7.5, 7, ink(.95));
  ctx.fillStyle = ink(.9); ctx.beginPath(); ctx.moveTo(19, -5); ctx.lineTo(29, -2); ctx.lineTo(19, -1); ctx.closePath(); ctx.fill();
  blob(ctx, 15, -6, 2, 2.2, 'rgba(240,232,215,.95)');
  // ink trail
  for (let k = 1; k < 4; k++) blob(ctx, -30 - k * 7, 8 + Math.sin(t * 6 + k) * 3, 3 - k * .6, 3 - k * .6, ink(.3 / k));
  ctx.restore();
  drawEnemyNotes(ctx, e, x, y - 40);
}

function drawEnemy(ctx, e, t) {
  drawHuntMark(ctx, e, t);
  const hit = e.hitT > 0;
  if (hit) { ctx.save(); ctx.translate(Math.sin(t * 90) * 3, 0); }
  if (e.type === 'crow') drawCrow(ctx, e, t); else if (e.type === 'spit') drawSpit(ctx, e, t); else drawWisp(ctx, e, t);
  if (hit) { ctx.restore(); const R = (e.r || 15) * 1.3; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,200,${e.hitT * 2.2})`; ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, TAU); ctx.fill(); ctx.restore(); }
}

// a silk string between two posts; solid (glowing) while `on`
function drawString(ctx, q, t, colored) {
  const x0 = q.x, x1 = q.x + q.w, y = q.y, on = q.on > 0, fade = on && q.on < 1.6 ? (Math.sin(t * 22) > 0 ? .35 : 1) : 1;
  for (const px of [x0, x1]) {
    ctx.fillStyle = colored ? 'rgba(110,74,44,1)' : ink(.82);
    ctx.fillRect(px - 4, y - 18, 8, 34);
    blob(ctx, px, y - 20, 6, 4, colored ? 'rgba(170,120,60,1)' : ink(.9));
  }
  const amp = on ? Math.sin(t * 30) * (q.on > 6 ? 3 : .6) : 0;
  ctx.save();
  if (on) {
    ctx.globalAlpha = fade;
    const g = ctx.createLinearGradient(0, y - 14, 0, y + 14); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(.5, 'rgba(255,230,170,.55)'); g.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, y - 14, q.w, 28);
    ctx.strokeStyle = 'rgba(250,236,200,1)'; ctx.lineWidth = 3.2;
  } else { ctx.strokeStyle = 'rgba(120,110,96,.38)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 6]); }
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + (on ? amp : 8), x1, y); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  noteBadge(ctx, (x0 + x1) / 2, y - 30 - (on ? 0 : Math.sin(t * 2) * 3), q.note, on, .85);
}

// a bronze bell hanging from a wooden frame standing on the ground at (x, y)
function drawBell(ctx, b, t, colored) {
  const x = b.x, y = b.y, top = y - 132;
  ctx.fillStyle = colored ? 'rgba(120,70,40,1)' : ink(.8);
  ctx.fillRect(x - 38, top, 6, 132); ctx.fillRect(x + 32, top, 6, 132); ctx.fillRect(x - 46, top - 8, 92, 9);
  const sw = Math.sin(t * 9) * b.swing * .25, lit = b.lit > 0 || b.solved;
  ctx.save(); ctx.translate(x, top + 4); ctx.rotate(sw);
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 14); ctx.stroke();
  if (lit) { const g = ctx.createRadialGradient(0, 46, 0, 0, 46, 70); g.addColorStop(0, 'rgba(255,214,140,.5)'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(-70, -24, 140, 140); }
  ctx.fillStyle = colored ? (lit ? 'rgba(176,140,70,1)' : 'rgba(96,110,90,1)') : (lit ? 'rgba(140,130,110,1)' : 'rgba(90,86,80,1)');
  ctx.beginPath(); ctx.moveTo(-14, 14); ctx.quadraticCurveTo(-16, 40, -24, 66); ctx.lineTo(24, 66); ctx.quadraticCurveTo(16, 40, 14, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = ink(.45); ctx.lineWidth = 1; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-17 - k * 2, 30 + k * 11); ctx.lineTo(17 + k * 2, 30 + k * 11); ctx.stroke(); }
  ctx.restore();
  // remaining hum as a thin ring
  if (b.lit > 0 && !b.solved) { ctx.strokeStyle = rgba(PAL.vermil, .8); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y - 72, 44, -Math.PI / 2, -Math.PI / 2 + TAU * b.lit / 11); ctx.stroke(); }
  noteBadge(ctx, x, y - 160, b.note, lit, 1);
}

function drawCloud(ctx, c, t, colored) {
  const x = c.x, y = c.y, w = c.w;
  ctx.save();
  const col = colored ? 'rgba(252,250,244,.97)' : 'rgba(246,242,232,.97)';
  for (let i = 0; i < 5; i++) { const u = (i + .5) / 5; blob(ctx, x + w * u, y + 6 + Math.sin(t * 1.4 + i) * 1.5, w * .17, 11 + (i % 2) * 4, col); }
  ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) { const cx = x + w * (i + .5) / 5; ctx.moveTo(cx - w * .17, y + 6); ctx.quadraticCurveTo(cx, y - 10 - (i % 2) * 4, cx + w * .17, y + 6); }
  ctx.stroke();
  // ruyi curl
  ctx.beginPath(); ctx.arc(x + 12, y + 10, 8, Math.PI * .5, Math.PI * 2.1); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w - 12, y + 10, 8, Math.PI * .9, Math.PI * 2.5); ctx.stroke();
  ctx.restore();
}

function drawDraft(ctx, d, t) {
  const on = d.on > 0, a = on ? Math.min(1, d.on) : .18;
  ctx.save();
  if (on) { const g = ctx.createLinearGradient(d.x, 0, d.x + d.w, 0); g.addColorStop(0, 'rgba(220,235,230,0)'); g.addColorStop(.5, `rgba(220,235,230,${.25 * a})`); g.addColorStop(1, 'rgba(220,235,230,0)'); ctx.fillStyle = g; ctx.fillRect(d.x, d.top, d.w, d.bottom - d.top); }
  ctx.strokeStyle = `rgba(90,110,100,${.5 * a})`; ctx.lineWidth = 1.4;
  const n = Math.max(3, Math.round(d.w / 26)), H = d.bottom - d.top;
  for (let i = 0; i < n; i++) {
    const sx = d.x + (i + .5) * d.w / n, sp = on ? 220 : 30, off = ((t * sp + i * 97) % H + H) % H;
    const y0 = d.bottom - off, L = on ? 70 : 24;
    ctx.beginPath(); ctx.moveTo(sx + Math.sin(t * 3 + i) * 6, y0); ctx.quadraticCurveTo(sx + Math.sin(t * 3 + i + 1) * 12, y0 - L / 2, sx + Math.sin(t * 3 + i + 2) * 6, y0 - L); ctx.stroke();
  }
  // base vent: a ring of stones
  ctx.fillStyle = ink(.6); for (let i = 0; i < 4; i++) blob(ctx, d.x + d.w * (i + .5) / 4, d.bottom - 3, 7, 4, ink(.55));
  ctx.restore();
}

function drawDrip(ctx, d, t) {
  // overhang source: a hanging ink-soaked branch knot
  blob(ctx, d.x, d.y - 4, 10, 6, ink(.85));
  const q = d.drop;
  if (!q) return;
  if (q.warn > 0) { const k = 1 - q.warn / .7; blob(ctx, d.x, d.y + 4 + k * 6, 3 + k * 4, 4 + k * 6, ink(.9)); return; }
  blob(ctx, d.x, q.y, 5, 9, ink(.92));
  ctx.strokeStyle = ink(.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x, q.y - 10); ctx.lineTo(d.x, q.y - 34); ctx.stroke();
}

// ---------- techniques & hunting marks ----------
function drawSoundWave(ctx, w) {
  const a = 1 - w.t / .62, r = 30 + w.t * 50;
  ctx.save(); ctx.translate(w.x, w.y); ctx.scale(w.dir, 1); ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = k === 0 ? `rgba(188,56,42,${.85 * a})` : ink(.5 * a / k);
    ctx.lineWidth = 5 - k * 1.4;
    ctx.beginPath(); ctx.arc(-k * 16, 0, r + k * 4, -.9, .9); ctx.stroke();
  }
  ctx.restore();
}
function drawShield(ctx, P, t) {
  const a = Math.min(1, P.shield / .8) * (P.shield < 1.2 && Math.sin(t * 20) < 0 ? .4 : 1);
  ctx.save(); ctx.globalAlpha = a;
  for (let k = 0; k < 3; k++) {
    const r = 42 + k * 7 + Math.sin(t * 3 + k * 2) * 3;
    ctx.strokeStyle = `rgba(70,130,150,${.55 - k * .15})`; ctx.lineWidth = 2.4 - k * .6;
    ctx.beginPath(); ctx.ellipse(P.x, P.y - 24, r, r * .92, 0, t * (k % 2 ? -1 : 1), t * (k % 2 ? -1 : 1) + TAU * .8); ctx.stroke();
  }
  ctx.restore();
}
// a vermilion “!” when a creature notices A-Yin; a red glow while it winds up to lunge
function drawHuntMark(ctx, e, t) {
  if (e.dying > 0 || e.dead) return;
  const st = e.state, R = e.r || 15;
  if (st === 'alert' || (e.type === 'crow' && e.alert && e.cd > 2.9)) {
    const y = e.y - R - (e.seq.length > 1 ? 58 : 50) - Math.min(1, (e.st || 0) * 8) * 4;
    ctx.save(); ctx.fillStyle = 'rgba(188,56,42,.95)';
    ctx.beginPath(); ctx.moveTo(e.x - 4, y - 16); ctx.lineTo(e.x + 4, y - 16); ctx.lineTo(e.x + 1.6, y + 2); ctx.lineTo(e.x - 1.6, y + 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(e.x, y + 8, 3, 0, TAU); ctx.fill(); ctx.restore();
  }
  if (st === 'windup' || e.rage > 0) {
    const pulse = st === 'windup' ? .35 + .3 * Math.sin(t * 30) : .18;
    const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, R * 2.6);
    g.addColorStop(0, `rgba(188,56,42,${pulse})`); g.addColorStop(1, 'rgba(188,56,42,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, R * 2.6, 0, TAU); ctx.fill();
  }
  if (e.stun > 0) {
    ctx.save(); ctx.strokeStyle = 'rgba(240,220,170,.8)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * R * 1.3, e.y - R - 10 + Math.sin(a) * 4, 2.4, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
}
