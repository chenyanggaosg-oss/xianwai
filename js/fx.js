'use strict';
// ---------- particles & effects ----------
class FX {
  constructor() { this.ps = []; this.glyphs = []; this.rings = []; this.amb = []; }
  clear() { this.ps.length = 0; this.glyphs.length = 0; this.rings.length = 0; this.amb.length = 0; }
  add(p) { this.ps.push(Object.assign({ life: 1, age: 0, vx: 0, vy: 0, g: 0, size: 3, rot: 0, vr: 0, drag: 0 }, p)); }
  glyph(x, y, n, col) { this.glyphs.push({ x, y, n, age: 0, life: 1.4, col }); }
  ring(x, y, R, col, life = .9, w = 2) { this.rings.push({ x, y, R, col, age: 0, life, w }); }
  dust(x, y, k) { for (let i = 0; i < k; i++) this.add({ kind: 'ink', x: x + rr(Math.random, -10, 10), y: y - 2, vx: rr(Math.random, -60, 60), vy: rr(Math.random, -60, -10), life: .5, size: rr(Math.random, 1.5, 3), drag: 3 }); }
  burst(x, y, colored, k = 16, col) {
    for (let i = 0; i < k; i++) {
      const a = Math.random() * TAU, s = rr(Math.random, 60, 220);
      this.add({ kind: 'petal', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 120, life: rr(Math.random, .8, 1.6), size: rr(Math.random, 3, 6), rot: Math.random() * TAU, vr: rr(Math.random, -6, 6), drag: 1.5, col: col || (colored ? [226, 150, 160] : [245, 240, 228]) });
    }
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, s = rr(Math.random, 40, 140); this.add({ kind: 'ink', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .7, size: rr(Math.random, 2, 5), drag: 2 }); }
  }
  // ink spatter: heavy drops flung out that fall and fade (stains are left by the game)
  splat(x, y, k = 14, dir = 0, col, floorY) {
    for (let i = 0; i < k; i++) {
      const a = dir ? (dir > 0 ? 0 : Math.PI) + rr(Math.random, -1.1, 1.1) - .4 * Math.sign(dir || 1) : Math.random() * TAU, s = rr(Math.random, 120, 420);
      this.add({ kind: 'drop', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 1100, life: rr(Math.random, .7, 1.1), size: rr(Math.random, 1.8, 4.6), drag: 1.2, col, fy: floorY });
    }
  }
  windGust(x, y) { for (let i = 0; i < 26; i++) this.add({ kind: 'streak', x: x + rr(Math.random, -60, 60), y: y + rr(Math.random, -20, 60), vx: rr(Math.random, -20, 20), vy: rr(Math.random, -700, -350), life: rr(Math.random, .4, .8), size: rr(Math.random, 14, 34) }); }
  sparkles(x, y, R, k) { for (let i = 0; i < k; i++) { const a = Math.random() * TAU, d = Math.random() * R; this.add({ kind: 'spark', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * .6, vy: rr(Math.random, -40, -10), life: rr(Math.random, .8, 2), size: rr(Math.random, 1, 2.5) }); } }
  ambient(theme, cam, dt, colored) {
    const T = THEMES[theme]; if (!T) return;
    const kind = T.particle, rate = { petal: 6, leaf: 4, maple: 6, snow: 30, ash: 14 }[kind] || 0;
    this.ambAcc = (this.ambAcc || 0) + rate * dt;
    while (this.ambAcc > 1) {
      this.ambAcc--;
      const x = cam.x + Math.random() * (VW + 300) - 50, y = cam.y - 20;
      const base = { kind, x, y, life: 12, size: rr(Math.random, 2.5, 5), rot: Math.random() * TAU, vr: rr(Math.random, -2, 2), ph: Math.random() * 10 };
      if (kind === 'snow') Object.assign(base, { vx: rr(Math.random, -30, 10), vy: rr(Math.random, 30, 70), size: rr(Math.random, 1, 3.2) });
      else if (kind === 'ash') Object.assign(base, { vx: rr(Math.random, -20, 30), vy: rr(Math.random, 20, 50), size: rr(Math.random, 1.5, 3.5) });
      else Object.assign(base, { vx: rr(Math.random, -50, -15), vy: rr(Math.random, 25, 55) });
      base.colored = colored;
      this.amb.push(base);
    }
  }
  update(dt) {
    const step = arr => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i]; p.age += dt;
        if (p.age >= p.life) { arr.splice(i, 1); continue; }
        if (p.drag) { p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt); }
        p.vy += (p.g || 0) * dt;
        if (p.kind === 'drop' && p.fy !== undefined && p.y + p.vy * dt > p.fy && p.vy > 0) { p.kind = 'blot'; p.y = p.fy; p.vx = p.vy = p.g = 0; p.age = 0; p.life = rr(Math.random, 2.5, 4); continue; }
        p.x += p.vx * dt + (p.ph !== undefined ? Math.sin(p.age * 1.7 + p.ph) * 22 * dt : 0); p.y += p.vy * dt; p.rot += (p.vr || 0) * dt;
      }
    };
    step(this.ps); step(this.amb);
    for (let i = this.glyphs.length - 1; i >= 0; i--) { const g = this.glyphs[i]; g.age += dt; if (g.age > g.life) this.glyphs.splice(i, 1); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const g = this.rings[i]; g.age += dt; if (g.age > g.life) this.rings.splice(i, 1); }
  }
  drawP(ctx, p) {
    const a = 1 - p.age / p.life;
    switch (p.kind) {
      case 'ink': blob(ctx, p.x, p.y, p.size, p.size, ink(.8 * a)); break;
      case 'petal': case 'leaf': case 'maple': {
        let col = p.col;
        if (!col) col = p.kind === 'petal' ? (p.colored ? [232, 160, 170] : [250, 246, 238]) : p.kind === 'leaf' ? (p.colored ? [110, 160, 90] : [60, 56, 50]) : (p.colored ? [200, 80, 40] : [50, 46, 42]);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = rgba(col, .9 * Math.min(1, a * 3)); ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * .5, 0, 0, TAU); ctx.fill();
        if (p.kind === 'petal' && !p.colored && !p.col) { ctx.strokeStyle = ink(.4 * a); ctx.lineWidth = .7; ctx.stroke(); }
        ctx.restore(); break;
      }
      case 'snow': blob(ctx, p.x, p.y, p.size, p.size, `rgba(255,255,255,${.85 * Math.min(1, a * 3)})`); break;
      case 'ash': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = ink(.55 * Math.min(1, a * 3)); ctx.fillRect(-p.size, -p.size * .4, p.size * 2, p.size * .8); ctx.restore(); break;
      case 'streak': ctx.strokeStyle = `rgba(250,248,240,${.7 * a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + p.size); ctx.stroke(); ctx.strokeStyle = ink(.35 * a); ctx.beginPath(); ctx.moveTo(p.x + 2, p.y + 4); ctx.lineTo(p.x + 2, p.y + p.size * .7); ctx.stroke(); break;
      case 'spark': blob(ctx, p.x, p.y, p.size, p.size, `rgba(240,244,255,${a})`); break;
      case 'blot': blob(ctx, p.x, p.y, p.size * 1.8, p.size * .5, p.col ? rgba(p.col, .7 * a) : ink(.7 * a)); break;
      case 'drop': { const sp = Math.hypot(p.vx, p.vy), st = Math.min(3, 1 + sp / 300), ang = Math.atan2(p.vy, p.vx);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.fillStyle = p.col ? rgba(p.col, .9 * Math.min(1, a * 2)) : ink(.9 * Math.min(1, a * 2));
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * st, p.size * .8, 0, 0, TAU); ctx.fill(); ctx.restore(); break; }
    }
  }
  draw(ctx, cam) {
    for (const r of this.rings) {
      const t = r.age / r.life;
      ctx.strokeStyle = rgba(r.col || [24, 21, 19], (1 - t) * .6); ctx.lineWidth = r.w * (1 - t) + .5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.R * easeOut(t), 0, TAU); ctx.stroke();
    }
    for (const p of this.ps) this.drawP(ctx, p);
    for (const g of this.glyphs) {
      const t = g.age / g.life, a = t < .15 ? t / .15 : 1 - (t - .15) / .85;
      ctx.font = '34px XWBrush'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = g.col ? rgba(g.col, a) : ink(.9 * a);
      ctx.fillText(NOTE_GLYPH[g.n], g.x + Math.sin(t * 6) * 4, g.y - easeOut(t) * 60);
    }
  }
  drawAmbient(ctx) { for (const p of this.amb) this.drawP(ctx, p); }
}
