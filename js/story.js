'use strict';
// ---------- Story expansion: guardians, bystanders, more pages, interludes, true ending ----------

Object.assign(SPEAKER, {
  carp: { zh: '墨鲤', en: 'Ink Carp' },
  kite: { zh: '墨鸢', en: 'Ink Kite' },
  lion: { zh: '石狻', en: 'Stone Lion' },
  wolf: { zh: '雪狼', en: 'Snow Wolf' },
  child: { zh: '牧童', en: 'Herd Boy' },
  ferryman: { zh: '艄公', en: 'Ferryman' },
  woodcutter: { zh: '樵夫', en: 'Woodcutter' },
  kitechild: { zh: '放鸢的孩子', en: 'Kite-Flying Girl' },
  novice: { zh: '小沙弥', en: 'Little Novice' },
  memory: { zh: '旧影', en: 'A Faded Figure' },
  lantern: { zh: '客栈老板娘', en: 'Innkeeper' },
  hunter: { zh: '猎户', en: 'Hunter' },
});

Object.assign(DIALOG, {
  // ----- bystanders -----
  childPre: [
    L('child', '咦，小墨点！你也是从那个白胡子爷爷的笔里掉出来的吗？', 'Hey, little ink drop! Did you fall out of the white-bearded grandpa’s brush too?'),
    L('child', '他以前天天来溪边洗笔，洗下来的墨，第二天都变成了蝌蚪。后来，他就不来了。', 'He used to wash his brushes in the stream every day, and the ink turned into tadpoles by morning. Then he stopped coming.'),
    L('child', '这个给你——我在石头缝里捡的，上面有字，我不认得。', 'Here, take this — I found it between the stones. It has writing on it. I can’t read it.'),
  ],
  childAgain: [L('child', '等溪水醒了，我要在这儿放鸭子！', 'When the stream wakes up, I’m going to bring my ducks here!')],
  ferryPre: [
    L('ferryman', '过潭？难喽。潭里睡着一尾墨鲤，谁靠近就扑谁。', 'Cross the pool? Not easily. An ink carp sleeps down there, and it lunges at anyone who comes near.'),
    L('ferryman', '它原本只是尾黑鲤。琴师每天清早来喂它半块米糕。琴师走后，它就再没浮上来过。', 'It used to be just a black carp. Every morning the qin player fed it half a rice cake. After he was gone, it never surfaced again.'),
    L('ferryman', '你身上有琴味儿……兴许它肯听你的。这片纸，是那年随着烟飘到我船上的，边都烧焦了。', 'You smell of the qin… maybe it will listen to you. This scrap drifted onto my boat with the smoke that year. Its edges are burned.'),
  ],
  ferryAgain: [L('ferryman', '潭水涨起来的时候，它总要浮上来透口气。', 'Whenever the pool rises, it has to come up for air.')],
  woodPre: [
    L('woodcutter', '砍柴的不砍桐木，这是规矩。', 'Woodcutters don’t cut paulownia. That’s the rule.'),
    L('woodcutter', '只有一回，雷劈了山顶那棵老桐，琴师求我把烧焦的那段给他。', 'Only once — lightning struck the old paulownia on the peak, and the qin player begged me for the scorched piece.'),
    L('woodcutter', '他抱着那块黑木头，笑得跟孩子一样。……这片纸，是前些年从山上飘下来的，烧得只剩一角。', 'He hugged that black log and laughed like a child. …This scrap blew down from the mountain a few years back. Only a corner is left.'),
  ],
  woodAgain: [L('woodcutter', '风从竹梢过的时候，你仔细听——像不像有人在调弦？', 'When the wind runs over the bamboo tops, listen closely — doesn’t it sound like someone tuning a string?')],
  kitePre: [
    L('kitechild', '我的风筝！线断了，挂到鸢峰上去了……', 'My kite! The string snapped and it got stuck up on Kite Peak…'),
    L('kitechild', '娘说，山顶那只大墨鸢，是好多好多断了线的风筝变的。', 'Mama says the big ink kite on the peak is made of lots and lots of kites whose strings broke.'),
    L('kitechild', '你要是上去了，帮我看看它好不好。这个给你，是我在山脚捡的。', 'If you go up there, see if it’s all right. Here — I found this at the foot of the mountain.'),
  ],
  kiteAgain: [L('kitechild', '它不是坏风筝。它只是回不了家。', 'It isn’t a bad kite. It just can’t get home.')],
  novicePre: [
    L('novice', '阿弥陀佛……落叶是扫不完的。', 'Amituofo… the leaves never stop falling.'),
    L('novice', '师父说，扫地不是为了扫干净，是为了让心静下来。', 'Master says we don’t sweep to make it clean. We sweep to make the heart quiet.'),
    L('novice', '山门口的石狮子，最近夜里总在叹气。施主若上钟楼，替我问它一声好。', 'The stone lion at the gate has been sighing at night. If you go up to the bell tower, ask after it for me.'),
  ],
  noviceAgain: [L('novice', '一叶落，知天下秋。', 'One falling leaf, and the whole world knows it is autumn.')],
  memoryPre: [
    L('narr', '钟下站着一个淡淡的影子，像是在等人。', 'A faint figure stands beneath the bell, as if waiting for someone.'),
    L('memory', '“老桐，你又迟到了。一百零八下，说好一起撞的。”', '“Old Tong, late again. A hundred and eight strikes — we said we’d ring them together.”'),
    L('memory', '“……算了，我先撞着。你来了，就接着往下数。”', '“…Never mind. I’ll start. When you get here, just keep counting.”'),
  ],
  memoryAgain: [L('memory', '“一百零七……一百零七……”', '“A hundred and seven… a hundred and seven…”')],
  lanternPre: [
    L('lantern', '这么冷的夜，你是从画里走出来的吧？', 'On a night this cold — you must have walked out of a painting.'),
    L('lantern', '那年冬天，有个老画师背着画箱走到桥头，站了好久，又回来了。', 'That winter an old painter walked to the bridge with his paint box, stood there a long time, and came back.'),
    L('lantern', '他说：“雪太大了，等雪停了再去。”……这页纸，是他落在我店里的。', 'He said, “The snow is too heavy. I’ll go when it stops.” …He left this page at my inn.'),
  ],
  lanternAgain: [
    L('lantern', '灯不能灭。万一有人回来，得看得见路。', 'The lamp mustn’t go out. If someone comes back, they need to see the road.'),
    L('lantern', '画里一路上的石灯，也是他添的。你走累了、走迷了，就回灯下歇一歇。', 'He painted the stone lamps all along the road in there, too. If you get tired or lost, go back and rest beneath one.'),
  ],
  hunterPre: [
    L('hunter', '湖上有狼。雪狼。它不咬人，只是一直跟着你，让你冷。', 'There’s a wolf on the lake. A snow wolf. It doesn’t bite. It just follows you, and makes you cold.'),
    L('hunter', '那年的雪下了九天。第十天放晴，山上就传来了琴师的死讯——就在前一夜。', 'That year it snowed for nine days. On the tenth it cleared, and word came down the mountain that the qin player had died — the night before.'),
    L('hunter', '给，这是我那年在雪里捡的纸，字都洇开了。', 'Here — a page I found in the snow that year. The ink has run.'),
  ],
  hunterAgain: [L('hunter', '月亮一出来，狼就没地方躲了。', 'Once the moon is out, the wolf has nowhere to hide.')],
  // teachers cheer A-Yin on in the finale
  finFisher: [L('fisher', '阿音，溪水跟着你一路来了。', 'A-Yin, the stream has followed you all this way.')],
  finCrane: [L('crane', '别怕高。风会托住你。', 'Don’t fear the height. The wind will hold you.')],
  finMonk: [L('monk', '山记得你走过的每一步。去吧。', 'The mountain remembers every step you took. Go.')],

  // ----- guardians -----
  g_carp_intro: [
    L('narr', '潭水忽然翻涌，一尾巨大的墨鲤从水底浮起。', 'The pool churns. A huge carp of ink rises from the depths.'),
    L('carp', '……又有人来搅这潭水。', '…Someone else has come to stir my water.'),
    L('carp', '走吧。这潭水只要不动，就不会疼。', 'Leave. As long as the water stays still, it doesn’t hurt.'),
  ],
  g_carp_mid: [
    L('carp', '他每天早上来……掰半块米糕……', 'He came every morning… half a rice cake…'),
    L('carp', '后来，就再没有人来了。', 'And then, no one came anymore.'),
  ],
  g_carp_end: [
    L('carp', '米糕……是甜的。', 'The rice cake… it was sweet.'),
    L('narr', '墨鲤沉入水中。再浮上来时，它已是一尾黑白相间的锦鲤，绕着你游了一圈，向潭底去了。', 'The carp sinks. When it surfaces again it is a koi of black and white. It circles you once, then swims down into the deep.'),
  ],
  g_kite_intro: [
    L('narr', '竹海尽头，一只巨大的墨鸢拖着无数断线，在风里盘旋。', 'At the end of the bamboo sea, a vast ink kite circles in the wind, trailing countless broken strings.'),
    L('kite', '线断了。线断了。线断了。', 'The string broke. The string broke. The string broke.'),
    L('kite', '是他先松的手！凭什么要我落地！', 'He let go first! Why should I be the one to come down!'),
    L('kite', '你也是来剪我的线的吗？', 'Have you come to cut my string too?'),
  ],
  g_kite_mid: [
    L('kite', '他说：“飞得再远，线头也在我手里。”', 'He said, “However far you fly, I’ll be holding the end of the string.”'),
    L('kite', '可是，他先松手了。', 'But he let go first.'),
  ],
  g_kite_end: [
    L('kite', '……原来，是我自己不肯落地。', '…So it was me. I was the one who wouldn’t come down.'),
    L('narr', '纸鸢轻轻落在你脚边，纸上有一行歪歪扭扭的字：“贺云老六十寿”。', 'The kite drifts down at your feet. On the paper, in crooked brushstrokes: “For Old Yun, on his sixtieth birthday.”'),
  ],
  g_lion_intro: [
    L('narr', '钟楼前，守门的石狻睁开了眼睛。', 'Before the bell tower, the stone lion that guards the gate opens its eyes.'),
    L('lion', '站住。', 'Halt.'),
    L('lion', '钟只响了一百零七下。只要第一百零八下不响，他就还在来的路上。', 'The bell has rung only a hundred and seven times. As long as the hundred and eighth never sounds, he is still on his way.'),
    L('lion', '谁也别想上钟楼。', 'No one goes up to that bell.'),
  ],
  g_lion_mid: [
    L('lion', '这道裂痕，是他亲手打的。', 'He made this crack with his own fist.'),
    L('lion', '打完，他抱着我哭了一整夜，说：“拿什么换都行，只要再让我数一遍。”', 'Afterward he held me and wept all night. “I’d give anything,” he said, “to count them once more.”'),
  ],
  g_lion_end: [
    L('lion', '……放下，原来不是忘记。', '…So letting go is not the same as forgetting.'),
    L('narr', '石狻伏下身。钟楼上，第一百零八下钟声，终于响了。', 'The lion lies down. Up in the tower, the hundred and eighth strike of the bell rings out at last.'),
    L('memory', '“……你来了。”', '“…You came.”'),
    L('narr', '石狻额上的裂纹里，长出了一棵小小的草。', 'From the crack in the lion’s brow, a tiny blade of grass begins to grow.'),
  ],
  g_wolf_intro: [
    L('narr', '冰面上，一行狼迹无声地延伸过来，却看不见狼。', 'Across the ice, a line of wolf tracks comes toward you without a sound — but there is no wolf.'),
    L('wolf', '好冷。雪还没停。你不能过去。', 'So cold. The snow hasn’t stopped. You can’t cross.'),
    L('wolf', '过去了又能怎样？他已经不在了。', 'And if you did, what then? He is already gone.'),
  ],
  g_wolf_mid: [
    L('wolf', '他等了九天。', 'He waited nine days.'),
    L('wolf', '我……也等了九天。', 'I… waited nine days too.'),
  ],
  g_wolf_end: [
    L('wolf', '……雪停了。', '…The snow has stopped.'),
    L('narr', '雪狼化作一阵细雪，散落在湖面上。冰层之下，有一线琴声缓缓流过。', 'The wolf becomes a flurry of fine snow and settles on the lake. Beneath the ice, a thread of qin music slowly flows.'),
  ],

  // ----- places -----
  b0Pool: [L('narr', '潭水黑得像一方砚台。', 'The pool is as black as an inkstone.')],
  b1Peak: [L('narr', '竹海的尽头，风里挂满了断线。', 'At the end of the bamboo sea, the wind is hung with broken strings.')],
  b2Tower: [L('narr', '钟楼的门，要用钟声去开。', 'The doors of the bell tower open only to bells.')],
  b3Lake: [L('narr', '湖冰之下，似乎有什么在跟着你。', 'Beneath the lake ice, something seems to be following you.')],
  finWalk: [L('narr', '空亭就在前面。四季的路，最后都通到这里。', 'The empty pavilion lies ahead. Every road of the four seasons ends here.')],
  finBridge: [L('narr', '桥。那年冬天，有人走到这里，又回去了。', 'A bridge. One winter, someone walked this far, and turned back.'), L('narr', '这一次，雪停了。', 'This time, the snow has stopped.')],
  stringTip: [L('narr', '空中横着一根若有若无的琴弦。弹出它标着的音，它便能踏足片刻。', 'A barely visible string stretches across the air. Play the note it bears, and for a moment it will hold your weight.')],
  bellTip: [L('narr', '几口钟各自刻着一个音。要赶在第一口钟的余音散尽之前，把它们全部敲响。', 'Each bell bears a note. Ring them all before the first one falls silent.')],
});

