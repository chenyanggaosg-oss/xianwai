'use strict';
// ---------- Level data ----------
// Coordinates: y grows downward; "ground(x, w, top)". Jump ≈138px, flat jump ≈190px, wind lift ≈300px.
class LB {
  constructor(o) {
    Object.assign(this, { h: 900 }, o);
    for (const k of ['solids', 'waters', 'lotus', 'pillars', 'fogs', 'hidden', 'gates', 'steles', 'thorns', 'enemies', 'npcs', 'scrolls', 'cps', 'triggers', 'signs', 'decor', 'strings', 'bells', 'clouds', 'drafts', 'drips']) this[k] = [];
    this.exit = null;
  }
  ground(x, w, y) { this.solids.push({ x, y, w, h: this.h - y + 300, kind: 'ground' }); return this; }
  rock(x, y, w, h = 34) { this.solids.push({ x, y, w, h, kind: 'rock' }); return this; }
  pinnacle(x, y, w) { this.solids.push({ x, y, w, h: this.h - y + 300, kind: 'pinnacle' }); return this; }
  water(x, w, low, high, isHigh = false) { this.waters.push({ id: this.waters.length, x, w, low, high, isHigh }); return this.waters.length - 1; }
  pad(water, cx, w = 110, flower = false) { this.lotus.push({ water, cx, w, flower }); return this; }
  pillar(x, w, base, hi, raised = false) { this.pillars.push({ x, w, base, hi, raised }); return this; }
  fog(x, y, w, h) { this.fogs.push({ x, y, w, h }); return this; }
  hide(x, y, w = 110) { this.hidden.push({ x, y, w }); return this; }
  gate(id, x, y, w, h) { this.gates.push({ id, x, y, w, h }); return this; }
  stele(x, y, seq, gate, hidden = null) { this.steles.push({ x, y, seq, gate, hidden }); return this; }
  thorn(x, y, w) { this.thorns.push({ x, y: y - 22, w, h: 22 }); return this; }
  wisp(x, y, n, range = 90) { this.enemies.push({ x, y, seq: [n], range, r: 15 }); return this; }
  // inkstone spirit: sits on the ground (snapped at load) and lobs ink
  spit(x, y, seq) { this.enemies.push({ type: 'spit', x, y, seq, range: 0, r: 22 }); return this; }
  // a shaft between two hanging stone columns: climbable only by kicking from wall to wall (飞白); a page waits on top
  chimney(x, gy, h, page, gap = 80, w = 46) {
    this.rock(x, gy - h, w, h - 62).rock(x + w + gap, gy - h, w, h - 62);
    if (page != null) this.page(x + w + gap / 2, gy - h - 30, page);
    return this;
  }
  // a shaft hanging above the floor (walls from `top` to `bottom`): its foot is out of reach of a jump,
  // so A-Yin must be bounced up into it (qin strike off thorns) or blown up by wind, then kick wall to wall
  shaft(x, top, bottom, page, gap = 80, w = 46) {
    this.rock(x, top, w, bottom - top).rock(x + w + gap, top, w, bottom - top);
    if (page != null) this.page(x + w + gap / 2, top - 30, page);
    return this;
  }
  // a stone capped with thorns: can't be stood on, but a downward qin strike bounces off it
  thornStone(x, y, w = 70) { this.rock(x, y, w, 30); this.thorns.push({ x, y: y - 22, w, h: 22 }); return this; }
  shade(x, y, seq, range = 70) { this.enemies.push({ x, y, seq, range, r: 24 }); return this; }
  npc(kind, x, y, melody, pre, post, again) { this.npcs.push({ kind, x, y, melody, pre, post, again }); return this; }
  // a bystander: talk with E; the first talk may hand over a lost page
  folk(kind, x, y, pre, again, gift = null) { this.npcs.push({ kind, x, y, melody: null, pre, again, gift, folk: true }); return this; }
  // ink crow: hovers, then dives at A-Yin; dispelled like a wisp
  crow(x, y, seq, range = 120) { this.enemies.push({ type: 'crow', x, y, seq: Array.isArray(seq) ? seq : [seq], range, r: 16 }); return this; }
  // a faint string across a gap: play its note nearby and it becomes a bridge for a few seconds
  string(x1, x2, y, note) { this.strings.push({ x: x1, w: x2 - x1, y, note }); return this; }
  // bells: ring every bell of a group (play its note close by) before the first stops humming
  bell(x, y, note, gate) { this.bells.push({ x, y, note, gate }); return this; }
  // drifting cloud platform: oscillates by (ax, ay) over `period` seconds
  cloud(x, y, w, ax, ay, period = 5, ph = 0) { this.clouds.push({ x0: x, y0: y, w, ax, ay, period, ph }); return this; }
  // wind column: “Clear Breeze” nearby wakes it; inside, A-Yin rises
  draft(x, w, top, bottom) { this.drafts.push({ x, w, top, bottom }); return this; }
  // ink dripping from an overhang every `period` seconds onto the floor at y2
  drip(x, y, y2, period = 2.4, ph = 0) { this.drips.push({ x, y, y2, period, ph }); return this; }
  guard(kind, x0, x1, trigger, extra = {}) { this.guardian = Object.assign({ kind, x0, x1, trigger }, extra); return this; }
  page(x, y, idx) { this.scrolls.push({ x, y, idx }); return this; }
  cp(x, y) { this.cps.push({ x, y }); return this; }
  sign(x, y, key) { this.signs.push({ x, y, key }); return this; }
  trig(x, dialog) { this.triggers.push({ x, dialog }); return this; }
  exitAt(x, y) { this.exit = { x, y }; return this; }
  deco(type, x, y, s = 1, seed = 1) { this.decor.push({ type, x, y, s, seed }); return this; }
}

