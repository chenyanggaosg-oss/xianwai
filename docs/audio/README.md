# 弦外 · Audio (M1)

Everything is synthesized live in `js/audio.js` with Web Audio: no samples, no network.
The MP3s here are **offline renders of that code** so they can be listened to outside the game
(made with `node tools/audio/render.js --mp3`). They are not loaded by the game.

## Previews

| File | What to listen for |
|---|---|
| `title.mp3` `spring.mp3` `summer.mp3` `autumn.mp3` `winter.mp3` `ending.mp3` | chapter scores. Qin lead throughout. Spring and summer add dizi and a zheng ripple, summer adds bamboo woodblocks, autumn adds a temple bell and sheng, winter adds xiao, sheng and harmonics, and the ending gives the lead to the dizi |
| `spring_combat.mp3` | the same score with the combat drum layer fully in, as when A-Yin is hunted |
| `g_carp.mp3` | **Ink Carp, Denial**: a rippling zheng that never stops and a heartbeat that nobody admits to. Its B phrase keeps insisting on one note and never comes home to D |
| `g_kite.mp3` | **Ink Kite, Anger**: fast (138 bpm), with pipa 轮指 tremolo, 堂鼓 drums and cymbals, and a melody that climbs and won't come down |
| `g_lion.mp3` | **Stone Lion, Bargaining**: a temple bell counts every bar while the 木鱼 chants. Every phrase stops one step short of home, on the 107th; only the win resolves it |
| `g_wolf.mp3` | **Snow Wolf, Despair**: low tremolo strings, a sheng in the snow and a dizi howl that glides down. In the last stand the drums gallop |
| `finale.mp3` | **Ink Wraith**: the title theme turned dark. The B phrase quotes the four songs. It is hushed during the echo phase, and each melody cast brings back one season's instrument (zheng for water, dizi for wind, bell and drum for mountain, strings and harmonics for moon) |
| `foley.mp3` | footsteps on earth, stone, wood, snow, lotus pad and cloud; then landings (light, medium, heavy), two wall kicks, four qin swings, a downward strike, glide wind and a wall-slide scrape |
| `instruments.mp3` | zheng (with a 按音 bend), pipa (with 轮指), dizi, xiao, sheng, temple bell, gong, cymbals, drum roll, big drum |

Each boss preview runs through all its stages: stage 0 for 0–6 s (intro, drone only), stage 1 from 6 s, a foe's phrase with the band ducked at 16–20 s, stage 2 at 26 s, stage 3 at 44 s, then `resolve()` (the win) at 58 s.
The finale preview: wisps at 3 s, echo at 14 s, the songs at 24 s, then one melody cast each at 32, 38, 44 and 52 s, and the win at 66 s.

## API for other roles

All calls are safe before audio starts: they do nothing until the first key press or tap creates the AudioContext.

```js
SND.music.play(name, intensity)  // chapters: title spring summer autumn winter ending (intensity <= .5 = sparse)
                                 // guardians: g_carp g_kite g_lion g_wolf (game.js plays 'g_' + kind) · final boss: finale
SND.music.setStage(n, quiet)     // boss intensity layers, louder per stage:
                                 //   guardians: 0 intro · 1 fight · 2 second phase · 3 last stand
                                 //   Ink Wraith: 1 wisps · 2 echo (hushed) · 3 the songs · 4..7 = +1 season per melody cast
                                 // raising the stage plays the phase stinger (gong + drum roll) unless quiet === true
SND.music.listen(on)             // duck the band (about -6 dB) while a foe sings a phrase and A-Yin answers
SND.music.stinger(kind)          // 'phase' | 'hit' | 'resolve' one-shots
SND.music.resolve()              // the fight is won: the band falls away to a held tonic chord + bell
SND.motion(player)               // once per Player.update: footsteps per surface, glide wind, wall-slide scrape
SND.land(vy, ground)  SND.wallKick(side)  SND.strum(dir, down)  SND.step(surface, vel)
SND.zheng(f, o) SND.pipa(f, o) SND.dizi(f, o) SND.sheng([f…], o) SND.templeBell(f, o) SND.gong(o) SND.cymbal(o)
```

Current hooks, each one line:

- `guardian.js`:
  - the intro's end calls `setStage(1)`
  - `beginCall` calls `listen(true)`
  - `strike` calls `setStage(4 - hp)` (hp 2 gives stage 2, hp 1 gives stage 3)
  - `miss` calls `listen(false)`
  - `defeat` calls `resolve()`
- `boss.js`:
  - the intro, P2 and P3 dialogs call `setStage(1)`, `setStage(2, true)` and `setStage(3)`
  - each melody cast calls `setStage(3 + cast.size)`
  - the last cast calls `resolve()`

**Combat Designer:** when you stage the new phase transitions (pause, roar, arena change), call `SND.music.setStage(2)` or `setStage(3)` at the moment of the roar; the stinger lands with it. If your phase change happens somewhere other than `strike`, move the `setStage(4 - this.hp)` line there.

Footstep surfaces come from the ground object plus the level theme:

| Ground | Surface |
|---|---|
| lotus pads | lotus |
| string bridges | a soft pluck of the string's own note |
| clouds | cloud |
| raised pillars | stone |
| gate tops and moonlit planks | wood |
| rocks | stone |
| ground in spring and summer | earth |
| ground in autumn | stone |
| everything in winter and the finale | snow |

## Measured levels

Rendered offline through the full chain (music volume 0.7, compressor and limiter), and measured with BS.1770 K-weighted gated loudness:

| Track | Peak dBFS | Integrated LUFS |
|---|---|---|
| title / spring / summer / autumn / winter / ending | −10.1 / −10.3 / −11.2 / −10.2 / −10.1 / −13.8 | −27.1 / −27.2 / −27.7 / −27.1 / −28.2 / −27.8 |
| spring, sparse (melody not yet learned) / with combat drums | −13.3 / −7.8 | −29.4 / −26.3 |
| g_carp, stages 0 / 1 / 2 / 3 | −5.1 | −34.5 / −25.3 / −23.7 / −22.8 |
| g_kite, stages 0 / 1 / 2 / 3 | −5.0 | −35.1 / −25.7 / −23.8 / −21.0 |
| g_lion, stages 0 / 1 / 2 / 3 | −5.6 | −33.5 / −25.6 / −23.6 / −22.1 |
| g_wolf, stages 0 / 1 / 2 / 3 | −4.0 | −33.4 / −24.9 / −23.6 / −22.8 |
| finale: wisps / echo / songs / all four | −2.5 | −26.4 / −34.4 / −24.9 / −22.4 |
| footsteps, per surface | — | −36.8 to −37.9 (cloud −43.6) |

- **Chapters** sit within about 1 LU of each other. The old score spread over about 2 LU, from −27.2 to −29.2.
- **Fights** rise about 1.5 LU per stage.
- **Peaks** never pass −2.5 dBFS, and a safety limiter (threshold −4 dB, ratio 20:1) now sits after the master compressor.
