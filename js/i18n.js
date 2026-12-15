'use strict';
// ---------- Text (中文 / English) ----------
let LANG = 'zh';
const tr = o => (o && typeof o === 'object') ? (o[LANG] ?? o.zh) : o;

const STR = {
  title: { zh: '弦外', en: 'Beyond the Strings' },
  subtitle: { zh: 'Beyond the Strings', en: '弦外' },
  anyKey: { zh: '按任意键展卷', en: 'Press any key to unroll the scroll' },
  loading: { zh: '研墨中……', en: 'Grinding ink…' },
  gMiss: { zh: '音错了，它又警觉起来', en: 'A wrong note — it is on guard again.' },
  wayOpen: { zh: '前路已开', en: 'The way ahead is open.' },
  gHint_carp: { zh: '提示：奏《流水》让潭水涨起，墨鲤便会浮出水面', en: 'Hint: play “Flowing Water” to raise the pool and bring the carp to the surface.' },
  gHint_kite: { zh: '提示：奏《清风》吹乱墨鸢的翅膀，它便会坠下', en: 'Hint: play “Clear Breeze” to tangle the kite’s wings and bring it down.' },
  gHint_lion: { zh: '提示：奏《高山》升起石柱，引石狻撞上去', en: 'Hint: play “High Mountains” to raise the pillars, then lure the lion into charging them.' },
  gHint_wolf: { zh: '提示：奏《明月》照出雪狼的身形', en: 'Hint: play “Bright Moon” to light up the wolf.' },
  bellsOpen: { zh: '钟声齐鸣，门开了', en: 'The bells ring as one. A gate opens.' },
  loadFail: { zh: '画卷展开失败（设备内存不足），轻触或按回车返回标题', en: 'Could not unroll this scroll (device out of memory). Tap or press Enter to return to the title.' },
  newGame: { zh: '展卷新游', en: 'New Journey' },
  cont: { zh: '续读', en: 'Continue' },
  codex: { zh: '卷轴', en: 'Archive' },
  settings: { zh: '设置', en: 'Settings' },
  quit: { zh: '掩卷', en: 'Quit' },
  resume: { zh: '继续', en: 'Resume' },
  toTitle: { zh: '回到卷首', en: 'Return to Title' },
  music: { zh: '音乐', en: 'Music' },
  sfx: { zh: '音效', en: 'Sound' },
  fullscreen: { zh: '全屏', en: 'Fullscreen' },
  hero3d: { zh: '角色模型', en: 'Character model' },
  feibai: { zh: '习得「飞白」：笔锋干处，留白如丝\n空中贴住崖壁可缓缓滑落，按跳跃蹬壁而起\n同一面壁不能连蹬两次——两壁相夹之处，便能一路攀上', en: 'Learned “Flying White”: where the brush runs dry, threads of white remain\nPress into a wall in mid-air to slide; jump to kick off\nNo wall twice in a row — but between two walls, you can climb' },
  spitHint: { zh: '砚灵会吐墨——挥琴可以把墨弹回去。', en: 'Inkstone spirits spit ink — swing the qin to bat it back.' },
  qinHint: { zh: '琴身只能击退墨灵——唯有琴音，能让它们安息。', en: 'The qin’s body can only drive the ink back — only its voice can lay it to rest.' },
  language: { zh: '语言', en: 'Language' },
  back: { zh: '返回', en: 'Back' },
  on: { zh: '开', en: 'On' }, off: { zh: '关', en: 'Off' },
  tabMel: { zh: '曲谱', en: 'Melodies' },
  tabPage: { zh: '残页', en: 'Lost Pages' },
  tabCh: { zh: '卷目', en: 'Chapters' },
  unknown: { zh: '？？？', en: '???' },
  notLearned: { zh: '尚未习得', en: 'Not yet learned' },
  talk: { zh: '交谈', en: 'Talk' },
  read: { zh: '细看', en: 'Read' },
  listen: { zh: '静听……', en: 'Listen…' },
  yourTurn: { zh: '轮到你了', en: 'Your turn' },
  again: { zh: '再听一遍', en: 'Listen once more' },
  learned: { zh: '习得', en: 'Learned' },
  foundPage: { zh: '拾得残页', en: 'Lost page found' },
  steleHint: { zh: '石上刻着一段旋律。在近处弹奏它。', en: 'A melody is carved into the stone. Play it nearby.' },
  gateOpen: { zh: '门开了。', en: 'The gate opens.' },
  heart: { zh: '心弦', en: 'Heartstrings' },
  replayCh: { zh: '重游此卷', en: 'Revisit' },
  locked: { zh: '未展', en: 'Locked' },
  confirmNew: { zh: '新游将覆盖旧档，确定？', en: 'Start over and erase your progress?' },
  yes: { zh: '确定', en: 'Yes' }, no: { zh: '取消', en: 'No' },
  skip: { zh: '按住 Esc 跳过', en: 'Hold Esc to skip' },
  pages: { zh: '残页', en: 'Pages' },
  notes: ['宫', '商', '角', '徵', '羽'],
  noteEn: ['Gong', 'Shang', 'Jue', 'Zhi', 'Yu'],
  end: { zh: '终', en: 'The End' },
  thanks: { zh: '谢谢你听完这首曲子。', en: 'Thank you for listening to the end.' },
};

