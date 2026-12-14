'use strict';
// ---------- Final encounter: the Ink Wraith ----------
class Boss {
  constructor(game, arena) {
    this.g = game; this.arena = arena;
    this.cx = (arena.x0 + arena.x1) / 2; this.x = this.cx; this.y = 250; this.r = 78; this.alpha = 0;
    this.phase = 0; this.t = 0; this.shield = 1;
    this.spawned = 0; this.purified = 0; this.spawnT = 1.5; this.dropT = 2.5; this.drops = [];
    this.echo = null; this.wins = 0; this.cast = new Set(); this.done = false;
  }
  start() { this.phase = 1; this.g.say('bossIntro', () => { this.phase = 1.5; }); }
  get activeWisps() { return this.g.world.enemies.filter(e => e.boss && !e.dead && e.dying <= 0).length; }
  update(dt) {
    const g = this.g, P = g.player;
    this.t += dt;
    this.alpha = Math.min(1, this.alpha + dt * .6);
    this.x = this.cx + Math.sin(this.t * .5) * 220 * (this.phase === 2 ? .3 : 1);
    this.y = 270 + Math.sin(this.t * .9) * 18;
    if (this.phase === 1.5) {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.activeWisps < 2 && this.spawned < 7) {
        this.spawnT = 2.2; this.spawned++;
        const x = clamp(P.x + (Math.random() < .5 ? -1 : 1) * rr(Math.random, 180, 340), this.arena.x0 + 80, this.arena.x1 - 80);
        g.world.enemies.push({ x, x0: x, y: rr(Math.random, 470, 540), seq: [(Math.random() * 5) | 0], range: 70, r: 15, prog: 0, dying: 0, ph: Math.random() * 6, face: 1, dead: false, boss: true });
        g.fx.burst(x, 500, false, 6, [30, 28, 26]);
      }
      this.attack(dt, 1.9);
      if (this.purified >= 6 && this.activeWisps === 0) {
        this.phase = 2.0; this.drops.length = 0;
        g.say('bossP2', () => { this.phase = 2; this.newEcho(3); });
      }
    } else if (this.phase === 2 && this.echo) {
      const e = this.echo;
      e.t -= dt;
      if (e.state === 'play' && e.t <= 0) {
        if (e.k < e.seq.length) { SND.pluck(PLAYER_NOTES[e.seq[e.k]] / 2, { vel: .7, slide: .04 }); g.fx.glyph(this.x + (e.k - (e.seq.length - 1) / 2) * 34, this.y + this.r + 40, e.seq[e.k], [24, 21, 19]); e.shown = e.k + 1; e.k++; e.t = .62; }
        else { e.state = 'input'; e.i = 0; }
      }
      if (e.state === 'wait' && e.t <= 0) { e.state = 'play'; e.k = 0; e.t = .5; e.i = 0; e.shown = 0; }
    } else if (this.phase === 3) {
      this.attack(dt, 3.2);
    }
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
      const P = this.g.player;
      this.drops.push({ x: clamp(P.x + rr(Math.random, -50, 50), this.arena.x0 + 40, this.arena.x1 - 40), y: this.y + 30, vy: 0, t: 0, warn: .9 });
    }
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
          if (this.wins >= 3) { this.echo = null; this.phase = 2.5; g.say('bossP3', () => { this.phase = 3; }); }
          else { this.echo = null; setTimeout(() => this.newEcho(3 + this.wins), 900); }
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
    this.r *= .82; g.world.bloom = Math.min(1, this.cast.size * .22);
    g.fx.burst(this.x, this.y, true, 30, MELODIES[kind].color);
    g.shake = 10;
    if (this.cast.size >= 4) {
      this.phase = 4; this.drops.length = 0;
      g.say('bossEnd', () => { this.done = true; g.beginEnding(); });
    }
  }
  draw(ctx, t) {
    for (const d of this.drops) {
      if (d.t < d.warn) {
        const k = d.t / d.warn;
        ctx.fillStyle = ink(.12 + k * .25); ctx.beginPath(); ctx.ellipse(d.x, 600, 34 * k + 6, 6, 0, 0, TAU); ctx.fill();
      } else blob(ctx, d.x, d.y, 9, 14, ink(.9));
    }
    if (this.phase >= 1 && this.phase < 4.5) drawWraith(ctx, this, t);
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
}
