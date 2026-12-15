# Studio — roles, ownership, process

The game is built like a small studio: one **producer** session plans, reviews, merges, runs QA and deploys; each discipline works in its **own session on its own branch**.

## Process (per milestone)
1. **Brief** — the producer writes the milestone goals below and starts each role's session with its brief.
2. **Build** — each role works on `studio/<area>`, owning the files listed for it. Touch other files only minimally (a hook line, a script tag) and say so in your report.
3. **Self-test** — screenshots + the relevant `tools/tests/*` + `smoke9.js`.
4. **Hand-off** — push the branch, then message the producer session (id given in your brief) with: what changed, files touched outside your ownership, test results, known issues, and suggestions for other roles.
5. **Integrate** — the producer merges branches in order, rebuilds fonts, runs `tools/tests/run_all.sh`, plays through, fixes conflicts, deploys to GitHub Pages and the claude.ai artifact, and reports to the director (the user).
6. **Review** — the director plays the build and gives feedback; it becomes the next milestone's briefs.

## Roles and file ownership
| Role 职位 | Branch | Owns | Must not change |
|---|---|---|---|
| Producer 制作人 / Integrator / QA lead | `main` | merges, `STUDIO.md`, `css/fonts.css`, `index.html` script order, deploys | — |
| Level Designer 关卡策划 | `studio/level` | `js/levels.js`, new `js/map.js` | movement physics in `player.js` |
| Combat Designer 战斗策划 | `studio/combat` | `js/guardian.js`, `js/boss.js`, enemy AI in `world.js` (`updateWisp`/`updateCrow`/`updateSpit`) | level geometry |
| Artist 美术 | `studio/art` | new `js/npcs.js`, `js/paint.js` (non-player parts), `js/arch.js`, `js/enemies.js` | game rules |
| Audio Designer 音频 | `studio/audio` | `js/audio.js` | anything visual |
| Narrative Designer 文案 | `studio/narrative` | `STORY.md`, `js/story.js`, text in `js/i18n.js` | mechanics |

Shared hot spots — keep edits tiny and localized: `js/game.js`, `js/world.js`, `index.html`, `js/i18n.js`.

## Milestone M1 — "Depth" (current)
Quality bar: a commercial 2D action-adventure of the Hollow Knight tier in feel and finish (bar only — everything original).

- **Level Designer** — an in-game map (opened from the Archive and with key `M`): the scroll's terrain drawn as an ink map, revealed as you explore, with markers for lanterns (checkpoints), lost pages found/missing, NPCs and the exit; plus at least one optional ability-gated route per chapter that uses Flying White (wall shafts) and the downward strike (thorn/wisp bounces), each rewarding something.
- **Combat Designer** — every guardian (Carp, Kite, Lion, Wolf) gets two new attacks and a real phase change with a staged transition (pause, roar/pose, arena change); readable telegraphs for every attack; the final boss gets the same treatment. Keep each fight beatable on touch.
- **Artist** — villagers and teachers (fisher, crane, monk, child and every other `npc`/`folk` kind) redrawn to the heroine's standard: proper silhouettes, idle animation (breathing, blinking, cloth sway), a talk pose; plus a pass on the title screen composition.
- **Audio Designer** — a distinct theme for each guardian fight and the final boss with intensity layers that follow the fight's phases; footsteps per surface, wall-slide and qin-swing foley; richer instrument voices (guzheng/pipa-like plucks, dizi, sheng drones) — all synthesized, no samples.
- **Narrative Designer** — a bestiary (图鉴) entry for every creature and guardian in the Archive (data in `story.js`, a codex tab), varied repeat-talk lines for every villager that change with story progress, and a consistency pass of all text against `STORY.md`.

Producer session id: see your brief.