const MELODIES = {
  water: { seq: [0, 1, 2, 1], name: { zh: '流水', en: 'Flowing Water' }, desc: { zh: '令近处之水涨落。', en: 'Raises or lowers water nearby.' }, color: [70, 130, 150] },
  wind: { seq: [2, 4, 3, 4], name: { zh: '清风', en: 'Clear Breeze' }, desc: { zh: '唤起上升之风，吹散墨雾。每次腾空可用一回。', en: 'Calls up a rising wind and clears ink fog. Once per leap.' }, color: [96, 150, 110] },
  mountain: { seq: [4, 3, 1, 0], name: { zh: '高山', en: 'High Mountains' }, desc: { zh: '令近处的石柱升降。', en: 'Raises or lowers nearby stone pillars.' }, color: [176, 104, 58] },
  moon: { seq: [0, 2, 4, 2], name: { zh: '明月', en: 'Bright Moon' }, desc: { zh: '照见隐匿之物，净化近处墨魇。', en: 'Reveals hidden things and purifies nearby ink wraiths.' }, color: [150, 165, 200] },
};
const MELODY_ORDER = ['water', 'wind', 'mountain', 'moon'];

const CHAPTERS = [
  { num: { zh: '第一卷', en: 'Scroll I' }, name: { zh: '春 · 溪', en: 'Spring Stream' }, verse: { zh: '溪声原是旧琴弦', en: 'The stream’s voice was once an old qin string.' } },
  { num: { zh: '第二卷', en: 'Scroll II' }, name: { zh: '夏 · 竹', en: 'Summer Bamboo' }, verse: { zh: '风过竹林皆有韵', en: 'Every wind through the bamboo keeps a rhyme.' } },
  { num: { zh: '第三卷', en: 'Scroll III' }, name: { zh: '秋 · 寺', en: 'Autumn Temple' }, verse: { zh: '一山一寺一钟声', en: 'One mountain, one temple, one bell.' } },
  { num: { zh: '第四卷', en: 'Scroll IV' }, name: { zh: '冬 · 岭', en: 'Winter Ridge' }, verse: { zh: '雪落无声人未至', en: 'Snow falls without a sound. He never came.' } },
  { num: { zh: '终卷', en: 'Final Scroll' }, name: { zh: '空 · 亭', en: 'The Empty Pavilion' }, verse: { zh: '弦断处，山河犹在', en: 'Where the string broke, the mountains and rivers remain.' } },
];

