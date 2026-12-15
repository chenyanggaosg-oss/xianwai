# 弦外 · Beyond the Strings

An original ink‑wash (水墨) musical puzzle‑platformer. You are A‑Yin, a drop of ink that wakes inside an unfinished landscape scroll. Play the five pentatonic notes 宫 商 角 徵 羽 to dispel ink wraiths, open stone gates, and learn four lost melodies that bend the painted world — then restore its color.

一款原创水墨风音乐解谜平台游戏。你是阿音——一滴在未完成的山水画卷里醒来的墨。用宫商角徵羽五音驱散墨魇、开启石门，学会四首失落的古曲来改变画中世界，并让山河重新着色。

## Play / 运行

* **Browser 浏览器**: open `index.html` (works from `file://`, no server needed).
* **Desktop 桌面版 (Electron)**:
  ```bash
  npm install
  ```
  ```bash
  npm start
  ```

## Controls / 操作

| Action 动作 | Keyboard 键盘 | Gamepad 手柄 | Touch 触屏 |
|---|---|---|---|
| Move 移动 | ← → / A D | Left stick / D‑pad | ◀ ▶ bottom left 左下 |
| Jump, hold to glide 跳跃，按住滑翔 | Space / W / ↑ | A | Big button bottom right 右下大圆键 |
| Notes 宫 商 角 徵 羽 | 1 2 3 4 5 or H J K L ; | LB X Y B RB | Arc of 5 buttons, right 右侧五音键 |
| Qin sweep 挥琴横扫 | F / X | RT | 琴 beside jump 跳跃键旁 |
| Down strike (bounce) 下劈弹起 | hold ↓ + F in the air | ↓ + RT | 琴 while falling onto a target 下落时自动 |
| Wall slide / kick 飞白（after the Ink Carp 墨鲤之后） | press into a wall in the air, Space to kick | same | same |
| Talk 交谈 | E / S / ↓ | LT | ◎ above ◀ ▶ |
| Archive 卷轴 | Tab / C | Back | Scroll icon, top right 右上 |
| Pause 暂停 | Esc / P | Start | ❚❚ top right 右上 |

On phones and tablets the game runs in landscape (a rotate prompt shows in portrait), goes fullscreen on the first tap where the browser allows, and menus can be tapped directly. On iPhone, use Share → Add to Home Screen for fullscreen.
手机/平板请横屏游玩（竖屏会提示旋转），首次轻触自动全屏（浏览器支持时），菜单可直接点选。iPhone 可用「分享 → 添加到主屏幕」获得全屏体验。

## Melodies / 曲谱

| Melody 曲 | Notes 音 | Effect 效果 |
|---|---|---|
| 流水 Flowing Water | 宫 商 角 商 (1 2 3 2) | Raise/lower nearby water; lotus pads float up 水涨水落 |
| 清风 Clear Breeze | 角 羽 徵 羽 (3 5 4 5) | Updraft (once per leap), clears ink fog 乘风上升、吹散墨雾 |
| 高山 High Mountains | 羽 徵 商 宫 (5 4 2 1) | Raise/lower 山 pillars 石柱升降 |
| 明月 Bright Moon | 宫 角 羽 角 (1 3 5 3) | Reveals hidden platforms & stele notes, purifies wraiths 照见隐物、净化墨魇 |

## Content / 内容

* 5 chapters told across 9 scrolls: each season has two scrolls (the second ends in a guardian fight), then the finale, The Empty Pavilion. Roughly 2 hours (estimate).
* 4 teachers, 8 villagers with their own small stories, 28 lost pages (8 are gifts, 4 are hidden behind melodies you learn later), a three‑phase final encounter (purify → call‑and‑response → play all four melodies), prologue, 4 interludes in the painter's study, epilogue, and a true ending for collecting every page.
* 4 chapter guardians — Ink Carp, Ink Kite, Stone Lion, Snow Wolf. Each is exposed with that chapter's melody (raise the pond, call the wind, raise pillars in the lion's path, moonlight), then must be answered note for note in a call‑and‑response.
* Combat: wisps, ink wraiths and crows patrol, notice you (a red “!”), chase you and return home when you get away; larger wraiths wind up and lunge. A wrong note in the middle of a wraith's phrase enrages it, and three quick wrong notes in a fight snap a string: no notes for about 2 seconds while everything nearby rushes in. Single, deliberate notes are never punished.
* Techniques — three quick notes: 宫宫商 Pluck (sound wave), 商商羽 Ripple (shield that blocks one hit), 角角徵 Gale Step (dash, also in the air), 徵徵宫 Mountain Echo (shockwave). Pluck is known from the start; the others are learned by calming the first three guardians, and calming the fourth makes techniques recover faster.
* Musical mechanics on top of the four melodies: qin strings that become bridges when you play their note, bell groups that open gates when rung together, drifting clouds, updraft columns, ink drips, diving crows.
* Full Chinese / English text, keyboard + gamepad, autosave at lanterns, 7 achievements wired to Steam.
* All art is painted procedurally at load time (mountains with 披麻皴 strokes, pines, bamboo, willows, temples). Black‑and‑white ink until you learn each chapter's melody, then the chapter blooms into 青绿山水 color.
* All audio is synthesized live: Karplus‑Strong guqin with slides and vibrato, xiao flute, bells, ambience, and composed pentatonic scores for each chapter.

## Project layout / 目录

```
index.html          entry
css/fonts.css       embedded, subset fonts (Ma Shan Zheng + LXGW WenKai, SIL OFL 1.1)
js/vendor/three.min.js  three.js r159 (MIT, see js/vendor/THREE_LICENSE.txt) — renders the 3D heroine
js/hero3d.js        3D heroine: toon meshes + ink outline, driven by the HeroRig skeleton and cloth
js/util.js          math, RNG, noise
js/i18n.js          all text: UI, dialogue, lore, credits (zh / en)
js/audio.js         qin / xiao / bell synthesis, ambience, music sequencer
js/paint.js         procedural ink brush, mountains, trees, buildings, characters
js/levels.js        level layouts (9 scrolls)
js/story.js         added story text: villagers, guardians, interludes, extra pages
js/guardian.js      the four chapter guardians
js/paint2.js        drawing for villagers, crows, strings, bells, clouds, drafts, drips
js/touch.js         on-screen touch controls
js/world.js         themes, level runtime, pre‑painting
js/player.js        movement, glide, collision
js/fx.js            particles
js/boss.js          final encounter
js/cutscene.js      painted cutscenes
js/game.js          states, input, saving, HUD, menus
electron/           desktop shell + Steam bridge (steamworks.js, optional)
tools/              font subsetting, store‑asset renderer
```

After changing any text, rebuild the font subset so new characters render:

```bash
python3 tools/build_fonts.py MaShanZheng-Regular.ttf path/to/lxgwwenkaigbscreen
```

See **STEAM_RELEASE.md** for the full path to a Steam release.
