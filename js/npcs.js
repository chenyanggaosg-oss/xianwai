'use strict';
// ---------- 弦外 villagers & teachers: small rigs in ink-and-colour (工笔) ----------
// Every npc/folk kind of levels.js is drawn here as a tiny rig: a pose solved each frame (two-bone arms,
// breathing torso, nodding head), verlet cloth (the Chain class from rig.js) for sleeves, beards, ribbons,
// blinking eyes, a talk pose while their dialogue is open, and a palette that blends from ink to colour
// with world.bloom.  Static props (rock, plinth, firewood, qin…) are prerendered sprites.
// Entry point: NPCS.draw(ctx, n, t, bloom, near).  Local space: feet at (0,0), facing +x, y down.

const NPCS = (() => {
  const OL = 'rgba(30,25,22,.9)';
  const SPR_S = 3;                         // sprite supersampling
  const sprites = new Map();
  function sprite(key, w, h, ox, oy, fn) {
    let s = sprites.get(key);
    if (!s) {
      const c = makeCanvas(w * SPR_S, h * SPR_S), x = c.getContext('2d');
      x.scale(SPR_S, SPR_S); x.translate(ox, oy); x.lineJoin = x.lineCap = 'round'; fn(x);
      s = { c, w, h, ox, oy }; sprites.set(key, s);
    }
    return s;
  }
  const blit = (ctx, s, x = 0, y = 0, a = 1) => { if (a <= 0) return; if (a < 1) ctx.globalAlpha *= a; ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); if (a < 1) ctx.globalAlpha /= a; };
  // ink + colour sprite pair, crossfaded by bloom
  function pair(ctx, key, w, h, ox, oy, fn, b, x = 0, y = 0) {
    if (b < 1) blit(ctx, sprite(key + ':i', w, h, ox, oy, c => fn(c, false)), x, y);
    if (b > 0) blit(ctx, sprite(key + ':c', w, h, ox, oy, c => fn(c, true)), x, y, b);
  }

  // ---- palettes: { name: [inkRGB, colourRGB, alpha?] } → css strings, cached per bloom step ----
  const PQ = 16;
  function palette(def, b) {
    const q = Math.round(clamp(b, 0, 1) * PQ);
    def._pc = def._pc || [];
    let p = def._pc[q];
    if (!p) {
      p = {}; const k = q / PQ;
      for (const key in def.pal) { const e = def.pal[key], c = mix(e[0], e[1], k); p[key] = rgba(c, e[2] ?? 1); }
      p.k = k; def._pc[q] = p;
    }
    return p;
  }
  // shared skin / hair tones
  const SKIN = [[242, 234, 222], [244, 226, 204]], SKIN_OLD = [[236, 228, 216], [232, 210, 186]], HAIR = [[30, 26, 24], [32, 28, 26]], WHITE = [[236, 234, 228], [240, 238, 232]];

  // ---- drawing primitives (no per-frame allocation) ----
  function ell(ctx, x, y, rx, ry, r = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r, 0, TAU); }
  function fs(ctx, fill, lw = 1.1, ol = OL) { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ol; ctx.stroke(); } }
  function line(ctx, x0, y0, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
  // an outlined tube along s→e→w (arms, legs), two widths
  function tube(ctx, sx, sy, ex, ey, wx, wy, w1, w2, fill, ol = OL) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = ol;
    ctx.lineWidth = w1 + 2.2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = w2 + 2.2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(wx, wy); ctx.stroke();
  }
  // two-bone IK into a reusable joint record: shoulder (sx,sy) → hand target (tx,ty); bend +1 = elbow down/back
  function ik(J, sx, sy, tx, ty, l1, l2, bend) {
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
    const mx = l1 + l2 - .05;
    if (d > mx) { tx = sx + dx / d * mx; ty = sy + dy / d * mx; dx = tx - sx; dy = ty - sy; d = mx; }
    d = Math.max(d, Math.abs(l1 - l2) + .1);
    const a = Math.atan2(dy, dx), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), g = a + bend * A;
    J.sx = sx; J.sy = sy; J.ex = sx + Math.cos(g) * l1; J.ey = sy + Math.sin(g) * l1; J.wx = tx; J.wy = ty;
    return J;
  }
  // a tapered ribbon along a chain (sleeve drapes, ribbons, beards, strings)
  function ribbon(ctx, ch, w0, w1, fill, lw = .9, ol = OL) {
    const p = ch.p, n = p.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)];
      let dx = c.x - a.x, dy = c.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = lerp(w0, w1, i / (n - 1)) * .5;
      if (i) ctx.lineTo(p[i].x - dy * w, p[i].y + dx * w); else ctx.moveTo(p[i].x - dy * w, p[i].y + dx * w);
    }
    for (let i = n - 1; i >= 0; i--) {
      const a = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)];
      let dx = c.x - a.x, dy = c.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = lerp(w0, w1, i / (n - 1)) * .5;
      ctx.lineTo(p[i].x + dy * w, p[i].y - dx * w);
    }
    ctx.closePath(); fs(ctx, fill, lw, ol);
  }
  function strand(ctx, ch, w, col) { const p = ch.p; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); }
  // hanging sleeve: forearm e→w plus a drape held by a chain from the cuff
  function sleeve(ctx, J, ch, w, fill, cuff) {
    const dx = J.wx - J.ex, dy = J.wy - J.ey, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, s = ny < 0 ? -1 : 1;
    const p = ch.p, last = p[p.length - 1];
    ctx.beginPath();
    ctx.moveTo(J.ex - nx * s * w * .5, J.ey - ny * s * w * .5);
    ctx.lineTo(J.wx - nx * s * w * .55, J.wy - ny * s * w * .55);
    ctx.lineTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
    ctx.quadraticCurveTo(last.x - dx * .4, last.y, J.ex + nx * s * w * .6, J.ey + ny * s * w * .6);
    ctx.closePath(); fs(ctx, fill, 1.05);
    if (cuff) { ctx.beginPath(); ctx.moveTo(J.wx - nx * s * w * .55, J.wy - ny * s * w * .55); ctx.lineTo(p[0].x, p[0].y); ctx.lineWidth = 2.2; ctx.strokeStyle = cuff; ctx.stroke(); }
  }
  // a little hand
  function hand(ctx, x, y, r, skin) { ell(ctx, x, y, r, r * .85); fs(ctx, skin, .9); }

  // ---- faces: 3/4 view facing +x, like A-Yin ----
  function eyes(ctx, st, x, y, r, o) {
    const ex = x + r * .42, ey = y + r * (o.eyeY ?? .02);
    if (o.closed || st.blink > 0) {
      ctx.beginPath(); ctx.moveTo(ex - r * .2, ey); ctx.quadraticCurveTo(ex, ey + r * .14, ex + r * .2, ey - r * .02); ctx.lineWidth = .9; ctx.strokeStyle = OL; ctx.stroke();
    } else if (o.squint) {
      ctx.beginPath(); ctx.moveTo(ex - r * .2, ey + r * .04); ctx.quadraticCurveTo(ex, ey - r * .14, ex + r * .2, ey + r * .04); ctx.lineWidth = 1; ctx.strokeStyle = OL; ctx.stroke();
    } else {
      ell(ctx, ex, ey, r * .11, r * .15); ctx.fillStyle = 'rgba(24,20,18,.95)'; ctx.fill();
      ell(ctx, ex + r * .03, ey - r * .06, r * .04, r * .04); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    }
    if (o.brow) { ctx.beginPath(); ctx.moveTo(ex - r * .25, ey - r * .3 + (o.browLift || 0)); ctx.quadraticCurveTo(ex, ey - r * .38 + (o.browLift || 0), ex + r * .25, ey - r * .28); ctx.lineWidth = o.browW || 1; ctx.strokeStyle = o.brow; ctx.stroke(); }
  }
  function mouth(ctx, st, x, y, r, o) {
    const mx = x + r * .62, my = y + r * (o.mouthY ?? .5);
    if (st.mouth > .15) { ell(ctx, mx, my, r * .09, r * .07 + r * .1 * st.mouth); ctx.fillStyle = 'rgba(120,48,40,.85)'; ctx.fill(); }
    else if (o.smile) { ctx.beginPath(); ctx.moveTo(mx - r * .13, my - r * .03); ctx.quadraticCurveTo(mx, my + r * .07, mx + r * .1, my - r * .04); ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(110,52,44,.8)'; ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(mx - r * .1, my); ctx.lineTo(mx + r * .08, my - r * .01); ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(110,52,44,.7)'; ctx.stroke(); }
  }
  function face(ctx, st, P, x, y, r, o = {}) {
    ell(ctx, x, y, r * .96, r); fs(ctx, o.skin || P.skin, 1.1, o.ol || OL);
    // ear on the near side
    ctx.beginPath(); ctx.arc(x - r * .3, y + r * .14, r * .17, -1.2, 1.9); ctx.lineWidth = .7; ctx.strokeStyle = o.ol || OL; ctx.stroke();
    eyes(ctx, st, x, y, r, o);
    if (o.blush !== false) { ell(ctx, x + r * .5, y + r * .38, r * .2, r * .1); ctx.fillStyle = o.blushC || 'rgba(222,120,110,.32)'; ctx.fill(); }
    if (!o.noMouth) mouth(ctx, st, x, y, r, o);
  }
  // breath puffs for the winter folk
  function puffs(ctx, st, t, x, y) {
    const k = (t * .45 + st.seed) % 1; if (k > .55) return;
    const u = k / .55;
    for (let i = 0; i < 3; i++) {
      const v = u - i * .12; if (v <= 0) continue;
      ell(ctx, x + v * 16 + i * 2, y - v * 7, 1.5 + v * 5, 1 + v * 3); ctx.fillStyle = `rgba(250,252,255,${.42 * (1 - v)})`; ctx.fill();
    }
  }

  // ---- per-npc state ----
  const STATE = new WeakMap();
  function state(n) {
    let s = STATE.get(n);
    if (!s) {
      s = { face: 1, fs: 1, talk: 0, speak: 0, mouth: 0, blink: 0, blinkT: 1 + Math.random() * 3, lt: -1, seed: hash(n.x * .37 + n.y), chains: {}, J: [{}, {}, {}, {}], v: {} };
      STATE.set(n, s);
    }
    return s;
  }
  function chain(st, name, n, seg, x, y) { let c = st.chains[name]; if (!c) { c = st.chains[name] = new Chain(n, seg); c.reset(x, y); } return c; }
  const restDown = () => null;
  // step a chain hanging from (ax, ay) in local space
  function hang(st, name, n, seg, ax, ay, dt, wind = 0, g = 420, damp = .86) {
    const c = chain(st, name, n, seg, ax, ay);
    if (dt > 0) c.step(ax, ay, dt, g, Math.pow(damp, dt * 60), null, 0, wind);
    return c;
  }

  // speaker key of each kind (some kinds are reused for other people)
  function who(n) {
    if (n.pre === 'kitePre') return 'kitegirl';
    if (n.pre === 'hunterPre') return 'hunter';
    return n.kind;
  }
  const SPK = { kitegirl: 'kitechild' };

  // ---------------- characters ----------------
  const CH = {};

  // 渔翁 the old fisher — straw cape, bamboo hat, sits on his rock and named A-Yin.  Faces the water (+x).
  CH.fisher = {
    fixed: true,
    pal: { skin: SKIN_OLD, cape: [[150, 144, 132], [146, 128, 82]], capeD: [[104, 98, 90], [104, 88, 54]], robe: [[196, 192, 184], [104, 136, 150]], hat: [[176, 168, 150], [202, 170, 104]], hatD: [[120, 112, 100], [150, 116, 62]], beard: WHITE, rod: [[60, 54, 48], [96, 76, 44]], fish: [[90, 86, 80], [70, 70, 66]] },
    draw(ctx, st, P, t, dt, b) {
      pair(ctx, 'fisher.rock', 110, 50, 55, 40, (c, col) => { paintRockDecor(c, -40, 0, 80, 22, rng(4), col); if (col) { blob(c, -20, -18, 9, 3, 'rgba(96,140,90,.5)'); blob(c, 8, -20, 6, 2.4, 'rgba(96,140,90,.45)'); } }, b);
      const T = st.talk, br = Math.sin(t * 1.6 + st.seed * 6) * .6;
      // a bite now and then: the tip dips and he leans in
      const bite = Math.max(0, Math.sin(t * .55 + st.seed * 4)) ** 24, tip = bite * 10 * (1 - T);
      const hx = -2, hy = -22;                              // seat
      // basket
      pair(ctx, 'fisher.basket', 30, 26, 15, 24, (c, col) => {
        c.fillStyle = col ? 'rgba(170,136,80,1)' : 'rgba(150,142,128,1)'; c.beginPath(); c.moveTo(-9, -16); c.quadraticCurveTo(-11, -2, -6, 0); c.lineTo(6, 0); c.quadraticCurveTo(11, -2, 9, -16); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 1; c.stroke();
        c.strokeStyle = 'rgba(30,25,22,.35)'; c.lineWidth = .7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9 + i * .4, -13 + i * 3.6); c.lineTo(9 - i * .4, -13 + i * 3.6); c.stroke(); }
        c.beginPath(); c.ellipse(0, -16, 8, 2.4, 0, 0, TAU); c.fillStyle = col ? 'rgba(120,90,50,1)' : 'rgba(110,104,96,1)'; c.fill(); c.stroke();
      }, b, -30, -1);
      // legs: thighs forward, shins hanging over the rock face
      tube(ctx, hx, hy, 12, hy - 1, 13, -4, 7, 5.5, P.robe);
      ell(ctx, 15, -3, 4, 2); fs(ctx, P.capeD, .9);
      // body lean: forward, more when the fish bites; turned toward A-Yin while talking
      const lean = .18 + bite * .08 - T * .1;
      const shx = hx + Math.sin(lean) * 22, shy = hy - Math.cos(lean) * 22 + br * .3;
      // straw cape: layered fringe
      ctx.beginPath(); ctx.moveTo(shx - 6, shy - 2); ctx.quadraticCurveTo(shx + 10, shy - 4, shx + 9, shy + 6);
      ctx.lineTo(hx + 13, hy + 3); ctx.lineTo(hx - 15, hy + 5); ctx.quadraticCurveTo(hx - 15, hy - 10, shx - 6, shy - 2); ctx.closePath(); fs(ctx, P.cape);
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const u = i / 8, x0 = lerp(hx - 14, hx + 12, u), y0 = hy + 4 - Math.sin(u * 3) * .5; ctx.moveTo(x0, y0 - 12); ctx.lineTo(x0 - 1.5 + Math.sin(t * 2 + i) * .4, y0 + 3); }
      for (let i = 0; i < 6; i++) { const u = i / 5, x0 = lerp(shx - 8, shx + 9, u); ctx.moveTo(x0, shy + 2); ctx.lineTo(x0 - 1, shy + 11); }
      ctx.lineWidth = .8; ctx.strokeStyle = P.capeD; ctx.stroke();
      // back arm resting on the knee (or raised while talking)
      const J = st.J[0], K = st.J[1];
      ik(J, shx - 3, shy + 3, lerp(10, 4 + Math.sin(t * 3) * 1.5, T), lerp(hy - 4, shy - 4, T), 9, 9, 1);
      tube(ctx, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, 5.5, 4.5, P.capeD); hand(ctx, J.wx, J.wy, 2.6, P.skin);
      // rod in the front hand
      const rx = shx + 14, ry = shy + 8 - tip * .2;
      const tx = rx + 86, ty = ry - 76 + tip + Math.sin(t * 1.3) * 1.2;
      ctx.beginPath(); ctx.moveTo(rx - 10, ry + 6); ctx.quadraticCurveTo(rx + 40, ry - 50 + tip * .5, tx, ty); ctx.lineWidth = 2; ctx.strokeStyle = P.rod; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + 6 + Math.sin(t * .9) * 3, ty + 60, tx + 10 + Math.sin(t * .7) * 4, 44 + tip * .4); ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(30,25,22,.6)'; ctx.stroke();
      ell(ctx, tx + 10 + Math.sin(t * .7) * 4, 44 + tip * .4, 1.6, 2.4); ctx.fillStyle = b > .5 ? 'rgba(188,56,42,.9)' : 'rgba(60,56,52,.9)'; ctx.fill();
      ik(K, shx + 5, shy + 3, rx, ry, 9, 8.5, 1);
      tube(ctx, K.sx, K.sy, K.ex, K.ey, K.wx, K.wy, 5.8, 4.8, P.cape); hand(ctx, K.wx, K.wy, 2.7, P.skin);
      // head: turns back over his shoulder toward A-Yin while talking
      const hxx = shx + 2, hyy = shy - 10 + br * .2 - T * 1.2;
      ctx.save(); ctx.translate(hxx, hyy); ctx.rotate(-.05 + T * -.12 + bite * .08);
      if (st.look < 0 && T > .3) ctx.scale(-1, 1);
      const bd = hang(st, 'beard', 5, 2.6, 3.5, 5, dt, Math.sin(t * 1.7) * 90 + 60);
      ribbon(ctx, bd, 5, 1, P.beard, .8);
      face(ctx, st, P, 0, 0, 7.6, { brow: P.beard, browW: 1.6, squint: T < .5, smile: true, blush: false });
      // long white brows and moustache
      ctx.beginPath(); ctx.moveTo(4, 3.4); ctx.quadraticCurveTo(7, 4.4, 7.5, 7); ctx.lineWidth = 1.6; ctx.strokeStyle = P.beard; ctx.stroke();
      // bamboo hat, tipped up while talking
      ctx.rotate(-T * .18);
      ctx.beginPath(); ctx.moveTo(-17, -3); ctx.quadraticCurveTo(-2, -19, 1, -18); ctx.quadraticCurveTo(4, -19, 19, -3); ctx.quadraticCurveTo(1, -7.5, -17, -3); fs(ctx, P.hat);
      ctx.beginPath(); for (let i = -3; i <= 3; i++) { ctx.moveTo(1, -17.5); ctx.lineTo(1 + i * 5.4, -4.8 + Math.abs(i) * .1); } ctx.lineWidth = .6; ctx.strokeStyle = P.hatD; ctx.stroke();
      ctx.restore();
    },
  };

  // 鹤 the crane — rests on one leg; stands tall and opens its wings a little when it speaks
  CH.crane = {
    pal: { body: [[250, 250, 246], [252, 252, 248]], black: [[34, 30, 28], [30, 28, 28]], crown: [[90, 84, 80], [204, 44, 36]], beak: [[90, 86, 78], [150, 140, 92]], leg: [[60, 56, 52], [70, 66, 62]], shade: [[214, 212, 206], [212, 220, 226]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, br = Math.sin(t * 1.4 + st.seed * 5);
      // a preen every few seconds while idle
      const pr = (1 - T) * Math.max(0, Math.sin(t * .42 + st.seed * 3)) ** 10;
      const by = -40 - T * 4 + br * .6, bx = -2;
      // legs
      ctx.lineCap = 'round';
      line(ctx, 2, by + 8, 2, 0, 2.2, P.leg); line(ctx, 2, 0, 7, 0, 1.4, P.leg); line(ctx, 2, 0, -2, .3, 1.2, P.leg);
      if (T > .05) { const lx = lerp(-1, -6, T), ly = lerp(by + 10, 0, T); line(ctx, -2, by + 8, lx, ly, 2.2, P.leg); if (T > .9) line(ctx, -6, 0, -1, 0, 1.4, P.leg); }
      else { ctx.beginPath(); ctx.moveTo(-1, by + 8); ctx.lineTo(-6, by + 20); ctx.lineTo(1, by + 24); ctx.lineWidth = 2; ctx.strokeStyle = P.leg; ctx.stroke(); }
      // tail: the black drooping secondaries
      const tl = hang(st, 'tail', 4, 4.2, bx - 16, by - 2, dt, Math.sin(t * 1.1) * 40, 300);
      ribbon(ctx, tl, 12, 3, P.black, .8);
      // body
      const wingUp = T * (.35 + .1 * Math.sin(t * 3));
      ell(ctx, bx, by, 21, 12.5, -.08); fs(ctx, P.body, 1.15);
      ctx.beginPath(); ctx.ellipse(bx - 2, by + 4, 16, 6, -.08, .1, Math.PI - .2); ctx.fillStyle = P.shade; ctx.fill();
      // wing: folded, lifting a little while talking
      ctx.save(); ctx.translate(bx + 8, by - 6); ctx.rotate(-wingUp);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -4 - wingUp * 14, -26, 4); ctx.quadraticCurveTo(-14, 9, 0, 6); ctx.closePath(); fs(ctx, P.body, 1);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-8 - i * 4, 2 + i * .6); ctx.lineTo(-11 - i * 4.5, 7 + i * .4); } ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(30,25,22,.35)'; ctx.stroke();
      ctx.restore();
      // neck: an S curve; dips back to preen
      const nx0 = bx + 15, ny0 = by - 6, hx = lerp(lerp(bx + 22, bx + 18, T) + Math.sin(t * .7) * 1.5, bx - 4, pr), hy = lerp(lerp(by - 40, by - 48, T) + br * 1.2, by - 14, pr);
      ctx.beginPath(); ctx.moveTo(nx0, ny0); ctx.bezierCurveTo(nx0 + 12, ny0 - 18, hx - 10 + pr * 10, hy + 26, hx, hy);
      ctx.lineCap = 'round'; ctx.lineWidth = 8.2; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = P.black; ctx.stroke();
      // white nape stripe
      ctx.beginPath(); ctx.moveTo(nx0 + 1, ny0 - 4); ctx.bezierCurveTo(nx0 + 9, ny0 - 18, hx - 12 + pr * 10, hy + 24, hx - 3, hy + 5); ctx.lineWidth = 1.6; ctx.strokeStyle = P.body; ctx.stroke();
      ell(ctx, nx0 + 2, ny0, 5, 6); ctx.fillStyle = P.body; ctx.fill();
      // head
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(pr * 2.2 + T * -.08 + Math.sin(t * .9) * .04);
      ell(ctx, 0, 0, 5.6, 4.6); fs(ctx, P.black, 1);
      ell(ctx, -1.5, 1.6, 3.6, 2.6); ctx.fillStyle = P.body; ctx.fill();
      ell(ctx, -.5, -3.4, 3, 1.8); ctx.fillStyle = P.crown; ctx.fill();
      // beak opens when it speaks
      const op = st.mouth * 2.2;
      ctx.beginPath(); ctx.moveTo(4, -1.4); ctx.lineTo(19, -.4); ctx.lineTo(4, .8); ctx.closePath(); fs(ctx, P.beak, .8);
      ctx.beginPath(); ctx.moveTo(4, 1.2); ctx.lineTo(17, 1.4 + op); ctx.lineTo(4, 2.6); ctx.closePath(); fs(ctx, P.beak, .8);
      if (st.blink > 0) line(ctx, 1, -1, 3.4, -.7, .9, 'rgba(240,240,236,.9)');
      else { ell(ctx, 2.2, -.9, .9, .9); ctx.fillStyle = 'rgba(250,240,200,1)'; ctx.fill(); ell(ctx, 2.3, -.9, .45, .45); ctx.fillStyle = '#111'; ctx.fill(); }
      ctx.restore();
    },
  };

  // 石僧 the stone monk — turned to stone beneath the bell; warms and opens his eyes once he wakes
  function paintMonk(c, col) {
    // plinth
    c.fillStyle = col ? 'rgba(150,144,132,1)' : 'rgba(150,146,138,1)'; c.strokeStyle = OL; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-40, 0); c.lineTo(-36, -13); c.lineTo(36, -13); c.lineTo(40, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(30,25,22,.18)'; c.fillRect(-38, -6, 76, 6);
    c.beginPath(); c.moveTo(-30, -9); c.lineTo(30, -9); c.lineWidth = .6; c.strokeStyle = 'rgba(30,25,22,.4)'; c.stroke();
    // body: a seated cone of robe, crossed legs in front
    const stone = col ? [158, 150, 136] : [156, 152, 144], kasa = col ? [176, 116, 66] : [130, 126, 118];
    c.fillStyle = rgba(stone, 1); c.strokeStyle = OL; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(-6, -58); c.quadraticCurveTo(-22, -46, -26, -26); c.quadraticCurveTo(-34, -18, -30, -13); c.lineTo(30, -13); c.quadraticCurveTo(34, -18, 26, -26); c.quadraticCurveTo(22, -46, 6, -58); c.closePath(); c.fill(); c.stroke();
    // kasaya over one shoulder
    c.fillStyle = rgba(kasa, col ? .9 : .55);
    c.beginPath(); c.moveTo(6, -58); c.quadraticCurveTo(-4, -40, -22, -28); c.lineTo(-27, -16); c.lineTo(20, -16); c.quadraticCurveTo(24, -38, 6, -58); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,25,22,.4)'; c.lineWidth = .8;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(4 - i * 6, -52 + i * 9); c.quadraticCurveTo(10 - i * 3, -36 + i * 5, 18 - i * 2, -18); c.stroke(); }
    // crossed legs
    c.fillStyle = rgba(stone, 1); c.strokeStyle = OL; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(0, -18, 28, 7, 0, Math.PI, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-20, -20); c.quadraticCurveTo(0, -27, 20, -20); c.lineWidth = .8; c.strokeStyle = 'rgba(30,25,22,.45)'; c.stroke();
    // stone grain, cracks and moss
    const r = rng(19);
    c.strokeStyle = 'rgba(30,25,22,.22)'; c.lineWidth = .7;
    for (let i = 0; i < 16; i++) { const x = rr(r, -22, 22), y = rr(r, -54, -16); c.beginPath(); c.moveTo(x, y); c.lineTo(x + rr(r, -3, 3), y + rr(r, 2, 6)); c.stroke(); }
    c.beginPath(); c.moveTo(-12, -44); c.lineTo(-9, -38); c.lineTo(-11, -33); c.lineTo(-7, -27); c.lineWidth = .9; c.strokeStyle = 'rgba(30,25,22,.5)'; c.stroke();
    for (let i = 0; i < 12; i++) { const x = rr(r, -34, 34), y = rr(r, -16, -12); blob(c, x, y, rr(r, 2, 5), rr(r, 1, 2), col ? 'rgba(92,138,84,.6)' : 'rgba(80,80,76,.3)'); }
    for (let i = 0; i < 5; i++) blob(c, rr(r, -24, -12), rr(r, -34, -22), rr(r, 1.5, 3), rr(r, 1, 2), col ? 'rgba(104,146,90,.55)' : 'rgba(80,80,76,.25)');
    // hands resting in the lap (the front one rises when he talks — drawn live)
    blob(c, -4, -23, 6, 3.4, rgba(stone, 1)); c.beginPath(); c.ellipse(-4, -23, 6, 3.4, 0, 0, TAU); c.lineWidth = .9; c.strokeStyle = OL; c.stroke();
  }
  CH.monk = {
    fixed: true,
    pal: { stone: [[156, 152, 144], [158, 150, 136]], stoneD: [[118, 114, 108], [120, 110, 96]], bead: [[70, 66, 62], [176, 52, 40]], glow: [[255, 236, 200], [255, 220, 150]] },
    draw(ctx, st, P, t, dt, b, n) {
      const T = st.talk, awake = n.awake ? 1 : 0;
      st.wake = st.wake == null ? awake : st.wake + (awake - st.wake) * Math.min(1, dt * 1.5);
      const W = st.wake;
      if (W > .01) { const g = sprite('glow.warm', 200, 200, 100, 100, c => { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 100); gr.addColorStop(0, 'rgba(255,224,160,.55)'); gr.addColorStop(1, 'rgba(255,224,160,0)'); c.fillStyle = gr; c.fillRect(-100, -100, 200, 200); }); blit(ctx, g, 0, -44, W * (.6 + Math.sin(t * 2) * .1)); }
      pair(ctx, 'monk.body', 90, 80, 45, 72, paintMonk, b);
      const br = Math.sin(t * .8) * .35 * W;
      // live hand: rests, then rises to the chest in a teaching mudra while he speaks
      const J = st.J[0];
      ik(J, 9, -50 + br, lerp(4, 10, T), lerp(-23, -44, T), 12, 12, 1);
      tube(ctx, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, 6.4, 5, P.stone);
      ell(ctx, J.wx, J.wy, 3.2, 3.6, T * .5); fs(ctx, P.stone, 1);
      if (T > .2) { line(ctx, J.wx + 1, J.wy - 3, J.wx + 1.6, J.wy - 6.5 * T, 1.6, P.stoneD); }
      // prayer beads around the other wrist
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ctx.moveTo(-4 + Math.cos(a) * 6 + 1.1, -21 + Math.sin(a) * 3); ctx.arc(-4 + Math.cos(a) * 6, -21 + Math.sin(a) * 3, 1.1, 0, TAU); } ctx.fillStyle = P.bead; ctx.fill();
      // head
      const hy = -67 + br - T * .6;
      ctx.save(); ctx.translate(0, hy); ctx.rotate(-.04 + T * (.05 + Math.sin(t * 2.2) * .03) * (1 - st.mouth * .5));
      ell(ctx, 0, 0, 9.2, 10); fs(ctx, P.stone, 1.3);
      ell(ctx, -6.5, 2, 1.8, 3.6); fs(ctx, P.stone, .9);
      ell(ctx, 6.5, 2, 1.8, 3.6); fs(ctx, P.stone, .9);
      ctx.beginPath(); ctx.moveTo(-3, -6); ctx.lineTo(-1, -3); ctx.lineTo(-2.4, 0); ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(30,25,22,.45)'; ctx.stroke();
      // closed eyes; a slit of warm light when he wakes
      for (const sx of [-3.4, 3.4]) {
        ctx.beginPath(); ctx.moveTo(sx - 2.2, 1); ctx.quadraticCurveTo(sx, 2.4, sx + 2.2, 1); ctx.lineWidth = 1; ctx.strokeStyle = OL; ctx.stroke();
        if (W > .05 && st.blink <= 0) { ell(ctx, sx, 1.4, 1.6, .55 * W); ctx.fillStyle = `rgba(255,214,140,${.9 * W})`; ctx.fill(); }
      }
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-.6, 4.4); ctx.lineTo(.6, 4.6); ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(30,25,22,.5)'; ctx.stroke();
      if (st.mouth > .2) { ell(ctx, 0, 6.6, 1.4, .6 + st.mouth); ctx.fillStyle = 'rgba(40,34,30,.8)'; ctx.fill(); }
      else line(ctx, -1.5, 6.6, 1.5, 6.6, .8, 'rgba(30,25,22,.55)');
      // the urna and a lichen patch
      ell(ctx, 0, -2.4, .7, .7); ctx.fillStyle = 'rgba(30,25,22,.5)'; ctx.fill();
      if (b > 0) { ell(ctx, -5, -7, 3, 1.5, -.4); ctx.fillStyle = `rgba(104,146,90,${.55 * b})`; ctx.fill(); }
      ctx.restore();
      // dust drifting off the stone when he moves
      if (T > .1) for (let i = 0; i < 4; i++) { const u = (t * .3 + i * .25) % 1; ell(ctx, 12 + Math.sin(i * 7 + t) * 6, -40 + u * 30, .9, .9); ctx.fillStyle = `rgba(150,146,138,${.5 * T * (1 - u)})`; ctx.fill(); }
    },
  };

  // offscreen layer so translucent figures (ghosts) fade as one image
  let ghostL = null;
  // returns null when last frame's image can be reused
  function ghostBegin(ctx, st, t, w, h, ox, oy) {
    ghostL = st.gl || (st.gl = { c: null, x: null, k: 0, t: -1 });
    const m = ctx.getTransform(), k = Math.min(3, Math.max(1, Math.round(Math.hypot(m.a, m.b) * 4) / 4));
    if (ghostL.c && k === ghostL.k && t >= ghostL.t && t - ghostL.t < 1 / 31) return null;
    ghostL.dt = ghostL.t < 0 ? 1 / 60 : clamp(t - ghostL.t, 0, 1 / 15); ghostL.t = t;
    const W = Math.ceil(w * k), H = Math.ceil(h * k);
    if (!ghostL.c || ghostL.c.width < W || ghostL.c.height < H) { ghostL.c = makeCanvas(Math.max(W, ghostL.c ? ghostL.c.width : 0), Math.max(H, ghostL.c ? ghostL.c.height : 0)); ghostL.x = ghostL.c.getContext('2d'); }
    const g = ghostL.x; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W + 2, H + 2);
    g.setTransform(k, 0, 0, k, ox * k, oy * k); g.lineJoin = g.lineCap = 'round'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    ghostL.k = k; ghostL.w = w; ghostL.h = h; ghostL.ox = ox; ghostL.oy = oy; ghostL.W = W; ghostL.H = H;
    return g;
  }
  function ghostEnd(ctx, a, fadeFrom, fresh) {
    const g = ghostL.x, k = ghostL.k;
    if (fresh) {
    // dissolve toward the feet into mist
    const fade = sprite('fade.v', 4, 64, 0, 0, c => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = gr; c.fillRect(0, 0, 4, 64); });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out';
    const y0 = (fadeFrom + ghostL.oy) * k;
    g.drawImage(fade.c, 0, y0, ghostL.W, ghostL.H - y0);
    g.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha *= a;
    ctx.drawImage(ghostL.c, 0, 0, ghostL.W, ghostL.H, -ghostL.ox, -ghostL.oy, ghostL.w, ghostL.h);
    ctx.globalAlpha /= a;
  }

  // 余音 Kutong's echo — thin, ill, the qin across his knees; plucks while he waits
  function paintQin(c, col) {
    c.save(); c.rotate(-.06);
    c.fillStyle = col ? 'rgba(74,44,30,1)' : 'rgba(58,52,48,1)'; c.strokeStyle = OL; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-34, -2.6); c.quadraticCurveTo(-36, 0, -34, 2.6); c.lineTo(30, 2.4); c.quadraticCurveTo(34, 2, 34, 0); c.quadraticCurveTo(34, -2, 30, -2.6); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-34, 2.6); c.lineTo(30, 2.4); c.lineTo(30, 4.4); c.lineTo(-33, 4.6); c.closePath(); c.fillStyle = col ? 'rgba(50,30,22,1)' : 'rgba(40,36,34,1)'; c.fill();
    c.strokeStyle = col ? 'rgba(240,224,180,.75)' : 'rgba(230,226,218,.6)'; c.lineWidth = .35;
    for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(-31, -2 + k * .62); c.lineTo(29, -2 + k * .62); c.stroke(); }
    for (let k = 0; k < 13; k++) blob(c, -24 + k * 3.8, -2.9, .45, .45, col ? 'rgba(232,206,130,1)' : 'rgba(220,216,206,1)');
    c.restore();
  }
  CH.echo = {
    pal: { robe: [[214, 220, 230], [206, 226, 222]], robeD: [[160, 168, 180], [150, 182, 180]], skin: [[236, 236, 236], [240, 230, 214]], hair: [[60, 64, 74], [44, 46, 56]], ol: [[70, 76, 90], [60, 70, 80]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, br = Math.sin(t * 1.2 + st.seed) * .5;
      const g = ghostBegin(ctx, st, t, 150, 130, 75, 112), ol = P.ol;
      if (g) {
      dt = ghostL.dt;
      // sound threads rising off the strings
      // seated body
      g.beginPath(); g.moveTo(-4, -46 + br); g.quadraticCurveTo(-16, -36, -17, -14); g.quadraticCurveTo(-30, -10, -28, -2); g.quadraticCurveTo(0, 3, 30, -2); g.quadraticCurveTo(28, -10, 14, -14); g.quadraticCurveTo(12, -34, 5, -46 + br); g.closePath(); fs(g, P.robe, 1.1, ol);
      g.beginPath(); g.moveTo(3, -45 + br); g.lineTo(-4, -26); g.moveTo(-14, -6); g.quadraticCurveTo(0, -10, 22, -5); g.lineWidth = .8; g.strokeStyle = P.robeD; g.stroke();
      // hair down his back
      const hr = hang(st, 'hair', 6, 4, -5, -58 + br, dt, Math.sin(t * .9) * 60 - 30, 260);
      ribbon(g, hr, 5, 2.5, P.hair, .6, ol);
      // qin on the knees
      pair(g, 'echo.qin', 76, 14, 38, 7, paintQin, b, 6, -12);
      // the strings shimmer where he plucks
      const pl = Math.sin(t * 5.3) > .6 ? 1 : 0;
      // arms: right hand plucks near the bridge, left presses and slides (vibrato)
      const J = st.J[0], K = st.J[1];
      const slide = Math.sin(t * 7) * 1.2 * (1 - T);
      ik(J, -5, -41 + br, lerp(-14 + slide, -10, T), lerp(-15, -18, T), 11, 11, 1);
      g.globalAlpha = .9; tube(g, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, 6, 5, P.robeD, ol); g.globalAlpha = 1;
      hand(g, J.wx, J.wy - 1, 2.6, P.skin);
      const px = lerp(22, 14, T), py = lerp(-16 - pl * 2.5, -30, T);
      ik(K, 5, -41 + br, px, py, 11, 11, 1);
      // wide sleeve hanging from the plucking arm
      const sl = hang(st, 'slv', 4, 3.4, K.wx - 2, K.wy + 2, dt, Math.sin(t * 1.3) * 40, 380);
      sleeve(g, K, sl, 6.5, P.robe, null);
      tube(g, K.sx, K.sy, K.ex, K.ey, K.ex, K.ey, 6.5, 6.5, P.robe, ol);
      hand(g, K.wx + 1, K.wy, 2.5, P.skin);
      if (pl && T < .5) { g.beginPath(); g.moveTo(-26, -13); g.quadraticCurveTo(0, -13 + Math.sin(t * 60) * 1.4, 34, -15); g.lineWidth = .7; g.strokeStyle = 'rgba(255,250,230,.9)'; g.stroke(); }
      // head bowed over the strings, lifts to A-Yin when he speaks
      g.save(); g.translate(1.5, -55 + br); g.rotate(lerp(.32, -.02, T));
      face(g, st, P, 0, 0, 8, { ol, brow: P.hair, closed: T < .3, blush: false, mouthY: .52 });
      // gaunt cheek
      g.beginPath(); g.moveTo(3.5, 3); g.quadraticCurveTo(5, 5.5, 4, 7.2); g.lineWidth = .6; g.strokeStyle = 'rgba(70,76,90,.35)'; g.stroke();
      g.beginPath(); g.moveTo(-8, 1); g.quadraticCurveTo(-8, -9.5, 1, -8.6); g.quadraticCurveTo(7.6, -8, 8, -2); g.quadraticCurveTo(3, -5.6, -1, -4.6); g.quadraticCurveTo(-4, -3, -6, 4); g.closePath(); fs(g, P.hair, .7, ol);
      ell(g, -4, -9, 3.6, 3); fs(g, P.hair, .7, ol);
      line(g, -8, -10.5, 0, -8, .9, 'rgba(200,190,170,.9)');
      g.restore();
      }
      ghostEnd(ctx, .62 + Math.sin(t * 2.3) * .08 + T * .12, -10, !!g);
      // the falling snow catches on him
      for (let i = 0; i < 6; i++) { const u = (t * .12 + i / 6 + st.seed) % 1; ell(ctx, -30 + ((i * 37) % 70) + Math.sin(t + i) * 4, -90 + u * 90, 1.1, 1.1); ctx.fillStyle = `rgba(250,252,255,${.8 * Math.sin(u * Math.PI)})`; ctx.fill(); }
    },
  };

  // ---------- standing people ----------
  // a generic standing body with per-character costume; o: proportions and hooks
  function standing(ctx, st, P, t, dt, b, o) {
    const T = st.talk, br = Math.sin(t * (o.breathF || 1.7) + st.seed * 6);
    const S = o.S, lean = (o.lean || 0) + (o.leanT || 0) * T, bob = br * .45 + (o.bob || 0);
    // spine: hips at (0, -H) leaning by `lean`
    const H = o.hip, shx = Math.sin(lean) * (S - H) + (o.shx || 0), shy = -S + bob;
    const v = st.v; v.shx = shx; v.shy = shy; v.br = br;
    if (o.back) o.back(ctx, st, P, t, dt, b, v);
    // legs
    if (o.legs) o.legs(ctx, st, P, t, dt, b, v);
    // back arm (behind)
    const JB = st.J[0], JF = st.J[1];
    const aB = o.armB(st, t, T, v), aF = o.armF(st, t, T, v);
    ik(JB, shx - o.shW, shy + 2, aB[0], aB[1], o.l1, o.l2, aB[2] ?? 1);
    if (!aB[3]) o.drawArm(ctx, st, P, t, dt, JB, 'B', v);
    // body
    o.body(ctx, st, P, t, dt, b, v);
    if (aB[3]) o.drawArm(ctx, st, P, t, dt, JB, 'B', v);
    // head
    const hx = shx + (o.neckX || 1) + (o.headLean || 0) * T, hy = shy - o.neck + (o.nodT ? Math.sin(t * 2.6) * .4 * T : 0);
    ctx.save(); ctx.translate(hx, hy); ctx.rotate((o.tilt || 0) + (o.tiltT || 0) * T + (st.mouth > .1 ? Math.sin(t * 5) * .03 : 0));
    o.head(ctx, st, P, t, dt, b, v);
    ctx.restore();
    // front arm
    ik(JF, shx + o.shW, shy + 2, aF[0], aF[1], o.l1, o.l2, aF[2] ?? 1);
    o.drawArm(ctx, st, P, t, dt, JF, 'F', v);
    if (o.front) o.front(ctx, st, P, t, dt, b, v);
  }
  // a simple robe/jacket silhouette between shoulders and hem
  function coat(ctx, v, sw, ww, hw, hemY, fill, o = {}) {
    const x = v.shx, y = v.shy, sway = o.sway || 0;
    ctx.beginPath();
    ctx.moveTo(x - sw * .3, y - 2);
    ctx.quadraticCurveTo(x + sw * .9, y - 2.4, x + sw, y + 3);
    ctx.quadraticCurveTo(x + ww + (o.belly || 0), (y + hemY) * .5, hw + sway + (o.fx || 0), hemY);
    ctx.quadraticCurveTo(sway * .5, hemY + (o.hemDip ?? 2), -hw + sway, hemY - (o.hemBack || 0));
    ctx.quadraticCurveTo(x - ww - 1, (y + hemY) * .5, x - sw, y + 3);
    ctx.quadraticCurveTo(x - sw * .9, y - 2.4, x - sw * .3, y - 2);
    ctx.closePath(); fs(ctx, fill, 1.15);
    // a wash of shadow down the back half, like a second layer of colour
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(40,32,28,.1)'; ctx.fillRect(-hw - 12, y - 4, x - 1 + hw + 12, hemY - y + 8);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + sw * .4, y - 4, 3, hemY - y + 8); ctx.restore();
  }
  // crossed collar 交领 and a sash
  function collar(ctx, v, len, col, w = 2.4) {
    ctx.beginPath(); ctx.moveTo(v.shx - 2.5, v.shy - 1.6); ctx.quadraticCurveTo(v.shx + 2, v.shy + len * .5, v.shx + 4.5, v.shy + len);
    ctx.moveTo(v.shx + 3, v.shy - 1.6); ctx.lineTo(v.shx + .8, v.shy + len * .45);
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  }
  function sash(ctx, v, y, w, h, col, tilt = 0) { ctx.beginPath(); ctx.moveTo(v.shx * .5 - w, y - h * .5 + tilt); ctx.lineTo(v.shx * .5 + w + 1, y - h * .5 - tilt); ctx.lineTo(v.shx * .5 + w + 1, y + h * .5 - tilt); ctx.lineTo(v.shx * .5 - w, y + h * .5 + tilt); ctx.closePath(); fs(ctx, col, .9); }
  function folds(ctx, x0, y0, x1, y1, cx, cy, col, w = .8) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
  const FOLD = 'rgba(30,25,22,.28)';
  // arm drawers
  function armTube(fill, w1, w2, skin, r = 2.5) { return (ctx, st, P, t, dt, J) => { tube(ctx, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, w1, w2, P[fill]); hand(ctx, J.wx, J.wy, r, P[skin || 'skin']); }; }
  function armWide(fill, w, cuff, r = 2.4, drape = 4) {
    return (ctx, st, P, t, dt, J, side) => {
      tube(ctx, J.sx, J.sy, J.ex, J.ey, J.ex, J.ey, w, w, P[fill]);
      const dx = J.wx - J.ex, dy = J.wy - J.ey, l = Math.hypot(dx, dy) || 1;
      const sl = hang(st, 'slv' + side, drape, 3.2, J.wx - dx / l * 1.5, J.wy - dy / l * 1.5 + 2.5, dt, Math.sin(t * 1.4 + (side === 'F' ? 1 : 0)) * 50);
      sleeve(ctx, J, sl, w, P[fill], cuff ? P[cuff] : null);
      hand(ctx, J.wx + dx / l * 1.5, J.wy + dy / l * 1.5, r, P.skin);
    };
  }
  // legs: trousers to the knee, bare shins, small feet
  function legsBare(trou, skin, H, kneeY, o = {}) {
    return (ctx, st, P, t, dt, b, v) => {
      const sp = o.spread || 3.2, shift = o.shift ? o.shift(st, t) : 0;
      for (const s of [-1, 1]) {
        const fx = s * sp + shift * (s > 0 ? 1 : .3), kx = s * sp * .8 + shift * .5;
        tube(ctx, s * 2.2, -H, kx, kneeY, kx, kneeY, o.tw || 6.4, o.tw || 6.4, P[trou]);
        tube(ctx, kx, kneeY, fx, -2.4, fx, -2.4, o.sw || 4, o.sw || 4, P[skin]);
        ell(ctx, fx + 1.6, -1.4, 3.4, 1.6); fs(ctx, P[o.shoe || skin], .9);
      }
    };
  }

  // 牧童 the herd boy — two topknots, plays his bamboo flute; waves it at A-Yin when they talk
  CH.child = {
    pal: { skin: SKIN, hair: HAIR, jacket: [[226, 222, 212], [132, 178, 134]], jacketD: [[176, 172, 164], [92, 140, 100]], trou: [[150, 146, 138], [196, 168, 118]], sash: [[74, 70, 66], [188, 56, 42]], hat: [[184, 176, 160], [206, 176, 110]], flute: [[90, 86, 80], [128, 150, 76]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, hop = T > .5 ? Math.max(0, Math.sin(t * 7)) * 1.2 * (st.mouth > .1 ? 1 : .3) : 0, rock = Math.sin(t * 2.4) * (1 - T);
      ctx.save(); ctx.translate(0, -hop);
      standing(ctx, st, P, t, dt, b, {
        S: 31, hip: 17, shW: 3.6, l1: 7, l2: 6.6, neck: 10.5, lean: rock * .02, tilt: lerp(-.12 + Math.sin(t * 4.8) * .04, .02, T), tiltT: 0,
        back(ctx, st, P, t, dt, b, v) {
          // straw hat hanging on his back by a red cord
          ell(ctx, v.shx - 9, v.shy + 7, 4, 10, .35); fs(ctx, P.hat, 1);
          ctx.beginPath(); ctx.moveTo(v.shx - 7, v.shy + 2); ctx.quadraticCurveTo(v.shx - 3, v.shy - 2, v.shx + 2, v.shy - 1); ctx.lineWidth = .9; ctx.strokeStyle = P.sash; ctx.stroke();
        },
        legs: legsBare('trou', 'skin', 17, -9, { spread: 3, tw: 6.2, sw: 3.8, shift: (st, t) => Math.sin(t * 2.4) * .6 * (1 - st.talk) }),
        armB: (st, t, T, v) => [lerp(v.shx + 9, v.shx - 3, T), lerp(v.shy - 5, v.shy + 13, T), 1, T < .5],
        armF: (st, t, T, v) => [lerp(v.shx + 15, v.shx + 13 + Math.sin(t * 9) * 2 * (st.mouth > .1 ? 1 : .4), T), lerp(v.shy - 4, v.shy - 12, T), 1],
        drawArm: armTube('jacket', 4.8, 4, null, 2.2),
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 5.2, 7, 8.6, -14, P.jacket);
          folds(ctx, v.shx - 4, v.shy + 4, -5, -15, v.shx - 6, v.shy + 12, FOLD);
          collar(ctx, v, 9, P.jacketD, 2);
          sash(ctx, v, -18.5, 7.2, 2.6, P.sash);
          const tl = hang(st, 'sash', 4, 2.4, v.shx * .5 - 6, -18, dt, Math.sin(t * 2.2) * 80 - 40);
          ribbon(ctx, tl, 2.2, 1.4, P.sash, .6);
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 8.6, { brow: null, smile: true });
          // fringe + two topknots with red ties
          ctx.beginPath(); ctx.moveTo(-8.4, 1); ctx.quadraticCurveTo(-8.6, -9.2, 1, -8.8); ctx.quadraticCurveTo(7.8, -8, 8.2, -2.6); ctx.quadraticCurveTo(4, -5.2, 1.4, -4.2); ctx.quadraticCurveTo(-3, -3.2, -6, 2.5); ctx.closePath(); fs(ctx, P.hair, .8);
          ell(ctx, -6.2, -8.6, 3.6, 3.4); fs(ctx, P.hair, .8); ell(ctx, 4.4, -9.6, 3.6, 3.4); fs(ctx, P.hair, .8);
          line(ctx, -4.2, -6.8, -3, -5.6, 1.3, P.sash); line(ctx, 2.6, -7.4, 3.4, -6.2, 1.3, P.sash);
        },
        front(ctx, st, P, t, dt, b, v) {
          // the flute: to his lips while idle, swung in his back hand while talking
          const JB = st.J[0], JF = st.J[1], T = st.talk;
          if (T < .5) { const fx = v.shx + 8, fy = v.shy - 10.5; line(ctx, fx - 2, fy + .5, fx + 17, fy + 2.5, 2.2, P.flute); for (let i = 0; i < 3; i++) { ell(ctx, fx + 6 + i * 3, fy + 1.2 + i * .3, .5, .5); ctx.fillStyle = OL; ctx.fill(); } hand(ctx, JB.wx, JB.wy, 2.2, P.skin); hand(ctx, JF.wx, JF.wy, 2.2, P.skin); }
          else { line(ctx, JB.wx - 1, JB.wy - 2, JB.wx + 3, JB.wy + 14, 2.2, P.flute); hand(ctx, JB.wx, JB.wy, 2.2, P.skin); }
          // little notes when he plays
          if (T < .3) { const u = (t * .6 + st.seed) % 1; if (u < .7) { ctx.font = '9px serif'; ctx.fillStyle = `rgba(30,25,22,${.5 * (1 - u / .7)})`; ctx.fillText('♪', v.shx + 24 + u * 8, v.shy - 14 - u * 14); } }
        },
      });
      ctx.restore();
    },
  };

  // 放鸢的孩子 the kite girl — looped braids with ribbons; clutches the reel of her snapped kite string
  CH.kitegirl = {
    pal: { skin: SKIN, hair: HAIR, jacket: [[232, 228, 220], [234, 176, 170]], jacketD: [[186, 182, 176], [196, 120, 116]], skirt: [[168, 164, 156], [150, 186, 162]], ribbon: [[82, 78, 74], [188, 56, 42]], reel: [[96, 90, 84], [150, 104, 60]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk;
      standing(ctx, st, P, t, dt, b, {
        S: 30, hip: 16, shW: 3.4, l1: 6.8, l2: 6.4, neck: 10.5, tilt: lerp(-.32 + Math.sin(t * .6) * .05, .04, T),
        legs(ctx, st, P) { for (const s of [-1, 1]) { tube(ctx, s * 2.4, -10, s * 2.6, -2.6, s * 2.6, -2.6, 3.6, 3.6, P.skin); ell(ctx, s * 2.6 + 1.6, -1.4, 3.2, 1.6); fs(ctx, P.ribbon, .9); } },
        armB: (st, t, T, v) => [v.shx + 5, v.shy + 9, 1, true],
        armF: (st, t, T, v) => [lerp(v.shx + 6, v.shx + 14, T), lerp(v.shy + 8, v.shy - 3 + Math.sin(t * 3) * .8, T), 1],
        drawArm: armTube('jacket', 4.6, 3.8, null, 2.1),
        body(ctx, st, P, t, dt, b, v) {
          // skirt then jacket
          ctx.beginPath(); ctx.moveTo(-6, -17); ctx.quadraticCurveTo(-10, -8, -10 + Math.sin(t * 1.8) * .5, -3); ctx.quadraticCurveTo(0, -1, 10 + Math.sin(t * 1.8) * .5, -3.5); ctx.quadraticCurveTo(9, -9, 6, -17); ctx.closePath(); fs(ctx, P.skirt);
          folds(ctx, -2, -15, -4, -3, -3, -9, FOLD); folds(ctx, 3, -15, 4, -3, 4, -9, FOLD);
          coat(ctx, v, 5, 6.4, 8, -14.5, P.jacket);
          collar(ctx, v, 8, P.jacketD, 2);
          folds(ctx, v.shx - 3, v.shy + 4, -5, -15, v.shx - 5, v.shy + 10, FOLD);
        },
        head(ctx, st, P, t, dt, b, v) {
          // looped braids and their ribbons (behind the face)
          for (const [x, y, k] of [[-6.5, -7, 0], [4, -9, 1]]) {
            const rb = hang(st, 'rb' + k, 5, 2.4, x - 1, y + 1, dt, Math.sin(t * 2.1 + k) * 90 - 50, 320);
            ribbon(ctx, rb, 2, 1.2, P.ribbon, .6);
          }
          ctx.beginPath(); ctx.arc(-8.2, -1, 3.6, 0, TAU); ctx.lineWidth = 2.6; ctx.strokeStyle = P.hair; ctx.stroke();
          face(ctx, st, P, 0, 0, 8.4, { smile: T > .6, brow: null });
          ctx.beginPath(); ctx.moveTo(-8.2, 1.5); ctx.quadraticCurveTo(-8.4, -9, 1, -8.6); ctx.quadraticCurveTo(7.6, -8, 8, -3); ctx.quadraticCurveTo(5, -4, 2, -5.4); ctx.lineTo(1, -3.2); ctx.lineTo(-1, -4.8); ctx.quadraticCurveTo(-4, -3.4, -6, 2.6); ctx.closePath(); fs(ctx, P.hair, .8);
          ell(ctx, -6.5, -8, 3.6, 3.2); fs(ctx, P.hair, .8); ell(ctx, 4, -9.5, 3.4, 3); fs(ctx, P.hair, .8);
          // a tear-shine while she gazes after the kite
          if (T < .5) { ell(ctx, 4.6, 1.6, .6, .9); ctx.fillStyle = 'rgba(170,200,230,.7)'; ctx.fill(); }
        },
        front(ctx, st, P, t, dt, b, v) {
          const J = st.J[1];
          // the reel, and the snapped string fluttering up and away in the wind
          ctx.save(); ctx.translate(J.wx + 1, J.wy); ctx.rotate(.3);
          ctx.fillStyle = P.reel; ctx.fillRect(-1, -4.5, 2, 9); ctx.strokeStyle = OL; ctx.lineWidth = .8; ctx.strokeRect(-1, -4.5, 2, 9);
          ell(ctx, 0, 0, 3.4, 2.4); fs(ctx, P.reel, .8);
          ctx.restore();
          const s = hang(st, 'kstr', 8, 4, J.wx + 2, J.wy - 1, dt, 180 + Math.sin(t * 2.5) * 160, -60, .9);
          strand(ctx, s, .6, 'rgba(30,25,22,.55)');
          hand(ctx, J.wx, J.wy, 2.1, P.skin);
        },
      });
    },
  };

  // 小沙弥 the little novice — sweeps the endless leaves; stops to bow with a hand raised when spoken to
  CH.novice = {
    pal: { skin: SKIN, robe: [[214, 210, 202], [214, 150, 80]], robeD: [[160, 156, 148], [168, 104, 50]], under: [[150, 146, 140], [136, 128, 118]], broom: [[90, 84, 76], [150, 112, 60]], straw: [[120, 114, 104], [180, 150, 90]], leaf: [[100, 96, 92], [196, 78, 40]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, sw = Math.sin(t * 2.2 + st.seed * 3) * (1 - T);
      // leaves skittering by the broom
      for (let i = 0; i < 4; i++) {
        const u = (t * .18 + i * .27 + st.seed) % 1, lx = 12 + i * 7 - u * 18 + sw * 6 * (1 - u), ly = -1 - Math.abs(Math.sin(u * 9 + i)) * 3 * (1 - T);
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(u * 6 + i); ell(ctx, 0, 0, 2.2, 1.1); ctx.fillStyle = P.leaf; ctx.fill(); ctx.restore();
      }
      standing(ctx, st, P, t, dt, b, {
        S: 28, hip: 15, shW: 3.2, l1: 6.6, l2: 6.2, neck: 10, lean: .1 * (1 - T), leanT: .18 * Math.max(0, Math.sin(Math.min(1, st.talkAge * 1.2) * Math.PI)), tilt: .1 * (1 - T), tiltT: .08,
        legs(ctx, st, P) { for (const s of [-1, 1]) { ell(ctx, s * 3 + 1.4, -1.4, 3.2, 1.6); fs(ctx, 'rgba(60,56,52,1)', .8); } },
        armB: (st, t, T, v) => [lerp(v.shx + 9 + sw * 4, v.shx - 2, T), lerp(v.shy + 8, v.shy + 14, T), 1, T < .5],
        armF: (st, t, T, v) => [lerp(v.shx + 11 + sw * 5, v.shx + 7, T), lerp(v.shy + 14, v.shy + 2, T), 1],
        drawArm: armWide('robe', 5, 'robeD', 2, 3),
        back(ctx, st, P, t, dt, b, v) {
          // broom: swept in both hands; held upright at his side while he talks
          const bx = lerp(20 + sw * 8, v.shx - 1, T), byy = lerp(0, 0, T), tx = lerp(v.shx + 2 + sw * 3, v.shx - 3, T), ty = lerp(v.shy - 2, v.shy - 22, T);
          line(ctx, tx, ty, bx, byy - 6, 1.8, P.broom);
          ctx.beginPath(); for (let i = -4; i <= 4; i++) { ctx.moveTo(bx, byy - 7); ctx.lineTo(bx + i * 1.6 + (bx - tx) * .12 + sw * 2 * (1 - T), byy); } ctx.lineWidth = 1; ctx.strokeStyle = P.straw; ctx.stroke();
          line(ctx, bx - 2, byy - 6, bx + 2, byy - 6, 1.6, P.broom);
        },
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 4.8, 7, 9, -1.6, P.robe, { sway: sw * .8, hemDip: 1.4 });
          folds(ctx, v.shx - 2, v.shy + 6, -3 + sw, -3, v.shx - 4, -12, FOLD); folds(ctx, v.shx + 4, v.shy + 8, 6 + sw, -3, v.shx + 6, -12, FOLD);
          collar(ctx, v, 10, P.under, 2.6);
          sash(ctx, v, -13, 6.6, 2, P.robeD);
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 8.6, { closed: T > .3 && T < .95 && st.mouth < .1, smile: true, brow: 'rgba(60,54,50,.6)', browW: .8 });
          // shaved head: a soft grey sheen and three dots
          ctx.beginPath(); ctx.ellipse(0, -.6, 8.2, 8.2, 0, Math.PI * 1.05, TAU * .99); ctx.fillStyle = 'rgba(110,106,104,.22)'; ctx.fill();
          for (let i = 0; i < 3; i++) { ell(ctx, -3 + i * 2.6, -6.6 + Math.abs(i - 1) * .6, .5, .5); ctx.fillStyle = 'rgba(30,25,22,.5)'; ctx.fill(); }
        },
      });
    },
  };

  // 艄公 the ferryman — weathered, gruff; leans on his punting pole and points it at the pool
  CH.ferryman = {
    pal: { skin: [[232, 222, 208], [222, 190, 152]], jacket: [[184, 180, 172], [72, 98, 128]], jacketD: [[132, 128, 122], [48, 66, 92]], trou: [[150, 146, 140], [170, 160, 140]], hat: [[176, 168, 150], [196, 166, 104]], hatD: [[120, 112, 100], [146, 112, 60]], pole: [[66, 60, 54], [120, 96, 60]], hair: HAIR, sash: [[100, 96, 90], [156, 82, 54]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, sh = Math.sin(t * .5 + st.seed * 5);
      // pole: planted ahead of him, swung up to point while talking
      const pa = lerp(-.2 + sh * .02, -.75, T), px = 22 + T * -12, py = lerp(0, -40, T);
      standing(ctx, st, P, t, dt, b, {
        S: 54, hip: 30, shW: 5, l1: 11, l2: 10.5, neck: 12.5, lean: .06 + sh * .02, leanT: .02, tilt: .04, tiltT: -.06,
        back(ctx, st, P, t, dt, b, v) {
          ctx.save(); ctx.translate(px, py); ctx.rotate(pa); line(ctx, 0, 6, 0, -96, 2.4, P.pole); ctx.restore();
        },
        legs: legsBare('trou', 'skin', 30, -15, { spread: 4.4, tw: 8.4, sw: 4.6, shift: (st, t) => sh * 1.2 }),
        armB: (st, t, T, v) => { const d = lerp(56, 62, T); return [px + Math.sin(pa) * d, py - Math.cos(pa) * d, 1, true]; },
        armF: (st, t, T, v) => { const d = 42; return [lerp(px + Math.sin(pa) * d, v.shx + 17, T), lerp(py - Math.cos(pa) * d, v.shy + 5, T), 1]; },
        drawArm: (ctx, st, P, t, dt, J) => { tube(ctx, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, 7.2, 5.2, P.jacket); tube(ctx, J.wx - (J.wx - J.ex) * .3, J.wy - (J.wy - J.ey) * .3, J.wx, J.wy, J.wx, J.wy, 4, 4, P.skin); hand(ctx, J.wx, J.wy, 3, P.skin); },
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 7.4, 9, 11, -25, P.jacket, { hemDip: 2.5 });
          folds(ctx, v.shx - 4, v.shy + 6, -6, -26, v.shx - 7, -36, FOLD); folds(ctx, v.shx + 5, v.shy + 8, 6, -26, v.shx + 7, -36, FOLD);
          collar(ctx, v, 14, P.jacketD, 2.4);
          sash(ctx, v, -28, 10, 3.6, P.sash, .5);
          const tl = hang(st, 'sash', 4, 3, v.shx * .5 - 9, -27, dt, Math.sin(t * 1.7) * 60 - 30);
          ribbon(ctx, tl, 3, 2, P.sash, .7);
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 9, { brow: 'rgba(30,25,22,.9)', browW: 1.8, blush: false, squint: T < .5 });
          // stubble along the jaw
          ctx.beginPath(); ctx.ellipse(.8, 2.4, 8, 7, 0, .1, Math.PI * .85); ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(60,56,52,.28)'; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-8.6, 2); ctx.quadraticCurveTo(-9.4, -6, -2, -8); ctx.lineTo(6, -6.2); ctx.quadraticCurveTo(1, -5, -3, -2); ctx.quadraticCurveTo(-5, 1, -6.6, 4); ctx.closePath(); fs(ctx, P.hair, .8);
          // flat bamboo hat with a chin cord
          ctx.save(); ctx.rotate(T * -.12);
          ctx.beginPath(); ctx.moveTo(-21, -2.6); ctx.quadraticCurveTo(-4, -16, 1, -16.6); ctx.quadraticCurveTo(6, -16, 22, -2.6); ctx.quadraticCurveTo(1, -6.6, -21, -2.6); fs(ctx, P.hat);
          ctx.beginPath(); for (let i = -4; i <= 4; i++) { ctx.moveTo(1, -16); ctx.lineTo(1 + i * 5, -4.4 + Math.abs(i) * .1); } ctx.lineWidth = .55; ctx.strokeStyle = P.hatD; ctx.stroke();
          ctx.restore();
          line(ctx, -5, -4, -3, 8, .6, 'rgba(30,25,22,.5)');
        },
      });
    },
  };

  // 樵夫 the woodcutter — broad, cheerful; firewood frame on his back, axe at his belt; laughs when he talks
  function paintFirewood(c, col) {
    const r = rng(31);
    c.strokeStyle = col ? 'rgba(110,80,50,1)' : 'rgba(80,74,68,1)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-4, 34); c.lineTo(-6, -30); c.moveTo(8, 34); c.lineTo(6, -30); c.moveTo(-6, 10); c.lineTo(8, 10); c.stroke();
    for (let i = 0; i < 11; i++) {
      const x = -12 + i * 2.4 + rr(r, -.6, .6), top = -36 + rr(r, -4, 4), bot = 8 + rr(r, -2, 2);
      c.fillStyle = col ? rgba(mix([150, 110, 66], [110, 76, 46], r()), 1) : rgba(mix([130, 126, 120], [96, 92, 88], r()), 1);
      c.beginPath(); c.moveTo(x - 1.4, bot); c.lineTo(x - 1.1 + rr(r, -1, 1), top); c.lineTo(x + 1.3 + rr(r, -1, 1), top); c.lineTo(x + 1.4, bot); c.closePath(); c.fill();
      c.strokeStyle = OL; c.lineWidth = .6; c.stroke();
      blob(c, x + .1, top, 1.3, .7, col ? 'rgba(200,170,120,1)' : 'rgba(190,186,178,1)');
    }
    c.strokeStyle = col ? 'rgba(170,150,100,1)' : 'rgba(150,146,138,1)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-14, -20); c.quadraticCurveTo(1, -16, 16, -21); c.moveTo(-14, -2); c.quadraticCurveTo(1, 2, 16, -3); c.stroke();
    // a sprig of leaves tucked in
    for (let i = 0; i < 5; i++) blob(c, 10 + i * 1.6, -40 + i * 2, 2.4, 1.1, col ? 'rgba(96,146,80,.9)' : 'rgba(110,106,100,.8)');
  }
  CH.woodcutter = {
    pal: { skin: [[234, 224, 210], [226, 186, 146]], jacket: [[200, 196, 186], [176, 140, 92]], jacketD: [[150, 146, 138], [130, 96, 58]], trou: [[130, 126, 120], [104, 112, 120]], band: [[236, 234, 228], [236, 230, 214]], hair: HAIR, axe: [[70, 66, 62], [108, 82, 52]], blade: [[150, 150, 150], [170, 174, 180]], wrap: [[200, 196, 188], [214, 206, 186]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, laugh = T * (st.mouth > .1 ? 1 : .4);
      // now and then he wipes his brow
      const wipe = (1 - T) * Math.max(0, Math.sin(t * .4 + st.seed * 7)) ** 16;
      standing(ctx, st, P, t, dt, b, {
        S: 54, hip: 30, shW: 6, l1: 11, l2: 10.5, neck: 12.5, lean: .1, leanT: -.08 - laugh * .04 * Math.sin(t * 8), tilt: .02, tiltT: -.14, breathF: 2.1,
        back(ctx, st, P, t, dt, b, v) { pair(ctx, 'wood.bundle', 40, 84, 20, 44, paintFirewood, b, v.shx - 13, v.shy + 7); },
        legs: legsBare('trou', 'skin', 30, -13, { spread: 4.6, tw: 9, sw: 5, shoe: 'wrap' }),
        armB: (st, t, T, v) => [v.shx - 1, v.shy + 9, 1, false],
        armF: (st, t, T, v) => wipe > .05 ? [v.shx + 6, v.shy - 13, 1] : [lerp(v.shx + 3, v.shx + 16, T), lerp(v.shy + 14, v.shy + 2 + Math.sin(t * 4) * 1.5 * laugh, T), 1],
        drawArm: (ctx, st, P, t, dt, J) => { tube(ctx, J.sx, J.sy, J.ex, J.ey, J.ex, J.ey, 8, 8, P.jacket); tube(ctx, J.ex, J.ey, J.wx, J.wy, J.wx, J.wy, 5, 5, P.skin); hand(ctx, J.wx, J.wy, 3.2, P.skin); line(ctx, J.ex - 1, J.ey, J.ex + 1, J.ey + 1, 4.5, P.jacketD); },
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 8.4, 10.6, 11.6, -24, P.jacket, { hemDip: 2.4, belly: 1.4 });
          folds(ctx, v.shx - 4, v.shy + 6, -7, -24, v.shx - 8, -36, FOLD);
          collar(ctx, v, 13, P.jacketD, 2.6);
          // carry straps
          ctx.beginPath(); ctx.moveTo(v.shx - 5, v.shy - 1); ctx.quadraticCurveTo(v.shx + 5, v.shy + 8, v.shx + 3, -30); ctx.lineWidth = 2.2; ctx.strokeStyle = P.jacketD; ctx.stroke();
          sash(ctx, v, -29, 11.6, 3.4, P.trou);
          // axe through the belt
          ctx.save(); ctx.translate(-8, -30); ctx.rotate(.5);
          line(ctx, 0, -6, 0, 16, 2, P.axe);
          ctx.beginPath(); ctx.moveTo(-1, -7); ctx.lineTo(-7, -9); ctx.quadraticCurveTo(-8.6, -4, -7, 1); ctx.lineTo(-1, -2); ctx.closePath(); fs(ctx, P.blade, .8);
          ctx.restore();
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 9.4, { brow: 'rgba(30,25,22,.9)', browW: 1.7, squint: laugh > .3 || wipe > .3, smile: true, blushC: 'rgba(210,110,90,.3)' });
          // short beard
          ctx.beginPath(); ctx.moveTo(-1, 5); ctx.quadraticCurveTo(2, 11.6, 7.4, 6.2); ctx.quadraticCurveTo(5, 8, 3.6, 6.4); ctx.closePath(); fs(ctx, P.hair, .6);
          ctx.beginPath(); ctx.moveTo(-9, 2); ctx.quadraticCurveTo(-9.6, -7, -1, -8.8); ctx.quadraticCurveTo(6, -9, 8.6, -3); ctx.lineTo(-4, -4.2); ctx.quadraticCurveTo(-6, -1, -7, 4); ctx.closePath(); fs(ctx, P.hair, .8);
          // headband with knotted tails
          ctx.beginPath(); ctx.moveTo(-9.4, -3); ctx.quadraticCurveTo(0, -7.6, 9, -3.2); ctx.lineTo(8.8, -.8); ctx.quadraticCurveTo(0, -5, -9.2, -.6); ctx.closePath(); fs(ctx, P.band, .8);
          const k = hang(st, 'band', 4, 2.6, -9, -2, dt, Math.sin(t * 2.3) * 70 - 70, 300);
          ribbon(ctx, k, 2.4, 1.6, P.band, .6);
        },
        front(ctx, st, P, t, dt, b, v) { if (wipe > .2) { ell(ctx, 10, v.shy - 23, 1.3, .8); ctx.fillStyle = 'rgba(160,200,230,.8)'; ctx.fill(); } },
      });
    },
  };

  // 猎户 the hunter — fur hat and padded coat, bow on his back; blows on his hands; points across the lake
  CH.hunter = {
    pal: { skin: [[232, 222, 208], [224, 184, 148]], coat: [[160, 156, 150], [120, 92, 66]], coatD: [[110, 106, 100], [82, 60, 42]], fur: [[226, 222, 214], [214, 196, 168]], trou: [[110, 106, 100], [88, 90, 96]], boot: [[60, 56, 52], [62, 48, 38]], hair: HAIR, bow: [[70, 64, 58], [120, 70, 40]], snow: [[250, 250, 252], [250, 252, 255]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk, rub = (1 - T) * (.5 + .5 * Math.sin(t * 9));
      standing(ctx, st, P, t, dt, b, {
        S: 55, hip: 30, shW: 6, l1: 11, l2: 10.5, neck: 12.5, lean: .06, leanT: .03, tilt: .08 * (1 - T), tiltT: -.04,
        back(ctx, st, P, t, dt, b, v) {
          // bow and quiver across his back
          ctx.save(); ctx.translate(v.shx - 6, v.shy + 12); ctx.rotate(-.5);
          ctx.beginPath(); ctx.moveTo(0, -26); ctx.quadraticCurveTo(-11, 0, 0, 26); ctx.lineWidth = 2.2; ctx.strokeStyle = P.bow; ctx.stroke(); line(ctx, 0, -26, 0, 26, .6, 'rgba(30,25,22,.6)');
          ctx.restore();
          ctx.save(); ctx.translate(v.shx - 9, v.shy + 10); ctx.rotate(.35); ctx.fillStyle = P.coatD; ctx.fillRect(-3, -14, 6, 22); ctx.strokeStyle = OL; ctx.lineWidth = .9; ctx.strokeRect(-3, -14, 6, 22);
          for (let i = 0; i < 3; i++) line(ctx, -1.6 + i * 1.6, -14, -2 + i * 1.8, -20, 1, P.fur);
          ctx.restore();
        },
        legs(ctx, st, P) { for (const s of [-1, 1]) { tube(ctx, s * 2.4, -30, s * 4, -10, s * 4, -10, 8.6, 8.6, P.trou); tube(ctx, s * 4, -12, s * 4.4, -3, s * 4.4, -3, 7, 7, P.boot); ell(ctx, s * 4.4 + 2, -1.6, 4.8, 2); fs(ctx, P.boot, .9); } },
        armB: (st, t, T, v) => [lerp(v.shx + 11, v.shx + 2, T), lerp(v.shy + 6 + rub * .6, v.shy + 16, T), 1, T < .5],
        armF: (st, t, T, v) => [lerp(v.shx + 13, v.shx + 21, T), lerp(v.shy + 5 - rub * .8, v.shy - 3, T), 1],
        drawArm: (ctx, st, P, t, dt, J) => { tube(ctx, J.sx, J.sy, J.ex, J.ey, J.wx, J.wy, 8.6, 7.6, P.coat); const dx = J.wx - J.ex, dy = J.wy - J.ey, l = Math.hypot(dx, dy) || 1; line(ctx, J.wx - dx / l * 2, J.wy - dy / l * 2, J.wx - dx / l * .5, J.wy - dy / l * .5, 8, P.fur); hand(ctx, J.wx + dx / l * 1.5, J.wy + dy / l * 1.5, 3, P.skin); },
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 8.6, 11, 12, -12, P.coat, { hemDip: 2.6 });
          ctx.beginPath(); ctx.moveTo(v.shx + 3, v.shy); ctx.quadraticCurveTo(v.shx + 6, -32, 9, -12.6); ctx.lineWidth = 3.4; ctx.strokeStyle = P.fur; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-12, -12.4); ctx.quadraticCurveTo(0, -9, 12, -12.4); ctx.lineWidth = 3; ctx.strokeStyle = P.fur; ctx.stroke();
          folds(ctx, v.shx - 4, v.shy + 6, -7, -14, v.shx - 8, -30, FOLD);
          sash(ctx, v, -30, 11.5, 3.4, P.coatD);
          // fur collar and snow on the shoulders
          ell(ctx, v.shx, v.shy - 1, 9.6, 4.2); fs(ctx, P.fur, .9);
          ell(ctx, v.shx - 5, v.shy - 2.4, 4, 1.4); ctx.fillStyle = P.snow; ctx.fill();
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 9.2, { brow: 'rgba(30,25,22,.9)', browW: 1.8, blushC: 'rgba(220,100,90,.42)' });
          ctx.beginPath(); ctx.moveTo(-2, 4.4); ctx.quadraticCurveTo(1, 12.6, 7.8, 5.6); ctx.quadraticCurveTo(5.4, 7.8, 3.6, 6); ctx.closePath(); fs(ctx, P.hair, .6);
          // fur hat with ear flaps
          ctx.beginPath(); ctx.moveTo(-9.6, 2); ctx.quadraticCurveTo(-11, -12.6, 1, -12.4); ctx.quadraticCurveTo(10.4, -12, 9.6, -3.2); ctx.lineTo(-4, -4); ctx.closePath(); fs(ctx, P.coatD, .9);
          ctx.beginPath(); ctx.moveTo(-10.4, -4.2); ctx.quadraticCurveTo(0, -8, 10.4, -3.2); ctx.lineWidth = 3.6; ctx.strokeStyle = P.fur; ctx.stroke();
          ell(ctx, -5.6, 2.6, 2.6, 5.4, .1); fs(ctx, P.fur, .8);
          ell(ctx, -1, -11.4, 5.6, 1.6); ctx.fillStyle = P.snow; ctx.fill();
        },
        front(ctx, st, P, t, dt, b, v) { if (st.talk < .6) puffs(ctx, st, t, v.shx + 10, v.shy - 7); else puffs(ctx, st, t + .3, v.shx + 8, v.shy - 9); },
      });
    },
  };

  // 客栈老板娘 the innkeeper — white-haired, a red kerchief; keeps her lantern lit "in case someone comes back"
  CH.lantern = {
    pal: { skin: SKIN_OLD, jacket: [[176, 176, 182], [70, 90, 122]], jacketD: [[126, 126, 132], [48, 62, 90]], trim: [[220, 218, 212], [210, 196, 170]], skirt: [[130, 128, 126], [96, 80, 74]], apron: [[220, 216, 208], [226, 218, 200]], scarf: [[96, 92, 88], [164, 58, 46]], hair: WHITE, pole: [[70, 64, 58], [100, 76, 48]], lamp: [[150, 146, 140], [206, 72, 50]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk;
      const glow = sprite('glow.lamp', 160, 160, 80, 80, c => { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 80); gr.addColorStop(0, 'rgba(255,214,140,.6)'); gr.addColorStop(.4, 'rgba(255,200,120,.22)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = gr; c.fillRect(-80, -80, 160, 160); });
      standing(ctx, st, P, t, dt, b, {
        S: 50, hip: 28, shW: 5, l1: 10, l2: 9.6, neck: 11.5, lean: .14, leanT: -.06, tilt: .08, tiltT: -.1, neckX: 2,
        legs(ctx, st, P) { for (const s of [-1, 1]) { ell(ctx, s * 4 + 2, -1.6, 4, 1.8); fs(ctx, 'rgba(56,50,46,1)', .9); } },
        armB: (st, t, T, v) => [lerp(v.shx + 6, v.shx + 5, T), lerp(v.shy + 18, v.shy + 9, T), 1, true],
        armF: (st, t, T, v) => [lerp(v.shx + 13, v.shx + 16, T), lerp(v.shy + 10, v.shy - 8 + Math.sin(t * 1.6) * .6, T), 1],
        drawArm: armWide('jacket', 7, 'trim', 2.8, 3),
        body(ctx, st, P, t, dt, b, v) {
          // long skirt, padded jacket, apron
          ctx.beginPath(); ctx.moveTo(-8, -26); ctx.quadraticCurveTo(-12, -12, -12, -2.5); ctx.quadraticCurveTo(0, -.6, 12, -2.5); ctx.quadraticCurveTo(11, -14, 9, -26); ctx.closePath(); fs(ctx, P.skirt);
          ctx.beginPath(); ctx.moveTo(1, -26); ctx.lineTo(10.5, -26); ctx.quadraticCurveTo(13, -14, 12.4, -5); ctx.quadraticCurveTo(7, -3.6, 3, -5); ctx.closePath(); fs(ctx, P.apron, .9);
          coat(ctx, v, 8, 10.4, 11.4, -22, P.jacket, { hemDip: 2.4 });
          folds(ctx, v.shx - 3, v.shy + 6, -7, -22, v.shx - 7, -30, FOLD);
          ctx.beginPath(); ctx.moveTo(v.shx - 2.5, v.shy - 1.4); ctx.quadraticCurveTo(v.shx + 4, v.shy + 8, v.shx + 6.4, v.shy + 15); ctx.lineWidth = 2.6; ctx.strokeStyle = P.trim; ctx.stroke();
          line(ctx, -10.6, -22.6, 10.6, -22.4, 2, P.trim);
        },
        head(ctx, st, P, t, dt, b, v) {
          face(ctx, st, P, 0, 0, 8.8, { brow: 'rgba(160,156,150,.9)', browW: 1.2, smile: true, squint: T < .5 && st.mouth < .1 });
          // wrinkles
          ctx.beginPath(); ctx.moveTo(5.8, -1); ctx.lineTo(7.4, -1.6); ctx.moveTo(4.4, 4.8); ctx.quadraticCurveTo(6, 6.4, 7.4, 5.4); ctx.lineWidth = .5; ctx.strokeStyle = 'rgba(30,25,22,.35)'; ctx.stroke();
          // white hair under a kerchief knotted at the nape
          ctx.beginPath(); ctx.moveTo(-8.4, 2.4); ctx.quadraticCurveTo(-9.2, -5, -2, -7.4); ctx.lineTo(5.4, -5); ctx.quadraticCurveTo(-1, -3.6, -5.6, 3.6); ctx.closePath(); fs(ctx, P.hair, .7);
          ctx.beginPath(); ctx.moveTo(-9.8, -1); ctx.quadraticCurveTo(-9, -11.6, 1, -10.4); ctx.quadraticCurveTo(8.4, -9.6, 8.2, -4.4); ctx.quadraticCurveTo(0, -7.6, -6, -2.6); ctx.closePath(); fs(ctx, P.scarf, .9);
          const k = hang(st, 'knot', 3, 2.6, -9.4, -2, dt, Math.sin(t * 1.4) * 40 - 30, 320);
          ribbon(ctx, k, 3, 1.8, P.scarf, .6);
        },
        front(ctx, st, P, t, dt, b, v) {
          const J = st.J[1];
          // a short pole, the lantern swinging beneath it
          const ex = J.wx + 9, ey = J.wy - 10;
          line(ctx, J.wx - 3, J.wy + 3, ex, ey, 1.8, P.pole);
          const c = hang(st, 'lamp', 3, 3.6, ex, ey, dt, Math.sin(t * 1.2) * 60, 520, .97);
          const L = c.p[2];
          line(ctx, ex, ey, L.x, L.y, .7, 'rgba(30,25,22,.7)');
          blit(ctx, glow, L.x, L.y + 7, (.7 + Math.sin(t * 7) * .04 + Math.sin(t * 13) * .03) * (.5 + b * .5));
          ell(ctx, L.x, L.y + 7, 5, 6.4); fs(ctx, P.lamp, .9);
          ell(ctx, L.x, L.y + 7, 2.6, 4.6); ctx.fillStyle = 'rgba(255,226,160,.85)'; ctx.fill();
          line(ctx, L.x - 2.6, L.y + .8, L.x + 2.6, L.y + .8, 1.4, OL); line(ctx, L.x - 2.6, L.y + 13.2, L.x + 2.6, L.y + 13.2, 1.4, OL);
          hand(ctx, J.wx, J.wy, 2.8, P.skin);
          puffs(ctx, st, t, v.shx + 12, v.shy - 7);
        },
      });
    },
  };

  // 旧影 the faded figure under the bell — the painter long ago, rope in hand, counting strikes on his fingers
  CH.memory = {
    pal: { skin: [[236, 236, 236], [244, 232, 214]], robe: [[214, 218, 226], [226, 214, 190]], robeD: [[168, 172, 182], [186, 168, 140]], cap: [[90, 94, 104], [70, 66, 72]], beard: WHITE, rope: [[120, 116, 110], [168, 120, 72]], ol: [[80, 84, 98], [96, 80, 64]] },
    draw(ctx, st, P, t, dt, b) {
      const T = st.talk;
      const g = ghostBegin(ctx, st, t, 120, 160, 60, 130);
      // rope hanging from the bell's striker overhead
      const count = Math.floor(t * .8) % 5, tick = (t * .8) % 1;
      if (g) dt = ghostL.dt;
      if (g) standing(g, st, P, t, dt, b, {
        S: 54, hip: 30, shW: 5, l1: 11, l2: 10.4, neck: 12.6, lean: .02, tilt: lerp(-.1, .02, T),
        back(ctx, st, P, t, dt, b, v) { line(ctx, 15, -130, 15 + Math.sin(t * .9) * 1, v.shy + 6, 1.6, P.rope); },
        armB: (st, t, T, v) => [v.shx + 6, v.shy + 12 - (tick < .2 ? 1.2 : 0), 1, true],
        armF: (st, t, T, v) => [lerp(15, v.shx + 12, T), lerp(v.shy - 6, v.shy + 6, T), 1],
        drawArm: armWide('robe', 7, 'robeD', 2.6, 5),
        body(ctx, st, P, t, dt, b, v) {
          coat(ctx, v, 8, 10, 12.4, -1.6, P.robe, { sway: Math.sin(t * .9) * 1, hemDip: 1.4 });
          folds(ctx, v.shx - 3, v.shy + 6, -6, -3, v.shx - 7, -28, FOLD); folds(ctx, v.shx + 4, v.shy + 10, 7, -3, v.shx + 7, -26, FOLD);
          collar(ctx, v, 16, P.robeD, 2.6);
          sash(ctx, v, -32, 11, 2.4, P.robeD);
        },
        head(ctx, st, P, t, dt, b, v) {
          const bd = hang(st, 'beard', 6, 2.8, 4, 5.5, dt, Math.sin(t * 1.1) * 50 + 30, 380);
          ribbon(ctx, bd, 5.4, 1, P.beard, .6, P.ol);
          face(ctx, st, P, 0, 0, 9, { brow: P.beard, browW: 1.6, blush: false, ol: P.ol, squint: T < .5 });
          ctx.beginPath(); ctx.moveTo(4.6, 4.4); ctx.quadraticCurveTo(7.6, 5.4, 8, 8.6); ctx.lineWidth = 1.5; ctx.strokeStyle = P.beard; ctx.stroke();
          // white hair and a tall square scholar's cap
          ctx.beginPath(); ctx.moveTo(-9, 3); ctx.quadraticCurveTo(-9.8, -5, -3, -7); ctx.lineTo(4, -6); ctx.quadraticCurveTo(-3, -3, -6, 4); ctx.closePath(); fs(ctx, P.beard, .7, P.ol);
          ctx.beginPath(); ctx.moveTo(-8.6, -5); ctx.lineTo(-8, -14); ctx.quadraticCurveTo(-2, -16.4, 4, -13.6); ctx.lineTo(6.6, -6); ctx.quadraticCurveTo(-1, -8.6, -8.6, -5); ctx.closePath(); fs(ctx, P.cap, .9, P.ol);
          line(ctx, -2, -15.4, -1.4, -6.8, .6, 'rgba(200,196,190,.5)');
        },
        front(ctx, st, P, t, dt, b, v) {
          const J = st.J[0];
          // counting fingers on the hand at his chest
          if (st.talk < .5) for (let i = 0; i <= count; i++) line(ctx, J.wx - 1.6 + i * .9, J.wy - 1.5, J.wx - 1.6 + i * 1.1, J.wy - 4 - (i === count && tick < .2 ? 1 : 0), .8, P.skin);
        },
      });
      ghostEnd(ctx, .5 + Math.sin(t * 1.7) * .07 + T * .1, -38, !!g);
    },
  };

  // fallback for unknown kinds: the herd boy without the flute
  function npcDef(n) { return CH[who(n)] || CH[n.kind] || null; }

  // ---- update + draw ----
  function speakerOf(n) { const w = who(n); return SPK[w] || w; }
  function tick(n, st, t, near) {
    let dt = st.lt < 0 ? 1 / 60 : t - st.lt; st.lt = t; dt = clamp(dt, 0, 1 / 20);
    const G = typeof GAME !== 'undefined' ? GAME : null, P = G && G.player;
    const d = G && G.dialog, dist = P ? Math.abs(P.x - n.x) : 1e9, dy = P ? Math.abs(P.y - n.y) : 1e9;
    const line = d && d.lines && d.lines[d.i];
    const close = dist < 240 && dy < 180;
    const talking = !!(d && line && close) || !!(G && G.teach && G.teach.npc === n);
    const speaking = talking && line && line.s === speakerOf(n) && d.ch < (LANG === 'zh' ? line.zh : line.en).length;
    st.talk += ((talking ? 1 : 0) - st.talk) * Math.min(1, dt * 7);
    st.talkAge = talking ? (st.talkAge || 0) + dt : 0;
    st.mouth = speaking ? Math.max(0, Math.sin(t * 17 + Math.sin(t * 5.3) * 2)) : Math.max(0, st.mouth - dt * 8);
    st.blinkT -= dt; if (st.blinkT <= 0) { st.blink = .12; st.blinkT = 1.8 + Math.random() * 3.6; } st.blink -= dt;
    // turn to face A-Yin when she comes close (seated teachers stay put)
    const def = npcDef(n);
    st.look = P ? Math.sign(P.x - n.x) || 1 : 1;
    if (!def.fixed && P && dist < 320 && Math.abs(P.x - n.x) > 12) st.face = st.look;
    st.fs += (st.face - st.fs) * Math.min(1, dt * 12);
    return dt;
  }
  function draw(ctx, n, t, bloom, near) {
    const def = npcDef(n);
    if (!def) return false;
    const st = state(n), dt = tick(n, st, t, near), P = palette(def, bloom);
    ctx.save(); ctx.translate(n.x, n.y);
    if (near) blit(ctx, sprite('glow.near', 200, 200, 100, 100, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, 'rgba(255,240,200,.32)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); }), 0, -40);
    // soft ink shadow at the feet
    blit(ctx, sprite('shadow', 80, 16, 40, 8, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, 'rgba(30,25,22,.28)'); g.addColorStop(1, 'rgba(30,25,22,0)'); c.fillStyle = g; c.scale(1, .2); c.fillRect(-40, -40, 80, 80); }), 0, 0);
    const f = st.fs, sx = Math.sign(f) * Math.max(.15, Math.abs(f));
    if (sx !== 1) ctx.scale(sx, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    def.draw(ctx, st, P, t, dt, bloom, n);
    ctx.restore();
    return true;
  }
  return { draw, defs: CH, who, state, sprites };
})();