// the nine scrolls: each chapter has two parts, then the finale
const PART_A = { zh: '上', en: 'Part One' }, PART_B = { zh: '下', en: 'Part Two' };
const SCROLLS = [
  { part: PART_A, sub: { zh: '溪醒', en: 'The Stream Wakes' } },
  { part: PART_B, sub: { zh: '鲤潭', en: 'The Carp Pool' }, verse: { zh: '潭深不见底，墨鲤水中眠', en: 'The pool has no bottom; an ink carp sleeps below.' } },
  { part: PART_A, sub: { zh: '竹径', en: 'The Bamboo Path' } },
  { part: PART_B, sub: { zh: '鸢峰', en: 'Kite Peak' }, verse: { zh: '一线风筝断，满山竹叶鸣', en: 'A kite string snapped; the whole mountain of bamboo rustled.' } },
  { part: PART_A, sub: { zh: '石阶', en: 'The Stone Steps' } },
  { part: PART_B, sub: { zh: '钟楼', en: 'The Bell Tower' }, verse: { zh: '钟在楼头，石狮守夜', en: 'The bell hangs in the tower; a stone lion keeps the night.' } },
  { part: PART_A, sub: { zh: '雪岭', en: 'The Snow Ridge' } },
  { part: PART_B, sub: { zh: '寒湖', en: 'The Frozen Lake' }, verse: { zh: '湖冰千尺，狼影一行', en: 'A thousand feet of lake ice, and one line of wolf tracks.' } },
  { sub: null },
];

const SPEAKER = {
  narr: { zh: '', en: '' },
  fisher: { zh: '渔翁', en: 'Old Fisherman' },
  crane: { zh: '白鹤', en: 'White Crane' },
  monk: { zh: '石僧', en: 'Stone Monk' },
  echo: { zh: '雪中琴影', en: 'Echo in the Snow' },
  wraith: { zh: '墨魇', en: 'The Ink Wraith' },
  painter: { zh: '云叟', en: 'Yunsou' },
};

// Lines: [speaker, zh, en]
const L = (s, zh, en) => ({ s, zh, en });

