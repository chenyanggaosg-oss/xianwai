'use strict';
// ---------- Final encounter: the Ink Wraith ----------
// Phases: 1.5 wisps + falling ink + the wraith's own attacks → (dialog) → 1.9 staged turn: it screams,
// draws all its ink in and the arena's edges flood (the ink tide) → 2 echo phrases, with a brush
// sweep between them → 2.5 → 3 the four melodies, under every attack it has.
// New attacks, each with a pose + sound + fixed wind-up:
//   横扫 Brush Sweep — it raises a brush-arm, a dotted line frosts along the floor, then a stroke sweeps the arena: jump it.
//   墨泪 Ink Tears   — it shrinks and sobs; three tears gather beneath it, then fall in lobs around her: step between, or bat them back.
const BOSS_WIND = { sweep: 1.0, tears: .75 };
class Boss {
  constructor(game, arena) {
    this.g = game; this.arena = arena;
    this.cx = (arena.x0 + arena.x1) / 2; this.x = this.cx; this.y = 250; this.r = 78; this.alpha = 0;
    this.phase = 0; this.t = 0; this.shield = 1;
    this.spawned = 0; this.purified = 0; this.spawnT = 1.5; this.dropT = 2.5; this.drops = [];
    this.echo = null; this.wins = 0; this.cast = new Set(); this.done = false;
    this.atk = null; this.atkT = 4; this.lastAtk = null; this.shots = []; this.strokes = []; this.tide = 0; this.flash = 0; this.turnT = 0; this.gapT = 0;
  }
  start() { this.phase = 1; this.g.say('bossIntro', () => { this.phase = 1.5; SND.music?.setStage(1); }); }
  get activeWisps() { return this.g.world.enemies.filter(e => e.boss && !e.dead && e.dying <= 0).length; }
  update(dt) {
    const g = this.g, P = g.player;
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 2.5);
    this.alpha = Math.min(1, this.alpha + dt * .6);
    if (this.phase === 1.9) this.turn(dt);
    else {
      this.x = this.cx + Math.sin(this.t * .5) * 220 * (this.phase === 2 ? .3 : 1);
      this.y = 270 + Math.sin(this.t * .9) * 18;
    }
    if (this.phase === 1.5) {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.activeWisps < 2 && this.spawned < 7) {
        this.spawnT = 2.2; this.spawned++;
        const x = clamp(P.x + (Math.random() < .5 ? -1 : 1) * rr(Math.random, 180, 340), this.arena.x0 + 80, this.arena.x1 - 80);
        g.world.enemies.push({ x, x0: x, y: rr(Math.random, 470, 540), seq: [(Math.random() * 5) | 0], range: 70, r: 15, prog: 0, dying: 0, ph: Math.random() * 6, face: 1, dead: false, boss: true });
        g.fx.burst(x, 500, false, 6, [30, 28, 26]);
      }
      this.attack(dt, 1.9);
      this.attacks(dt, 3.6, [['tears', 1], ['sweep', 1]]);
      if (this.purified >= 6 && this.activeWisps === 0 && !this.atk) {
        this.phase = 1.8; this.drops.length = 0; this.shots.length = 0;
        g.say('bossP2', () => this.beginTurn());
      }
    } else if (this.phase === 2 && this.echo) {
      const e = this.echo;
      e.t -= dt;
      if (e.state === 'play' && e.t <= 0) {
        if (e.k < e.seq.length) { SND.pluck(PLAYER_NOTES[e.seq[e.k]] / 2, { vel: .7, slide: .04 }); g.fx.glyph(this.x + (e.k - (e.seq.length - 1) / 2) * 34, this.y + this.r + 40, e.seq[e.k], [24, 21, 19]); e.shown = e.k + 1; e.k++; e.t = .62; }
        else { e.state = 'input'; e.i = 0; }
      }
      if (e.state === 'wait' && e.t <= 0) { e.state = 'play'; e.k = 0; e.t = .5; e.i = 0; e.shown = 0; }
    } else if (this.phase === 2 && !this.echo) {
      // between phrases: one brush sweep, then the next phrase
      if (this.atk) this.runAtk(dt);
      else { this.gapT -= dt; if (this.gapT <= 0) this.newEcho(3 + this.wins); }
    } else if (this.phase === 3) {
      this.attack(dt, 3.2);
      this.attacks(dt, 3.0, [['tears', 1], ['sweep', 1.2]]);
    }
    this.updateHazards(dt);
    // drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t += dt;
      if (d.t > d.warn) {
        d.y += d.vy * dt; d.vy += 2400 * dt;
        if (d.y >= 600) {
          g.fx.burst(d.x, 596, false, 4, [24, 21, 19]); g.fx.ring(d.x, 598, 60, null, .5, 3); SND.drip();
          if (Math.abs(P.x - d.x) < 34 && P.y > 560) g.hurt(d.x);
          this.drops.splice(i, 1);
        }
      }
    }
  }
  attack(dt, every) {
    this.dropT -= dt;
    if (this.dropT <= 0) {
      this.dropT = every * rr(Math.random, .8, 1.2);
      if (this.atk) { this.dropT = .6; return; }   // never stacked on top of a telegraphed attack
      const P = this.g.player;
      this.drops.push({ x: clamp(P.x + rr(Math.random, -50, 50), this.arena.x0 + 40, this.arena.x1 - 40), y: this.y + 30, vy: 0, t: 0, warn: .9 });
    }
  }
  attacks(dt, every, table) {
    if (this.atk) { this.runAtk(dt); return; }
    this.atkT -= dt;
    if (this.atkT > 0 || this.g.dialog) return;
    this.atkT = every * rr(Math.random, .85, 1.15);
    const ok = table.filter(([id]) => id !== this.lastAtk);
    let r = Math.random() * ok.reduce((s, [, w]) => s + w, 0), id = ok[0][0];
    for (const [k, w] of ok) if ((r -= w) <= 0) { id = k; break; }
    this.beginAtk(id);
  }
  beginAtk(id) {
    const P = this.g.player, A = this.arena;
    this.lastAtk = id; this.atk = { id, t: 0, wind: BOSS_WIND[id], n: 0 };
    if (id === 'sweep') {
      const dir = P.x < this.x ? -1 : 1;   // it sweeps from its own side toward her
      this.atk.dir = dir; this.atk.y = 600 - 18; this.atk.twice = this.phase === 3;
      SND.noiseHit({ f0: 300, f1: 1600, dur: 1.0, vel: .14, att: .8 }); SND.tone(110, { dur: 1.0, vel: .14, f1: 70 });
    } else if (id === 'tears') {
      [0, .2, .4].forEach((d, i) => SND.tone(noteFreq(['E4', 'D4', 'B3'][i]), { t: (SND.ctx ? SND.ctx.currentTime : 0) + d, dur: .5, vel: .07, f1: noteFreq(['D4', 'B3', 'A3'][i]), type: 'triangle' }));
    }
  }
  runAtk(dt) {
    const g = this.g, P = g.player, A = this.arena, a = this.atk;
    a.t += dt;
    if (a.id === 'sweep') {
      if (a.t >= a.wind && a.n === 0) { a.n = 1; this.stroke(a.dir); }
      if (a.twice && a.n === 1 && a.t >= a.wind + 1.3) { a.n = 2; this.stroke(-a.dir); }
      if (a.t > a.wind + (a.twice ? 2.4 : 1.2)) { this.atk = null; this.gapT = .6; }
    } else if (a.id === 'tears') {
      if (a.t >= a.wind && a.n === 0) {
        a.n = 1;
        for (const o of [-110, 0, 110]) {
          const sx = this.x + o * .3, sy = this.y + this.r * .6, tx = clamp(P.x + o, A.x0 + 30, A.x1 - 30), ty = 578;
          const T = clamp(Math.abs(tx - sx) / 520, .75, 1.15), gr = 900;
          this.shots.push({ x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy - .5 * gr * T * T) / T, g: gr, r: 10, life: 3 });
        }
        SND.noiseHit({ f0: 500, f1: 160, dur: .3, vel: .14, type: 'lowpass' });
      }
      if (a.t > a.wind + .8) { this.atk = null; this.gapT = .6; }
    }
  }
  stroke(dir) {
    const A = this.arena;
    this.strokes.push({ dir, head: dir > 0 ? A.x0 - 20 : A.x1 + 20, len: 300, sp: 1150, y: 600 - 18, life: 0 });
    SND.noiseHit({ f0: 1800, f1: 200, dur: .9, vel: .24 }); this.g.shake = Math.max(this.g.shake, 6);
  }
  updateHazards(dt) {
    const g = this.g, P = g.player, A = this.arena, pc = P.center();
    for (const s of this.shots) {
      if (s.dead) continue;
      s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.y > 640) { s.dead = true; continue; }
      if (s.mine) { if (Math.hypot(s.x - this.x, s.y - this.y) < this.r + 10) { s.dead = true; this.stagger(s.x, s.y); } continue; }
      if (Math.hypot(s.x - pc[0], s.y - pc[1]) < s.r + 12) { s.dead = true; g.fx.splat(s.x, s.y, 6, Math.sign(s.vx) || 1); g.hurt(s.x - s.vx * .05); continue; }
      if (s.y >= 598) { s.dead = true; g.fx.splat(s.x, 594, 8, Math.sign(s.vx) || 1, null, 600); SND.drip(); }
    }
    if (this.shots.some(s => s.dead)) this.shots = this.shots.filter(s => !s.dead);
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const k = this.strokes[i]; k.life += dt; k.head += k.dir * k.sp * dt;
      const tail = k.head - k.dir * k.len, lo = Math.min(tail, k.head), hi = Math.max(tail, k.head);
      if (P.x > lo - 10 && P.x < hi + 10 && P.y > 600 - 34) g.hurt(k.head - k.dir * 40);
      if ((k.dir > 0 && tail > A.x1 + 20) || (k.dir < 0 && tail < A.x0 - 20)) this.strokes.splice(i, 1);
    }
    // the ink tide at the arena's edges (after the turn)
    if (this.tide > 0 && this.phase < 4) {
      const w = 100 * this.tide;
      if (P.y > 586 && (P.x < A.x0 + w || P.x > A.x1 - w)) g.hurt(P.x < this.cx ? A.x0 - 40 : A.x1 + 40);
    }
  }
  stagger(x, y) {
    const g = this.g;
    this.flash = 1; g.hitStop = Math.max(g.hitStop || 0, .08); g.shake = Math.max(g.shake, 8); SND.qinThud(); SND.impact(3, false);
    g.fx.slash(x, y, -.6, 120, [190, 160, 110], 3); g.fx.burst(x, y, false, 16, [24, 21, 19]);
    this.atkT = Math.max(this.atkT, 2.2); this.dropT = Math.max(this.dropT, 1.6);
  }
  // the qin sweep bats tears back up into it; a downward strike swats them (and bounces her)
  parry(inBox, f, down) {
    let hits = 0; const g = this.g;
    for (const s of this.shots) {
      if (s.mine || s.dead || !inBox(s.x, s.y, s.r)) continue;
      hits++;
      if (down) { s.dead = true; g.fx.splat(s.x, s.y, 6, f); continue; }
      s.mine = true; s.life = 2.2;
      const dx = this.x - s.x, dy = this.y - s.y, T = clamp(Math.hypot(dx, dy) / 900, .25, .7);
      s.vx = dx / T; s.vy = (dy - .5 * s.g * T * T) / T;
      g.fx.slash(s.x, s.y, Math.atan2(s.vy, s.vx), 56, [190, 160, 110], 1); SND.impact(2, false);
    }
    return hits;
  }
  // ---- the turn: it screams, pulls its ink back in, and the edges of the arena flood ----
  beginTurn() {
    const g = this.g;
    this.phase = 1.9; this.turnT = 0; this.atk = null; this.drops.length = 0; this.shots.length = 0; this.strokes.length = 0; this.roared = false;
    g.player.inv = Math.max(g.player.inv, 3.2);
    SND.tone(44, { dur: 1.8, vel: .24, f1: 66, att: .7 }); SND.music?.setStage(2);   // stinger with the scream, then the hushed echo layer
  }
  turn(dt) {
    const g = this.g, P = g.player, s = (this.turnT += dt);
    P.inv = Math.max(P.inv, .3);
    this.x += (this.cx - this.x) * Math.min(1, dt * 2.5); this.y += (230 - this.y) * Math.min(1, dt * 2);
    if (s < .9 && Math.random() < dt * 40) {   // ink drawn in from everywhere
      const a = Math.random() * TAU, d = rr(Math.random, 280, 520);
      g.fx.add({ kind: 'ink', x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d * .6, vx: -Math.cos(a) * d * 1.3, vy: -Math.sin(a) * d * .8, life: .7, size: rr(Math.random, 2, 4.5), drag: .5 });
    }
    if (s > .9 && !this.roared) {
      this.roared = true; g.shake = 20; g.hitStop = Math.max(g.hitStop || 0, .14); SND.boom();
      SND.tone(220, { dur: 1.6, vel: .14, f1: 70, type: 'sawtooth' }); SND.noiseHit({ f0: 2400, f1: 200, dur: 1.6, vel: .25 });
      for (let r = 0; r < 3; r++) g.fx.ring(this.x, this.y, 260 + r * 200, r === 1 ? [200, 60, 40] : null, 1.1 + r * .3, 6 - r);
      g.fx.burst(this.x, this.y, false, 40, [24, 21, 19]); this.r *= 1.08;
      P.vx = Math.sign(P.x - this.x || 1) * 380; P.vy = -220; P.onGround = false; P.ground = null;
    }
    if (s > 1.1) this.tide = Math.min(1, this.tide + dt * .9);
    if (s > 2.8) { this.phase = 2; this.tide = 1; this.newEcho(3); }
  }
  camFocus() {
    if (this.phase !== 1.9) return null;
    const s = this.turnT, k = clamp(s / .5, 0, 1) * (1 - clamp((s - 2.2) / .6, 0, 1)) * .55;
    return [this.x, this.y + 80, k];
  }
  newEcho(len) {
    const seq = []; for (let i = 0; i < len; i++) { let n; do n = (Math.random() * 5) | 0; while (seq.length && n === seq[seq.length - 1]); seq.push(n); }
    this.echo = { seq, state: 'play', k: 0, i: 0, t: 1.0, shown: 0 };
  }
  onNote(n) {
    const g = this.g;
    if (this.phase === 2 && this.echo && this.echo.state === 'input') {
      const e = this.echo;
      if (n === e.seq[e.i]) {
        e.i++;
        if (e.i >= e.seq.length) {
          this.wins++; SND.success(); g.fx.burst(this.x, this.y, false, 24); g.shake = 8; this.r *= .9;
          if (this.wins >= 3) { this.echo = null; this.phase = 2.5; g.say('bossP3', () => { this.phase = 3; this.atkT = 2.4; SND.music?.setStage(3); }); }
          else { this.echo = null; this.gapT = .9; this.beginAtk('sweep'); }   // it lashes out before the next phrase
        }
      } else {
        SND.fail(); e.state = 'wait'; e.t = 1.2; e.i = 0;
        for (let k = 0; k < 3; k++) this.drops.push({ x: clamp(g.player.x + (k - 1) * 120, this.arena.x0 + 40, this.arena.x1 - 40), y: this.y + 30, vy: 0, t: -k * .2, warn: .8 });
      }
    }
  }
  onMelody(kind) {
    if (this.phase !== 3 || this.cast.has(kind)) return;
    const g = this.g;
    this.cast.add(kind);
    SND.music?.setStage(3 + this.cast.size);
    this.r *= .82; g.world.bloom = Math.min(1, this.cast.size * .22);
    g.fx.burst(this.x, this.y, true, 30, MELODIES[kind].color);
    g.shake = 10;
    if (this.cast.size >= 4) {
      this.phase = 4; this.drops.length = 0; this.shots.length = 0; this.strokes.length = 0; this.atk = null; SND.music?.resolve();
      g.say('bossEnd', () => { this.done = true; g.beginEnding(); });
    }
  }
  draw(ctx, t) {
    const A = this.arena, F = 600, a = this.atk;
    // the ink tide
    if (this.tide > 0) {
      const w = 100 * this.tide;
      for (const [x0, s] of [[A.x0, 1], [A.x1, -1]]) {
        ctx.fillStyle = ink(.92); ctx.beginPath(); ctx.moveTo(x0, F + 40); ctx.lineTo(x0, F - 6);
        for (let i = 0; i <= 8; i++) { const u = i / 8; ctx.lineTo(x0 + s * w * u, F - 6 + Math.sin(t * 3 + u * 6) * 3 + u * u * 6); }
        ctx.lineTo(x0 + s * w, F + 40); ctx.closePath(); ctx.fill();
        for (let j = 0; j < 3; j++) blob(ctx, x0 + s * (w * (.2 + j * .3)), F - 10 - ((t * 30 + j * 13) % 20), 3, 3, ink(.6));
      }
    }
    for (const d of this.drops) {
      if (d.t < d.warn) {
        const k = d.t / d.warn;
        ctx.fillStyle = ink(.12 + k * .25); ctx.beginPath(); ctx.ellipse(d.x, 600, 34 * k + 6, 6, 0, 0, TAU); ctx.fill();
      } else blob(ctx, d.x, d.y, 9, 14, ink(.9));
    }
    // telegraphs
    if (a && a.id === 'sweep' && a.t < a.wind + (a.twice ? 1.3 : 0)) {
      const first = a.t < a.wind, k = first ? a.t / a.wind : (a.t - a.wind) / 1.3, on = Math.sin(t * (14 + k * 24)) > -.2;
      ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = (first ? a.dir : -a.dir) * t * 160;
      ctx.strokeStyle = on ? rgba(PAL.vermil, .35 + .5 * k) : ink(.3); ctx.lineWidth = 2 + 3 * k;
      ctx.beginPath(); ctx.moveTo(A.x0, F - 18); ctx.lineTo(A.x1, F - 18); ctx.stroke(); ctx.restore();
      // the raised brush-arm
      const s = first ? a.dir : -a.dir, lift = Math.min(1, k * 1.6), hx = this.x - s * (this.r + 60), hy = this.y - 120 * lift + 40;
      brush(ctx, [[this.x - s * this.r * .6, this.y], [lerp(this.x, hx, .6), lerp(this.y, hy, .6) - 20], [hx, hy]], 16, ink(.85), .3, .2);
      blob(ctx, hx, hy, 14, 22, ink(.95));
    }
    if (a && a.id === 'tears' && a.t < a.wind) {
      const k = a.t / a.wind;
      for (const o of [-110, 0, 110]) blob(ctx, this.x + o * .3, this.y + this.r * .6 + 8 * k, 4 + 6 * k, 6 + 9 * k, ink(.4 + .5 * k));
    }
    if (this.phase >= 1 && this.phase < 4.5) {
      const shrink = a && a.id === 'tears' && a.t < a.wind ? 1 - .1 * (a.t / a.wind) : 1, r0 = this.r;
      this.r = r0 * shrink * (this.phase === 1.9 ? 1 + .12 * Math.sin(Math.min(1, this.turnT / .9) * Math.PI) : 1);
      drawWraith(ctx, this, t); this.r = r0;
      if (this.flash > 0) { ctx.fillStyle = `rgba(255,240,220,${this.flash * .5})`; ctx.beginPath(); ctx.arc(this.x, this.y, this.r * 1.2, 0, TAU); ctx.fill(); }
    }
    for (const k of this.strokes) {
      const tail = k.head - k.dir * k.len, pts = [];
      for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([lerp(tail, k.head, u), k.y + 4 + Math.sin(u * 9 + t * 20) * 3]); }
      brush(ctx, pts, 30, ink(.92), .8, .1);
    }
    for (const s of this.shots) { blob(ctx, s.x, s.y, s.r * .8, s.r * 1.2, s.mine ? 'rgba(120,90,60,.95)' : ink(.92)); }
    // echo prompt
    if (this.echo && (this.phase === 2)) {
      const e = this.echo, n = e.seq.length, y = this.y + this.r + 60;
      for (let i = 0; i < n; i++) {
        const x = this.x + (i - (n - 1) / 2) * 34;
        if (e.state === 'input' || e.state === 'wait') noteBadge(ctx, x, y, e.seq[i], i < e.i, 1.1);
        else if (i < e.shown) noteBadge(ctx, x, y, e.seq[i], false, 1.1);
        else { ctx.strokeStyle = ink(.5); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke(); }
      }
    }
  }
  drawHUD(ctx) {
    if (this.phase !== 1.9) return;
    const s = this.turnT, k = clamp(s / .4, 0, 1) * (1 - clamp((s - 2.4) / .4, 0, 1)), bh = 64 * k;
    ctx.fillStyle = 'rgba(16,14,12,.92)'; ctx.fillRect(0, 0, VW, bh); ctx.fillRect(0, VH - bh, VW, bh);
  }
}
