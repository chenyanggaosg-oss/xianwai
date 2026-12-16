'use strict';
const BF = px => LANG === 'zh' ? px + 'px XWBrush' : Math.round(px * .8) + 'px XWBody';
// ---------- input ----------
const KEYS = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  n0: ['Digit1', 'Numpad1', 'KeyH'], n1: ['Digit2', 'Numpad2', 'KeyJ'], n2: ['Digit3', 'Numpad3', 'KeyK'], n3: ['Digit4', 'Numpad4', 'KeyL'], n4: ['Digit5', 'Numpad5', 'Semicolon'],
  attack: ['KeyF', 'KeyX'],
  interact: ['KeyE', 'ArrowDown', 'KeyS'], pause: ['Escape', 'KeyP'], codex: ['Tab', 'KeyC'],
  confirm: ['Enter', 'Space', 'KeyE', 'NumpadEnter'], back: ['Escape', 'Backspace'],
};
const PAD = { 0: ['jump', 'confirm'], 1: ['n3', 'back'], 2: ['n1'], 3: ['n2'], 4: ['n0'], 5: ['n4'], 6: ['interact'], 7: ['attack'], 8: ['codex'], 9: ['pause'], 12: ['up'], 13: ['down', 'interact'], 14: ['left'], 15: ['right'] };
class Input {
  constructor() {
    this.keys = new Set(); this.taps = new Set(); this.noteQ = []; this.cur = new Set(); this.prev = new Set(); this.device = 'kb'; this.any = false; this.click = false;
    const all = new Set(Object.values(KEYS).flat());
    addEventListener('keydown', e => { if (all.has(e.code)) e.preventDefault(); this.keys.add(e.code); if (!e.repeat) { this.taps.add(e.code); for (let n = 0; n < 5; n++) if (KEYS['n' + n].includes(e.code)) this.noteQ.push(n); } this.device = 'kb'; this.any = true; });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('pointerdown', () => { this.any = true; this.click = true; });
  }
  poll() {
    const v = new Set();
    const fresh = new Set();
    for (const b in KEYS) { if (KEYS[b].some(c => this.keys.has(c) || this.taps.has(c))) v.add(b); if (KEYS[b].some(c => this.taps.has(c))) fresh.add(b); }
    this.taps.clear();
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], padSet = new Set();
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      let used = false;
      gp.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { PAD[i].forEach(x => { v.add(x); padSet.add(x); }); used = true; } });
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (ax < -.4) { v.add('left'); used = true; } if (ax > .4) { v.add('right'); used = true; }
      if (ay < -.6) { v.add('up'); used = true; } if (ay > .6) { v.add('down'); used = true; }
      if (used) { this.device = 'pad'; if (!this.padWas) this.any = true; }
      this.padWas = used;
    }
    for (const x of padSet) if (!(this.padPrev || new Set()).has(x)) fresh.add(x);
    for (let n = 0; n < 5; n++) if (padSet.has('n' + n) && !(this.padPrev || new Set()).has('n' + n)) this.noteQ.push(n);
    this.padPrev = padSet;
    if (this.touch) this.touch.collect(v, fresh);
    this.prev = this.cur; this.cur = v; this.fresh = fresh;
  }
  takeNotes() { const q = this.noteQ; this.noteQ = []; return q; }
  down(b) { return this.cur.has(b); }
  // a new key/tap counts even if the previous frame also held it (two quick presses across one long frame)
  pressed(b) { return this.cur.has(b) && (!this.prev.has(b) || (this.fresh && this.fresh.has(b))); }
  endFrame() { this.any = false; this.click = false; this.noteQ.length = 0; }
}

// ---------- save ----------
const SAVE_KEY = 'xianwai_save_v1';
function defaultSave(prevSettings, prevAch) {
  return {
    v: 2, chapter: 0, cp: 0, melodies: [], scrolls: [], done: [], started: false, finished: false, ach: prevAch || [], guardians: [],
    settings: prevSettings || { music: .7, sfx: .8, lang: (navigator.language || 'zh').startsWith('zh') ? 'zh' : 'en', full: false },
  };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.settings) {
      const o = Object.assign(defaultSave(), s);
      if (s.v !== 2) {   // v1 saves counted 5 chapters; v2 counts 9 scrolls (each chapter has two parts)
        const map = c => Math.min(8, c * 2);
        o.done = [...new Set((o.done || []).flatMap(c => c >= 4 ? [8] : [c * 2]))];
        o.chapter = map(o.chapter || 0); o.cp = 0; o.v = 2;
      }
      return o;
    }
  } catch (e) { }
  return defaultSave();
}
// GAME.chapter / save.chapter count scrolls (LEVELS index); LEVELS[i].chapter is the story chapter 0–4
const chOf = i => LEVELS[clamp(i, 0, LEVELS.length - 1)].chapter;

const NATIVE = window.xwNative || null;