const DIALOG = {
  wake: [L('narr', '墨滴在纸上醒来。远处，似乎有一缕琴声。', 'A drop of ink wakes upon the paper. Far away, a thread of qin music lingers.')],
  fisherPre: [
    L('fisher', '咦？好些年没见过会走路的墨点了。', 'Oh? It has been years since I saw a drop of ink that could walk.'),
    L('fisher', '你身上……有琴的味道。是枯桐的琴。', 'You smell of the qin… of Kutong’s qin.'),
    L('fisher', '这条溪，原是跟着他的《流水》长大的。琴声一停，溪也睡了。', 'This stream grew up listening to his “Flowing Water.” When the music stopped, the stream fell asleep.'),
    L('fisher', '我还记得那几个音。你听好，弹给它听。', 'I still remember the notes. Listen closely, then play them for the stream.'),
  ],
  fisherPost: [
    L('fisher', '听，溪醒了。', 'Listen. The stream is awake.'),
    L('fisher', '你还没有名字吧？那就叫你“阿音”。', 'You have no name yet, have you? Then I’ll call you A-Yin — “a note.”'),
    L('fisher', '记着，琴是弹给懂的人听的。心慌乱弹，弦是会断的。', 'Remember: a qin is played for someone who understands. Play in a panic, and the string will snap.'),
    L('fisher', '往上游去吧，阿音。竹林里，有人等这阵风等了很久。', 'Go upstream, A-Yin. In the bamboo grove, someone has waited a long time for the wind.'),
  ],
  fisherAgain: [L('fisher', '靠近水，弹《流水》，水便听你的。', 'Stand near water and play “Flowing Water.” It will listen to you.')],
  cranePre: [
    L('crane', '小墨点，你从溪边来。我闻到了水声。', 'Little ink drop, you’ve come from the stream. I can smell the water on you.'),
    L('crane', '风是看不见的琴弦。枯桐说，竹林里每一阵风，都是他欠我的一首曲子。', 'Wind is a string no one can see. Kutong said every breeze in this grove was a song he owed me.'),
    L('crane', '后来他病了，弹不动了。云叟就画风，说：“弹不动，就让风替你弹。”', 'Later he fell ill and could not play. So Yunsou painted the wind, and said: “If you can’t play, let the wind play for you.”'),
    L('crane', '我把这阵风还给你。', 'I give that wind back to you.'),
  ],
  cranePost: [
    L('crane', '起风了。', 'The wind has risen.'),
    L('crane', '站在崖下弹奏《清风》，它会托你上去。腾空之时，也可再唤一次。', 'Play “Clear Breeze” beneath a cliff and it will lift you. You may call it once more while in the air.'),
    L('crane', '墨雾挡路时，也吹一吹。去山寺吧，石头记得的事，比我多。', 'Blow away the ink fog too. Go to the mountain temple — the stones remember more than I do.'),
  ],
  craneAgain: [L('crane', '风在等你开口。', 'The wind is waiting for you to speak.')],
  monkPre: [
    L('monk', '……', '…'),
    L('monk', '许久无人敲钟了。我已化作石头，竟还能听见琴音。', 'No one has struck the bell in so long. I have turned to stone, yet I still hear the qin.'),
    L('monk', '枯桐最后一次上山，是来与我道别。他坐在钟下，弹了一曲《高山》。', 'The last time Kutong climbed this mountain, he came to say goodbye. He sat beneath the bell and played “High Mountains.”'),
    L('monk', '后来云叟也来了，一句话不说，在钟下坐了一整个秋天。下山以后，他把一辈子画的山水，一幅一幅都烧了。', 'Later Yunsou came. He sat beneath the bell for a whole autumn without a word. When he went home, he burned every landscape he had ever painted, one by one.'),
    L('monk', '山不会说话，但它记得。你且听。', 'Mountains cannot speak, but they remember. Listen.'),
  ],
  monkPost: [
    L('monk', '山记得的，你也要记得。', 'What the mountain remembers, you must remember too.'),
    L('monk', '刻着“山”字的石柱，会随《高山》升降。再奏一遍，它们便落下。', 'Pillars carved with “山” rise and fall with “High Mountains.” Play it again and they will sink.'),
    L('monk', '画的灰落进了砚台，化作墨灵。枯桐与云叟有约，一幅画配一首曲——所以每一粒灰，都还记着当年那首曲子里的一个音。', 'The ashes fell into his inkstone and became ink wisps. By Kutong and Yunsou’s old pact, every painting had its song — so every grain of ash still remembers one note of it.'),
    L('monk', '弹给它们听，它们便能安息。可灰最多的地方……孩子，当心墨魇。', 'Play it for them, and they can rest. But where the ash lies thickest… child, beware the Ink Wraith.'),
  ],
  monkAgain: [L('monk', '高山不语，知音不言。', 'High mountains do not speak. True friends need not.')],
  echoPre: [
    L('echo', '……你来了。', '…You came.'),
    L('echo', '我不是枯桐。我只是他留在雪里的一点余音。', 'I am not Kutong. I am only the last echo he left in the snow.'),
    L('echo', '枯桐在信里写：“雪停了，你就来。”云叟走到桥头，又回去了。', 'Kutong wrote in his letter: “When the snow stops, come.” Yunsou walked as far as the bridge, and turned back.'),
    L('echo', '从那以后，每个冬夜他都对着空纸说：“雪还没停。等雪停了，我就去。”', 'Ever since, every winter night, he tells an empty sheet: “The snow hasn’t stopped. When it stops, I’ll go.”'),
    L('echo', '可他心里的雪，一直没有停。', 'But in his heart, the snow never stopped.'),
    L('echo', '这是最后一首。月亮出来的时候，藏起来的东西都会被看见。', 'This is the last one. When the moon comes out, everything hidden can be seen.'),
  ],
  echoPost: [
    L('echo', '这是他留在雪里的最后一句话。替他带给云叟——', 'These are the last words he left in the snow. Carry them to Yunsou —'),
    L('echo', '“琴在山河里。我从未离开。”', '“The qin lives in the mountains and rivers. I never left.”'),
    L('echo', '去那座空亭吧。他在那里等着，只是自己不知道。', 'Go to the empty pavilion. He is waiting there, though he does not know it.'),
  ],
  echoAgain: [L('echo', '月亮会替你照路。', 'The moon will light your way.')],
  bossIntro: [
    L('wraith', '不要再弹了。', 'Stop playing.'),
    L('wraith', '每一声，都让我想起他。', 'Every note reminds me of him.'),
    L('wraith', '既然他不在了，这山河，画来又有何用！', 'If he is gone, what use is painting any of this!'),
  ],
  bossP2: [
    L('wraith', '……你也会走的。所有声音都会走。', '…You will leave too. Every sound leaves.'),
    L('wraith', '那你答我。你答得上来吗？', 'Then answer me. Can you answer?'),
  ],
  bossP3: [
    L('wraith', '为什么……你的声音，和他一样。', 'Why… why does your voice sound like his?'),
    L('narr', '将你学过的四首曲子，一一弹给他听。', 'Play him the four melodies you have learned, one by one.'),
  ],
  bossEnd: [
    L('wraith', '流水、清风、高山、明月……', 'Flowing water, clear breeze, high mountains, bright moon…'),
    L('wraith', '这是我们……一起画过的。', 'These are the things… we painted together.'),
    L('wraith', '他说过，他弹琴的时候，一直在等我那一笔落下来。', 'He told me that when he played, he was always waiting for my brush to come down.'),
    L('wraith', '……原来，那一笔，就是你。', '…So that stroke was you.'),
  ],
  steleTip: [L('narr', '石上刻着一段旋律。站在石碑旁，依次弹出这几个音。', 'A melody is carved into the stone. Stand beside it and play those notes in order.')],
  moonTip: [L('narr', '有几个音被风雪磨平了。也许月光能照出来。', 'Some of the notes have been worn away by snow. Perhaps moonlight could bring them back.')],
};

