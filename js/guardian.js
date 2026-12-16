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

// Between calls each guardian is dangerous in its own way. Every attack has a learnable telegraph:
// a pose, a sound cue and a fixed wind-up time, and every one can be avoided by moving, jumping or
// gliding alone (the qin sweep, the downward strike and the note-skills are extra answers, never
// the only answer). After the first strike the fight turns: a staged pause, a roar with the camera
// on the guardian, and the arena or its rules change for the second half.
const ATK_WIND = {   // wind-up (telegraph) seconds, phase 1 / phase 2 — kept here so they can be tuned in one place
  spit: [.85, .75], geyser: [1.0, .9], lash: [.9, .8], feathers: [.75, .65],
  pounce: [.75, .6], ball: [.6, .55], howl: [1.0, .9], stalk: [.5, .45],
};
const sfxT = dt => (SND.ctx ? SND.ctx.currentTime : 0) + dt;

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
    // M1 combat: phase, telegraphed attacks and their hazards
    this.phase = 1; this.p2k = 0; this.atk = null; this.lastAtk = null; this.staggers = 0;
    this.shots = []; this.geysers = []; this.lines = []; this.ball = null; this.prints = [];
    this.wind = null; this.envT = 0; this.alphaMul = 1; this.pose = null;
  }
  get W() { return this.g.world; }
  get P() { return this.g.player; }
  wd(id) { return ATK_WIND[id][this.phase - 1]; }
  start() {
    const W = this.W, d = this.def;
    W.walls = [{ x: d.x0 - 40, y: -600, w: 40, h: 1600 }, { x: d.x1, y: -600, w: 40, h: 1600 }];
    if (this.kind === 'carp') { this.pond = W.waters[d.pond]; this.x = this.pond.x + this.pond.w * .7; this.y = this.pond.y + 40; }
    if (this.kind === 'kite') { this.y = this.floor - 330; }
    this.g.say('g_' + this.kind + '_intro', () => { this.state = 'fight'; this.st = 0; SND.music?.setStage(1); });
  }
  // ---- helpers ----
  floorAt(x) {
    if (this.pond && x > this.pond.x && x < this.pond.x + this.pond.w) return this.pond.y;
    return this.floor;
  }
  onBank(x) { const pd = this.pond; return !pd || x < pd.x - 24 || x > pd.x + pd.w + 24; }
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
  // weighted pick; the new attacks never come twice in a row
  pick(table) {
    const ok = table.filter(([id]) => !(id === this.lastAtk && ATK_WIND[id]));
    let r = Math.random() * ok.reduce((s, [, w]) => s + w, 0);
    for (const [id, w] of ok) if ((r -= w) <= 0) return (this.lastAtk = id);
    return (this.lastAtk = ok[0][0]);
  }
  clearHazards() {
    this.drops.length = 0; this.waves.length = 0; this.shots.length = 0; this.geysers.length = 0; this.lines.length = 0; this.prints.length = 0;
    if (this.ball) { this.g.fx.burst(this.ball.x, this.ball.y, false, 10, [110, 104, 96]); this.ball = null; }
    this.atk = null; this.pose = null; this.alphaMul = 1;
  }
  // ---- main update ----
  update(dt) {
    const g = this.g, P = this.P;
    this.t += dt; this.st += dt; this.alpha = Math.min(1, this.alpha + dt * .8); this.flash = Math.max(0, this.flash - dt * 2.5);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    if (this.phase === 2 && !this.done) this.p2k = Math.min(1, this.p2k + dt * .7);
    if (this.state === 'intro' || this.state === 'talk' || this.done) { this.idle(dt); return; }
    if (this.state === 'phase') { this.transition(dt); return; }
    if (this.phase === 2) this.environment(dt);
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
        // half-way: what it remembers, then the fight turns
        else if (this.phase === 1) { this.midSaid = true; this.state = 'talk'; g.say('g_' + this.kind + '_mid', () => this.beginPhase2()); }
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
    SND.music?.listen(true);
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
    SND.music?.listen(false); if (this.phase === 2 && this.hp === 1) SND.music?.setStage(3);   // last stand
    const [hx, hy] = this.hitCircle();
    g.fx.burst(hx, hy, g.world.bloom > .5, 40); g.fx.ring(hx, hy, 220, [200, 60, 40], 1.2, 4);
  }
  miss() {
    const g = this.g; SND.fail(); this.call = null;
    SND.music?.listen(false);
    g.toast(tr(STR.gMiss));
    this.recover(); this.atkT = .6;
  }
  defeat() {
    const g = this.g; this.done = true; this.state = 'talk';
    SND.music?.resolve();
    if (this.kind === 'lion') setTimeout(() => SND.bell(noteFreq('C3'), { vel: .22, decay: 8 }), 600);   // the 108th strike
    this.W.enemies.forEach(e => { if (e.guard && !e.dead && e.dying <= 0) g.purify(e); });
    this.clearHazards(); this.wind = null;
    g.say('g_' + this.kind + '_end', () => g.guardianDone(this));
  }
  // ---- the phase change: pause → roar (camera on the guardian) → the arena changes ----
  beginPhase2() {
    const P = this.P;
    this.phase = 2; this.state = 'phase'; this.st = 0; this.roared = false; this.afterStun();
    this.clearHazards(); this.move = null; this.hazard = false;
    this.W.enemies.forEach(e => { if (e.guard && !e.dead && e.dying <= 0) this.g.purify(e); });
    P.inv = Math.max(P.inv, 3);   // nothing can touch her during the show
    SND.tone(48, { dur: 1.6, vel: .22, f1: 70, att: .6 }); SND.music?.setStage(2);   // the phase stinger lands with the roar
    if (this.kind === 'kite') this.tx0 = this.x;
  }
  transition(dt) {
    const g = this.g, P = this.P, s = this.st, k = this.kind, d = this.def;
    this.hazard = false; P.inv = Math.max(P.inv, .3);
    // 0 – .7: the pause — it gathers itself
    if (k === 'carp') { const pd = this.pond; this.x += ((pd.x + pd.w / 2) - this.x) * Math.min(1, dt * 3); this.y = pd.y + 40 - Math.sin(clamp((s - .4) / 1.6, 0, 1) * Math.PI) * 260; this.face = P.x < this.x ? -1 : 1; }
    if (k === 'kite') { this.x += ((d.x0 + d.x1) / 2 - this.x) * Math.min(1, dt * 2); this.y += (this.floor - 420 - this.y) * Math.min(1, dt * 2); }
    if (k === 'lion' || k === 'wolf') { this.y = this.floor; this.face = Math.sign(P.x - this.x) || 1; }
    this.pose = { kind: 'roar', k: clamp((s - .5) / .4, 0, 1) * (1 - clamp((s - 2.0) / .5, 0, 1)) };
    // .75: the roar
    if (s > .75 && !this.roared) {
      this.roared = true; g.shake = 18; g.hitStop = Math.max(g.hitStop || 0, .12);
      const [hx, hy] = this.hitCircle();
      for (let r = 0; r < 3; r++) g.fx.ring(hx, hy, 220 + r * 160, r === 1 ? [200, 60, 40] : null, 1 + r * .3, 5 - r);
      g.fx.burst(hx, hy, false, 30, [24, 21, 19]);
      // the roar shoves her back a step, but never hurts
      P.vx = Math.sign(P.x - this.x || 1) * 420; P.vy = Math.min(P.vy, -200); P.onGround = false; P.ground = null;
      SND.boom();
      if (k === 'carp') { SND.noiseHit({ f0: 900, f1: 120, dur: 1.4, vel: .35 }); g.fx.burst(this.x, this.pond.y, true, 30, [70, 110, 130]); }
      if (k === 'kite') { SND.tone(1300, { dur: 1.1, vel: .12, f1: 380, type: 'sawtooth' }); SND.noiseHit({ f0: 600, f1: 3200, dur: 1.2, vel: .25 }); }
      if (k === 'lion') { SND.bell(noteFreq('C3'), { vel: .3, decay: 7 }); this.g.fx.dust(this.x, this.floor, 20); }
      if (k === 'wolf') { SND.tone(330, { dur: 2.2, vel: .16, f1: 520, type: 'triangle', att: .3 }); SND.tone(495, { t: sfxT(.05), dur: 2.0, vel: .08, f1: 700, type: 'triangle', att: .4 }); }
    }
    if (k === 'kite' && this.roared && s < 1.4 && Math.random() < dt * 30) g.fx.windGust(this.x + rr(Math.random, -300, 300), this.y + 200);
    if (s > 2.6) { this.state = 'fight'; this.st = 0; this.atkT = 1.4; this.pose = null; if (k === 'carp') this.y = this.pond.y + 40; }
  }
  // the camera leans toward the guardian during the transition (read by game.updateCam)
  camFocus() {
    if (this.state !== 'phase') return null;
    const s = this.st, k = clamp(s / .5, 0, 1) * (1 - clamp((s - 2.0) / .6, 0, 1)) * .6;
    const [hx, hy] = this.hitCircle();
    return [hx, hy, k];
  }
  // the second half: each arena changes its rules
  environment(dt) {
    const g = this.g, P = this.P, d = this.def, k = this.kind, live = this.state === 'fight' || this.state === 'recover';
    this.envT += dt;
    if (k === 'carp') {
      // 不信: the pond turns black and it rains ink
      if (live && this.envT > 1.9 && !this.atk && !this.move && !this.drops.length) {
        this.envT = 0; const x = clamp(P.x + rr(Math.random, -40, 40), d.x0 + 40, d.x1 - 40);
        this.drops.push({ x, y: g.cam.y - 30, vy: 0, t: 0, warn: .95 });
      }
    } else if (k === 'kite') {
      // 不甘: the wind turns against her, and keeps turning
      if (!this.wind) this.wind = { dir: P.x < (d.x0 + d.x1) / 2 ? -1 : 1, t: 0, flip: 5.5, warn: false, k: 0 };
      const w = this.wind; w.t += dt; w.k = Math.min(1, w.k + dt * .8);
      if (!w.warn && w.t > w.flip - 1.2) { w.warn = true; SND.noiseHit({ f0: 2400, f1: 500, dur: 1.1, vel: .14, att: .5 }); }
      if (w.t > w.flip) { w.dir *= -1; w.t = 0; w.warn = false; w.k = 0; w.flip = rr(Math.random, 5, 6.5); }
      const fade = w.warn ? clamp((w.flip - w.t) / 1.2, 0, 1) : 1, push = w.dir * (P.onGround ? 70 : 125) * w.k * fade;
      if (this.state !== 'answer' && this.state !== 'call') P.x = clamp(P.x + push * dt, d.x0 + 14, d.x1 - 14);
    } else if (k === 'lion') {
      // 不舍: the bell starts counting; every strike shakes debris from the eaves
      if (live && this.envT > 4.6 && !this.atk && !(this.move && this.move.kind === 'charge')) {
        this.envT = 0; SND.bell(noteFreq('G2'), { vel: .16, decay: 5 }); g.shake = Math.max(g.shake, 4);
        this.rain(2, 240, 1.0);
      }
    } else if (k === 'wolf') {
      // 不醒: the moon goes out — only a circle of light around her, and the snow thickens
      // (drawn in drawEnv; the rule change is the dark itself and that crows no longer come)
    }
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
  stun() {
    this.state = 'stun'; this.st = 0; this.hazard = false; this.hintT = 0; this.atk = null; this.pose = null; this.alphaMul = 1; this.prints.length = 0; this.lines.length = 0;
    if (this.kind === 'wolf') this.y = this.floor;
    this.geysers.length = 0;
    if (this.ball) { this.g.fx.burst(this.ball.x, this.ball.y, false, 14, [110, 104, 96]); this.ball = null; }
    this.g.fx.ring(this.x, this.headY(), 140, [240, 220, 170], 1, 3); SND.harmonic(noteFreq('E5'), { vel: .14, decay: 2 });
  }
  // its own ink (or stone) batted back into it: a stagger; twice in one guarded stretch exposes it
  stagger(x, y) {
    const g = this.g;
    this.flash = 1; g.hitStop = Math.max(g.hitStop || 0, .08); g.shake = Math.max(g.shake, 7); SND.qinThud(); SND.impact(3, false);
    g.fx.slash(x, y, -.6, 110, [190, 160, 110], 3); g.fx.burst(x, y, false, 14, [24, 21, 19]);
    if (this.state !== 'fight' && this.state !== 'recover') return;
    if (this.t - (this.stagAt || -9) < .7) return;   // a whole fan batted back in one swing counts once
    this.stagAt = this.t; this.staggers++; this.atk = null; this.pose = null; this.alphaMul = 1; this.lines.length = 0; this.prints.length = 0;
    if (this.staggers >= 2) {
      this.staggers = 0; this.move = null;
      if (this.kind === 'kite') { this.vy = 0; this.falling = true; }
      this.stun();
    } else { this.atkT = Math.max(this.atkT, 1.8); if (this.kind === 'kite') this.move = null; }
  }
  headY() { return this.kind === 'kite' ? this.y : this.kind === 'carp' ? this.y - 30 : this.y - 60; }
  hitCircle() {
    if (this.kind === 'carp') return [this.x, this.y - 18, 44];
    if (this.kind === 'kite') return [this.x, this.y, 52];
    if (this.kind === 'lion') return [this.x, this.y - 44, 46];
    return [this.x, this.y - 34, 38];
  }
  // ---- the qin sweep (game.qinStrike): bat back ink, feathers, shards and the stone ball; pogo off hazards ----
  parry(inBox, f, down) {
    if (this.done || this.state === 'intro' || this.state === 'talk') return 0;
    const g = this.g; let hits = 0;
    const [hx, hy] = this.hitCircle();
    for (const s of this.shots) {
      if (s.mine || s.dead || !inBox(s.x, s.y, s.r)) continue;
      hits++;
      if (down) { s.dead = true; g.fx.splat(s.x, s.y, 6, f); continue; }   // swatted to the ground
      s.mine = true; s.life = 2.2;
      const dx = hx - s.x, dy = hy - s.y;
      if ((dx * f) > 0) {   // facing it: sent straight back along a lob that lands on the guardian
        const T = clamp(Math.hypot(dx, dy) / 900, .22, .8); s.g = s.g || 0;
        s.vx = dx / T; s.vy = (dy - .5 * s.g * T * T) / T;
      } else { s.vx = f * 700; s.vy = -240; }
      g.fx.slash(s.x, s.y, Math.atan2(s.vy, s.vx), 56, [190, 160, 110], 1); SND.impact(2, false);
    }
    const b = this.ball;
    if (b && inBox(b.x, b.y, b.r)) {
      hits++;
      if (!down) { b.vx = f * Math.max(560, Math.abs(b.vx) * 1.3); b.mine = true; b.bounces = Math.min(b.bounces, 1); g.fx.slash(b.x, b.y, f > 0 ? 0 : Math.PI, 70, [190, 160, 110], 2); SND.impact(1, false); }
    }
    // a downward strike on a dangerous body rebounds her (it does not hurt the guardian)
    if (down && this.hazard && this.state !== 'stun') { const [cx, cy, cr] = this.hitCircle(); if (inBox(cx, cy, cr * .75)) { hits++; this.flash = Math.max(this.flash, .35); } }
    if (down) for (const q of this.geysers) if (q.t > q.warn && q.t < q.warn + q.act && inBox(q.x, this.floor - q.h, 30)) hits++;
    return hits;
  }
  // ---- per-guardian behaviour while guarded ----
  behave(dt) {
    const P = this.P, d = this.def, k = this.kind;
    const pace = this.hp === 3 ? 1 : this.hp === 2 ? .82 : .68;
    if (this.atk) { this.runAtk(dt); return; }
    if (this.ball) this.atkT = Math.max(this.atkT, .4);   // one rolling ball at a time, nothing else on top of it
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
          const a = this.pick([['leap', 4], ['rain', 2], ['wisp', 1.5], ['spit', 3], ['geyser', 3]]);
          if (a === 'leap') {   // leap across toward A-Yin
            const x1 = clamp(P.x + rr(Math.random, -60, 60), d.x0 + 60, d.x1 - 60);
            this.move = { t: 0, dur: 1.5, x0: this.x, x1: x1 > this.x ? Math.min(pd.x + pd.w - 40, this.x + 420) : Math.max(pd.x + 40, this.x - 420), y0: this.y, h: 330, big: this.hp < 3 || this.phase === 2 || Math.random() < .5 };
            SND.noiseHit({ f0: 300, f1: 1400, dur: .5, vel: .2 });
          } else if (a === 'rain') this.rain(3, 120);
          else if (a === 'wisp') this.spawnMinion('wisp');
          else this.beginAtk(a);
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
          const a = this.pick([['swoop', 4], ['rain', 2], ['crow', 1.2], ['lash', 3], ['feathers', 3]]);
          if (a === 'swoop') { const dir = P.x > this.x ? 1 : -1; this.move = { t: 0, dur: this.phase === 2 ? 1.2 : 1.4, x0: this.x, x1: clamp(this.x + dir * 620, d.x0 + 80, d.x1 - 80), y0: this.y, dip: (this.floor - 40) - this.y }; SND.noiseHit({ f0: 800, f1: 3000, dur: .6, vel: .2 }); }
          else if (a === 'rain') this.rain(4, 110, .7);
          else if (a === 'crow') this.spawnMinion('crow');
          else this.beginAtk(a);
        }
      }
    } else if (k === 'lion') {
      this.y = this.floor;
      if (this.move && this.move.kind === 'windup') {
        this.move.t += dt; this.hazard = true; this.x += Math.sin(this.t * 60) * .8;
        if (this.move.t > .75) this.move = { kind: 'charge', dir: this.move.dir, t: 0 };
      } else if (this.move && this.move.kind === 'charge') {
        const m = this.move; m.t += dt; this.hazard = true;
        const nx = this.x + m.dir * (this.phase === 2 ? 720 : 640) * dt;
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
          const a = this.pick([['charge', 5], ['waves', 2], ['rain', 1], ['pounce', 3], ['ball', 2.5]]);
          if (a === 'charge') { this.move = { kind: 'windup', dir, t: 0 }; SND.tone(70, { dur: .7, vel: .3, f1: 50 }); }
          else if (a === 'waves') { this.wave(this.x, -1); this.wave(this.x, 1); }
          else if (a === 'rain') this.rain(3, 140);
          else this.beginAtk(a);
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
          const a = this.pick([['leap', 4], ['rain', 2], ['crow', this.phase === 2 ? 0 : 1.2], ['howl', 3], ['stalk', 3]]);
          if (a === 'leap') { this.move = { t: 0, dur: .9, x0: this.x, x1: clamp(P.x + this.face * 60, d.x0 + 60, d.x1 - 60) }; SND.noiseHit({ f0: 300, f1: 900, dur: .4, vel: .2 }); }
          else if (a === 'rain') { this.rain(4, 100, .75); SND.tone(380, { dur: 1.4, vel: .12, f1: 520, type: 'triangle' }); }
          else if (a === 'crow') this.spawnMinion('crow');
          else this.beginAtk(a);
        }
      }
    }
  }
  // ---- the eight new attacks: telegraph (pose + sound + fixed wind-up) → action → recovery ----
  beginAtk(id) {
    const P = this.P, d = this.def, a = { id, t: 0, wind: this.wd(id), n: 0 };
    this.atk = a; this.hazard = false;
    if (id === 'spit') {          // 吐墨 Ink Volley: surfaces at the near edge, cheeks swell, three bubbling notes rise
      const pd = this.pond; a.x0 = this.x; a.x1 = P.x < pd.x + pd.w / 2 ? pd.x + 90 : pd.x + pd.w - 90;
      [0, .17, .34].forEach((dt, i) => SND.pluck(noteFreq(['A2', 'C3', 'E3'][i]), { t: sfxT(dt), vel: .35, slide: .05 }));
      SND.noiseHit({ f0: 300, f1: 900, dur: .7, vel: .08, type: 'lowpass' });
    } else if (id === 'geyser') { // 水柱 Geysers: ink bubbles up through the bank where it will burst
      a.sets = 0; this.geyserSet(0);
    } else if (id === 'lash') {   // 断线鞭 String Lash: the broken strings go taut along the lines they will strike
      this.lashSet(0, P.x, [-210, 0, 210]);
    } else if (id === 'feathers') { // 怒羽 Wrath Feathers: wings flare back with a rising gust
      SND.noiseHit({ f0: 400, f1: 2600, dur: a.wind + .1, vel: .16, att: a.wind * .8 });
    } else if (id === 'pounce') { // 扑击 Pounce: crouches, scrapes stone, a mark where she stands
      a.tx = clamp(P.x, d.x0 + 60, d.x1 - 60); a.hops = this.phase === 2 ? 2 : 1;
      SND.noiseHit({ f0: 260, f1: 120, dur: a.wind, vel: .14, type: 'lowpass', att: .1 }); SND.tone(82, { dur: a.wind, vel: .2, f1: 62 });
    } else if (id === 'ball') {   // 滚绣球 Rolling Ball: raises a paw over the carved ball
      this.face = Math.sign(P.x - this.x) || 1;
      SND.noiseHit({ f0: 140, f1: 220, dur: a.wind, vel: .14, type: 'lowpass', att: .15 });
    } else if (id === 'howl') {   // 寒嚎 Frost Howl: sits, lifts its head and howls; the lanes the shards will fly along frost over
      this.face = Math.sign(P.x - this.x) || 1; a.dir = this.face;
      a.lanes = this.phase === 2 ? [0, 1, 0] : [0, 1];
      SND.tone(300, { dur: a.wind + .3, vel: .14, f1: 560, type: 'triangle', att: .15 });
    } else if (id === 'stalk') {  // 雪隐 Snow Stalk: vanishes; only its tracks come toward her, then the snow heaves
      a.px = this.x; a.left = this.phase === 2 ? 2 : 1; a.stepT = 0; a.mound = null;
      SND.noiseHit({ f0: 1800, f1: 600, dur: .5, vel: .08 });
    }
  }
  geyserSet(i) {
    const P = this.P, d = this.def, a = this.atk, xs = [];
    for (const o of [-180, 0, 180]) { const x = clamp(P.x + o, d.x0 + 30, d.x1 - 30); if (this.onBank(x)) xs.push(x); }
    for (const x of xs) this.geysers.push({ x, t: 0, warn: a.wind, act: .55, h: 0 });
    SND.noiseHit({ f0: 180, f1: 420, dur: a.wind, vel: .14, type: 'lowpass', att: .3 });
    a.sets = i + 1;
  }
  lashSet(i, cx, offs) {
    const d = this.def, warn = i ? .9 : this.wd('lash');
    for (const o of offs) this.lines.push({ tx: clamp(cx + o, d.x0 + 20, d.x1 - 20), t: 0, warn, act: .22 });
    SND.tone(320, { dur: warn, vel: .1, f1: 1100, type: 'triangle', att: warn * .7 });
  }
  runAtk(dt) {
    const g = this.g, P = this.P, d = this.def, a = this.atk, k = this.kind;
    a.t += dt;
    const w = a.wind, u = clamp(a.t / w, 0, 1);
    this.pose = { kind: a.id, k: u, t: a.t };
    if (a.id === 'spit') {
      const pd = this.pond;
      this.x = lerp(a.x0, a.x1, Math.min(1, a.t / (w * .6))); this.face = Math.sign(P.x - this.x) || 1;
      this.y = lerp(pd.y + 40, pd.y - 4, Math.min(1, a.t / (w * .5)));
      this.hazard = false;
      const vol = this.phase === 2 ? [[-130, 0, 130], [-130, 0, 130]] : [[-130, 0, 130]], gap = 1.3;   // phase 2: a second volley once the first has landed
      if (a.n < vol.length && a.t >= w + a.n * gap) {
        const offs = vol[a.n++]; SND.noiseHit({ f0: 500, f1: 160, dur: .25, vel: .16, type: 'lowpass' });
        for (const o of offs) {
          const sx = this.x + this.face * 50, sy = this.y - 26, tx = clamp(P.x + o, d.x0 + 20, d.x1 - 20), ty = this.floorAt(tx) - 4;   // lands where it was aimed: the gaps between blobs are safe
          const T = clamp(Math.abs(tx - sx) / 280, 1.15, 1.4), gr = 900;   // high, slow lobs that drop steeply onto their marks
          this.shots.push({ kind: 'ink', tx, x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy - .5 * gr * T * T) / T, g: gr, r: 9, life: 3 });
        }
      }
      if (a.t > w + (vol.length - 1) * gap + 1.0) { this.atk = null; this.pose = null; this.atkT = 2.2; }
    } else if (a.id === 'geyser') {
      const pd = this.pond; this.y = pd.y + 40; this.x += (clamp(P.x, pd.x + 60, pd.x + pd.w - 60) - this.x) * dt * .5;
      if (this.phase === 2 && a.sets === 1 && a.t > w + .3) this.geyserSet(1);
      if (a.t > (this.phase === 2 ? w + .3 : 0) + w + .7) { this.atk = null; this.pose = null; this.atkT = 1.8; }
    } else if (a.id === 'lash') {
      this.x += Math.sin(this.t * 40) * .6; this.y += (this.floor - 340 - this.y) * Math.min(1, dt * 3);
      if (this.phase === 2 && !a.second && a.t >= w) { a.second = true; const c = a.cx ?? P.x; this.lashSet(1, this.lines.length ? this.lines[1].tx : c, [-315, -105, 105, 315]); }
      if (!this.lines.length && a.t > w) { this.atk = null; this.pose = null; this.atkT = 1.6; }
    } else if (a.id === 'feathers') {
      this.y += (this.floor - 370 - this.y) * Math.min(1, dt * 2.5); this.face = Math.sign(P.x - this.x) || 1;
      const fans = this.phase === 2 ? 2 : 1;
      if (a.n < fans && a.t >= w + a.n * .45) {
        const n = a.n++, ang = Math.atan2(P.y - 24 - this.y, P.x - this.x), spread = .17;
        for (let j = -2; j <= 2; j++) {
          const th = ang + (j + (n ? .5 : 0)) * spread;
          this.shots.push({ kind: 'feather', x: this.x + Math.cos(th) * 40, y: this.y + Math.sin(th) * 40, vx: Math.cos(th) * 500, vy: Math.sin(th) * 500, g: 0, r: 7, life: 2.6 });
        }
        SND.noiseHit({ f0: 2600, f1: 700, dur: .35, vel: .2 }); g.fx.windGust(this.x, this.y + 40);
      }
      if (a.t > w + fans * .45 + .4) { this.atk = null; this.pose = null; this.atkT = 1.8; }
    } else if (a.id === 'pounce') {
      this.y = this.floor;
      if (a.t < w) { this.hazard = true; this.face = Math.sign(a.tx - this.x) || this.face; this.x += Math.sin(this.t * 50) * .6; }
      else {
        if (!a.jump) { a.jump = { x0: this.x, t: 0, dur: .7 }; SND.noiseHit({ f0: 200, f1: 900, dur: .4, vel: .2 }); }
        const j = a.jump; j.t += dt; const v = Math.min(1, j.t / j.dur);
        this.x = lerp(j.x0, a.tx, v); this.y = this.floor - Math.sin(v * Math.PI) * 220; this.hazard = true;
        if (v >= 1) {
          this.y = this.floor; g.shake = Math.max(g.shake, 10); g.fx.dust(this.x, this.floor, 14); SND.noiseHit({ f0: 200, f1: 50, dur: .5, vel: .3, type: 'lowpass' });
          if (--a.hops > 0) { a.t = w - .6; a.wind = w; a.jump = null; a.tx = clamp(P.x, d.x0 + 60, d.x1 - 60); SND.tone(82, { dur: .6, vel: .2, f1: 62 }); }
          else { if (this.phase === 2) { this.wave(this.x, -1, 330); this.wave(this.x, 1, 330); } this.atk = null; this.pose = null; this.atkT = 1.7; }
        }
      }
    } else if (a.id === 'ball') {
      this.y = this.floor; this.hazard = true;
      if (a.t >= w && !this.ball) {
        const sp = this.phase === 2 ? 520 : 430;
        this.ball = { x: this.x + this.face * 66, y: this.floor - 20, vx: this.face * sp, r: 20, rot: 0, bounces: 0, life: 6, mine: false };
        SND.noiseHit({ f0: 120, f1: 60, dur: .6, vel: .3, type: 'lowpass' }); g.shake = Math.max(g.shake, 5);
      }
      if (a.t > w + .4) { this.atk = null; this.pose = null; this.atkT = 2.2; }
    } else if (a.id === 'howl') {
      this.y = this.floor; this.hazard = false;
      if (a.n < a.lanes.length && a.t >= w + a.n * .62) {
        const hi = a.lanes[a.n++], y = this.floor - (hi ? 66 : 14), sx = a.dir > 0 ? d.x0 + 10 : d.x1 - 10;
        for (let j = 0; j < 3; j++) this.shots.push({ kind: 'shard', x: sx - a.dir * j * 52, y, vx: a.dir * 640, vy: 0, g: 0, r: 7, life: 3.2 });
        SND.noiseHit({ f0: 3000, f1: 900, dur: .5, vel: .14 }); SND.tone(hi ? 1320 : 990, { dur: .3, vel: .05, type: 'triangle' });
      }
      if (a.t > w + a.lanes.length * .62 + .3) { this.atk = null; this.pose = null; this.atkT = 1.8; }
    } else if (a.id === 'stalk') {
      this.hazard = false; this.y = this.floor;
      if (a.t < .3) { this.alphaMul = 1 - a.t / .3; return; }
      this.alphaMul = 0;
      if (!a.mound) {
        a.stepT -= dt;
        if (a.stepT <= 0) {
          a.stepT = .17; const dir = Math.sign(P.x - a.px) || 1, nx = clamp(a.px + dir * 58, d.x0 + 40, d.x1 - 40);
          a.px = nx; a.n++; this.prints.push({ x: nx, t: 0, s: a.n % 2 ? 1 : -1 });
          SND.noiseHit({ f0: 1400, f1: 900, dur: .09, vel: .06, q: 2 });
          if (Math.abs(nx - P.x) < 40 || a.n >= (a.left > 1 ? 10 : 9)) { a.mound = { x: nx, t: 0 }; SND.noiseHit({ f0: 120, f1: 240, dur: .5, vel: .2, type: 'lowpass', att: .3 }); }
        }
      } else {
        const m = a.mound; m.t += dt;
        if (m.t < .5) { this.x = m.x; return; }
        // it bursts up out of the snow
        if (!m.up) { m.up = true; this.alphaMul = 1; g.fx.burst(m.x, this.floor - 10, false, 18, [230, 236, 246]); g.shake = Math.max(g.shake, 8); SND.noiseHit({ f0: 900, f1: 200, dur: .4, vel: .25 }); }
        const v = clamp((m.t - .5) / .55, 0, 1);
        this.alphaMul = 1; this.x = m.x; this.y = this.floor - Math.sin(v * Math.PI) * 190; this.hazard = v > 0 && v < .9;
        if (v >= 1) {
          this.y = this.floor; this.prints.length = 0;
          if (--a.left > 0) { a.mound = null; a.n = 4; a.px = this.x; a.stepT = .4; this.alphaMul = 0; a.t = .3; SND.noiseHit({ f0: 1800, f1: 600, dur: .5, vel: .08 }); }
          else { this.atk = null; this.pose = null; this.atkT = 1.6; }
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
    this.atk = null; this.pose = null; this.alphaMul = 1; this.staggers = 0; this.prints.length = 0; this.lines.length = 0; this.geysers.length = 0; this.shots.length = 0; this.ball = null;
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
  updateHazards(dt) {
    const g = this.g, P = this.P, d = this.def, [pcx, pcy] = P.center();
    // shots: carp ink, kite feathers, wolf shards — batted ones fly back at the guardian
    for (const s of this.shots) {
      if (s.dead) continue;
      s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || (s.x < d.x0 - 20 && s.vx <= 0) || (s.x > d.x1 + 20 && s.vx >= 0) || s.y > this.floor + 200) { s.dead = true; continue; }
      if (s.mine) {
        const [hx, hy, hr] = this.hitCircle();
        if (Math.hypot(s.x - hx, s.y - hy) < hr + s.r + 6 && this.alphaMul > .5) { s.dead = true; this.stagger(s.x, s.y); }
        continue;
      }
      if (Math.hypot(s.x - pcx, s.y - pcy) < s.r + 12) { s.dead = true; g.fx.splat(s.x, s.y, 6, Math.sign(s.vx) || 1); g.hurt(s.x - s.vx * .05); continue; }
      if (s.kind !== 'shard' && s.vy > 0 && s.y >= this.floorAt(s.x) - 2) { s.dead = true; g.fx.splat(s.x, s.y - 4, 6, Math.sign(s.vx) || 1, null, this.floorAt(s.x)); SND.drip(); }
    }
    if (this.shots.length && this.shots.some(s => s.dead)) this.shots = this.shots.filter(s => !s.dead);
    // geysers
    for (let i = this.geysers.length - 1; i >= 0; i--) {
      const q = this.geysers[i]; q.t += dt;
      if (q.t >= q.warn && !q.fired) { q.fired = true; SND.noiseHit({ f0: 1800, f1: 400, dur: .5, vel: .2 }); g.fx.burst(q.x, this.floor - 20, false, 10, [24, 21, 19]); }
      if (q.t > q.warn) {
        const v = (q.t - q.warn) / q.act; q.h = 300 * Math.min(1, v * 4) * (v > .75 ? (1 - v) * 4 : 1);
        if (v < .85 && Math.abs(P.x - q.x) < 32 && P.y > this.floor - q.h && P.y - P.h < this.floor) g.hurt(q.x);
      }
      if (q.t > q.warn + q.act) this.geysers.splice(i, 1);
    }
    // string lashes
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const L = this.lines[i]; L.t += dt;
      if (L.t >= L.warn && !L.fired) { L.fired = true; SND.pluck(noteFreq('E2'), { vel: .5, slide: .08 }); SND.noiseHit({ f0: 2000, f1: 300, dur: .2, vel: .2 }); g.shake = Math.max(g.shake, 5); g.fx.dust(L.tx, this.floor, 6); }
      if (L.fired && L.t < L.warn + L.act && segDist(pcx, pcy, this.x, this.y + 20, L.tx, this.floor) < 18) g.hurt(L.tx);
      if (L.t > L.warn + L.act + .15) this.lines.splice(i, 1);
    }
    // the carved stone ball
    const b = this.ball;
    if (b) {
      b.x += b.vx * dt; b.rot += b.vx * dt / b.r; b.life -= dt;
      if (b.x < d.x0 + b.r || b.x > d.x1 - b.r) {
        b.x = clamp(b.x, d.x0 + b.r, d.x1 - b.r); b.vx *= -.92; b.bounces++; b.mine = false; g.shake = Math.max(g.shake, 5); SND.noiseHit({ f0: 220, f1: 70, dur: .35, vel: .22, type: 'lowpass' });
      }
      if (b.mine && this.state !== 'stun' && Math.abs(b.x - this.x) < 56) { this.stagger(b.x, b.y - 10); this.ball = null; g.fx.burst(b.x, b.y, false, 16, [110, 104, 96]); }
      else if (!b.mine && Math.abs(P.x - b.x) < b.r + 9 && P.y > b.y - b.r - 2 && P.y - P.h < b.y + b.r) g.hurt(b.x);
      if (this.ball && (b.bounces >= 2 || b.life <= 0)) { g.fx.burst(b.x, b.y, false, 14, [110, 104, 96]); SND.noiseHit({ f0: 400, f1: 90, dur: .3, vel: .14, type: 'lowpass' }); this.ball = null; }
    }
    for (let i = this.prints.length - 1; i >= 0; i--) { this.prints[i].t += dt; if (this.prints[i].t > 2.4) this.prints.splice(i, 1); }
  }
  // ---- drawing ----
  draw(ctx, t) {
    const cam = this.g.cam, F = this.floor;
    if (this.p2k > 0) this.drawEnv(ctx, t);
    for (const d of this.drops) {
      if (d.t < d.warn) { const k = Math.max(0, d.t) / d.warn, fy = this.floorAt(d.x); ctx.fillStyle = `rgba(24,21,19,${.12 + .25 * k})`; ctx.beginPath(); ctx.ellipse(d.x, fy - 2, 16 + 10 * k, 4, 0, 0, TAU); ctx.fill(); continue; }
      blob(ctx, d.x, d.y, 6, 11, ink(.9)); ctx.strokeStyle = ink(.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x, d.y - 12); ctx.lineTo(d.x, d.y - 40); ctx.stroke();
    }
    for (const w of this.waves) {
      const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([w.x - w.dir * u * 46, F - 4 - Math.sin(u * Math.PI) * 26 * (1 - u * .4)]); }
      brush(ctx, pts, 12, ink(.8), .1, .6);
    }
    this.drawTelegraphs(ctx, t);
    ctx.save(); ctx.globalAlpha = this.alpha * this.alphaMul;
    const f = this.flash;
    if (this.alphaMul > .01) {
      if (this.kind === 'carp') drawCarpGuardian(ctx, this, t);
      else if (this.kind === 'kite') drawKiteGuardian(ctx, this, t);
      else if (this.kind === 'lion') drawLionGuardian(ctx, this, t);
      else drawWolfGuardian(ctx, this, t);
      if (f > 0) { const [hx, hy, hr] = this.hitCircle(); ctx.fillStyle = `rgba(255,240,220,${f * .7})`; ctx.beginPath(); ctx.arc(hx, hy, hr * 1.3, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
    this.drawHazards(ctx, t);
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
  // what the second half looks like
  drawEnv(ctx, t) {
    const cam = this.g.cam, k = this.p2k, d = this.def, P = this.P;
    if (this.kind === 'carp') {
      // low ink clouds over the pond and a darker wash
      ctx.fillStyle = ink(.1 * k); ctx.fillRect(cam.x - 60, cam.y - 60, VW + 120, VH + 120);
      const spr = cloudSprite(); ctx.globalAlpha = .75 * k;
      for (let i = 0; i < 10; i++) { const x = d.x0 - 120 + i * 150 + Math.sin(t * .2 + i) * 30; ctx.drawImage(spr, x - 170, cam.y - 70 + (i % 3) * 22, 340, 150); }
      ctx.globalAlpha = 1;
    } else if (this.kind === 'kite' && this.wind) {
      const w = this.wind, fade = w.warn ? clamp((w.flip - w.t) / 1.2, 0, 1) : 1, a = .35 * k * w.k * fade;
      if (a > .01) {
        ctx.strokeStyle = ink(a); ctx.lineWidth = 1.6;
        for (let i = 0; i < 26; i++) {
          const y = cam.y + 60 + ((i * 97) % (VH - 120)), L = 50 + (i % 5) * 18, sp = 700 + (i % 4) * 160;
          const x = cam.x + ((((i * 211 + t * sp * w.dir) % (VW + 200)) + VW + 200) % (VW + 200)) - 100;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - w.dir * L, y + Math.sin(t * 3 + i) * 3); ctx.stroke();
        }
      }
      if (w.warn) {   // the wind is about to turn: arrows point the new way
        const nd = -w.dir, a2 = .5 + .5 * Math.sin(t * 14);
        for (let i = 0; i < 3; i++) { const x = cam.x + VW / 2 + (i - 1) * 260, y = cam.y + 120; ctx.strokeStyle = rgba(PAL.vermil, .55 * a2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - nd * 30, y); ctx.lineTo(x + nd * 30, y); ctx.lineTo(x + nd * 16, y - 12); ctx.moveTo(x + nd * 30, y); ctx.lineTo(x + nd * 16, y + 12); ctx.stroke(); }
      }
    } else if (this.kind === 'wolf') {
      drawDarkness(ctx, this.g, k * .62);
      ctx.fillStyle = `rgba(236,240,250,${.75 * k})`;
      for (let i = 0; i < 46; i++) { const sp = 260 + (i % 7) * 50, x = cam.x + ((((i * 137 - t * sp) % (VW + 80)) + VW + 80) % (VW + 80)) - 40, y = cam.y + (((i * 71 + t * (90 + (i % 5) * 30)) % VH)); ctx.fillRect(x, y, 2 + (i % 3), 2); }
    } else if (this.kind === 'lion') {
      ctx.fillStyle = `rgba(120,60,30,${.08 * k})`; ctx.fillRect(cam.x - 60, cam.y - 60, VW + 120, VH + 120);
      for (let i = 0; i < 14; i++) { const x = cam.x + ((i * 173 + t * 60) % (VW + 100)), y = cam.y + ((i * 89 + t * (40 + i * 3)) % VH); ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); blob(ctx, 0, 0, 6, 3, `rgba(${150 + i * 4},${70 + i * 3},40,${.6 * k})`); ctx.restore(); }
      // the floor cracks along the arena
      ctx.strokeStyle = ink(.4 * k); ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const x = d.x0 + 90 + i * 190; ctx.beginPath(); ctx.moveTo(x, this.floor); ctx.lineTo(x + 14, this.floor + 10); ctx.lineTo(x + 6, this.floor + 22); ctx.stroke(); }
    }
  }
  // drawn above the darkness so every warning stays readable
  drawTelegraphs(ctx, t) {
    const F = this.floor, a = this.atk;
    for (const q of this.geysers) {
      if (q.t < q.warn) {
        const k = q.t / q.warn, pulse = .5 + .5 * Math.sin(t * (10 + k * 20));
        // a ghost of the column it will become, a bubbling pool of ink, a vermilion bar under it
        ctx.fillStyle = ink(.05 + .1 * k); ctx.fillRect(q.x - 26, F - 300, 52, 300);
        ctx.save(); ctx.setLineDash([6, 8]); ctx.lineDashOffset = t * 50; ctx.strokeStyle = rgba(PAL.vermil, .2 + .4 * k * pulse); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(q.x - 26, F); ctx.lineTo(q.x - 26, F - 300 * k); ctx.moveTo(q.x + 26, F); ctx.lineTo(q.x + 26, F - 300 * k); ctx.stroke(); ctx.restore();
        blob(ctx, q.x, F - 2, 22 + 14 * k, 6 + 3 * k, ink(.45 + .4 * k));
        for (let j = 0; j < 4; j++) { const bx = q.x + Math.sin(t * 7 + j * 2.1) * 16, by = F - 8 - ((t * 70 + j * 17) % (20 + 40 * k)); blob(ctx, bx, by, 3 + k * 3, 3 + k * 3, ink(.4 + .5 * k)); }
        ctx.strokeStyle = rgba(PAL.vermil, .5 + .5 * k * pulse); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(q.x - 30, F + 3); ctx.lineTo(q.x + 30, F + 3); ctx.stroke();
      }
    }
    for (const L of this.lines) {
      const sx = this.x, sy = this.y + 20;
      if (L.t < L.warn) {
        const k = L.t / L.warn, on = Math.sin(t * (12 + k * 30)) > -.2;
        ctx.save(); ctx.setLineDash([8, 7]); ctx.lineDashOffset = -t * 60;
        ctx.strokeStyle = on ? rgba(PAL.vermil, .45 + .5 * k) : ink(.35); ctx.lineWidth = 2 + k * 2.5;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(L.tx, F); ctx.stroke(); ctx.restore();
        blob(ctx, L.tx, F - 1, 14 + 10 * k, 5, rgba(PAL.vermil, .4 + .45 * k));
      } else if (L.t < L.warn + L.act + .15) {
        const v = 1 - (L.t - L.warn) / (L.act + .15);
        brush(ctx, [[sx, sy], [lerp(sx, L.tx, .5) + Math.sin(t * 40) * 6, lerp(sy, F, .5)], [L.tx, F]], 4 + 4 * v, ink(.9 * v), .05, .3);
      }
    }
    if (a && a.id === 'pounce') {
      const tgt = a.jump ? null : a.tx, k = clamp(a.t / a.wind, 0, 1);
      if (tgt != null) {   // where it will land: a shadow that sharpens, a vermilion ring closing in, and its arc
        blob(ctx, tgt, F - 2, 56, 9, ink(.15 + .3 * k)); ctx.strokeStyle = rgba(PAL.vermil, .45 + .5 * k); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(tgt, F - 2, 56 + 40 * (1 - k), 10 + 6 * (1 - k), 0, 0, TAU); ctx.stroke();
        ctx.save(); ctx.setLineDash([5, 9]); ctx.strokeStyle = ink(.25 + .3 * k); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.x, this.y - 60); ctx.quadraticCurveTo((this.x + tgt) / 2, F - 320, tgt, F - 40); ctx.stroke(); ctx.restore();
      }
      else { ctx.fillStyle = ink(.25); ctx.beginPath(); ctx.ellipse(a.tx, F - 1, 50, 7, 0, 0, TAU); ctx.fill(); }
    }
    if (a && a.id === 'howl' && a.t < a.wind + a.lanes.length * .62) {
      const d = this.def;
      for (let i = a.n; i < a.lanes.length; i++) {
        const y = F - (a.lanes[i] ? 66 : 14), k = clamp(a.t / (a.wind + i * .62), 0, 1), on = Math.sin(t * 18 + i) > 0;
        ctx.save(); ctx.setLineDash([4, 10]); ctx.lineDashOffset = a.dir * t * 120;
        ctx.strokeStyle = on ? `rgba(150,190,235,${.35 + .5 * k})` : `rgba(240,246,255,${.3 + .3 * k})`; ctx.lineWidth = 2 + k * 2;
        ctx.beginPath(); ctx.moveTo(d.x0, y); ctx.lineTo(d.x1, y); ctx.stroke(); ctx.restore();
      }
    }
    if (a && a.t < a.wind && this.alphaMul > .5) {
      const k = a.t / a.wind, [hx, hy, hr] = this.hitCircle(), y0 = hy - hr - 34, sh = Math.sin(t * 40) * 2 * k;
      brush(ctx, [[hx + sh, y0 - 26], [hx + sh, y0 - 26 + 22 * Math.min(1, k * 1.3)]], 6, rgba(PAL.vermil, .55 + .45 * k), .1, .6);
      blob(ctx, hx, y0 + 6, 3.5, 3.5, rgba(PAL.vermil, k > .7 ? .95 : .5));
    }
    for (const p of this.prints) {
      const al = Math.min(1, p.t * 6) * (1 - p.t / 2.4);
      for (const [ox, oy, r] of [[0, 0, 8], [-9, -9, 3.6], [0, -12, 3.6], [9, -9, 3.6]]) blob(ctx, p.x + ox, F - 1 + oy * .45 + p.s * 3, r, r * .55, `rgba(40,50,90,${.85 * al})`);
    }
    if (a && a.id === 'stalk' && a.mound && !a.mound.up) {
      const m = a.mound, k = m.t / .5;
      blob(ctx, m.x, F - 2, 34 + 10 * k, 6 + 8 * k, 'rgba(236,240,248,.95)'); ctx.strokeStyle = rgba(PAL.vermil, .4 + .5 * k); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(m.x, F - 2, 54, 10, 0, 0, TAU); ctx.stroke();
      for (let j = 0; j < 4; j++) blob(ctx, m.x + Math.sin(t * 30 + j) * 30, F - 8 - k * 14, 3, 3, 'rgba(240,244,252,.9)');
    }
  }
  drawHazards(ctx, t) {
    const F = this.floor;
    for (const q of this.geysers) {
      if (q.t < q.warn || q.h < 2) continue;
      const top = F - q.h, wob = Math.sin(t * 30) * 4;
      ctx.fillStyle = ink(.85); ctx.beginPath(); ctx.moveTo(q.x - 24, F); ctx.quadraticCurveTo(q.x - 18 + wob, top + q.h * .5, q.x - 10, top); ctx.lineTo(q.x + 10, top); ctx.quadraticCurveTo(q.x + 18 - wob, top + q.h * .5, q.x + 24, F); ctx.closePath(); ctx.fill();
      blob(ctx, q.x, top, 26, 14, ink(.9)); for (let j = 0; j < 4; j++) blob(ctx, q.x + Math.sin(t * 9 + j * 1.7) * 26, top - 10 - ((t * 120 + j * 20) % 40), 4, 4, ink(.6));
    }
    for (const s of this.shots) if (s.kind === 'ink' && !s.mine && s.tx != null) {   // where each blob will land
      const k = clamp(1 - (this.floorAt(s.tx) - s.y) / 300, .2, 1); blob(ctx, s.tx, this.floorAt(s.tx) - 2, 14 + 12 * k, 4 + 2 * k, ink(.2 + .35 * k));
    }
    for (const s of this.shots) {
      if (s.kind === 'ink') { blob(ctx, s.x, s.y, s.r, s.r * 1.1, s.mine ? 'rgba(120,90,60,.95)' : ink(.92)); ctx.strokeStyle = ink(.3); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .03, s.y - s.vy * .03); ctx.stroke(); }
      else if (s.kind === 'feather') {
        const ang = Math.atan2(s.vy, s.vx);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
        ctx.fillStyle = s.mine ? 'rgba(230,200,150,.98)' : 'rgba(240,234,220,.98)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.quadraticCurveTo(0, -7, -14, -2); ctx.lineTo(-14, 2); ctx.quadraticCurveTo(0, 7, 14, 0); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-18, 0); ctx.stroke(); ctx.restore();
      } else {
        ctx.save(); ctx.translate(s.x, s.y); ctx.scale(Math.sign(s.vx) || 1, 1);
        ctx.fillStyle = s.mine ? 'rgba(250,230,190,.95)' : 'rgba(225,238,252,.98)'; ctx.strokeStyle = 'rgba(60,80,120,.9)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -6); ctx.lineTo(-16, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(200,220,245,.5)'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-40, 0); ctx.stroke(); ctx.restore();
      }
    }
    const b = this.ball;
    if (b) {
      blob(ctx, b.x, F - 1, b.r * 1.1, 4, ink(.25));
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.fillStyle = b.mine ? 'rgba(170,150,120,1)' : 'rgba(130,126,118,1)'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); ctx.fill(); ctx.strokeStyle = ink(.75); ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = ink(.5); ctx.lineWidth = 1.4; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(0, 0, b.r * (.35 + j * .2), j, j + 3.2); ctx.stroke(); }
      ctx.restore();
    }
  }
  drawHUD(ctx) {
    const x = VW / 2, y = 34;
    // letterbox and the grief's name, written large, while the fight turns
    if (this.state === 'phase') {
      const s = this.st, k = clamp(s / .4, 0, 1) * (1 - clamp((s - 2.2) / .4, 0, 1)), bh = 64 * k;
      ctx.fillStyle = 'rgba(16,14,12,.92)'; ctx.fillRect(0, 0, VW, bh); ctx.fillRect(0, VH - bh, VW, bh);
      const tk = clamp((s - .8) / .3, 0, 1) * (1 - clamp((s - 2.1) / .4, 0, 1));
      if (tk > 0) {
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = tk;
        ctx.font = BF(96); ctx.fillStyle = ink(.88); ctx.fillText(tr(this.cfg.title), x, VH * .3);
        brush(ctx, [[x - 120 * tk, VH * .3 + 58], [x + 120 * tk, VH * .3 + 54]], 7, rgba(PAL.vermil, .85), .2, .3);
        ctx.restore();
      }
    }
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = BF(24); ctx.fillStyle = ink(.85); ctx.fillText(tr(this.cfg.name) + (this.cfg.title ? (LANG === 'zh' ? ' · ' : ' — ') + tr(this.cfg.title) : ''), x, y);
    for (let i = 0; i < this.maxHp; i++) { const on = i < this.hp; brush(ctx, [[x - 46 + i * 46, y + 26], [x - 22 + i * 46, y + 24]], on ? 6 : 3, on ? rgba(PAL.vermil, .9) : ink(.25), .2, .2); }
    ctx.restore();
  }
}
// distance from a point to a segment
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, u = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1);
  return Math.hypot(px - ax - dx * u, py - ay - dy * u);
}
// a circle of light around A-Yin; the rest of the screen sinks into night (sprite cached once)
let DARK_SPR = null, CLOUD_SPR = null;
function drawDarkness(ctx, game, a) {
  if (a <= .01) return;
  const S = 3400;   // covers the screen from anywhere A-Yin can stand
  if (!DARK_SPR) {
    DARK_SPR = document.createElement('canvas'); DARK_SPR.width = DARK_SPR.height = 512;
    const c = DARK_SPR.getContext('2d'), gr = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    gr.addColorStop(0, 'rgba(14,16,28,0)'); gr.addColorStop(.05, 'rgba(14,16,28,0)'); gr.addColorStop(.1, 'rgba(14,16,28,.5)'); gr.addColorStop(.17, 'rgba(14,16,28,1)'); gr.addColorStop(1, 'rgba(14,16,28,1)');
    c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
  }
  const P = game.player;
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(DARK_SPR, P.x - S / 2, P.y - 30 - S / 2, S, S); ctx.restore();
}
function cloudSprite() {
  if (CLOUD_SPR) return CLOUD_SPR;
  CLOUD_SPR = document.createElement('canvas'); CLOUD_SPR.width = 340; CLOUD_SPR.height = 150;
  const c = CLOUD_SPR.getContext('2d');
  for (const [x, y, r] of [[100, 80, 70], [170, 70, 80], [240, 82, 66], [140, 96, 56], [210, 100, 54]]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(30,28,26,.45)'); g.addColorStop(1, 'rgba(30,28,26,0)'); c.fillStyle = g; c.fillRect(0, 0, 340, 150);
  }
  return CLOUD_SPR;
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
  const pz = G.pose;
  if (pz && pz.kind === 'spit') {   // ink gathers at its mouth
    for (let j = 0; j < 4; j++) blob(ctx, x + f * (66 + j * 5) + Math.sin(t * 20 + j) * 3, y - 26 - j * 9 * pz.k, 3 + pz.k * 3, 3 + pz.k * 3, ink(.4 + .4 * pz.k));
  }
  ctx.save(); ctx.translate(x, y - 20);
  if (pz && pz.kind === 'spit') ctx.scale(1 + .08 * pz.k, 1 + .2 * pz.k + Math.sin(t * 30) * .02 * pz.k);
  if (pz && pz.kind === 'roar') { ctx.rotate(-f * .7 * pz.k); ctx.scale(1 + .15 * pz.k, 1 + .15 * pz.k); }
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
  const x = G.x, y = G.y, f = G.face || 1, pz = G.pose;
  let flap = G.state === 'fight' ? Math.sin(t * 6) : Math.sin(t * 2) * .3;
  if (pz && pz.kind === 'feathers') flap = lerp(flap, 1.6 + Math.sin(t * 40) * .15, Math.min(1, pz.k * 1.5));   // wings drawn back, trembling
  if (pz && pz.kind === 'lash') flap = -.6 + Math.sin(t * 50) * .1;
  if (pz && pz.kind === 'roar') flap = -1.4 * pz.k + Math.sin(t * 30) * .2;
  // the broken kite string trailing behind
  ctx.strokeStyle = 'rgba(60,56,50,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + 20);
  for (let i = 1; i < 8; i++) ctx.lineTo(x - f * i * 22 + Math.sin(t * 3 + i) * 8, y + 20 + i * 18);
  ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  if (G.state !== 'fight' && G.state !== 'recover' && G.state !== 'phase') ctx.rotate(.6);
  if (pz && pz.kind === 'lash') ctx.rotate(-.35 * Math.min(1, pz.k * 2));
  if (pz && pz.kind === 'roar') ctx.rotate(-.5 * pz.k);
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
  const x = G.x, y = G.y, f = G.face || 1, charging = G.move && G.move.kind === 'charge', stunned = G.state !== 'fight' && G.state !== 'recover' && G.state !== 'phase', pz = G.pose;
  ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
  if (stunned) ctx.rotate(-.08);
  if (pz && pz.kind === 'pounce' && pz.t < (ATK_WIND.pounce[G.phase - 1] + .02)) { const c = Math.min(1, pz.k * 1.4); ctx.translate(-10 * c, 0); ctx.scale(1 + .08 * c, 1 - .2 * c); ctx.rotate(.06 * c); }
  if (pz && pz.kind === 'roar') { ctx.translate(-30 * pz.k, 0); ctx.rotate(-.32 * pz.k); }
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
  // carved ball under the paw — or out in front, about to be swatted
  if (pz && pz.kind === 'ball' && !G.ball) {
    const k = Math.min(1, pz.k);
    ctx.fillStyle = 'rgba(130,126,118,1)'; ctx.beginPath(); ctx.arc(66, -20, 20, 0, TAU); ctx.fill(); ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = dark; ctx.save(); ctx.translate(40, -36); ctx.rotate(-1.1 * k + Math.sin(t * 40) * .05 * k); ctx.fillRect(-7, -30, 14, 30); ctx.restore();   // the paw, raised
  } else if (!G.ball) { ctx.fillStyle = 'rgba(130,126,118,1)'; ctx.beginPath(); ctx.arc(-46, -12, 12, 0, TAU); ctx.fill(); ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2; ctx.stroke(); }
  // tail swirl
  brush(ctx, [[-50, -48], [-70, -62], [-64, -82]], 10, dark, .1, .8);
  // cracks once struck
  ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.5;
  for (let k = 0; k < 3 - G.hp; k++) { ctx.beginPath(); ctx.moveTo(-20 + k * 22, -64); ctx.lineTo(-14 + k * 22, -48); ctx.lineTo(-22 + k * 22, -34); ctx.stroke(); }
  if (G.phase === 2) { ctx.strokeStyle = rgba(PAL.vermil, .5 + .3 * Math.sin(t * 3)); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, -98); ctx.lineTo(46, -86); ctx.lineTo(40, -74); ctx.stroke(); }   // the old crack in its brow glows
  ctx.restore();
  if (G.move && G.move.kind === 'windup') { ctx.strokeStyle = rgba(PAL.vermil, .7); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + f * 70, y - 40); ctx.lineTo(x + f * 120, y - 40); ctx.lineTo(x + f * 108, y - 50); ctx.stroke(); }
}

