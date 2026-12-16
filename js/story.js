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
    L('child', '这个给你——我在石头缝里捡的，上面有字，我不认得。', 'Here, take this — I found it between the stones. There’s writing on it, but I can’t read.'),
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
    L('kitechild', '你要是上去了，帮我看看它好不好。这个给你，是我在山脚捡的。', 'If you go up there, see if it’s all right. Here — I found this at the bottom of the mountain.'),
  ],
  kiteAgain: [L('kitechild', '它不是坏风筝。它只是回不了家。', 'It isn’t a bad kite. It just can’t get home.')],
  novicePre: [
    L('novice', '阿弥陀佛……落叶是扫不完的。', 'Amituofo… there is no end to sweeping leaves.'),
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
  bellTip: [L('narr', '几口钟各自刻着一个音。要赶在第一口钟的余音散尽之前，把它们全部敲响。', 'Each bell is carved with a note. Ring them all before the first one falls silent.')],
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
  { zh: '那方砚台，是枯桐用第一笔润笔钱买来送他的。“墨磨浓一点，”枯桐说，“话就不会说淡了。”', en: 'Kutong bought him that inkstone with the first fee he ever earned. “Grind the ink thick,” Kutong said, “and your words will never come out thin.”' },
  // 30–33 — at the top of the M1 ability routes, one per season (ids fixed for saves)
  { zh: '桥洞底下回声最好。枯桐说，在那儿弹琴，像有两个人在弹——一个在弦上，一个在水里。云叟后来说，他站了三日，就是想看清水里那一个。', en: 'The echo was best beneath the bridge. Kutong said that playing there sounded like two people: one on the strings, one in the water. Yunsou said later that he stood there three days just to get a good look at the one in the water.' },
  { zh: '那只纸鸢的竹骨，枯桐削坏了七根。第八根上，他刻了一个小小的“云”字，又怕云叟看见，糊纸时糊得严严实实。', en: 'Kutong ruined seven strips of bamboo whittling the kite’s frame. On the eighth he carved a tiny “Yun,” then, afraid Yunsou would see it, papered over it as tight as he could.' },
  { zh: '钟楼的石阶一共一百零八级。枯桐每年除夕都一级一级数上去，不是一百零七，就是一百零九。云叟说，那是因为他总要回头，看后面的人跟上没有。', en: 'The bell tower has a hundred and eight stone steps. Every New Year’s Eve Kutong counted them on the way up, and always got a hundred and seven or a hundred and nine. Yunsou said it was because he kept turning round to see if the one behind him was keeping up.' },
  { zh: '那年桥头的雪地上，一行脚印走过去，一行脚印走回来。开春雪化，云叟才肯承认，两行都是他自己的。', en: 'That winter, in the snow at the bridgehead, one line of footprints went out and one came back. Only when the snow melted in spring would Yunsou admit that both were his own.' }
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
    { zh: '他摸着石狮额上的裂痕：“那年，是我打的。”', en: 'He touched the crack on its brow. “I did this,” he said. “That year.”' },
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

// =====================================================================
// ---------- Bestiary (图鉴): every creature, guardian and the wraith ----------
// Entries unlock when the creature is first laid to rest (drips/fog: when first met or cleared).
// Stored in save.beasts. Drawn as the fourth Archive tab by drawBestiary().
// =====================================================================
const BESTIARY = [
  { id: 'wisp', glyph: '灵', portrait: 'wisp',
    name: { zh: '墨灵', en: 'Ink Wisp' },
    tag: { zh: '画灰所化 · 记得一个音', en: 'Ash of a painting · remembers one note' },
    desc: { zh: '一团没干透的墨，拖着几缕灰尾，在纸上浮浮沉沉。头顶亮着一个音，像是怕自己忘了。', en: 'A clot of ink not yet dry, trailing threads of ash as it bobs across the paper. One note glows above it, as if it were afraid to forget.' },
    lore: { zh: '云叟烧画那夜，每幅画都化作一捧灰，每粒灰都记着那幅画的曲子里的一个音。弹给它听，它便想起自己原是哪一笔。', en: 'The night Yunsou burned his paintings, each became a handful of ash, and every grain kept one note of its painting’s song. Play it that note, and it remembers which brushstroke it used to be.' } },
  { id: 'shade', glyph: '面', portrait: 'shade',
    name: { zh: '面魇', en: 'Masked Wraith' },
    tag: { zh: '积灰所化 · 记得一整句', en: 'Thick ash · remembers a whole phrase' },
    desc: { zh: '墨袍兜帽里，藏着一张纸糊的戏脸，眉梢点着朱砂。扑过来之前，它总要先往后一仰。', en: 'Inside a hooded robe of ink hides a paper opera mask, its brows dabbed with vermilion. Before it lunges, it always rears back.' },
    lore: { zh: '灰积得厚，记住的就不止一个音，而是一整句。那张脸，是云叟当年陪枯桐看戏，回来随手画在扇面上的。', en: 'Where the ash lies thick, it remembers not one note but a whole phrase. The face is one Yunsou dashed off on a fan after he took Kutong to the opera.' } },
  { id: 'crow', glyph: '鸦', portrait: 'crow',
    name: { zh: '墨鸦', en: 'Ink Crow' },
    tag: { zh: '焦墨所化 · 盘旋俯冲', en: 'Scorched ink · circles, then dives' },
    desc: { zh: '几笔焦墨甩出来的鸦，翅尖还拖着飞白。它先在高处盘着，看准了，才一头扎下来。', en: 'A crow flung out in a few strokes of scorched ink, flying white still trailing from its wings. It circles high, takes aim, then plunges.' },
    lore: { zh: '枯桐嫌云叟的鸦画得太凶。云叟笑道：“它是替我去看你的。”画烧了，鸦还在找那扇窗。', en: 'Kutong said Yunsou’s crows looked too fierce. Yunsou laughed: “They fly over to check on you for me.” The paintings burned. The crows are still looking for that window.' } },
  { id: 'spit', glyph: '砚', portrait: 'spit',
    name: { zh: '砚灵', en: 'Inkstone Spirit' },
    tag: { zh: '旧砚所化 · 吐墨', en: 'An old inkstone · spits ink' },
    desc: { zh: '一方矮墩墩的旧砚，池里的墨始终没干，一鼓一鼓地涨，涨满了就吐。挥琴可以把墨打回去。', en: 'A squat old inkstone whose pool never dried. It swells, and swells, and spits. A swing of the qin sends the ink back.' },
    lore: { zh: '这方砚，是枯桐用第一笔润笔钱买来送他的。烧画那夜，灰都落进了砚池。一肚子没说完的话，它只好吐出来。', en: 'Kutong bought this inkstone for him with the first fee he ever earned. The night of the burning, the ash fell into its pool. Full of words never said, it can only spit them out.' } },
  { id: 'drip', glyph: '滴', portrait: 'drip', met: true,
    name: { zh: '滴墨', en: 'Ink Drips' },
    tag: { zh: '悬而未落 · 看准间隙', en: 'Hanging, about to fall · mind the gaps' },
    desc: { zh: '崖檐与枝头挂着将落未落的墨。每一滴落下之前，都会先颤一颤。', en: 'Ink hangs from ledges and branches, about to fall. Every drop trembles once before it lets go.' },
    lore: { zh: '后来云叟一提笔，手就抖，墨还没落到纸上，先滴了下来。他看着那滴墨洇开，就不画了。', en: 'In his last years, whenever Yunsou lifted his brush, his hand shook, and the ink fell before it reached the paper. He watched the drop spread, and put the brush down.' } },
  { id: 'fog', glyph: '雾', portrait: 'fog', met: true,
    name: { zh: '墨雾', en: 'Ink Fog' },
    tag: { zh: '淡墨不散 · 遮住前路', en: 'Pale ink that will not lift · hides the road' },
    desc: { zh: '一大片化不开的淡墨，横在路上，看不清前后。奏《清风》，它便散了。', en: 'A wide wash of pale ink that will not thin, lying across the road so you cannot see ahead. Play “Clear Breeze” and it scatters.' },
    lore: { zh: '冬夜里，云叟对着空纸叹的气，一口一口积在画里，成了雾。', en: 'On winter nights Yunsou sighed over the blank paper, and breath by breath the sighs settled into the painting as fog.' } },
  { id: 'carp', glyph: '鲤', guardian: true,
    name: { zh: '墨鲤', en: 'Ink Carp' },
    tag: { zh: '第一卷守卫 · 不信', en: 'Guardian of Scroll I · Denial' },
    desc: { zh: '潭底一尾大墨鲤，谁搅动潭水，它就跃出来扑谁。潭水涨起来，它才不得不浮上来。', en: 'A great carp of ink at the bottom of the pool. Whoever stirs the water, it leaps at. Only when the pool rises must it surface.' },
    lore: { zh: '枯桐每天清早掰半块米糕喂它。人走了，它就沉到潭底，一动不动——仿佛水不动，就不会疼。', en: 'Every morning Kutong fed it half a rice cake. When he was gone, it sank to the bottom and never moved, as if still water could not hurt.' },
    words: { zh: '“米糕……是甜的。”', en: '“The rice cake… it was sweet.”' } },
  { id: 'kite', glyph: '鸢', guardian: true,
    name: { zh: '墨鸢', en: 'Ink Kite' },
    tag: { zh: '第二卷守卫 · 不甘', en: 'Guardian of Scroll II · Anger' },
    desc: { zh: '竹海尽头盘旋的大墨鸢，身后拖着无数断线。风一乱，它就要坠下来。', en: 'A vast ink kite circling at the end of the bamboo sea, trailing countless broken strings. Tangle the wind, and it falls.' },
    lore: { zh: '云叟六十岁那年，枯桐亲手糊了这只纸鸢。线断以后，它一直恨那个先松手的人。', en: 'Kutong pasted this kite together with his own hands for Yunsou’s sixtieth birthday. Ever since the string broke, it has hated the one who let go first.' },
    words: { zh: '“原来，是我自己不肯落地。”', en: '“So it was me. I was the one who wouldn’t come down.”' } },
  { id: 'lion', glyph: '狻', guardian: true,
    name: { zh: '石狻', en: 'Stone Lion' },
    tag: { zh: '第三卷守卫 · 不舍', en: 'Guardian of Scroll III · Bargaining' },
    desc: { zh: '寺门前的石狻，额上一道裂痕。它守着钟楼，冲撞起来，整座山都在晃。', en: 'The stone lion at the temple gate, a crack across its brow. It guards the bell tower, and when it charges, the whole mountain shakes.' },
    lore: { zh: '那道裂痕，是云叟亲手打的。打完，他抱着它求了一整夜：只要第一百零八下不响，他就还在来的路上。', en: 'Yunsou made that crack with his own fist. Then he held it all night and bargained: as long as the hundred and eighth strike never sounds, he is still on his way.' },
    words: { zh: '“放下，原来不是忘记。”', en: '“So letting go is not the same as forgetting.”' } },
  { id: 'wolf', glyph: '狼', guardian: true,
    name: { zh: '雪狼', en: 'Snow Wolf' },
    tag: { zh: '第四卷守卫 · 不醒', en: 'Guardian of Scroll IV · Despair' },
    desc: { zh: '寒湖上只见狼迹，不见狼。它不咬人，只是一直跟着你，让你冷。月光一照，才现出形来。', en: 'On the frozen lake there are wolf tracks but no wolf. It does not bite. It only follows you and makes you cold, until moonlight shows its shape.' },
    lore: { zh: '那场雪下了九天。云叟在屋里等雪停，它在雪里陪着等。等到最后，谁都忘了自己在等什么。', en: 'That snow fell for nine days. Yunsou waited indoors for it to stop, and the wolf waited out in it with him. In the end, neither remembered what they were waiting for.' },
    words: { zh: '“……雪停了。”', en: '“…The snow has stopped.”' } },
  { id: 'wraith', glyph: '魇', guardian: true,
    name: { zh: '墨魇', en: 'The Ink Wraith' },
    tag: { zh: '终卷 · 空亭之前', en: 'The Final Scroll · before the empty pavilion' },
    desc: { zh: '空亭前铺天盖地的一团墨。它不许人再弹琴，因为每一声，都让它想起一个人。', en: 'A mass of ink that fills the sky before the empty pavilion. It forbids the qin, because every note reminds it of someone.' },
    lore: { zh: '那不是什么魇，只是一个老人，太久没有哭过。听完四季的四首曲子，他才认出了你。', en: 'It was never a wraith, only an old man who had not wept in far too long. Hearing the four songs of the four seasons, he finally knew you.' },
    words: { zh: '“……原来，那一笔，就是你。”', en: '“…So that stroke was you.”' } },
];
Object.assign(STR, {
  tabBeast: { zh: '图鉴', en: 'Bestiary' },
  beastNew: { zh: '图鉴新录', en: 'New in the Bestiary' },
  beastRest: { zh: '尚未安息', en: 'Not yet laid to rest' },
  beastMet: { zh: '尚未遇见', en: 'Not yet encountered' },
});
// which bestiary entry a laid-to-rest enemy belongs to
function beastOf(e) { return e.type === 'crow' ? 'crow' : e.type === 'spit' ? 'spit' : (e.seq && e.seq.length > 1) || e.r > 20 ? 'shade' : 'wisp'; }
// record a creature in the save (once) and say so
function bestiaryNote(game, id) {
  const s = game.save; if (!s.beasts) s.beasts = [];
  if (!id || s.beasts.includes(id)) return;
  const b = BESTIARY.find(q => q.id === id); if (!b) return;
  s.beasts.push(id); game.persist();
  game.toast(tr(STR.beastNew) + ' · ' + tr(b.name)); SND.seal();
}

// --- the Archive tab ---
const BEAST_WRAP = new Map();   // cached line breaks: text|font|width -> lines
function beastLines(ctx, text, maxW) {
  const key = text + '|' + ctx.font + '|' + maxW;
  let out = BEAST_WRAP.get(key); if (out) return out;
  out = [];
  for (const para of String(text).split('\n')) {
    const words = LANG === 'zh' ? [...para] : para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? (LANG === 'zh' ? line + w : line + ' ' + w) : w;
      if (ctx.measureText(test).width > maxW && line && !(LANG === 'zh' && '，。、；：！？”’）》」…'.includes(w))) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  if (BEAST_WRAP.size > 200) BEAST_WRAP.clear();
  BEAST_WRAP.set(key, out); return out;
}
function bestiaryRowY(top, i) { return top - 14 + i * 38 + (i >= 6 ? 16 : 0); }
// index of the entry under a tap, or -1
function bestiaryHit(gx, gy, x, top) {
  for (let i = 0; i < BESTIARY.length; i++) { const cy = bestiaryRowY(top, i); if (gx >= x + 50 && gx <= x + 350 && gy >= cy - 19 && gy <= cy + 19) return i; }
  return -1;
}
// stand-ins for the live creature portraits (kept so their ink tendrils keep their motion)
const BEAST_DUMMY = {};
function beastPortrait(ctx, b, cx, cy, t) {
  const P = GAME.player; GAME.player = null;   // creatures look at A-Yin; in the Archive let them look ahead
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 160, cy - 86, 320, 138); ctx.clip();
  try {
    if (b.portrait === 'wisp' || b.portrait === 'shade' || b.portrait === 'crow' || b.portrait === 'spit') {
      const e = BEAST_DUMMY[b.id] || (BEAST_DUMMY[b.id] = {
        x: 0, y: 0, ph: 1.3, prog: 0, dying: 0, hitT: 0, stun: 0, state: 'idle', dir: 1, face: 1, swell: 0,
        seq: b.id === 'wisp' ? [2] : b.id === 'shade' ? [3, 1, 4] : b.id === 'crow' ? [0, 3] : [2, 4], r: b.id === 'shade' ? 24 : b.id === 'spit' ? 22 : 15,
      });
      if (b.id === 'spit') e.swell = Math.max(0, Math.sin(t * 1.6)) * .8;
      const s = b.id === 'shade' ? 1.05 : b.id === 'spit' ? 1.35 : 1.45;
      ctx.translate(cx, cy + (b.id === 'spit' ? 8 : b.id === 'shade' ? 12 : 10)); ctx.scale(s, s);
      if (b.id === 'crow') drawCrow(ctx, e, t); else if (b.id === 'spit') drawSpit(ctx, e, t); else drawWisp(ctx, e, t);
    } else if (b.portrait === 'drip') {
      brush(ctx, [[cx - 70, cy - 40], [cx - 10, cy - 46], [cx + 70, cy - 38]], 9, ink(.85), .1, .6);
      for (let k = 0; k < 3; k++) {
        const dx = cx - 40 + k * 40, ph = (t * .7 + k * .37) % 1;
        if (ph < .35) blob(ctx, dx, cy - 36 + ph * 12, 3.2, 3 + ph * 10, ink(.9));
        else { const fy = cy - 32 + (ph - .35) * (ph - .35) * 220; if (fy < cy + 42) blob(ctx, dx, fy, 3, 5, ink(.85)); else blob(ctx, dx, cy + 44, 9 * (1 - ph) + 3, 2, ink(.5)); }
      }
      brush(ctx, [[cx - 80, cy + 46], [cx + 80, cy + 46]], 2, ink(.35), 0, 1);
    } else if (b.portrait === 'fog') {
      for (let k = 0; k < 6; k++) { const a = t * .25 + k * 1.1; blob(ctx, cx + Math.cos(a) * 48 - 10 + k * 4, cy + Math.sin(a * 1.3) * 16, 54 - k * 4, 22 - k * 1.5, ink(.12 + k * .02)); }
    } else {
      // guardians and the wraith: one brush character over a wash
      blob(ctx, cx, cy + 4, 50, 44, ink(.08)); blob(ctx, cx + 6, cy - 2, 38, 32, ink(.06));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = BF(70); ctx.fillStyle = ink(.88); ctx.fillText(b.glyph, cx, cy + 2);
    }
  } finally { ctx.restore(); GAME.player = P; }
}
function drawBestiary(ctx, game, m, x, y, w, h, top) {
  const seen = game.save.beasts || [], t = game.t;
  // the list
  BESTIARY.forEach((b, i) => {
    const cy = bestiaryRowY(top, i), sel = m.sel === i, got = seen.includes(b.id);
    if (sel) { ctx.fillStyle = 'rgba(188,56,42,.08)'; ctx.fillRect(x + 50, cy - 18, 300, 36); }
    if (got) drawSeal(ctx, x + 84, cy, 24, b.glyph);
    else { ctx.strokeStyle = ink(.25); ctx.lineWidth = 1; ctx.strokeRect(x + 72, cy - 12, 24, 24); }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = sel ? BF(25) : BF(23); ctx.fillStyle = got ? ink(sel ? .95 : .8) : ink(.3);
    ctx.fillText(got ? tr(b.name) : tr(STR.unknown), x + 110, cy);
  });
  brush(ctx, [[x + 70, bestiaryRowY(top, 6) - 27], [x + 200, bestiaryRowY(top, 6) - 28], [x + 330, bestiaryRowY(top, 6) - 26]], 1.2, ink(.25));
  ctx.textAlign = 'left'; ctx.font = '15px XWBody'; ctx.fillStyle = ink(.5); ctx.fillText(`${seen.length} / ${BESTIARY.length}`, x + 72, y + h - 40);
  // the page
  brush(ctx, [[x + 375, top - 30], [x + 372, top + 200], [x + 376, y + h - 40]], 1.2, ink(.2));
  const b = BESTIARY[m.sel] || BESTIARY[0], got = seen.includes(b.id), cx = x + 380 + (w - 430) / 2, mw = w - 470;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (!got) {
    ctx.font = BF(64); ctx.fillStyle = ink(.18); ctx.fillText('？', cx, top + 60);
    ctx.font = '20px XWBody'; ctx.fillStyle = ink(.4); ctx.fillText(tr(b.met ? STR.beastMet : STR.beastRest), cx, top + 150);
    return;
  }
  beastPortrait(ctx, b, cx, top + 56, t);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = BF(34); ctx.fillStyle = ink(.92); ctx.fillText(tr(b.name), cx, top + 130);
  ctx.font = '16px XWBody'; ctx.fillStyle = rgba(PAL.vermil, .85); ctx.fillText(tr(b.tag), cx, top + 160);
  const zh = LANG === 'zh', lh = zh ? 31 : 24;
  let yy = top + 196;
  ctx.font = zh ? '20px XWBody' : '17px XWBody'; ctx.fillStyle = ink(.85);
  for (const l of beastLines(ctx, tr(b.desc), mw)) { ctx.fillText(l, cx, yy); yy += lh; }
  yy += 8; brush(ctx, [[cx - 40, yy], [cx, yy - 1], [cx + 40, yy + 1]], 1.2, ink(.3)); yy += 20;
  ctx.font = zh ? '19px XWBody' : '16px XWBody'; ctx.fillStyle = ink(.6);
  for (const l of beastLines(ctx, tr(b.lore), mw)) { ctx.fillText(l, cx, yy); yy += lh - 2; }
  if (b.words) { yy += 12; ctx.font = zh ? BF(24) : BF(21); ctx.fillStyle = rgba(PAL.vermil, .9); ctx.fillText(tr(b.words), cx, yy); }
}

// =====================================================================
// ---------- Living villagers: repeat talk that follows the story ----------
// TALK[againKey] = stages, most advanced first. The first stage whose `when` holds is used;
// its variants rotate each time you talk (variants may carry their own `when`).
// Progress: melodies learned, guardians calmed (by scroll: 1 carp, 3 kite, 5 lion, 7 wolf), pages found, game finished.
// =====================================================================
const V = (when, ...lines) => ({ when, lines });
const TALK = {
  // ----- I上 herd boy -----
  childAgain: [
    { when: p => p.fin, v: [
      [L('child', '昨天夜里，我听见画外头有人在笑。是白胡子爷爷吧？', 'Last night I heard someone laughing outside the painting. Was it the white-bearded grandpa?')],
      [L('child', '我梦见爷爷又来溪边洗笔了。这回洗下来的墨，变成了一群小鸭子！', 'I dreamed Grandpa came back to wash his brushes. This time the ink turned into a whole row of ducklings!')]] },
    { when: p => p.g(7), v: [
      [L('child', '听说冬天那边的雪停了。那我的鸭子是不是就不冷了？', 'They say the snow has stopped over in winter. Does that mean my ducks won’t be cold anymore?')],
      [L('child', '你走了好远的路吧？你的墨都淡了一点点。', 'You walked a long, long way, didn’t you? Your ink’s gone a tiny bit paler.')]] },
    { when: p => p.g(3), v: [
      [L('child', '风变暖了。竹林那边，是不是有人在放风筝？', 'The wind’s gone warm. Is somebody flying a kite over by the bamboo?')],
      [L('child', '娘说，夏天的风是从山那边借来的，秋天要还回去。', 'Mama says summer wind is borrowed from over the mountain, and in autumn we have to give it back.')]] },
    { when: p => p.g(1), v: [
      [L('child', '潭里那条大鱼游到溪里来了！黑一块白一块的，像谁的墨没洗干净。', 'The big fish from the pool swam into the stream! Black patches and white ones, like someone didn’t wash their ink off.')],
      [L('child', '我想喂它，可我只有半块米糕。……它好像就爱吃半块的。', 'I wanted to feed it, but I only had half a rice cake. …It seems to like halves best.')]] },
    { when: p => p.mel('water'), v: [
      [L('child', '溪水醒啦！明天我就把鸭子赶下来。', 'The stream’s awake! Tomorrow I’m bringing my ducks down.')],
      [L('child', '你知道吗？溪水唱歌的时候，石头也跟着哼。你蹲下来听听。', 'Did you know? When the stream sings, the stones hum along. Crouch down and listen.')],
      V(p => p.pages >= 6, L('child', '你捡了好多纸呀。上面的字，有人念给你听了吗？', 'You’ve picked up so many papers. Has anyone read the writing to you?'))] },
    { when: () => true, v: [
      [L('child', '等溪水醒了，我要在这儿放鸭子！', 'When the stream wakes up, I’m going to bring my ducks here!')],
      [L('child', '有一回，爷爷洗下来的墨变成了一只青蛙，蹦走了。我追了一下午。', 'Once, the ink Grandpa washed off turned into a frog and hopped away. I chased it all afternoon.')]] },
  ],
  // ----- I下 ferryman -----
  ferryAgain: [
    { when: p => p.fin, v: [
      [L('ferryman', '这些天潭面上总飘着琴声。我撑着船，一篙也舍不得下。', 'These days there’s always qin music drifting over the pool. I hold my boat still; I can’t bring myself to pole.')]] },
    { when: p => p.g(7), v: [
      [L('ferryman', '雪停了的消息，水也知道了。今早潭面没结冰。', 'The water has heard the snow has stopped. No ice on the pool this morning.')]] },
    { when: p => p.g(1), v: [
      [L('ferryman', '它浮上来了，绕着我的船游了一圈。……明早，我也带半块米糕来。', 'It came up and circled my boat once. …Tomorrow morning, I’ll bring half a rice cake too.')],
      [L('ferryman', '潭水终于肯往下流了。水也会舍不得，可总得走。', 'The pool is finally willing to flow on. Water can be loath to part too, but it has to go.')]] },
    { when: () => true, v: [
      [L('ferryman', '潭水涨起来的时候，它总要浮上来透口气。', 'Whenever the pool rises, it has to come up for air.')],
      [L('ferryman', '我撑了一辈子船，从没见过这潭的底。黑得跟砚台似的。', 'I’ve poled a boat my whole life and never seen the bottom of this pool. Black as an inkstone.')],
      V(p => p.pages >= 5, L('ferryman', '你收着的那些纸，都是那年的烟带走的。它们也想回家。', 'Those papers you carry were all carried off by the smoke that year. They want to go home too.'))] },
  ],
  // ----- II上 woodcutter -----
  woodAgain: [
    { when: p => p.fin, v: [
      [L('woodcutter', '山顶那棵老桐的桩上，发出新芽了。我不砍，谁也不许砍。', 'The stump of the old paulownia on the peak has put out a new shoot. I won’t cut it, and nobody else will either.')]] },
    { when: p => p.g(3), v: [
      [L('woodcutter', '竹子一夜都直了些。那只断了线的鸢，不再拽着它们了。', 'The bamboo all stood a little straighter overnight. That kite with the broken string isn’t pulling at them anymore.')],
      [L('woodcutter', '风顺了，斧子也顺。今年的柴，劈起来有股甜味。', 'The wind’s running smooth, and so’s the axe. This year’s firewood splits with a sweet smell.')]] },
    { when: p => p.mel('wind'), v: [
      [L('woodcutter', '风从竹梢过的时候，你仔细听——像不像有人在调弦？', 'When the wind runs over the bamboo tops, listen closely — doesn’t it sound like someone tuning a string?')],
      [L('woodcutter', '白鹤又在崖下转圈了。好些年没见它这么高兴。', 'The white crane is wheeling below the cliff again. I haven’t seen it this happy in years.')]] },
    { when: () => true, v: [
      [L('woodcutter', '风从竹梢过的时候，你仔细听——像不像有人在调弦？', 'When the wind runs over the bamboo tops, listen closely — doesn’t it sound like someone tuning a string?')],
      [L('woodcutter', '桐木轻，声音却沉。琴师说，越轻的木头，越装得下声音。', 'Paulownia is light, but its voice is deep. The qin player said the lighter the wood, the more sound it can hold.')],
      V(p => p.pages >= 10, L('woodcutter', '你揣着那一沓纸的样子，让我想起他抱着那段黑木头。宝贝得很。', 'The way you carry that stack of paper reminds me of him hugging that black log. Like treasure.'))] },
  ],
  // ----- II下 kite girl -----
  kiteAgain: [
    { when: p => p.fin, v: [
      [L('kitechild', '我做了一只新风筝！这回线我攥得紧紧的。……可它要是想飞远，我也会放手的。', 'I made a new kite! This time I’m holding the string really tight. …But if it wants to fly far away, I’ll let go.')]] },
    { when: p => p.g(3), v: [
      [L('kitechild', '它落下来了？……那它不是坏风筝，它就是太想家了。', 'It came down? …Then it wasn’t a bad kite. It just missed home too much.')],
      [L('kitechild', '娘说，风筝断了线不要追，站在原地等，风会把它送回来的。', 'Mama says when a kite string breaks, don’t chase it. Stand still and wait, and the wind will bring it back.')]] },
    { when: () => true, v: [
      [L('kitechild', '它不是坏风筝。它只是回不了家。', 'It isn’t a bad kite. It just can’t get home.')],
      [L('kitechild', '爹说，鸢峰上的风只往一个方向吹，所以竹子都朝那边弯。', 'Papa says the wind on Kite Peak only blows one way, so all the bamboo bends that way.')]] },
  ],
  // ----- III上 little novice -----
  noviceAgain: [
    { when: p => p.fin, v: [
      [L('novice', '师父说，扫到后来，叶子落不落，心里都一样静。', 'Master says that in the end, whether the leaves fall or not, the heart is just as quiet.')]] },
    { when: p => p.g(5), v: [
      [L('novice', '那夜钟响了一百零八下，我一下一下数的。石狮子不叹气了。', 'That night the bell rang a hundred and eight times. I counted every one. The stone lion has stopped sighing.')],
      [L('novice', '施主替我问候过它了吧？阿弥陀佛，多谢。', 'You asked after it for me, didn’t you? Amituofo — thank you.')]] },
    { when: p => p.mel('mountain'), v: [
      [L('novice', '石僧师叔又开口了？阿弥陀佛……我扫地都扫得快了些。', 'The stone monk has spoken again? Amituofo… I’m even sweeping faster.')],
      [L('novice', '一叶落，知天下秋。', 'One falling leaf, and the whole world knows it is autumn.')]] },
    { when: () => true, v: [
      [L('novice', '一叶落，知天下秋。', 'One falling leaf, and the whole world knows it is autumn.')],
      [L('novice', '扫了又落，落了又扫。师父说，这就是修行。', 'Sweep, and they fall; they fall, and you sweep. Master says that is the practice.')],
      V(p => p.pages >= 10, L('novice', '施主身上的纸页，带着烟火气。佛前不忌这个。', 'The pages you carry smell of smoke and fire. The Buddha does not mind.'))] },
  ],
  // ----- III下 faded figure under the bell -----
  memoryAgain: [
    { when: p => p.g(5), v: [
      [L('memory', '“……一百零八。”', '“…A hundred and eight.”'), L('narr', '影子轻轻笑了一下，像是终于等到了人。', 'The figure smiles faintly, as if the one it waited for has finally come.')],
      [L('memory', '“老桐，这回是你迟到，还是我？……都不要紧了。”', '“Old Tong, was it you who was late this time, or me? …It doesn’t matter now.”')]] },
    { when: () => true, v: [
      [L('memory', '“一百零七……一百零七……”', '“A hundred and seven… a hundred and seven…”')],
      [L('memory', '“……他会来的。雪那么大，路上慢一些，也是常理。”', '“…He’ll come. With snow that heavy, anyone would be slow on the road.”')]] },
  ],
  // ----- IV上 innkeeper -----
  lanternAgain: [
    { when: p => p.fin, v: [
      [L('lantern', '昨夜，灯芯自己跳了一下。我想，是有人回来了。', 'Last night the wick jumped all by itself. I think someone has come back.')]] },
    { when: p => p.g(7), v: [
      [L('lantern', '湖那边吹来的风变软了。灯可以熄了……不，还是留着吧。', 'The wind off the lake has gone soft. I could put the lamp out… no, I’ll leave it lit.')]] },
    { when: p => p.mel('moon'), v: [
      [L('lantern', '月亮出来了。你看，一路上的石灯也亮得精神些。', 'The moon is out. Look — even the stone lamps along the road shine brighter.')],
      [L('lantern', '灯不能灭。万一有人回来，得看得见路。', 'The lamp mustn’t go out. If someone comes back, they need to see the road.')]] },
    { when: () => true, v: [
      [L('lantern', '灯不能灭。万一有人回来，得看得见路。', 'The lamp mustn’t go out. If someone comes back, they need to see the road.'),
        L('lantern', '画里一路上的石灯，也是他添的。你走累了、走迷了，就回灯下歇一歇。', 'He painted the stone lamps all along the road in there, too. If you get tired or lost, go back and rest beneath one.')],
      [L('lantern', '喝口热汤再走吧。画里的人，也是会冷的。', 'Have some hot soup before you go. People in paintings feel the cold too.')]] },
  ],
  // ----- IV下 hunter -----
  hunterAgain: [
    { when: p => p.g(7), v: [
      [L('hunter', '狼迹没了。湖上只剩雪化的声音。', 'The wolf tracks are gone. All that’s left on the lake is the sound of snow melting.')],
      [L('hunter', '我在湖边捡到一根琴弦，冻在冰里，一点没坏。', 'I found a qin string by the lake, frozen in the ice. Not a mark on it.')]] },
    { when: () => true, v: [
      [L('hunter', '月亮一出来，狼就没地方躲了。', 'Once the moon is out, the wolf has nowhere to hide.')],
      [L('hunter', '别站在冰上等。等着等着，人就冻住了。', 'Don’t stand on the ice and wait. Wait long enough, and you freeze where you stand.')]] },
  ],
  // ----- the teachers -----
  fisherAgain: [
    { when: p => p.fin, v: [
      [L('fisher', '溪水流到哪里，琴声就到哪里。阿音，你也是。', 'Wherever the stream goes, the music goes. You too, A-Yin.')]] },
    { when: p => p.g(7), v: [
      [L('fisher', '雪停了？……好，好。他终于肯出门了。', 'The snow has stopped? …Good. Good. He has finally stepped outside.')]] },
    { when: p => p.g(1), v: [
      [L('fisher', '那尾鲤鱼游回来了。它小的时候，我也喂过。', 'That carp has come back. When it was small, I fed it too.')],
      [L('fisher', '靠近水，弹《流水》，水便听你的。', 'Stand near water and play “Flowing Water.” It will listen to you.')]] },
    { when: () => true, v: [
      [L('fisher', '靠近水，弹《流水》，水便听你的。', 'Stand near water and play “Flowing Water.” It will listen to you.')],
      [L('fisher', '别急。弦绷得太紧会断，太松了，又弹不响。', 'Don’t hurry. Wind a string too tight and it snaps; too slack, and it won’t sound.')]] },
  ],
  craneAgain: [
    { when: p => p.g(3), v: [
      [L('crane', '那只纸鸢落地了。风不必再替谁绷着线了。', 'The kite has come down. The wind no longer has to hold anyone’s string taut.')],
      [L('crane', '风在等你开口。', 'The wind is waiting for you to speak.')]] },
    { when: p => p.mel('mountain'), v: [
      [L('crane', '你去过山寺了。石头记得的事，比我多吧？', 'You’ve been to the mountain temple. The stones remember more than I do, don’t they?')]] },
    { when: () => true, v: [
      [L('crane', '风在等你开口。', 'The wind is waiting for you to speak.')],
      [L('crane', '腾空的时候别慌。风会等你。', 'Don’t panic in mid-air. The wind will wait for you.')]] },
  ],
  monkAgain: [
    { when: p => p.mel('moon'), v: [
      [L('monk', '你从雪岭回来了。月光照过的地方，墨就淡了。', 'You have come back from the snow ridge. Wherever moonlight falls, the ink grows pale.')]] },
    { when: p => p.g(5), v: [
      [L('monk', '第一百零八下，老衲也听见了。', 'This old monk heard the hundred and eighth strike too.')],
      [L('monk', '高山不语，知音不言。', 'High mountains do not speak. True friends need not.')]] },
    { when: () => true, v: [
      [L('monk', '高山不语，知音不言。', 'High mountains do not speak. True friends need not.')],
      [L('monk', '墨灵并不恨你。它们只是忘了，自己原本是哪一笔。', 'The wisps do not hate you. They have only forgotten which brushstroke they used to be.')]] },
  ],
  echoAgain: [
    { when: p => p.g(7), v: [
      [L('echo', '雪停了。……他已经提着灯，出门了。', 'The snow has stopped. …He has already taken up his lantern and gone out.')]] },
    { when: () => true, v: [
      [L('echo', '月亮会替你照路。', 'The moon will light your way.')],
      [L('echo', '桥就在前面。这一次，别让他回头。', 'The bridge is just ahead. This time, don’t let him turn back.')]] },
  ],
  // ----- teachers in the finale -----
  finFisher: [{ when: () => true, v: [[L('fisher', '阿音，溪水跟着你一路来了。', 'A-Yin, the stream has followed you all this way.')], [L('fisher', '这一路的水，都认得你了。', 'Every stretch of water on the way knows you now.')]] }],
  finCrane: [{ when: () => true, v: [[L('crane', '别怕高。风会托住你。', 'Don’t fear the height. The wind will hold you.')], [L('crane', '风已经先过去了，在亭子那边等你。', 'The wind has gone on ahead. It’s waiting for you by the pavilion.')]] }],
  finMonk: [{ when: () => true, v: [[L('monk', '山记得你走过的每一步。去吧。', 'The mountain remembers every step you took. Go.')], [L('monk', '亭前那一团墨，别怕它的样子。那只是一个人，太久没有哭。', 'Do not fear the shape of the ink before the pavilion. It is only someone who has not wept in a long time.')]] }],
};
// register every variant as a dialog so GAME.say() can play it
for (const k in TALK) TALK[k].forEach((st, si) => st.v.forEach((va, vi) => { DIALOG[`${k}~${si}~${vi}`] = Array.isArray(va) ? va : va.lines; }));
function talkProgress(game) {
  const s = game.save, g = s.guardians || [];
  return { mel: k => s.melodies.includes(k), g: i => g.includes(i), pages: s.scrolls.length, fin: !!s.finished };
}
// the dialog key for talking to an NPC again
function npcAgain(game, n) {
  const key = n.again, T = TALK[key];
  if (!T) return key;
  const p = talkProgress(game), si = T.findIndex(st => st.when(p));
  if (si < 0) return key;
  const ok = T[si].v.map((va, vi) => (Array.isArray(va) || va.when(p)) ? vi : -1).filter(vi => vi >= 0);
  if (n.talkSt !== si) { n.talkSt = si; n.talkN = 0; }
  const vi = ok[(n.talkN++) % ok.length];
  return `${key}~${si}~${vi}`;
}
