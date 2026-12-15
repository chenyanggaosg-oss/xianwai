'use strict';
// ---------- A-Yin in 3D: toon-shaded meshes with ink outlines, rendered with three.js and stamped into the 2D scene ----------
const SETTINGS3D = { off: /[?&]2d\b/.test(location.search) };
// The 2D HeroRig still does all the thinking (poses, IK, cloth). Its joints are read in the character's own frame
// (x forward, y down, local units) and become 3D positions (X forward, Y up, Z = across the body).
// Turning around is a real rotation of the model about its vertical axis.
const Hero3D = {
  ok: false, tried: false,
  CW: 220, CH: 230, FOOT: 34,          // stamp size in world px, and where the feet sit above its bottom edge
  init() {
    this.tried = true;
    if (typeof THREE === 'undefined') return;
    try {
      const S = this.S = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const cv = this.canvas = document.createElement('canvas');
      cv.width = Math.round(this.CW * S); cv.height = Math.round(this.CH * S);
      const r = this.renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; });
      r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace;
      const W = this.CW, H = this.CH;
      this.cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -800, 800); this.cam.position.set(0, 0, 400); this.cam.lookAt(0, 0, 0);
      const sc = this.scene = new THREE.Scene();
      sc.add(new THREE.AmbientLight(0xffffff, 1.15));
      const key = new THREE.DirectionalLight(0xfff4e6, 2.1); key.position.set(-1.2, 1.6, 1.4); sc.add(key);
      const rim = new THREE.DirectionalLight(0xd8e4ff, .7); rim.position.set(1.5, .5, -1); sc.add(rim);
      this.build();
      this.ok = true;
    } catch (e) { console.warn('3D hero unavailable, using the 2D rig', e); this.ok = false; }
  },
  // ---- materials ----
  mats() {
    const grad = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
    grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
    const toon = (c, o = {}) => new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: grad }, o));
    const M = {
      robe: toon(0xf6f2ea), robeIn: toon(0xa9bccb), trouser: toon(0xc5ccd6), sash: toon(0xbf3b2c), skin: toon(0xf5dfc8),
      hair: toon(0x1d1a18), dark: new THREE.MeshBasicMaterial({ color: 0x1a1715 }), qin: toon(0x6e4529), gold: toon(0xd0a956),
      verm: toon(0xc4372b, { side: THREE.DoubleSide }), robeD: toon(0xf3efe6, { side: THREE.DoubleSide }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      blush: new THREE.MeshBasicMaterial({ color: 0xe58f86, transparent: true, opacity: .45, depthWrite: false }),
      line: new THREE.MeshBasicMaterial({ color: 0x1a1715, side: THREE.DoubleSide }),
      string: new THREE.MeshBasicMaterial({ color: 0xeedcaa }),
    };
    // inverted-hull ink outline: the back faces, pushed out along their normals, drawn in ink
    M.outline = new THREE.ShaderMaterial({
      uniforms: { th: { value: .42 } }, side: THREE.BackSide,
      vertexShader: 'uniform float th; void main(){ vec3 p = position + normal * th; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.09, 0.08, 0.075, 1.0); }',
    });
    return M;
  },
  build() {
    const M = this.M = this.mats(), root = this.root = new THREE.Group(), body = this.body = new THREE.Group();
    root.add(body); this.scene.add(root);
    const K = RIG_K; body.scale.set(K, K, K);
    const add = (geo, mat, parent = body, outline = true) => {
      const m = new THREE.Mesh(geo, mat); parent.add(m);
      if (outline) { const o = new THREE.Mesh(geo, M.outline); m.add(o); }
      return m;
    };
    this.add = add;
    // torso: a lathe from waist to neck, flattened front-to-back
    const prof = [[0, 0], [4.3, 0], [4.5, 3], [4.7, 7], [5.1, 11], [4.6, 13.6], [2.2, 15.2], [1.4, 15.6]].map(([r, y]) => new THREE.Vector2(r, y));
    this.torso = new THREE.Group(); body.add(this.torso);
    const tm = add(new THREE.LatheGeometry(prof, 20), M.robe, this.torso); tm.scale.z = .72;
    // crossed collar (交领): two flat bands meeting low on the chest, lined in pale blue and vermilion
    for (const [a, z, mat] of [[.55, .4, M.robeIn], [-.55, -.4, M.robeIn]]) {
      const b = add(new THREE.BoxGeometry(.9, 8, .5), mat, this.torso, false); b.position.set(3.7, 11.3, z * 2.2); b.rotation.x = a; b.rotation.z = .1;
    }
    const neckM = add(new THREE.CylinderGeometry(1.3, 1.5, 3.6, 10), M.skin, this.torso, false); neckM.position.set(.3, 16.6, 0);
    // sash band and knot
    const sash = add(new THREE.CylinderGeometry(4.7, 4.6, 2.6, 20), M.sash, this.torso); sash.position.y = 3.3; sash.scale.z = .75;
    const knot = add(new THREE.SphereGeometry(1.4, 10, 8), M.sash, this.torso); knot.position.set(-4.3, 3.2, 0);
    // skirt: rebuilt each frame from the rig's cloth strands
    this.SK = { rows: 5, cols: 20 };
    const sg = new THREE.BufferGeometry(); const n = this.SK.rows * (this.SK.cols + 1);
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = []; for (let i = 0; i < this.SK.rows - 1; i++) for (let j = 0; j < this.SK.cols; j++) { const a = i * (this.SK.cols + 1) + j, b = a + 1, c = a + this.SK.cols + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    sg.setIndex(idx); this.skirtGeo = sg;
    const skm = new THREE.Mesh(sg, new THREE.MeshToonMaterial({ color: 0xf6f2ea, gradientMap: M.robe.gradientMap, side: THREE.DoubleSide })); body.add(skm);
    const sko = new THREE.Mesh(sg, M.outline); body.add(sko);
    // hem trim: the inner layer showing at the bottom
    // limbs
    const cap = (r, l, mat) => { const g = new THREE.Group(); body.add(g); const m = add(new THREE.CapsuleGeometry(r, l, 4, 10), mat, g); g.userData.len = l; g.userData.mesh = m; return g; };
    this.legs = [0, 1].map(() => ({ th: cap(1.75, BONE.thigh, M.trouser), sh: cap(1.45, BONE.shin, M.trouser), shoe: add(new THREE.SphereGeometry(1.5, 12, 8), M.hair) }));
    this.arms = [0, 1].map(() => ({ up: cap(1.7, BONE.upper, M.robe), fo: cap(1.5, BONE.fore, M.robe), hand: add(new THREE.SphereGeometry(1.15, 10, 8), M.skin) }));
    // head
    const head = this.head = new THREE.Group(); body.add(head);
    const R = BONE.headR;
    const face = add(new THREE.SphereGeometry(R, 28, 20), M.skin, head); face.scale.set(1, 1.04, .94);
    const hb = add(new THREE.SphereGeometry(R * 1.07, 28, 18, -Math.PI * .6, Math.PI * 1.2, 0, Math.PI * .74), M.hair, head, false); hb.position.x = -.25;
    const ht = add(new THREE.SphereGeometry(R * 1.08, 28, 10, 0, Math.PI * 2, 0, Math.PI * .33), M.hair, head, false); ht.position.set(.1, .15, 0); ht.rotation.z = -.22;
    // fringe locks over the forehead
    for (const z of [-2.6, -.9, .9, 2.6]) { const f = add(new THREE.ConeGeometry(1.2, 3.6, 6), M.hair, head, false); f.position.set(R * .86, R * .42, z); f.rotation.z = Math.PI + .5; f.rotation.x = z * .06; }
    // eyes, brows, mouth, blush (on the +X face)
    this.eyes = [-1, 1].map(s => {
      const g = new THREE.Group(); head.add(g); g.position.set(R * .83, -.3, s * R * .4); g.rotation.y = s * .45;
      const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), M.dark); e.scale.set(.45, 1.25, .9); g.add(e);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(.32, 8, 6), M.white); hl.position.set(.35, .4, .2); g.add(hl);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(.3, .35, 1.9), M.dark); brow.position.set(.15, 2.3, 0); brow.rotation.x = s * -.15; g.add(brow);
      const bl = new THREE.Mesh(new THREE.CircleGeometry(1.1, 12), M.blush); bl.position.set(.3, -1.9, s * .5); bl.rotation.y = Math.PI / 2; bl.scale.y = .55; g.add(bl);
      return { g, e, hl };
    });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(.3, .25, 1.1), M.sash); mouth.position.set(R * .9, -R * .52, 0); head.add(mouth);
    // bun, hair ring and hairpin
    this.bun = add(new THREE.SphereGeometry(3.4, 16, 12), M.hair, head); this.bun.scale.set(1, .92, 1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, .45, 6, 20), M.sash); this.bun.add(ring); ring.rotation.y = Math.PI / 2; ring.rotation.x = .25;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 10, 6), M.gold); this.bun.add(pin); pin.rotation.z = Math.PI / 2 - .25;
    const pinB = new THREE.Mesh(new THREE.SphereGeometry(.8, 8, 6), M.gold); pin.add(pinB); pinB.position.y = 5;
    // qin on the back
    const qin = this.qin = new THREE.Group(); body.add(qin); qin.rotation.order = 'ZYX';
    const qb = add(new THREE.BoxGeometry(1, 4.2, 1.3), M.qin, qin); qb.userData.body = true; this.qinBody = qb;
    this.qinStrings = [-1.2, -.4, .4, 1.2].map(y => { const s = new THREE.Mesh(new THREE.BoxGeometry(1, .12, .12), M.string); qin.add(s); s.position.set(0, y * .8, .7); return s; });
    // ribbon, sash tails, side lock, tassels: flat strips following the rig's chains
    const strip = (n, mat, w, outlineW) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
      const id = []; for (let i = 0; i < n - 1; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(id);
      const m = new THREE.Mesh(g, mat); body.add(m);
      let o = null; if (outlineW) { o = new THREE.Mesh(g.clone(), M.line); body.add(o); o.renderOrder = -1; }
      return { g, m, o, n, w, ow: outlineW };
    };
    this.ribbon = strip(9, M.verm, 2.4, 3.3);
    this.sashT = [strip(5, M.verm, 2.6, 3.4), strip(5, M.verm, 2.2, 3)];
    this.lock = strip(4, new THREE.MeshBasicMaterial({ color: 0x1d1a18, side: THREE.DoubleSide }), 1.4, 0);
    this.tassels = [strip(3, M.verm, .8, 0), strip(4, M.verm, .9, 0)];
    this.sleeves = [0, 1].map(() => strip(5, M.robeD, 1, 0));
    this.sleeveL = [0, 1].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3)); g.setIndex([0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 8, 3, 8, 4, 4, 8, 9]); const m = new THREE.Mesh(g, M.robeD); body.add(m); const o = new THREE.Mesh(g, M.line); o.renderOrder = -1; body.add(o); return { g, m, o }; });
    this.yaw = -.45;
  },
  // rig local (x fwd, y down) → model space (X fwd, Y up)
  v(p, z = 0) { return new THREE.Vector3(p[0], -p[1], z); },
  placeSeg(g, a, b) {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length() || 1;
    g.position.copy(a).addScaledVector(d, .5);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const m = g.userData.mesh; m.scale.y = Math.max(.4, L / g.userData.len);
  },
  setStrip(s, pts, z, widthFn) {
    const a = s.g.attributes.position.array, ao = s.o && s.o.geometry.attributes.position.array;
    for (let i = 0; i < s.n; i++) {
      const p = pts[Math.min(i, pts.length - 1)], q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)];
      let dx = q[0] - r[0], dy = q[1] - r[1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy / l, ny = dx / l;
      const w = (widthFn ? widthFn(i / (s.n - 1)) : 1) * s.w / 2, wo = (widthFn ? widthFn(i / (s.n - 1)) : 1) * (s.ow || 0) / 2;
      const zz = typeof z === 'function' ? z(i / (s.n - 1)) : z;
      a.set([p[0] + nx * w, -(p[1] + ny * w), zz, p[0] - nx * w, -(p[1] - ny * w), zz], i * 6);
      if (ao) ao.set([p[0] + nx * wo, -(p[1] + ny * wo), zz - .15, p[0] - nx * wo, -(p[1] - ny * wo), zz - .15], i * 6);
    }
    s.g.attributes.position.needsUpdate = true; s.g.computeBoundingSphere();
    if (ao) { s.o.geometry.attributes.position.needsUpdate = true; s.o.geometry.computeBoundingSphere(); }
  },
  pose(P, t) {
    const R = P.rig, J = R.J, Fs = Math.sign(P.facing) || 1;
    const loc = q => [(q.x - P.x) / (RIG_K * Fs), (q.y - P.y) / RIG_K];
    const chain = ch => ch.p.map(loc);
    // facing: rotate through "facing the camera" when turning
    const target = Fs > 0 ? -.45 : -Math.PI + .45;
    if (this.lastF !== Fs) { this.lastF = Fs; }
    this.yaw += (target - this.yaw) * .22; this.root.rotation.y = this.yaw;
    // torso
    this.torso.position.copy(this.v(J.hip)); this.torso.rotation.z = -J.lean;
    // legs (front leg nearer the camera)
    [[J.legB, -2.1, 0], [J.legF, 2.1, 1]].forEach(([L, z, k]) => {
      const leg = this.legs[k], hipP = this.v([J.hip[0] + (k ? 1.6 : -1.6), J.hip[1]], z), kn = this.v([L.kx, L.ky], z), ft = this.v([L.fx, L.fy], z);
      this.placeSeg(leg.th, hipP, kn); this.placeSeg(leg.sh, kn, ft);
      leg.shoe.position.set(L.fx + 1.2, -L.fy + .9, z); leg.shoe.scale.set(1.9, .75, .95); leg.shoe.rotation.z = -(k ? R.cur.toeF : R.cur.toeB);
    });
    // arms
    [[J.armB, -4.6, 0], [J.armF, 4.6, 1]].forEach(([A, z, k]) => {
      const arm = this.arms[k], sh = this.v(A.sh, z), el = this.v(A.el, z * 1.05), wr = this.v(A.wr, z * 1.1);
      this.placeSeg(arm.up, sh, el); this.placeSeg(arm.fo, el, wr);
      arm.hand.position.set(A.wr[0] + A.d[0] * 2.4, -(A.wr[1] + A.d[1] * 2.4), z * 1.1);
      // the wide sleeve: a drape from the forearm down to the two cloth strands
      const chs = k ? R.sleeveF : R.sleeveB, e0 = chain(chs[0]), e1 = chain(chs[1]);
      const top = [A.el, [(A.el[0] + A.wr[0]) / 2, (A.el[1] + A.wr[1]) / 2], A.wr, [A.wr[0] + A.d[0] * 1.6, A.wr[1] + A.d[1] * 1.6], [A.wr[0] + A.d[0] * 2, A.wr[1] + A.d[1] * 2]];
      const bot = [e0[e0.length - 1], e0[Math.max(0, e0.length - 2)], e1[e1.length - 1], e1[Math.max(0, e1.length - 2)], [A.wr[0] + A.d[0] * 2 + A.nn[0] * 1.4, A.wr[1] + A.d[1] * 2 + A.nn[1] * 1.4]];
      const sl = this.sleeveL[k], pa = sl.g.attributes.position.array, zz = z * 1.12;
      top.forEach((p, i) => pa.set([p[0], -p[1], zz], i * 3)); bot.forEach((p, i) => pa.set([p[0], -p[1], zz + (k ? .3 : -.3)], (i + 5) * 3));
      sl.g.attributes.position.needsUpdate = true; sl.g.computeVertexNormals(); sl.g.computeBoundingSphere();
      sl.o.position.z = k ? -.12 : .12; sl.o.scale.set(1.04, 1.04, 1);
    });
    // skirt from the five cloth strands: front (j=4), centre (j=2), back (j=0); depth grows toward the hem
    const sk = R.skirt.map(chain), SK = this.SK, pa = this.skirtGeo.attributes.position.array;
    for (let i = 0; i < SK.rows; i++) {
      const Fp = sk[4][i], Cp = sk[2][i], Bp = sk[0][i], zr = 4.5 * .78 + i * 1.25;
      for (let j = 0; j <= SK.cols; j++) {
        const th = j / SK.cols * TAU, c = Math.cos(th), s = Math.sin(th);
        const x = Cp[0] + c * (c > 0 ? Fp[0] - Cp[0] : Cp[0] - Bp[0]);
        const y = lerp(Bp[1], Fp[1], (c + 1) / 2) + (i === SK.rows - 1 ? Math.sin(th * 3 + t * 3) * .25 : 0);
        pa.set([x, -y, s * zr * (1 + .05 * Math.sin(th * 2 + t * 2 + i))], (i * (SK.cols + 1) + j) * 3);
      }
    }
    this.skirtGeo.attributes.position.needsUpdate = true; this.skirtGeo.computeVertexNormals(); this.skirtGeo.computeBoundingSphere();
    // head
    this.head.position.copy(this.v(J.hc)); this.head.rotation.z = -J.ha;
    const bun = R.bunPos(); this.bun.position.set((bun[0] - J.hc[0]) * Math.cos(J.ha) + (bun[1] - J.hc[1]) * Math.sin(J.ha), -((bun[1] - J.hc[1]) * Math.cos(J.ha) - (bun[0] - J.hc[0]) * Math.sin(J.ha)), 0);
    const hurt = (P.hurtT || 0) > 0, blink = hurt || (P.blink !== undefined && P.blink < 0);
    this.eyes.forEach(e => { e.e.scale.y = blink ? .18 : 1.25; e.hl.visible = !blink; });
    // qin across the back
    const [q0, q1] = R.qinEnds(), a = this.v(q0, 0), b = this.v(q1, 0), d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const hold = Math.max(R.hold, R.sw);
    this.qin.position.copy(a).addScaledVector(d, .5); this.qin.position.x -= 1.5 * (1 - hold);
    // on the back the strings face outward; cradled, they turn up toward her hands; swung, the face leads the blow
    this.qin.rotation.set(-1.15 * R.hold * (1 - R.sw), 0, Math.atan2(d.y, d.x));
    this.qinStrings.forEach((s, k) => s.position.y = [-1.2, -.4, .4, 1.2][k] * .8 + Math.sin(t * 90 + k * 1.7) * .18 * R.pluck);
    this.qinBody.scale.set(L, 1, 1); this.qinStrings.forEach(s => s.scale.x = L * .9);
    // strips
    this.setStrip(this.ribbon, chain(R.ribbon), -.5, u => 1 - u * .35);
    this.sashT.forEach((s, k) => this.setStrip(s, chain(R.sash[k]), k ? -1 : 1, u => 1 - u * .3));
    this.setStrip(this.lock, chain(R.lock), 4.2, u => 1 - u * .6);
    this.setStrip(this.tassels[0], chain(R.tassel), 0, null);
    this.setStrip(this.tassels[1], chain(R.qinTassel), 0, null);
  },
  draw(ctx, P, t) {
    if (!this.tried) this.init();
    if (!this.ok || !P.rig || !P.rig.J) return false;
    try {
      this.pose(P, t);
      this.body.position.set(0, -this.CH / 2 + this.FOOT, 0);
      this.renderer.render(this.scene, this.cam);
    } catch (e) { console.warn('3D hero failed, falling back', e); this.ok = false; return false; }
    // soft contact shadow, then the stamp
    if (P.onGround) { ctx.fillStyle = 'rgba(24,21,19,.18)'; ctx.beginPath(); ctx.ellipse(P.x, P.y + 1, 15, 3.2, 0, 0, TAU); ctx.fill(); }
    ctx.drawImage(this.canvas, P.x - this.CW / 2, P.y - (this.CH - this.FOOT), this.CW, this.CH);
    return true;
  },
};