Object.assign(SIGNS, {
  string: { zh: '在弦旁弹出它的音，弦便可踏足片刻', en: 'Play a string’s note nearby to walk on it for a moment' },
  bell: { zh: '在每口钟旁弹出它的音，赶在余音散尽前敲响整组', en: 'Play each bell’s note close by — ring the whole set before the hum fades' },
  cloud: { zh: '祥云飘移，站稳了随它走', en: 'Drifting clouds carry you — keep your footing' },
  draft: { zh: '奏《清风》唤醒风道，乘风直上', en: 'Play “Clear Breeze” to wake the wind column and ride it up' },
  drip: { zh: '墨从枝头滴落，看准间隙再走', en: 'Ink drips from above — time your crossing' },
  crow: { zh: '墨鸦会俯冲——抢先弹出它头上的音', en: 'Ink crows dive — play the note above them first' },
});

Object.assign(ACHIEVEMENTS, {
  ACH_G1: { zh: '米糕是甜的', en: 'Sweet Rice Cake' },
  ACH_G2: { zh: '落地', en: 'Coming Down' },
  ACH_G3: { zh: '放下', en: 'Letting Go' },
  ACH_G4: { zh: '雪停', en: 'The Snow Stops' },
  ACH_TRUE: { zh: '弦外有知音', en: 'A Kindred Spirit Beyond the Strings' },
});

