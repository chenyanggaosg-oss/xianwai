# 《弦外》故事设定 · Story Bible

Every line of dialogue, every page and every mechanic should agree with this file.

## The two friends

- **枯桐 Kutong**: a qin player. As a poor young man he carved his qin from a lightning-struck paulownia log.
- **云叟 Yunsou**: a painter. He heard Kutong play beneath a bridge and stood listening for three days.
- **The pact (约):** for every song, a painting, and never one without the other. Spring stream, summer bamboo, autumn temple and winter ridge each have a song, and those four songs are the game's four melodies.
- **Their unfinished scroll 《弦外山河图》:** its last section is an empty pavilion. Yunsou never decided whom to paint inside it.

## What happened (one timeline)

1. Kutong falls ill and his playing grows faint. Yunsou paints the wind for him: "If you can't play, let the wind play for you."
2. **The last winter:** Kutong sends a six-character letter: "雪停了，你就来" (When the snow stops, come). Yunsou walks as far as the bridge and turns back because the snow is too heavy. It snows for nine days. On the tenth morning the snow stops; Kutong died the night before.
3. Yunsou sits beneath the temple bell for a whole autumn. He strikes the stone lion and cracks its brow.
4. At home he burns every painting except this scroll. The ashes fall into his inkstone. **Because of the pact, every grain of ash still remembers one note of its painting's song.**
5. Every winter night he tells the blank scroll: "雪还没停。等雪停了，我就去。" (The snow hasn't stopped. When it stops, I'll go.) He is stuck in the moment he didn't go.
6. One night the snow stops. A drop of ink falls from his brush: **A-Yin (阿音)**.

**Who A-Yin is:** Kutong once said, "When I play, I'm only waiting for your brush to come down." A-Yin is that stroke, the one Kutong waited for all his life. Her journey through the four seasons is Yunsou finally making the trip he never made.

## How mechanics map to the story

| Mechanic | In the story |
|---|---|
| Playing notes, 宫商角徵羽 | Kutong's music, carried by A-Yin |
| Ink wisps show a note; playing it lets them rest | Ash of burned paintings; each grain remembers one note of its song |
| Larger wraiths need a phrase | Thicker ash remembers a whole phrase |
| The four melodies, taught by the fisher, crane, stone monk and Kutong's echo | The four songs of the pact; learning one brings that season's color back |
| Heartstrings (HP) | A-Yin's qin strings |
| Wild playing snaps a string | The fisher's lesson: a qin is played for someone who understands |
| Stone lamps (checkpoints) | Lamps Yunsou painted along the road "in case someone comes back" (the innkeeper) |
| Lost pages | Scraps that blew away while the paintings burned (ferryman, woodcutter, hunter) |
| Color returning | Yunsou's grief easing; the interludes show the real scroll changing |

## The guardians: four stages of grief

| Scroll | Guardian | Stage | The memory it is made of | How it resolves |
|---|---|---|---|---|
| I下 | 墨鲤 Ink Carp | 不信 Denial | The carp Kutong fed half a rice cake every morning. "As long as the water stays still, it doesn't hurt." | "The rice cake was sweet." |
| II下 | 墨鸢 Ink Kite | 不甘 Anger | The birthday kite Kutong made. "He let go first!" | "It was me who wouldn't come down." |
| III下 | 石狻 Stone Lion | 不舍 Bargaining | The friends promised to ring the New Year bell 108 times together; Yunsou stopped laughing at 107. "As long as the 108th never sounds, he is still on his way." | The 108th strike rings out. |
| IV下 | 雪狼 Snow Wolf | 不醒 Despair | The nine days of snow. "He's gone. What then?" | "…The snow has stopped." |
| 终 | 墨魇 Ink Wraith | (Acceptance) | Yunsou's grief itself | He hears the four songs and realizes "that stroke was you." |

The bell puzzles in the bell-tower scroll are the same 108 strikes. The faded figure under the bell keeps counting "107…"; after the lion is calmed, the figure says "…You came."

## Interludes (outside the painting, after each season)

1. The stream turns faintly green, and Yunsou dreams of someone feeding fish.
2. He hangs the scroll on the wall for the first time in three years and keeps the broken kite.
3. He touches the lion's crack ("I did that"), rings the 108th strike, and thanks the novice.
4. **This time he does not wait.** With the snow still falling, he walks out into it with his lantern.

## The finale

- A bridge: "One winter, someone walked this far, and turned back. This time, the snow has stopped."
- The empty pavilion, then the wraith.
- **Epilogue:** Yunsou wakes to find the snow has stopped and A-Yin sitting in the pavilion. At last he knows whom to paint there: beside her, Kutong playing; across from him, himself, listening.
- **True ending (all pages found):** he inscribes "弦外有知音" (beyond the strings, a kindred spirit).

## Creatures (bestiary canon, `BESTIARY` in `js/story.js`)

| Creature | What it is |
|---|---|
| 墨灵 Ink Wisp | One grain of a burned painting's ash; remembers one note. |
| 面魇 Masked Wraith | Thick ash that remembers a whole phrase; its paper opera mask is one Yunsou painted on a fan after taking Kutong to the opera. (The generic word 墨魇 "ink wraith" still covers them in hints; **the** Ink Wraith is the final boss.) |
| 墨鸦 Ink Crow | Yunsou's crows: "They fly over to check on you for me." Still looking for Kutong's window. |
| 砚灵 Inkstone Spirit | The inkstone Kutong bought Yunsou with his first fee; the ash fell into it; it spits the words never said. |
| 滴墨 Ink Drips | In his last years Yunsou's hand shook; ink fell before the brush reached paper. |
| 墨雾 Ink Fog | Yunsou's sighs over the blank paper on winter nights. |

Villagers react to progress (melodies, guardians calmed, pages, ending) via `TALK` in `js/story.js`. They live inside the scroll but remember the world outside it; after the ending they sense it ("someone laughing outside the painting").