const SIGNS = {
  move: { zh: '← → 或 A D 行走', en: '← → or A D to walk' },
  jump: { zh: '空格 跳跃', en: 'Space to jump' },
  note: { zh: '1–5 或 H J K L ; 弹奏 宫 商 角 徵 羽\n墨灵是画灰所化，头顶是它记得的音——弹给它听，它便安息', en: '1–5 or H J K L ; play Gong Shang Jue Zhi Yu\nWisps are ash from burned paintings; each remembers one note — play it and they rest' },
  glide: { zh: '空中按住空格，以袖御风，缓缓滑翔', en: 'Hold Space in the air to glide on your sleeves' },
  water: { zh: '池边弹奏《流水》，水会涨落', en: 'Play “Flowing Water” by a pond to raise or lower it' },
  shade: { zh: '大墨魇记得一整句，需按顺序弹给它听', en: 'Larger wraiths remember a whole phrase — play it back in order' },
  wind: { zh: '崖下弹奏《清风》，乘风而上', en: 'Play “Clear Breeze” below a cliff to ride the wind' },
  codex: { zh: 'Tab 打开卷轴：曲谱、残页、图鉴', en: 'Press Tab to open the Archive: melodies, pages and bestiary' },
  strike: { zh: 'F 或 X 挥琴横扫，击退墨灵；空中按住 ↓ 再挥，可借墨灵与荆棘弹起\n琴身只能逼退它们，唯有琴音能让它们安息', en: 'F or X to swing the qin; hold ↓ in the air to strike down and bounce off wisps and thorns\nIts body only pushes ink away — only its voice can lay it to rest' },
  pillar: { zh: '奏《高山》，令石柱升降', en: 'Play “High Mountains” to raise or lower pillars' },
  moon: { zh: '奏《明月》，照见隐匿的石台', en: 'Play “Bright Moon” to reveal hidden platforms' },
};

