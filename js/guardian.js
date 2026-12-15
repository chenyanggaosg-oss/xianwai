'use strict';
// ---------- Chapter guardians ----------
// Each guardian is a piece of Yunsou's grief that took the shape of something from that season.
// Loop: it attacks while guarded → A-Yin plays the chapter's melody to expose it → it sings a
// phrase → A-Yin answers the phrase → it is struck. Three strikes (phrases of 3, 4 and 5 notes).
const GUARD = {
  // each guardian is one stage of Yunsou's grief, given the shape of a memory
  carp: { melody: 'water', name: { zh: '墨鲤', en: 'Ink Carp' }, title: { zh: '不信', en: 'Denial' } },
  kite: { melody: 'wind', name: { zh: '墨鸢', en: 'Ink Kite' }, title: { zh: '不甘', en: 'Anger' } },
  lion: { melody: 'mountain', name: { zh: '石狻', en: 'Stone Lion' }, title: { zh: '不舍', en: 'Bargaining' } },
  wolf: { melody: 'moon', name: { zh: '雪狼', en: 'Snow Wolf' }, title: { zh: '不醒', en: 'Despair' } },
};

class Guardian {
  constructor(game, def) {
    this.g = game; this.def = def; this.kind = def.kind; this.cfg = GUARD[def.kind];
    this.floor = def.floor || 600; this.hp = 3; this.maxHp = 3;
    this.x = (def.x0 + def.x1) / 2 + 220; this.y = this.floor; this.vx = 0; this.vy = 0; this.face = -1;
    this.state = 'intro'; this.t = 0; this.st = 0; this.alpha = 0;
    this.atkT = 2.2; this.drops = []; this.waves = []; this.minions = 0;
    this.call = null; this.hintT = 0; this.hinted = false; this.done = false; this.flash = 0; this.hazard = false;
    this.move = null; // current movement: { kind, ... }
    this.ph = Math.random() * 6;
  }
  get W() { return this.g.world; }
  get P() { return this.g.player; }
  start() {
    const W = this.W, d = this.def;
    W.walls = [{ x: d.x0 - 40, y: -600, w: 40, h: 1600 }, { x: d.x1, y: -600, w: 40, h: 1600 }];
    if (this.kind === 'carp') { this.pond = W.waters[d.pond]; this.x = this.pond.x + this.pond.w * .7; this.y = this.pond.y + 40; }
    if (this.kind === 'kite') { this.y = this.floor - 330; }
    this.g.say('g_' + this.kind + '_intro', () => { this.state = 'fight'; this.st = 0; });
  }
  // ---- helpers ----
  floorAt(x) {
    if (this.pond && x > this.pond.x && x < this.pond.x + this.pond.w) return this.pond.y;
    return this.floor;
  }
  rain(n, spread, warn = .8) {
    const P = this.P, d = this.def;
    for (let k = 0; k < n; k++) {
      const x = clamp(P.x + (k - (n - 1) / 2) * spread + rr(Math.random, -30, 30), d.x0 + 40, d.x1 - 40);
      this.drops.push({ x, y: this.g.cam.y - 30, vy: 0, t: -k * .18, warn });
    }
  }
  wave(x, dir, sp = 430) { this.waves.push({ x, dir, sp, life: 0 }); this.g.shake = Math.max(this.g.shake, 6); SND.noiseHit({ f0: 160, f1: 60, dur: .6, vel: .25, type: 'lowpass' }); }
  spawnMinion(type) {
    const W = this.W, P = this.P, d = this.def;
    if (W.enemies.filter(e => e.guard && !e.dead && e.dying <= 0).length >= 2) return;
    const x = clamp(P.x + (Math.random() < .5 ? -1 : 1) * rr(Math.random, 200, 360), d.x0 + 90, d.x1 - 90);
    const n = (Math.random() * 5) | 0;
    const base = { x, x0: x, prog: 0, dying: 0, ph: Math.random() * 6, face: 1, dead: false, guard: true, state: 'hover', cd: 1.5 };
    if (type === 'crow') W.enemies.push({ ...base, type: 'crow', y: this.floor - 280, y0: this.floor - 280, seq: [n], range: 110, r: 16 });
    else W.enemies.push({ ...base, y: this.floor - 70, y0: this.floor - 70, seq: [n], range: 70, r: 15 });
    this.g.fx.burst(x, this.floor - 80, false, 6, [30, 28, 26]);
  }
  // ---- main update ----
  update(dt) {
    const g = this.g, P = this.P;
    this.t += dt; this.st += dt; this.alpha = Math.min(1, this.alpha + dt * .8); this.flash = Math.max(0, this.flash - dt * 2.5);
    this.updateProjectiles(dt);
    if (this.state === 'intro' || this.state === 'talk' || this.done) { this.idle(dt); return; }
    if (this.state === 'fight') {
      this.behave(dt);
      this.hintT += dt;
      if (this.hintT > 16 && !this.hinted && !g.dialog) { this.hinted = true; g.toast(tr(STR['gHint_' + this.kind])); }
    } else if (this.state === 'stun') {
      this.stunned(dt);
      if (this.st > 1.3) this.beginCall();
    } else if (this.state === 'call') {
      const c = this.call; c.t -= dt; this.stunned(dt);
      if (c.t <= 0) {
        if (c.k < c.seq.length) {
          const f = PLAYER_NOTES[c.seq[c.k]] / (this.kind === 'lion' || this.kind === 'wolf' ? 2 : 1);
          SND.pluck(f, { vel: .7, slide: .03 });
          g.fx.glyph(this.x + (c.k - (c.seq.length - 1) / 2) * 34, this.headY() - 70, c.seq[c.k], [24, 21, 19]);
          c.shown = c.k + 1; c.k++; c.t = .66;
        } else { this.state = 'answer'; this.st = 0; c.i = 0; c.time = 3 + c.seq.length * 1.1; }
      }
    } else if (this.state === 'answer') {
      this.stunned(dt);
      this.call.time -= dt;
      if (this.call.time <= 0) this.miss();
    } else if (this.state === 'struck') {
      this.stunned(dt);
      if (this.st > 1.2) {
        if (this.hp <= 0) this.defeat();
        else if (this.hp === 1 && !this.midSaid) { this.midSaid = true; this.state = 'talk'; g.say('g_' + this.kind + '_mid', () => this.recover()); }
        else this.recover();
      }
    } else if (this.state === 'recover') {
      this.behave(dt);
      if (this.st > 1.2) { this.state = 'fight'; this.st = 0; }
    }
    // contact damage
    if (this.hazard && (this.state === 'fight' || this.state === 'recover')) {
      const [pcx, pcy] = P.center(), [hx, hy, hr] = this.hitCircle();
      if (Math.hypot(pcx - hx, pcy - hy) < hr + 12) g.hurt(this.x);
    }
  }
  idle(dt) {
    if (this.kind === 'kite') { this.x += Math.sin(this.t * .8) * 40 * dt; this.y = this.floor - 330 + Math.sin(this.t * 1.3) * 12; }
    if (this.kind === 'carp' && this.pond) this.y = this.pond.y + 40;
  }
  recover() { this.state = 'recover'; this.st = 0; this.atkT = 1.4; this.hintT = 0; this.afterStun && this.afterStun(); }
  beginCall() {
    const len = 3 + (this.maxHp - this.hp);
    const seq = []; for (let k = 0; k < len; k++) { let n; do { n = (Math.random() * 5) | 0; } while (k && n === seq[k - 1]); seq.push(n); }
    this.call = { seq, k: 0, t: .5, shown: 0, i: 0 };
    this.state = 'call'; this.st = 0;
  }
  onNote(i) {
    if (this.state !== 'answer') return;
    const c = this.call;
    if (c.seq[c.i] === i) {
      c.i++; const [hx, hy] = this.hitCircle(), P = this.P, last = c.i >= c.seq.length;
      this.g.fx.bolt(P.x + P.facing * 12, P.y - 46, hx, hy, this.g.world.bloom > .5 ? MELODIES[MELODY_ORDER[Math.min(i, 3)]].color : null);
      this.g.fx.slash(hx, hy, Math.atan2(hy - P.y + 46, hx - P.x), last ? 140 : 80, null, last ? 3 : 2); SND.impact(i, last); this.g.hitStop = Math.max(this.g.hitStop || 0, last ? .16 : .04);
      this.flash = Math.max(this.flash || 0, .5);
      if (last) this.strike();
    }
    else this.miss();
  }
  strike() {
    const g = this.g;
    this.hp--; this.state = 'struck'; this.st = 0; this.flash = 1; this.call = null;
    g.shake = 12; SND.boom(); SND.success();
    const [hx, hy] = this.hitCircle();
    g.fx.burst(hx, hy, g.world.bloom > .5, 40); g.fx.ring(hx, hy, 220, [200, 60, 40], 1.2, 4);
  }
  miss() {
    const g = this.g; SND.fail(); this.call = null;
    g.toast(tr(STR.gMiss));
    this.recover(); this.atkT = .6;
  }
  defeat() {
    const g = this.g; this.done = true; this.state = 'talk';
    if (this.kind === 'lion') setTimeout(() => SND.bell(noteFreq('C3'), { vel: .22, decay: 8 }), 600);   // the 108th strike
    this.W.enemies.forEach(e => { if (e.guard && !e.dead && e.dying <= 0) g.purify(e); });
    this.drops.length = 0; this.waves.length = 0;
    g.say('g_' + this.kind + '_end', () => g.guardianDone(this));
  }
  // the chapter melody exposes the guardian
  onMelody(kind) {
    if (kind !== this.cfg.melody || (this.state !== 'fight' && this.state !== 'recover')) return;
    const P = this.P;
    if (this.kind === 'carp') {
      // the pond is raised by the cast itself (game.cast toggles water); a raised pond lifts the carp out
      if (this.pond && this.pond.isHigh && !this.move) this.stun();
    } else if (this.kind === 'kite') {
      if (Math.abs(this.x - P.x) < 760) { this.move = null; this.vy = 0; this.falling = true; this.stun(); }
    } else if (this.kind === 'wolf') {
      if (Math.abs(this.x - P.x) < 700) { this.move = null; this.y = this.floor; this.stun(); }
    }
    // lion: the cast raises the pillars (game.cast); the lion is exposed when it charges into one
  }
  stun() { this.state = 'stun'; this.st = 0; this.hazard = false; this.hintT = 0; this.g.fx.ring(this.x, this.headY(), 140, [240, 220, 170], 1, 3); SND.harmonic(noteFreq('E5'), { vel: .14, decay: 2 }); }
  headY() { return this.kind === 'kite' ? this.y : this.kind === 'carp' ? this.y - 30 : this.y - 60; }
  hitCircle() {
    if (this.kind === 'carp') return [this.x, this.y - 18, 44];
    if (this.kind === 'kite') return [this.x, this.y, 52];
    if (this.kind === 'lion') return [this.x, this.y - 44, 46];
    return [this.x, this.y - 34, 38];
  }
  // ---- per-guardian behaviour while guarded ----
  behave(dt) {
    const P = this.P, d = this.def, k = this.kind;
    const pace = this.hp === 3 ? 1 : this.hp === 2 ? .82 : .68;
    this.atkT -= dt;
    if (k === 'carp') {
      const pd = this.pond; if (!pd) return;
      if (this.move) {
        const m = this.move; m.t += dt; const u = Math.min(1, m.t / m.dur);
        this.x = lerp(m.x0, m.x1, u); this.y = lerp(m.y0, pd.y + 40, u) - Math.sin(u * Math.PI) * m.h; this.face = Math.sign(m.x1 - m.x0) || 1;
        this.hazard = u > .05 && u < .95;
        if (u >= 1) { this.move = null; this.hazard = false; this.g.fx.burst(this.x, pd.y, true, 12, [70, 110, 130]); SND.noiseHit({ f0: 600, f1: 200, dur: .5, vel: .18 }); if (m.big) { this.wave(pd.x - 10, -1, 380); this.wave(pd.x + pd.w + 10, 1, 380); } }
      } else {
        this.x += (clamp(P.x, pd.x + 60, pd.x + pd.w - 60) - this.x) * dt * .8; this.y = pd.y + 40; this.hazard = false;
        if (pd.isHigh) { pd.isHigh = false; }  // the carp drags the pond down again if it is not exposed in time
        if (this.atkT <= 0) {
          this.atkT = 2.8 * pace;
          const r = Math.random();
          if (r < .5) {   // leap across toward A-Yin
            const x1 = clamp(P.x + rr(Math.random, -60, 60), d.x0 + 60, d.x1 - 60);
            this.move = { t: 0, dur: 1.5, x0: this.x, x1: x1 > this.x ? Math.min(pd.x + pd.w - 40, this.x + 420) : Math.max(pd.x + 40, this.x - 420), y0: this.y, h: 330, big: this.hp < 3 || Math.random() < .5 };
            SND.noiseHit({ f0: 300, f1: 1400, dur: .5, vel: .2 });
          } else if (r < .8) this.rain(3, 120);
          else this.spawnMinion('wisp');
        }
      }
    } else if (k === 'kite') {
      if (this.move) {
        const m = this.move; m.t += dt; const u = Math.min(1, m.t / m.dur);
        this.x = lerp(m.x0, m.x1, u); this.y = m.y0 + Math.sin(u * Math.PI) * m.dip; this.face = Math.sign(m.x1 - m.x0) || 1;
        this.hazard = true;
        if (u >= 1) { this.move = null; this.hazard = false; }
      } else {
        this.hazard = false;
        this.x += (clamp(P.x + Math.sin(this.t * .6) * 260, d.x0 + 120, d.x1 - 120) - this.x) * dt * .7;
        this.y += (this.floor - 330 + Math.sin(this.t * 1.3) * 16 - this.y) * Math.min(1, dt * 2.5);
        if (this.atkT <= 0) {
          this.atkT = 2.6 * pace;
          const r = Math.random();
          if (r < .45) { const dir = P.x > this.x ? 1 : -1; this.move = { t: 0, dur: 1.4, x0: this.x, x1: clamp(this.x + dir * 620, d.x0 + 80, d.x1 - 80), y0: this.y, dip: (this.floor - 40) - this.y }; SND.noiseHit({ f0: 800, f1: 3000, dur: .6, vel: .2 }); }
          else if (r < .8) this.rain(4, 110, .7);
          else this.spawnMinion('crow');
        }
      }
    } else if (k === 'lion') {
      this.y = this.floor;
      if (this.move && this.move.kind === 'windup') {
        this.move.t += dt; this.hazard = true; this.x += Math.sin(this.t * 60) * .8;
        if (this.move.t > .75) this.move = { kind: 'charge', dir: this.move.dir, t: 0 };
      } else if (this.move && this.move.kind === 'charge') {
        const m = this.move; m.t += dt; this.hazard = true;
        const nx = this.x + m.dir * 640 * dt;
        // a raised “山” pillar in the way: the lion crashes into it
        const pil = this.W.pillars.find(p => p.h > 60 && p.x + p.w > d.x0 && p.x < d.x1 && (m.dir > 0 ? (this.x + 50 <= p.x + 6 && nx + 50 >= p.x) : (this.x - 50 >= p.x + p.w - 6 && nx - 50 <= p.x + p.w)));
        if (pil) { this.x = m.dir > 0 ? pil.x - 50 : pil.x + pil.w + 50; this.move = null; this.g.shake = 14; SND.boom(); this.g.fx.burst(this.x + m.dir * 50, this.floor - 60, false, 20, [110, 104, 96]); this.stun(); return; }
        this.x = nx;
        if (this.x < d.x0 + 60 || this.x > d.x1 - 60) { this.x = clamp(this.x, d.x0 + 60, d.x1 - 60); this.move = null; this.g.shake = 8; this.wave(this.x, -m.dir); }
      } else {
        this.hazard = true;
        const dir = Math.sign(P.x - this.x) || 1; this.face = dir;
        this.x += dir * 60 * dt;
        if (this.atkT <= 0) {
          this.atkT = 2.4 * pace;
          const r = Math.random();
          if (r < .55) { this.move = { kind: 'windup', dir, t: 0 }; SND.tone(70, { dur: .7, vel: .3, f1: 50 }); }
          else if (r < .85) { this.wave(this.x, -1); this.wave(this.x, 1); }
          else this.rain(3, 140);
        }
      }
    } else if (k === 'wolf') {
      if (this.move) {
        const m = this.move; m.t += dt; const u = Math.min(1, m.t / m.dur);
        this.x = lerp(m.x0, m.x1, u); this.y = this.floor - Math.sin(u * Math.PI) * 170; this.hazard = u > .1;
        if (u >= 1) { this.move = null; this.y = this.floor; this.hazard = false; this.g.fx.dust(this.x, this.floor, 8); }
      } else {
        this.hazard = false; this.y = this.floor;
        const want = P.x + (this.x < P.x ? -280 : 280);
        this.x += clamp(want - this.x, -150 * dt, 150 * dt); this.face = Math.sign(P.x - this.x) || 1;
        this.x = clamp(this.x, d.x0 + 60, d.x1 - 60);
        if (this.atkT <= 0) {
          this.atkT = 2.4 * pace;
          const r = Math.random();
          if (r < .55) { this.move = { t: 0, dur: .9, x0: this.x, x1: clamp(P.x + this.face * 60, d.x0 + 60, d.x1 - 60) }; SND.noiseHit({ f0: 300, f1: 900, dur: .4, vel: .2 }); }
          else if (r < .8) { this.rain(4, 100, .75); SND.flute ? SND.tone(380, { dur: 1.4, vel: .12, f1: 520, type: 'triangle' }) : 0; }
          else this.spawnMinion('crow');
        }
      }
    }
  }
  stunned(dt) {
    this.hazard = false;
    if (this.kind === 'kite') { if (this.y < this.floor - 50) { this.vy += 1600 * dt; this.y = Math.min(this.floor - 50, this.y + this.vy * dt); } }
    if (this.kind === 'carp' && this.pond) this.y = this.pond.y - 6 + Math.sin(this.t * 3) * 3;
  }
  afterStun() {
    if (this.kind === 'carp' && this.pond) this.pond.isHigh = false;
    if (this.kind === 'kite') { this.vy = 0; this.falling = false; }
    if (this.kind === 'lion') for (const p of this.W.pillars) if (p.x > this.def.x0 && p.x < this.def.x1) p.raised = false;   // the lion's crash shakes the pillars down
  }
  updateProjectiles(dt) {
    const g = this.g, P = this.P;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.t += dt;
      if (d.t < d.warn) continue;
      d.vy += 2300 * dt; d.y += d.vy * dt;
      const fy = this.floorAt(d.x);
      if (Math.abs(P.x - d.x) < 18 && d.y > P.y - P.h && d.y < P.y + 4) { g.hurt(d.x); this.drops.splice(i, 1); continue; }
      if (d.y >= fy) { g.fx.burst(d.x, fy - 4, false, 4, [24, 21, 19]); SND.drip(); this.drops.splice(i, 1); }
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]; w.life += dt; w.x += w.dir * w.sp * dt;
      if (w.x < this.def.x0 || w.x > this.def.x1 || w.life > 4) { this.waves.splice(i, 1); continue; }
      if (Math.abs(P.x - w.x) < 22 && P.y > this.floor - 26) g.hurt(w.x);
    }
  }
  // ---- drawing ----
  draw(ctx, t) {
    const cam = this.g.cam;
    for (const d of this.drops) {
      if (d.t < d.warn) { const k = Math.max(0, d.t) / d.warn, fy = this.floorAt(d.x); ctx.fillStyle = `rgba(24,21,19,${.12 + .25 * k})`; ctx.beginPath(); ctx.ellipse(d.x, fy - 2, 16 + 10 * k, 4, 0, 0, TAU); ctx.fill(); continue; }
      blob(ctx, d.x, d.y, 6, 11, ink(.9)); ctx.strokeStyle = ink(.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x, d.y - 12); ctx.lineTo(d.x, d.y - 40); ctx.stroke();
    }
    for (const w of this.waves) {
      const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([w.x - w.dir * u * 46, this.floor - 4 - Math.sin(u * Math.PI) * 26 * (1 - u * .4)]); }
      brush(ctx, pts, 12, ink(.8), .1, .6);
    }
    ctx.save(); ctx.globalAlpha = this.alpha;
    const f = this.flash;
    if (this.kind === 'carp') drawCarpGuardian(ctx, this, t);
    else if (this.kind === 'kite') drawKiteGuardian(ctx, this, t);
    else if (this.kind === 'lion') drawLionGuardian(ctx, this, t);
    else drawWolfGuardian(ctx, this, t);
    if (f > 0) { const [hx, hy, hr] = this.hitCircle(); ctx.fillStyle = `rgba(255,240,220,${f * .7})`; ctx.beginPath(); ctx.arc(hx, hy, hr * 1.3, 0, TAU); ctx.fill(); }
    ctx.restore();
    // the phrase it sings
    if (this.call) {
      const c = this.call, n = c.seq.length, by = this.headY() - 110;
      if (this.state === 'answer') {
        ctx.fillStyle = 'rgba(244,238,224,.88)'; const bw = n * 34 + 26; ctx.fillRect(this.x - bw / 2, by - 24, bw, 48); ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2; ctx.strokeRect(this.x - bw / 2, by - 24, bw, 48);
        const tl = clamp(c.time / (3 + n * 1.1), 0, 1); ctx.fillStyle = rgba(PAL.vermil, .8); ctx.fillRect(this.x - bw / 2, by + 26, bw * tl, 3);
      }
      for (let i = 0; i < n; i++) {
        const shown = this.state === 'answer' || i < c.shown;
        if (shown) noteBadge(ctx, this.x + (i - (n - 1) / 2) * 34, by, c.seq[i], this.state === 'answer' && i < c.i, 1.1);
        else { ctx.strokeStyle = ink(.4); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(this.x + (i - (n - 1) / 2) * 34, by, 13, 0, TAU); ctx.stroke(); }
      }
    }
  }
  drawHUD(ctx) {
    const x = VW / 2, y = 34;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = BF(24); ctx.fillStyle = ink(.85); ctx.fillText(tr(this.cfg.name) + (this.cfg.title ? (LANG === 'zh' ? ' · ' : ' — ') + tr(this.cfg.title) : ''), x, y);
    for (let i = 0; i < this.maxHp; i++) { const on = i < this.hp; brush(ctx, [[x - 46 + i * 46, y + 26], [x - 22 + i * 46, y + 24]], on ? 6 : 3, on ? rgba(PAL.vermil, .9) : ink(.25), .2, .2); }
    ctx.restore();
  }
}