function drawWolfGuardian(ctx, G, t) {
  const x = G.x, y = G.y, f = G.face || 1, pz = G.pose, howl = pz && (pz.kind === 'howl' || pz.kind === 'roar'), seen = (G.state !== 'fight' && G.state !== 'recover') || howl;
  const W = G.g.world, lit = seen || W.moonT > 0;
  ctx.save();
  ctx.globalAlpha *= lit ? 1 : .22;
  ctx.translate(x, y); ctx.scale(f, 1);
  if (howl) { const k = Math.min(1, pz.k * 1.5); ctx.translate(-30, 0); ctx.rotate(-.42 * k); ctx.translate(30, 0); }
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
  const hk = howl ? Math.min(1, pz.k * 1.5) : 0, ex = x + f * (58 - 14 * hk), ey = y - 52 - 34 * hk;
  const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, 18); g.addColorStop(0, 'rgba(190,220,255,.9)'); g.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = g; ctx.fillRect(ex - 18, ey - 18, 36, 36);
  blob(ctx, ex, ey, 3, 2, 'rgba(240,250,255,1)');
  if (!lit) for (let i = 0; i < 4; i++) blob(ctx, x - f * (20 + i * 26), y - 2, 5, 2, 'rgba(160,170,200,.35)');   // tracks in the snow
}