PAGES.push(
  { zh: '牧童说，白胡子爷爷常在溪边洗笔。洗下来的墨，第二天都变成了蝌蚪。', en: 'The herd boy says the white-bearded grandpa washed his brushes in the stream, and the ink turned into tadpoles by morning.' },
  { zh: '枯桐每天清早都来潭边，掰半块米糕喂那尾黑鲤。他说：“它听得懂《流水》。”', en: 'Every morning Kutong came to the pool and fed half a rice cake to the black carp. “It understands ‘Flowing Water,’” he said.' },
  { zh: '枯桐的琴，是用雷劈过的桐木斫成的。樵夫说，那棵树倒下的时候，整座山都安静了一下。', en: 'Kutong’s qin was carved from paulownia struck by lightning. The woodcutter says that when the tree fell, the whole mountain went quiet for a moment.' },
  { zh: '云叟六十岁那年，枯桐亲手糊了一只纸鸢送他。放到第三天，线断了。云叟追了半座山。', en: 'For Yunsou’s sixtieth birthday, Kutong made him a paper kite by hand. On the third day the string snapped. Yunsou chased it across half a mountain.' },
  { zh: '老和尚说过，石头也会疼，只是不说。小沙弥一直不懂，直到他看见石狮额上的裂纹。', en: 'The old monk used to say that stones feel pain too; they just don’t say so. The little novice never understood, until he saw the crack in the stone lion’s brow.' },
  { zh: '那年除夕，两人一起撞钟。枯桐说：“一百零八下，烦恼尽消。”云叟数到一百零七，笑得撞不下去。', en: 'One New Year’s Eve they rang the bell together. “A hundred and eight strikes, and every sorrow is gone,” said Kutong. Yunsou reached one hundred and seven and laughed too hard to go on.' },
  { zh: '最后那个冬天，云叟背着画箱走到桥头，站了很久，又回来了。“雪太大了，”他说，“等雪停了再去。”', en: 'That last winter, Yunsou walked to the bridge with his paint box, stood a long time, and turned back. “The snow is too heavy,” he said. “I’ll go when it stops.”' },
  { zh: '雪下了九天。第十天放晴的时候，山上传来消息：琴师走了，就在前一夜。', en: 'It snowed for nine days. When it cleared on the tenth, word came down the mountain: the qin player was gone. He had died the night before.' },
  { zh: '枯桐最后的信，只有六个字：“雪停了，你就来。”信纸角上画着一朵歪歪扭扭的梅花。', en: 'Kutong’s last letter held six characters: “When the snow stops, come.” In the corner of the paper he had drawn a lopsided plum blossom.' },
  { zh: '枯桐说：“我弹琴的时候，其实什么都没想。我只是在等你那一笔落下来。”', en: 'Kutong said, “When I play, I’m not thinking about anything. I’m only waiting for your brush to come down.”' },
  { zh: '云叟烧画那天，烧到最后一幅，手停住了。那是一座空亭，亭中无人。他把它卷起来，藏进了箱底。', en: 'The day Yunsou burned his paintings, his hand stopped at the last one: an empty pavilion with no one in it. He rolled it up and hid it at the bottom of a chest.' },
  { zh: '那座空亭，就是这卷《弦外山河图》的最后一段。他一直没想好，亭中该画谁。', en: 'That empty pavilion is the last section of this very scroll. He never decided whom to paint inside it.' },
  { zh: '溪水流到潭里就不肯走了。云叟说，水也会舍不得。', en: 'When the stream reaches the pool, it will not leave. Yunsou said that water, too, can be reluctant to part.' },
  { zh: '鸢峰上的竹子都朝一个方向弯着——那是纸鸢飞走的方向。', en: 'The bamboo on Kite Peak all bends the same way — the way the kite flew off.' },
  { zh: '钟楼的梁上刻满了名字。最高处的两个挨在一起：一个“桐”，一个“云”。', en: 'The beams of the bell tower are carved with names. The two highest sit side by side: “Tong” and “Yun.”' },
  { zh: '湖面结冰之前，最后倒映着的，是一盏灯。', en: 'Before the lake froze over, the last thing it reflected was a lamp.' },
  // 28, 29 — up the 飞白 shafts (added last so saved page ids stay stable)
  { zh: '云叟教过枯桐写字。枯桐的笔总是太干，拖出一道道白丝。云叟说，这叫“飞白”，是字在喘气。', en: 'Yunsou once taught Kutong calligraphy. Kutong’s brush always ran too dry, trailing threads of white. That, said Yunsou, is “flying white” — the character catching its breath.' },
  { zh: '那方砚台，是枯桐用第一笔润笔钱买来送他的。“墨磨浓一点，”枯桐说，“话就不会说淡了。”', en: 'Kutong bought him that inkstone with the first fee he ever earned. “Grind the ink thick,” Kutong said, “and your words will never come out thin.”' }
);