// ---------- guardian ink paintings ----------
function drawCarpGuardian(ctx, G, t) {
  const pd = G.pond, under = pd && G.state === 'fight' && !G.move && G.y > pd.y + 10;
  const x = G.x, y = G.y, f = G.face || 1;
  if (under) {   // a dark shape beneath the surface
    ctx.save(); ctx.globalAlpha *= .45; ctx.translate(x, pd.y + 22); ctx.scale(f, .45);
    blob(ctx, 0, 0, 70, 26, ink(.85)); brush(ctx, [[-60, 0], [-95, -14 + Math.sin(t * 5) * 6]], 26, ink(.8), .1, .9);
    ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y - 20);
  const ang = G.move ? Math.atan2(Math.cos((G.move.t / G.move.dur) * Math.PI) * -1, 1) * .8 * f : Math.sin(t * 2) * .05;
  ctx.scale(f, 1); ctx.rotate(ang * f);
  const sw = Math.sin(t * 7) * 8;
  // tail fan
  brush(ctx, [[-56, 0], [-86, -26 + sw]], 18, ink(.85), .1, .7); brush(ctx, [[-56, 0], [-88, 24 + sw]], 18, ink(.85), .1, .7);
  // body with scale strokes
  ctx.fillStyle = 'rgba(236,228,212,.98)'; ctx.strokeStyle = ink(.9); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.quadraticCurveTo(-10, -40, 54, -6); ctx.quadraticCurveTo(62, 0, 54, 8); ctx.quadraticCurveTo(-10, 38, -58, 0); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 5; i++) for (let j = -1; j <= 1; j++) { ctx.strokeStyle = ink(.45); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-30 + i * 14, j * 10, 7, -1.2, 1.2); ctx.stroke(); }
  brush(ctx, [[-20, -24], [0, -42], [22, -22]], 12, ink(.85), .1, .8);   // dorsal fin
  brush(ctx, [[10, 16], [0, 34]], 9, ink(.7), .1, .8);
  blob(ctx, 40, -8, 5, 5, 'rgba(250,244,230,1)'); blob(ctx, 41, -8, 2.4, 2.6, ink(.95));
  brush(ctx, [[54, 4], [74, 14 + Math.sin(t * 3) * 6], [84, 30]], 3, ink(.8), .1, .9);   // barbels
  brush(ctx, [[54, 2], [76, -6 + Math.sin(t * 3 + 1) * 6], [90, 4]], 3, ink(.8), .1, .9);
  ctx.restore();
}