// ---------- game ----------
class Game {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.input = new Input(); this.fx = new FX();
    this.save = loadSave(); LANG = this.save.settings.lang; if (this.save.settings.flat) SETTINGS3D.off = true;
    this.state = 'boot'; this.t = 0; this.cam = { x: 0, y: 0 }; this.shake = 0; this.fade = 1; this.fadeTarget = 0;
    this.menuStack = []; this.noteBuf = []; this.noteFlash = [0, 0, 0, 0, 0]; this.toasts = [];
    this.paper = makePaper(VW, VH); this.vignette = makeVignette(VW, VH);
    this.dark = makeCanvas(VW, VH);
    this.mist = this.makeMist();
    this.touch = new TouchUI(this); this.input.touch = this.touch; if (this.touch.enabled) this.input.device = 'touch';
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120)); this.resize();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play' && !this.menuStack.length) this.openMenu('pause');
      try { if (SND.ctx) { if (document.hidden) SND.ctx.suspend(); else SND.ctx.resume(); } } catch (e) { }
    });
    this.fontsReady = false;
    document.fonts.load('40px XWBrush', '弦外').then(() => document.fonts.load('20px XWBody', '弦外山河')).then(() => document.fonts.ready).then(() => { this.fontsReady = true; });
    setTimeout(() => { this.fontsReady = true; }, 4000);
    this.last = performance.now();
    requestAnimationFrame(ts => this.frame(ts));
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) { } }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.scale = Math.min(w / VW, h / VH); this.dpr = dpr;
    this.ox = (w - VW * this.scale) / 2; this.oy = (h - VH * this.scale) / 2;
    RS = clamp(Math.round(this.scale * dpr * 4) / 4, 1, 1.25);
    if (this.touch) { this.touch.readInsets(); if (this.touch.enabled) RS = 1; }   // phones: keep prerendered scrolls light on memory
  }
  // light shafts from the sun and mist rising from below
  drawAtmosphere(ctx, cam, W, T, bloom, t) {
    if (!T.night && this.sunPos && bloom > 0) {
      const [sx, sy] = this.sunPos;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const ang = 1.98 + k * .2 + Math.sin(t * .13 + k * 1.7) * .03, L = 1200, wd = 46 + k * 22;
        const ex = sx + Math.cos(ang) * L, ey = sy + Math.sin(ang) * L, nx = -Math.sin(ang) * wd, ny = Math.cos(ang) * wd;
        const g = ctx.createLinearGradient(sx, sy, ex, ey); const a = (.032 + .014 * Math.sin(t * .4 + k)) * bloom;
        g.addColorStop(0, `rgba(255,236,200,${a})`); g.addColorStop(.6, `rgba(255,236,200,${a * .4})`); g.addColorStop(1, 'rgba(255,236,200,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex + nx, ey + ny); ctx.lineTo(ex - nx, ey - ny); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // mist from the valley floor: thicker the lower you look
    const mc = T.night ? (W.theme === 'finale' ? [70, 66, 76] : [150, 160, 184]) : [244, 240, 230];
    const top = VH * .55 - (cam.y - 150) * .6, ma = T.night ? .42 : .62;
    const g = ctx.createLinearGradient(0, top, 0, VH); g.addColorStop(0, rgba(mc, 0)); g.addColorStop(.6, rgba(mc, ma * .45)); g.addColorStop(1, rgba(mc, ma));
    ctx.fillStyle = g; ctx.fillRect(0, top, VW, VH - top);
    for (let k = 0; k < 2; k++) {
      const off = ((cam.x * (1.05 + k * .1) + t * (10 + k * 7)) % 1600 + 1600) % 1600, yy = VH - 170 + k * 60 - (cam.y - 150) * .5;
      ctx.globalAlpha = (T.night ? .28 : .55) * (k ? .8 : 1);
      ctx.drawImage(this.mist, -off, yy); ctx.drawImage(this.mist, 1600 - off, yy);
    }
    ctx.globalAlpha = 1;
  }
  makeMist() {
    const c = makeCanvas(1600, 220), x = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const px = Math.random() * 1600, py = 110 + rr(Math.random, -30, 30), R = rr(Math.random, 120, 260);
      const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(246,242,232,.55)'); g.addColorStop(1, 'rgba(246,242,232,0)');
      x.fillStyle = g; x.save(); x.translate(px, py); x.scale(1, .3); x.translate(-px, -py); x.fillRect(px - R, py - R, R * 2, R * 2); x.restore();
    }
    return c;
  }
  achieve(id) {
    if (this.save.ach.includes(id)) return;
    this.save.ach.push(id); this.persist();
    try { NATIVE && NATIVE.achievement(id); } catch (e) { }
    this.toasts.push({ text: tr(ACHIEVEMENTS[id]), t: 0 });
  }
  setLang(l) { LANG = l; this.save.settings.lang = l; this.persist(); document.title = tr(STR.title); }

  // ---------- loop ----------
  frame(ts) {
    const dt = Math.min(1 / 30, (ts - this.last) / 1000); this.last = ts;
    this.input.poll();
    try { this.update(dt); this.render(); } catch (e) { console.error(e); }
    this.input.endFrame();
    requestAnimationFrame(t => this.frame(t));
  }
  update(dt) {
    this.t += dt; this.dt = dt;
    const inp = this.input;
    this.touch.layout();
    if (this.touch.portrait) { if (this.state === 'play' && !this.menuStack.length) this.openMenu('pause'); return; }
    if (SND.ctx) SND.update(dt);
    this.fade += clamp(this.fadeTarget - this.fade, -dt * 2, dt * 2);
    this.toasts.forEach(t => t.t += dt); this.toasts = this.toasts.filter(t => t.t < (t.dur || 4));
    for (let i = 0; i < 5; i++) this.noteFlash[i] = Math.max(0, this.noteFlash[i] - dt * 3);
    if (this.menuStack.length) { this.updateMenu(inp); return; }
    switch (this.state) {
      case 'boot':
        if (this.fontsReady && (inp.any)) {
          SND.init(); SND.setVolumes(this.save.settings.music, this.save.settings.sfx);
          if (this.save.settings.full) this.setFullscreen(true);
          this.toTitle();
        }
        break;
      case 'title': this.updateTitle(dt, inp); break;
      case 'cutscene': this.cut.update(dt, inp); break;
      case 'card': this.updateCard(dt, inp); break;
      case 'play': this.updatePlay(dt, inp); break;
      case 'credits': this.updateCredits(dt, inp); break;
    }
  }

  // ---------- title ----------
  toTitle() {
    this.state = 'title'; this.fade = 1; this.fadeTarget = 0; this.titleIdx = 0; this.fx.clear();
    if (!this.titleArt) this.titleArt = paintScene({ colored: false, pavilion: [960, 600, .8], seed: 5 });
    SND.music?.play('title', 1); SND.setAmbience('title');
    this.world = null; this.boss = null;
  }
  titleItems() {
    const it = [];
    if (this.save.started) it.push(['cont', () => this.continueGame()]);
    it.push(['newGame', () => this.save.started ? this.openMenu('confirm') : this.newGame()]);
    it.push(['codex', () => this.openMenu('codex')]);
    it.push(['settings', () => this.openMenu('settings')]);
    if (NATIVE) it.push(['quit', () => NATIVE.quit()]);
    return it;
  }
  updateTitle(dt, inp) {
    const it = this.titleItems();
    if (inp.pressed('down')) { this.titleIdx = (this.titleIdx + 1) % it.length; SND.ui(); }
    if (inp.pressed('up')) { this.titleIdx = (this.titleIdx + it.length - 1) % it.length; SND.ui(); }
    this.titleIdx = clamp(this.titleIdx, 0, it.length - 1);
    if (inp.pressed('confirm')) { SND.uiOk(); it[this.titleIdx][1](); }
    this.fx.ambient('spring', { x: 0, y: 0 }, dt, false); this.fx.update(dt);
  }
  newGame() {
    this.save = defaultSave(this.save.settings, this.save.ach); this.save.started = true; this.persist();
    SND.music?.play('title', .3);
    this.state = 'cutscene'; this.fade = 1; this.fadeTarget = 0;
    this.cut = makePrologue(this, () => this.showCard(0, 0));
  }
  continueGame() { this.showCard(Math.min(this.save.chapter, LEVELS.length - 1), this.save.cp); }

  // ---------- chapter card / loading ----------
  showCard(ch, cp) {
    if (this.titleArt) { this.titleArt.width = this.titleArt.height = 0; this.titleArt = null; }
    if (this.cut) { (this.cut.panels || []).forEach(p => { if (p && p.c && p.c.getContext) p.c.width = p.c.height = 0; }); this.cut = null; }
    this.state = 'card'; this.card = { ch, cp, t: 0, loaded: false }; this.fade = 0; this.fadeTarget = 0;
    SND.music?.stop();
  }
  updateCard(dt, inp) {
    const c = this.card; c.t += dt;
    if (!c.loaded && c.t > 1.2) {
      // one step per frame: free the old scroll, let the browser reclaim it, then paint the new one piece by piece
      if (!c.steps) { c.steps = this.levelSteps(c.ch, c.cp); c.i = 0; c.fails = c.fails || 0; }
      try {
        c.steps[c.i++]();
        if (c.i >= c.steps.length) { c.loaded = true; c.steps = null; }
      } catch (e) {
        console.warn('level load failed, retrying at lower resolution', e);
        if (this.world) { this.world.dispose(); this.world = null; }
        c.fails++; c.steps = null;
        RS = Math.max(.5, RS * .75);
        if (c.fails > 4) { c.failed = true; c.loaded = false; }
      }
      this.last = performance.now();
    }
    if (c.failed) { if (inp.pressed('confirm') || this.input.click) { this.menuStack = []; this.toTitle(); } return; }
    if (c.loaded && (c.t > 5.2 || (c.t > 2 && inp.pressed('confirm')))) { this.state = 'play'; this.fade = 1; this.fadeTarget = 0; this.startLevelAudio(); }
  }
  loadLevel(ch, cp) { for (const step of this.levelSteps(ch, cp)) step(); }
  levelSteps(ch, cp) {
    const def = LEVELS[ch];
    const learned = def.melody ? this.save.melodies.includes(def.melody) : false;
    let W;
    const steps = [
      () => { if (this.world) this.world.dispose(); this.world = null; this.player = null; },
      () => { W = new World(def, this); W.bloom = learned ? 1 : 0; },
    ];
    // only the set that is visible now; the other one is painted on demand (see ensureGfx)
    let ps = null;
    for (let k = 0; k < 3; k++) steps.push(() => { if (!ps) ps = W.prerenderSteps(learned); ps[k](); });
    steps.push(() => { this.world = W; this.setupLevel(ch, cp); });
    return steps;
  }
  setupLevel(ch, cp) {
    const def = LEVELS[ch], W = this.world;
    this.chapter = ch;
    const c = cp > 0 && W.cps[cp] ? W.cps[cp] : null;
    const [sx, sy] = c ? [c.x + 30, c.y] : def.start;
    this.player = new Player(sx, sy); this.player.game = this;
    W.cps.forEach((q, i) => { if (i <= cp) q.lit = true; });
    this.activeCp = Math.max(0, cp);
    W.npcs.forEach(n => { if (n.melody && this.save.melodies.includes(n.melody)) { n.met = true; n.awake = true; } });
    W.triggers.forEach(t => { if (cp > 0 && W.cps[cp] && t.x < W.cps[cp].x) t.done = true; });
    this.fadeTarget = 0; this.bloomTarget = null;
    this.fx.clear(); this.stains = []; this.hitStop = 0; this.flashT = 0; this.noteBuf = []; this.skillCd = {}; this.dis = 0; this.snapT = 0; this.waveFx = []; this.script = null; this.scriptBusy = false; this.dialog = null; this.teach = null; this.banner = null; this.boss = null; this.guardian = null; this.pageView = null; this.exiting = false; this.respawnT = 0;
    this.snapCam();
  }
  startLevelAudio() {
    const def = LEVELS[this.chapter];
    const learned = def.melody && this.save.melodies.includes(def.melody);
    SND.music?.play(def.music, learned ? 1 : .3); SND.setAmbience(def.theme);
  }

  // ---------- play ----------
  updatePlay(dt, inp) {
    const W = this.world, P = this.player;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= .04; }   // a beat of stillness on impact
    if (this.stains) for (let i = this.stains.length - 1; i >= 0; i--) { const q = this.stains[i]; q.age += dt; if (q.age > q.life) this.stains.splice(i, 1); }
    if (inp.pressed('pause') && !this.dialog) { this.openMenu('pause'); return; }
    if (inp.pressed('codex') && !this.dialog && !this.teach) { this.openMenu('codex'); return; }
    if (this.pageView) { this.pageView.t += dt; if (this.pageView.t > .5 && (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('back'))) this.pageView = null; return; }
    const frozen = !!this.dialog || !!this.teach || this.respawnT > 0 || this.exiting || (this.boss && this.boss.phase === 4);
    if (this.dialog) this.updateDialog(dt, inp);
    this.runScript(dt);
    const notes = inp.takeNotes();
    if (!this.dialog && this.respawnT <= 0 && !this.exiting) { for (const i of notes) this.onNote(i); if (inp.pressed('attack') && !this.teach) this.qinStrike(!this.player.onGround && (inp.down('down') || (this.touch && this.touch.enabled && this.somethingBelow()))); }
    W.update(dt);
    const steps = 2;
    for (let s = 0; s < steps; s++) P.update(dt / steps, inp, W, frozen);
    if (this.teach) this.updateTeach(dt);
    if (this.boss) this.boss.update(dt);
    if (this.guardian) this.guardian.update(dt);
    this.interactions(dt, inp);
    this.updateSkills(dt);
    if (this.respawnT > 0) {
      const before = this.respawnT; this.respawnT -= dt;
      if (before > .6 && this.respawnT <= .6) this.doRespawn();
      this.fade = this.respawnT > .6 ? clamp((1.2 - this.respawnT) / .5, 0, 1) : clamp(this.respawnT / .6, 0, 1);
      this.fadeTarget = this.fade;
    }
    if (this.banner) { this.banner.t += dt; if (this.banner.t > (this.banner.learned && this.banner.skill ? 3.6 : 2.4)) this.banner = null; }
    const target = this.bloomTarget ?? (W.bloom);
    if (W.bloom < target) { W.bloom = Math.min(target, W.bloom + dt * .35); if (W.bloom >= 1 && W.gfxColor) W.freeSet(false); }
    if (this.scriptWait > 0) this.scriptWait -= dt;
    this.updateCam(dt);
    this.fx.ambient(W.theme, this.cam, dt, W.bloom > .5); this.fx.update(dt);
  }
  interactions(dt, inp) {
    const W = this.world, P = this.player, [pcx, pcy] = P.center();
    if (this.respawnT > 0 || this.exiting) return;
    // hazards
    if (P.y > W.h + 80) { this.fall(); return; }
    for (const w of W.waters) if (P.x > w.x && P.x < w.x + w.w && P.y > w.y + 18) { this.fall(); return; }
    const pr = P.rect();
    for (const th of W.thorns) if (overlap(pr, th)) this.hurt(th.x + th.w / 2);
    for (const e of W.enemies) if (!e.dead && e.dying <= 0 && !(e.stun > 0) && Math.hypot(e.x - pcx, e.y - pcy) < e.r + 13) this.hurt(e.x);
    for (const b of W.projs) if (!b.dead && !b.mine && Math.hypot(b.x - pcx, b.y - pcy) < 20) { b.dead = true; this.fx.splat(b.x, b.y, 6, Math.sign(b.vx) || 1); this.hurt(b.x - b.vx * .05); }
    for (const d of W.drips) if (Math.abs(d.x - P.x) < 40 && Math.abs(d.y2 - P.y) < 60) { bestiaryNote(this, 'drip'); break; }
    for (const d of W.drips) if (d.drop && d.drop.warn <= 0 && Math.abs(d.x - P.x) < 16 && d.drop.y > P.y - P.h - 6 && d.drop.y < P.y + 4) { this.hurt(d.x); d.drop = null; }
    // checkpoints
    W.cps.forEach((c, i) => {
      if (!c.lit && Math.abs(P.x - c.x) < 46 && Math.abs(P.y - c.y) < 90) {
        c.lit = true; this.activeCp = i; SND.checkpoint(); this.fx.ring(c.x, c.y - 44, 80, [255, 190, 100], 1.2, 3);
        if (!this.save.cpTip && i > 0) { this.save.cpTip = 1; this.toast(tr(STR.cpTip)); }
        if (this.chapter >= this.save.chapter) { this.save.chapter = this.chapter; this.save.cp = i; this.persist(); }
      } else if (c.lit && i > this.activeCp && Math.abs(P.x - c.x) < 46) this.activeCp = i;
    });
    // pages
    for (let i = W.scrolls.length - 1; i >= 0; i--) {
      const s = W.scrolls[i];
      if (Math.hypot(s.x - pcx, s.y - pcy) < 34) {
        W.scrolls.splice(i, 1); this.givePage(s.idx, s.x, s.y);
      }
    }
    // npcs
    this.nearNpc = null;
    for (const n of W.npcs) {
      const d = Math.abs(n.x - P.x), dy = Math.abs(n.y - P.y);
      if (d < 150 && dy < 120 && n.folk) {
        if (!this.dialog && !this.script) {
          this.nearNpc = n;
          if (inp.pressed('interact')) {
            const first = !n.met; n.met = true; n.awake = true;
            this.say(first ? n.pre : npcAgain(this, n), () => { if (first && n.gift != null && !this.save.scrolls.includes(n.gift)) this.givePage(n.gift, n.x, n.y - 60); });
          }
        }
        continue;
      }
      if (d < 150 && dy < 120) {
        if (!n.met && n.melody && !this.save.melodies.includes(n.melody) && !this.script && !this.dialog) {
          n.met = true; n.awake = true;
          this.script = [{ say: n.pre }, { teach: n.melody, npc: n }, { learn: n.melody }, { wait: 1.6 }, { say: n.post }];
          P.vx = 0;
        } else if (n.met && !this.dialog && !this.script) {
          this.nearNpc = n;
          if (inp.pressed('interact')) this.say(npcAgain(this, n));
        }
      }
    }
    W.signs.forEach(s => { const near = Math.abs(s.x - P.x) < 170 && Math.abs(s.y - P.y) < 150; s.a = clamp(s.a + (near ? dt * 3 : -dt * 3), 0, 1); });
    for (const t of W.triggers) if (!t.done && P.x > t.x && !this.dialog && !this.script) { t.done = true; this.say(t.dialog); }
    W.steles.forEach(s => s.near = Math.abs(s.x - P.x) < 200 && Math.abs(s.y - P.y) < 160);
    if (W.exit && Math.abs(P.x - W.exit.x) < 26 && P.onGround && Math.abs(P.y - W.exit.y) < 20) this.completeChapter();
    const gd = W.guardianDef;
    if (gd && !this.guardian && P.x > gd.trigger && !this.dialog && !this.script) {
      this.guardian = new Guardian(this, gd); this.guardian.start();
      SND.music?.play('g_' + gd.kind, 1);
    }
    if (W.arena && !this.boss && P.x > W.arena.trigger) {
      W.walls = [{ x: W.arena.x0 - 40, y: -600, w: 40, h: 1600 }, { x: W.arena.x1, y: -600, w: 40, h: 1600 }];
      this.boss = new Boss(this, W.arena); this.boss.start();
      SND.music?.play('finale', 1); this.lockCam = true;
    }
  }
  givePage(idx, x, y) {
    if (!this.save.scrolls.includes(idx)) this.save.scrolls.push(idx);
    this.persist(); SND.pickup(); this.fx.burst(x, y, true, 14, [240, 210, 150]);
    this.pageView = { idx, t: 0 };
    if (PAGES.every((_, i) => this.save.scrolls.includes(i))) this.achieve('ACH_PAGES');
  }
  guardianDone(G) {
    const W = this.world; W.walls = []; this.guardian = G;
    const idx = this.chapter, had = this.knownSkills();
    if (!this.save.guardians.includes(idx)) this.save.guardians.push(idx);
    bestiaryNote(this, G.kind);
    const gained = this.knownSkills().find(k => !had.includes(k));
    if (gained) setTimeout(() => { if (this.state === 'play') { this.banner = { kind: gained, t: 0, learned: true, skill: true }; SND.success(); } }, 900);
    else if (idx === 7) setTimeout(() => this.toast(tr(STR.echoBonus)), 1500);
    if (idx === 1) setTimeout(() => { if (this.state === 'play') { this.toast(tr(STR.feibai), 6); SND.success(); } }, 3200);
    this.achieve(['ACH_G1', 'ACH_G2', 'ACH_G3', 'ACH_G4'][LEVELS[idx].chapter]);
    this.persist(); SND.music?.play(LEVELS[idx].music, 1);
    this.bloomTarget = 1;
    this.fx.sparkles(this.player.x, this.player.y - 120, 600, 90);
    // the way on opens beyond the arena
    this.toast(tr(STR.wayOpen));
  }
  bellsFaded(b) { if (this.world && this.world.bells.some(q => q.gate === b.gate && q.lit > 0)) return; SND.noiseHit({ f0: 300, f1: 120, dur: .5, vel: .06, type: 'lowpass' }); }
  fall() { this.player.hp = 0; SND.hurt(); this.shake = 6; this.respawnT = 1.2; }
  hurt(fromX) {
    const P = this.player;
    if (P.inv > 0 || this.respawnT > 0) return;
    if (P.shield > 0) { P.shield = 0; P.inv = .8; this.rippleBurst(true); return; }
    this.hitStop = .2; this.flashT = .2; P.hurtT = .4;
    this.fx.splat(P.x, P.y - 30, 10, Math.sign(P.x - fromX || 1), [70, 24, 20], this.floorUnder(P.x, P.y - 30));
    P.hp--; P.inv = 1.4; P.vx = Math.sign(P.x - fromX || 1) * 320; P.vy = -420; P.onGround = false; P.ground = null;
    SND.hurt(); SND.snapHit(); this.shake = 9; this.fx.burst(P.x, P.y - 24, false, 8, [24, 21, 19]);
    this.fx.crack(P.x, P.y - 32); this.hurtDark = .45; this.kick(Math.sign(P.x - fromX || 1) * -10, 4);
    if (P.hp <= 0) this.respawnT = 1.2;
  }
  doRespawn() {
    const W = this.world, P = this.player;
    let x, y;
    if (this.boss) { x = W.arena.x0 + 120; y = 600; }
    else if (this.guardian && !this.guardian.done) {
      const G = this.guardian, d = G.def; x = d.respawn ?? d.x0 + 110; y = G.floor;
      G.drops.length = 0; G.waves.length = 0; G.move = null; if (G.state !== 'intro' && G.state !== 'talk') { G.call = null; G.state = 'fight'; G.st = 0; G.atkT = 2; G.afterStun(); }
      W.enemies.forEach(e => { if (e.guard) e.dead = true; });
    }
    else { const c = W.cps[this.activeCp] || { x: W.def.start[0] - 30, y: W.def.start[1] }; x = c.x + 30; y = c.y; }
    W.enemies.forEach(e => { if (e.type !== 'crow' && e.state && e.state !== 'patrol') { e.state = 'return'; e.st = 0; } e.rage = 0; });
    this.dis = 0; this.snapT = 0; P.shield = 0; P.dashT = 0;
    P.x = x; P.y = y; P.vx = P.vy = 0; P.hp = 5; P.inv = 1.2; P.ground = null; P.ribbon.forEach(q => { q.x = q.px = x; q.y = q.py = y - 46; });
    this.snapCam();
  }
  completeChapter() {
    if (this.exiting) return;
    this.exiting = true; this.fadeTarget = 1;
    const idx = this.chapter, def = LEVELS[idx];
    if (!this.save.done.includes(idx)) this.save.done.push(idx);
    if (def.part === 1) this.achieve(['ACH_CH1', 'ACH_CH2', 'ACH_CH3', 'ACH_CH4'][def.chapter]);
    const next = idx + 1;
    if (next > this.save.chapter) { this.save.chapter = next; this.save.cp = 0; }
    this.persist();
    SND.music?.stop();
    setTimeout(() => {
      if (def.part === 1 && typeof makeInterlude === 'function') {
        this.state = 'cutscene'; this.fade = 1; this.fadeTarget = 0; this.world && this.world.dispose(); this.world = null;
        SND.music?.play('title', .6); SND.setAmbience('title');
        this.cut = makeInterlude(this, def.chapter, () => this.showCard(next, 0));
      } else this.showCard(next, 0);
    }, 1400);
  }

  // ---------- notes & melodies ----------
  onNote(i) {
    const W = this.world, P = this.player;
    if (this.snapT > 0) { SND.noiseHit({ f0: 220, f1: 120, dur: .12, vel: .12 }); this.noteFlash[i] = .4; return; }
    const prevT = this.noteBuf.length ? this.noteBuf[this.noteBuf.length - 1].t : -9;
    let useful = false;
    SND.playNote(i); P.playT = .3; P.holdT = 1.6; this.noteFlash[i] = 1;
    this.fx.glyph(P.x + P.facing * 10, P.y - 64, i); this.fx.ring(P.x, P.y - 24, 90, W.bloom > .5 ? MELODIES[MELODY_ORDER[Math.min(i, 3)]].color : null, .8, 2);
    this.achieve('ACH_FIRST_NOTE');
    if (this.teach) { this.teachNote(i); return; }
    if (this.boss) { this.boss.onNote(i); useful = true; }
    if (this.guardian) { if (this.guardian.state === 'answer') useful = true; this.guardian.onNote(i); }
    for (const e of W.enemies) {
      if (e.dead || e.dying > 0 || Math.abs(e.x - P.x) > 380 || Math.abs(e.y - P.y) > 300) continue;
      if (e.seq[e.prog] === i) { e.prog++; useful = true; e.hitT = .16; this.strikeFx(e, i, e.prog >= e.seq.length); if (e.prog >= e.seq.length) this.purify(e); else { this.hitStop = Math.max(this.hitStop || 0, .05); e.kb = Math.sign(e.x - P.x) * 320; this.fx.splat(e.x, e.y, 5, Math.sign(e.x - P.x), null, this.floorUnder(e.x, e.y)); } }
      else if (e.seq.length > 1) {
        // a wrong note mid-phrase enrages a larger wraith
        if (e.prog > 0 && e.state && e.state !== 'patrol') { e.rage = 2.6; e.cd = Math.min(e.cd || 0, .3); this.fx.ring(e.x, e.y, 60, [188, 56, 42], .6, 2); }
        e.prog = e.seq[0] === i ? 1 : 0;
      }
    }
    for (const s of W.steles) {
      if (s.solved || !s.near) continue;
      if (s.seq[s.progress] === i) {
        s.progress++; useful = true;
        if (s.progress >= s.seq.length) { s.solved = true; const g = W.gates.find(q => q.id === s.gate); if (g) g.opening = true; SND.gate(); this.shake = 5; this.toast(tr(STR.gateOpen)); }
      } else s.progress = s.seq[0] === i ? 1 : 0;
    }
    for (const q of W.strings) {
      const cx = clamp(P.x, q.x, q.x + q.w);
      if (q.note === i && Math.abs(cx - P.x) < 420 && Math.abs(q.y - P.y) < 320) {
        if (q.on <= 0) { this.fx.ring(q.x + q.w / 2, q.y, q.w * .6, [200, 170, 110], .8, 2); }
        q.on = 6.5; useful = true;
      }
    }
    for (const b of W.bells) {
      if (b.solved || b.note !== i || Math.hypot(b.x - P.x, (b.y - 70) - (P.y - 22)) > 260) continue;
      b.lit = 11; b.swing = 1; useful = true; SND.bell(PLAYER_NOTES[i] / 2, { vel: .2, decay: 5 }); this.fx.ring(b.x, b.y - 72, 70, [230, 190, 110], 1, 3);
      const grp = W.bells.filter(q => q.gate === b.gate);
      if (grp.every(q => q.lit > 0)) {
        grp.forEach(q => { q.solved = true; q.lit = 1; });
        const g = W.gates.find(q => q.id === b.gate); if (g) g.opening = true;
        SND.gate(); this.shake = 6; this.toast(tr(STR.bellsOpen));
      }
    }
    const now = this.t;
    this.noteBuf = this.noteBuf.filter(n => now - n.t < 3.2);
    this.noteBuf.push({ n: i, t: now }); if (this.noteBuf.length > 8) this.noteBuf.shift();
    if (this.boss && this.boss.phase === 2) return;
    if (this.guardian && (this.guardian.state === 'call' || this.guardian.state === 'answer')) { this.noteBuf = []; return; }
    const b = this.noteBuf, tailOk = (seq, win) => { if (b.length < seq.length) return false; const tail = b.slice(-seq.length); return tail.every((x, k) => x.n === seq[k]) && tail[tail.length - 1].t - tail[0].t < win; };
    for (const m of this.save.melodies) if (tailOk(MELODIES[m].seq, 3.2)) { this.cast(m); this.noteBuf = []; return; }
    for (const k of this.knownSkills()) if (tailOk(SKILLS[k].seq, 1.8)) { this.castSkill(k); this.noteBuf = []; return; }
    // part of a phrase being played (two or more notes that open a known melody or technique)?
    const pats = [...this.save.melodies.map(m => MELODIES[m].seq), ...this.knownSkills().map(k => SKILLS[k].seq)];
    for (let L = Math.min(3, b.length); L >= 2 && !useful; L--) {
      const tail = b.slice(-L).map(x => x.n);
      if (pats.some(p => p.length > L && tail.every((n, k) => p[k] === n))) useful = true;
    }
    if (this.t - prevT > .8) useful = true;      // a deliberate single note is never punished
    if (!useful && !this.boss && this.inCombat()) this.discord();
  }
  // ---------- techniques & discord ----------
  hasWall() { return (this.save.guardians || []).includes(1); }
  somethingBelow() { const P = this.player, W = this.world; return P.vy > 0 && (W.enemies.some(e => !e.dead && !(e.dying > 0) && Math.abs(e.x - P.x) < 40 && e.y > P.y - 10 && e.y < P.y + 110) || W.thorns.some(t => P.x > t.x - 20 && P.x < t.x + t.w + 20 && t.y > P.y - 10 && t.y < P.y + 110)); }
  knownSkills() { const g = this.save.guardians || []; return SKILL_ORDER.filter(k => SKILLS[k].from === null || g.includes(SKILLS[k].from)); }
  inCombat() {
    const W = this.world, P = this.player;
    if (this.guardian && !this.guardian.done && (this.guardian.state === 'fight' || this.guardian.state === 'recover')) return true;
    return W.enemies.some(e => !e.dead && e.dying <= 0 && Math.abs(e.x - P.x) < 620 && (e.type === 'crow' ? e.alert || e.state === 'dive' : e.state && e.state !== 'patrol' && e.state !== 'return'));
  }
  discord() {
    const P = this.player;
    this.dis = Math.min(3, this.dis + 1);
    SND.tone(PLAYER_NOTES[0] * 1.06, { dur: .25, vel: .07, f1: PLAYER_NOTES[0] * .94, type: 'sawtooth' });
    this.fx.ring(P.x, P.y - 24, 46, [120, 40, 30], .5, 2);
    if (this.dis >= 2.5) {
      this.dis = 0; this.snapT = 1.8; this.noteBuf = [];
      SND.fail(); this.shake = 6; this.toast(tr(STR.snap));
      this.fx.burst(P.x, P.y - 30, false, 10, [40, 30, 26]);
      // the creatures hear it: everything close by rushes in
      for (const e of this.world.enemies) if (!e.dead && e.dying <= 0 && Math.abs(e.x - P.x) < 520) { e.rage = 3; if (e.type === 'crow') e.cd = 0; else if (e.state === 'patrol' || e.state === 'return') { e.state = 'alert'; e.st = .4; } }
    }
  }
  castSkill(k) {
    const W = this.world, P = this.player, S = SKILLS[k];
    if ((this.skillCd[k] || 0) > 0) { SND.noiseHit({ f0: 500, f1: 300, dur: .1, vel: .08 }); return; }
    const mult = (this.save.guardians || []).includes(7) ? .7 : 1;
    this.skillCd[k] = S.cd * mult; this.banner = { kind: k, t: .9, skill: true };
    S.seq.forEach((n, j) => setTimeout(() => SND.pluck(PLAYER_NOTES[n] * 2, { vel: .25 }), j * 40));
    if (k === 'pluck') {
      this.waveFx.push({ x: P.x + P.facing * 20, y: P.y - 26, dir: P.facing, t: 0, hit: new Set() });
      SND.noiseHit({ f0: 2400, f1: 600, dur: .35, vel: .14 });
    } else if (k === 'ripple') {
      P.shield = 5; this.rippleBurst(false);
    } else if (k === 'gale') {
      P.dashT = .24; P.dashDir = P.facing; P.inv = Math.max(P.inv, .34); P.windUsed = false;
      this.fx.windGust(P.x, P.y); SND.noiseHit({ f0: 800, f1: 3000, dur: .3, vel: .16 });
    } else if (k === 'quake') {
      this.shake = 12; SND.boom();
      for (let r = 0; r < 3; r++) this.fx.ring(P.x, P.y - 10, 140 + r * 90, S.color, 1 + r * .2, 4);
      this.fx.dust(P.x, P.y, 14);
      for (const e of W.enemies) {
        if (e.dead || e.dying > 0 || Math.hypot(e.x - P.x, e.y - P.y) > 330) continue;
        if (e.seq.length === 1 || e.type === 'crow') this.purify(e);
        else { e.prog += 2; if (e.prog >= e.seq.length) this.purify(e); else { e.stun = 2.5; e.state = 'chase'; } }
      }
    }
  }
  rippleBurst(blocked) {
    const W = this.world, P = this.player;
    this.fx.ring(P.x, P.y - 24, 160, SKILLS.ripple.color, 1, 3); SND.harmonic(PLAYER_NOTES[4], { vel: .14, decay: 1.6 });
    if (blocked) this.shake = 5;
    for (const e of W.enemies) {
      if (e.dead || e.dying > 0 || Math.hypot(e.x - P.x, e.y - P.y) > 200) continue;
      const dir = Math.sign(e.x - P.x) || 1; e.x += dir * 140; if (e.type !== 'crow') { e.stun = 1.2; if (e.state === 'lunge' || e.state === 'windup') { e.state = 'chase'; e.cd = 2; } } else { e.state = 'back'; }
    }
  }
  updateSkills(dt) {
    const W = this.world, P = this.player;
    for (const k in this.skillCd) this.skillCd[k] = Math.max(0, this.skillCd[k] - dt);
    this.dis = Math.max(0, this.dis - dt * .45); if (this.snapT > 0) this.snapT -= dt;
    if (P.shield > 0) P.shield -= dt;
    for (let i = this.waveFx.length - 1; i >= 0; i--) {
      const w = this.waveFx[i]; w.t += dt; w.x += w.dir * 900 * dt;
      if (w.t > .62) { this.waveFx.splice(i, 1); continue; }
      for (const e of W.enemies) {
        if (e.dead || e.dying > 0 || w.hit.has(e) || Math.abs(e.x - w.x) > 34 + e.r || Math.abs(e.y - w.y) > 70) continue;
        w.hit.add(e);
        if (e.seq.length === 1 || e.type === 'crow') this.purify(e);
        else { e.prog++; if (e.prog >= e.seq.length) this.purify(e); else { e.stun = 1.8; this.fx.ring(e.x, e.y, 50, SKILLS.pluck.color, .5, 2); } }
      }
    }
    if (P.dashT > 0) for (const e of W.enemies) if (!e.dead && e.dying <= 0 && (e.seq.length === 1 || e.type === 'crow') && Math.hypot(e.x - P.x, e.y - (P.y - 22)) < e.r + 26) this.purify(e);
  }
  // ink stains left where a creature dissolves; they soak into the paper and fade
  floorUnder(x, y) { const gy = this.world.neighborTop(x); return isFinite(gy) && gy >= y - 20 ? gy : undefined; }
  stain(x, y, n = 5) {
    const gy = this.world.neighborTop(x);
    if (!isFinite(gy) || gy < y - 20 || gy - y > 420) return;
    this.stains = this.stains || [];
    for (let k = 0; k < n; k++) this.stains.push({ x: x + rr(Math.random, -46, 46), y: gy + rr(Math.random, -1, 2), r: rr(Math.random, 3, 9), age: 0, life: rr(Math.random, 5, 9) });
    if (this.stains.length > 80) this.stains.splice(0, this.stains.length - 80);
  }
  // every landed note is seen, heard and felt: a stroke from the qin, a slash, a kick of the camera
  strikeFx(e, i, final) {
    const P = this.player, q = P.rig && P.rig.J ? P.rig.qinMid(P) : [P.x + P.facing * 12, P.y - 46], sx = q[0], sy = q[1], ang = Math.atan2(e.y - sy, e.x - sx);
    const col = this.world.bloom > .5 ? MELODIES[MELODY_ORDER[Math.min(i, 3)]].color : null;
    this.fx.bolt(sx, sy, e.x, e.y, col);
    this.fx.slash(e.x, e.y, ang, final ? 96 : 66, col, final ? 3 : 2);
    this.kick(Math.cos(ang) * (final ? 9 : 5), Math.sin(ang) * (final ? 9 : 5));
    SND.impact(i, final);
  }
  // the qin itself as a weapon: a two-handed sweep that drives ink back and stuns it (only a note can lay it to rest)
  qinStrike(down = false) {
    const P = this.player, W = this.world;
    if (this.t < (this.atkAt || 0) || P.hp <= 0 || !W) return;
    this.atkAt = this.t + (down ? .3 : .42); P.swingT = .32; P.swingDown = down; P.holdT = 1.6;
    const f = P.facing, cy = P.y - 36;
    SND.strum(f, down);
    this.fx.arc(P.x + f * 6, down ? P.y - 20 : P.y - 34, f, W.bloom > .5 ? [190, 160, 110] : null, down);
    let hits = 0;
    const inBox = (x, y, r) => down ? Math.abs(x - P.x) < 44 + r && y > P.y - 30 - r && y < P.y + 74 + r
      : (x - P.x) * f > -16 && (x - P.x) * f < 96 + r && Math.abs(y - cy) < 64 + r;
    // ink spat by inkstone spirits can be batted back
    for (const b of W.projs) if (!b.dead && !b.mine && inBox(b.x, b.y, 10)) {
      b.mine = true; b.life = 2.5; hits++;
      const o = b.owner;
      if (!down && o && !o.dead && !(o.dying > 0) && (o.x - b.x) * f > 0) {
        // batted straight back along a lob that lands on the spirit that spat it
        const dx = o.x - b.x, dy = o.y - b.y, T = clamp(Math.abs(dx) / 760, .25, .9);
        b.vx = dx / T; b.vy = (dy - .5 * b.g * T * T) / T;
      } else { b.vx = down ? b.vx * .4 : f * Math.max(520, Math.abs(b.vx) * 1.4); b.vy = down ? 520 : -260; }
      this.fx.slash(b.x, b.y, Math.atan2(b.vy, b.vx), 50, [190, 160, 110], 1); SND.impact(2, false);
    }
    // guardian / boss ink, feathers, shards and the stone ball can be batted too (combat hook)
    for (const F of [this.guardian, this.boss]) if (F && F.parry) hits += F.parry(inBox, f, down);
    // a downward strike rebounds off thorns
    if (down && W.thorns.some(t => P.x > t.x - 30 && P.x < t.x + t.w + 30 && t.y > P.y - 20 && t.y < P.y + 80)) hits++;
    for (const e of W.enemies) {
      if (e.dead || e.dying > 0) continue;
      const r = e.r || 16;
      if (!inBox(e.x, e.y, r)) continue;
      hits++;
      const big = (e.seq && e.seq.length > 1) || r > 20;
      e.hitT = .18; e.kb = f * (big ? 380 : 560);
      e.stun = Math.max(e.stun || 0, e.type === 'crow' ? .7 : big ? .6 : .85);
      if (e.type === 'crow') { e.state = 'back'; e.dt = 0; e.cd = Math.max(e.cd || 0, 2.2); }
      else if (e.state === 'windup' || e.state === 'lunge') { e.state = 'chase'; e.st = 0; e.cd = 1.5; }
      const ang = Math.atan2(e.y - cy, e.x - P.x);
      this.fx.slash(e.x, e.y, ang, big ? 80 : 64, null, 2);
      this.fx.splat(e.x, e.y, big ? 8 : 5, f, null, this.floorUnder(e.x, e.y));
    }
    if (hits && down) { P.vy = -680; P.usedWall = 0; P.inv = Math.max(P.inv, .12); this.fx.ring(P.x, P.y + 20, 70, null, .4, 3); }
    if (hits) {
      this.hitStop = Math.max(this.hitStop || 0, .065); this.kick(down ? 0 : f * 7, down ? 6 : 2.5); this.shake = Math.max(this.shake, 3); SND.qinThud();
      if (!this.save.qinHint) { this.save.qinHint = true; this.persist(); this.toast(tr(STR.qinHint)); }
    }
  }
  kick(x, y) { this.kickX = (this.kickX || 0) + x; this.kickY = (this.kickY || 0) + y; }
  purify(e) {
    const big = e.seq.length > 1 || e.r > 20;
    this.hitStop = Math.max(this.hitStop || 0, big ? .09 : .05); this.shake = Math.max(this.shake, big ? 7 : 3);
    this.fx.splat(e.x, e.y, big ? 22 : 12, Math.sign(e.x - this.player.x), null, this.floorUnder(e.x, e.y));
    this.stain(e.x, e.y, big ? 8 : 4);
    e.dying = .01; SND.purify(e.seq[e.seq.length - 1]); bestiaryNote(this, beastOf(e));
    this.fx.release(e.x, e.y, this.world.bloom > .5, MELODIES[MELODY_ORDER[Math.min(e.seq[e.seq.length - 1], 3)]].color);
    this.fx.ring(e.x, e.y, big ? 150 : 90, null, .45, big ? 6 : 4);
    this.fx.burst(e.x, e.y, this.world.bloom > .5, e.seq.length > 1 ? 26 : 16);
    if (e.boss && this.boss) { this.boss.purified++; this.boss.shield = Math.max(0, 1 - this.boss.purified / 6); }
  }
  cast(kind) {
    const W = this.world, P = this.player;
    SND.cast(kind); this.banner = { kind, t: 0 };
    if (kind === 'water') {
      for (const w of W.waters) {
        const d = P.x < w.x ? w.x - P.x : P.x > w.x + w.w ? P.x - w.x - w.w : 0;
        if (d < 700) { w.isHigh = !w.isHigh; for (let k = 0; k < 4; k++) this.fx.ring(clamp(P.x, w.x, w.x + w.w) + (k - 1.5) * 120, w.y, 140, [80, 130, 150], 1.6, 3); }
      }
    } else if (kind === 'wind') {
      if (!P.onGround && P.windUsed) { this.fx.windGust(P.x, P.y); }
      else {
        P.vy = -PHYS.WIND; P.lift = .5; P.windUsed = true; P.onGround = false; P.ground = null; P.y -= 2;
        this.fx.windGust(P.x, P.y);
      }
      for (const d of W.drafts) if (Math.abs(clamp(P.x, d.x, d.x + d.w) - P.x) < 620) { d.on = 8; this.fx.windGust(d.x + d.w / 2, d.bottom - 40); }
      for (const f of W.fogs) if (!f.cleared && Math.abs(f.x + f.w / 2 - P.x) < 540) { f.cleared = true; bestiaryNote(this, 'fog'); this.fx.burst(f.x + f.w / 2, P.y - 40, W.bloom > .5, 20, [60, 56, 50]); }
    } else if (kind === 'mountain') {
      for (const p of W.pillars) if (Math.abs(p.x + p.w / 2 - P.x) < 460) p.raised = !p.raised;
      this.shake = 8;
    } else if (kind === 'moon') {
      W.moonT = 9; this.fx.sparkles(P.x, P.y - 100, 400, 60);
      for (const e of W.enemies) if (!e.dead && e.dying <= 0 && Math.hypot(e.x - P.x, e.y - P.y) < 560) this.purify(e);
    }
    if (this.boss) this.boss.onMelody(kind);
    if (this.guardian) this.guardian.onMelody(kind);
  }
  learn(kind) {
    if (!this.save.melodies.includes(kind)) this.save.melodies.push(kind);
    this.persist();
    this.banner = { kind, t: 0, learned: true };
    SND.success();
    this.bloomTarget = 1; this.ensureGfx();
    SND.music?.play(LEVELS[this.chapter].music, 1);
    this.fx.sparkles(this.player.x, this.player.y - 120, 600, 90);
  }

  // ---------- teaching ----------
  startTeach(npc, kind) { this.teach = { npc, kind, seq: MELODIES[kind].seq, phase: 'demo', k: 0, t: 1.0, i: 0, msg: 'listen' }; }
  updateTeach(dt) {
    const T = this.teach; T.t -= dt;
    if (T.phase === 'demo' && T.t <= 0) {
      if (T.k < T.seq.length) { SND.pluck(PLAYER_NOTES[T.seq[T.k]], { vel: .7, vib: .003 }); this.fx.glyph(T.npc.x + (T.k - 1.5) * 30, T.npc.y - 120, T.seq[T.k], [90, 60, 40]); T.k++; T.t = .72; }
      else { T.phase = 'input'; T.i = 0; T.msg = 'yourTurn'; }
    }
    if (T.phase === 'retry' && T.t <= 0) { T.phase = 'demo'; T.k = 0; T.t = .3; T.msg = 'listen'; }
  }
  teachNote(i) {
    const T = this.teach; if (T.phase !== 'input') return;
    if (i === T.seq[T.i]) { T.i++; if (T.i >= T.seq.length) { this.teach = null; this.scriptBusy = false; } }
    else { SND.fail(); T.phase = 'retry'; T.t = 1.1; T.msg = 'again'; T.i = 0; }
  }

  // ---------- script & dialog ----------
  say(key, cb) { this.dialog = { lines: DIALOG[key], i: 0, ch: 0, cb }; }
  updateDialog(dt, inp) {
    const d = this.dialog, line = tr(d.lines[d.i]);
    d.ch += dt * (LANG === 'zh' ? 34 : 70);
    if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('interact') || this.input.click) {
      if (d.ch < line.length) d.ch = line.length;
      else { d.i++; d.ch = 0; SND.ui(); if (d.i >= d.lines.length) { this.dialog = null; d.cb && d.cb(); } }
    }
  }
  runScript() {
    if (!this.script || this.scriptBusy || this.dialog || this.scriptWait > 0) return;
    const a = this.script.shift();
    if (!a) { this.script = null; return; }
    if (a.say) { this.scriptBusy = true; this.say(a.say, () => { this.scriptBusy = false; }); }
    else if (a.teach) { this.scriptBusy = true; this.startTeach(a.npc, a.teach); }
    else if (a.learn) this.learn(a.learn);
    else if (a.wait) this.scriptWait = a.wait;
  }
  toast(text, dur = 4) { this.toasts.push({ text, t: 0, dur }); }

  // ---------- ending ----------
  beginEnding() {
    this.achieve('ACH_END'); bestiaryNote(this, 'wraith');
    if (PAGES.every((_, i) => this.save.scrolls.includes(i))) this.achieve('ACH_TRUE');
    this.save.finished = true; this.persist();
    this.fadeTarget = 1; SND.music?.stop();
    setTimeout(() => {
      this.state = 'cutscene'; this.fade = 1; this.fadeTarget = 0;
      SND.music?.play('ending', 1); SND.setAmbience('spring');
      this.cut = makeEpilogue(this, () => { this.state = 'credits'; this.credT = 0; this.credArt = this.credArt || paintScene({ colored: true, pavilion: [900, 600, .9], figures: [{ dx: -34, qin: true }, { dx: 30 }], seed: 21 }); });
    }, 1800);
  }
  updateCredits(dt, inp) {
    this.credT += dt;
    if (this.credT > 34 || (this.credT > 3 && inp.pressed('confirm')) || (inp.down('pause') && this.credT > 1)) { this.save.chapter = LEVELS.length - 1; this.save.cp = 0; this.persist(); this.toTitle(); }
  }

  // ---------- camera ----------
  snapCam() { const P = this.player, W = this.world; this.cam.x = clamp(P.x - VW / 2, 0, W.w - VW); this.cam.y = clamp(P.y - VH * .62, 0, W.h - VH); }
  updateCam(dt) {
    const P = this.player, W = this.world, c = this.cam;
    this.lookX = (this.lookX || 0) + ((P.facing * 70 + clamp(P.vx, -400, 400) * .25) - (this.lookX || 0)) * Math.min(1, dt * 2.5);
    const fallLook = !P.onGround && P.vy > 350 ? Math.min(150, (P.vy - 350) * .35) : 0;
    let tx = P.x - VW / 2 + this.lookX, ty = P.y - VH * .62 + fallLook;
    let x0 = 0, x1 = W.w - VW;
    if (this.boss) { x0 = W.arena.x0; x1 = W.arena.x1 - VW; }
    else if (this.guardian && !this.guardian.done) { x0 = this.guardian.def.x0 - 20; x1 = Math.max(x0, this.guardian.def.x1 + 20 - VW); }
    const foc = (this.guardian && this.guardian.camFocus && this.guardian.camFocus()) || (this.boss && this.boss.camFocus && this.boss.camFocus());   // combat hook: lean toward a roaring foe
    if (foc) { tx = lerp(tx, foc[0] - VW / 2, foc[2]); ty = lerp(ty, foc[1] - VH * .5, foc[2]); }
    tx = clamp(tx, x0, x1); ty = clamp(ty, 0, W.h - VH);
    c.x += (tx - c.x) * Math.min(1, dt * 4.5); c.y += (ty - c.y) * Math.min(1, dt * (fallLook > 0 ? 5 : 3.2));
    this.shake = Math.max(0, this.shake - dt * 20);
    if (SND.music && this.state === 'play') SND.music.setCombat(this.inCombat() ? 1 : 0);
    const kd = Math.exp(-dt * 14); this.kickX = (this.kickX || 0) * kd; this.kickY = (this.kickY || 0) * kd; if (this.hurtDark > 0) this.hurtDark -= dt;
  }

  // ---------- menus ----------
  openMenu(type) { this.menuStack.push({ type, idx: 0, tab: 0, sel: 0 }); SND.ui(); }
  closeMenu() { this.menuStack.pop(); SND.ui(); }
  menuItems(m) {
    const s = this.save.settings;
    if (m.type === 'pause') return [['resume', () => this.closeMenu()], ['codex', () => this.openMenu('codex')], ['settings', () => this.openMenu('settings')], ['toTitle', () => { this.menuStack = []; this.toTitle(); }]];
    if (m.type === 'confirm') return [['yes', () => { this.menuStack = []; this.newGame(); }], ['no', () => this.closeMenu()]];
    if (m.type === 'settings') return [
      ['music', null, d => { s.music = clamp(Math.round((s.music + d * .1) * 10) / 10, 0, 1); SND.setVolumes(s.music, s.sfx); }],
      ['sfx', null, d => { s.sfx = clamp(Math.round((s.sfx + d * .1) * 10) / 10, 0, 1); SND.setVolumes(s.music, s.sfx); SND.playNote(2); }],
      ['fullscreen', () => this.setFullscreen(!s.full), () => this.setFullscreen(!s.full)],
      ['hero3d', () => { s.flat = !s.flat; SETTINGS3D.off = s.flat; }, () => { s.flat = !s.flat; SETTINGS3D.off = s.flat; }],
      ['language', () => this.setLang(LANG === 'zh' ? 'en' : 'zh'), () => this.setLang(LANG === 'zh' ? 'en' : 'zh')],
      ['back', () => { this.persist(); this.closeMenu(); }]];
    return [];
  }
  setFullscreen(v) {
    this.save.settings.full = v; this.persist();
    if (NATIVE) NATIVE.setFullscreen(v);
    else if (v && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => this.touch.lockLandscape()).catch(() => { });
    else if (!v && document.fullscreenElement) document.exitFullscreen?.();
  }
  updateMenu(inp) {
    const m = this.menuStack[this.menuStack.length - 1];
    if (m.type === 'codex') return this.updateCodex(m, inp);
    const it = this.menuItems(m);
    if (inp.pressed('down')) { m.idx = (m.idx + 1) % it.length; SND.ui(); }
    if (inp.pressed('up')) { m.idx = (m.idx + it.length - 1) % it.length; SND.ui(); }
    const cur = it[m.idx];
    if (cur[2] && inp.pressed('left')) cur[2](-1);
    if (cur[2] && inp.pressed('right')) cur[2](1);
    if (inp.pressed('confirm') && cur[1]) { SND.uiOk(); cur[1](); }
    else if (inp.pressed('back') || (m.type === 'pause' && inp.pressed('pause') && !inp.pressed('back'))) { this.persist(); this.closeMenu(); }
  }
  updateCodex(m, inp) {
    if (inp.pressed('back') || inp.pressed('codex')) { this.closeMenu(); return; }
    if (inp.pressed('left')) { m.tab = (m.tab + 3) % 4; m.sel = 0; SND.ui(); }
    if (inp.pressed('right')) { m.tab = (m.tab + 1) % 4; m.sel = 0; SND.ui(); }
    const n = [4 + SKILL_ORDER.length, PAGES.length, LEVELS.length, BESTIARY.length][m.tab], cols = 4;
    if (m.tab === 1) {
      if (inp.pressed('down')) m.sel = Math.min(n - 1, m.sel + cols); if (inp.pressed('up')) m.sel = Math.max(0, m.sel - cols);
      if (inp.pressed('interact') || inp.pressed('jump')) { }
    } else { if (inp.pressed('down')) { m.sel = (m.sel + 1) % n; SND.ui(); } if (inp.pressed('up')) { m.sel = (m.sel + n - 1) % n; SND.ui(); } }
    if (m.tab === 1 && (inp.pressed('right') || inp.pressed('left'))) { }
    if (m.tab === 1 && inp.pressed('right')) { }
    if (m.tab === 2 && inp.pressed('confirm')) {
      const avail = m.sel <= Math.min(LEVELS.length - 1, this.save.chapter);
      if (avail) { SND.uiOk(); this.menuStack = []; this.showCard(m.sel, 0); }
    }
  }

  pageCell(x, top, i) { return [x + 120 + (i % 4) * 122, top - 4 + Math.floor(i / 4) * Math.min(56, 448 / Math.ceil(PAGES.length / 4))]; }
  // ---------- tap / click on menus (touch & mouse) ----------
  uiTap(gx, gy) {
    const inBox = (x, y, w, h) => gx >= x && gx <= x + w && gy >= y && gy <= y + h;
    if (this.menuStack.length) {
      const m = this.menuStack[this.menuStack.length - 1];
      if (m.type === 'codex') {
        const x = 120, y = 70, w = VW - 240, h = VH - 140, top = y + 120;
        if (!inBox(x - 16, y - 8, w + 32, h + 16)) { this.closeMenu(); return true; }
        for (let i = 0; i < 4; i++) { const tx = VW / 2 + (i - 1.5) * 190; if (inBox(tx - 92, y + 24, 184, 60)) { if (m.tab !== i) { m.tab = i; m.sel = 0; SND.ui(); } return true; } }
        if (m.tab === 0) { for (let i = 0; i < 4 + SKILL_ORDER.length; i++) if (inBox(x + 40, this.melRowY(top, i) - 24, w - 80, 48)) { m.sel = i; SND.ui(); return true; } }
        else if (m.tab === 1) { for (let i = 0; i < PAGES.length; i++) { const [cx, cy] = this.pageCell(x, top, i); if (inBox(cx - 58, cy - 27, 116, 54)) { m.sel = i; SND.ui(); return true; } } }
        else if (m.tab === 3) { const i = bestiaryHit(gx, gy, x, top); if (i >= 0) { m.sel = i; SND.ui(); } }
        else for (let i = 0; i < LEVELS.length; i++) if (inBox(x + 40, top + i * 46 - 22, w - 80, 46)) {
          if (m.sel === i) { const avail = i <= Math.min(LEVELS.length - 1, this.save.chapter); if (avail) { SND.uiOk(); this.menuStack = []; this.showCard(i, 0); } else SND.fail(); }
          else { m.sel = i; SND.ui(); }
          return true;
        }
        return true;
      }
      const it = this.menuItems(m), w = m.type === 'settings' ? 560 : 420, h = 90 + it.length * 60 + (m.type === 'confirm' ? 50 : 0), x = (VW - w) / 2, y = (VH - h) / 2;
      if (!inBox(x, y, w, h)) { if (m.type !== 'confirm') this.persist(); this.closeMenu(); return true; }
      const yy = y + 100 + (m.type === 'confirm' ? 50 : 0);
      for (let i = 0; i < it.length; i++) if (inBox(x, yy + i * 60 - 30, w, 60)) {
        m.idx = i; const c = it[i];
        if (c[2] && !c[1]) { c[2](gx < VW / 2 ? -1 : 1); SND.ui(); }
        else if (c[1]) { SND.uiOk(); c[1](); }
        return true;
      }
      return true;
    }
    if (this.state === 'title') {
      const it = this.titleItems();
      for (let i = 0; i < it.length; i++) if (inBox(230, 430 + i * 52 - 26, 300, 52)) { this.titleIdx = i; SND.uiOk(); it[i][1](); return true; }
      return true;
    }
    return false;
  }

  // ---------- render ----------
  render() {
    const ctx = this.ctx, s = this.scale * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0c0b0a'; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(s, 0, 0, s, this.ox * this.dpr, this.oy * this.dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    switch (this.state) {
      case 'boot': this.drawBoot(ctx); break;
      case 'title': this.drawTitle(ctx); break;
      case 'cutscene': this.cut.draw(ctx); break;
      case 'card': this.drawCard(ctx); break;
      case 'play': this.drawPlay(ctx); break;
      case 'credits': this.drawCredits(ctx); break;
    }
    if (this.fade > 0.001) { ctx.fillStyle = `rgba(238,230,212,${this.fade})`; ctx.fillRect(0, 0, VW, VH); }
    if (this.menuStack.length) this.drawMenu(ctx, this.menuStack[this.menuStack.length - 1]);
    this.drawToasts(ctx);
    ctx.restore();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.touch.draw(ctx, this.dt || 0);
    this.touch.prompt = false;
  }
  drawBoot(ctx) {
    ctx.drawImage(this.paper, 0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!this.fontsReady) { ctx.fillStyle = ink(.6); ctx.font = '24px serif'; ctx.fillText('……', VW / 2, VH / 2); return; }
    ctx.fillStyle = ink(.9); ctx.font = '120px XWBrush'; ctx.fillText('弦外', VW / 2, VH / 2 - 60);
    drawSeal(ctx, VW / 2 + 150, VH / 2 - 100, 46, '知音');
    ctx.font = '22px XWBody'; ctx.fillStyle = ink(.55 + .3 * Math.sin(this.t * 2.5));
    ctx.fillText(tr(this.touch.enabled ? STR_TOUCH.anyKey : STR.anyKey), VW / 2, VH / 2 + 80);
    ctx.drawImage(this.vignette, 0, 0, VW, VH);
  }
  drawTitle(ctx) {
    const t = this.t;
    ctx.save(); const z = 1.03 + Math.sin(t * .05) * .02; ctx.translate(VW / 2, VH / 2); ctx.scale(z, z); ctx.translate(-VW / 2 + Math.sin(t * .07) * 12, -VH / 2);
    ctx.drawImage(this.titleArt, 0, 0, VW, VH); ctx.restore();
    for (let i = 0; i < 3; i++) { const off = ((t * (8 + i * 5)) % 1600); ctx.globalAlpha = .65; ctx.drawImage(this.mist, -off, 300 + i * 70); ctx.drawImage(this.mist, 1600 - off, 300 + i * 70); }
    ctx.globalAlpha = 1;
    this.fx.drawAmbient(ctx);
    ctx.drawImage(this.vignette, 0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink(.92); ctx.font = '150px XWBrush'; ctx.fillText('弦外', 380, 230);
    drawSeal(ctx, 545, 168, 50, '知音');
    ctx.font = '20px XWBody'; ctx.fillStyle = ink(.6);
    ctx.fillText('B E Y O N D   T H E   S T R I N G S', 380, 335);
    const it = this.titleItems();
    it.forEach(([k], i) => {
      const y = 430 + i * 52, sel = i === this.titleIdx;
      if (sel) { brush(ctx, [[300, y + 4], [380, y + 1], [460, y + 5]], 26, 'rgba(188,56,42,.18)', .1, .3, .3); }
      ctx.font = sel ? '30px XWBody' : '26px XWBody'; ctx.fillStyle = sel ? ink(.95) : ink(.55);
      ctx.fillText(tr(STR[k]), 380, y);
      if (sel) { blob(ctx, 300 - Math.sin(t * 4) * 3, y, 4, 4, rgba(PAL.vermil, .9)); }
    });
    ctx.font = '14px XWBody'; ctx.fillStyle = ink(.4); ctx.textAlign = 'right';
    ctx.fillText('v1.0', VW - 24, VH - 20);
  }
  drawCard(ctx) {
    const c = this.card, ch = CHAPTERS[chOf(c.ch)], sc = SCROLLS[c.ch] || {};
    ctx.drawImage(this.paper, 0, 0, VW, VH);
    const a = clamp(c.t / 1, 0, 1) * (c.loaded ? clamp((5.2 - c.t) / .8, 0, 1) : 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '26px XWBody'; ctx.fillStyle = ink(.6); ctx.fillText(tr(ch.num) + (sc.part ? '  ·  ' + tr(sc.part) : ''), VW / 2, 220);
    ctx.font = LANG === 'zh' ? '110px XWBrush' : '78px XWBrush'; ctx.fillStyle = ink(.92); ctx.fillText(tr(ch.name), VW / 2, 330);
    brush(ctx, [[VW / 2 - 160, 420], [VW / 2, 414], [VW / 2 + 160, 421]], 3, ink(.5));
    if (sc.sub) { ctx.font = BF(34); ctx.fillStyle = ink(.82); ctx.fillText(tr(sc.sub), VW / 2, 466); }
    ctx.font = '24px XWBody'; ctx.fillStyle = ink(.62); ctx.fillText(tr(sc.verse || ch.verse), VW / 2, sc.sub ? 520 : 470);
    drawSeal(ctx, VW / 2 + (LANG === 'zh' ? 230 : 300), 300, 44, ['春', '夏', '秋', '冬', '亭'][chOf(c.ch)]);
    ctx.globalAlpha = 1;
    if (c.t > 1 && !c.loaded) { ctx.font = '18px XWBody'; ctx.fillStyle = c.failed ? rgba(PAL.vermil, .9) : ink(.45); ctx.fillText(tr(c.failed ? STR.loadFail : STR.loading), VW / 2, 620); }
    ctx.drawImage(this.vignette, 0, 0, VW, VH);
  }
  drawCredits(ctx) {
    ctx.drawImage(this.credArt, 0, 0, VW, VH);
    ctx.fillStyle = 'rgba(238,230,212,.55)'; ctx.fillRect(0, 0, VW, VH);
    ctx.drawImage(this.vignette, 0, 0, VW, VH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y0 = VH + 40 - this.credT * 38;
    CREDITS.forEach(([a, b], i) => {
      const y = y0 + i * 90;
      if (i === 0) { ctx.font = '96px XWBrush'; ctx.fillStyle = ink(.92); ctx.fillText(tr(a), VW / 2, y); ctx.font = '22px XWBody'; ctx.fillStyle = ink(.6); ctx.fillText(b, VW / 2, y + 66); return; }
      ctx.font = '22px XWBody'; ctx.fillStyle = ink(.55); ctx.fillText(tr(a), VW / 2, y);
      ctx.font = '26px XWBody'; ctx.fillStyle = ink(.85); ctx.fillText(tr(b), VW / 2, y + 34);
    });
    const endY = y0 + CREDITS.length * 90 + 120;
    ctx.font = '120px XWBrush'; ctx.fillStyle = ink(.9); ctx.fillText(tr(STR.end), VW / 2, Math.max(VH / 2, endY));
    drawSeal(ctx, VW / 2 + 110, Math.max(VH / 2, endY) - 40, 40, '弦外');
  }

  // make sure the painted sets needed this frame exist; on low memory drop the cross-fade and/or resolution
  ensureGfx() {
    const W = this.world; if (!W) return;
    const needC = W.bloom > 0 || (this.bloomTarget || 0) > 0, needI = W.bloom < 1;
    if ((!needC || W.gfxColor) && (!needI || W.gfxInk)) return;
    try {
      if (needC && !W.gfxColor) W.prerender(true);
      if (needI && !W.gfxInk) W.prerender(false);
    } catch (e) {
      console.warn('low memory while painting, skipping cross-fade', e);
      W.dispose();
      if (needC) { W.bloom = 1; this.bloomTarget = 1; }
      for (let k = 0; k < 4; k++) {
        try { W.prerender(needC); return; } catch (e2) { W.dispose(); RS = Math.max(.5, RS * .75); }
      }
    }
  }
  drawPlay(ctx) {
    this.ensureGfx();
    const W = this.world, T = W.T, P = this.player, t = this.t;
    const sx = (Math.random() - .5) * this.shake, sy = (Math.random() - .5) * this.shake;
    const cam = { x: this.cam.x + sx + (this.kickX || 0), y: this.cam.y + sy + (this.kickY || 0) };
    const bloom = W.bloom, gI = W.gfxInk, gC = W.gfxColor;
    // sky
    ctx.drawImage(this.paper, 0, 0, VW, VH);
    if (T.night) {
      const lift = W.theme === 'winter' && this.save.melodies.includes('moon') ? .55 : 1;
      const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, rgba(T.sky[0], T.sky[1] * lift * (1 - bloom * .5))); g.addColorStop(.75, rgba(T.sky[0], T.sky[1] * .45 * lift * (1 - bloom * .5))); g.addColorStop(1, rgba(T.sky[0], .1));
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      const m = T.moon, mx = VW * m.x - cam.x * .03, my = VH * m.y;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 4); mg.addColorStop(0, 'rgba(240,244,255,.35)'); mg.addColorStop(1, 'rgba(240,244,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - m.r * 4, my - m.r * 4, m.r * 8, m.r * 8);
      blob(ctx, mx, my, m.r, m.r, 'rgba(244,244,236,.95)');
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, VH * .75); g.addColorStop(0, rgba(T.sky[0], T.sky[1] * (.4 + bloom * .6))); g.addColorStop(1, rgba(T.sky[0], 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      const s = T.sun, sxp = VW * s.x - cam.x * .02, syp = VH * s.y;
      const halo = ctx.createRadialGradient(sxp, syp, s.r * .6, sxp, syp, s.r * 6);
      halo.addColorStop(0, `rgba(255,${lerp(236, 214, bloom)},${lerp(220, 170, bloom)},${.1 + bloom * .22})`); halo.addColorStop(1, 'rgba(255,230,190,0)');
      ctx.fillStyle = halo; ctx.fillRect(sxp - s.r * 6, syp - s.r * 6, s.r * 12, s.r * 12);
      blob(ctx, sxp, syp, s.r, s.r, `rgba(${lerp(70, 188, bloom)},${lerp(66, 56, bloom)},${lerp(62, 42, bloom)},${lerp(.16, s.a, bloom)})`);
      this.sunPos = [sxp, syp];
    }
    const layerDraw = (g, i, a) => {
      if (!g || a <= 0) return;
      const L = g.layers[i], p = L.p, c = L.c;
      const dy = -(cam.y - 150) * p * .5;
      ctx.globalAlpha = a;
      ctx.drawImage(c, cam.x * p * RS, 0, VW * RS, c.height, 0, dy, VW, c.height / RS);
      ctx.globalAlpha = 1;
    };
    for (let i = 0; i < 3; i++) {
      if (bloom < 1) layerDraw(gI, i, 1);
      if (bloom > 0) layerDraw(gC, i, bloom);
      if (i === 1) for (let k = 0; k < 2; k++) { const off = ((cam.x * .4 + t * (6 + k * 4)) % 1600 + 1600) % 1600; ctx.globalAlpha = T.night ? .25 : .6; ctx.drawImage(this.mist, -off, 300 + k * 60 - (cam.y - 150) * .2); ctx.drawImage(this.mist, 1600 - off, 300 + k * 60 - (cam.y - 150) * .2); ctx.globalAlpha = 1; }
    }
    // world
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    const wDraw = (g, a) => { if (!g || a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(g.world, cam.x * RS, cam.y * RS, VW * RS, VH * RS, cam.x, cam.y, VW, VH); ctx.globalAlpha = 1; };
    if (bloom < 1) wDraw(gI, 1);
    if (bloom > 0) wDraw(gC, bloom);
    const col = bloom > .5, snow = !!T.snow, x0 = cam.x - 100, x1 = cam.x + VW + 100;
    for (const q of this.stains || []) { if (q.x < x0 || q.x > x1) continue; const a = Math.min(1, q.age * 6) * (1 - q.age / q.life); blob(ctx, q.x, q.y, q.r * (1 + q.age * .06), q.r * .32, ink(.55 * a)); }
    const vis = o => o.x + (o.w || 0) > x0 - 200 && o.x < x1 + 200;
    if (W.exit) { const g = ctx.createRadialGradient(W.exit.x, W.exit.y - 98, 0, W.exit.x, W.exit.y - 98, 110); g.addColorStop(0, `rgba(255,236,190,${.35 + Math.sin(t * 2) * .1})`); g.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W.exit.x, W.exit.y - 98, 92, 0, TAU); ctx.fill(); }
    W.drafts.forEach(d => vis(d) && drawDraft(ctx, d, t));
    W.hidden.forEach(h => vis(h) && drawHidden(ctx, h, t));
    W.strings.forEach(q => vis(q) && drawString(ctx, q, t, col));
    W.bells.forEach(b => vis(b) && drawBell(ctx, b, t, col));
    W.clouds.forEach(c => vis(c) && drawCloud(ctx, c, t, col));
    W.drips.forEach(d => vis(d) && drawDrip(ctx, d, t));
    W.pillars.forEach(p => vis(p) && drawPillar(ctx, p, col, snow));
    W.gates.forEach(g => vis(g) && drawGate(ctx, g, col, snow));
    W.cps.forEach(c => vis(c) && drawLantern(ctx, c, t, col));
    W.signs.forEach(s => vis(s) && this.drawSign(ctx, s));
    W.steles.forEach(s => vis(s) && drawStele(ctx, s, t, W.revealed(), s.near));
    W.npcs.forEach(n => vis(n) && (n.folk ? (this.nearNpc === n && drawNPC(ctx, { ...n, kind: '_' }, t, col, true), drawFolk(ctx, n, t, col)) : drawNPC(ctx, n, t, col, this.nearNpc === n)));
    W.scrolls.forEach(s => vis(s) && drawScrollItem(ctx, s, t));
    if (this.nearNpc) this.drawPrompt(ctx, this.nearNpc.x, this.nearNpc.y - 150, STR.talk);
    if (this.teach) this.drawTeach(ctx);
    W.enemies.forEach(e => !e.dead && vis(e) && drawEnemy(ctx, e, t));
    W.projs.forEach(b => drawProj(ctx, b, t));
    if (this.boss) this.boss.draw(ctx, t);
    if (this.guardian) this.guardian.draw(ctx, t);
    if (P.shield > 0) drawShield(ctx, P, t);
    drawPlayer(ctx, P, t);
    this.waveFx.forEach(w => drawSoundWave(ctx, w));
    W.waters.forEach(w => vis(w) && drawWater(ctx, w, t, col, x0, x1, W.theme));
    W.lotus.forEach(l => vis(l) && drawLotus(ctx, l.cx, l.y + 3, l.w, t, col, W.theme === 'winter', l.flower));
    W.fogs.forEach(f => vis(f) && drawFog(ctx, f, t));
    this.fx.draw(ctx); this.fx.drawAmbient(ctx);
    ctx.restore();
    this.drawAtmosphere(ctx, cam, W, T, bloom, t);
    // front parallax
    if (W.front) { const f = W.front, c = f.c, k = RS * .5; ctx.drawImage(c, cam.x * f.p * k, Math.max(0, cam.y * k), VW * k, VH * k, 0, 0, VW, VH); }
    // night
    if (T.night) this.drawDark(ctx, cam);
    if (W.moonT > 0) { ctx.fillStyle = `rgba(220,230,255,${.08 * Math.min(1, W.moonT)})`; ctx.fillRect(0, 0, VW, VH); }
    ctx.drawImage(this.vignette, 0, 0, VW, VH);
    if (this.flashT > 0) { ctx.fillStyle = `rgba(255,250,240,${Math.min(.5, this.flashT * 1.6)})`; ctx.fillRect(0, 0, VW, VH); }
    if (this.hurtDark > 0 && this.player) {
      const k = Math.min(1, this.hurtDark / .3), px = this.player.x - this.cam.x, py = this.player.y - 30 - this.cam.y;
      const g = ctx.createRadialGradient(px, py, 40, px, py, 520); g.addColorStop(0, 'rgba(16,8,6,0)'); g.addColorStop(1, `rgba(16,8,6,${.72 * k})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    if (P.hp === 1 && this.respawnT <= 0) {
      const a = .2 + .12 * Math.sin(t * 5.5), g = ctx.createRadialGradient(VW / 2, VH / 2, VH * .4, VW / 2, VH / 2, VH * .95);
      g.addColorStop(0, 'rgba(120,20,16,0)'); g.addColorStop(1, `rgba(120,20,16,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    this.drawHUD(ctx);
  }
  drawDark(ctx, cam) {
    const W = this.world, P = this.player, d = this.dark.getContext('2d');
    let a = W.theme === 'winter' ? (this.save.melodies.includes('moon') ? .32 : .6) : .45;
    a *= 1 - W.bloom * .8;
    if (W.moonT > 0) a *= .45;
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VW, VH);
    d.fillStyle = `rgba(6,10,24,${a})`; d.fillRect(0, 0, VW, VH);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, R) => { const g = d.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - R, y - R, R * 2, R * 2); };
    hole(P.x - cam.x, P.y - 30 - cam.y, 280);
    W.cps.forEach(c => c.lit && hole(c.x - cam.x, c.y - 44 - cam.y, 190));
    if (W.exit) hole(W.exit.x - cam.x, W.exit.y - 100 - cam.y, 200);
    W.npcs.forEach(n => hole(n.x - cam.x, n.y - 50 - cam.y, 200));
    ctx.drawImage(this.dark, 0, 0);
  }
  drawSign(ctx, s) {
    ctx.fillStyle = 'rgba(120,114,104,.95)'; ctx.strokeStyle = ink(.85); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(s.x - 14, s.y); ctx.lineTo(s.x - 12, s.y - 40); ctx.quadraticCurveTo(s.x, s.y - 50, s.x + 12, s.y - 40); ctx.lineTo(s.x + 14, s.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink(.5); ctx.beginPath(); ctx.moveTo(s.x - 5, s.y - 34); ctx.lineTo(s.x + 5, s.y - 34); ctx.moveTo(s.x - 5, s.y - 24); ctx.lineTo(s.x + 5, s.y - 24); ctx.stroke();
    if (s.a <= 0) return;
    ctx.save(); ctx.globalAlpha = s.a;
    ctx.font = LANG === 'zh' ? '20px XWBody' : '18px XWBody'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = tr((this.input.device === 'touch' && SIGNS_TOUCH[s.key]) || SIGNS[s.key]).split('\n'); const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 40, h = lines.length * 28 + 22;
    const by = s.y - 90 - h / 2;
    ctx.fillStyle = 'rgba(244,238,224,.9)'; ctx.fillRect(s.x - w / 2, by - h / 2, w, h);
    ctx.strokeStyle = ink(.55); ctx.lineWidth = 1.2; ctx.strokeRect(s.x - w / 2, by - h / 2, w, h);
    ctx.fillStyle = ink(.88);
    lines.forEach((l, i) => ctx.fillText(l, s.x, by - (lines.length - 1) * 14 + i * 28));
    ctx.restore();
  }
  drawPrompt(ctx, x, y, label) {
    const key = this.input.device === 'pad' ? 'RT' : this.input.device === 'touch' ? '◎' : 'E';
    this.touch.prompt = true;
    ctx.font = '18px XWBody'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(tr(label)).width + 52;
    ctx.fillStyle = 'rgba(244,238,224,.92)'; ctx.fillRect(x - w / 2, y - 16, w, 32); ctx.strokeStyle = ink(.6); ctx.strokeRect(x - w / 2, y - 16, w, 32);
    ctx.fillStyle = rgba(PAL.vermil, 1); ctx.fillRect(x - w / 2 + 8, y - 11, 24, 22);
    ctx.fillStyle = '#fff'; ctx.font = '15px XWBody'; ctx.fillText(key, x - w / 2 + 20, y + 1);
    ctx.fillStyle = ink(.9); ctx.font = '18px XWBody'; ctx.fillText(tr(label), x + 14, y + 1);
  }
  drawTeach(ctx) {
    const T = this.teach, n = T.npc, x = n.x, y = n.y - 190;
    ctx.fillStyle = 'rgba(244,238,224,.9)'; ctx.fillRect(x - 110, y - 48, 220, 96); ctx.strokeStyle = ink(.6); ctx.lineWidth = 1.2; ctx.strokeRect(x - 110, y - 48, 220, 96);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '20px XWBody';
    ctx.fillStyle = T.msg === 'again' ? rgba(PAL.vermil, 1) : ink(.85);
    ctx.fillText(tr(STR[T.msg]), x, y - 24);
    ctx.font = BF(18); ctx.fillStyle = ink(.6); ctx.fillText('《' + tr(MELODIES[T.kind].name) + '》', x, y + 34);
    T.seq.forEach((nn, i) => {
      const bx = x + (i - 1.5) * 40, by = y + 6;
      const shown = T.phase === 'input' || T.phase === 'retry' || i < T.k;
      if (shown) noteBadge(ctx, bx, by, nn, T.phase === 'input' && i < T.i, 1.1);
      else { ctx.strokeStyle = ink(.4); ctx.beginPath(); ctx.arc(bx, by, 13, 0, TAU); ctx.stroke(); }
    });
  }

  drawHUD(ctx) {
    const P = this.player, W = this.world;
    if (W.T.night) {
      for (const [hx, hy, R] of [[70, 70, 110], [VW - 120, 90, 160]]) { const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R); g.addColorStop(0, 'rgba(238,230,212,.6)'); g.addColorStop(1, 'rgba(238,230,212,0)'); ctx.fillStyle = g; ctx.fillRect(hx - R, hy - R, R * 2, R * 2); }
    }
    // heartstrings
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = BF(18); ctx.fillStyle = ink(.75); ctx.fillText(tr(STR.heart), 34, 38);
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 16, ok = i < P.hp;
      brush(ctx, [[x, 56], [x + 1, 74], [x, 92]], ok ? 4 : 2, ok ? rgba(PAL.vermil, .9) : ink(.2), .2, .2, .3);
    }
    const chPages = W.def.scrolls.map(s => s.idx), got = chPages.filter(i => this.save.scrolls.includes(i)).length;
    if (chPages.length) { ctx.font = '16px XWBody'; ctx.fillStyle = ink(.6); ctx.fillText(`${tr(STR.pages)} ${got}/${chPages.length}`, 34, 116); }
    // melodies
    ctx.textAlign = 'right';
    MELODY_ORDER.filter(m => this.save.melodies.includes(m)).forEach((m, i) => {
      const y = 38 + i * 34, hl = this.banner && this.banner.kind === m ? 1 - this.banner.t / 2.4 : 0;
      ctx.font = BF(20); ctx.fillStyle = hl > 0 ? rgba(PAL.vermil, .6 + hl * .4) : ink(.8);
      ctx.fillText(tr(MELODIES[m].name), VW - 140, y);
      MELODIES[m].seq.forEach((n, k) => { ctx.font = '17px XWBrush'; ctx.fillStyle = ink(.65); ctx.fillText(NOTE_GLYPH[n], VW - 108 + k * 22 + 11, y + 1); });
    });
    // techniques (three-note phrases) with cooldown
    const nm = MELODY_ORDER.filter(m => this.save.melodies.includes(m)).length;
    this.knownSkills().forEach((k, i) => {
      const S = SKILLS[k], y = 38 + nm * 34 + 10 + i * 28, cd = this.skillCd[k] || 0, ready = cd <= 0;
      const hl = this.banner && this.banner.kind === k ? 1 - this.banner.t / 2.4 : 0;
      ctx.font = BF(17); ctx.fillStyle = hl > 0 ? rgba(PAL.vermil, .7 + hl * .3) : ink(ready ? .78 : .35);
      ctx.fillText(tr(S.name), VW - 140, y);
      S.seq.forEach((n, j) => { ctx.font = '15px XWBrush'; ctx.fillStyle = ready ? rgba(PAL.vermil, .8) : ink(.3); ctx.fillText(NOTE_GLYPH[n], VW - 108 + j * 22 + 11, y + 1); });
      if (!ready) { const f = cd / (S.cd * ((this.save.guardians || []).includes(7) ? .7 : 1)); ctx.fillStyle = ink(.25); ctx.fillRect(VW - 104, y + 11, 62 * f, 2); }
    });
    // qin note bar
    if (!this.dialog) {
      const bx = VW / 2 - 210, by = VH - 58, bw = 420, bh = 44;
      ctx.fillStyle = 'rgba(78,50,32,.82)'; ctx.beginPath(); ctx.moveTo(bx + 14, by); ctx.lineTo(bx + bw - 30, by); ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + bh / 2); ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 30, by + bh); ctx.lineTo(bx + 14, by + bh); ctx.quadraticCurveTo(bx, by + bh / 2, bx + 14, by); ctx.fill();
      ctx.strokeStyle = 'rgba(240,220,180,.35)'; ctx.lineWidth = 1;
      const dz = this.dis || 0, snapped = this.snapT > 0;
      if (dz > .05 && !snapped) { ctx.strokeStyle = rgba(PAL.vermil, Math.min(.9, dz * .3)); ctx.lineWidth = 1.2 + dz * .6; }
      for (let k = 0; k < 5; k++) {
        const yy = by + 9 + k * 6.5 + Math.sin(this.t * 60) * this.noteFlash[k] * 1.5 + Math.sin(this.t * 47 + k) * dz * .9;
        if (snapped && k === 2) {   // the middle string hangs broken
          ctx.save(); ctx.strokeStyle = rgba(PAL.vermil, .8); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(bx + 10, yy); ctx.quadraticCurveTo(bx + bw * .3, yy + 4, bx + bw * .46, yy + 14); ctx.moveTo(bx + bw - 6, yy); ctx.quadraticCurveTo(bx + bw * .7, yy + 3, bx + bw * .55, yy + 12); ctx.stroke(); ctx.restore();
          continue;
        }
        ctx.beginPath(); ctx.moveTo(bx + 10, yy); ctx.lineTo(bx + bw - 6, yy); ctx.stroke();
      }
      if (snapped) ctx.globalAlpha = .45;
      const keysKb = ['1', '2', '3', '4', '5'], keysPad = ['LB', 'X', 'Y', 'B', 'RB'];
      for (let i = 0; i < 5; i++) {
        const cx = bx + 52 + i * 79, f = this.noteFlash[i];
        ctx.fillStyle = `rgba(244,238,224,${.85 + f * .15})`; ctx.beginPath(); ctx.arc(cx, by + bh / 2 - 2, 18 + f * 4, 0, TAU); ctx.fill();
        if (f > 0) { ctx.strokeStyle = rgba(PAL.vermil, f); ctx.lineWidth = 2; ctx.stroke(); }
        ctx.textAlign = 'center'; ctx.font = '22px XWBrush'; ctx.fillStyle = f > .3 ? rgba(PAL.vermil, 1) : ink(.92); ctx.fillText(NOTE_GLYPH[i], cx, by + bh / 2 - 1);
        ctx.font = '12px XWBody'; ctx.fillStyle = 'rgba(244,238,224,.85)'; if (this.input.device !== 'touch') ctx.fillText((this.input.device === 'pad' ? keysPad : keysKb)[i], cx + 25, by + bh - 6);
      }
      ctx.globalAlpha = 1;
      if (snapped) { ctx.textAlign = 'center'; ctx.font = BF(22); ctx.fillStyle = rgba(PAL.vermil, .95); ctx.fillText(LANG === 'zh' ? '弦断' : 'Snapped', VW / 2, by - 44); }
      // recent notes
      const now = this.t;
      this.noteBuf.forEach((n, k) => { const a = clamp(1 - (now - n.t) / 3.2, 0, 1); if (a <= 0) return; ctx.font = '20px XWBrush'; ctx.fillStyle = ink(.75 * a); ctx.textAlign = 'center'; ctx.fillText(NOTE_GLYPH[n.n], VW / 2 + (k - (this.noteBuf.length - 1) / 2) * 26, by - 18); });
    }
    if (this.guardian && !this.guardian.done && this.guardian.state !== 'intro') this.guardian.drawHUD(ctx);
    if (this.boss && this.boss.drawHUD) this.boss.drawHUD(ctx);
    if (this.banner) this.drawBanner(ctx);
    if (this.dialog) this.drawDialog(ctx);
    if (this.pageView) this.drawPage(ctx);
  }
  drawBanner(ctx) {
    const b = this.banner, m = MELODIES[b.kind] || SKILLS[b.kind], t = b.t, dur = b.learned && b.skill ? 3.6 : 2.4;
    const a = clamp(t / .3, 0, 1) * clamp((dur - t) / .6, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y = 150;
    brush(ctx, [[VW / 2 - 170, y + 8], [VW / 2, y], [VW / 2 + 170, y + 10]], 70, rgba(m.color, .22), .15, .3, .2);
    ctx.font = BF(72); ctx.fillStyle = ink(.92);
    ctx.fillText(tr(m.name), VW / 2, y);
    if (b.learned) { ctx.font = '22px XWBody'; ctx.fillStyle = ink(.7); ctx.fillText(tr(b.skill ? STR.newSkill : STR.learned) + ' · ' + tr(m.desc), VW / 2, y + 62); if (b.skill) { ctx.font = '26px XWBrush'; ctx.fillStyle = rgba(PAL.vermil, .9); ctx.fillText(m.seq.map(n => NOTE_GLYPH[n]).join(' '), VW / 2, y + 100); } }
    drawSeal(ctx, VW / 2 + (LANG === 'zh' ? 100 : 190), y - 24, 30, b.skill ? '技' : '曲');
    ctx.restore();
  }
  drawDialog(ctx) {
    const d = this.dialog, line = d.lines[d.i], txt = tr(line), sp = tr(SPEAKER[line.s]);
    const x = 140, y = VH - 190, w = VW - 280, h = 150;
    ctx.fillStyle = 'rgba(244,238,224,.95)'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = ink(.75); ctx.lineWidth = 2; ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
    ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
    if (sp) {
      ctx.fillStyle = rgba(PAL.vermil, .95); ctx.font = BF(22); const sw = ctx.measureText(sp).width + 30;
      ctx.fillRect(x + 30, y - 18, sw, 36); ctx.fillStyle = '#fbf6ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sp, x + 30 + sw / 2, y);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = ink(.92);
    ctx.font = LANG === 'zh' ? '26px XWBody' : '22px XWBody';
    const shown = txt.slice(0, Math.floor(d.ch));
    const lines = []; let cur = '';
    const parts = LANG === 'zh' ? [...shown] : shown.split(/(\s+)/);
    for (const p of parts) { if (ctx.measureText(cur + p).width > w - 80 && cur && !(LANG === 'zh' && '，。、；：！？”’）》」…'.includes(p))) { lines.push(cur); cur = p.trimStart(); } else cur += p; }
    lines.push(cur);
    lines.forEach((l, i) => ctx.fillText(l, x + 40, y + 34 + i * (LANG === 'zh' ? 38 : 32)));
    if (d.ch >= txt.length) { blob(ctx, x + w - 40, y + h - 30 + Math.sin(this.t * 5) * 3, 5, 5, rgba(PAL.vermil, .9)); }
  }
  drawPage(ctx) {
    const pv = this.pageView, a = clamp(pv.t / .4, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,18,16,.45)'; ctx.fillRect(0, 0, VW, VH);
    const w = 620, h = 400, x = (VW - w) / 2, y = (VH - h) / 2;
    ctx.fillStyle = 'rgba(244,236,216,1)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(110,70,40,1)'; ctx.fillRect(x - 14, y - 6, 14, h + 12); ctx.fillRect(x + w, y - 6, 14, h + 12);
    ctx.strokeStyle = ink(.6); ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '22px XWBody'; ctx.fillStyle = ink(.55); ctx.fillText(tr(STR.foundPage), VW / 2, y + 50);
    ctx.font = BF(40); ctx.fillStyle = ink(.9); ctx.fillText(tr(STR.tabPage) + ' · ' + (pv.idx + 1), VW / 2, y + 100);
    ctx.font = LANG === 'zh' ? '24px XWBody' : '20px XWBody'; ctx.fillStyle = ink(.85);
    wrapText(ctx, tr(PAGES[pv.idx]), VW / 2, y + 230, w - 110, LANG === 'zh' ? 40 : 30);
    drawSeal(ctx, x + w - 60, y + h - 60, 34, '残');
    ctx.restore();
  }
  drawToasts(ctx) {
    let yy = 40;
    this.toasts.forEach(t => {
      const a = clamp(t.t / .3, 0, 1) * clamp(((t.dur || 4) - t.t) / .5, 0, 1), lines = String(t.text).split('\n');
      ctx.save(); ctx.globalAlpha = a; ctx.font = '20px XWBody'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 70, h = 12 + lines.length * 28, x = VW / 2;
      ctx.fillStyle = 'rgba(244,238,224,.95)'; ctx.fillRect(x - w / 2, yy, w, h); ctx.strokeStyle = ink(.6); ctx.strokeRect(x - w / 2, yy, w, h);
      drawSeal(ctx, x - w / 2 + 22, yy + h / 2, 24, '印'); ctx.fillStyle = ink(.9);
      lines.forEach((l, k) => ctx.fillText(l, x + 12, yy + 20 + k * 28));
      ctx.restore(); yy += h + 10;
    });
  }
  drawMenu(ctx, m) {
    ctx.fillStyle = 'rgba(20,18,16,.5)'; ctx.fillRect(0, 0, VW, VH);
    if (m.type === 'codex') return this.drawCodex(ctx, m);
    const it = this.menuItems(m), s = this.save.settings;
    const w = m.type === 'settings' ? 560 : 420, h = 90 + it.length * 60 + (m.type === 'confirm' ? 50 : 0), x = (VW - w) / 2, y = (VH - h) / 2;
    ctx.drawImage(this.paper, 0, 0, w, h, x, y, w, h);
    ctx.strokeStyle = ink(.8); ctx.lineWidth = 2; ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const title = { pause: STR.resume, settings: STR.settings, confirm: STR.newGame }[m.type];
    ctx.font = BF(34); ctx.fillStyle = ink(.9); ctx.fillText(m.type === 'pause' ? '暂 · 歇' : tr(title), VW / 2, y + 48);
    let yy = y + 100;
    if (m.type === 'confirm') { ctx.font = '22px XWBody'; ctx.fillStyle = ink(.7); ctx.fillText(tr(STR.confirmNew), VW / 2, yy); yy += 50; }
    it.forEach(([k], i) => {
      const sel = i === m.idx, cy = yy + i * 60;
      if (sel) brush(ctx, [[VW / 2 - w * .35, cy + 4], [VW / 2, cy], [VW / 2 + w * .35, cy + 5]], 34, 'rgba(188,56,42,.16)', .1, .3, .3);
      ctx.font = sel ? '27px XWBody' : '24px XWBody'; ctx.fillStyle = sel ? ink(.95) : ink(.6);
      let label = tr(STR[k]);
      if (m.type === 'settings') {
        if (k === 'music' || k === 'sfx') { const v = s[k]; label += '   ' + '◀ ' + '▮'.repeat(Math.round(v * 10)) + '▯'.repeat(10 - Math.round(v * 10)) + ' ▶'; }
        if (k === 'fullscreen') label += '   ' + tr(s.full ? STR.on : STR.off);
        if (k === 'hero3d') label += '   ' + (s.flat ? '2D' : '3D');
        if (k === 'language') label += '   ' + (LANG === 'zh' ? '中文' : 'English');
      }
      ctx.fillText(label, VW / 2, cy);
    });
  }
  melRowY(top, i) { return i < 4 ? top + i * 58 : top + 4 * 58 + 50 + (i - 4) * 46; }
  drawCodex(ctx, m) {
    const x = 120, y = 70, w = VW - 240, h = VH - 140;
    ctx.drawImage(this.paper, 0, 0, w, h, x, y, w, h);
    ctx.fillStyle = 'rgba(110,70,40,1)'; ctx.fillRect(x - 16, y - 8, 16, h + 16); ctx.fillRect(x + w, y - 8, 16, h + 16);
    ctx.strokeStyle = ink(.7); ctx.lineWidth = 1.5; ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['tabMel', 'tabPage', 'tabCh', 'tabBeast'].forEach((k, i) => {
      const tx = VW / 2 + (i - 1.5) * 190, sel = m.tab === i;
      ctx.font = sel ? BF(32) : BF(26); ctx.fillStyle = sel ? ink(.92) : ink(.45); ctx.fillText(tr(STR[k]), tx, y + 54);
      if (sel) brush(ctx, [[tx - 50, y + 78], [tx, y + 75], [tx + 50, y + 79]], 4, rgba(PAL.vermil, .8));
    });
    ctx.font = '15px XWBody'; ctx.fillStyle = ink(.4); ctx.fillText('◀ ▶', x + w - 52, y + 54);
    const top = y + 120;
    if (m.tab === 0) {
      MELODY_ORDER.forEach((k, i) => {
        const M = MELODIES[k], known = this.save.melodies.includes(k), cy = this.melRowY(top, i), sel = m.sel === i;
        if (sel) ctx.fillStyle = 'rgba(188,56,42,.08)', ctx.fillRect(x + 40, cy - 26, w - 80, 52);
        ctx.textAlign = 'left';
        ctx.font = BF(34); ctx.fillStyle = known ? ink(.92) : ink(.3); ctx.fillText(known ? tr(M.name) : tr(STR.unknown), x + 80, cy);
        if (known) {
          M.seq.forEach((n, j) => { noteBadge(ctx, x + 380 + j * 44, cy - 4, n, false, 1.15); ctx.font = '12px XWBody'; ctx.fillStyle = ink(.5); ctx.textAlign = 'center'; ctx.fillText(String(n + 1), x + 380 + j * 44, cy + 19); });
          ctx.textAlign = 'left'; ctx.font = '20px XWBody'; ctx.fillStyle = ink(.7); ctx.fillText(tr(M.desc), x + 590, cy);
        } else { ctx.font = '20px XWBody'; ctx.fillStyle = ink(.4); ctx.fillText(tr(STR.notLearned), x + 380, cy); }
      });
      // techniques
      const known = this.knownSkills(), hy = this.melRowY(top, 4) - 44;
      ctx.textAlign = 'center'; ctx.font = BF(20); ctx.fillStyle = ink(.55); ctx.fillText(tr(STR.skillsHdr), VW / 2, hy);
      brush(ctx, [[VW / 2 - 200, hy + 18], [VW / 2, hy + 16], [VW / 2 + 200, hy + 19]], 1.5, ink(.3));
      SKILL_ORDER.forEach((k, j) => {
        const S = SKILLS[k], i = 4 + j, cy = this.melRowY(top, i), sel = m.sel === i, ok = known.includes(k);
        if (sel) ctx.fillStyle = 'rgba(188,56,42,.08)', ctx.fillRect(x + 40, cy - 22, w - 80, 44);
        ctx.textAlign = 'left'; ctx.font = BF(26); ctx.fillStyle = ok ? ink(.9) : ink(.3); ctx.fillText(ok ? tr(S.name) : tr(STR.unknown), x + 80, cy);
        if (ok) {
          S.seq.forEach((n, q) => noteBadge(ctx, x + 380 + q * 44, cy, n, false, 1));
          ctx.textAlign = 'left'; ctx.font = '18px XWBody'; ctx.fillStyle = ink(.7); const dw = ctx.measureText(tr(S.desc)).width; if (dw > 440) ctx.font = Math.floor(18 * 440 / dw) + 'px XWBody'; ctx.fillText(tr(S.desc), x + 560, cy);
        } else { ctx.font = '18px XWBody'; ctx.fillStyle = ink(.4); ctx.fillText(tr(STR.skillLocked), x + 380, cy); }
      });
    } else if (m.tab === 1) {
      PAGES.forEach((p, i) => {
        const [cx, cy] = this.pageCell(x, top, i), got = this.save.scrolls.includes(i), sel = m.sel === i;
        ctx.fillStyle = got ? 'rgba(244,236,214,1)' : 'rgba(200,192,176,.5)'; ctx.fillRect(cx - 52, cy - 22, 104, 44);
        ctx.strokeStyle = sel ? rgba(PAL.vermil, 1) : ink(.5); ctx.lineWidth = sel ? 3 : 1; ctx.strokeRect(cx - 52, cy - 22, 104, 44);
        ctx.textAlign = 'center'; ctx.font = BF(18); ctx.fillStyle = got ? ink(.85) : ink(.35); ctx.fillText(got ? (tr(STR.tabPage) + ' ' + (i + 1)) : '？', cx, cy);
      });
      const got = this.save.scrolls.includes(m.sel);
      ctx.font = LANG === 'zh' ? '21px XWBody' : '18px XWBody'; ctx.fillStyle = ink(.85); ctx.textAlign = 'center';
      wrapText(ctx, got ? tr(PAGES[m.sel]) : tr(STR.unknown), x + w - 235, top + 150, 380, LANG === 'zh' ? 36 : 28);
      ctx.font = '15px XWBody'; ctx.fillStyle = ink(.5); ctx.fillText(`${this.save.scrolls.length} / ${PAGES.length}`, x + w - 235, y + h - 40);
    } else if (m.tab === 3) drawBestiary(ctx, this, m, x, y, w, h, top);
    else {
      LEVELS.forEach((L, i) => {
        const cy = top - 10 + i * 46, sel = m.sel === i, avail = i <= this.save.chapter, c = CHAPTERS[L.chapter], sc = SCROLLS[i] || {};
        if (sel) ctx.fillStyle = 'rgba(188,56,42,.08)', ctx.fillRect(x + 40, cy - 22, w - 80, 44);
        ctx.textAlign = 'left'; ctx.font = '18px XWBody'; ctx.fillStyle = ink(avail ? .6 : .3); ctx.fillText(tr(c.num) + (sc.part ? ' · ' + tr(sc.part) : ''), x + 80, cy);
        ctx.font = BF(26); ctx.fillStyle = ink(avail ? .92 : .3); ctx.fillText(avail ? tr(c.name) : tr(STR.locked), x + 290, cy);
        ctx.font = '19px XWBody'; ctx.fillStyle = ink(avail ? .65 : .25); ctx.fillText(avail ? tr(sc.sub || c.verse) : '', x + 540, cy);
        if (this.save.done.includes(i)) drawSeal(ctx, x + w - 90, cy, 22, '阅');
        if (this.save.guardians.includes(i)) drawSeal(ctx, x + w - 124, cy, 22, '守');
      });
      ctx.textAlign = 'center'; ctx.font = '16px XWBody'; ctx.fillStyle = ink(.45); ctx.fillText(tr(STR.replayCh) + ' · ' + (this.input.device === 'touch' ? tr(STR_TOUCH.replayKey) : 'Enter'), VW / 2, y + h - 40);
    }
  }
}

function drawSeal(ctx, x, y, s, text) {
  ctx.save();
  ctx.fillStyle = rgba(PAL.vermil, .92);
  ctx.beginPath(); ctx.moveTo(x - s / 2 + 2, y - s / 2); ctx.lineTo(x + s / 2, y - s / 2 + 1); ctx.lineTo(x + s / 2 - 1, y + s / 2); ctx.lineTo(x - s / 2, y + s / 2 - 1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(250,240,230,.95)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const chars = [...text];
  if (chars.length === 1) { ctx.font = `${s * .72}px XWBrush`; ctx.fillText(chars[0], x, y + s * .03); }
  else if (chars.length === 2) { ctx.font = `${s * .44}px XWBrush`; ctx.fillText(chars[0], x, y - s * .2); ctx.fillText(chars[1], x, y + s * .24); }
  ctx.restore();
}

let GAME;
window.addEventListener('load', () => { GAME = new Game(document.getElementById('game')); document.title = tr(STR.title); });
