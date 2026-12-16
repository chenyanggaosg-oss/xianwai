'use strict';
// ---------- A-Yin: movement & collision ----------
const PHYS = { G: 2200, JUMP: 780, RUN: 270, ACC: 2600, AIR: 1700, GLIDE: 150, MAXFALL: 950, WIND: 1150, COYOTE: .1, BUFFER: .13 };

class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.w = 20; this.h = 44;
    this.facing = 1; this.onGround = false; this.ground = null; this.coyote = 0; this.jumpBuf = 0;
    this.gliding = false; this.hp = 5; this.inv = 0; this.windUsed = false; this.lift = 0; this.anim = 0; this.playT = 0;
    this.ribbon = []; for (let i = 0; i < 9; i++) this.ribbon.push({ x: x, y: y - 46, px: x, py: y - 46 });
    this.wasGround = true;
    // animation state: stretch (+ tall / − squashed), visual facing, lean, blink
    this.st = 0; this.stv = 0; this.fvis = 1; this.lean = 0; this.blink = 2; this.hurtT = 0; this.stepPh = 0; this.airT = 0;
  }
  rect() { return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h }; }
  center() { return [this.x, this.y - this.h / 2]; }

  update(dt, inp, world, frozen) {
    let dir = frozen ? 0 : (inp.down('right') ? 1 : 0) - (inp.down('left') ? 1 : 0);
    this.inDir = dir;
    if (this.wallLock > 0) { this.wallLock -= dt; dir = -this.usedWall; }
    if (dir && !this.onWall) this.facing = dir;
    const acc = this.onGround ? PHYS.ACC : PHYS.AIR;
    const tgt = dir * PHYS.RUN;
    if (this.vx < tgt) this.vx = Math.min(tgt, this.vx + acc * dt); else if (this.vx > tgt) this.vx = Math.max(tgt, this.vx - acc * dt);
    if (!frozen && inp.pressed('jump')) this.jumpBuf = PHYS.BUFFER; else this.jumpBuf -= dt;
    this.coyote = this.onGround ? PHYS.COYOTE : this.coyote - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -PHYS.JUMP; this.jumpBuf = 0; this.coyote = 0; this.onGround = false; this.ground = null; SND.jump(); this.st = .26;
      this.game.fx.dust(this.x, this.y, 5);
    } else if (this.jumpBuf > 0 && this.wallT > 0 && this.wallSide !== this.usedWall) {
      // 飞白 wall kick: away from the wall and up. The same wall can't be kicked twice in a row,
      // so only a narrow shaft between two walls can be climbed this way.
      const s = this.wallSide;
      this.vy = -PHYS.JUMP * .8; this.vx = -s * 380; this.facing = -s; this.usedWall = s; this.wallLock = .14;
      this.jumpBuf = 0; this.wallT = 0; this.onWall = 0; SND.wallKick(s); this.st = .22;
      this.game.fx.dust(this.x + s * 10, this.y - 24, 6); this.game.fx.wallMark && this.game.fx.wallMark(this.x + s * 11, this.y - 30, s);
    }
    const holding = !frozen && inp.down('jump');
    if (!holding && this.vy < -260 && this.lift <= 0) this.vy *= Math.pow(.0001, dt);
    this.vy += PHYS.G * dt;
    this.gliding = false;
    if (holding && this.vy > PHYS.GLIDE && !this.onGround) { this.vy = Math.max(PHYS.GLIDE, this.vy - 4000 * dt); this.gliding = true; }
    if (this.vy > PHYS.MAXFALL) this.vy = PHYS.MAXFALL;
    if (this.lift > 0) this.lift -= dt;
    // wind column: steady rise while inside
    const dr = world.draftAt && world.draftAt(this);
    if (dr) { this.vy = Math.max(-460, this.vy - 4200 * dt); this.lift = .1; this.onGround = false; this.ground = null; this.inDraft = true; } else this.inDraft = false;
    // Gale Step: a short flat dash
    if (this.dashT > 0) { this.dashT -= dt; this.vx = this.dashDir * (this.dashT > 0 ? 1050 : PHYS.RUN); this.vy = 0; this.gliding = false; if (this.game && Math.random() < .5) this.game.fx.dust(this.x - this.dashDir * 14, this.y - 20, 1); }
    // ride moving platforms (once per world tick even though we sub-step)
    if (this.ground && this.carriedAt !== world.t) { this.carriedAt = world.t; if (this.ground.dy) this.y += this.ground.dy; if (this.ground.dx) this.x += this.ground.dx; }
    const cols = world.colliders();
    this.collide(dt, cols);
    this.wallCheck(dt, cols);
    if (this.onGround) this.usedWall = 0;
    if (this.onGround && !this.wasGround) { SND.land(this.vyLand, this.ground); this.windUsed = false; this.st = -Math.min(.32, .06 + Math.max(0, this.vyLand) / 2600); if (this.vyLand > 500) this.game.fx.dust(this.x, this.y, 8); }
    this.wasGround = this.onGround;
    if (this.inv > 0) this.inv -= dt;
    if (this.playT > 0) this.playT -= dt;
    if (this.swingT > 0) this.swingT -= dt; if (this.holdT > 0) this.holdT -= dt;
    this.anim += Math.abs(this.vx) > 20 ? dt * (Math.abs(this.vx) / PHYS.RUN) : 0;
    this.animate(dt);
    SND.motion(this);
    this.updateRibbon(dt);
    if (typeof HeroRig !== 'undefined') { this.rig = this.rig || new HeroRig(); this.rig.update(this, dt, performance.now() / 1000); }
  }

  // can A-Yin cling here? earth, stone columns and pillars — never gates, fog, arena walls or one-way ledges
  static climbable(c) { return !c.oneway && (c.kind === 'ground' || c.kind === 'pinnacle' || (c.kind === 'rock' && c.h >= 80) || (c.ref && c.ref.base !== undefined && c.ref.hi !== undefined)); }
  wallCheck(dt, cols) {
    this.onWall = 0; if (this.wallT > 0) this.wallT -= dt;
    if (this.onGround || !(this.game && this.game.hasWall && this.game.hasWall()) || this.dashT > 0) return;
    const side = this.inDir; if (!side || side === this.usedWall) return;
    const r = this.rect(), probe = { x: side > 0 ? r.x + r.w : r.x - 3, y: r.y + 6, w: 3, h: r.h - 14 };
    if (!cols.some(c => Player.climbable(c) && overlap(probe, c))) return;
    if (this.vy > -60) {
      this.wallT = .12; this.wallSide = side; this.onWall = side; this.facing = side; this.gliding = false;
      this.vy = Math.min(this.vy, 170);
      if (Math.random() < dt * 14) this.game.fx.dust(this.x + side * 11, this.y - 8, 1);
    }
  }
  collide(dt, cols) {
    // horizontal
    this.x += this.vx * dt;
    let r = this.rect();
    for (const c of cols) {
      if (c.oneway || !overlap(r, c)) continue;
      if (this.y - c.y <= 14) continue; // standing on top / step: resolve vertically
      if (r.x + r.w / 2 < c.x + c.w / 2) this.x = c.x - this.w / 2 - .01; else this.x = c.x + c.w + this.w / 2 + .01;
      this.vx = 0; r = this.rect();
    }
    // vertical
    const prevBottom = this.y - this.vy * dt;
    this.vyLand = this.vy;
    this.y += this.vy * dt;
    this.onGround = false; this.ground = null;
    r = this.rect();
    for (const c of cols) {
      if (!overlap(r, c)) continue;
      if (c.oneway) {
        if (this.vy >= 0 && prevBottom <= c.y + 4 + Math.abs(c.dy || 0)) { this.y = c.y; this.vy = 0; this.onGround = true; this.ground = c.ref || c; r = this.rect(); }
        continue;
      }
      const prevTop = prevBottom - this.h;
      if (this.vy < 0 && prevTop >= c.y + c.h - 2) { this.y = c.y + c.h + this.h; this.vy = 0; this.lift = 0; }
      else if (this.y - c.y <= 22 + Math.abs(c.dy || 0)) { this.y = c.y; if (this.vy > 0) this.vy = 0; this.onGround = this.vy >= 0; if (this.onGround) this.ground = c.ref || c; }
      else { if (this.x < c.x + c.w / 2) this.x = c.x - this.w / 2 - .01; else this.x = c.x + c.w + this.w / 2 + .01; }
      r = this.rect();
    }
    // probe ground when resting exactly on surface
    if (!this.onGround && this.vy >= 0) {
      const probe = { x: r.x, y: this.y, w: r.w, h: 1.5 };
      for (const c of cols) if (overlap(probe, c) && (!c.oneway || Math.abs(this.y - c.y) < 2)) { this.onGround = true; this.ground = c.ref || c; break; }
    }
  }

  animate(dt) {
    // spring the stretch back to rest; stretch with vertical speed while airborne
    const target = this.onGround ? 0 : clamp(-this.vy / 5200, -.08, .14);
    this.stv += ((target - this.st) * 320 - this.stv * 17) * dt; this.st += this.stv * dt;
    this.fvis += (this.facing - this.fvis) * Math.min(1, dt * 16);
    const lt = this.dashT > 0 ? this.dashDir * .22 : clamp(this.vx / PHYS.RUN, -1, 1) * (this.onGround ? .07 : .04);
    this.lean += (lt - this.lean) * Math.min(1, dt * 10);
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.8 + Math.random() * 3;
    if (this.hurtT > 0) this.hurtT -= dt;
    this.airT = this.onGround ? 0 : this.airT + dt;
    // footfalls
    const ph = Math.floor(this.anim * 14 / Math.PI);
    if (this.onGround && Math.abs(this.vx) > 150 && ph !== this.stepPh && this.game) { this.game.fx.dust(this.x - this.facing * 6, this.y, 2); }
    this.stepPh = ph;
  }
  updateRibbon(dt) {
    const rb = this.ribbon, ax = this.x - this.fvis * 7, ay = this.y - 62 * (1 + this.st);
    rb[0].x = ax; rb[0].y = ay;
    const t = performance.now() / 1000;
    for (let i = 1; i < rb.length; i++) {
      const p = rb[i];
      const vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9;
      p.px = p.x; p.py = p.y;
      p.x += vx - this.facing * 18 * dt + Math.sin(t * 5 + i) * .25; p.y += vy + 260 * dt * dt * 4;
    }
    for (let k = 0; k < 3; k++) for (let i = 1; i < rb.length; i++) {
      const a = rb[i - 1], b = rb[i]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const L = 4.2;
      const f = (d - L * 1.4) / d; b.x -= dx * f; b.y -= dy * f;
    }
  }
}
