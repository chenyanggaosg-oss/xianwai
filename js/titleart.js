'use strict';
// ---------- Title key image: the night the snow stopped ----------
// A drop of ink falls from the dark, rings spread on the water, and A-Yin stands where it landed,
// looking across to the empty pavilion beneath a great pale moon.  Static layers are prerendered once;
// the drop, ripples, A-Yin's ribbons and the last snowflakes are drawn live.
const TitleArt = (() => {
  const AX = 640, AY = 604;                // where the drop lands and A-Yin stands
  const MX = 1010, MY = 250, MR = 190;     // the moon
  const PX = 1060, PY = 462;               // the pavilion on its cliff

  function paint() {
    const c = makeCanvas(VW * RS, VH * RS), x = c.getContext('2d');
    x.scale(RS, RS); x.lineJoin = x.lineCap = 'round';
    x.drawImage(GAME.paper, 0, 0, VW, VH);
    // a cool wash of night over the top, lifting toward the horizon
    let g = x.createLinearGradient(0, 0, 0, VH * .8); g.addColorStop(0, 'rgba(40,40,48,.32)'); g.addColorStop(.55, 'rgba(60,58,60,.08)'); g.addColorStop(1, 'rgba(238,230,212,0)');
    x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    // the moon: paper left bare inside a soft ink halo
    g = x.createRadialGradient(MX, MY, MR * .96, MX, MY, MR * 1.9); g.addColorStop(0, 'rgba(40,38,40,.16)'); g.addColorStop(1, 'rgba(40,38,40,0)');
    x.fillStyle = g; x.fillRect(MX - MR * 2, MY - MR * 2, MR * 4, MR * 4);
    g = x.createRadialGradient(MX - 30, MY - 30, 0, MX, MY, MR); g.addColorStop(0, 'rgba(252,248,238,1)'); g.addColorStop(.85, 'rgba(246,240,226,1)'); g.addColorStop(1, 'rgba(236,228,210,1)');
    x.fillStyle = g; x.beginPath(); x.arc(MX, MY, MR, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(40,36,34,.12)'; x.lineWidth = 2; x.stroke();
    // far ranges, kept faint on the left where the title sits
    paintMountains(x, VW, VH, { baseY: 470, height: 230, freq: .0042, sharp: 1.5, alpha: .2, blur: 2.4, seed: 71, fade: 200 }, false);
    paintMountains(x, VW, VH, { baseY: 540, height: 170, freq: .0062, sharp: 1.4, alpha: .3, blur: .6, line: 1, cun: .3, dots: .12, seed: 83, fade: 120 }, false);
    // mist band over their feet
    g = x.createLinearGradient(0, 470, 0, 590); g.addColorStop(0, 'rgba(238,230,212,0)'); g.addColorStop(.6, 'rgba(238,230,212,.85)'); g.addColorStop(1, 'rgba(238,230,212,.95)');
    x.fillStyle = g; x.fillRect(0, 470, VW, 130);
    // still water
    g = x.createLinearGradient(0, 590, 0, VH); g.addColorStop(0, 'rgba(60,58,60,.1)'); g.addColorStop(1, 'rgba(30,28,30,.42)');
    x.fillStyle = g; x.fillRect(0, 590, VW, VH - 590);
    // moon's reflection: broken bars of light
    const r = rng(9);
    for (let i = 0; i < 12; i++) { const y = 612 + i * 8, w = (110 - i * 6) * rr(r, .6, 1.2); x.fillStyle = `rgba(252,248,236,${.3 - i * .022})`; x.fillRect(AX + 40 + rr(r, -20, 20) - w / 2, y, w, 1.6); }
    // the cliff and its pine, the empty pavilion on top
    g = x.createLinearGradient(820, 0, VW, 0); g.addColorStop(0, 'rgba(36,32,30,.9)'); g.addColorStop(1, 'rgba(18,16,16,.97)'); x.fillStyle = g;
    x.beginPath(); x.moveTo(820, VH); x.quadraticCurveTo(860, 600, 880, 520); x.quadraticCurveTo(900, 482, 950, PY + 2); x.lineTo(1180, PY + 2); x.quadraticCurveTo(1230, 470, 1250, 430); x.lineTo(VW + 20, 400); x.lineTo(VW + 20, VH); x.closePath(); x.fill();
    // texture strokes (披麻皴) and a paler face
    x.fillStyle = 'rgba(120,114,108,.22)'; x.beginPath(); x.moveTo(900, VH); x.quadraticCurveTo(930, 600, 960, 520); x.quadraticCurveTo(1000, 520, 1040, 560); x.quadraticCurveTo(1010, 640, 1020, VH); x.closePath(); x.fill();
    for (let i = 0; i < 26; i++) { const sx = rr(r, 870, 1260), sy = rr(r, 490, 700); brush(x, quad([sx, sy], [sx + rr(r, -6, 6), sy + 14], [sx + rr(r, -10, 4), sy + rr(r, 24, 50)], 6), rr(r, 1, 2.6), `rgba(238,230,212,${rr(r, .08, .22)})`, .2, .4); }
    for (let i = 0; i < 16; i++) blob(x, rr(r, 960, 1180), PY + rr(r, -2, 3), rr(r, 3, 7), rr(r, 1.5, 3), 'rgba(20,18,18,.9)');
    paintPine(x, 935, PY + 6, .62, rng(12), false, false);
    paintPavilion(x, PX, PY, .62, false, false);
    // near reeds, lower left
    for (let i = 0; i < 18; i++) { const bx = rr(r, -10, 260), h = rr(r, 40, 120); brush(x, quad([bx, VH + 4], [bx + rr(r, -4, 10), VH - h * .5], [bx + rr(r, 4, 30), VH - h], 8), rr(r, 2, 3.4), ink(rr(r, .45, .8)), 0, 1, .1); }
    return c;
  }

  // --- A-Yin, small, seen from behind and to the side, looking at the pavilion ---
  const ribbon = { a: null, b: null, hair: null };
  function aYin(ctx, x, y, t, a, dt) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); const s = 1.05; ctx.scale(s, s);
    if (!ribbon.a) { ribbon.a = new Chain(9, 4.2); ribbon.b = new Chain(7, 4); ribbon.hair = new Chain(8, 4.2); }
    const wind = -(300 + Math.sin(t * 1.3) * 180 + Math.sin(t * 3.1) * 70);
    ribbon.a.step(-4, -34, dt, 160, Math.pow(.88, dt * 60), null, 0, wind);
    ribbon.b.step(-3, -34, dt, 200, Math.pow(.88, dt * 60), null, 0, wind * .8);
    ribbon.hair.step(-2, -62, dt, 150, Math.pow(.88, dt * 60), null, 0, wind * .9);
    const tail = (ch, w, col) => { const p = ch.p; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); };
    // ribbons stream left behind her (she faces right)
    tail(ribbon.hair, 2, 'rgba(188,56,42,.95)');
    tail(ribbon.a, 2.6, 'rgba(188,56,42,.95)'); tail(ribbon.b, 2, 'rgba(170,48,38,.9)');
    // qin on her back
    ctx.save(); ctx.translate(-4, -40); ctx.rotate(-.42); ctx.fillStyle = 'rgba(70,44,30,1)'; ctx.fillRect(-3, -18, 6, 38); ctx.strokeStyle = 'rgba(24,21,19,.9)'; ctx.lineWidth = 1; ctx.strokeRect(-3, -18, 6, 38); ctx.restore();
    // robe: white, flaring at the hem in the wind
    const sw = Math.sin(t * 1.7) * 1.5;
    ctx.beginPath(); ctx.moveTo(-5, -48); ctx.quadraticCurveTo(-9, -24, -15 - sw, -1); ctx.quadraticCurveTo(0, 2, 11 - sw * .5, -1); ctx.quadraticCurveTo(7, -24, 5, -48); ctx.closePath();
    ctx.fillStyle = 'rgba(250,248,242,1)'; ctx.fill(); ctx.strokeStyle = 'rgba(24,21,19,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, -44); ctx.quadraticCurveTo(-4, -22, -7 - sw, -2); ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(24,21,19,.3)'; ctx.stroke();
    ctx.fillStyle = 'rgba(188,56,42,1)'; ctx.fillRect(-6.4, -36, 12.4, 3.4);
    // sleeve
    ctx.beginPath(); ctx.moveTo(2, -46); ctx.quadraticCurveTo(8, -36, 6, -27); ctx.quadraticCurveTo(2, -24, -1, -28); ctx.closePath(); ctx.fillStyle = 'rgba(250,248,242,1)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(24,21,19,.9)'; ctx.stroke();
    // head: mostly hair from behind, a sliver of cheek toward the pavilion
    ctx.beginPath(); ctx.ellipse(1, -56, 6.4, 7, 0, 0, TAU); ctx.fillStyle = 'rgba(244,233,216,1)'; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-.6, -56.6, 6.2, 7, 0, Math.PI * .35, Math.PI * 1.9); ctx.fillStyle = 'rgba(24,21,19,.97)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3, -65, 4, 3.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,160,80,1)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-9, -63); ctx.lineTo(2.5, -67.5); ctx.stroke();
    ctx.restore();
    // reflection
    ctx.save(); ctx.globalAlpha = a * .22; ctx.translate(x, y + 2); ctx.scale(1.05, -.55);
    ctx.beginPath(); ctx.moveTo(-5, -48); ctx.quadraticCurveTo(-9, -24, -15, -1); ctx.lineTo(11, -1); ctx.quadraticCurveTo(7, -24, 5, -48); ctx.closePath(); ctx.fillStyle = 'rgba(24,21,19,1)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -56, 6.4, 7, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // --- live layer: the drop, its rings, A-Yin, the last of the snow ---
  let lastT = -1;
  const flakes = []; for (let i = 0; i < 40; i++) flakes.push({ x: hash(i, 1) * VW, y: hash(i, 2) * VH, s: .6 + hash(i, 3) * 1.6, v: 10 + hash(i, 4) * 18 });
  function draw(ctx, t) {
    const dt = lastT < 0 ? 1 / 60 : clamp(t - lastT, 0, 1 / 20); lastT = t;
    // timeline: 0-1.4s the drop falls, then rings; A-Yin fades in from 1.6s; afterwards a ring every 5s at her feet
    const fallT = 1.4, land = Math.min(1, t / fallT);
    if (t < fallT) {
      const y = lerp(-20, AY - 4, land * land), x = AX;
      ctx.fillStyle = 'rgba(20,18,18,.95)';
      ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.quadraticCurveTo(x + 7, y - 1, x, y + 4); ctx.quadraticCurveTo(x - 7, y - 1, x, y - 16); ctx.fill();
      ctx.strokeStyle = 'rgba(20,18,18,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y - 60 * land); ctx.stroke();
    }
    // rings
    const rings = (age, strength) => {
      if (age < 0 || age > 4.5) return;
      for (let k = 0; k < 3; k++) {
        const u = age - k * .35; if (u <= 0) continue;
        const R = 10 + u * 70, al = strength * Math.max(0, 1 - u / 4) * (1 - k * .25);
        ctx.strokeStyle = `rgba(24,21,19,${.38 * al})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(AX, AY + 2, R, R * .16, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = `rgba(252,248,238,${.5 * al})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(AX, AY + 3.5, R * 1.01, R * .16, 0, .1, Math.PI - .1); ctx.stroke();
      }
    };
    rings(t - fallT, 1);
    if (t > 6) rings((t - 6) % 5, .55);
    // a splash at the landing
    const sp = t - fallT;
    if (sp > 0 && sp < .5) for (let i = 0; i < 7; i++) { const a = -Math.PI * (.15 + i / 6 * .7), d = sp * 70; blob(ctx, AX + Math.cos(a) * d, AY + Math.sin(a) * d + sp * sp * 160, 1.6 * (1 - sp * 2), 1.6 * (1 - sp * 2), 'rgba(20,18,18,.8)'); }
    // ink bloom where she forms
    const fa = clamp((t - 1.6) / 1.6, 0, 1);
    if (sp > 0 && fa < 1) { const g = 1 - fa; blob(ctx, AX, AY - 20, 14 + fa * 20, 28 + fa * 10, `rgba(20,18,18,${.5 * g * Math.min(1, sp * 4)})`); }
    aYin(ctx, AX, AY, t, easeOut(fa), dt);
    // the snow thins out and stops
    const snowA = clamp(1 - t / 14, 0, 1) * .8 + .12;
    for (const f of flakes) {
      f.y += f.v * dt * (.3 + snowA); f.x += Math.sin(t * .7 + f.s * 4) * 6 * dt;
      if (f.y > VH + 4) { f.y = -4; f.x = Math.random() * VW; }
      blob(ctx, f.x, f.y, f.s, f.s, `rgba(252,252,255,${snowA * (.5 + f.s * .25)})`);
    }
  }
  function reset() { lastT = -1; ribbon.a = ribbon.b = ribbon.hair = null; }
  return { paint, draw, reset };
})();