function drawKiteGuardian(ctx, G, t) {
  const x = G.x, y = G.y, f = G.face || 1, flap = G.state === 'fight' ? Math.sin(t * 6) : Math.sin(t * 2) * .3;
  // the broken kite string trailing behind
  ctx.strokeStyle = 'rgba(60,56,50,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 20);
  for (let i = 1; i < 8; i++) ctx.lineTo(x - f * i * 22 + Math.sin(t * 3 + i) * 8, y + 20 + i * 18);
  ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  if (G.state !== 'fight' && G.state !== 'recover') ctx.rotate(.6);
  // paper-and-bamboo wings
  for (const s of [-1, 1]) {
    ctx.fillStyle = s < 0 ? 'rgba(220,212,196,.95)' : 'rgba(240,234,220,.98)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-40, -50 * s - flap * 20, -110, -30 * s - flap * 26); ctx.quadraticCurveTo(-70, -8 * s, -6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink(.35); ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-30 * k, -16 * s * k / 3 - flap * 8 * k / 3); ctx.stroke(); }
  }
  // body
  blob(ctx, 10, 0, 32, 13, ink(.92));
  blob(ctx, 40, -6, 13, 11, ink(.94));
  ctx.fillStyle = 'rgba(200,170,90,1)'; ctx.beginPath(); ctx.moveTo(50, -8); ctx.lineTo(68, -2); ctx.lineTo(50, 0); ctx.closePath(); ctx.fill();
  blob(ctx, 44, -9, 3, 3.2, rgba(PAL.vermil, .95));
  brush(ctx, [[-20, 2], [-56, 14], [-70, 28]], 14, ink(.85), .1, .8);
  ctx.restore();
}