// Lost pages 30–33 wait at the top of the M1 ability routes (one per season). Draft text from the level
// designer — the narrative designer may move it into story.js; ids must stay 30–33 so saves keep working.
[
  { zh: '桥洞底下回声最好。枯桐说，在那儿弹琴，像有两个人在弹——一个在弦上，一个在水里。', en: 'The echo was best beneath the bridge. Kutong said that playing there sounded like two people playing: one on the strings, one in the water.' },
  { zh: '那只纸鸢的竹骨，枯桐削坏了七根。第八根上，他刻了一个小小的“云”字。', en: 'Kutong ruined seven strips of bamboo whittling the kite’s frame. On the eighth he carved a tiny “Yun.”' },
  { zh: '钟楼的石阶一共一百零八级。枯桐每年除夕都一级一级数上去，从来没有数对过。', en: 'The bell tower has a hundred and eight stone steps. Every New Year’s Eve Kutong counted them on the way up, and he never once got it right.' },
  { zh: '那年桥头的雪地上，一行脚印走过去，一行脚印走回来。开春雪化，云叟才肯承认，两行都是他自己的。', en: 'That year, in the snow at the bridgehead, one line of footprints went out and one came back. Only when the snow melted in spring would Yunsou admit that both were his own.' },
].forEach((p, i) => { if (PAGES[30 + i]) console.warn('page id taken', 30 + i); else PAGES[30 + i] = p; });