// shown instead of SIGNS / key hints when playing on a touch screen
const SIGNS_TOUCH = {
  move: { zh: '按住左下 ◀ ▶ 行走', en: 'Hold ◀ ▶ (bottom left) to walk' },
  jump: { zh: '点右下大圆键 跳跃', en: 'Tap the big button (bottom right) to jump' },
  note: { zh: '点右侧 宫 商 角 徵 羽 弹奏\n墨灵是画灰所化，头顶是它记得的音——弹给它听，它便安息', en: 'Tap Gong Shang Jue Zhi Yu on the right to play\nWisps are ash from burned paintings; each remembers one note — play it and they rest' },
  glide: { zh: '空中按住跳跃键，以袖御风，缓缓滑翔', en: 'Hold jump in the air to glide on your sleeves' },
  codex: { zh: '点右上卷轴图标：曲谱、残页、图鉴', en: 'Tap the scroll icon (top right): melodies, pages and bestiary' },
  strike: { zh: '点跳跃键旁的「琴」挥琴横扫；下落时正下方有墨灵或荆棘，会自动向下挥琴弹起\n琴身只能逼退它们，唯有琴音能让它们安息', en: 'Tap 琴 beside jump to swing the qin; while falling onto wisps or thorns it strikes down and bounces\nIts body only pushes ink away — only its voice can lay it to rest' },
};
const STR_TOUCH = {
  anyKey: { zh: '轻触展卷', en: 'Tap to unroll the scroll' },
  skip: { zh: '按住右上 ≫ 跳过', en: 'Hold ≫ (top right) to skip' },
  replayKey: { zh: '再点一次', en: 'tap again' },
};

const PAGES = [
  { zh: '枯桐少时家贫，以一段烧焦的桐木自斫一琴，声如裂帛。云叟路过桥下，听了三日，没有走。', en: 'As a poor young man, Kutong carved a qin from a scorched piece of paulownia. It sounded like tearing silk. Yunsou, passing beneath a bridge, stood listening for three days and did not leave.' },
  { zh: '二人有约：琴成一曲，画成一景，曲与画从此不分。春溪、夏竹、秋寺、冬岭，皆出于此约。', en: 'They made a pact: for every song finished, a landscape painted, and never one without the other. The spring stream, the summer bamboo, the autumn temple, the winter ridge — all were born of that pact.' },
  { zh: '云叟常说：“山河在纸上，琴在山河里。”枯桐笑他：“那你在哪里？”', en: 'Yunsou often said, “The mountains and rivers live on paper; the qin lives in the mountains and rivers.” Kutong laughed: “And where do you live?”' },
  { zh: '枯桐病后，琴声日渐轻了。云叟便开始画风。', en: 'After Kutong fell ill, his playing grew fainter every day. So Yunsou began to paint the wind.' },
  { zh: '竹林深处有一块石头，枯桐醉后常坐在那里。他说在那儿，能听见山的心跳。', en: 'Deep in the grove is a stone where Kutong used to sit when he was drunk. He said from there he could hear the mountain’s heartbeat.' },
  { zh: '那年夏夜，他们最后一次一起看萤火。谁都没有说话。', en: 'That summer night they watched the fireflies together for the last time. Neither of them said a word.' },
  { zh: '枯桐去后，云叟在寺中坐了一个秋天。', en: 'After Kutong was gone, Yunsou sat in the temple for an entire autumn.' },
  { zh: '寺钟内壁有一行小字：“高山不语，知音不言。”是枯桐的笔迹。', en: 'Inside the temple bell is a line of small writing: “High mountains do not speak. True friends need not.” It is Kutong’s hand.' },
  { zh: '他烧掉的画，灰落进了砚台。那一池墨，从此再也洗不干净——每一粒灰，都还记着那幅画的曲子。', en: 'The ashes of the paintings he burned fell into his inkstone. That pool of ink could never be washed clean again — every grain still remembered its painting’s song.' },
  { zh: '冬夜，云叟提灯独坐，对着空纸说话，像对面坐着一个人。', en: 'On winter nights Yunsou sat alone with a lantern, speaking to a blank sheet as though someone sat across from him.' },
  { zh: '他总说：“雪还没停。等雪停了，我就去。”', en: 'He always said, “The snow hasn’t stopped. When it stops, I’ll go.”' },
  { zh: '一滴墨从他的笔尖落下。那一夜，雪停了。', en: 'A drop of ink fell from the tip of his brush. That night, the snow stopped.' },
];