function drawLionGuardian(ctx, G, t) {
  const x = G.x, y = G.y, f = G.face || 1, charging = G.move && G.move.kind === 'charge', stunned = G.state !== 'fight' && G.state !== 'recover';
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  if (stunned) ctx.rotate(-.08);
  const step = charging ? Math.sin(t * 22) * 6 : Math.sin(t * 5) * 2;
  const stone = 'rgba(150,146,136,1)', dark = 'rgba(110,106,98,1)';
  // legs
  for (const lx of [-34, -14, 18, 36]) { ctx.fillStyle = dark; ctx.fillRect(lx - 7, -26 + (lx % 2 ? step : -step) * .3, 14, 26); }
  // body
  ctx.fillStyle = stone; ctx.strokeStyle = ink(.85); ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-50, -26); ctx.quadraticCurveTo(-56, -70, -10, -66); ctx.lineTo(30, -62); ctx.quadraticCurveTo(56, -56, 50, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  // curly mane (swirl strokes)
  for (let i = 0; i < 7; i++) { const a = -2.4 + i * .5, mx = 34 + Math.cos(a) * 26, my = -76 + Math.sin(a) * 24; blob(ctx, mx, my, 12, 12, dark); ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(mx, my, 7, 0, 4.5); ctx.stroke(); }
  // head
  ctx.fillStyle = stone; ctx.strokeStyle = ink(.85); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(44, -78, 22, 0, TAU); ctx.fill(); ctx.stroke();
  blob(ctx, 52, -84, 4, 4, stunned ? ink(.6) : 'rgba(250,236,200,1)'); blob(ctx, 53, -84, 2, 2, ink(.95));
  ctx.fillStyle = dark; ctx.fillRect(48, -70, 20, 7);   // jaw
  // carved ball under the paw
  ctx.fillStyle = 'rgba(130,126,118,1)'; ctx.beginPath(); ctx.arc(-46, -12, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2; ctx.stroke();
  // tail swirl
  brush(ctx, [[-50, -48], [-70, -62], [-64, -82]], 10, dark, .1, .8);
  // cracks once struck
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.5;
  for (let k = 0; k < 3 - G.hp; k++) { ctx.beginPath(); ctx.moveTo(-20 + k * 22, -64); ctx.lineTo(-14 + k * 22, -48); ctx.lineTo(-22 + k * 22, -34); ctx.stroke(); }
  ctx.restore();
  if (G.move && G.move.kind === 'windup') { ctx.strokeStyle = rgba(PAL.vermil, .7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + f * 70, y - 40); ctx.lineTo(x + f * 120, y - 40); ctx.lineTo(x + f * 108, y - 50); ctx.stroke(); }
}

function drawWolfGuardian(ctx, G, t) {
  const x = G.x, y = G.y, f = G.face || 1, seen = G.state !== 'fight' && G.state !== 'recover';
  const W = G.g.world, lit = seen || W.moonT > 0;
  ctx.save();
  ctx.globalAlpha *= lit ? 1 : .22;
  ctx.translate(x, y); ctx.scale(f, 1);
  const run = G.move ? Math.sin(t * 18) * 6 : Math.sin(t * 6) * 2;
  const fur = lit ? 'rgba(236,238,244,.98)' : 'rgba(200,206,220,.9)';
  for (const lx of [-30, -14, 18, 32]) brush(ctx, [[lx, -30], [lx + (lx % 2 ? run : -run) * .5, -2]], 7, ink(.8), .1, .2);
  ctx.fillStyle = fur; ctx.strokeStyle = ink(.85); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-44, -30); ctx.quadraticCurveTo(-40, -62, 0, -58); ctx.quadraticCurveTo(30, -60, 40, -44); ctx.quadraticCurveTo(30, -24, -40, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
  brush(ctx, [[-44, -36], [-72, -44 + run], [-84, -30]], 14, fur, .1, .8);
  ctx.beginPath(); ctx.moveTo(30, -50); ctx.lineTo(46, -74); ctx.lineTo(52, -56); ctx.lineTo(74, -46); ctx.lineTo(48, -36); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink(.9); ctx.beginPath(); ctx.moveTo(46, -74); ctx.lineTo(50, -64); ctx.lineTo(42, -66); ctx.closePath(); ctx.fill();
  ctx.restore();
  // eyes always glow a little
  const ex = x + f * 58, ey = y - 52;
  const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, 18); g.addColorStop(0, 'rgba(190,220,255,.9)'); g.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = g; ctx.fillRect(ex - 18, ey - 18, 36, 36);
  blob(ctx, ex, ey, 3, 2, 'rgba(240,250,255,1)');
  if (!lit) for (let i = 0; i < 4; i++) blob(ctx, x - f * (20 + i * 26), y - 2, 5, 2, 'rgba(160,170,200,.35)');   // tracks in the snow
}