function buildLevels() {
  const out = [];
  // every scroll is closed at both ends by an unseen edge (not painted, not climbable)
  const add = (L, chapter, part) => {
    L.chapter = chapter; L.part = part;
    L.solids.push({ x: -60, y: -1200, w: 60, h: 3000, kind: 'edge' }, { x: L.w, y: -1200, w: 60, h: 3000, kind: 'edge' });
    out.push(L);
  };
  // ===== I. Spring Stream — part one: the stream wakes =====
  {
    const L = new LB({ id: 0, theme: 'spring', w: 6600, music: 'spring', melody: 'water', start: [170, 600], seed: 101 });
    L.ground(0, 1000, 600).ground(1000, 420, 520).ground(1580, 1000, 560);
    L.rock(1150, 300, 110).page(1205, 262, 20);                 // secret: needs “Clear Breeze” (come back later)
    L.rock(2240, 470, 110).rock(2400, 390, 110).page(2455, 350, 0);
    L.ground(2900, 500, 640);
    const w = L.water(3400, 1160, 800, 652);
    [3520, 3760, 4000, 4240, 4470].forEach((x, i) => L.pad(w, x, 110, i === 1 || i === 3));
    L.pinnacle(3850, 540, 60).page(3880, 500, 1);
    L.ground(4560, 500, 640).thorn(4890, 640, 70).ground(5060, 400, 560).ground(5460, 300, 470).rock(5600, 360, 110).page(5655, 318, 2);
    L.ground(5760, 840, 600);
    L.wisp(1880, 505, 0).wisp(2150, 485, 2).wisp(2500, 505, 4, 50).wisp(4120, 560, 1, 120).wisp(4740, 590, 3, 80).wisp(5300, 500, 0).wisp(5950, 545, 1).wisp(6160, 540, 4);
    L.sign(360, 600, 'move').sign(880, 600, 'jump').sign(1660, 560, 'note').sign(1850, 560, 'strike').sign(2040, 560, 'skill').sign(2520, 560, 'glide').sign(4760, 640, 'codex');
    L.cp(120, 600).cp(2990, 640).cp(4640, 640).cp(5830, 600);
    L.chimney(1592, 560, 420, 28);                               // secret: needs 飞白 (after the carp) — come back later
    L.npc('fisher', 3250, 640, 'water', 'fisherPre', 'fisherPost', 'fisherAgain');
    L.folk('child', 640, 600, 'childPre', 'childAgain', 12);
    L.trig(240, 'wake');
    L.deco('hut', 3080, 640, 1, 3).deco('bridgeArch', 1500, 600, 1, 1).deco('willow', 3330, 640, 1, 9);
    L.exitAt(6390, 600);
    add(L, 0, 0);
  }
  // ===== I. Spring Stream — part two: the carp pool =====
  {
    const L = new LB({ id: 1, theme: 'spring', w: 7400, music: 'spring', melody: 'water', start: [170, 600], seed: 111 });
    L.ground(0, 900, 600);
    L.string(900, 1240, 600, 2);
    L.ground(1240, 1360, 600);                                   // 1240–2600
    L.drip(1900, 420, 600, 2.2, 0).drip(2080, 420, 600, 2.2, .75).drip(2260, 420, 600, 2.2, 1.5);
    const p1 = L.water(2600, 900, 800, 612);
    [2720, 2950, 3180, 3410].forEach((x, i) => L.pad(p1, x, 110, i === 2));
    L.cloud(3010, 500, 120, 110, 0, 5).page(3070, 458, 24);
    L.ground(3500, 700, 600);                                    // 3500–4200
    L.hide(3700, 495, 110).hide(3880, 390, 110).page(3935, 350, 23);   // secret: needs “Bright Moon”
    const p2 = L.water(4200, 1000, 820, 640);
    L.pad(p2, 4330, 110).pad(p2, 4560, 110, true);
    L.cloud(4800, 560, 170, 95, 0, 4);
    L.ground(5200, 1220, 600);                                   // 5200–6420 (arena bank)
    const pond = L.water(6420, 440, 760, 612);
    L.ground(6860, 540, 600);                                    // 6860–7400
    // M1 route (飞白 + 下击): a thorn bed under a hanging shaft; bounce up into it and kick to the top — page 30
    L.shaft(1400, 70, 410, 30).thorn(1446, 600, 80);
    L.wisp(700, 545, 4).wisp(1700, 545, 1).wisp(1820, 545, 3).crow(2420, 380, 3).crow(4620, 400, [0, 2]).shade(5500, 540, [3, 1, 4]).wisp(5750, 545, 2);
    L.sign(820, 600, 'string').sign(1760, 600, 'drip').sign(2320, 600, 'crow').sign(4120, 600, 'cloud');
    L.cp(120, 600).cp(1300, 600).cp(3560, 600).cp(5260, 600).cp(5960, 600);
    L.folk('ferryman', 520, 600, 'ferryPre', 'ferryAgain', 13);
    L.trig(260, 'b0Pool').trig(860, 'stringTip');
    L.deco('willow', 2540, 600, 1, 4).deco('bridgeArch', 3900, 600, 1, 2).deco('willow', 6340, 600, 1.1, 7);
    L.guard('carp', 6000, 7280, 6120, { pond, respawn: 6080 });
    L.exitAt(7340, 600);
    add(L, 0, 1);
  }
  // ===== II. Summer Bamboo — part one: the bamboo path =====
  {
    const L = new LB({ id: 2, theme: 'summer', w: 7000, music: 'summer', melody: 'wind', start: [170, 600], seed: 202 });
    L.ground(0, 900, 600);
    const w = L.water(900, 400, 840, 612);
    L.pad(w, 1180, 120, true).page(1180, 792, 3);
    L.ground(1300, 700, 490).ground(2000, 800, 600).ground(2800, 1100, 340);
    L.fog(3400, -260, 90, 600).page(3600, 296, 4);
    L.ground(4050, 500, 640).rock(4760, 420, 100).page(4810, 378, 5);
    L.ground(5070, 700, 640).ground(5770, 1230, 600);
    L.shade(1750, 440, [1, 3]).wisp(3150, 290, 2, 120).shade(5400, 580, [0, 4]).wisp(5650, 585, 3).wisp(6200, 545, 1).shade(6450, 540, [4, 2]);
    L.wisp(500, 545, 2).wisp(3800, 285, 0, 60).spit(4300, 620, [2, 4]);
    L.chimney(5880, 600, 430, 29);
    // M1 route (下击): a stair of thorn stones climbing left over the first meadow, one bounce each — page 31
    [[680, 520], [530, 456], [380, 392], [230, 328], [80, 264]].forEach(([x, y]) => L.thornStone(x, y));
    L.page(75, 72, 31);
    L.sign(760, 600, 'water').sign(1420, 490, 'shade').sign(2470, 600, 'wind');
    L.cp(120, 600).cp(2080, 600).cp(3720, 340).cp(4130, 640).cp(5160, 640);
    L.npc('crane', 2620, 600, 'wind', 'cranePre', 'cranePost', 'craneAgain');
    L.folk('woodcutter', 2180, 600, 'woodPre', 'woodAgain', 14);
    L.deco('hut', 2340, 600, .9, 5).deco('rockDecor', 2720, 600, 1, 4);
    L.exitAt(6760, 600);
    add(L, 1, 0);
  }
  // ===== II. Summer Bamboo — part two: kite peak =====
  {
    const L = new LB({ id: 3, theme: 'summer', w: 7600, music: 'summer', melody: 'wind', start: [170, 640], seed: 212 });
    L.ground(0, 800, 640);
    L.draft(680, 110, 330, 640);
    L.ground(800, 700, 420);                                     // 800–1500
    L.drip(1350, 250, 420, 2.2);
    L.string(1500, 1850, 420, 4);
    L.ground(1850, 650, 420);                                    // 1850–2500
    L.rock(2250, 310, 100).page(2300, 270, 25);
    L.draft(2510, 100, 150, 420);
    L.ground(2620, 800, 220);                                    // 2620–3420
    L.cloud(3520, 250, 130, 0, 60, 4).cloud(3780, 240, 130, 110, 0, 5).cloud(4080, 260, 130, 0, 0, 5);
    L.ground(4300, 700, 260);                                    // 4300–5000
    L.pillar(4650, 80, 260, 130).page(4690, 92, 21);             // secret: needs “High Mountains”
    L.ground(5000, 600, 420);                                    // 5000–5600
    L.drip(5200, 250, 420, 2).drip(5360, 250, 420, 2, 1.1);
    L.ground(5600, 2000, 600);                                   // 5600–7600 (arena)
    L.rock(6560, 470, 120).rock(6960, 470, 120);
    L.wisp(300, 585, 0).crow(1150, 240, 1).shade(2150, 360, [2, 4]).crow(3000, 110, [0, 3]).wisp(4850, 205, 1).crow(5450, 260, 2).wisp(5850, 545, 4);
    L.sign(560, 640, 'draft');
    L.cp(120, 640).cp(1880, 420).cp(2660, 220).cp(4340, 260).cp(5660, 600);
    L.folk('child', 460, 640, 'kitePre', 'kiteAgain', 15);
    L.trig(5700, 'b1Peak');
    L.deco('hut', 5900, 600, .9, 8);
    L.guard('kite', 6100, 7380, 6220, { respawn: 6160 });
    L.exitAt(7470, 600);
    add(L, 1, 1);
  }
  // ===== III. Autumn Temple — part one: the stone steps =====
  {
    const L = new LB({ id: 4, theme: 'autumn', w: 7000, music: 'autumn', melody: 'mountain', start: [170, 600], seed: 303 });
    L.ground(0, 1200, 600).ground(1200, 600, 380).ground(1800, 1200, 600);
    L.stele(1960, 600, [2, 0, 3], 0).gate(0, 2200, 80, 40, 520);
    L.pillar(2800, 90, 600, 120).pillar(2910, 80, 600, 250);
    L.ground(3000, 800, 300).page(3450, 250, 6);
    L.pillar(3950, 90, 900, 580).pillar(4150, 90, 900, 580).page(4095, 130, 7);
    L.ground(4400, 600, 320).pillar(4700, 80, 320, 300, true);
    L.ground(5000, 600, 520).stele(5100, 520, [1, 4, 2, 0], 1).gate(1, 5400, 0, 40, 520);
    L.ground(5600, 1400, 520).pillar(5700, 80, 520, 240).rock(5810, 180, 100).page(5860, 140, 8);
    L.spit(1160, 560, [0, 3]).wisp(1000, 545, 3).wisp(1500, 330, 0).wisp(3600, 250, 4, 120).shade(4560, 255, [3, 1, 4], 60).wisp(6050, 470, 2).wisp(6300, 465, 4);
    L.crow(2500, 380, 1).crow(6500, 300, [4, 0]);
    L.sign(1100, 600, 'wind').sign(2690, 600, 'pillar');
    L.cp(120, 600).cp(1260, 380).cp(2300, 600).cp(3080, 300).cp(4470, 320).cp(5190, 520);
    L.npc('monk', 2470, 600, 'mountain', 'monkPre', 'monkPost', 'monkAgain');
    L.folk('novice', 660, 600, 'novicePre', 'noviceAgain', 16);
    L.trig(1880, 'steleTip');
    L.deco('temple', 3420, 300, 1, 2).deco('pine', 2620, 600, 1.1, 8);
    L.exitAt(6760, 520);
    add(L, 2, 0);
  }
  // ===== III. Autumn Temple — part two: the bell tower =====
  {
    const L = new LB({ id: 5, theme: 'autumn', w: 7400, music: 'autumn', melody: 'mountain', start: [170, 600], seed: 313 });
    L.ground(0, 1560, 600);                                      // 0–1560
    L.bell(700, 600, 0, 10).bell(980, 600, 3, 10).gate(10, 1100, 80, 40, 520);
    L.pillar(1300, 90, 600, 110).pillar(1450, 90, 600, 220);
    // M1 route (下击 then 飞白): two thorn stones bounce A-Yin up into a high shaft — page 32
    L.shaft(160, 70, 300, 32).thornStone(211, 440).thornStone(370, 520);
    L.ground(1560, 700, 340);                                    // 1560–2260
    L.drip(2050, 190, 340, 2.4);
    L.ground(2260, 1740, 600);                                   // 2260–4000
    L.rock(2830, 495, 140);
    L.bell(2350, 600, 1, 11).bell(2900, 495, 4, 11).bell(3300, 600, 2, 11).gate(11, 3400, 80, 40, 520);
    L.draft(4300, 100, 200, 600);
    L.ground(4000, 300, 600);
    L.ground(4400, 600, 280);                                    // 4400–5000
    L.hide(4520, 175, 110).page(4575, 135, 22);                  // secret: needs “Bright Moon”
    L.string(5000, 5300, 280, 1);
    L.ground(5300, 300, 360);                                    // 5300–5600
    L.cloud(5400, 252, 130, 0, 38, 4).page(5465, 214, 26);
    L.string(5600, 5900, 360, 3);
    L.ground(5900, 300, 360);                                    // 5900–6200
    L.ground(6200, 1200, 600);                                   // arena 6200–7400
    L.pillar(6440, 80, 600, 130).pillar(7000, 80, 600, 130);
    L.spit(3420, 560, [4, 1]).wisp(500, 545, 1).crow(1900, 170, 4).crow(2900, 260, 0).wisp(3600, 545, 3).shade(3900, 540, [0, 2, 4]).crow(4700, 130, 2).crow(5750, 200, [1, 4]);
    L.sign(560, 600, 'bell').sign(1220, 600, 'pillar').sign(4200, 600, 'draft');
    L.cp(120, 600).cp(1600, 340).cp(3440, 600).cp(4440, 280).cp(5330, 360).cp(5940, 360);
    L.folk('memory', 3700, 600, 'memoryPre', 'memoryAgain', 17);
    L.trig(300, 'b2Tower').trig(600, 'bellTip');
    L.deco('temple', 2600, 600, .9, 5).deco('pine', 4150, 600, 1, 3);
    L.guard('lion', 6200, 7280, 6320, { respawn: 6260 });
    L.exitAt(7340, 600);
    add(L, 2, 1);
  }
  // ===== IV. Winter Ridge — part one: the snow ridge =====
  {
    const L = new LB({ id: 6, theme: 'winter', w: 6600, music: 'winter', melody: 'moon', start: [170, 600], seed: 404 });
    L.ground(0, 1400, 600).pillar(1290, 90, 600, 110).page(1335, 300, 9);
    L.ground(1400, 1000, 400);
    [2520, 2750, 2980, 3180].forEach(x => L.hide(x, 420, 120));
    L.hide(2860, 270, 100).page(2910, 230, 10);
    L.ground(3300, 900, 420).stele(3500, 420, [3, 0, 2, 1], 2, [1, 2]).gate(2, 3750, -100, 40, 520);
    const w = L.water(4200, 600, 760, 432);
    [4310, 4520, 4720].forEach(x => L.pad(w, x, 110));
    L.fog(4595, -300, 60, 732).page(4720, 380, 11);
    L.ground(4800, 600, 420).pillar(5100, 80, 420, 140).hide(5230, 210, 100).ground(5400, 1200, 160);
    L.spit(820, 560, [3, 4]).wisp(600, 545, 4).shade(1150, 520, [2, 0, 4]).wisp(3900, 370, 0, 40).wisp(3980, 340, 2, 40).wisp(4060, 370, 4, 40).wisp(4140, 350, 1, 40).wisp(5700, 110, 3).wisp(6000, 105, 0);
    L.crow(1800, 220, 3).crow(6200, 40, [1, 4]);
    L.sign(1200, 600, 'pillar').sign(2330, 400, 'moon');
    L.cp(120, 600).cp(1470, 400).cp(3370, 420).cp(4870, 420).cp(5470, 160);
    L.npc('echo', 2150, 400, 'moon', 'echoPre', 'echoPost', 'echoAgain');
    L.folk('lantern', 820, 600, 'lanternPre', 'lanternAgain', 18);
    L.trig(3440, 'moonTip');
    L.deco('pavilion', 2150, 400, 1, 1);
    L.exitAt(6300, 160);
    add(L, 3, 0);
  }
  // ===== IV. Winter Ridge — part two: the frozen lake =====
  {
    const L = new LB({ id: 7, theme: 'winter', w: 7400, music: 'winter', melody: 'moon', start: [170, 600], seed: 414 });
    L.ground(0, 900, 600);
    const lake = L.water(900, 1200, 760, 612);
    [1010, 1240, 1470, 1700, 1930].forEach(x => L.pad(lake, x, 110));
    L.ground(2100, 700, 600);                                    // 2100–2800
    L.hide(2300, 495, 110).hide(2500, 395, 110).hide(2700, 300, 110).page(2755, 262, 27);
    L.ground(2800, 900, 600);                                    // 2800–3700
    L.drip(2950, 380, 600, 2).drip(3100, 380, 600, 2, .8).drip(3250, 380, 600, 2, 1.6);
    L.string(3700, 4000, 600, 0).hide(4100, 560, 110).string(4210, 4500, 560, 3);
    L.ground(4500, 900, 600);                                    // 4500–5400
    L.cloud(5480, 560, 130, 140, 0, 4.5);
    // M1 route (飞白 then 下击): kick up a tall shaft on the shore, then bounce along thorn stones to the page — page 33
    L.chimney(300, 600, 480, null).thornStone(540, 230).thornStone(740, 230).page(830, 70, 33);
    L.ground(5900, 1500, 600);                                   // arena 5900–7400
    L.spit(5320, 560, [1, 2]).crow(1350, 380, 2).crow(1800, 380, [4, 1]).shade(2600, 540, [3, 0, 2]).crow(4800, 360, 1).wisp(5000, 545, 4).crow(5150, 360, [2, 0]).wisp(700, 545, 3);
    L.cp(120, 600).cp(2140, 600).cp(3600, 600).cp(4540, 600).cp(5940, 600);
    L.folk('woodcutter', 620, 600, 'hunterPre', 'hunterAgain', 19);
    L.trig(250, 'b3Lake');
    L.deco('pavilion', 6000, 600, .8, 3);
    L.guard('wolf', 6150, 7280, 6260, { respawn: 6200 });
    L.exitAt(7340, 600);
    add(L, 3, 1);
  }
  // ===== V. The Empty Pavilion =====
  {
    const L = new LB({ id: 8, theme: 'finale', w: 6500, music: 'winter', melody: null, start: [170, 600], seed: 505 });
    L.ground(0, 700, 600);
    const w = L.water(700, 400, 840, 612);
    L.pad(w, 900, 120);
    L.ground(1100, 400, 600).ground(1500, 500, 340);
    L.hide(2080, 360, 110).hide(2260, 360, 110);
    L.ground(2450, 600, 600);                                    // 2450–3050
    L.pillar(3150, 90, 900, 400).pillar(3350, 90, 900, 400);
    L.ground(3550, 450, 600);                                    // 3550–4000
    L.draft(3960, 110, 260, 600);
    L.ground(4100, 500, 330);                                    // 4100–4600
    L.string(4600, 4900, 330, 2);
    L.ground(4900, 200, 330);                                    // 4900–5100
    L.ground(5100, 1400, 600);                                   // arena
    L.spit(2800, 560, [2, 0]).wisp(420, 545, 2).shade(1320, 540, [4, 1, 3]).wisp(1800, 290, 0, 100).crow(2800, 380, [0, 4]).shade(3800, 540, [2, 3, 1]).crow(4350, 170, [1, 3]);
    L.cp(120, 600).cp(1160, 600).cp(1560, 340).cp(2520, 600).cp(3600, 600).cp(4140, 330);
    L.folk('fisher', 2700, 600, 'finFisher', 'finFisher').folk('crane', 3800, 600, 'finCrane', 'finCrane').folk('monk', 4250, 330, 'finMonk', 'finMonk');
    L.trig(2480, 'finWalk').trig(560, 'finBridge');
    L.deco('bridgeArch', 900, 600, 1, 1);
    L.deco('pavilion', 5840, 600, 1.35, 1);
    L.arena = { x0: 5200, x1: 6480, trigger: 5320 };
    add(L, 4, 0);
  }
  return out;
}
const LEVELS = buildLevels();