// shown between chapters: the world outside the painting
const INTERLUDES = [
  [
    { zh: '画外，雨夜。', en: 'Outside the painting: a rainy night.' },
    { zh: '云叟在灯下展开旧卷。溪水那一段，竟泛出了一点青。', en: 'Yunsou unrolled the old scroll beneath his lamp. The stretch of stream had turned faintly green.' },
    { zh: '他揉揉眼睛：“是灯花晃眼了。”', en: 'He rubbed his eyes. “Just the lamplight playing tricks.”' },
    { zh: '那一夜，他梦见了潭边喂鱼的人。', en: 'That night he dreamed of someone feeding fish beside a pool.' },
  ],
  [
    { zh: '画外，蝉鸣。', en: 'Outside the painting: cicadas.' },
    { zh: '三年来第一次，云叟把画卷挂上了墙。', en: 'For the first time in three years, Yunsou hung the scroll on the wall.' },
    { zh: '竹叶的绿，一笔一笔，自己长了回来。', en: 'The green of the bamboo grew back, stroke by stroke, all by itself.' },
    { zh: '他从箱底翻出那只断了线的纸鸢，看了很久，没有扔。', en: 'He found the kite with the broken string at the bottom of a chest. He looked at it a long while, and did not throw it away.' },
  ],
  [
    { zh: '画外，秋风。', en: 'Outside the painting: the autumn wind.' },
    { zh: '云叟上了山，在寺门前的石狮旁坐了一整天。', en: 'Yunsou climbed the mountain and sat beside the stone lion at the temple gate all day.' },
    { zh: '他摸着石狮额上的裂痕：“那年，是我打的。”', en: 'He touched the crack on its brow. “I did that, that year.”' },
    { zh: '黄昏，他撞响了那口钟。只一下——第一百零八下。', en: 'At dusk he rang the bell. Just once — the hundred and eighth.' },
    { zh: '下山时，他对扫叶的小沙弥说了一声“谢谢”。', en: 'On the way down, he said “thank you” to the little novice sweeping the leaves.' },
  ],
  [
    { zh: '画外，大雪。', en: 'Outside the painting: heavy snow.' },
    { zh: '枯桐最后的信上只有一句：“雪停了，你就来。”', en: 'Kutong’s last letter held a single line: “When the snow stops, come.”' },
    { zh: '那一年，云叟一直在等雪停。', en: 'That year, Yunsou waited for the snow to stop.' },
    { zh: '这一次，他没有等。雪还在下，他提起灯，走进了雪里。', en: 'This time he did not wait. With the snow still falling, he lifted his lantern and walked out into it.' },
  ],
];