const PROLOGUE = [
  { zh: '从前，有一位画师，名叫云叟。', en: 'Once, there was a painter named Yunsou.' },
  { zh: '他与琴师枯桐，是一生的知音。', en: 'He and the qin master Kutong understood each other all their lives.' },
  { zh: '枯桐抚琴，云叟作画。琴声到处，山河便在纸上活了过来。', en: 'Kutong played; Yunsou painted. Wherever the music went, mountains and rivers came alive on paper.' },
  { zh: '后来，琴声断了。', en: 'Then the music stopped.' },
  { zh: '云叟烧掉了所有的画，从此再没有落笔。只有那卷未完的《弦外山河图》，他没舍得烧。颜色一点点褪去，只剩下墨。', en: 'Yunsou burned all his paintings and never painted again. Only the unfinished scroll, Rivers and Mountains Beyond the Strings, he could not burn. Its colors faded little by little, until only ink remained.' },
  { zh: '每个冬夜，他都对着它说：“雪还没停。等雪停了，我就去。”', en: 'Every winter night he told it: “The snow hasn’t stopped. When it stops, I’ll go.”' },
  { zh: '直到某个夜里，雪停了。一滴墨从笔尖落下——', en: 'Until one night the snow stopped, and a single drop of ink fell from his brush —' },
];

const EPILOGUE = [
  { zh: '墨散了。那不是什么魇，只是一个老人，太久没有哭过。', en: 'The ink scattered. It had never been a wraith — only an old man who had not wept in far too long.' },
  { zh: '云叟醒来时，窗外的雪停了。画中的空亭里，多了一个小小的身影，抱着一张琴。', en: 'When Yunsou woke, the snow outside had stopped. In the painted pavilion sat a small figure, holding a qin.' },
  { zh: '他终于知道，亭中该画谁了。', en: 'At last he knew whom to paint in the pavilion.' },
  { zh: '他提起笔，在她身旁画了一个抚琴的人，又在对面，画了一个听琴的自己。', en: 'He lifted his brush and painted, beside her, a man playing the qin — and across from him, himself, listening.' },
  { zh: '山河重新有了颜色。琴声在弦外，响了很久很久。', en: 'Color returned to the mountains and rivers. And beyond the strings, the music went on for a long, long time.' },
];

const CREDITS = [
  ['弦外', 'Beyond the Strings'],
  ['', ''],
  [{ zh: '设计 · 程序 · 绘画 · 作曲', en: 'Design · Code · Painting · Music' }, { zh: '（你的名字）', en: '(Your Name)' }],
  [{ zh: '一切画面皆为程序水墨实时绘制', en: 'Every image is painted procedurally in ink' }, ''],
  [{ zh: '一切声音皆由程序合成', en: 'Every sound is synthesized in code' }, ''],
  ['', ''],
  [{ zh: '字体', en: 'Fonts' }, 'Ma Shan Zheng · LXGW WenKai (SIL OFL 1.1)'],
  [{ zh: '三维渲染', en: '3D rendering' }, 'three.js (MIT License)'],
  ['', ''],
  [{ zh: '谢谢你听完这首曲子', en: 'Thank you for listening to the end' }, ''],
];

const ACHIEVEMENTS = {
  ACH_FIRST_NOTE: { zh: '初声', en: 'First Note' },
  ACH_CH1: { zh: '溪醒', en: 'The Stream Wakes' },
  ACH_CH2: { zh: '风起', en: 'The Wind Rises' },
  ACH_CH3: { zh: '山记得', en: 'The Mountain Remembers' },
  ACH_CH4: { zh: '月出', en: 'Moonrise' },
  ACH_END: { zh: '知音', en: 'Kindred Spirit' },
  ACH_PAGES: { zh: '拾遗', en: 'Every Lost Page' },
};