// added to the epilogue when every lost page has been found
const TRUE_END = [
  { zh: '最后，云叟在空亭旁题了一行小字：“弦外有知音。”', en: 'At last, beside the pavilion, Yunsou inscribed a line in small characters: “Beyond the strings, a kindred spirit.”' },
  { zh: '他把画挂在窗前。从此每个清早，都有人听见画里传出琴声。', en: 'He hung the painting by the window. From then on, every morning, people heard qin music drifting out of it.' },
];

// ---------- techniques: three-note phrases played quickly ----------
// none of these is the opening of a melody (流水 宫商角, 清风 角羽徵, 高山 羽徵商, 明月 宫角羽)
const SKILLS = {
  pluck: { seq: [0, 0, 1], cd: 2.5, from: null, color: [188, 56, 42], name: { zh: '拨弦', en: 'Pluck' },
    desc: { zh: '送出一道音波：驱散小墨灵，震住大墨魇并削去一个音。', en: 'A sound wave: dispels wisps, staggers larger wraiths and strips a note.' } },
  ripple: { seq: [1, 1, 4], cd: 10, from: 1, color: [70, 130, 150], name: { zh: '涟漪', en: 'Ripple' },
    desc: { zh: '水纹护身五息，挡下一次伤害，震开近身之敌。', en: 'A water ward for 5s: blocks one hit and pushes enemies back.' } },
  gale: { seq: [2, 2, 3], cd: 4, from: 3, color: [96, 150, 110], name: { zh: '疾风', en: 'Gale Step' },
    desc: { zh: '向前疾行，途中无伤，穿过的墨灵即散。空中可用。', en: 'Dash forward untouchable, dispelling wisps you pass. Works in the air.' } },
  quake: { seq: [3, 3, 0], cd: 12, from: 5, color: [176, 104, 58], name: { zh: '山鸣', en: 'Mountain Echo' },
    desc: { zh: '震荡四周：驱散墨灵与墨鸦，大墨魇削去两个音。', en: 'A shockwave: dispels wisps and crows nearby; larger wraiths lose two notes.' } },
};
const SKILL_ORDER = ['pluck', 'ripple', 'gale', 'quake'];
Object.assign(STR, {
  snap: { zh: '乱弹断弦——稍候片刻', en: 'Wild playing snapped a string — wait a moment' },
  skillsHdr: { zh: '技法 · 快速连弹三音', en: 'Techniques · three quick notes' },
  skillLocked: { zh: '平息一位守卫后习得', en: 'Learned by calming a guardian' },
  echoBonus: { zh: '余音绕梁：技法回复加快', en: 'Lingering Echo: techniques recover faster' },
  newSkill: { zh: '习得技法', en: 'Technique learned' },
  cpTip: { zh: '石灯亮了——若心弦断尽，你会回到灯下', en: 'The stone lamp is lit — if your heartstrings give out, you will return here' },
});
Object.assign(SIGNS, {
  skill: { zh: '快速弹 宫宫商，拨出音波\n墨灵会追你；乱弹会断弦', en: 'Play 宫宫商 quickly to send a sound wave\nWisps will chase you; wild playing snaps a string' },
});
Object.assign(SIGNS_TOUCH, {
  skill: { zh: '快速点 宫宫商，拨出音波\n墨灵会追你；乱弹会断弦', en: 'Tap 宫宫商 quickly to send a sound wave\nWisps will chase you; wild playing snaps a string' },
});
