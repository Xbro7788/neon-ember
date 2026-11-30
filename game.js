(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 960;
  const H = 600;
  const view = { scale: 1, ox: 0, oy: 0, width: W, height: H };
  const TAU = Math.PI * 2;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const random = (min, max) => min + Math.random() * (max - min);
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

  const BASE_ROOMS = [
    { name: '余烬前哨', type: 'combat', waves: 2, label: '战斗房', modifier: '不稳定的余烬', desc: '敌人被击败后有几率掉落治疗核心。', floor: '#101b25', tile: '#14222d', accent: '#b8f36b' },
    { name: '回声温室', type: 'combat', waves: 2, label: '战斗房', modifier: '急速进化', desc: '遗迹生物移动速度提升 15%。', floor: '#10201f', tile: '#162b28', accent: '#65e3b1' },
    { name: '遗落宝库', type: 'treasure', waves: 0, label: '宝箱房', modifier: '沉睡的馈赠', desc: '靠近古老宝箱，免费获取一项随机强化。', floor: '#191b25', tile: '#232536', accent: '#ffc36b' },
    { name: '旅行商队', type: 'shop', waves: 0, label: '商人房', modifier: '旅行商人', desc: '使用余烬购买武器、强化或治疗，交易后离开。', floor: '#211c19', tile: '#2b2520', accent: '#ffc36b' },
    { name: '熔铸回廊', type: 'elite', waves: 2, label: '精英房', modifier: '加固甲壳', desc: '精英敌人生命值提升，数量更多，奖励也更丰厚。', floor: '#211a1b', tile: '#2b2222', accent: '#ff9466', doubleShot: false },
    { name: '逆光圣所', type: 'combat', waves: 2, label: '战斗房', modifier: '双重回响', desc: '远程敌人会发射额外的扇形弹。', floor: '#171b2a', tile: '#20263a', accent: '#a99aff', doubleShot: true },
    { name: '灼热王座', type: 'trap', waves: 2, label: '陷阱房', modifier: '天罚领域', desc: '定时降下灼热裂隙，注意地面预警。', floor: '#241b1b', tile: '#302323', accent: '#ff756c' },
    { name: '静默营地', type: 'rest', waves: 0, label: '营地', modifier: '余烬篝火', desc: '靠近篝火恢复 35 点生命，并获得一项强化。', floor: '#111f22', tile: '#182a2d', accent: '#65e3b1' },
    { name: '棱镜回廊', type: 'elite', waves: 2, label: '精英房', modifier: '镜像守卫', desc: '精英守卫成组出现，击破它们才能开启出口。', floor: '#1b1930', tile: '#252342', accent: '#a99aff', doubleShot: true },
    { name: '棱镜核心', type: 'boss', waves: 1, label: 'Boss 房', modifier: '守护者协议', desc: '击败棱镜守卫，终结这场冒险。', floor: '#171526', tile: '#211e35', accent: '#ff7aa8' }
  ];
  const ROOM_CHAPTERS = [
    BASE_ROOMS.map((roomDef, index) => index === 3 ? { name: '奇趣集会', type: 'carnival', waves: 0, label: '特殊房', modifier: '三合一集会', desc: '旅行商人、超级抽奖机与幸运大转盘同场开放。', floor: '#211b24', tile: '#2c2432', accent: '#ffc36b' } : roomDef),
    [
      { ...BASE_ROOMS[0], name: '苔潮入口', floor: '#10211f', tile: '#17302b', accent: '#65e3b1' },
      { ...BASE_ROOMS[5], name: '碎光回廊', floor: '#191b2b', tile: '#24263c', accent: '#a99aff' },
      { ...BASE_ROOMS[2], name: '沉船宝库', floor: '#17232a', tile: '#20313b', accent: '#ffc36b' },
      { ...BASE_ROOMS[4], name: '铁锈兵营', floor: '#251e1a', tile: '#332923', accent: '#ff9466' },
      { name: '超级抽奖室', type: 'lottery', waves: 0, label: '特殊房', modifier: '超级抽奖机', desc: '花费 10 余烬抽取武器、强化或治疗奖励。', floor: '#211b24', tile: '#2c2432', accent: '#ffc36b' },
      { ...BASE_ROOMS[1], name: '孢子深井', floor: '#12231c', tile: '#1a3327', accent: '#8ee68a' },
      { name: '黑商密室', type: 'blackmarket', waves: 0, label: '特殊房', modifier: '黑商', desc: '用生命或余烬交换高风险高回报。', floor: '#21171d', tile: '#2d2028', accent: '#ff7aa8' },
      { ...BASE_ROOMS[3], name: '旅行驿站', floor: '#241f1a', tile: '#332b24', accent: '#ffc36b' },
      { ...BASE_ROOMS[8], name: '镜面王座', floor: '#1c1930', tile: '#292542', accent: '#c69aff' },
      { ...BASE_ROOMS[9], name: '虚空棱镜', floor: '#130f20', tile: '#1d1830', accent: '#ff7aa8' }
    ],
    [
      { ...BASE_ROOMS[0], name: '星骸沙海', floor: '#241d2d', tile: '#30263b', accent: '#ffc36b', style: 'astral' },
      { ...BASE_ROOMS[5], name: '沉钟图书馆', floor: '#1c2033', tile: '#272b40', accent: '#8fb7ff', doubleShot: true, style: 'astral' },
      { ...BASE_ROOMS[2], name: '日冕宝库', floor: '#2b211d', tile: '#3a2d25', accent: '#ffd36b', style: 'astral' },
      { ...BASE_ROOMS[3], name: '星尘驿站', floor: '#242032', tile: '#302a3e', accent: '#c69aff', style: 'astral' },
      { name: '熔星重铸殿', type: 'forge', waves: 0, label: '重铸房', modifier: '熔星熔炉', desc: '投入当前武器，以更高概率重铸为高品质武器。', floor: '#2b1c1c', tile: '#3b2724', accent: '#ff9466', style: 'astral' },
      { ...BASE_ROOMS[1], name: '彗尾温室', floor: '#182833', tile: '#213844', accent: '#65e3b1', style: 'astral' },
      { ...BASE_ROOMS[4], name: '黄铜兵营', floor: '#2b251c', tile: '#3b3225', accent: '#ffb36b', style: 'astral' },
      { ...BASE_ROOMS[6], name: '蚀日王座', floor: '#2c1b27', tile: '#3c2432', accent: '#ff756c', style: 'astral' },
      { ...BASE_ROOMS[8], name: '天穹回廊', floor: '#1b1b34', tile: '#272747', accent: '#a99aff', doubleShot: true, style: 'astral' },
      { ...BASE_ROOMS[9], name: '星蚀守望者', floor: '#160f24', tile: '#241834', accent: '#ff7aa8', style: 'astral' }
    ]
  ];
  let ROOMS = ROOM_CHAPTERS[0];
  let chapter = 1;
  let pendingChapterAdvance = false;
  let endless = false;
  let endlessCycle = 0;
  let trial = false;
  let trialWave = 0;
  let trialWaveCleared = false;
  let trialPrepChoices = 0;
  const ROOM_LAYOUTS = [
    { id: 'pillars', label: '柱子阵' }, { id: 'cross', label: '十字回廊' }, { id: 'ring', label: '环形祭坛' },
    { id: 'lanes', label: '三通道' }, { id: 'islands', label: '废墟群岛' }, { id: 'maze', label: '错位迷宫' },
    { id: 'fortress', label: '堡垒出口' }, { id: 'open', label: '开阔战场' }
  ];
  const COMBAT_ROOM_TYPES = new Set(['combat', 'elite', 'trap', 'boss']);
  const SPECIAL_ROOM_TYPES = new Set(['shop', 'carnival', 'lottery', 'wheel', 'blackmarket', 'forge']);
  const RARITIES = [
    { id: 'common', name: '白色', color: '#e7f1e9', mult: 1 },
    { id: 'green', name: '绿色', color: '#7fe08a', mult: 1.12 },
    { id: 'blue', name: '蓝色', color: '#63a8ff', mult: 1.26 },
    { id: 'gold', name: '金色', color: '#ffc36b', mult: 1.44 },
    { id: 'red', name: '红色', color: '#ff6377', mult: 1.7 }
  ];
  const REFORGE_ODDS = [
    [62, 25, 9, 3, 1], [35, 34, 20, 8, 3], [18, 32, 30, 14, 6], [6, 16, 30, 32, 16], [0, 8, 22, 32, 38]
  ];
  const isBossType = (type) => type === 'boss' || type === 'boss2' || type === 'boss3';

  const ROOM_EVENTS = [
    { id: 'lucky', name: '幸运回路', desc: '本房间暴击率提升 15%。', color: '#ffd36b', weight: 10 },
    { id: 'rapid', name: '裂隙加速', desc: '敌人更快涌入战场。', color: '#a99aff', weight: 9 },
    { id: 'veteran', name: '精英巡逻', desc: '部分敌人获得额外生命与伤害。', color: '#ff9466', weight: 8 },
    { id: 'generous', name: '慷慨遗迹', desc: '击败敌人掉落更多余烬。', color: '#ffc36b', weight: 11 },
    { id: 'volatile', name: '不稳定核心', desc: '敌人死亡时引发只伤敌人的小范围爆炸。', color: '#ff756c', weight: 6 },
    { id: 'healing', name: '治愈孢子', desc: '房间内定期掉落治疗核心。', color: '#65e3b1', weight: 8 },
    { id: 'augmented', name: '武器过载', desc: '本房间子弹伤害提升 15%。', color: '#58e1d2', weight: 9 },
    { id: 'shield', name: '相位庇护', desc: '进入房间后获得 3 秒无敌。', color: '#58e1d2', weight: 7 },
    { id: 'bounty', name: '悬赏协议', desc: '本房间得分与余烬收益翻倍。', color: '#b8f36b', weight: 6 },
    { id: 'clutter', name: '拥挤废墟', desc: '障碍与可破坏物更多，但奖励增加。', color: '#a7bdc7', weight: 7 }
  ];

  const UPGRADES = [
    { id: 'damage', name: '过载弹芯', icon: '✦', desc: '攻击力提升 22%，让每一次命中更有分量。', rarity: '稀有', color: '#ffb36b', weight: 10, max: 5, apply: (p) => p.damage *= 1.22 },
    { id: 'rate', name: '超频扳机', icon: '≋', desc: '射速提升 18%，更快倾泻脉冲火力。', rarity: '稀有', color: '#65e3b1', weight: 10, max: 5, apply: (p) => p.fireRate *= 1.18 },
    { id: 'crit', name: '精准回路', icon: '⌖', desc: '暴击率提升 12%，暴击造成双倍伤害。', rarity: '稀有', color: '#a99aff', weight: 9, max: 4, apply: (p) => p.crit += 0.12 },
    { id: 'multishot', name: '分裂协议', icon: '⋔', desc: '每轮额外发射一枚子弹，扇形覆盖战场。', rarity: '史诗', color: '#58e1d2', weight: 4, max: 3, apply: (p) => p.multishot++ },
    { id: 'pierce', name: '穿透线圈', icon: '→', desc: '子弹可额外贯穿一名敌人。', rarity: '史诗', color: '#58e1d2', weight: 5, max: 3, apply: (p) => p.pierce++ },
    { id: 'speed', name: '轻量骨架', icon: '»', desc: '移动速度提升 12%，走位更加从容。', rarity: '普通', color: '#a7bdc7', weight: 11, max: 4, apply: (p) => p.speed *= 1.12 },
    { id: 'maxhp', name: '生命容器', icon: '♥', desc: '最大生命值提升 25，并立即恢复 25 点。', rarity: '普通', color: '#a7bdc7', weight: 10, max: 5, apply: (p) => { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); } },
    { id: 'armor', name: '相位涂层', icon: '◇', desc: '每受到一次伤害减少 3 点。', rarity: '稀有', color: '#ffb36b', weight: 8, max: 4, apply: (p) => p.armor += 3 },
    { id: 'dash', name: '零秒引擎', icon: '↯', desc: '闪避冷却时间缩短 18%。', rarity: '普通', color: '#a7bdc7', weight: 9, max: 4, apply: (p) => p.dashCooldown *= 0.82 },
    { id: 'lifesteal', name: '余烬虹吸', icon: '❖', desc: '每击败一个敌人恢复 2 点生命，可叠加。', rarity: '史诗', color: '#ff7aa8', weight: 4, max: 3, apply: (p) => p.lifesteal += 2 },
    { id: 'magnet', name: '引力核心', icon: '◎', desc: '拾取范围大幅提升，余烬自动向你聚集。', rarity: '普通', color: '#a7bdc7', weight: 8, max: 3, apply: (p) => p.magnet += 110 },
    { id: 'explosive', name: '爆裂弹头', icon: '✹', desc: '击败敌人时引发爆炸，伤害附近目标。', rarity: '史诗', color: '#ff9466', weight: 4, max: 3, apply: (p) => p.explosive++ },
    { id: 'regen', name: '再生纳米', icon: '✚', desc: '每 8 秒恢复 2 点生命值。', rarity: '稀有', color: '#65e3b1', weight: 7, max: 3, apply: (p) => p.regen += 2 },
    { id: 'weaponMastery', name: '武器精通', icon: '†', desc: '所有武器伤害提升 18%，近战同样生效。', rarity: '史诗', color: '#58e1d2', weight: 7, max: 4, apply: (p) => p.weaponMastery *= 1.18 },
    { id: 'projectileBonus', name: '散射模块', icon: '⋔', desc: '所有远程武器额外发射一枚弹丸。', rarity: '史诗', color: '#a99aff', weight: 5, max: 3, apply: (p) => p.projectileBonus++ },
    { id: 'meleeRadius', name: '相位延展', icon: '◒', desc: '近战攻击范围提升 22%，斩击覆盖更大扇形。', rarity: '稀有', color: '#ffb36b', weight: 7, max: 4, apply: (p) => p.meleeRadius *= 1.22 },
    { id: 'meleeEcho', name: '近战回响', icon: '↯', desc: '近战击败敌人后，立即缩短 0.7 秒闪避冷却。', rarity: '史诗', color: '#65e3b1', weight: 5, max: 3, apply: (p) => p.meleeEcho += 0.7 },
    { id: 'switchBoost', name: '双持协调', icon: 'Ⅱ', desc: '切换武器后 1.5 秒内，攻击速度提升 25%。', rarity: '稀有', color: '#ffc36b', weight: 7, max: 3, apply: (p) => p.switchBoost += 0.25 },
    { id: 'bulletClear', name: '弹幕净化', icon: '◌', desc: '近战时净化周围未被反弹的敌人弹幕。', rarity: '史诗', color: '#58e1d2', weight: 5, max: 2, apply: () => {} }
  ];

  const ENDLESS_UPGRADES = [
    { id: 'endlessDamage', name: '无尽过载', icon: '✦', desc: '试炼/无尽专属：攻击力永久提升 15%。', rarity: '无尽', color: '#c69aff', weight: 10, max: 99, apply: (p) => p.damage *= 1.15 },
    { id: 'endlessVitality', name: '星骸容器', icon: '♥', desc: '试炼/无尽专属：最大生命提升 20，并恢复 20 点。', rarity: '无尽', color: '#ff7aa8', weight: 10, max: 99, apply: (p) => { p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 20); } },
    { id: 'endlessHaste', name: '超频回路', icon: '≋', desc: '试炼/无尽专属：射速永久提升 12%。', rarity: '无尽', color: '#65e3b1', weight: 10, max: 99, apply: (p) => p.fireRate *= 1.12 }
  ];
  const ALL_UPGRADES = [...UPGRADES, ...ENDLESS_UPGRADES];

  const WEAPONS = {
    pulse: { name: '脉冲步枪', short: '脉冲', icon: '✦', type: 'ranged', damage: 18, rate: 4.5, pellets: 1, spread: 0.015, speed: 760, pierce: 0, color: '#b8f36b' },
    scatter: { name: '霰弹枪', short: '霰弹', icon: '⁙', type: 'ranged', damage: 10, rate: 1.65, pellets: 5, spread: 0.34, speed: 640, pierce: 0, color: '#ffc36b' },
    smg: { name: '蜂刺机枪', short: '蜂刺', icon: '≋', type: 'ranged', damage: 9, rate: 9, pellets: 1, spread: 0.075, speed: 720, pierce: 0, color: '#65e3b1' },
    rail: { name: '磁轨狙击枪', short: '磁轨', icon: '⌖', type: 'ranged', damage: 58, rate: 1.05, pellets: 1, spread: 0, speed: 1180, pierce: 3, color: '#a99aff' },
    revolver: { name: '余烬左轮', short: '左轮', icon: '◉', type: 'ranged', damage: 34, rate: 2.1, pellets: 1, spread: 0.01, speed: 880, pierce: 1, critBonus: 0.15, color: '#ffd36b' },
    crossbow: { name: '穿云弩', short: '弩', icon: '➶', type: 'ranged', damage: 38, rate: 1.7, pellets: 1, spread: 0, speed: 940, pierce: 2, charge: 0.72, color: '#65e3b1' },
    grenade: { name: '榴弹发射器', short: '榴弹', icon: '✹', type: 'ranged', damage: 26, rate: 1.25, pellets: 1, spread: 0.02, speed: 520, pierce: 0, explosive: 72, color: '#ff9466' },
    laser: { name: '棱镜激光枪', short: '激光', icon: '━', type: 'ranged', damage: 24, rate: 3.2, pellets: 1, spread: 0, speed: 1500, pierce: 4, color: '#58e1d2' },
    burst: { name: '三连发手炮', short: '三连发', icon: '≡', type: 'ranged', damage: 15, rate: 2.0, pellets: 1, spread: 0.02, speed: 820, pierce: 0, burst: 3, color: '#ffd36b' },
    rocket: { name: '余烬火箭筒', short: '火箭', icon: '➤', type: 'ranged', damage: 52, rate: 0.75, pellets: 1, spread: 0.01, speed: 560, pierce: 0, explosive: 105, color: '#ff9466' },
    plasma: { name: '等离子喷射器', short: '等离子', icon: '◈', type: 'ranged', damage: 11, rate: 6.5, pellets: 1, spread: 0.055, speed: 680, pierce: 0, color: '#a99aff' },
    sword: { name: '相位刃', short: '相位刃', icon: '†', type: 'melee', damage: 44, rate: 1.8, range: 104, arc: 1.18, color: '#58e1d2' },
    hammer: { name: '震地重锤', short: '重锤', icon: '⬟', type: 'melee', damage: 72, rate: 0.9, range: 126, arc: 1.0, shockwave: 88, color: '#ffb36b' },
    spear: { name: '破阵长枪', short: '长枪', icon: '↑', type: 'melee', damage: 34, rate: 2.1, range: 158, arc: 0.5, thrust: true, color: '#65e3b1' },
    blades: { name: '双生刃', short: '双刃', icon: '⋈', type: 'melee', damage: 24, rate: 3.4, range: 96, arc: 1.55, color: '#ff7aa8' },
    frost: { name: '霜脊霰弹枪', short: '霜脊', icon: '❄', type: 'ranged', damage: 13, rate: 1.45, pellets: 7, spread: 0.42, speed: 610, pierce: 0, color: '#8fd8ff' },
    carbine: { name: '陨星卡宾枪', short: '陨星', icon: '✧', type: 'ranged', damage: 27, rate: 5.2, pellets: 1, spread: 0.025, speed: 980, pierce: 1, color: '#ffd36b' },
    flame: { name: '日冕喷火器', short: '日冕', icon: '♨', type: 'ranged', damage: 7, rate: 12, pellets: 1, spread: 0.18, speed: 390, pierce: 0, color: '#ff9466' },
    scythe: { name: '星蚀镰', short: '星蚀镰', icon: '☾', type: 'melee', damage: 62, rate: 1.35, range: 142, arc: 1.7, color: '#c69aff' },
    gauntlets: { name: '裂星拳套', short: '裂星', icon: '✊', type: 'melee', damage: 19, rate: 5.2, range: 78, arc: 0.9, color: '#ffb36b' },
    chakram: { name: '回旋星刃', short: '星刃', icon: '◎', type: 'ranged', damage: 31, rate: 1.8, pellets: 1, spread: 0, speed: 560, pierce: 5, returning: true, color: '#65e3b1' }
  };
  const RANDOM_WEAPON_IDS = Object.keys(WEAPONS).filter((id) => id !== 'pulse');

  let state = 'menu';
  let elapsed = 0;
  let runTime = 0;
  let lastFrame = performance.now();
  let renderAccumulator = 0;
  const FRAME_INTERVAL = 1 / 120;
  let room = 1;
  let roomType = 'combat';
  let roomLayout = 'pillars';
  let roomCleared = false;
  let exitOpen = false;
  let exitSide = 'top';
  let exitPos = { x: W / 2, y: 66 };
  let interactionUsed = false;
  let roomEvent = null;
  let eventTimer = 6;
  let usedStations = new Set();
  let activeSpecial = null;
  let specialSpinToken = 0;
  let wave = 1;
  let totalWaves = 2;
  let wavePending = 0;
  let kills = 0;
  let coins = 0;
  let score = 0;
  let seed = 0;
  let enemyTotal = 0;
  let enemySpawned = 0;
  let screenShake = 0;
  let damageFlash = 0;
  let explosionDepth = 0;
  let bannerToken = 0;
  let toastTimer = 0;
  let uiTimer = 0;
  let fpsTimer = 0;
  let fpsFrames = 0;
  let upgradeCount = 0;
  let audioContext = null;
  let masterGain = null;
  let compressor = null;
  let noiseBuffer = null;
  const lastSoundAt = Object.create(null);
  let muted = false;
  let autoFire = false;
  try { autoFire = localStorage.getItem('neonEmberAutoFireV1') === '1'; } catch (_) {}
  let dashboardPausedGame = false;
  let selectedHistoryId = null;
  const SAVE_STORAGE_KEY = 'neonEmberRunSaveV1';
  const RUN_HISTORY_KEY = 'neonEmberRunHistoryV1';
  let saveTimer = 0;
  let layoutMode = false;
  let layoutDrag = null;
  const IS_TOUCH_DEVICE = matchMedia('(pointer:coarse)').matches;
  const LAYOUT_STORAGE_KEY = IS_TOUCH_DEVICE ? 'neonEmberButtonLayoutV4' : 'neonEmberButtonLayoutV3';
  const DEFAULT_BUTTON_LAYOUT = IS_TOUCH_DEVICE
    ? (innerWidth < innerHeight
      ? { joystick: { x: 0.17, y: 0.78 }, fire: { x: 0.84, y: 0.74 }, dash: { x: 0.67, y: 0.86 }, switch: { x: 0.84, y: 0.56 }, interact: { x: 0.63, y: 0.69 }, weapon0: { x: 0.39, y: 0.975, edge: true }, weapon1: { x: 0.46, y: 0.975, edge: true }, autofire: { x: 0.53, y: 0.975, edge: true }, menu: { x: 0.93, y: 0.1, custom: false } }
      : { joystick: { x: 0.13, y: 0.7 }, fire: { x: 0.86, y: 0.68 }, dash: { x: 0.72, y: 0.82 }, switch: { x: 0.65, y: 0.82 }, interact: { x: 0.86, y: 0.43 }, weapon0: { x: 0.4, y: 0.975, edge: true }, weapon1: { x: 0.47, y: 0.975, edge: true }, autofire: { x: 0.54, y: 0.975, edge: true }, menu: { x: 0.94, y: 0.1, custom: false } })
    : { joystick: { x: 0.12, y: 0.8 }, fire: { x: 0.88, y: 0.8 }, dash: { x: 0.74, y: 0.87 }, switch: { x: 0.62, y: 0.88 }, interact: { x: 0.88, y: 0.64 }, weapon0: { x: 0.43, y: 0.975, edge: true }, weapon1: { x: 0.5, y: 0.975, edge: true }, autofire: { x: 0.57, y: 0.975, edge: true }, menu: { x: 0.94, y: 0.1, custom: false } };
  let buttonLayout = loadButtonLayout();

  let player = createPlayer();
  let enemies = [];
  let bullets = [];
  let enemyBullets = [];
  let particles = [];
  let explosionWaves = [];
  let drops = [];
  let damageTexts = [];
  let obstacles = [];
  let props = [];
  let clouds = [];
  let floorTiles = [];
  let decor = [];
  let hazards = [];
  let spawnQueue = [];
  let spawnTimer = 0;
  let hazardTimer = 4;
  let upgradeLevels = {};
  let offeredUpgrades = [];
  let shopOffers = [];
  let shopRefreshCount = 0;
  let currentRunMetrics = createRunMetrics();

  const keys = new Set();
  const mouse = { x: W / 2, y: H / 2 - 100, screenX: 0, screenY: 0, down: false };
  const touch = { x: 0, y: 0, firing: false, active: false };
  document.querySelector('.drawer-content').append(document.querySelector('.left-panel'), document.querySelector('.right-panel'));
  const portrait = $('portrait');
  const portraitCtx = portrait.getContext('2d');
  const weaponPreview = $('weaponPreview');
  const weaponPreviewCtx = weaponPreview.getContext('2d');

  function createPlayer() {
    return {
      x: W / 2, y: H / 2 + 35, r: 16, angle: -Math.PI / 2,
      hp: 100, maxHp: 100, speed: 245, damage: 18, fireRate: 4.5,
      crit: 0.1, armor: 0, multishot: 1, pierce: 0,
      dashCooldown: 2.4, dashTimer: 0, dashCooldownLeft: 0,
      dashX: 0, dashY: -1, invuln: 0, fireTimer: 0, muzzle: 0,
      lifesteal: 0, magnet: 70, explosive: 0, regen: 0, regenTimer: 8,
      weapons: ['pulse', 'sword'], weaponQualities: ['common', 'common'], currentWeapon: 0, switchTimer: 0,
      meleeTimer: 0, meleeAngle: 0, weaponMastery: 1, projectileBonus: 0,
      meleeRadius: 104, meleeEcho: 0, switchBoost: 0, stepTimer: 0,
      moveX: 0, moveY: 0, landingTimer: 0, switchPose: 0,
      chargeTimer: 0, charging: false, burstQueue: [],
      autoAimTimer: 0, autoTargetId: null,
      moving: false, hitFlash: 0
    };
  }

  function createRunMetrics() {
    return {
      runId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: new Date().toISOString(),
      shotsFired: 0, shotsHit: 0, damageDealt: 0, damageTaken: 0,
      meleeAttacks: 0, coinsEarned: 0, coinsSpent: 0,
      killsByType: {}, damageByWeapon: {}, upgrades: {}, roomsCleared: 0,
      bossesDefeated: 0, events: []
    };
  }

  function earnCoins(amount) {
    coins += amount;
    currentRunMetrics.coinsEarned += amount;
  }

  function spendCoins(amount) {
    coins -= amount;
    currentRunMetrics.coinsSpent += amount;
  }

  function grantUpgrade(upgrade) {
    upgrade.apply(player);
    upgradeLevels[upgrade.id] = (upgradeLevels[upgrade.id] || 0) + 1;
    currentRunMetrics.upgrades[upgrade.id] = (currentRunMetrics.upgrades[upgrade.id] || 0) + 1;
    upgradeCount++;
  }

  function rarityIndex(rarity) {
    const index = RARITIES.findIndex((item) => item.id === rarity);
    return index < 0 ? 0 : index;
  }

  function getWeaponRarity(slot = player.currentWeapon) {
    return player.weaponQualities?.[slot] || 'common';
  }

  function rarityInfo(rarity) {
    return RARITIES[rarityIndex(rarity)];
  }

  function randomWeaponRarity(inputRarity = 'common') {
    const odds = REFORGE_ODDS[rarityIndex(inputRarity)];
    let roll = Math.random() * 100;
    for (let i = 0; i < odds.length; i++) {
      roll -= odds[i];
      if (roll < 0) return RARITIES[i].id;
    }
    return 'common';
  }

  function getCurrentWeapon() {
    return WEAPONS[player.weapons[player.currentWeapon]] || WEAPONS.pulse;
  }

  function getWeaponStats() {
    const weapon = getCurrentWeapon();
    const boost = player.switchTimer > 0 ? 1 + player.switchBoost : 1;
    const quality = rarityInfo(getWeaponRarity());
    return {
      ...weapon,
      id: player.weapons[player.currentWeapon],
      rarity: quality.id,
      rarityName: quality.name,
      rarityColor: quality.color,
      damage: weapon.damage * quality.mult * (player.damage / 18) * player.weaponMastery * (roomEvent?.id === 'augmented' ? 1.15 : 1),
      rate: weapon.rate * (player.fireRate / 4.5) * boost,
      pellets: weapon.type === 'melee' ? 1 : weapon.pellets + player.multishot - 1 + player.projectileBonus,
      spread: weapon.spread || 0,
      pierce: (weapon.pierce || 0) + player.pierce,
      range: (weapon.range || 104) * (player.meleeRadius / 104)
    };
  }

  function angleDifference(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function readRunSave() {
    try { return JSON.parse(localStorage.getItem(SAVE_STORAGE_KEY) || 'null'); } catch (_) { return null; }
  }

  function updateContinueButton() {
    const save = readRunSave();
    const valid = save && Number.isInteger(save.chapter) && Number.isInteger(save.room) && save.player;
    $('continueBtn').classList.toggle('hidden', !valid);
    if (valid) $('continueSummary').textContent = `${save.trial ? `试炼走廊 · 第 ${save.trialWave || 1} 波` : save.endless ? `无尽第 ${(save.endlessCycle || 0) + 1} 轮` : `第 ${save.chapter} 章`} · 房间 ${save.room} · ${Math.ceil(save.player.hp || 0)} HP`;
  }

  function saveGame() {
    if (state !== 'playing' && state !== 'paused' && !(trial && state === 'upgrade' && trialPrepChoices > 0)) return;
    const data = {
      version: 4, chapter, room, seed, kills, coins, score, runTime, upgradeCount, endless, endlessCycle, trial, trialWave, trialPrepChoices,
      upgradeLevels: { ...upgradeLevels },
      metrics: currentRunMetrics,
      player: { ...player, weapons: [...player.weapons], weaponQualities: [...(player.weaponQualities || ['common', 'common'])], dashTimer: 0, meleeTimer: 0, invuln: 0 }
    };
    try { localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
    updateContinueButton();
  }

  function clearRunSave() {
    try { localStorage.removeItem(SAVE_STORAGE_KEY); } catch (_) {}
    updateContinueButton();
  }

  function continueGame() {
    const save = readRunSave();
    if (!save?.player || !Number.isInteger(save.chapter) || !Number.isInteger(save.room)) return;
    chapter = clamp(save.chapter, 1, ROOM_CHAPTERS.length);
    endless = Boolean(save.endless);
    endlessCycle = Math.max(0, Number(save.endlessCycle) || 0);
    trial = Boolean(save.trial);
    trialWave = Math.max(0, Number(save.trialWave) || 0);
    trialPrepChoices = Math.max(0, Number(save.trialPrepChoices) || 0);
    trialWaveCleared = false;
    ROOMS = trial ? [{ ...BASE_ROOMS[0], name: '试炼走廊', label: '试炼', modifier: '无尽波次', desc: '单一场景连续刷怪，每 3 波获得一次强化。', floor: '#171322', tile: '#231c33', accent: '#c69aff', style: 'trial' }] : ROOM_CHAPTERS[chapter - 1];
    room = clamp(save.room, 1, ROOMS.length);
    seed = Number.isFinite(save.seed) ? save.seed : Math.floor(Math.random() * 999999);
    kills = save.kills || 0;
    coins = save.coins || 0;
    score = save.score || 0;
    runTime = save.runTime || 0;
    upgradeCount = save.upgradeCount || 0;
    upgradeLevels = save.upgradeLevels || {};
    currentRunMetrics = Object.assign(createRunMetrics(), save.metrics || {}, { events: [...(save.metrics?.events || [])] });
    player = Object.assign(createPlayer(), save.player, {
      weapons: [...(save.player.weapons || ['pulse', 'sword'])],
      weaponQualities: [...(save.player.weaponQualities || save.player.weapons?.map(() => 'common') || ['common', 'common'])],
      dashTimer: 0, meleeTimer: 0, invuln: 0, charging: false, chargeTimer: 0, burstQueue: []
    });
    initAudio();
    collapseFloatMenu();
    document.querySelector('.app').classList.remove('menu-mode');
    $('menuScreen').classList.add('hidden');
    $('endScreen').classList.add('hidden');
    $('pauseScreen').classList.add('hidden');
    $('upgradeScreen').classList.add('hidden');
    $('chapterScreen').classList.add('hidden');
    $('shopScreen').classList.add('hidden');
    $('specialScreen').classList.add('hidden');
    $('stageFrame').classList.add('playing');
    state = 'playing';
    buildMap();
    $('eventLog').innerHTML = '';
    addLog('存档已恢复，从当前房间重新出发');
    startRoom();
    requestAnimationFrame(applyButtonLayout);
  }

  function returnToMenu() {
    saveGame();
    state = 'menu';
    keys.clear();
    mouse.down = false;
    touch.firing = false;
    document.querySelector('.app').classList.add('menu-mode');
    $('stageFrame').classList.remove('playing');
    $('menuScreen').classList.remove('hidden');
    $('pauseScreen').classList.add('hidden');
    $('endScreen').classList.add('hidden');
    $('upgradeScreen').classList.add('hidden');
    $('chapterScreen').classList.add('hidden');
    $('shopScreen').classList.add('hidden');
    $('specialScreen').classList.add('hidden');
    $('gameStatus').textContent = '存档已保存 · 等待继续冒险';
    updateContinueButton();
  }

  function seededRandom(s) {
    let value = s >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash(x, y, s = seed) {
    let n = Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + s;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    if (!mouse.screenX && !mouse.screenY) {
      mouse.screenX = canvas.width / 2;
      mouse.screenY = canvas.height / 2;
    }
    ctx.imageSmoothingEnabled = false;
    applyButtonLayout();
  }

  function updateCamera() {
    const scale = Math.max(canvas.width / W, canvas.height / H);
    const visibleWidth = canvas.width / scale;
    const visibleHeight = canvas.height / scale;
    const focusX = state === 'menu' ? W / 2 : player.x;
    const focusY = state === 'menu' ? H / 2 : player.y;
    const cameraX = clamp(focusX - visibleWidth / 2, 0, Math.max(0, W - visibleWidth));
    const cameraY = clamp(focusY - visibleHeight / 2, 0, Math.max(0, H - visibleHeight));
    view.scale = scale;
    view.width = visibleWidth;
    view.height = visibleHeight;
    view.ox = (canvas.width - visibleWidth * scale) / 2 - cameraX * scale;
    view.oy = (canvas.height - visibleHeight * scale) / 2 - cameraY * scale;
  }

  function rollRoomEvent() {
    if (Math.random() > 0.72) return { id: 'none', name: '稳定遗迹', desc: '没有额外异变，按自己的节奏探索。', color: '#8ca2ad', weight: 0 };
    const pool = [];
    for (const event of ROOM_EVENTS) for (let i = 0; i < event.weight; i++) pool.push(event);
    return choice(pool);
  }

  function setExitPosition() {
    exitSide = choice(['top', 'right', 'bottom', 'left']);
    exitPos = exitSide === 'top' ? { x: W / 2, y: 66 }
      : exitSide === 'right' ? { x: W - 66, y: H / 2 }
      : exitSide === 'bottom' ? { x: W / 2, y: H - 66 }
      : { x: 66, y: H / 2 };
  }

  const WEAPON_SOUNDS = {
    pulse: { tone: [240, 72, .085, 'square', .075], noise: [.07, .07, 'lowpass', 1800, 500] },
    scatter: { tone: [130, 42, .16, 'sawtooth', .11], noise: [.16, .14, 'lowpass', 1300, 180] },
    smg: { tone: [310, 110, .055, 'square', .05], noise: [.05, .055, 'bandpass', 2200, 900] },
    rail: { tone: [920, 120, .2, 'sawtooth', .1], noise: [.18, .12, 'highpass', 1700, 500] },
    revolver: { tone: [190, 48, .13, 'square', .1], noise: [.12, .12, 'lowpass', 1600, 260] },
    crossbow: { tone: [420, 90, .12, 'triangle', .08], noise: [.1, .07, 'bandpass', 2600, 700] },
    grenade: { tone: [150, 55, .14, 'sine', .1], noise: [.12, .09, 'lowpass', 900, 180] },
    laser: { tone: [1200, 420, .09, 'sine', .045], noise: [.08, .035, 'highpass', 3200, 1800] },
    burst: { tone: [210, 65, .07, 'square', .065], noise: [.065, .06, 'lowpass', 1500, 420] },
    rocket: { tone: [110, 38, .22, 'sawtooth', .12], noise: [.2, .13, 'lowpass', 800, 120] },
    plasma: { tone: [680, 180, .08, 'sine', .05], noise: [.09, .04, 'bandpass', 2800, 1200] },
    frost: { tone: [340, 80, .14, 'triangle', .075], noise: [.15, .09, 'highpass', 2600, 800] },
    carbine: { tone: [280, 72, .075, 'square', .065], noise: [.07, .06, 'bandpass', 1900, 650] },
    flame: { tone: [90, 55, .09, 'sawtooth', .035], noise: [.11, .055, 'lowpass', 700, 280] },
    chakram: { tone: [540, 160, .13, 'triangle', .06], noise: [.12, .045, 'bandpass', 3400, 1400] }
  };

  function initAudio() {
    if (!audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try { audioContext = new AudioCtx({ latencyHint: 'interactive' }); }
      catch (_) { audioContext = new AudioCtx(); }
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.58;
      compressor = audioContext.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 14;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;
      masterGain.connect(compressor);
      compressor.connect(audioContext.destination);
      noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioContext?.state === 'suspended') audioContext.resume();
  }

  function playTone(from, to, duration, waveType, volume, delay = 0) {
    if (!audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime + delay;
    oscillator.type = waveType;
    oscillator.frequency.setValueAtTime(Math.max(1, from), now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function playNoise(duration, volume, filterType, frequency, endFrequency, delay = 0) {
    if (!audioContext || !masterGain || !noiseBuffer) return;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime + delay;
    source.buffer = noiseBuffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, frequency), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    filter.Q.value = filterType === 'bandpass' ? 1.1 : 0.7;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  function sound(type, variant = '') {
    if (muted || !audioContext) return;
    const key = `${type}:${variant}`;
    const now = audioContext.currentTime;
    const throttle = { shoot: .022, hit: .038, kill: .065, explosion: .07, boss: .12, melee: .035 }[type] || .025;
    if (now - (lastSoundAt[key] ?? -10) < throttle) return;
    lastSoundAt[key] = now;
    if (type === 'shoot') {
      const profile = WEAPON_SOUNDS[variant] || WEAPON_SOUNDS.pulse;
      playTone(...profile.tone);
      playNoise(...profile.noise);
    } else if (type === 'melee') {
      const heavy = variant === 'hammer' || variant === 'scythe';
      playNoise(heavy ? .18 : .11, heavy ? .11 : .065, 'bandpass', heavy ? 900 : 1900, heavy ? 180 : 600);
      playTone(heavy ? 120 : 260, heavy ? 42 : 90, heavy ? .16 : .08, 'triangle', heavy ? .09 : .045);
    } else if (type === 'explosion') {
      playNoise(.42, .2, 'lowpass', 1100, 90);
      playTone(95, 28, .38, 'sine', .16);
      playTone(180, 55, .18, 'sawtooth', .045, .015);
    } else if (type === 'hit') {
      playNoise(.045, .045, 'bandpass', 1500, 650);
      playTone(210, 85, .045, 'triangle', .035);
    } else if (type === 'kill') {
      playTone(250, 62, .11, 'triangle', .06);
      playNoise(.1, .055, 'lowpass', 1200, 220);
    } else if (type === 'dash') {
      playNoise(.16, .075, 'bandpass', 600, 2600);
      playTone(150, 520, .12, 'sine', .035);
    } else if (type === 'hurt') {
      playTone(150, 48, .2, 'sawtooth', .08);
      playNoise(.16, .08, 'lowpass', 700, 140);
    } else if (type === 'pickup') {
      playTone(660, 880, .08, 'sine', .05);
      playTone(990, 1320, .09, 'sine', .035, .055);
    } else if (type === 'upgrade') {
      playTone(440, 660, .14, 'triangle', .055);
      playTone(660, 880, .16, 'triangle', .045, .09);
      playTone(880, 1320, .2, 'sine', .04, .18);
    } else if (type === 'clear') {
      playTone(330, 660, .28, 'triangle', .06);
      playTone(495, 990, .3, 'triangle', .045, .08);
      playTone(660, 1320, .34, 'sine', .04, .16);
    } else if (type === 'boss') {
      playTone(82, 34, .55, 'sawtooth', .09);
      playNoise(.5, .09, 'lowpass', 420, 70);
      playTone(164, 68, .35, 'square', .025, .04);
    }
  }

  function resetGame(mode = 'campaign') {
    seed = Math.floor(Math.random() * 999999);
    chapter = 1;
    pendingChapterAdvance = false;
    endless = mode === 'endless';
    trial = mode === 'trial';
    endlessCycle = 0;
    trialWave = 0;
    trialWaveCleared = false;
    trialPrepChoices = trial ? 3 : 0;
    ROOMS = trial ? [{ ...BASE_ROOMS[0], name: '试炼走廊', label: '试炼', modifier: '无尽波次', desc: '单一场景连续刷怪，每 3 波获得一次强化。', floor: '#171322', tile: '#231c33', accent: '#c69aff', style: 'trial' }] : ROOM_CHAPTERS[0];
    buildMap();
    room = 1;
    wave = 1;
    kills = 0;
    coins = 0;
    score = 0;
    runTime = 0;
    currentRunMetrics = createRunMetrics();
    upgradeCount = 0;
    upgradeLevels = {};
    offeredUpgrades = [];
    shopOffers = [];
    player = createPlayer();
    enemies = [];
    bullets = [];
    enemyBullets = [];
    particles = [];
    explosionWaves = [];
    drops = [];
    damageTexts = [];
    hazards = [];
    props = [];
    clouds = [];
    spawnQueue = [];
    screenShake = 0;
    damageFlash = 0;
    explosionDepth = 0;
    keys.clear();
    mouse.down = false;
    touch.firing = false;
    touch.x = 0;
    touch.y = 0;
    $('eventLog').innerHTML = '';
    $('seedLabel').textContent = String(seed).padStart(6, '0');
    addLog(trial ? '试炼走廊已接入 · 开局三次强化 · 每 3 波继续强化' : endless ? '无尽模式已接入 · 怪物将持续变强' : '冒险者信号已接入');
    startRoom();
  }

  function startRoom() {
    const theme = ROOMS[room - 1];
    roomType = theme.type;
    roomLayout = trial ? 'open' : roomType === 'boss' ? 'fortress' : ROOM_LAYOUTS[Math.floor(hash(room, chapter) * ROOM_LAYOUTS.length)].id;
    roomCleared = false;
    exitOpen = false;
    interactionUsed = false;
    usedStations = new Set();
    activeSpecial = null;
    roomEvent = COMBAT_ROOM_TYPES.has(roomType) ? rollRoomEvent() : null;
    eventTimer = random(4, 7);
    if (COMBAT_ROOM_TYPES.has(roomType) && !trial) setExitPosition();
    enemies = [];
    bullets = [];
    enemyBullets = [];
    particles = [];
    explosionWaves = [];
    drops = [];
    damageTexts = [];
    hazards = [];
    props = [];
    clouds = [];
    spawnQueue = [];
    wave = trial ? (trialPrepChoices > 0 ? 1 : Math.max(1, trialWave)) : 1;
    wavePending = 0;
    totalWaves = trial ? 999999 : theme.waves + (endless && roomType !== 'boss' ? Math.min(2, endlessCycle) : 0);
    if (trial) trialWave = wave;
    enemyTotal = 0;
    enemySpawned = 0;
    hazardTimer = 3.5;
    player.x = W / 2;
    player.y = H / 2 + 95;
    player.invuln = roomEvent?.id === 'shield' ? 3 : 1.2;
    player.hp = Math.min(player.maxHp, player.hp + 4);
    generateArena();
    if (trial && trialPrepChoices > 0) {
      state = 'upgrade';
      mouse.down = false;
      touch.firing = false;
      showUpgrades();
    } else if (COMBAT_ROOM_TYPES.has(roomType)) spawnWave();
    showBanner();
    if (roomEvent) setTimeout(() => toast(`随机事件 · ${roomEvent.name}`), 2700);
    addLog(`进入${theme.label}「${theme.name}」 · ${ROOM_LAYOUTS.find((layout) => layout.id === roomLayout)?.label || '随机布局'}`);
    if (roomType === 'boss') sound('boss');
    if (roomType === 'treasure') toast('靠近古老宝箱，获取强化');
    if (roomType === 'rest') toast('靠近篝火，恢复生命并获取强化');
    if (roomType === 'shop') toast('靠近旅行商人，使用余烬交易');
    if (roomType === 'carnival') toast('集会开放 · 商人、抽奖机与幸运转盘');
    if (roomType === 'lottery') toast('靠近超级抽奖机，试试手气');
    if (roomType === 'blackmarket') toast('靠近黑商，谨慎交易');
    if (roomType === 'forge') toast('靠近熔星熔炉，投入武器进行重铸');
    $('gameStatus').textContent = trial && trialPrepChoices > 0 ? `试炼准备 · 还可选择 ${trialPrepChoices} 次强化` : COMBAT_ROOM_TYPES.has(roomType) ? '战斗进行中 · 保持移动' : roomType === 'treasure' ? '探索房间 · 靠近古老宝箱' : SPECIAL_ROOM_TYPES.has(roomType) ? '安全区域 · 选择特殊玩法' : '安全区域 · 靠近篝火休整';
    updateUI();
    saveTimer = 0;
    saveGame();
  }

  function getRoomLayoutCandidates() {
    const point = (x, y, r = 34) => ({ x, y, r });
    if (roomLayout === 'pillars') return [point(285, 155), point(675, 155), point(285, 315), point(675, 315), point(285, 475), point(675, 475)];
    if (roomLayout === 'cross') return [point(175, 300, 38), point(305, 300, 38), point(405, 300, 34), point(555, 300, 34), point(655, 300, 38), point(785, 300, 38), point(480, 135, 34), point(480, 220, 34), point(480, 385, 34), point(480, 470, 34)];
    if (roomLayout === 'ring') return Array.from({ length: 8 }, (_, i) => point(480 + Math.cos(i * Math.PI / 4) * 225, 300 + Math.sin(i * Math.PI / 4) * 185, 32));
    if (roomLayout === 'lanes') return [point(190, 175, 38), point(350, 175, 38), point(610, 175, 38), point(770, 175, 38), point(190, 425, 38), point(350, 425, 38), point(610, 425, 38), point(770, 425, 38), point(480, 300, 30)];
    if (roomLayout === 'islands') return [point(180, 160, 44), point(780, 160, 44), point(180, 455, 44), point(780, 455, 44), point(480, 220, 38), point(330, 330, 28), point(630, 330, 28)];
    if (roomLayout === 'maze') return [point(220, 150, 36), point(220, 270, 36), point(220, 390, 36), point(420, 210, 36), point(420, 330, 36), point(420, 450, 36), point(650, 150, 36), point(650, 270, 36), point(650, 390, 36)];
    if (roomLayout === 'fortress') {
      const horizontal = exitSide === 'left' || exitSide === 'right';
      const base = horizontal ? [point(300, 170, 38), point(300, 430, 38), point(660, 170, 38), point(660, 430, 38), point(480, 300, 42)]
        : [point(220, 250, 38), point(740, 250, 38), point(220, 390, 38), point(740, 390, 38), point(480, 320, 42)];
      return base;
    }
    return [point(250, 220, 30), point(710, 380, 30)];
  }

  function getSpecialStations() {
    if (roomType === 'carnival') return [
      { type: 'shop', key: 'shop', x: 305, y: 185 },
      { type: 'lottery', key: 'lottery', x: 480, y: 185 },
      { type: 'wheel', key: 'wheel', x: 655, y: 185 }
    ];
    if (roomType === 'lottery') return [{ type: 'lottery', key: 'lottery', x: 480, y: 185 }];
    if (roomType === 'wheel') return [{ type: 'wheel', key: 'wheel', x: 480, y: 185 }];
    if (roomType === 'blackmarket') return [{ type: 'blackmarket', key: 'blackmarket', x: 480, y: 185 }];
    if (roomType === 'shop') return [{ type: 'shop', key: 'shop', x: 480, y: 185 }];
    if (roomType === 'forge') return [{ type: 'forge', key: 'forge', x: 480, y: 185 }];
    return [];
  }

  function generateArena() {
    const theme = ROOMS[room - 1];
    const rng = seededRandom(seed + room * 7919 + chapter * 104729);
    obstacles = [];
    props = [];
    clouds = [];
    floorTiles = [];
    decor = [];
    for (let y = 0; y < H / 32; y++) {
      for (let x = 0; x < W / 32; x++) {
        floorTiles.push({ x, y, value: rng(), crack: rng() > 0.93 });
      }
    }
    const candidates = getRoomLayoutCandidates();
    const obstacleCount = (roomType === 'treasure' || roomType === 'rest' || SPECIAL_ROOM_TYPES.has(roomType) ? 3 : candidates.length) + (roomEvent?.id === 'clutter' ? 2 : 0);
    for (const candidate of candidates) {
      if (obstacles.length >= obstacleCount) break;
      const r = candidate.r + (rng() - 0.5) * 5;
      const x = candidate.x + (rng() - 0.5) * 10;
      const y = candidate.y + (rng() - 0.5) * 10;
      if (Math.hypot(x - W / 2, y - H / 2) < 145) continue;
      if (COMBAT_ROOM_TYPES.has(roomType) && Math.hypot(x - exitPos.x, y - exitPos.y) < 100) continue;
      if (getSpecialStations().some((station) => Math.hypot(x - station.x, y - station.y) < 95)) continue;
      if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 26)) continue;
      obstacles.push({ x, y, r, variant: Math.floor(rng() * 3) });
    }
    let attempts = 0;
    while (obstacles.length < obstacleCount && attempts < 100) {
      attempts++;
      const r = random(27, 40);
      const x = random(100, W - 100);
      const y = random(90, H - 90);
      if (Math.hypot(x - W / 2, y - H / 2) < 145) continue;
      if (COMBAT_ROOM_TYPES.has(roomType) && Math.hypot(x - exitPos.x, y - exitPos.y) < 100) continue;
      if (getSpecialStations().some((station) => Math.hypot(x - station.x, y - station.y) < 95)) continue;
      if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 42)) continue;
      obstacles.push({ x, y, r, variant: Math.floor(rng() * 3) });
    }
    for (let i = 0; i < 35; i++) {
      const x = random(35, W - 35);
      const y = random(35, H - 35);
      if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 18)) continue;
      decor.push({ x, y, type: rng() > 0.45 ? 'grass' : 'rubble', value: rng() });
    }
    const propCount = roomType === 'boss' ? 2 : roomType === 'rest' ? 1 : SPECIAL_ROOM_TYPES.has(roomType) ? 2 : 3 + Math.floor(rng() * 3) + (roomEvent?.id === 'clutter' ? 3 : 0);
    let propAttempts = 0;
    while (props.length < propCount && propAttempts < 120) {
      propAttempts++;
      const roll = rng();
      const type = roomType === 'treasure' ? 'crate' : roll < 0.5 ? 'crate' : roll < 0.78 ? 'barrel' : 'poison';
      const r = type === 'crate' ? 20 : 18;
      const x = random(75, W - 75);
      const y = random(85, H - 85);
      if (Math.hypot(x - player.x, y - player.y) < 130) continue;
      if (COMBAT_ROOM_TYPES.has(roomType) && Math.hypot(x - exitPos.x, y - exitPos.y) < 95) continue;
      if (getSpecialStations().some((station) => Math.hypot(x - station.x, y - station.y) < 95)) continue;
      if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 28)) continue;
      if (props.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r + 30)) continue;
      const hp = type === 'crate' ? 34 : type === 'barrel' ? 20 : 26;
      props.push({ id: Math.random(), type, x, y, r, hp, maxHp: hp, hitFlash: 0, dead: false, variant: Math.floor(rng() * 3) });
    }
  }

  function makeEnemy(type, x, y) {
    const trialLevel = Math.max(0, wave - 1);
    const endlessScale = endless ? 1 + endlessCycle * 1.25 + (room - 1) * 0.2 + Math.floor((room - 1) / 3) * 0.3 : 1;
    const trialScale = trial ? 1 + trialLevel * 0.24 + Math.floor(trialLevel / 5) * 0.45 : 1;
    const hpScale = (1 + (room - 1) * 0.14 + (chapter - 1) * 0.38) * endlessScale * trialScale;
    const definitions = {
      slime: { r: 17, hp: 38, speed: 83, damage: 10, color: '#80d45e' },
      bat: { r: 14, hp: 29, speed: 135, damage: 8, color: '#b38aff' },
      gunner: { r: 17, hp: 52, speed: 65, damage: 9, color: '#ff9466' },
      charger: { r: 21, hp: 78, speed: 72, damage: 15, color: '#ffbd65' },
      spitter: { r: 18, hp: 48, speed: 58, damage: 8, color: '#9ee86d' },
      summoner: { r: 20, hp: 88, speed: 46, damage: 12, color: '#c69aff' },
      assassin: { r: 16, hp: 46, speed: 88, damage: 11, color: '#ff7aa8' },
      turret: { r: 20, hp: 72, speed: 0, damage: 10, color: '#ffc36b' },
      orbiter: { r: 18, hp: 64, speed: 92, damage: 9, color: '#58e1d2' },
      laserDrone: { r: 17, hp: 58, speed: 74, damage: 9, color: '#58e1d2' },
      sparkCrawler: { r: 15, hp: 36, speed: 122, damage: 11, color: '#ffc36b' },
      phaseWraith: { r: 18, hp: 72, speed: 78, damage: 12, color: '#c69aff' },
      hexMage: { r: 19, hp: 86, speed: 58, damage: 13, color: '#8fb7ff' },
      sunFin: { r: 22, hp: 108, speed: 86, damage: 16, color: '#ff9466' },
      cometImp: { r: 17, hp: 76, speed: 108, damage: 15, color: '#ff7aa8' },
      boss: { r: 50, hp: 1680, speed: 58, damage: 28, color: '#ff6e9d' },
      boss2: { r: 52, hp: 2450, speed: 62, damage: 32, color: '#c69aff' },
      boss3: { r: 58, hp: 3400, speed: 66, damage: 36, color: '#ffc36b' }
    };
    const def = definitions[type];
    const elite = roomType === 'elite' || (roomEvent?.id === 'veteran' && Math.random() < 0.38) || (endless && Math.random() < Math.min(0.38, endlessCycle * 0.07 + room * 0.018)) || (trial && Math.random() < Math.min(0.42, wave * 0.025));
    const maxHp = Math.round(def.hp * hpScale * (elite && !isBossType(type) ? 1.28 : 1));
    const endlessSpeed = endless ? 1 + Math.min(0.75, endlessCycle * 0.12 + (room - 1) * 0.025) : 1;
    const endlessDamage = endless ? 1 + endlessCycle * 0.32 + (room - 1) * 0.055 : 1;
    const trialSpeed = trial ? 1 + Math.min(0.65, trialLevel * 0.022) : 1;
    const trialDamage = trial ? 1 + trialLevel * 0.075 : 1;
    return {
      id: Math.random(), type, x, y, r: def.r, hp: maxHp, maxHp,
      speed: def.speed * endlessSpeed * trialSpeed * (room === 2 ? 1.15 : 1) * (elite ? 1.08 : 1), damage: def.damage * endlessDamage * trialDamage * (elite ? 1.15 : 1),
      color: def.color, angle: 0, attackTimer: random(0.5, 1.8),
      chargeTimer: random(1.2, 2.8), chargeState: 'idle', chargeTime: 0,
      chargeX: 0, chargeY: 0, hitFlash: 0, spawnTime: 0.55, muzzle: 0,
      phase: 0, summonTimer: 6, dead: false,
      specialTimer: random(1.2, 3.2), state: 'idle', stateTimer: 0,
      targetX: x, targetY: y, orbitDirection: Math.random() < 0.5 ? 1 : -1,
      trailTimer: 0, attackIndex: 0
    };
  }

  function spawnPosition() {
    for (let i = 0; i < 50; i++) {
      const side = Math.floor(Math.random() * 4);
      let x, y;
      if (side === 0) { x = random(50, W - 50); y = random(48, 95); }
      else if (side === 1) { x = random(W - 95, W - 50); y = random(50, H - 50); }
      else if (side === 2) { x = random(50, W - 50); y = random(H - 95, H - 48); }
      else { x = random(48, 95); y = random(50, H - 50); }
      if (Math.hypot(x - player.x, y - player.y) > 260) return { x, y };
    }
    return { x: 60, y: 60 };
  }

  function spawnWave() {
    const queue = [];
    if (trial) {
      const pool = ['slime', 'bat', 'gunner', 'charger', 'spitter', 'assassin', 'orbiter', 'laserDrone', 'sparkCrawler', 'phaseWraith', 'hexMage', 'sunFin', 'cometImp'];
      const count = wave === 1 ? 4 : Math.min(42, 5 + Math.floor(wave * 1.35));
      for (let i = 0; i < count; i++) queue.push(choice(pool));
      if (wave % 5 === 0) {
        queue.push(wave % 15 === 0 ? 'boss3' : wave % 10 === 0 ? 'boss2' : 'boss');
        currentRunMetrics.bossEncounters = (currentRunMetrics.bossEncounters || 0) + 1;
      }
      spawnQueue = queue;
      enemyTotal += queue.length;
      spawnTimer = Math.max(0.16, 0.34 - wave * 0.004);
      wavePending = 0;
      updateUI();
      return;
    }
    if (roomType === 'boss') {
      currentRunMetrics.bossEncounters = (currentRunMetrics.bossEncounters || 0) + 1;
      queue.push(chapter === 1 ? 'boss' : chapter === 2 ? 'boss2' : 'boss3');
    } else {
      const count = 4 + Math.ceil(room * 1.15) + (roomType === 'elite' ? 2 : 0) + Math.floor(Math.random() * 2) + (endless ? Math.min(18, endlessCycle * 3 + Math.floor(room / 2)) : 0);
      const themed = chapter === 1 ? ['laserDrone', 'sparkCrawler'] : chapter === 2 ? ['phaseWraith', 'hexMage'] : ['sunFin', 'cometImp'];
      const pool = room === 1 ? ['slime', 'slime', 'bat', themed[0]]
        : room === 2 ? ['slime', 'bat', 'gunner', 'spitter', themed[0], themed[1]]
        : roomType === 'trap' ? ['spitter', 'turret', 'gunner', 'charger', 'assassin', themed[0]]
        : roomType === 'elite' ? ['gunner', 'charger', 'summoner', 'assassin', 'orbiter', themed[0], themed[1]]
        : ['slime', 'gunner', 'charger', 'spitter', 'assassin', 'orbiter', themed[0], themed[1]];
      for (let i = 0; i < count; i++) queue.push(choice(pool));
      if (wave === totalWaves) queue.push(roomType === 'elite' ? 'summoner' : room >= 6 ? 'charger' : room === 2 ? 'spitter' : 'gunner');
    }
    spawnQueue = queue;
    enemyTotal += queue.length;
    spawnTimer = 0.35;
    wavePending = 0;
    updateUI();
  }

  function advanceTrialWave() {
    wave++;
    trialWave = wave;
    trialWaveCleared = false;
    spawnWave();
    toast(`试炼第 ${wave} 波 · 怪物强度提升`);
    $('gameStatus').textContent = `试炼第 ${wave} 波 · 击败全部敌人`;
    addLog(`试炼走廊进入第 ${wave} 波`);
    updateUI();
    saveGame();
  }

  function update(dt) {
    runTime += dt;
    saveTimer += dt;
    if (saveTimer >= 5) { saveTimer = 0; saveGame(); }
    const wasDashing = player.dashTimer > 0;
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (wasDashing && player.dashTimer <= 0) player.landingTimer = 0.18;
    player.landingTimer = Math.max(0, player.landingTimer - dt);
    player.switchPose = Math.max(0, player.switchPose - dt);
    player.dashCooldownLeft = Math.max(0, player.dashCooldownLeft - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    player.muzzle = Math.max(0, player.muzzle - dt);
    player.switchTimer = Math.max(0, player.switchTimer - dt);
    player.meleeTimer = Math.max(0, player.meleeTimer - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    screenShake = Math.max(0, screenShake - dt * 22);
    damageFlash = Math.max(0, damageFlash - dt * 2.8);

    if (player.regen > 0) {
      player.regenTimer -= dt;
      if (player.regenTimer <= 0) {
        player.regenTimer = 8;
        player.hp = Math.min(player.maxHp, player.hp + player.regen);
        addDamageText(player.x, player.y - 26, `+${player.regen}`, '#8ee6a5');
      }
    }

    updatePlayer(dt);
    updateSpawns(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updateEnemyBullets(dt);
    updateDrops(dt);
    updateParticles(dt);
    updateDamageTexts(dt);
    updateHazards(dt);
    updateProps(dt);
    updateClouds(dt);
    updateRoomEvent(dt);

    if (trial && !trialWaveCleared) {
      if (!enemies.length && !spawnQueue.length && wavePending <= 0) wavePending = 1.0;
      if (wavePending > 0) {
        wavePending -= dt;
        if (wavePending <= 0) {
          trialWaveCleared = true;
          currentRunMetrics.roomsCleared++;
          score += 180 * wave;
          earnCoins(4 + wave);
          player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.06);
          if (wave % 3 === 0) {
            state = 'upgrade';
            mouse.down = false;
            touch.firing = false;
            $('gameStatus').textContent = `试炼第 ${wave} 波完成 · 选择强化`;
            showUpgrades();
          } else {
            advanceTrialWave();
          }
        }
      }
    } else if (COMBAT_ROOM_TYPES.has(roomType) && !roomCleared) {
      if (!enemies.length && !spawnQueue.length && wavePending <= 0) wavePending = 1.15;
      if (wavePending > 0) {
        wavePending -= dt;
        if (wavePending <= 0) {
          if (wave < totalWaves) {
            wave++;
            spawnWave();
            toast(`第 ${wave} 波敌人来袭`);
          } else {
            openExit();
          }
        }
      }
    }
    updateInteractions(dt);

    uiTimer -= dt;
    if (uiTimer <= 0) {
      uiTimer = 0.1;
      updateUI();
    }
  }

  function hasLineOfSight(x, y) {
    const d = distance(player, { x, y });
    const steps = Math.max(1, Math.ceil(d / 22));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const point = { x: lerp(player.x, x, t), y: lerp(player.y, y, t) };
      if (hitsObstacle(point, 1) || props.some((prop) => !prop.dead && distance(point, prop) < prop.r * 0.72)) return false;
    }
    return true;
  }

  function findAutoTarget() {
    let target = null;
    let nearestDistance = 650;
    for (const enemy of enemies) {
      if (enemy.dead || enemy.spawnTime > 0.2) continue;
      const d = distance(player, enemy);
      if (d < nearestDistance && hasLineOfSight(enemy.x, enemy.y)) {
        target = enemy;
        nearestDistance = d;
      }
    }
    return target;
  }

  function syncAutoFireUI() {
    for (const id of ['hudAutoFireBtn', 'floatAutoFireBtn']) {
      $(id).classList.toggle('active', autoFire);
      $(id).setAttribute('aria-pressed', String(autoFire));
      $(id).setAttribute('aria-label', autoFire ? '关闭自动射击' : '开启自动射击');
    }
    $('pauseAutoFireBtn').textContent = `自动射击：${autoFire ? '开启' : '关闭'}`;
  }

  function toggleAutoFire() {
    autoFire = !autoFire;
    try { localStorage.setItem('neonEmberAutoFireV1', autoFire ? '1' : '0'); } catch (_) {}
    player.autoTargetId = null;
    player.autoAimTimer = 0;
    syncAutoFireUI();
    toast(autoFire ? '自动射击已开启 · F 可快速切换' : '自动射击已关闭');
    sound('upgrade');
  }

  function updatePlayer(dt) {
    let mx = 0;
    let my = 0;
    if (keys.has('w') || keys.has('arrowup')) my--;
    if (keys.has('s') || keys.has('arrowdown')) my++;
    if (keys.has('a') || keys.has('arrowleft')) mx--;
    if (keys.has('d') || keys.has('arrowright')) mx++;
    if (touch.active) { mx += touch.x; my += touch.y; }
    const length = Math.hypot(mx, my);
    if (length > 1) { mx /= length; my /= length; }
    player.moving = length > 0.08;
    player.moveX = mx;
    player.moveY = my;

    const manualFiring = mouse.down || touch.firing || keys.has('j');
    let autoTarget = null;
    if (autoFire && !manualFiring) {
      player.autoAimTimer -= dt;
      if (player.autoAimTimer <= 0) {
        player.autoAimTimer = 0.08;
        autoTarget = findAutoTarget();
        player.autoTargetId = autoTarget?.id || null;
      } else {
        autoTarget = enemies.find((enemy) => enemy.id === player.autoTargetId && !enemy.dead) || null;
      }
      if (autoTarget) player.angle = Math.atan2(autoTarget.y - player.y, autoTarget.x - player.x);
      else if (length > 0.08) player.angle = Math.atan2(my, mx);
      else player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    } else if (touch.active && enemies.length) {
      let nearest = enemies[0];
      let nearestDistance = Infinity;
      for (const enemy of enemies) {
        const d = distance(player, enemy);
        if (d < nearestDistance) { nearest = enemy; nearestDistance = d; }
      }
      if (nearestDistance < 600) player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
    } else if (length > 0.08 && !mouse.down) {
      player.angle = Math.atan2(my, mx);
    } else {
      player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    }

    if (player.dashTimer > 0) {
      player.x += player.dashX * 860 * dt;
      player.y += player.dashY * 860 * dt;
      if (Math.random() < 0.8) addParticle(player.x, player.y, '#58e1d2', random(0.15, 0.3), random(2, 5), random(-30, 30), random(-30, 30));
    } else {
      player.x += mx * player.speed * dt;
      player.y += my * player.speed * dt;
    }
    player.x = clamp(player.x, 28, W - 28);
    player.y = clamp(player.y, 30, H - 30);
    resolveObstacles(player);
    player.stepTimer -= dt;
    if (player.moving && player.dashTimer <= 0 && player.stepTimer <= 0) {
      player.stepTimer = 0.12;
      addParticle(player.x + random(-7, 7), player.y + 18, '#6f8d8c', 0.28, 2, random(-15, 15), random(-8, 8));
    }

    for (let i = player.burstQueue.length - 1; i >= 0; i--) {
      const shot = player.burstQueue[i];
      shot.delay -= dt;
      if (shot.delay <= 0) {
        fireRangedBullet(shot.stats, shot.angle, shot.critical);
        player.burstQueue.splice(i, 1);
      }
    }

    const firing = manualFiring || Boolean(autoTarget);
    const activeWeapon = getCurrentWeapon();
    if (activeWeapon.charge) {
      if (firing && player.fireTimer <= 0) {
        player.charging = true;
        player.chargeTimer = Math.min(activeWeapon.charge, player.chargeTimer + dt);
        if (autoTarget && player.chargeTimer >= activeWeapon.charge) releaseCrossbow();
      } else if (!firing && player.charging) {
        releaseCrossbow();
      } else if (player.fireTimer > 0) {
        player.charging = false;
        player.chargeTimer = 0;
    player.burstQueue = [];
      }
    } else {
      player.charging = false;
      player.chargeTimer = 0;
    player.burstQueue = [];
      if (firing && player.fireTimer <= 0) {
        shoot();
        player.fireTimer = 1 / getWeaponStats().rate;
      }
    }
  }

  function dash() {
    if (state !== 'playing' || player.dashCooldownLeft > 0 || player.dashTimer > 0) return;
    let dx = 0;
    let dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy--;
    if (keys.has('s') || keys.has('arrowdown')) dy++;
    if (keys.has('a') || keys.has('arrowleft')) dx--;
    if (keys.has('d') || keys.has('arrowright')) dx++;
    if (touch.active) { dx = touch.x; dy = touch.y; }
    if (Math.hypot(dx, dy) < 0.1) { dx = Math.cos(player.angle); dy = Math.sin(player.angle); }
    const length = Math.hypot(dx, dy) || 1;
    player.dashX = dx / length;
    player.dashY = dy / length;
    player.dashTimer = 0.18;
    player.dashCooldownLeft = player.dashCooldown;
    player.invuln = Math.max(player.invuln, 0.3);
    burst(player.x, player.y, '#58e1d2', 12, 100);
    sound('dash');
  }

  function switchToWeapon(index) {
    if (state !== 'playing' || !player.weapons[index] || player.currentWeapon === index) return;
    player.currentWeapon = index;
    player.switchTimer = 1.5;
    player.switchPose = 0.28;
    player.fireTimer = Math.min(player.fireTimer, 0.12);
    player.muzzle = 0;
    player.charging = false;
    player.chargeTimer = 0;
    player.burstQueue = [];
    sound('pickup');
    toast(`切换 · ${getCurrentWeapon().name}`);
    updateUI();
  }

  function switchWeapon() {
    if (state !== 'playing' || player.weapons.length < 2) return;
    switchToWeapon((player.currentWeapon + 1) % player.weapons.length);
  }

  function fireRangedBullet(stats, angle, critical) {
    const speed = stats.speed;
    currentRunMetrics.shotsFired++;
    bullets.push({
      x: player.x + Math.cos(angle) * 52,
      y: player.y + Math.sin(angle) * 52,
      px: player.x, py: player.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: critical ? 4 : 3, damage: stats.damage * (critical ? 2 : 1),
      life: stats.id === 'flame' ? 0.42 : stats.speed > 1000 ? 1.35 : 1.15, pierce: stats.pierce, critical, hitIds: new Set(), color: stats.color,
      explosive: stats.explosive || 0, weaponId: stats.id, returning: Boolean(stats.returning), returned: false
    });
  }

  function shoot() {
    const stats = getWeaponStats();
    if (stats.type === 'melee') {
      meleeAttack(stats);
      return;
    }
    if (stats.burst) {
      for (let i = 0; i < stats.burst; i++) {
        const angle = player.angle + random(-0.018, 0.018);
        player.burstQueue.push({ delay: i * 0.075, stats, angle, critical: Math.random() < player.crit + (roomEvent?.id === 'lucky' ? 0.15 : 0) });
      }
      player.fireTimer = 1 / stats.rate;
      player.muzzle = 0.06;
      sound('shoot', stats.id);
      return;
    }
    const count = stats.pellets;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * Math.max(0.055, stats.spread / Math.max(1, count - 1));
      const angle = player.angle + offset + random(-0.012, 0.012);
      const critical = Math.random() < player.crit + (stats.critBonus || 0) + (roomEvent?.id === 'lucky' ? 0.15 : 0);
      fireRangedBullet(stats, angle, critical);
    }
    player.muzzle = 0.055;
    player.x -= Math.cos(player.angle) * (stats.pellets > 2 ? 3 : 1.2);
    player.y -= Math.sin(player.angle) * (stats.pellets > 2 ? 3 : 1.2);
    addParticle(player.x + Math.cos(player.angle) * 55, player.y + Math.sin(player.angle) * 55, stats.color, 0.09, 5, Math.cos(player.angle) * 40, Math.sin(player.angle) * 40);
    sound('shoot', stats.id);
  }

  function releaseCrossbow() {
    const stats = getWeaponStats();
    const ratio = clamp(player.chargeTimer / stats.charge, 0.15, 1);
    const critical = Math.random() < player.crit + (roomEvent?.id === 'lucky' ? 0.15 : 0);
    const speed = stats.speed * (0.75 + ratio * 0.35);
    const count = Math.max(1, stats.pellets);
    for (let i = 0; i < count; i++) {
      const angle = player.angle + (i - (count - 1) / 2) * 0.085;
      currentRunMetrics.shotsFired++;
      bullets.push({
        x: player.x + Math.cos(angle) * 52,
        y: player.y + Math.sin(angle) * 52,
        px: player.x, py: player.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: critical ? 4 : 3, damage: stats.damage * (0.45 + ratio * 0.95) * (critical ? 2 : 1),
        life: 1.35, pierce: stats.pierce + Math.floor(ratio * 2), critical, hitIds: new Set(), color: stats.color
      });
    }
    player.charging = false;
    player.chargeTimer = 0;
    player.burstQueue = [];
    player.fireTimer = 1 / stats.rate;
    player.muzzle = 0.08;
    burst(player.x + Math.cos(player.angle) * 45, player.y + Math.sin(player.angle) * 45, '#65e3b1', 8 + Math.floor(ratio * 8), 80);
    sound('shoot', stats.id);
  }

  function handleFireRelease() {
    if (state === 'playing' && getCurrentWeapon().charge && player.fireTimer <= 0) {
      if (!player.charging) player.chargeTimer = 0;
      releaseCrossbow();
    }
  }

  function meleeAttack(stats) {
    currentRunMetrics.meleeAttacks++;
    player.meleeTimer = 0.24;
    player.meleeAngle = player.angle;
    const killsBefore = kills;
    const radius = stats.range;
    const arc = stats.arc || 1.18;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const d = distance(player, enemy);
      const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
      if (d < radius + enemy.r && Math.abs(angleDifference(angle, player.angle)) < arc) {
        damageEnemy(enemy, stats.damage, false, stats.id);
      }
    }
    if (stats.shockwave) {
      explode(player.x + Math.cos(player.angle) * radius * 0.35, player.y + Math.sin(player.angle) * radius * 0.35, stats.shockwave, stats.damage * 0.42, 'player');
      screenShake = Math.max(screenShake, 5);
    }
    const clearRadius = radius + 38 + (upgradeLevels.meleeRadius || 0) * 8;
    const remainingBullets = [];
    for (const bullet of enemyBullets) {
      const d = distance(player, bullet);
      if (d > clearRadius) { remainingBullets.push(bullet); continue; }
      const bulletAngle = Math.atan2(bullet.y - player.y, bullet.x - player.x);
      if (Math.abs(angleDifference(bulletAngle, player.angle)) < 1.22) {
        const speed = Math.max(380, Math.hypot(bullet.vx, bullet.vy) * 1.45);
        const reflectedAngle = player.angle + random(-0.08, 0.08);
        bullets.push({
          x: bullet.x, y: bullet.y, px: bullet.x, py: bullet.y,
          vx: Math.cos(reflectedAngle) * speed, vy: Math.sin(reflectedAngle) * speed,
          r: 4, damage: Math.max(12, stats.damage * 0.5), life: 1.4, pierce: 1,
          critical: false, hitIds: new Set(), color: '#58e1d2', reflected: true
        });
        addParticle(bullet.x, bullet.y, '#58e1d2', 0.28, 4, random(-35, 35), random(-35, 35));
      } else if (upgradeLevels.bulletClear) {
        addParticle(bullet.x, bullet.y, '#b8f36b', 0.22, 3, random(-25, 25), random(-25, 25));
      } else {
        remainingBullets.push(bullet);
      }
    }
    enemyBullets = remainingBullets;
    for (const prop of props) {
      if (!prop.dead && distance(player, prop) < radius + prop.r) damageProp(prop, stats.damage, false);
    }
    if (kills > killsBefore && player.meleeEcho > 0) {
      player.dashCooldownLeft = Math.max(0, player.dashCooldownLeft - player.meleeEcho);
    }
    burst(player.x + Math.cos(player.angle) * radius * 0.45, player.y + Math.sin(player.angle) * radius * 0.45, '#58e1d2', 12, 90);
    sound('melee', stats.id);
  }

  function updateSpawns(dt) {
    if (!spawnQueue.length) return;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const type = spawnQueue.shift();
      const pos = spawnPosition();
      enemies.push(makeEnemy(type, pos.x, pos.y));
      enemySpawned++;
      spawnTimer = (isBossType(type) ? 1.2 : random(0.3, 0.55)) * (roomEvent?.id === 'rapid' ? 0.72 : 1);
      burst(pos.x, pos.y, '#ff7a82', isBossType(type) ? 30 : 10, isBossType(type) ? 150 : 70);
    }
  }

  function updateEnemies(dt) {
    for (const enemy of enemies) {
      if (enemy.dead) {
        enemy.deathTimer = Math.max(0, (enemy.deathTimer || 0) - dt);
        continue;
      }
      enemy.spawnTime = Math.max(0, enemy.spawnTime - dt);
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      enemy.muzzle = Math.max(0, enemy.muzzle - dt);
      enemy.attackTimer -= dt;
      enemy.phase += dt;
      if (enemy.spawnTime > 0) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const d = Math.hypot(dx, dy) || 1;
      enemy.angle = Math.atan2(dy, dx);

      if (enemy.type === 'slime') {
        const hop = Math.max(0.25, Math.sin(enemy.phase * 5.5));
        enemy.x += dx / d * enemy.speed * hop * dt;
        enemy.y += dy / d * enemy.speed * hop * dt;
      } else if (enemy.type === 'bat') {
        const sway = Math.sin(enemy.phase * 7 + enemy.id * 10) * 0.75;
        enemy.x += (dx / d + -dy / d * sway) * enemy.speed * dt;
        enemy.y += (dy / d + dx / d * sway) * enemy.speed * dt;
      } else if (enemy.type === 'gunner') {
        const direction = d > 300 ? 1 : d < 190 ? -1 : 0;
        const strafe = Math.sin(enemy.phase * 1.8 + enemy.id * 8) * 0.5;
        enemy.x += (dx / d * direction + -dy / d * strafe) * enemy.speed * dt;
        enemy.y += (dy / d * direction + dx / d * strafe) * enemy.speed * dt;
        if (enemy.attackTimer <= 0 && d < 600) {
          fireEnemyBullet(enemy, enemy.angle, 220, enemy.damage);
          if (ROOMS[room - 1].doubleShot) {
            fireEnemyBullet(enemy, enemy.angle + 0.18, 220, enemy.damage * 0.7);
            fireEnemyBullet(enemy, enemy.angle - 0.18, 220, enemy.damage * 0.7);
          }
          enemy.attackTimer = random(1.45, 2.05);
        }
      } else if (enemy.type === 'charger') {
        enemy.chargeTimer -= dt;
        if (enemy.chargeState === 'idle') {
          enemy.x += dx / d * enemy.speed * 0.45 * dt;
          enemy.y += dy / d * enemy.speed * 0.45 * dt;
          if (enemy.chargeTimer <= 0 && d < 520) {
            enemy.chargeState = 'windup';
            enemy.chargeTime = 0.85;
            enemy.chargeX = dx / d;
            enemy.chargeY = dy / d;
          }
        } else if (enemy.chargeState === 'windup') {
          enemy.chargeTime -= dt;
          if (enemy.chargeTime <= 0) {
            enemy.chargeState = 'charge';
            enemy.chargeTime = 0.42;
            sound('dash');
          }
        } else {
          enemy.chargeTime -= dt;
          enemy.x += enemy.chargeX * 520 * dt;
          enemy.y += enemy.chargeY * 520 * dt;
          addParticle(enemy.x, enemy.y, '#ffb36b', 0.22, 4, random(-30, 30), random(-30, 30));
          if (enemy.chargeTime <= 0) {
            enemy.chargeState = 'idle';
            enemy.chargeTimer = random(2, 3.2);
          }
        }
      } else if (enemy.type === 'spitter') {
        const direction = d > 285 ? 1 : d < 185 ? -1 : 0;
        enemy.x += (dx / d * direction + -dy / d * 0.35) * enemy.speed * dt;
        enemy.y += (dy / d * direction + dx / d * 0.35) * enemy.speed * dt;
        if (enemy.attackTimer <= 0 && d < 560) {
          for (let i = -1; i <= 1; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.17, 195, enemy.damage, { poison: true, color: '#9ee86d' });
          enemy.attackTimer = random(1.9, 2.5);
        }
      } else if (enemy.type === 'summoner') {
        if (enemy.state === 'casting') {
          enemy.stateTimer -= dt;
          if (enemy.stateTimer <= 0) {
            for (let i = 0; i < 2; i++) {
              const angle = enemy.angle + (i ? 1 : -1) * 0.9;
              const minion = makeEnemy(i ? 'bat' : 'slime', clamp(enemy.x + Math.cos(angle) * 55, 35, W - 35), clamp(enemy.y + Math.sin(angle) * 55, 35, H - 35));
              enemies.push(minion);
              enemyTotal++;
              burst(minion.x, minion.y, '#c69aff', 10, 80);
            }
            enemy.state = 'idle';
            enemy.specialTimer = random(5.5, 7);
            toast('召唤师撕开了裂隙');
          }
        } else {
          const direction = d > 300 ? 1 : d < 210 ? -1 : 0;
          enemy.x += dx / d * enemy.speed * direction * dt;
          enemy.y += dy / d * enemy.speed * direction * dt;
          enemy.specialTimer -= dt;
          if (enemy.specialTimer <= 0 && enemies.length < 28) {
            enemy.state = 'casting';
            enemy.stateTimer = 0.9;
            burst(enemy.x, enemy.y, '#c69aff', 16, 100);
          }
        }
      } else if (enemy.type === 'assassin') {
        if (enemy.state === 'windup') {
          enemy.stateTimer -= dt;
          if (enemy.stateTimer <= 0) {
            enemy.x = enemy.targetX;
            enemy.y = enemy.targetY;
            enemy.state = 'dash';
            enemy.stateTimer = 0.28;
            enemy.chargeX = (player.x - enemy.x) / (Math.hypot(player.x - enemy.x, player.y - enemy.y) || 1);
            enemy.chargeY = (player.y - enemy.y) / (Math.hypot(player.x - enemy.x, player.y - enemy.y) || 1);
            burst(enemy.x, enemy.y, '#ff7aa8', 18, 150);
            sound('dash');
          }
        } else if (enemy.state === 'dash') {
          enemy.stateTimer -= dt;
          enemy.x += enemy.chargeX * 520 * dt;
          enemy.y += enemy.chargeY * 520 * dt;
          addParticle(enemy.x, enemy.y, '#ff7aa8', 0.2, 4, random(-25, 25), random(-25, 25));
          if (enemy.stateTimer <= 0) {
            enemy.state = 'idle';
            enemy.specialTimer = random(2.4, 3.4);
          }
        } else {
          enemy.x += (-dy / d * enemy.orbitDirection * 0.6 + dx / d * 0.25) * enemy.speed * dt;
          enemy.y += (dx / d * enemy.orbitDirection * 0.6 + dy / d * 0.25) * enemy.speed * dt;
          enemy.specialTimer -= dt;
          if (enemy.specialTimer <= 0 && d < 560) {
            const angle = enemy.angle + random(-0.45, 0.45);
            enemy.targetX = clamp(player.x - Math.cos(angle) * 105, 35, W - 35);
            enemy.targetY = clamp(player.y - Math.sin(angle) * 105, 35, H - 35);
            enemy.state = 'windup';
            enemy.stateTimer = 0.72;
          }
        }
      } else if (enemy.type === 'turret') {
        if (enemy.attackTimer <= 0 && d < 650) {
          const offset = enemy.phase * 0.6;
          for (let i = 0; i < 8; i++) fireEnemyBullet(enemy, offset + i * Math.PI / 4, 155, enemy.damage, { color: '#ffc36b' });
          enemy.attackTimer = random(2.2, 2.8);
          screenShake = Math.max(screenShake, 2);
        }
      } else if (enemy.type === 'orbiter') {
        const orbitAngle = enemy.phase * 1.55 * enemy.orbitDirection;
        const targetX = clamp(player.x + Math.cos(orbitAngle) * 225, 45, W - 45);
        const targetY = clamp(player.y + Math.sin(orbitAngle) * 180, 45, H - 45);
        const odx = targetX - enemy.x;
        const ody = targetY - enemy.y;
        const od = Math.hypot(odx, ody) || 1;
        enemy.x += odx / od * enemy.speed * dt;
        enemy.y += ody / od * enemy.speed * dt;
        if (enemy.attackTimer <= 0 && d < 620) {
          fireEnemyBullet(enemy, enemy.angle, 245, enemy.damage, { color: '#58e1d2' });
          fireEnemyBullet(enemy, enemy.angle + 0.12, 225, enemy.damage * 0.7, { color: '#58e1d2' });
          enemy.attackTimer = random(1.35, 1.8);
        }
      } else if (enemy.type === 'laserDrone') {
        const radial = d > 310 ? 1 : d < 220 ? -0.8 : 0;
        enemy.x += (dx / d * radial - dy / d * enemy.orbitDirection * 0.75) * enemy.speed * dt;
        enemy.y += (dy / d * radial + dx / d * enemy.orbitDirection * 0.75) * enemy.speed * dt;
        if (enemy.state === 'windup') {
          enemy.stateTimer -= dt;
          if (enemy.stateTimer <= 0) {
            for (let i = -1; i <= 1; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.07, 470, enemy.damage, { color: '#58e1d2' });
            enemy.state = 'idle';
            enemy.attackTimer = random(1.7, 2.3);
            enemy.muzzle = 0.12;
            sound('shoot', 'laser');
          }
        } else if (enemy.attackTimer <= 0 && d < 640) {
          enemy.state = 'windup';
          enemy.stateTimer = 0.62;
          burst(enemy.x, enemy.y, '#58e1d2', 8, 70);
        }
      } else if (enemy.type === 'sparkCrawler') {
        enemy.chargeTimer -= dt;
        if (enemy.chargeState === 'idle') {
          enemy.x += (dx / d + Math.sin(enemy.phase * 12) * 0.25) * enemy.speed * dt;
          enemy.y += (dy / d + Math.cos(enemy.phase * 10) * 0.25) * enemy.speed * dt;
          if (enemy.chargeTimer <= 0 && d < 470) {
            enemy.chargeState = 'windup';
            enemy.chargeTime = 0.42;
            enemy.chargeX = dx / d;
            enemy.chargeY = dy / d;
          }
        } else if (enemy.chargeState === 'windup') {
          enemy.chargeTime -= dt;
          if (enemy.chargeTime <= 0) {
            enemy.chargeState = 'charge';
            enemy.chargeTime = 0.34;
            sound('dash');
          }
        } else {
          enemy.chargeTime -= dt;
          enemy.x += enemy.chargeX * 640 * dt;
          enemy.y += enemy.chargeY * 640 * dt;
          addParticle(enemy.x, enemy.y, '#ffc36b', 0.2, 3, random(-25, 25), random(-25, 25));
          if (enemy.chargeTime <= 0) {
            enemy.chargeState = 'idle';
            enemy.chargeTimer = random(1.8, 2.7);
          }
        }
      } else if (enemy.type === 'phaseWraith') {
        enemy.specialTimer -= dt;
        if (enemy.state === 'teleport') {
          enemy.stateTimer -= dt;
          if (enemy.stateTimer <= 0) {
            enemy.x = enemy.targetX;
            enemy.y = enemy.targetY;
            enemy.state = 'idle';
            enemy.specialTimer = random(2.4, 3.4);
            enemy.attackTimer = 0.35;
            for (let i = 0; i < 7; i++) fireEnemyBullet(enemy, i * TAU / 7 + enemy.phase, 210, enemy.damage * 0.75, { color: '#c69aff' });
            burst(enemy.x, enemy.y, '#e2d8ff', 16, 130);
            sound('dash');
          }
        } else {
          enemy.x += -dy / d * enemy.orbitDirection * enemy.speed * 0.45 * dt;
          enemy.y += dx / d * enemy.orbitDirection * enemy.speed * 0.45 * dt;
          if (enemy.specialTimer <= 0) {
            const angle = random(0, TAU);
            enemy.targetX = clamp(player.x + Math.cos(angle) * random(150, 240), 40, W - 40);
            enemy.targetY = clamp(player.y + Math.sin(angle) * random(130, 210), 40, H - 40);
            enemy.state = 'teleport';
            enemy.stateTimer = 0.38;
          } else if (enemy.attackTimer <= 0 && d < 560) {
            for (let i = -1; i <= 1; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.16, 250, enemy.damage, { color: '#c69aff' });
            enemy.attackTimer = random(1.8, 2.4);
          }
        }
      } else if (enemy.type === 'hexMage') {
        const radial = d > 300 ? 0.7 : d < 190 ? -0.7 : 0;
        enemy.x += (dx / d * radial - dy / d * enemy.orbitDirection) * enemy.speed * dt;
        enemy.y += (dy / d * radial + dx / d * enemy.orbitDirection) * enemy.speed * dt;
        if (enemy.attackTimer <= 0 && d < 620) {
          for (let ring = 0; ring < 2; ring++) {
            for (let i = 0; i < 10; i++) {
              if ((i + ring) % 5 === 0) continue;
              fireEnemyBullet(enemy, i * TAU / 10 + enemy.phase * (ring ? -0.8 : 0.8) + ring * 0.18, 180 + ring * 35, enemy.damage * 0.72, { color: '#8fb7ff' });
            }
          }
          fireEnemyBullet(enemy, enemy.angle, 330, enemy.damage, { color: '#e2d8ff' });
          enemy.attackTimer = random(2.0, 2.6);
          sound('shoot', 'plasma');
        }
      } else if (enemy.type === 'sunFin') {
        if (enemy.state === 'leap') {
          enemy.stateTimer -= dt;
          enemy.trailTimer -= dt;
          enemy.x += enemy.chargeX * 450 * dt;
          enemy.y += enemy.chargeY * 450 * dt;
          if (enemy.trailTimer <= 0) {
            enemy.trailTimer = 0.13;
            hazards.push({ x: enemy.x, y: enemy.y, r: 24, timer: 0.38, max: 0.38, hit: false });
            addParticle(enemy.x, enemy.y, '#ffc36b', 0.3, 3, random(-20, 20), random(-20, 20));
          }
          if (enemy.stateTimer <= 0) {
            enemy.state = 'idle';
            enemy.chargeTimer = random(2.1, 3.0);
          }
        } else {
          enemy.chargeTimer -= dt;
          enemy.x += (dx / d * 0.55 - dy / d * Math.sin(enemy.phase * 3) * 0.35) * enemy.speed * dt;
          enemy.y += (dy / d * 0.55 + dx / d * Math.sin(enemy.phase * 3) * 0.35) * enemy.speed * dt;
          if (enemy.chargeTimer <= 0 && d < 540) {
            enemy.state = 'leap';
            enemy.stateTimer = 0.72;
            enemy.trailTimer = 0;
            enemy.chargeX = dx / d;
            enemy.chargeY = dy / d;
            sound('dash');
          }
        }
      } else if (enemy.type === 'cometImp') {
        enemy.specialTimer -= dt;
        if (enemy.state === 'dash') {
          enemy.stateTimer -= dt;
          enemy.x += enemy.chargeX * 720 * dt;
          enemy.y += enemy.chargeY * 720 * dt;
          addParticle(enemy.x, enemy.y, '#ff7aa8', 0.24, 4, random(-35, 35), random(-35, 35));
          if (enemy.stateTimer <= 0) {
            enemy.state = 'idle';
            enemy.specialTimer = random(2.0, 3.0);
            for (let i = 0; i < 6; i++) fireEnemyBullet(enemy, i * TAU / 6, 190, enemy.damage * 0.7, { color: '#ff7aa8' });
          }
        } else {
          enemy.x += (-dy / d * enemy.orbitDirection * 0.8 + dx / d * 0.25) * enemy.speed * dt;
          enemy.y += (dx / d * enemy.orbitDirection * 0.8 + dy / d * 0.25) * enemy.speed * dt;
          if (enemy.specialTimer <= 0 && d < 600) {
            enemy.state = 'dash';
            enemy.stateTimer = 0.46;
            enemy.chargeX = dx / d;
            enemy.chargeY = dy / d;
            sound('dash');
          }
        }
      } else if (isBossType(enemy.type)) {
        updateBoss(enemy, dt, dx, dy, d);
      }

      enemy.x = clamp(enemy.x, 25, W - 25);
      enemy.y = clamp(enemy.y, 27, H - 27);
      resolveObstacles(enemy);
      if (distance(player, enemy) < player.r + enemy.r * 0.82) hurtPlayer(enemy.damage, enemy.type);
    }
  }

  function spawnBossMinion(enemy, type, angle, distanceFromBoss = 90) {
    const minion = makeEnemy(type, clamp(enemy.x + Math.cos(angle) * distanceFromBoss, 35, W - 35), clamp(enemy.y + Math.sin(angle) * distanceFromBoss, 35, H - 35));
    enemies.push(minion);
    enemyTotal++;
    burst(minion.x, minion.y, minion.color, 14, 110);
    return minion;
  }

  function updateBoss(enemy, dt, dx, dy, d) {
    const enraged = enemy.hp < enemy.maxHp * 0.5;
    if (enraged && !enemy.wasEnraged) {
      enemy.wasEnraged = true;
      enemy.attackTimer = 0.65;
      burst(enemy.x, enemy.y, enemy.color, 42, 240);
      screenShake = Math.max(screenShake, 10);
      toast(`${ROOMS[room - 1].name}进入第二阶段`);
      addLog(`Boss 第二阶段：${ROOMS[room - 1].name}`);
    }
    if (enemy.type === 'boss') updatePrismGuardian(enemy, dt, dx, dy, d, enraged);
    else if (enemy.type === 'boss2') updateVoidPrism(enemy, dt, dx, dy, d, enraged);
    else updateSolarWatcher(enemy, dt, dx, dy, d, enraged);
  }

  function updatePrismGuardian(enemy, dt, dx, dy, d, enraged) {
    const radial = d > 280 ? 1 : d < 185 ? -0.7 : 0;
    const strafe = enemy.orbitDirection * 0.82;
    enemy.x += (dx / d * radial - dy / d * strafe) * enemy.speed * dt;
    enemy.y += (dy / d * radial + dx / d * strafe) * enemy.speed * dt;
    if (enemy.chargeState === 'windup') {
      enemy.chargeTime -= dt;
      if (enemy.chargeTime <= 0) {
        enemy.chargeState = 'charge';
        enemy.chargeTime = enraged ? 0.68 : 0.58;
        sound('boss');
      }
      return;
    }
    if (enemy.chargeState === 'charge') {
      enemy.chargeTime -= dt;
      enemy.x += enemy.chargeX * (enraged ? 760 : 660) * dt;
      enemy.y += enemy.chargeY * (enraged ? 760 : 660) * dt;
      addParticle(enemy.x, enemy.y, '#ff6e9d', 0.22, 5, random(-30, 30), random(-30, 30));
      if (enemy.chargeTime <= 0) {
        enemy.chargeState = 'idle';
        enemy.attackTimer = 0.7;
      }
      return;
    }
    enemy.attackTimer -= dt;
    if (enemy.attackTimer > 0) return;
    const pattern = enemy.attackIndex++ % 4;
    if (pattern === 0) {
      for (let i = -2; i <= 2; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.16, 360, 15, { color: '#ff7aa8' });
      for (let i = 0; i < 8; i++) fireEnemyBullet(enemy, enemy.phase + i * TAU / 8, 190, 11, { color: '#58e1d2' });
      toast('棱镜守卫：裁决扇形');
    } else if (pattern === 1) {
      enemy.chargeState = 'windup';
      enemy.chargeTime = enraged ? 0.62 : 0.82;
      enemy.chargeX = dx / d;
      enemy.chargeY = dy / d;
      enemy.attackTimer = 2.1;
      toast('棱镜守卫：盾击冲锋');
    } else if (pattern === 2) {
      for (let ring = 0; ring < 2; ring++) {
        const count = 18;
        for (let i = 0; i < count; i++) {
          if ((i + ring * 2) % 6 === 0) continue;
          fireEnemyBullet(enemy, i * TAU / count + enemy.phase * (ring ? -1 : 1) + ring * 0.12, 175 + ring * 35, 10, { color: '#ffc36b' });
        }
      }
      toast('棱镜守卫：裂隙棱镜');
    } else {
      spawnBossMinion(enemy, 'laserDrone', enemy.angle + 1.2, 105);
      spawnBossMinion(enemy, 'sparkCrawler', enemy.angle - 1.2, 105);
      for (let i = 0; i < 3; i++) hazards.push({ x: clamp(player.x + random(-130, 130), 65, W - 65), y: clamp(player.y + random(-110, 110), 65, H - 65), r: 52, timer: 1.05, max: 1.05, hit: false });
      toast('棱镜守卫：召唤护卫');
    }
    enemy.attackTimer = enraged ? 1.15 : 1.65;
    screenShake = Math.max(screenShake, 5);
    sound('boss');
  }

  function updateVoidPrism(enemy, dt, dx, dy, d, enraged) {
    const radial = d > 330 ? 0.8 : d < 230 ? -0.8 : 0;
    enemy.x += (dx / d * radial - dy / d * enemy.orbitDirection * 0.95) * enemy.speed * dt;
    enemy.y += (dy / d * radial + dx / d * enemy.orbitDirection * 0.95) * enemy.speed * dt;
    enemy.specialTimer -= dt;
    if (enemy.state === 'teleport') {
      enemy.stateTimer -= dt;
      if (enemy.stateTimer <= 0) {
        burst(enemy.x, enemy.y, '#c69aff', 28, 180);
        enemy.x = enemy.targetX;
        enemy.y = enemy.targetY;
        enemy.state = 'idle';
        enemy.specialTimer = enraged ? 2.2 : 3.2;
        enemy.attackTimer = 0.55;
        burst(enemy.x, enemy.y, '#e2d8ff', 32, 200);
        for (let i = 0; i < 12; i++) fireEnemyBullet(enemy, i * TAU / 12 + enemy.phase, 210, 11, { color: '#c69aff' });
        sound('dash');
      }
      return;
    }
    if (enemy.specialTimer <= 0) {
      const angle = random(0, TAU);
      enemy.targetX = clamp(player.x + Math.cos(angle) * random(210, 300), 70, W - 70);
      enemy.targetY = clamp(player.y + Math.sin(angle) * random(160, 240), 70, H - 70);
      enemy.state = 'teleport';
      enemy.stateTimer = enraged ? 0.42 : 0.62;
      toast('虚空棱镜：相位跃迁');
      return;
    }
    enemy.attackTimer -= dt;
    if (enemy.attackTimer > 0) return;
    const pattern = enemy.attackIndex++ % 4;
    if (pattern === 0) {
      const arms = enraged ? 4 : 3;
      for (let arm = 0; arm < arms; arm++) {
        for (let i = 0; i < 7; i++) fireEnemyBullet(enemy, enemy.phase * 1.8 + arm * TAU / arms + i * 0.16, 170 + i * 13, 9, { color: '#c69aff' });
      }
      toast('虚空棱镜：螺旋奇点');
    } else if (pattern === 1) {
      for (let i = 0; i < 6; i++) {
        const angle = i * TAU / 6 + enemy.phase * 0.3;
        hazards.push({ x: clamp(player.x + Math.cos(angle) * random(70, 210), 55, W - 55), y: clamp(player.y + Math.sin(angle) * random(60, 180), 55, H - 55), r: 46, timer: 1.25, max: 1.25, hit: false });
      }
      for (let i = -2; i <= 2; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.12, 330, 13, { color: '#ff7aa8' });
      toast('虚空棱镜：黑洞阵列');
    } else if (pattern === 2) {
      spawnBossMinion(enemy, 'phaseWraith', enemy.angle + 0.8, 110);
      spawnBossMinion(enemy, 'hexMage', enemy.angle - 0.8, 110);
      if (enraged) spawnBossMinion(enemy, 'phaseWraith', enemy.angle + Math.PI, 120);
      toast('虚空棱镜：镜像猎手');
    } else {
      for (let i = -4; i <= 4; i++) fireEnemyBullet(enemy, enemy.angle + i * 0.11, 390, 14, { color: '#e2d8ff' });
      for (let i = 0; i < 10; i++) fireEnemyBullet(enemy, i * TAU / 10 - enemy.phase, 155, 8, { color: '#58e1d2' });
      toast('虚空棱镜：终幕射线');
    }
    enemy.attackTimer = enraged ? 1.05 : 1.55;
    screenShake = Math.max(screenShake, 4);
    sound('boss');
  }

  function updateSolarWatcher(enemy, dt, dx, dy, d, enraged) {
    const radial = d > 320 ? 0.65 : d < 210 ? -0.45 : 0;
    enemy.x += (dx / d * radial - dy / d * 0.32) * enemy.speed * dt;
    enemy.y += (dy / d * radial + dx / d * 0.32) * enemy.speed * dt;
    if (enemy.chargeState === 'windup') {
      enemy.chargeTime -= dt;
      if (enemy.chargeTime <= 0) {
        enemy.chargeState = 'charge';
        enemy.chargeTime = enraged ? 0.82 : 0.72;
        enemy.trailTimer = 0;
        sound('boss');
      }
      return;
    }
    if (enemy.chargeState === 'charge') {
      enemy.chargeTime -= dt;
      enemy.trailTimer -= dt;
      enemy.x += enemy.chargeX * (enraged ? 840 : 740) * dt;
      enemy.y += enemy.chargeY * (enraged ? 840 : 740) * dt;
      if (enemy.trailTimer <= 0) {
        enemy.trailTimer = 0.11;
        hazards.push({ x: enemy.x, y: enemy.y, r: 34, timer: 0.42, max: 0.42, hit: false });
        burst(enemy.x, enemy.y, '#ffc36b', 4, 80);
      }
      if (enemy.chargeTime <= 0) {
        enemy.chargeState = 'idle';
        enemy.attackTimer = 0.75;
      }
      return;
    }
    enemy.attackTimer -= dt;
    if (enemy.attackTimer > 0) return;
    const pattern = enemy.attackIndex++ % 5;
    if (pattern === 0) {
      for (let ring = 0; ring < 2; ring++) {
        const count = 22;
        for (let i = 0; i < count; i++) {
          if ((i + ring * 3) % 7 < 2) continue;
          fireEnemyBullet(enemy, i * TAU / count + enemy.phase * (ring ? -0.8 : 0.8), 185 + ring * 35, 11, { color: ring ? '#ff9466' : '#ffc36b' });
        }
      }
      toast('星蚀守望者：日冕爆发');
    } else if (pattern === 1) {
      enemy.chargeState = 'windup';
      enemy.chargeTime = enraged ? 0.58 : 0.78;
      enemy.chargeX = dx / d;
      enemy.chargeY = dy / d;
      enemy.attackTimer = 2.2;
      toast('星蚀守望者：彗星冲撞');
    } else if (pattern === 2) {
      spawnBossMinion(enemy, 'sunFin', enemy.angle + 1.1, 125);
      spawnBossMinion(enemy, 'cometImp', enemy.angle - 1.1, 125);
      for (let i = 0; i < 14; i++) fireEnemyBullet(enemy, i * TAU / 14 + enemy.phase, 230, 10, { color: '#65e3b1' });
      toast('星蚀守望者：卫星阵列');
    } else if (pattern === 3) {
      for (let i = 0; i < 11; i++) {
        const angle = i * TAU / 11 + enemy.phase * 0.25;
        hazards.push({ x: clamp(player.x + Math.cos(angle) * random(60, 250), 50, W - 50), y: clamp(player.y + Math.sin(angle) * random(60, 210), 50, H - 50), r: 42, timer: 1.05 + i % 3 * 0.12, max: 1.3, hit: false });
      }
      toast('星蚀守望者：蚀日雨');
    } else {
      for (let fan = 0; fan < 3; fan++) {
        for (let i = -2; i <= 2; i++) fireEnemyBullet(enemy, enemy.phase * 0.7 + fan * TAU / 3 + i * 0.13, 310, 14, { color: '#ff7aa8' });
      }
      toast('星蚀守望者：三重日珥');
    }
    enemy.attackTimer = enraged ? 0.95 : 1.45;
    screenShake = Math.max(screenShake, 7);
    sound('boss');
  }

  function fireEnemyBullet(enemy, angle, speed, damage, options = {}) {
    enemy.muzzle = 0.08;
    enemyBullets.push({
      x: enemy.x + Math.cos(angle) * (enemy.r + 7),
      y: enemy.y + Math.sin(angle) * (enemy.r + 7),
      px: enemy.x, py: enemy.y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: isBossType(enemy.type) ? 5 : 4, damage, life: 4,
      color: options.color || (isBossType(enemy.type) ? enemy.color : '#ff9466'),
      poison: Boolean(options.poison), ownerType: enemy.type
    });
  }

  function updateBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      bullet.px = bullet.x;
      bullet.py = bullet.y;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.returning && !bullet.returned && bullet.life < 0.42) {
        const angle = Math.atan2(player.y - bullet.y, player.x - bullet.x);
        const speed = 720;
        bullet.vx = Math.cos(angle) * speed;
        bullet.vy = Math.sin(angle) * speed;
        bullet.returned = true;
        bullet.life = 1.4;
        bullet.color = '#b8f36b';
      }
      if (bullet.returned && distance(bullet, player) < 24) {
        bullets.splice(i, 1);
        continue;
      }
      if (bullet.life <= 0 || bullet.x < 15 || bullet.x > W - 15 || bullet.y < 15 || bullet.y > H - 15 || hitsObstacle(bullet, bullet.r)) {
        if (bullet.explosive) explode(bullet.x, bullet.y, bullet.explosive, bullet.damage * 0.65, 'player');
        addParticle(bullet.x, bullet.y, bullet.color || '#b8f36b', 0.16, 2, random(-20, 20), random(-20, 20));
        bullets.splice(i, 1);
        continue;
      }
      const prop = props.find((item) => !item.dead && distance(bullet, item) < bullet.r + item.r);
      if (prop) {
        damageProp(prop, bullet.damage);
        if (bullet.explosive) explode(bullet.x, bullet.y, bullet.explosive, bullet.damage * 0.65, 'player');
        bullets.splice(i, 1);
        continue;
      }
      for (const enemy of enemies) {
        if (enemy.dead || enemy.spawnTime > 0.2 || bullet.hitIds.has(enemy.id)) continue;
        if (distance(bullet, enemy) < bullet.r + enemy.r) {
          if (bullet.hitIds.size === 0) currentRunMetrics.shotsHit++;
          bullet.hitIds.add(enemy.id);
          damageEnemy(enemy, bullet.damage, bullet.critical, bullet.weaponId || 'projectile');
          if (bullet.explosive) {
            explode(bullet.x, bullet.y, bullet.explosive, bullet.damage * 0.65, 'player');
            bullets.splice(i, 1);
            break;
          }
          if (bullet.pierce > 0) bullet.pierce--;
          else { bullets.splice(i, 1); break; }
        }
      }
    }
  }

  function finishEnemyBullet(bullet) {
    addParticle(bullet.x, bullet.y, bullet.color, 0.15, 2, 0, 0);
    if (bullet.poison) clouds.push({ x: bullet.x, y: bullet.y, r: 38, timer: 2.6, max: 2.6, tick: 0 });
  }

  function updateEnemyBullets(dt) {
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const bullet = enemyBullets[i];
      bullet.px = bullet.x;
      bullet.py = bullet.y;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (bullet.life <= 0 || bullet.x < 10 || bullet.x > W - 10 || bullet.y < 10 || bullet.y > H - 10 || hitsObstacle(bullet, bullet.r)) {
        finishEnemyBullet(bullet);
        enemyBullets.splice(i, 1);
        continue;
      }
      const prop = props.find((item) => !item.dead && distance(bullet, item) < bullet.r + item.r);
      if (prop) {
        damageProp(prop, bullet.damage * 0.65);
        finishEnemyBullet(bullet);
        enemyBullets.splice(i, 1);
        continue;
      }
      if (distance(bullet, player) < bullet.r + player.r) {
        hurtPlayer(bullet.damage, bullet.ownerType || 'projectile');
        finishEnemyBullet(bullet);
        enemyBullets.splice(i, 1);
      }
    }
  }

  function damageEnemy(enemy, amount, critical = false, source = 'other') {
    if (enemy.dead) return;
    const applied = Math.max(0, Math.min(amount, enemy.hp));
    currentRunMetrics.damageDealt += applied;
    currentRunMetrics.damageByWeapon[source] = (currentRunMetrics.damageByWeapon[source] || 0) + applied;
    enemy.hp -= amount;
    enemy.hitFlash = 0.1;
    addDamageText(enemy.x + random(-8, 8), enemy.y - enemy.r - 6, Math.round(amount), critical ? '#ffe38a' : '#f2f8f2', critical);
    burst(enemy.x, enemy.y, critical ? '#ffe38a' : enemy.color, critical ? 7 : 3, critical ? 100 : 50);
    sound('hit');
    if (enemy.hp <= 0) killEnemy(enemy);
  }

  function killEnemy(enemy) {
    enemy.dead = true;
    kills++;
    currentRunMetrics.killsByType[enemy.type] = (currentRunMetrics.killsByType[enemy.type] || 0) + 1;
    const bounty = roomEvent?.id === 'bounty' ? 2 : 1;
    const bossKill = isBossType(enemy.type);
    score += (bossKill ? 2500 * chapter : Math.round(enemy.maxHp * 1.5)) * bounty;
    burst(enemy.x, enemy.y, enemy.color, bossKill ? 55 : 14, bossKill ? 250 : 115);
    screenShake = Math.max(screenShake, bossKill ? 12 : roomEvent?.id === 'volatile' ? 2 : 0);
    sound('kill');
    const coinCount = (bossKill ? 22 : Math.floor(random(1, 4)) + (roomEvent?.id === 'generous' ? 2 : 0));
    for (let i = 0; i < coinCount; i++) {
      drops.push({ type: 'coin', x: enemy.x + random(-24, 24), y: enemy.y + random(-24, 24), vx: random(-130, 130), vy: random(-130, 130), value: bounty, life: 45, phase: random(0, TAU) });
    }
    if (bossKill || Math.random() < (room === 1 ? 0.2 : 0.09)) {
      drops.push({ type: 'heal', x: enemy.x + 12, y: enemy.y, vx: random(-50, 50), vy: random(-50, 50), value: bossKill ? 30 : 12, life: 45, phase: random(0, TAU) });
    }
    if (player.lifesteal > 0 && player.hp < player.maxHp) {
      const healed = Math.min(Math.round(player.lifesteal), player.maxHp - player.hp);
      player.hp += healed;
      addDamageText(player.x, player.y - 25, `+${healed}`, '#8ee6a5');
      addParticle(player.x, player.y - 10, '#8ee6a5', 0.3, 3, 0, -25);
    }
    if (player.explosive > 0) explode(enemy.x, enemy.y, 70 + player.explosive * 22, player.damage * 0.45 * player.explosive, 'player');
    if (roomEvent?.id === 'volatile' && !isBossType(enemy.type) && explosionDepth < 3) explode(enemy.x, enemy.y, 72, 14, 'volatile');
    if (bossKill) {
      currentRunMetrics.bossesDefeated++;
      earnCoins(45 * chapter * bounty);
      enemy.deathTimer = 3.2;
      enemy.deathDuration = 3.2;
      dropWeapon(enemy.x - 42, enemy.y + 12, chapter === 1 ? 'rail' : chapter === 2 ? 'frost' : 'scythe', chapter === 3 ? 'gold' : 'blue');
      dropWeapon(enemy.x + 42, enemy.y + 12, chapter === 1 ? 'rocket' : chapter === 2 ? 'carbine' : 'chakram', chapter === 3 ? 'gold' : 'blue');
      toast('核心已碎裂 · 拾取战利品后进入传送门');
    }
  }

  function explode(x, y, radius, damage, source = 'barrel') {
    if (explosionDepth > 2) return;
    explosionDepth++;
    explosionWaves.push({ x, y, radius, maxRadius: radius, life: 0.45, maxLife: 0.45, color: source === 'player' ? '#ffc36b' : '#ff8a5c' });
    burst(x, y, '#ffb36b', 28, 220);
    addParticle(x, y, '#fff0b0', 0.22, radius * 0.5, 0, 0);
    if (source === 'barrel') screenShake = Math.max(screenShake, 9);
    else if (source === 'volatile') screenShake = Math.max(screenShake, 2);
    sound('explosion');
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const d = distance({ x, y }, enemy);
      if (d < radius + enemy.r) damageEnemy(enemy, damage * (1 - clamp(d / (radius + enemy.r), 0, 1) * 0.65), false, source === 'player' ? 'explosion' : source);
    }
    if (source === 'barrel' && explosionDepth === 1) {
      for (const prop of props) {
        if (!prop.dead && distance({ x, y }, prop) < radius + prop.r) damageProp(prop, damage * 1.4);
      }
    }
    if (source === 'barrel') {
      const d = distance({ x, y }, player);
      if (d < radius + player.r) hurtPlayer(damage * 0.7 * (1 - clamp(d / (radius + player.r), 0, 1) * 0.6));
    }
    explosionDepth--;
  }

  function damageProp(prop, amount) {
    if (prop.dead) return;
    prop.hp -= amount;
    prop.hitFlash = 0.12;
    addDamageText(prop.x, prop.y - prop.r - 5, Math.round(amount), '#f4e5c8');
    if (prop.hp > 0) return;
    prop.dead = true;
    score += 25;
    if (prop.type === 'crate') {
      burst(prop.x, prop.y, '#c9955e', 18, 120);
      sound('kill');
      for (let i = 0; i < Math.floor(random(2, 5)); i++) {
        drops.push({ type: 'coin', x: prop.x, y: prop.y, vx: random(-90, 90), vy: random(-90, 90), value: 1, life: 35, phase: random(0, TAU) });
      }
      if (Math.random() < 0.22) drops.push({ type: 'heal', x: prop.x, y: prop.y, vx: 0, vy: -30, value: 10, life: 35, phase: 0 });
      if (Math.random() < 0.3) dropWeapon(prop.x + 12, prop.y - 8);
    } else if (prop.type === 'barrel') {
      explode(prop.x, prop.y, 105, 34, 'barrel');
    } else {
      burst(prop.x, prop.y, '#9ee85d', 22, 130);
      clouds.push({ x: prop.x, y: prop.y, r: 78, timer: 5.5, max: 5.5, tick: 0 });
      sound('dash');
    }
  }

  function hurtPlayer(amount, source = 'unknown') {
    if (!Number.isFinite(amount) || player.invuln > 0 || state !== 'playing') return;
    const damage = Math.max(1, Math.round(amount - player.armor));
    currentRunMetrics.damageTaken += damage;
    currentRunMetrics.lastDamageSource = source;
    player.hp = clamp(player.hp - damage, 0, player.maxHp);
    player.invuln = 0.72;
    damageFlash = 0.65;
    screenShake = 10;
    addDamageText(player.x, player.y - 27, `-${damage}`, '#ff6377');
    burst(player.x, player.y, '#ff6377', 12, 130);
    sound('hurt');
    if (player.hp <= 0) endRun(false);
  }

  function updateDrops(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.life -= dt;
      drop.pickupDelay = Math.max(0, (drop.pickupDelay || 0) - dt);
      drop.phase += dt * 4;
      drop.vx *= Math.pow(0.08, dt);
      drop.vy *= Math.pow(0.08, dt);
      const d = distance(drop, player);
      drop.nearPlayer = drop.type === 'weapon' && drop.pickupDelay <= 0 && d < 72;
      if (drop.type !== 'weapon' && drop.pickupDelay <= 0 && d < player.magnet) {
        const pull = (1 - d / player.magnet) * 650 + 100;
        drop.x += (player.x - drop.x) / d * pull * dt;
        drop.y += (player.y - drop.y) / d * pull * dt;
      }
      if (drop.type !== 'weapon' && drop.pickupDelay <= 0 && d < 24) {
        if (drop.type === 'coin') {
          earnCoins(drop.value);
          score += drop.value * 15;
        } else if (drop.type === 'weapon') {
          equipWeapon(drop.weaponId);
        } else {
          player.hp = Math.min(player.maxHp, player.hp + drop.value);
          addDamageText(player.x, player.y - 27, `+${drop.value}`, '#8ee6a5');
        }
        addParticle(drop.x, drop.y, drop.type === 'coin' ? '#ffc36b' : drop.type === 'weapon' ? '#58e1d2' : '#8ee6a5', 0.25, 3, 0, -30);
        sound('pickup');
        drops.splice(i, 1);
        continue;
      }
      if (drop.life <= 0) drops.splice(i, 1);
    }
  }

  function equipWeapon(weaponId, quality = 'common') {
    const weapon = WEAPONS[weaponId];
    if (!weapon) return;
    player.weaponQualities ||= ['common', 'common'];
    const existing = player.weapons.indexOf(weaponId);
    if (existing >= 0) {
      if (rarityIndex(quality) > rarityIndex(player.weaponQualities[existing])) {
        player.weaponQualities[existing] = quality;
        player.currentWeapon = existing;
        toast(`${weapon.name} 已提升为${rarityInfo(quality).name}品质`);
      } else {
        earnCoins(8 + rarityIndex(quality) * 5);
        score += 120;
        toast(`重复武器已转化为余烬 · ${weapon.name}`);
      }
      updateUI();
      return;
    }
    let slot;
    let replaced = false;
    if (player.weapons.length < 2) {
      player.weapons.push(weaponId);
      player.weaponQualities.push(quality);
      slot = player.weapons.length - 1;
    } else {
      slot = player.currentWeapon;
      replaced = true;
      dropWeapon(player.x + Math.cos(player.angle + Math.PI / 2) * 58, player.y + Math.sin(player.angle + Math.PI / 2) * 58, player.weapons[slot], player.weaponQualities[slot]);
      player.weapons[slot] = weaponId;
      player.weaponQualities[slot] = quality;
    }
    player.currentWeapon = slot;
    player.switchTimer = 1.5;
    player.switchPose = 0.28;
    player.fireTimer = 0.1;
    player.charging = false;
    player.chargeTimer = 0;
    player.burstQueue = [];
    toast(`${replaced ? '已替换' : '拾取'} · ${rarityInfo(quality).name} ${weapon.name}`);
    addLog(`武器更新：${rarityInfo(quality).name} ${weapon.name}`);
    updateUI();
  }

  function findNearestWeaponDrop() {
    let nearest = null;
    let nearestDistance = 72;
    for (const drop of drops) {
      if (drop.type !== 'weapon' || drop.pickupDelay > 0) continue;
      const d = distance(drop, player);
      if (d < nearestDistance) { nearest = drop; nearestDistance = d; }
    }
    return nearest;
  }

  function getInteractionTarget() {
    if (state !== 'playing') return null;
    const drop = findNearestWeaponDrop();
    const exitDistance = exitOpen ? Math.hypot(player.x - exitPos.x, player.y - exitPos.y) : Infinity;
    const dropDistance = drop ? distance(player, drop) : Infinity;
    if (exitOpen && exitDistance < 50) return { kind: 'exit', label: roomType === 'boss' ? '收束核心 · 完成章节' : '进入传送门' };
    if (drop && dropDistance <= exitDistance + 12) return { kind: 'weapon', label: `拾取 · ${rarityInfo(drop.quality).name} ${WEAPONS[drop.weaponId]?.name || '武器'}`, drop };
    if (exitOpen && exitDistance < 62) return { kind: 'exit', label: roomType === 'boss' ? '收束核心 · 完成章节' : '进入传送门' };
    if (SPECIAL_ROOM_TYPES.has(roomType)) {
      const station = findNearestSpecialStation();
      if (station) {
        const labels = { shop: '与旅行商人交易', lottery: '使用超级抽奖机', wheel: '转动幸运大转盘', blackmarket: '与黑商交易', forge: '使用熔星熔炉重铸' };
        return { kind: 'special', label: labels[station.type], station };
      }
    }
    if (!interactionUsed && (roomType === 'treasure' || roomType === 'rest') && Math.hypot(player.x - W / 2, player.y - 185) < 62) {
      return { kind: 'object', label: roomType === 'treasure' ? '打开古老宝箱' : '在篝火旁休息' };
    }
    return null;
  }

  function openTreasureChest() {
    score += 250;
    const coinCount = 10 + Math.floor(random(0, 5));
    for (let i = 0; i < coinCount; i++) {
      const angle = random(-Math.PI * 0.85, -Math.PI * 0.15);
      drops.push({ type: 'coin', x: W / 2 + random(-12, 12), y: 175, vx: Math.cos(angle) * random(90, 190), vy: Math.sin(angle) * random(90, 190) - 40, value: 1, life: 45, phase: random(0, TAU), pickupDelay: 0.35 });
    }
    const rewards = [`${coinCount} 余烬`];
    if (Math.random() < 0.55) {
      dropWeapon(W / 2 + random(-34, 34), 172, choice(RANDOM_WEAPON_IDS), randomWeaponRarity('green'));
      rewards.push('武器');
    }
    if (Math.random() < 0.4) {
      drops.push({ type: 'heal', x: W / 2 + random(-28, 28), y: 172, vx: random(-70, 70), vy: -150, value: 18, life: 45, phase: 0, pickupDelay: 0.35 });
      rewards.push('治疗');
    }
    const pool = (endless ? ALL_UPGRADES : UPGRADES).filter((upgrade) => (upgradeLevels[upgrade.id] || 0) < upgrade.max);
    const upgrade = choice(pool.length ? pool : UPGRADES);
    grantUpgrade(upgrade);
    rewards.push(upgrade.name);
    burst(W / 2, 175, '#ffc36b', 48, 230);
    addDamageText(W / 2, 132, rewards.join(' · '), '#ffe38a', true);
    addLog(`宝箱奖励：${rewards.join('、')}`);
    toast(`宝箱开启 · ${rewards.join(' · ')}`);
    sound('upgrade');
  }

  function tryInteract() {
    const target = getInteractionTarget();
    if (!target) return;
    if (target.kind === 'weapon') {
      drops.splice(drops.indexOf(target.drop), 1);
      equipWeapon(target.drop.weaponId, target.drop.quality);
    } else if (target.kind === 'exit') {
      interactionUsed = true;
      if (roomType === 'boss') completeChapter();
      else finishRoom();
    } else if (target.kind === 'special') {
      usedStations.add(target.station.key);
      if (target.station.type === 'shop') openShop();
      else openSpecial(target.station.type, target.station.key);
    } else if (target.kind === 'object') {
      interactionUsed = true;
      if (roomType === 'rest') {
        const healed = Math.min(35, player.maxHp - player.hp);
        player.hp += healed;
        addDamageText(player.x, player.y - 28, `+${Math.round(healed)}`, '#8ee6a5');
      } else {
        openTreasureChest();
      }
      burst(W / 2, 185, ROOMS[room - 1].accent, 35, 180);
      sound('upgrade');
      setExitPosition();
      openExit();
      if (roomType === 'rest') toast('篝火已熄灭 · 传送门开启');
    }
    updateInteractPrompt();
    updateUI();
  }

  function updateInteractPrompt() {
    const target = getInteractionTarget();
    $('interactPrompt').classList.toggle('hidden', !target);
    $('touchInteract').classList.toggle('show', Boolean(target));
    if (target) $('interactWeaponName').textContent = target.label;
  }

  function dropWeapon(x, y, weaponId = choice(RANDOM_WEAPON_IDS), quality = null) {
    quality ||= randomWeaponRarity('common');
    drops.push({ type: 'weapon', weaponId, quality, x: clamp(x, 35, W - 35), y: clamp(y, 35, H - 35), vx: random(-150, 150), vy: random(-150, 150), pickupDelay: 1.1, life: 60, phase: random(0, TAU) });
  }

  function addParticle(x, y, color, life = 0.4, size = 3, vx = 0, vy = 0) {
    if (particles.length > 450) return;
    particles.push({ x, y, color, life, maxLife: life, size, vx, vy });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = random(0, TAU);
      const velocity = random(speed * 0.25, speed);
      addParticle(x, y, color, random(0.18, 0.55), random(2, 6), Math.cos(angle) * velocity, Math.sin(angle) * velocity);
    }
  }

  function updateParticles(dt) {
    for (let i = explosionWaves.length - 1; i >= 0; i--) {
      const wave = explosionWaves[i];
      wave.life -= dt;
      wave.radius = wave.maxRadius * (1 - Math.pow(clamp(wave.life / wave.maxLife, 0, 1), 2));
      if (wave.life <= 0) explosionWaves.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.12, dt);
      p.vy *= Math.pow(0.12, dt);
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function addDamageText(x, y, text, color, critical = false) {
    damageTexts.push({ x, y, text, color, life: 0.7, maxLife: 0.7, critical });
  }

  function updateDamageTexts(dt) {
    for (let i = damageTexts.length - 1; i >= 0; i--) {
      const text = damageTexts[i];
      text.life -= dt;
      text.y -= 32 * dt;
      if (text.life <= 0) damageTexts.splice(i, 1);
    }
  }

  function updateHazards(dt) {
    if ((roomType !== 'trap' && roomType !== 'boss') || spawnQueue.length) return;
    if (roomType === 'trap') {
      hazardTimer -= dt;
      if (hazardTimer <= 0 && hazards.length < 3) {
        const angle = random(0, TAU);
        const radius = random(90, 240);
        hazards.push({ x: clamp(player.x + Math.cos(angle) * radius, 70, W - 70), y: clamp(player.y + Math.sin(angle) * radius, 70, H - 70), r: 64, timer: 1.25, max: 1.25, hit: false });
        hazardTimer = random(3.3, 4.4);
      }
    }
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hazard = hazards[i];
      hazard.timer -= dt;
      if (hazard.timer <= 0 && !hazard.hit) {
        hazard.hit = true;
        burst(hazard.x, hazard.y, '#ff756c', 30, 220);
        screenShake = 8;
        sound('boss');
        if (distance(player, hazard) < hazard.r + player.r) hurtPlayer(22);
      }
      if (hazard.timer < -0.45) hazards.splice(i, 1);
    }
  }

  function updateProps(dt) {
    for (const prop of props) prop.hitFlash = Math.max(0, prop.hitFlash - dt);
    props = props.filter((prop) => !prop.dead);
  }

  function updateClouds(dt) {
    for (let i = clouds.length - 1; i >= 0; i--) {
      const cloud = clouds[i];
      cloud.timer -= dt;
      cloud.tick -= dt;
      if (cloud.tick <= 0) {
        cloud.tick = 0.55;
        if (distance(player, cloud) < cloud.r + player.r) hurtPlayer(5);
        for (const enemy of enemies) {
          if (!enemy.dead && distance(enemy, cloud) < cloud.r + enemy.r) damageEnemy(enemy, 3, false);
        }
      }
      if (cloud.timer <= 0) clouds.splice(i, 1);
    }
  }

  function updateRoomEvent(dt) {
    if (roomEvent?.id !== 'healing' || !COMBAT_ROOM_TYPES.has(roomType) || roomCleared) return;
    eventTimer -= dt;
    if (eventTimer <= 0) {
      eventTimer = random(5, 7);
      drops.push({ type: 'heal', x: random(80, W - 80), y: random(90, H - 90), vx: 0, vy: -20, value: 10, life: 35, phase: 0 });
      toast('治愈孢子成熟了');
    }
  }

  function hitsObstacle(entity, radius) {
    return obstacles.some((o) => Math.hypot(o.x - entity.x, o.y - entity.y) < o.r * 0.78 + radius);
  }

  function resolveObstacles(entity) {
    const solids = obstacles.concat(props.filter((prop) => !prop.dead));
    for (const obstacle of solids) {
      const dx = entity.x - obstacle.x;
      const dy = entity.y - obstacle.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const minDistance = obstacle.r * 0.78 + entity.r;
      if (d < minDistance) {
        entity.x = obstacle.x + dx / d * minDistance;
        entity.y = obstacle.y + dy / d * minDistance;
      }
    }
  }

  function openExit() {
    if (roomCleared) return;
    roomCleared = true;
    exitOpen = true;
    currentRunMetrics.roomsCleared++;
    score += 450 + wave * 50 + (roomType === 'elite' ? 250 : 0);
    sound('clear');
    if (roomType === 'boss') {
      setExitPosition();
      toast('Boss 正在退场 · 先拾取战利品，再进入传送门');
      $('gameStatus').textContent = '核心已碎裂 · 自由拾取 · 前往传送门';
      addLog('Boss 核心碎裂，传送门已开启');
      updateUI();
      return;
    }
    toast('传送门已开启 · 前往发光出口');
    $('gameStatus').textContent = COMBAT_ROOM_TYPES.has(roomType) ? '房间已肃清 · 进入传送门' : '房间事件已完成 · 进入传送门';
    const clearMessage = COMBAT_ROOM_TYPES.has(roomType) ? `${ROOMS[room - 1].label}已肃清` : `${ROOMS[room - 1].label}事件已完成`;
    addLog(`${clearMessage}，传送门开启`);
    if (COMBAT_ROOM_TYPES.has(roomType) && roomType !== 'boss' && room % 2 === 0) {
      let x = W / 2;
      let y = H / 2;
      for (let i = 0; i < 30; i++) {
        x = random(90, W - 90);
        y = random(100, H - 100);
        if (Math.hypot(x - exitPos.x, y - exitPos.y) > 190 && Math.hypot(x - player.x, y - player.y) > 120) break;
      }
      dropWeapon(x, y);
    }
    updateUI();
  }

  function findNearestSpecialStation() {
    let nearest = null;
    let nearestDistance = 76;
    for (const station of getSpecialStations()) {
      if (usedStations.has(station.key)) continue;
      const d = Math.hypot(player.x - station.x, player.y - station.y);
      if (d < nearestDistance) { nearest = station; nearestDistance = d; }
    }
    return nearest;
  }

  function updateInteractions() {
    updateInteractPrompt();
  }

  function openSpecial(type, key) {
    state = 'special';
    activeSpecial = { type, key, result: null, purchased: false, spins: 0, spinning: false, purchasedOffers: new Set() };
    mouse.down = false;
    touch.firing = false;
    const titles = {
      lottery: ['SUPER LOTTERY', '超级抽奖机', '最多抽取三次，后续抽取消耗更多余烬。'],
      wheel: ['LUCKY WHEEL', '幸运大转盘', '首次免费，之后可消耗余烬再抽，最多三次。'],
      blackmarket: ['BLACK MARKET', '黑商', '“强大的东西，总要付出一点代价。”'],
      forge: ['STAR FORGE', '熔星重铸', '投入当前武器，随机换取另一把武器。品质越高，高品质概率越高。']
    };
    $('specialEyebrow').textContent = titles[type][0];
    $('specialTitle').textContent = titles[type][1];
    $('specialSubtitle').textContent = titles[type][2];
    $('specialScreen').classList.remove('hidden');
    $('gameStatus').textContent = '特殊玩法中 · 谨慎选择';
    renderSpecial();
    sound('pickup');
  }

  function renderSpecial() {
    $('specialCoins').textContent = coins;
    const body = $('specialBody');
    body.innerHTML = '';
    $('leaveSpecialBtn').disabled = false;
    $('leaveSpecialBtn').textContent = roomType === 'carnival' ? '返回集会' : '领取并离开';
    if (activeSpecial.type === 'lottery') {
      const symbols = ['◆', '✦', '†', '♥', '≋', '✹', '◉', '➶', '◈', '↑'];
      const strip = symbols.concat(symbols).map((symbol) => `<span class="reel-symbol">${symbol}</span>`).join('');
      body.innerHTML = `<div class="slot-machine" id="slotMachine"><div class="machine-marquee">SUPER LUCKY</div><div class="slot-reels">${[0, 1, 2].map(() => `<div class="slot-reel"><div class="reel-strip">${strip}</div></div>`).join('')}<div class="payline"></div></div><div class="machine-lights"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="slot-lever"><i></i></div><div class="machine-coin">BET 10</div></div><button class="primary-button" id="spinLotteryBtn">抽奖</button><div class="special-result" id="specialResult"></div>`;
      $('spinLotteryBtn').addEventListener('click', spinLottery);
    } else if (activeSpecial.type === 'wheel') {
      body.innerHTML = `<div class="wheel-stage" id="wheelStage"><div class="wheel-pointer"></div><div class="lucky-wheel" id="luckyWheel">${['◆','✦','†','♥','≋','✹'].map((icon, index) => `<span class="wheel-segment" style="transform:translate(-50%,-50%) rotate(${index * 60}deg) translateY(calc(var(--wheel-radius, 52px) * -1)) rotate(${-index * 60}deg)">${icon}</span>`).join('')}<div class="wheel-hub">✦</div></div></div><button class="primary-button" id="spinWheelBtn">转动</button><div class="special-result" id="specialResult"></div>`;
      $('spinWheelBtn').addEventListener('click', spinWheel);
    } else if (activeSpecial.type === 'forge') {
      const slot = player.currentWeapon;
      const weaponId = player.weapons[slot];
      const quality = getWeaponRarity(slot);
      const odds = REFORGE_ODDS[rarityIndex(quality)];
      body.innerHTML = `<div class="forge-panel"><div class="forge-weapon"><canvas id="forgePreview" width="180" height="72"></canvas><div><small>投入武器 · ${rarityInfo(quality).name}</small><h3>${WEAPONS[weaponId].name}</h3><p>品质加成 ×${rarityInfo(quality).mult.toFixed(2)}</p></div></div><div class="forge-odds">${RARITIES.map((rarity, index) => `<span style="--odds-color:${rarity.color}"><i></i>${rarity.name} ${odds[index]}%</span>`).join('')}</div><p class="forge-warning">纯随机重铸 · 没有同级保底 · 不会获得投入的同一把武器</p><button class="primary-button" id="reforgeBtn">确认重铸</button><div class="special-result" id="specialResult"></div></div>`;
      const preview = $('forgePreview').getContext('2d');
      preview.imageSmoothingEnabled = false;
      drawWeaponTexture(preview, weaponId, 90, 36, 1.05, -0.08);
      $('reforgeBtn').addEventListener('click', reforgeWeapon);
    } else {
      const offers = [
        { icon: '†', name: '血色武器', desc: '失去 20 HP，随机获得一把武器并提升 8% 伤害。', cost: '20 HP' },
        { icon: '♥', name: '命匣交易', desc: '支付 30 余烬，最大生命提升 20 并恢复 20 HP。', cost: '30 ◆' },
        { icon: '✦', name: '诅咒模块', desc: '失去 15 HP，立即获得一项随机强化。', cost: '15 HP' }
      ];
      body.innerHTML = `<div class="special-offers">${offers.map((offer, index) => `<button class="special-offer" data-black-offer="${index}"><div class="offer-icon">${offer.icon}</div><h3>${offer.name}</h3><p>${offer.desc}</p><span class="offer-cost">${offer.cost}</span></button>`).join('')}</div><div class="special-result" id="specialResult"></div>`;
      body.querySelectorAll('[data-black-offer]').forEach((button) => {
        const index = Number(button.dataset.blackOffer);
        button.disabled = activeSpecial.purchasedOffers.has(index) || (index === 0 && player.hp <= 20) || (index === 1 && coins < 30) || (index === 2 && player.hp <= 15);
        button.addEventListener('click', () => buyBlackOffer(index));
      });
    }
    updateSpecialSpinButton();
  }

  function specialSpinCost(type) {
    const costs = type === 'wheel' ? [0, 15, 25] : [10, 15, 20];
    return costs[Math.min(2, activeSpecial?.spins || 0)];
  }

  function updateSpecialSpinButton() {
    if (!activeSpecial) return;
    const button = $(activeSpecial.type === 'lottery' ? 'spinLotteryBtn' : activeSpecial.type === 'wheel' ? 'spinWheelBtn' : '');
    if (!button) return;
    const spins = activeSpecial.spins || 0;
    const cost = specialSpinCost(activeSpecial.type);
    button.disabled = activeSpecial.spinning || spins >= 3 || coins < cost;
    button.textContent = spins >= 3 ? '抽取次数已用完' : activeSpecial.spinning ? '抽取中…' : `${activeSpecial.type === 'wheel' ? '转动' : '抽奖'} · ${cost === 0 ? '免费' : `${cost} 余烬`} (${spins + 1}/3)`;
  }

  function rollSpecialReward(lucky = false) {
    const roll = Math.random();
    if (roll < 0.3) {
      const weaponId = choice(RANDOM_WEAPON_IDS);
      const quality = Math.random() < 0.12 ? 'blue' : Math.random() < 0.35 ? 'green' : 'common';
      return { kind: 'weapon', weaponId, quality, text: `获得${rarityInfo(quality).name}武器 · ${WEAPONS[weaponId].name}` };
    }
    if (roll < 0.58) {
      const pool = (endless ? ALL_UPGRADES : UPGRADES).filter((upgrade) => (upgradeLevels[upgrade.id] || 0) < upgrade.max);
      const upgrade = choice(pool.length ? pool : UPGRADES);
      return { kind: 'upgrade', upgrade, text: `获得强化 · ${upgrade.name}` };
    }
    if (roll < 0.78) return { kind: 'heal', value: lucky ? 38 : 28, text: `恢复 ${lucky ? 38 : 28} HP` };
    if (roll < 0.92) return { kind: 'coins', value: lucky ? 30 : 20, text: `获得 ${lucky ? 30 : 20} 余烬` };
    return { kind: 'damage', value: lucky ? 1.18 : 1.12, text: `全武器伤害提升 ${lucky ? 18 : 12}%` };
  }

  function applySpecialReward(reward) {
    if (reward.kind === 'weapon') equipWeapon(reward.weaponId, reward.quality || 'common');
    else if (reward.kind === 'upgrade') {
      grantUpgrade(reward.upgrade);
    } else if (reward.kind === 'heal') {
      player.hp = Math.min(player.maxHp, player.hp + reward.value);
    } else if (reward.kind === 'coins') earnCoins(reward.value);
    else if (reward.kind === 'damage') player.damage *= reward.value;
    activeSpecial.result = reward.text;
    $('specialCoins').textContent = coins;
    $('specialResult').textContent = reward.text;
    sound('upgrade');
    burst(player.x, player.y, '#ffc36b', 24, 150);
    updateUI();
  }

  function spinLottery() {
    if (!activeSpecial || activeSpecial.type !== 'lottery' || activeSpecial.spinning || activeSpecial.spins >= 3) return;
    const cost = specialSpinCost('lottery');
    if (coins < cost) return;
    spendCoins(cost);
    activeSpecial.spins++;
    activeSpecial.spinning = true;
    const token = ++specialSpinToken;
    const reward = rollSpecialReward(false);
    const symbols = ['◆', '✦', '†', '♥', '≋', '✹', '◉', '➶', '◈', '↑'];
    const icon = reward.kind === 'weapon' ? WEAPONS[reward.weaponId].icon : reward.kind === 'upgrade' ? reward.upgrade.icon : reward.kind === 'heal' ? '♥' : reward.kind === 'coins' ? '◆' : '†';
    const targetIndex = Math.max(0, symbols.indexOf(icon));
    const targets = [Math.floor(Math.random() * symbols.length), targetIndex, Math.floor(Math.random() * symbols.length)];
    const reels = [...document.querySelectorAll('.slot-reel')];
    const machine = $('slotMachine');
    machine.classList.remove('jackpot');
    reels.forEach((reel) => {
      reel.classList.remove('spinning', 'stop');
      reel.querySelector('.reel-strip').style.transform = 'translateY(0)';
    });
    void machine.offsetWidth;
    machine.classList.add('spinning');
    reels.forEach((reel) => reel.classList.add('spinning'));
    updateSpecialSpinButton();
    $('leaveSpecialBtn').disabled = true;
    $('specialCoins').textContent = coins;
    [850, 1200, 1550].forEach((delay, index) => {
      setTimeout(() => {
        if (token !== specialSpinToken || state !== 'special') return;
        const reel = reels[index];
        const height = parseFloat(getComputedStyle(reel).getPropertyValue('--reel-height')) || 82;
        reel.classList.remove('spinning');
        reel.classList.add('stop');
        reel.querySelector('.reel-strip').style.transform = `translateY(-${targets[index] * height}px)`;
        sound('hit');
      }, delay);
    });
    setTimeout(() => {
      if (token !== specialSpinToken || state !== 'special') return;
      machine.classList.remove('spinning');
      machine.classList.add('jackpot');
      applySpecialReward(reward);
      activeSpecial.spinning = false;
      updateSpecialSpinButton();
      $('leaveSpecialBtn').disabled = false;
    }, 1850);
  }

  function spinWheel() {
    if (!activeSpecial || activeSpecial.type !== 'wheel' || activeSpecial.spinning || activeSpecial.spins >= 3) return;
    const cost = specialSpinCost('wheel');
    if (coins < cost) return;
    if (cost > 0) spendCoins(cost);
    activeSpecial.spins++;
    activeSpecial.spinning = true;
    const token = ++specialSpinToken;
    const reward = rollSpecialReward(true);
    const segment = Math.floor(Math.random() * 6);
    const stage = $('wheelStage');
    const wheel = $('luckyWheel');
    wheel.classList.remove('landed');
    wheel.style.transition = 'none';
    wheel.style.transform = 'rotate(0deg)';
    void wheel.offsetWidth;
    wheel.style.transition = '';
    stage.classList.add('spinning');
    wheel.style.transform = `rotate(${1440 - segment * 60}deg)`;
    updateSpecialSpinButton();
    $('leaveSpecialBtn').disabled = true;
    $('specialCoins').textContent = coins;
    setTimeout(() => {
      if (token !== specialSpinToken || state !== 'special') return;
      stage.classList.remove('spinning');
      wheel.classList.add('landed');
      applySpecialReward(reward);
      activeSpecial.spinning = false;
      updateSpecialSpinButton();
      $('leaveSpecialBtn').disabled = false;
    }, 1600);
  }

  function reforgeWeapon() {
    if (!activeSpecial || activeSpecial.type !== 'forge' || activeSpecial.purchased) return;
    const slot = player.currentWeapon;
    const investedId = player.weapons[slot];
    const inputQuality = getWeaponRarity(slot);
    const pool = RANDOM_WEAPON_IDS.filter((id) => id !== investedId);
    const weaponId = choice(pool);
    const quality = randomWeaponRarity(inputQuality);
    player.weapons[slot] = weaponId;
    player.weaponQualities[slot] = quality;
    player.fireTimer = 0.25;
    player.charging = false;
    player.chargeTimer = 0;
    player.burstQueue = [];
    activeSpecial.purchased = true;
    activeSpecial.result = `${rarityInfo(inputQuality).name} ${WEAPONS[investedId].name} → ${rarityInfo(quality).name} ${WEAPONS[weaponId].name}`;
    $('specialResult').textContent = activeSpecial.result;
    $('reforgeBtn').disabled = true;
    $('reforgeBtn').textContent = '重铸完成';
    $('forgePreview')?.getContext('2d').clearRect(0, 0, 180, 72);
    const preview = $('forgePreview')?.getContext('2d');
    if (preview) {
      preview.imageSmoothingEnabled = false;
      drawWeaponTexture(preview, weaponId, 90, 36, 1.05, -0.08);
    }
    addLog(`熔星重铸：${WEAPONS[investedId].name} → ${rarityInfo(quality).name} ${WEAPONS[weaponId].name}`);
    toast(activeSpecial.result);
    burst(player.x, player.y, rarityInfo(quality).color, 36, 190);
    sound('upgrade');
    updateUI();
  }

  function buyBlackOffer(index) {
    if (!activeSpecial || activeSpecial.type !== 'blackmarket' || activeSpecial.purchasedOffers.has(index)) return;
    if (index === 0 && player.hp <= 20) return;
    if (index === 1 && coins < 30) return;
    if (index === 2 && player.hp <= 15) return;
    activeSpecial.purchasedOffers.add(index);
    if (index === 0) {
      player.hp -= 20;
      player.damage *= 1.08;
      const weaponId = choice(RANDOM_WEAPON_IDS);
      const quality = Math.random() < 0.25 ? 'blue' : Math.random() < 0.55 ? 'green' : 'common';
      equipWeapon(weaponId, quality);
      activeSpecial.result = `血色交易 · ${rarityInfo(quality).name} ${WEAPONS[weaponId].name}`;
    } else if (index === 1) {
      spendCoins(30);
      player.maxHp += 20;
      player.hp = Math.min(player.maxHp, player.hp + 20);
      activeSpecial.result = '命匣交易 · 最大生命 +20';
    } else {
      player.hp -= 15;
      const pool = (endless ? ALL_UPGRADES : UPGRADES).filter((upgrade) => (upgradeLevels[upgrade.id] || 0) < upgrade.max);
      const upgrade = choice(pool.length ? pool : UPGRADES);
      grantUpgrade(upgrade);
      activeSpecial.result = `诅咒模块 · ${upgrade.name}`;
    }
    $('specialCoins').textContent = coins;
    $('specialResult').textContent = activeSpecial.result;
    document.querySelectorAll('[data-black-offer]').forEach((button) => {
      const offerIndex = Number(button.dataset.blackOffer);
      button.disabled = activeSpecial.purchasedOffers.has(offerIndex) || (offerIndex === 0 && player.hp <= 20) || (offerIndex === 1 && coins < 30) || (offerIndex === 2 && player.hp <= 15);
    });
    sound('upgrade');
    updateUI();
  }

  function finishSpecial() {
    if (state !== 'special') return;
    state = 'playing';
    specialSpinToken++;
    activeSpecial = null;
    $('specialScreen').classList.add('hidden');
    if (roomType === 'carnival') {
      if (usedStations.size >= 3) openExit();
      else toast('返回集会 · 还可体验其他设施');
    } else {
      setExitPosition();
      openExit();
    }
    updateUI();
  }

  function completeChapter() {
    score += 1200 * chapter;
    sound('clear');
    state = 'chapter';
    mouse.down = false;
    touch.firing = false;
    const finalChapter = chapter >= ROOM_CHAPTERS.length;
    const endlessFinal = finalChapter && endless;
    $('chapterEyebrow').textContent = endlessFinal ? `ENDLESS CYCLE ${endlessCycle + 1}` : finalChapter ? 'EXPEDITION COMPLETE' : 'CHAPTER CLEARED';
    $('chapterTitle').textContent = endlessFinal ? '无尽循环已完成' : finalChapter ? '星蚀守望者已陨落' : chapter === 1 ? '棱镜核心已熄灭' : '虚空棱镜已熄灭';
    $('chapterSubtitle').textContent = endlessFinal ? '遗迹重新展开，怪物将变得更加强大。' : finalChapter ? '你穿越三重遗迹，让整片星海重新看见了光。' : chapter === 1 ? '苔潮与碎光正在显现，新的道路已经开启。' : '星骸沙海正在重构，最后的守望者已经苏醒。';
    $('enterChapterBtn').innerHTML = endlessFinal ? '进入下一轮无尽 <span>→</span>' : finalChapter ? '完成冒险 <span>→</span>' : '进入下一章节 <span>→</span>';
    $('chapterScreen').classList.remove('hidden');
    $('gameStatus').textContent = '章节完成 · 等待玩家确认';
    addLog(`第 ${chapter} 章节完成，等待进入新的遗迹`);
  }

  function enterNextChapter() {
    if (state !== 'chapter') return;
    $('chapterScreen').classList.add('hidden');
    if (chapter >= ROOM_CHAPTERS.length && !endless) {
      endRun(true);
      return;
    }
    pendingChapterAdvance = true;
    state = 'upgrade';
    $('gameStatus').textContent = '章节突破 · 选择奖励';
    showUpgrades();
  }

  function finishRoom() {
    mouse.down = false;
    touch.firing = false;
    if (endless && currentRunMetrics.roomsCleared % 2 === 1) {
      const healed = Math.round(player.maxHp * 0.1);
      player.hp = Math.min(player.maxHp, player.hp + healed);
      room++;
      state = 'playing';
      toast(`余烬补给 · 恢复 ${healed} HP · 下次房间获得强化`);
      addLog('无尽模式跳过本次强化，获得生命补给');
      startRoom();
      return;
    }
    state = 'upgrade';
    $('gameStatus').textContent = '房间已完成 · 选择一项强化';
    showUpgrades();
  }

  function generateShopOffers() {
    const weaponPool = Object.keys(WEAPONS).filter((id) => !player.weapons.includes(id));
    const weaponId = choice(weaponPool.length ? weaponPool : Object.keys(WEAPONS));
    const weapon = WEAPONS[weaponId];
    const qualityRoll = Math.random();
    const quality = qualityRoll < 0.04 ? 'red' : qualityRoll < 0.15 ? 'gold' : qualityRoll < 0.38 ? 'blue' : qualityRoll < 0.7 ? 'green' : 'common';
    const upgradePool = UPGRADES.filter((upgrade) => (upgradeLevels[upgrade.id] || 0) < upgrade.max);
    const upgrade = choice(upgradePool.length ? upgradePool : UPGRADES);
    shopOffers = [
      { type: 'weapon', weaponId, quality, name: `${rarityInfo(quality).name} ${weapon.name}`, icon: weapon.icon, desc: weapon.type === 'melee' ? '近战横扫 · 可清除敌人弹幕' : `${weapon.pellets || 1} 发轮射 · ${weapon.name}`, cost: (weaponId === 'rail' ? 36 : weaponId === 'smg' ? 28 : 24) + rarityIndex(quality) * 12, sold: false },
      { type: 'upgrade', upgrade, name: upgrade.name, icon: upgrade.icon, desc: upgrade.desc, cost: upgrade.rarity === '史诗' ? 34 : upgrade.rarity === '稀有' ? 28 : 22, sold: false },
      { type: 'heal', name: '浓缩治疗核心', icon: '✚', desc: '立即恢复 35 点生命值。', cost: 14, sold: false }
    ];
  }

  function shopRefreshCost() {
    return 8 + shopRefreshCount * 2;
  }

  function refreshShop() {
    if (state !== 'shop' || !endless || shopRefreshCount >= 10) return;
    const cost = shopRefreshCost();
    if (coins < cost) { toast('余烬不足，无法刷新商品'); return; }
    spendCoins(cost);
    shopRefreshCount++;
    generateShopOffers();
    renderShop();
    sound('pickup');
    toast(`商品已刷新 · 还可刷新 ${10 - shopRefreshCount} 次`);
  }

  function renderShop() {
    $('shopCoins').textContent = coins;
    const refreshButton = $('refreshShopBtn');
    refreshButton.classList.toggle('hidden', !endless);
    if (endless) {
      const cost = shopRefreshCost();
      refreshButton.textContent = shopRefreshCount >= 10 ? '刷新次数已用完' : `刷新商品 · ${cost} 余烬`;
      refreshButton.disabled = shopRefreshCount >= 10 || coins < cost;
      $('shopRefreshInfo').textContent = `${shopRefreshCount} / 10`;
    } else {
      $('shopRefreshInfo').textContent = '';
    }
    const container = $('shopOffers');
    container.innerHTML = '';
    shopOffers.forEach((offer, index) => {
      const button = document.createElement('button');
      button.className = 'shop-offer';
      if (offer.type === 'weapon') {
        button.style.borderColor = rarityInfo(offer.quality).color + '66';
        button.style.setProperty('--offer-color', rarityInfo(offer.quality).color);
      }
      const affordable = coins >= offer.cost;
      button.disabled = offer.sold || !affordable;
      button.innerHTML = `<span class="offer-type">${offer.type === 'weapon' ? 'WEAPON' : offer.type === 'upgrade' ? 'MODULE' : 'SUPPLY'} · 0${index + 1}</span><span class="offer-icon">${offer.icon}</span><h3>${offer.name}</h3><p>${offer.desc}</p><span class="offer-price"><span>◆ ${offer.cost}</span><small>${offer.sold ? '已售出' : affordable ? '购买' : '余烬不足'}</small></span>`;
      button.addEventListener('click', () => buyShopOffer(index));
      container.appendChild(button);
    });
  }

  function openShop() {
    state = 'shop';
    mouse.down = false;
    touch.firing = false;
    shopRefreshCount = 0;
    generateShopOffers();
    renderShop();
    $('shopScreen').classList.remove('hidden');
    $('gameStatus').textContent = '交易中 · 选择商品或离开';
    sound('pickup');
  }

  function buyShopOffer(index) {
    if (state !== 'shop' || !shopOffers[index]) return;
    const offer = shopOffers[index];
    if (offer.sold || coins < offer.cost) return;
    spendCoins(offer.cost);
    offer.sold = true;
    if (offer.type === 'weapon') equipWeapon(offer.weaponId, offer.quality);
    else if (offer.type === 'upgrade') {
      grantUpgrade(offer.upgrade);
      toast(`已购买 · ${offer.name}`);
      addLog(`商人处购得：${offer.name}`);
    } else {
      const healed = Math.min(35, player.maxHp - player.hp);
      player.hp += healed;
      addDamageText(player.x, player.y - 28, `+${Math.round(healed)}`, '#8ee6a5');
      toast(`恢复了 ${Math.round(healed)} 点生命`);
    }
    sound('upgrade');
    renderShop();
    updateUI();
  }

  function leaveShop() {
    if (state !== 'shop') return;
    state = 'playing';
    $('shopScreen').classList.add('hidden');
    $('specialScreen').classList.add('hidden');
    if (roomType === 'carnival') {
      if (usedStations.size >= 3) openExit();
      else toast('还可体验抽奖机与幸运转盘');
      updateUI();
      return;
    }
    interactionUsed = true;
    setExitPosition();
    openExit();
    toast('交易完成 · 传送门开启');
  }

  function showUpgrades() {
    const available = ((endless || trial) ? ALL_UPGRADES : UPGRADES).filter((upgrade) => (upgradeLevels[upgrade.id] || 0) < upgrade.max);
    const pool = [];
    for (const upgrade of available) {
      for (let i = 0; i < upgrade.weight; i++) pool.push(upgrade);
    }
    offeredUpgrades = [];
    while (offeredUpgrades.length < 3 && pool.length) {
      const index = Math.floor(Math.random() * pool.length);
      const upgrade = pool[index];
      if (!offeredUpgrades.includes(upgrade)) offeredUpgrades.push(upgrade);
      pool.splice(index, 1);
    }
    const container = $('upgradeCards');
    container.innerHTML = '';
    offeredUpgrades.forEach((upgrade, index) => {
      const button = document.createElement('button');
      button.className = 'upgrade-card';
      button.style.setProperty('--card-color', upgrade.color);
      button.style.animationDelay = `${index * 0.08}s`;
      button.innerHTML = `<span class="card-key">0${index + 1}</span><span class="card-icon">${upgrade.icon}</span><span class="card-rarity">${upgrade.rarity.toUpperCase()} MODULE</span><h3>${upgrade.name}</h3><p>${upgrade.desc}</p><span class="card-level"><span>当前等级 ${upgradeLevels[upgrade.id] || 0}</span><span>MAX ${upgrade.max}</span></span>`;
      button.addEventListener('click', () => selectUpgrade(index));
      container.appendChild(button);
    });
    $('upgradeTitle').textContent = trial && trialPrepChoices > 0 ? `试炼准备 · ${3 - trialPrepChoices} / 3` : trial ? `试炼第 ${wave} 波完成` : pendingChapterAdvance ? '章节核心已击破' : '余烬回应了你';
    $('upgradeSubtitle').textContent = trial && trialPrepChoices > 0 ? '开局选择三次强化，然后开始连续刷怪。' : trial ? '选择一项强化，下一波怪物将继续成长。' : pendingChapterAdvance ? '选择一项突破奖励，随后进入全新的遗迹章节。' : endless ? '选择一项强化；无尽模式每两间房间获得一次强化。' : '选择一项强化，继续向遗迹深处前进。';
    document.querySelector('#upgradeScreen .eyebrow').textContent = trial && trialPrepChoices > 0 ? 'TRIAL PREPARATION' : trial ? 'TRIAL WAVE CLEARED' : pendingChapterAdvance ? 'CHAPTER CLEARED' : 'ROOM CLEARED';
    $('upgradeScreen').classList.remove('hidden');
    updateUI();
  }

  function selectUpgrade(index) {
    if (state !== 'upgrade' || !offeredUpgrades[index]) return;
    const upgrade = offeredUpgrades[index];
    grantUpgrade(upgrade);
    score += 150;
    state = 'playing';
    $('upgradeScreen').classList.add('hidden');
    $('chapterScreen').classList.add('hidden');
    if (trial && trialPrepChoices > 0) {
      trialPrepChoices--;
      sound('upgrade');
      addLog(`试炼准备强化：${upgrade.name}`);
      if (trialPrepChoices > 0) {
        state = 'upgrade';
        toast(`已安装「${upgrade.name}」 · 还可选择 ${trialPrepChoices} 次`);
        showUpgrades();
        saveGame();
      } else {
        state = 'playing';
        spawnWave();
        $('gameStatus').textContent = '试炼第 1 波 · 击败全部敌人';
        toast('准备完成 · 试炼开始');
        updateUI();
        saveGame();
      }
      return;
    }
    if (trial) {
      sound('upgrade');
      toast(`已安装「${upgrade.name}」 · 进入第 ${wave + 1} 波`);
      addLog(`试炼强化：${upgrade.name}`);
      advanceTrialWave();
      return;
    }
    if (pendingChapterAdvance) {
      if (chapter >= ROOM_CHAPTERS.length && endless) {
        endlessCycle++;
        chapter = 1;
        addLog(`进入无尽第 ${endlessCycle + 1} 轮 · 怪物强度提升`);
        toast(`无尽第 ${endlessCycle + 1} 轮 · 怪物持续变强`);
      } else {
        chapter++;
        addLog(`进入第 ${chapter} 章节 · 地图已更换`);
      }
      ROOMS = ROOM_CHAPTERS[chapter - 1];
      room = 1;
      pendingChapterAdvance = false;
      buildMap();
    } else {
      room++;
    }
    sound('upgrade');
    toast(`已安装「${upgrade.name}」`);
    addLog(`获得强化：${upgrade.name}`);
    startRoom();
  }

  function readRunHistory() {
    try {
      const records = JSON.parse(localStorage.getItem(RUN_HISTORY_KEY) || '[]');
      return Array.isArray(records) ? records : [];
    } catch (_) { return []; }
  }

  function archiveCurrentRun(victory) {
    const record = {
      id: currentRunMetrics.runId,
      startedAt: currentRunMetrics.startedAt,
      endedAt: new Date().toISOString(),
      victory, mode: trial ? 'trial' : endless ? 'endless' : 'campaign', endlessCycle, trialWave, chapter, room, score, kills, runTime,
      weapons: player.weapons.map((id, index) => ({ id, name: WEAPONS[id]?.name || id, quality: getWeaponRarity(index) })),
      metrics: { ...currentRunMetrics, events: currentRunMetrics.events.slice(-150) }
    };
    const history = readRunHistory();
    history.unshift(record);
    try { localStorage.setItem(RUN_HISTORY_KEY, JSON.stringify(history.slice(0, 30))); } catch (_) {}
  }

  function runAccuracy(record) {
    const shots = record.metrics?.shotsFired || 0;
    return shots ? Math.min(100, (record.metrics?.shotsHit || 0) / shots * 100) : 0;
  }

  function runDps(record) {
    const seconds = record.runTime || 0;
    return seconds ? (record.metrics?.damageDealt || 0) / seconds : 0;
  }

  function openHistory() {
    collapseFloatMenu();
    dashboardPausedGame = state === 'playing';
    if (dashboardPausedGame) {
      togglePause();
      $('pauseScreen').classList.add('hidden');
    }
    renderHistory();
    $('historyModal').classList.remove('hidden');
  }

  function closeHistory() {
    $('historyModal').classList.add('hidden');
    if (dashboardPausedGame && state === 'paused') togglePause();
    dashboardPausedGame = false;
  }

  function renderHistoryDetail(record) {
    if (!record) {
      $('historyDetail').innerHTML = '<div class="history-empty">选择左侧对局查看详细数据。</div>';
      return;
    }
    const metrics = record.metrics || {};
    const rows = [
      ['结果', `${record.mode === 'trial' ? `试炼第 ${record.trialWave || 1} 波` : record.mode === 'endless' ? `无尽第 ${(record.endlessCycle || 0) + 1} 轮` : record.victory ? '通关' : '失败'}`],
      ['章节 / 房间', `${record.chapter} · ${record.room}`],
      ['得分', record.score.toLocaleString()],
      ['击杀', record.kills],
      ['时长', formatTime(record.runTime)],
      ['命中率', `${runAccuracy(record).toFixed(1)}%`],
      ['DPS', runDps(record).toFixed(1)],
      ['承受伤害', Math.round(metrics.damageTaken || 0)],
      ['余烬收入 / 支出', `${metrics.coinsEarned || 0} / ${metrics.coinsSpent || 0}`],
      ['清房 / Boss', `${metrics.roomsCleared || 0} / ${metrics.bossesDefeated || 0}`],
      ['主要伤害来源', metrics.lastDamageSource || '无']
    ];
    const weaponRows = Object.entries(metrics.damageByWeapon || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const upgradeRows = Object.entries(metrics.upgrades || {}).map(([id, level]) => `${ALL_UPGRADES.find((upgrade) => upgrade.id === id)?.name || id} ${romanNumeral(level)}`);
    $('historyDetail').innerHTML = `<h3>${new Date(record.endedAt).toLocaleString()}</h3><div class="history-metrics">${rows.map(([label, value]) => `<div><span>${label}</span><b>${value}</b></div>`).join('')}</div><h3 style="margin-top:16px">武器伤害</h3><div class="history-metrics">${weaponRows.length ? weaponRows.map(([id, value]) => `<div><span>${WEAPONS[id]?.name || id}</span><b>${Math.round(value)}</b></div>`).join('') : '<div><span>无</span><b>0</b></div>'}</div><h3 style="margin-top:16px">卡牌</h3><div class="history-events">${upgradeRows.length ? upgradeRows.map((text) => `<div>${text}</div>`).join('') : '<div>无</div>'}</div><h3 style="margin-top:16px">事件尾迹</h3><div class="history-events">${(metrics.events || []).slice(-20).reverse().map((event) => `<div><time>${formatTime(event.time)}</time>${event.message}</div>`).join('') || '<div>无事件</div>'}</div>`;
  }

  function renderHistory() {
    const history = readRunHistory();
    const best = history.reduce((value, record) => Math.max(value, record.score || 0), 0);
    const wins = history.filter((record) => record.victory).length;
    const avgAccuracy = history.length ? history.reduce((sum, record) => sum + runAccuracy(record), 0) / history.length : 0;
    $('historySummary').innerHTML = [
      ['记录局数', history.length], ['通关', wins], ['最高分', best.toLocaleString()], ['平均命中率', `${avgAccuracy.toFixed(1)}%`]
    ].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('');
    $('historyList').innerHTML = '';
    if (!history.length) {
      $('historyList').innerHTML = '<div class="history-empty">完成第一局后，这里会出现战斗与平衡数据。</div>';
      selectedHistoryId = null;
      renderHistoryDetail(null);
      return;
    }
    if (!history.some((record) => record.id === selectedHistoryId)) selectedHistoryId = history[0].id;
    history.forEach((record) => {
      const button = document.createElement('button');
      button.className = `history-run${record.id === selectedHistoryId ? ' active' : ''}`;
      button.innerHTML = `<b>${record.mode === 'trial' ? `试炼 ${record.trialWave || 1} 波` : record.mode === 'endless' ? `无尽 ${(record.endlessCycle || 0) + 1} 轮` : record.victory ? '通关' : '失败'} · ${record.score.toLocaleString()} 分</b><small>${new Date(record.endedAt).toLocaleString()} · ${record.chapter}-${record.room} · ${formatTime(record.runTime)}</small>`;
      button.addEventListener('click', () => {
        selectedHistoryId = record.id;
        renderHistory();
      });
      $('historyList').appendChild(button);
    });
    renderHistoryDetail(history.find((record) => record.id === selectedHistoryId));
  }

  function exportHistory(format) {
    const history = readRunHistory();
    if (!history.length) { toast('还没有可导出的对局记录'); return; }
    let content;
    let mime;
    let extension;
    if (format === 'json') {
      content = JSON.stringify({ game: 'Neon Ember', version: '1.6.0', exportedAt: new Date().toISOString(), records: history }, null, 2);
      mime = 'application/json';
      extension = 'json';
    } else {
      const header = ['id', 'startedAt', 'endedAt', 'mode', 'endlessCycle', 'trialWave', 'victory', 'chapter', 'room', 'score', 'kills', 'runTime', 'damageDealt', 'damageTaken', 'shotsFired', 'shotsHit', 'accuracy', 'dps', 'roomsCleared', 'bossesDefeated', 'coinsEarned', 'coinsSpent', 'lastDamageSource'];
      const rows = history.map((record) => [record.id, record.startedAt, record.endedAt, record.mode || 'campaign', record.endlessCycle || 0, record.trialWave || 0, record.victory ? 1 : 0, record.chapter, record.room, record.score, record.kills, record.runTime, record.metrics?.damageDealt || 0, record.metrics?.damageTaken || 0, record.metrics?.shotsFired || 0, record.metrics?.shotsHit || 0, runAccuracy(record).toFixed(2), runDps(record).toFixed(2), record.metrics?.roomsCleared || 0, record.metrics?.bossesDefeated || 0, record.metrics?.coinsEarned || 0, record.metrics?.coinsSpent || 0, record.metrics?.lastDamageSource || '']);
      const escape = (value) => `"${String(value).replaceAll('"', '""')}"`;
      content = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
      mime = 'text/csv';
      extension = 'csv';
    }
    if (window.VaultAndroid?.exportRunRecords) {
      window.VaultAndroid.exportRunRecords(content, extension);
      toast('对局记录已交给 Android 导出');
      return;
    }
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neon-ember-runs-${new Date().toISOString().slice(0, 10)}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`已导出 ${history.length} 局记录`);
  }

  function endRun(victory) {
    state = 'end';
    mouse.down = false;
    touch.firing = false;
    let best = 0;
    try { best = Number(localStorage.getItem('neonEmberBest') || 0); } catch (_) {}
    if (score > best) {
      try { localStorage.setItem('neonEmberBest', String(score)); } catch (_) {}
    }
    archiveCurrentRun(victory);
    if (victory) clearRunSave();
    $('endEyebrow').textContent = victory ? 'EXPEDITION COMPLETE' : 'SIGNAL LOST';
    $('endTitle').textContent = victory ? '遗迹已征服' : '余烬尚未熄灭';
    $('endSubtitle').textContent = victory ? '你让熄灭的余烬再次燃烧。' : `你抵达了第 ${chapter} 章节 · 深度 ${String(room).padStart(2, '0')}，下一次会走得更远。`;
    $('endEmblem').textContent = victory ? '✦' : '◇';
    $('endEmblem').style.color = victory ? '#b8f36b' : '#ff6377';
    $('finalScore').textContent = score;
    $('finalKills').textContent = kills;
    $('finalRoom').textContent = `${chapter} · ${room}`;
    $('endScreen').classList.remove('hidden');
    $('gameStatus').textContent = victory ? '冒险完成 · 核心已净化' : '连接中断 · 等待再次接入';
    addLog(victory ? '棱镜核心已净化' : '冒险者信号消失');
    sound(victory ? 'clear' : 'hurt');
  }

  function toggleFloatMenu() {
    const expanded = $('floatingActions').classList.toggle('expanded');
    $('floatActionGroup').inert = !expanded;
    $('floatActionGroup').setAttribute('aria-hidden', String(!expanded));
    $('floatMenuBtn').setAttribute('aria-expanded', String(expanded));
    $('floatMenuBtn').setAttribute('aria-label', expanded ? '收起游戏功能' : '展开游戏功能');
  }

  function collapseFloatMenu() {
    $('floatingActions').classList.remove('expanded');
    $('floatActionGroup').inert = true;
    $('floatActionGroup').setAttribute('aria-hidden', 'true');
    $('floatMenuBtn').setAttribute('aria-expanded', 'false');
    $('floatMenuBtn').setAttribute('aria-label', '展开游戏功能');
  }

  function romanNumeral(value) {
    const numerals = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    return numerals[value] || String(value);
  }

  function updateCardStrip() {
    const cards = ALL_UPGRADES.filter((upgrade) => (upgradeLevels[upgrade.id] || 0) > 0);
    const markup = cards.map((upgrade) => `<span class="mini-card" style="--card-color:${upgrade.color}" title="${upgrade.name} ${romanNumeral(upgradeLevels[upgrade.id])}">${upgrade.icon}<small>${romanNumeral(upgradeLevels[upgrade.id])}</small></span>`).join('');
    $('portraitCards').innerHTML = markup || '<span class="muted-label">尚未获得卡牌</span>';
    $('hudCards').innerHTML = markup;
  }

  function openBuild() {
    collapseFloatMenu();
    dashboardPausedGame = state === 'playing';
    if (dashboardPausedGame) {
      togglePause();
      $('pauseScreen').classList.add('hidden');
    }
    mouse.down = false;
    touch.firing = false;
    const stats = getWeaponStats();
    const summary = [
      ['生命', `${Math.ceil(player.hp)} / ${player.maxHp}`],
      ['攻击', Math.round(stats.damage)],
      ['射速', player.fireRate.toFixed(2)],
      ['暴击', `${Math.round(player.crit * 100)}%`],
      ['护甲', player.armor],
      ['移速', Math.round(player.speed)],
      ['弹丸', stats.pellets],
      ['闪避', `${player.dashCooldown.toFixed(2)}s`]
    ];
    $('buildSummary').innerHTML = summary.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('');
    const cards = ALL_UPGRADES.filter((upgrade) => (upgradeLevels[upgrade.id] || 0) > 0);
    $('buildCardCount').textContent = cards.reduce((sum, upgrade) => sum + upgradeLevels[upgrade.id], 0);
    $('buildCards').innerHTML = cards.length ? cards.map((upgrade) => `<div class="build-card-item" style="--card-color:${upgrade.color}"><b>${upgrade.icon}</b><strong>${upgrade.name} · Lv.${upgradeLevels[upgrade.id]}</strong><small>${upgrade.desc}</small></div>`).join('') : '<div class="build-empty">还没有卡牌，完成房间后选择一项强化。</div>';
    $('buildModal').classList.remove('hidden');
  }

  function closeBuild() {
    $('buildModal').classList.add('hidden');
    if (dashboardPausedGame && state === 'paused') togglePause();
    dashboardPausedGame = false;
  }

  function openDashboard() {
    collapseFloatMenu();
    dashboardPausedGame = state === 'playing';
    if (dashboardPausedGame) togglePause();
    $('dashboardDrawer').classList.remove('hidden');
    $('drawerBackdrop').classList.remove('hidden');
    $('dashboardDrawer').setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    updateUI();
  }

  function closeDashboard() {
    $('dashboardDrawer').classList.add('hidden');
    $('drawerBackdrop').classList.add('hidden');
    $('dashboardDrawer').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    if (dashboardPausedGame && state === 'paused') togglePause();
    dashboardPausedGame = false;
  }

  function togglePause() {
    collapseFloatMenu();
    if (state === 'playing') {
      state = 'paused';
      mouse.down = false;
      touch.firing = false;
      $('pauseScreen').classList.remove('hidden');
      $('gameStatus').textContent = '冒险已暂停';
      saveGame();
    } else if (state === 'paused') {
      state = 'playing';
      $('pauseScreen').classList.add('hidden');
      $('gameStatus').textContent = COMBAT_ROOM_TYPES.has(roomType) ? '战斗进行中 · 保持移动' : roomType === 'treasure' ? '探索房间 · 靠近古老宝箱' : SPECIAL_ROOM_TYPES.has(roomType) ? '安全区域 · 选择特殊玩法' : '安全区域 · 靠近篝火休整';
    }
  }

  function currentMode() {
    return trial ? 'trial' : endless ? 'endless' : 'campaign';
  }

  function startGame(mode = 'campaign') {
    initAudio();
    collapseFloatMenu();
    document.querySelector('.app').classList.remove('menu-mode');
    if (layoutMode) closeLayoutEditor();
    if (!$('dashboardDrawer').classList.contains('hidden')) {
      $('dashboardDrawer').classList.add('hidden');
      $('drawerBackdrop').classList.add('hidden');
      document.body.classList.remove('drawer-open');
      dashboardPausedGame = false;
    }
    $('menuScreen').classList.add('hidden');
    $('endScreen').classList.add('hidden');
    $('pauseScreen').classList.add('hidden');
    $('upgradeScreen').classList.add('hidden');
    $('chapterScreen').classList.add('hidden');
    $('shopScreen').classList.add('hidden');
    $('specialScreen').classList.add('hidden');
    $('stageFrame').classList.add('playing');
    state = 'playing';
    resetGame(mode);
    requestAnimationFrame(applyButtonLayout);
    $('gameStatus').textContent = mode === 'trial' ? (trialPrepChoices > 0 ? `试炼准备 · 还可选择 ${trialPrepChoices} 次强化` : '试炼走廊 · 每 3 波获得强化') : mode === 'endless' ? '无尽模式 · 怪物持续变强' : '战斗进行中 · 保持移动';
  }

  function showBanner() {
    const token = ++bannerToken;
    $('bannerDepth').textContent = trial ? `TRIAL-${String(wave).padStart(2, '0')}` : endless ? `∞${endlessCycle + 1}-${chapter}-${String(room).padStart(2, '0')}` : `${chapter}-${String(room).padStart(2, '0')}`;
    $('bannerName').textContent = ROOMS[room - 1].name;
    const banner = $('roomBanner');
    banner.classList.remove('hidden');
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    setTimeout(() => { if (token === bannerToken) banner.classList.add('hidden'); }, 2600);
  }

  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1900);
  }

  function addLog(message) {
    currentRunMetrics.events.push({ time: Math.round(runTime * 10) / 10, type: 'event', message });
    if (currentRunMetrics.events.length > 400) currentRunMetrics.events.shift();
    const log = $('eventLog');
    const row = document.createElement('div');
    const time = document.createElement('time');
    const text = document.createElement('span');
    time.textContent = formatTime(runTime);
    text.textContent = message;
    row.append(time, text);
    log.prepend(row);
    while (log.children.length > 4) log.lastElementChild.remove();
  }

  function updateUI() {
    const theme = ROOMS[room - 1];
    const healthPercent = clamp(player.hp / player.maxHp * 100, 0, 100);
    $('hpText').textContent = Math.ceil(player.hp);
    $('maxHpText').textContent = player.maxHp;
    $('hudHpText').textContent = Math.ceil(player.hp);
    $('hudMaxHpText').textContent = player.maxHp;
    $('healthBar').style.width = `${healthPercent}%`;
    $('hudHealthBar').style.width = `${healthPercent}%`;
    $('healthBar').style.background = healthPercent < 30 ? 'linear-gradient(90deg,#d64460,#ff7b8e)' : '';
    $('hudHealthBar').style.background = healthPercent < 30 ? 'linear-gradient(90deg,#d64460,#ff7b8e)' : '';
    $('heroLevel').textContent = String(1 + upgradeCount).padStart(2, '0');
    $('damageStat').textContent = Math.round(player.damage);
    $('rateStat').innerHTML = `${player.fireRate.toFixed(1)}<small>/s</small>`;
    $('critStat').innerHTML = `${Math.round(player.crit * 100)}<small>%</small>`;
    $('armorStat').textContent = player.armor;
    $('killCount').textContent = kills;
    $('coinCount').textContent = coins;
    $('hudKillCount').textContent = kills;
    $('hudCoinCount').textContent = coins;
    $('hudEndless').classList.toggle('hidden', !endless);
    $('hudEndlessCycle').textContent = endlessCycle;
    $('hudTrial').classList.toggle('hidden', !trial);
    $('hudTrialWave').textContent = wave;
    $('roomNumber').textContent = String(room).padStart(2, '0');
    $('roomName').textContent = theme.name;
    document.querySelector('.room-label small').textContent = `当前${theme.label}`;
    $('waveText').textContent = state === 'menu' ? '等待出发'
      : trial ? `TRIAL WAVE ${String(wave).padStart(2, '0')}`
      : exitOpen ? 'EXIT OPEN'
      : COMBAT_ROOM_TYPES.has(roomType) ? `WAVE ${String(wave).padStart(2, '0')} / ${String(totalWaves).padStart(2, '0')}`
      : theme.label.toUpperCase();
    $('modifierName').textContent = roomEvent?.name || theme.modifier;
    $('modifierDesc').textContent = roomEvent?.desc || theme.desc;
    document.querySelector('.modifier-core').style.color = roomEvent?.color || theme.accent;
    $('depthProgress').style.width = `${room / ROOMS.length * 100}%`;
    $('depthText').textContent = trial ? `试炼 · 第 ${wave} 波` : endless ? `∞${endlessCycle + 1} · ${chapter}-${room}` : `${chapter} · ${room} / ${ROOMS.length}`;
    $('enemyCount').textContent = enemies.length + spawnQueue.length;
    $('enemyTotal').textContent = enemyTotal;
    const boss = enemies.find((enemy) => isBossType(enemy.type) && !enemy.dead);
    $('bossHealth').classList.toggle('hidden', !boss);
    if (boss) {
      $('bossHealthBar').style.width = `${clamp(boss.hp / boss.maxHp * 100, 0, 100)}%`;
      $('bossName').textContent = trial ? ({ boss: '棱镜守卫', boss2: '虚空棱镜', boss3: '星蚀守望者' }[boss.type] || '试炼 Boss') : ROOMS[room - 1].name;
      const phaseName = boss.type === 'boss' ? (boss.hp < boss.maxHp * 0.5 ? 'PHASE 2 · BREAKER' : 'PHASE 1 · SENTINEL') : boss.type === 'boss2' ? (boss.hp < boss.maxHp * 0.5 ? 'PHASE 2 · ECLIPSE' : 'PHASE 1 · VOID') : (boss.hp < boss.maxHp * 0.5 ? 'PHASE 2 · SUPERNOVA' : 'PHASE 1 · SOLAR');
      $('bossPhase').textContent = phaseName;
    }
    $('objectiveText').textContent = trial ? `击败第 ${wave} 波全部敌人`
      : exitOpen ? '前往房间内的发光传送门'
      : roomType === 'treasure' ? '靠近古老宝箱，获取随机强化'
      : SPECIAL_ROOM_TYPES.has(roomType) ? '靠近特殊设施，选择玩法或交易'
      : roomType === 'rest' ? '靠近篝火，恢复生命并获取强化'
      : roomType === 'boss' ? (exitOpen ? '拾取战利品 · 前往传送门' : `击碎${theme.name}的核心`)
      : '消灭当前房间的全部敌人';
    const dashReady = player.dashCooldownLeft <= 0;
    $('dashMeter').textContent = dashReady ? 'READY' : `${player.dashCooldownLeft.toFixed(1)}s`;
    $('dashMeter').classList.toggle('cooling', !dashReady);
    $('hudDashText').textContent = dashReady ? '闪避就绪' : `${player.dashCooldownLeft.toFixed(1)}s`;
    $('hudDash').classList.toggle('cooling', !dashReady);
    const chargeWeapon = getCurrentWeapon().charge;
    $('chargeMeter').classList.toggle('hidden', !chargeWeapon || !player.charging);
    if (chargeWeapon) {
      const chargeRatio = clamp(player.chargeTimer / chargeWeapon, 0, 1);
      $('chargeBar').style.width = `${chargeRatio * 100}%`;
      $('chargeText').textContent = `${Math.round(chargeRatio * 100)}%`;
    }
    const weapon = getCurrentWeapon();
    const weaponStats = getWeaponStats();
    const quality = rarityInfo(weaponStats.rarity);
    $('weaponName').textContent = `${quality.name} · ${weapon.name}`;
    $('weaponName').style.color = quality.color;
    $('weaponDesc').textContent = weapon.type === 'melee' ? `近战 · 伤害 ×${quality.mult.toFixed(2)}` : `${weaponStats.pellets} 发轮射 · 伤害 ×${quality.mult.toFixed(2)}`;
    $('weaponSlot0').textContent = `I · ${rarityInfo(getWeaponRarity(0)).name} ${WEAPONS[player.weapons[0]]?.name || '空'}`;
    $('weaponSlot1').textContent = `II · ${rarityInfo(getWeaponRarity(1)).name} ${WEAPONS[player.weapons[1]]?.name || '空'}`;
    $('weaponSlot0').classList.toggle('active', player.currentWeapon === 0);
    $('weaponSlot1').classList.toggle('active', player.currentWeapon === 1);
    for (let slot = 0; slot < 2; slot++) {
      const slotWeapon = WEAPONS[player.weapons[slot]];
      $(`hudWeaponIcon${slot}`).textContent = slotWeapon?.icon || '·';
      $(`hudWeaponName${slot}`).textContent = slotWeapon?.short || '空';
      $(`hudWeapon${slot}`).classList.toggle('active', player.currentWeapon === slot);
      $(`hudWeapon${slot}`).disabled = !slotWeapon;
    }
    $('touchSwitch').textContent = '⇄';
    $('touchSwitch').setAttribute('aria-label', `切换武器 · 当前${weapon.short}`);
    syncAutoFireUI();
    document.querySelectorAll('.map-node').forEach((node, index) => {
      node.classList.toggle('done', index + 1 < room);
      node.classList.toggle('current', index + 1 === room);
    });
    document.querySelectorAll('.mod-slots span:not(.empty)').forEach((slot, index) => {
      slot.classList.toggle('filled', index < upgradeCount);
    });
    if (state === 'menu') {
      try { $('bestScore').textContent = Number(localStorage.getItem('neonEmberBest') || 0).toLocaleString(); } catch (_) {}
    }
    updateInteractPrompt();
    updateCardStrip();
    drawWeaponPreview();
  }

  function buildMap() {
    const map = $('mapTrack');
    map.innerHTML = '';
    for (let i = 1; i <= ROOMS.length; i++) {
      const node = document.createElement('span');
      const special = ROOMS[i - 1].type === 'boss' ? ' boss' : ROOMS[i - 1].type === 'treasure' ? ' treasure' : ROOMS[i - 1].type === 'rest' ? ' rest' : SPECIAL_ROOM_TYPES.has(ROOMS[i - 1].type) ? ' special' : '';
      node.className = `map-node${special}${i === 1 ? ' current' : ''}`;
      node.title = `${ROOMS[i - 1].label} · ${ROOMS[i - 1].name}`;
      map.appendChild(node);
    }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateCamera();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const shakeX = screenShake > 0 && state === 'playing' ? random(-screenShake, screenShake) : 0;
    const shakeY = screenShake > 0 && state === 'playing' ? random(-screenShake, screenShake) : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + shakeX * view.scale, view.oy + shakeY * view.scale);
    drawFloor();
    drawDecor();
    drawHazards();
    drawExplosionWaves();
    drawClouds();
    drawObstacles();
    drawProps();
    drawRoomObjects();
    drawDrops();
    drawBullets();
    drawEnemyBullets();
    if (state === 'menu') drawMenuScene();
    else {
      drawEnemies();
      drawMeleeArc();
      drawPlayer();
    }
    drawParticles();
    drawDamageTexts();
    drawVignette();
    ctx.restore();
    if (state === 'playing' && matchMedia('(pointer:fine)').matches) drawCrosshair();
    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(255,60,90,${damageFlash * 0.16})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    drawPortrait();
  }

  function drawFloor() {
    const theme = ROOMS[room - 1];
    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, 0, W, H);
    for (const tile of floorTiles) {
      ctx.fillStyle = tile.value > 0.78 ? theme.tile : theme.floor;
      ctx.fillRect(tile.x * 32, tile.y * 32, 32, 32);
      ctx.fillStyle = 'rgba(255,255,255,.014)';
      ctx.fillRect(tile.x * 32 + 1, tile.y * 32 + 1, 30, 1);
      ctx.fillStyle = 'rgba(0,0,0,.07)';
      ctx.fillRect(tile.x * 32 + 1, tile.y * 32 + 31, 30, 1);
      if (tile.crack) {
        ctx.fillStyle = 'rgba(0,0,0,.18)';
        const x = tile.x * 32 + 8;
        const y = tile.y * 32 + 10;
        ctx.fillRect(x, y, 12, 2);
        ctx.fillRect(x + 10, y + 2, 2, 7);
        ctx.fillRect(x + 5, y + 7, 8, 2);
      }
    }
    if (theme.style === 'trial') {
      ctx.save();
      ctx.globalAlpha = 0.13;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      for (let lane = 0; lane < 5; lane++) {
        ctx.beginPath();
        ctx.moveTo(80 + lane * 200, 24);
        ctx.lineTo(80 + lane * 200, H - 24);
        ctx.stroke();
      }
      ctx.setLineDash([12, 18]);
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 310, 175, 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 18; i++) {
        const x = hash(i, 41) * W;
        const y = hash(i, 73) * H;
        ctx.fillStyle = i % 3 ? '#c69aff' : '#ffc36b';
        ctx.globalAlpha = 0.18 + Math.sin(elapsed * 3 + i) * 0.08;
        ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
      }
      ctx.restore();
    }
    if (theme.style === 'astral') {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1;
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(W / 2, H / 2, 115 * ring, 72 * ring, -0.2, 0, TAU);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const angle = i * TAU / 12 + 0.13;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(angle) * 95, H / 2 + Math.sin(angle) * 60);
        ctx.lineTo(W / 2 + Math.cos(angle) * 390, H / 2 + Math.sin(angle) * 245);
        ctx.stroke();
      }
      for (let i = 0; i < 34; i++) {
        const x = hash(i, chapter + 8) * W;
        const y = hash(i, chapter + 19) * H;
        ctx.fillStyle = i % 4 === 0 ? '#fff0b0' : theme.accent;
        ctx.globalAlpha = 0.22 + Math.sin(elapsed * 2 + i) * 0.12;
        ctx.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 3 : 2, 2);
      }
      ctx.restore();
    }
    ctx.fillStyle = theme.style === 'astral' ? '#100b19' : '#080f17';
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillRect(0, 0, 18, H);
    ctx.fillRect(W - 18, 0, 18, H);
    ctx.fillStyle = theme.style === 'astral' ? '#5e4730' : '#1c2b35';
    ctx.fillRect(0, 18, W, 5);
    ctx.fillRect(0, H - 23, W, 5);
    ctx.fillRect(18, 0, 5, H);
    ctx.fillRect(W - 23, 0, 5, H);
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.34;
    for (let x = 40; x < W - 30; x += 64) {
      ctx.fillRect(x, 20, 26, 2);
      ctx.fillRect(x, H - 24, 26, 2);
    }
    for (let y = 44; y < H - 30; y += 64) {
      ctx.fillRect(20, y, 2, 26);
      ctx.fillRect(W - 22, y, 2, 26);
    }
    ctx.globalAlpha = 1;
    drawCorner(27, 27, 1, 1);
    drawCorner(W - 27, 27, -1, 1);
    drawCorner(27, H - 27, 1, -1);
    drawCorner(W - 27, H - 27, -1, -1);
  }

  function drawCorner(x, y, sx, sy) {
    ctx.strokeStyle = ROOMS[room - 1].accent;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y + sy * 16);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * 16, y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawDecor() {
    const theme = ROOMS[room - 1];
    for (const item of decor) {
      if (item.type === 'grass') {
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.18 + Math.sin(elapsed * 1.8 + item.value * 10) * 0.06;
        ctx.fillRect(item.x, item.y - 6, 2, 7);
        ctx.fillRect(item.x - 3, item.y - 3, 2, 4);
        ctx.fillRect(item.x + 3, item.y - 4, 2, 5);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(135,162,174,.14)';
        ctx.fillRect(item.x, item.y, 5, 3);
        ctx.fillRect(item.x + 7, item.y + 2, 3, 2);
      }
    }
  }

  function drawObstacles() {
    for (const obstacle of obstacles) {
      const { x, y, r } = obstacle;
      ctx.fillStyle = 'rgba(0,0,0,.26)';
      ctx.fillRect(x - r + 6, y - r + 8, r * 2, r * 2);
      ctx.fillStyle = '#0a121b';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      const astral = ROOMS[room - 1].style === 'astral';
      ctx.fillStyle = astral ? '#493b2c' : '#253540';
      ctx.fillRect(x - r + 4, y - r + 4, r * 2 - 8, r * 2 - 8);
      ctx.fillStyle = astral ? '#6f5736' : '#314651';
      ctx.fillRect(x - r + 7, y - r + 7, r * 2 - 14, r - 1);
      ctx.fillStyle = astral ? '#a97842' : '#3c525b';
      ctx.fillRect(x - r + 8, y - r + 8, r * 2 - 19, 5);
      ctx.fillStyle = astral ? '#2b211d' : '#192832';
      ctx.fillRect(x - r + 6, y + r - 12, r * 2 - 12, 6);
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(x + 2, y - r + 15, 3, r - 4);
      ctx.fillRect(x - 5, y + 3, 10, 3);
      ctx.fillRect(x + r - 10, y - 3, 4, 15);
      ctx.fillStyle = ROOMS[room - 1].accent;
      ctx.globalAlpha = 0.26;
      ctx.fillRect(x - r + 9, y - r + 9, 5, 5);
      ctx.globalAlpha = 1;
    }
  }

  function drawProps() {
    for (const prop of props) {
      if (prop.dead) continue;
      const { x, y, r, type } = prop;
      if (type === 'barrel') {
        ctx.strokeStyle = 'rgba(255,117,108,.12)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 8]);
        ctx.beginPath();
        ctx.arc(x, y, 105, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.beginPath();
      ctx.ellipse(0, r + 4, r + 5, 6, 0, 0, TAU);
      ctx.fill();
      const color = prop.hitFlash > 0 ? '#ffffff' : null;
      if (type === 'crate') {
        ctx.fillStyle = color || '#241b18';
        ctx.fillRect(-20, -20, 40, 40);
        ctx.fillStyle = color || '#6f4932';
        ctx.fillRect(-17, -17, 34, 34);
        ctx.fillStyle = color || '#a87448';
        ctx.fillRect(-17, -17, 34, 7);
        ctx.fillRect(-17, -7, 7, 24);
        ctx.fillStyle = color || '#805737';
        ctx.fillRect(-7, -7, 24, 6);
        ctx.fillRect(7, 1, 6, 16);
        ctx.fillStyle = color || '#d0a267';
        ctx.fillRect(-14, -14, 28, 3);
        ctx.fillRect(-14, -14, 3, 28);
        ctx.fillStyle = color || '#3c4c50';
        ctx.fillRect(-18, -18, 6, 6);
        ctx.fillRect(12, -18, 6, 6);
        ctx.fillRect(-18, 12, 6, 6);
        ctx.fillRect(12, 12, 6, 6);
      } else if (type === 'barrel') {
        ctx.fillStyle = color || '#2b1719';
        ctx.fillRect(-17, -20, 34, 40);
        ctx.fillRect(-20, -15, 40, 29);
        ctx.fillStyle = color || '#b94f43';
        ctx.fillRect(-14, -17, 28, 34);
        ctx.fillRect(-17, -12, 34, 24);
        ctx.fillStyle = color || '#e37a54';
        ctx.fillRect(-12, -15, 7, 29);
        ctx.fillStyle = color || '#45282a';
        ctx.fillRect(-18, -13, 36, 5);
        ctx.fillRect(-18, 9, 36, 5);
        ctx.fillStyle = color || '#ffd36b';
        ctx.fillRect(-5, -6, 10, 10);
        ctx.fillStyle = color || '#6b342d';
        ctx.fillRect(-2, -8, 4, 14);
        ctx.fillRect(-7, -3, 14, 4);
      } else {
        ctx.fillStyle = color || '#16291f';
        ctx.fillRect(-16, -20, 32, 40);
        ctx.fillStyle = color || '#609d55';
        ctx.fillRect(-13, -17, 26, 34);
        ctx.fillStyle = color || '#9ee86d';
        ctx.fillRect(-10, -14, 8, 26);
        ctx.fillStyle = color || '#2e4d35';
        ctx.fillRect(-16, -13, 32, 5);
        ctx.fillRect(-16, 9, 32, 5);
        ctx.fillStyle = color || '#d8f7a5';
        ctx.fillRect(-5, -5, 10, 10);
        ctx.fillStyle = color || '#2b4c32';
        ctx.fillRect(-3, -6, 3, 3);
        ctx.fillRect(3, -6, 3, 3);
        ctx.fillRect(-2, 3, 7, 2);
      }
      if (prop.hp < prop.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(-r, -r - 9, r * 2, 4);
        ctx.fillStyle = type === 'poison' ? '#9ee86d' : type === 'barrel' ? '#ff756c' : '#ffc36b';
        ctx.fillRect(-r, -r - 9, r * 2 * clamp(prop.hp / prop.maxHp, 0, 1), 4);
      }
      ctx.restore();
    }
  }

  function drawExplosionWaves() {
    for (const wave of explosionWaves) {
      const alpha = clamp(wave.life / wave.maxLife, 0, 1);
      ctx.fillStyle = `rgba(255,138,92,${alpha * 0.16})`;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,224,160,${alpha * 0.85})`;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
      ctx.stroke();
    }
  }

  function drawClouds() {
    for (const cloud of clouds) {
      const alpha = clamp(cloud.timer / 0.8, 0, 0.34);
      const gradient = ctx.createRadialGradient(cloud.x, cloud.y, 5, cloud.x, cloud.y, cloud.r);
      gradient.addColorStop(0, `rgba(151,225,86,${alpha})`);
      gradient.addColorStop(0.65, `rgba(91,166,70,${alpha * 0.7})`);
      gradient.addColorStop(1, 'rgba(70,130,60,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = `rgba(178,238,116,${alpha * 1.4})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r * 0.88, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.4 + elapsed * 0.35;
        const radius = cloud.r * (0.25 + (i % 3) * 0.17);
        ctx.fillStyle = `rgba(190,244,128,${alpha * 1.6})`;
        ctx.fillRect(cloud.x + Math.cos(angle) * radius, cloud.y + Math.sin(angle) * radius - (elapsed * 12 + i * 7) % 18, 3, 3);
      }
    }
  }

  function drawLotteryMachineAt(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.38)';
    ctx.beginPath();
    ctx.ellipse(0, 40, 54, 11, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#241c18';
    ctx.fillRect(-46, -46, 92, 86);
    ctx.fillStyle = '#6f4932';
    ctx.fillRect(-41, -41, 82, 76);
    ctx.fillStyle = '#b8844e';
    ctx.fillRect(-41, -41, 82, 10);
    ctx.fillStyle = '#2a211c';
    ctx.fillRect(-35, -25, 70, 39);
    ctx.fillStyle = '#d7f7ef';
    ctx.fillRect(-30, -21, 60, 30);
    const icons = ['◆', '✦', '†'];
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = '#314f57';
      ctx.fillRect(i * 19 - 8, -18, 16, 24);
      ctx.fillStyle = i === 0 ? '#ffc36b' : '#58e1d2';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(icons[i + 1], i * 19, 0);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff6e6e';
    ctx.fillRect(-34, 1, 68, 2);
    ctx.fillStyle = '#2a211c';
    ctx.fillRect(-25, 21, 50, 15);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-8, 25, 16, 7);
    ctx.fillStyle = '#120e12';
    ctx.fillRect(18, 25, 5, 10);
    ctx.fillStyle = '#d7f7ef';
    ctx.fillRect(19, 26, 3, 3);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#58e1d2' : '#ffc36b';
      ctx.fillRect(-36 + i * 9, -49, 5, 5);
    }
    ctx.fillStyle = '#b8b9b2';
    ctx.fillRect(48, -15, 6, 35);
    ctx.fillStyle = '#ff6e6e';
    ctx.fillRect(44, 14, 15, 15);
    ctx.fillStyle = '#ffd7d7';
    ctx.fillRect(47, 17, 5, 5);
    ctx.restore();
  }

  function drawLuckyWheelAt(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.36)';
    ctx.beginPath();
    ctx.ellipse(0, 45, 54, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3c2b20';
    ctx.fillRect(-10, 10, 20, 38);
    ctx.fillRect(-34, 43, 68, 9);
    ctx.fillStyle = '#6f4932';
    ctx.fillRect(-7, 12, 14, 34);
    ctx.fillStyle = '#120e12';
    ctx.beginPath();
    ctx.arc(0, -10, 47, 0, TAU);
    ctx.fill();
    const colors = ['#ffc36b', '#58e1d2', '#a99aff', '#ff7aa8', '#b8f36b', '#ff9466'];
    const icons = ['◆', '✦', '†', '♥', '≋', '✹'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.arc(0, -10, 41, i * Math.PI / 3 - Math.PI / 2, (i + 1) * Math.PI / 3 - Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      const a = i * Math.PI / 3 - Math.PI / 3;
      ctx.fillStyle = '#fff7da';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(icons[i], Math.cos(a) * 25, Math.sin(a) * 25 - 5);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff0b0';
    ctx.beginPath();
    ctx.moveTo(-9, -60); ctx.lineTo(9, -60); ctx.lineTo(0, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5e4730';
    ctx.beginPath();
    ctx.arc(0, -10, 10, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f7f0d8';
    ctx.fillRect(-5, -15, 10, 10);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      ctx.fillStyle = i % 2 ? '#58e1d2' : '#ffc36b';
      ctx.fillRect(Math.cos(a) * 49 - 2, -10 + Math.sin(a) * 49 - 2, 5, 5);
    }
    ctx.restore();
  }

  function drawBlackMerchantAt(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath();
    ctx.ellipse(0, 39, 62, 12, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,122,168,.07)';
    ctx.beginPath();
    ctx.arc(0, -2, 67 + Math.sin(elapsed * 2) * 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#120e18';
    ctx.fillRect(-31, -42, 62, 80);
    ctx.fillStyle = '#39223b';
    ctx.fillRect(-25, -34, 50, 65);
    ctx.fillStyle = '#5b334f';
    ctx.fillRect(-21, -27, 11, 50);
    ctx.fillRect(11, -27, 10, 50);
    ctx.fillStyle = '#24152c';
    ctx.fillRect(-8, -20, 16, 42);
    ctx.fillStyle = '#120e18';
    ctx.beginPath();
    ctx.moveTo(-25, -22); ctx.lineTo(-17, -55); ctx.lineTo(17, -55); ctx.lineTo(25, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d5b7c8';
    ctx.fillRect(-12, -34, 24, 18);
    ctx.fillStyle = '#5b334f';
    ctx.fillRect(-15, -38, 30, 7);
    ctx.fillStyle = '#ff7aa8';
    ctx.fillRect(-9, -28, 5, 4);
    ctx.fillRect(5, -28, 5, 4);
    ctx.fillStyle = '#2a1724';
    ctx.fillRect(-7, -20, 15, 3);
    ctx.fillStyle = '#5b334f';
    ctx.fillRect(-51, 10, 102, 24);
    ctx.fillStyle = '#8f5578';
    ctx.fillRect(-51, 10, 102, 6);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-36, -2, 15, 15);
    ctx.fillStyle = '#a99aff';
    ctx.fillRect(-8, -7, 17, 21);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(25, -1, 14, 15);
    ctx.fillStyle = '#fff0b0';
    ctx.fillRect(-32, 1, 6, 7);
    ctx.fillStyle = '#201128';
    ctx.fillRect(47, -38, 7, 65);
    ctx.fillStyle = '#ff7aa8';
    ctx.fillRect(41, -48, 19, 15);
    ctx.fillStyle = '#ffd7e5';
    ctx.fillRect(45, -44, 8, 6);
    if (Math.random() < 0.08) addParticle(x + random(-35, 35), y - random(20, 55), '#ff7aa8', 0.7, 2, 0, -20);
    ctx.restore();
  }

  function drawMiniMerchantAt(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 53, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#33271f';
    ctx.fillRect(-45, -44, 10, 80);
    ctx.fillRect(35, -44, 10, 80);
    ctx.fillStyle = '#6f4932';
    ctx.fillRect(-51, -49, 102, 13);
    ctx.fillStyle = '#b8844e';
    ctx.fillRect(-46, -47, 92, 5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#ffc36b' : '#6f4932';
      ctx.fillRect(-45 + i * 18, -36, 18, 8);
    }
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(-21, -27, 42, 49);
    ctx.fillStyle = '#5c4335';
    ctx.fillRect(-17, -22, 34, 38);
    ctx.fillStyle = '#9a6843';
    ctx.fillRect(-17, -22, 10, 35);
    ctx.fillStyle = '#2a201d';
    ctx.fillRect(-11, -20, 5, 30);
    ctx.fillRect(7, -20, 5, 30);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(-13, -43, 26, 20);
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(-17, -53, 34, 12);
    ctx.fillRect(-10, -61, 20, 10);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-14, -50, 28, 4);
    ctx.fillStyle = '#2a201d';
    ctx.fillRect(-8, -37, 4, 4);
    ctx.fillRect(5, -37, 4, 4);
    ctx.fillStyle = '#e7d3b5';
    ctx.fillRect(-4, -29, 9, 3);
    const wave = Math.sin(elapsed * 4) * 3;
    ctx.fillStyle = '#5c4335';
    ctx.fillRect(18, -20, 9, 23);
    ctx.fillRect(21, -25 - wave, 7, 11);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(22, -30 - wave, 6, 7);
    ctx.fillStyle = '#805737';
    ctx.fillRect(-47, 13, 94, 20);
    ctx.fillStyle = '#b8844e';
    ctx.fillRect(-47, 13, 94, 5);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(-32, 0, 10, 14);
    ctx.fillStyle = '#a99aff';
    ctx.fillRect(20, -3, 11, 17);
    ctx.fillStyle = '#ff9466';
    ctx.fillRect(-6, 1, 10, 12);
    ctx.fillStyle = '#3c2b20';
    ctx.fillRect(-56, -9, 5, 19);
    ctx.fillRect(-49, -9, 5, 19);
    ctx.fillRect(-57, -13, 15, 6);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-54, -8, 9, 12);
    ctx.fillStyle = '#fff0b0';
    ctx.fillRect(-52, -6, 4, 6);
    ctx.restore();
  }

  function drawRoomObjects() {
    const theme = ROOMS[room - 1];
    if (COMBAT_ROOM_TYPES.has(roomType) || exitOpen) {
      ctx.save();
      if (exitSide === 'right') { ctx.translate(W, H / 2); ctx.rotate(Math.PI / 2); }
      else if (exitSide === 'bottom') { ctx.translate(W / 2, H); ctx.rotate(Math.PI); }
      else if (exitSide === 'left') { ctx.translate(0, H / 2); ctx.rotate(-Math.PI / 2); }
      else ctx.translate(W / 2, 0);
      const x = 0;
      ctx.fillStyle = '#050b12';
      ctx.fillRect(x - 43, 20, 86, 80);
      ctx.fillStyle = '#263b46';
      ctx.fillRect(x - 38, 25, 76, 70);
      ctx.fillStyle = '#152630';
      ctx.fillRect(x - 31, 31, 62, 59);
      ctx.fillStyle = '#0a141d';
      ctx.fillRect(x - 25, 37, 50, 53);
      if (exitOpen) {
        const glow = ctx.createLinearGradient(0, 35, 0, 92);
        glow.addColorStop(0, 'rgba(184,243,107,.12)');
        glow.addColorStop(0.5, 'rgba(88,225,210,.58)');
        glow.addColorStop(1, 'rgba(184,243,107,.16)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 24, 36, 48, 54);
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.65 + Math.sin(elapsed * 5) * 0.2;
        for (let y = 40; y < 88; y += 7) {
          const width = 16 + Math.sin(elapsed * 4 + y) * 8;
          ctx.fillRect(x - width / 2, y, width, 2);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#eaffcf';
        const arrowY = 58 + Math.sin(elapsed * 4) * 3;
        ctx.fillRect(x - 2, arrowY - 8, 4, 13);
        ctx.fillRect(x - 6, arrowY - 3, 12, 4);
        ctx.fillRect(x - 4, arrowY + 1, 8, 3);
        if (Math.random() < 0.18) addParticle(exitPos.x + random(-22, 22), exitPos.y + random(-22, 22), theme.accent, 0.5, 2, random(-8, 8), -25);
      } else {
        ctx.fillStyle = '#314650';
        for (let y = 42; y < 86; y += 11) ctx.fillRect(x - 22, y, 44, 4);
        ctx.fillStyle = '#ff9466';
        ctx.fillRect(x - 4, 62, 8, 9);
        ctx.fillStyle = '#ffd19b';
        ctx.fillRect(x - 1, 65, 2, 4);
      }
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - 43, 22, 9, 4);
      ctx.fillRect(x + 34, 22, 9, 4);
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    if (roomType === 'treasure') {
      const x = W / 2;
      const y = 185;
      const open = interactionUsed;
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + 24, 40, 10, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,195,107,.09)';
      ctx.beginPath();
      ctx.arc(x, y, 58 + Math.sin(elapsed * 3) * 4, 0, TAU);
      ctx.fill();
      const beam = ctx.createLinearGradient(0, y - 85, 0, y + 20);
      beam.addColorStop(0, 'rgba(255,195,107,0)');
      beam.addColorStop(1, open ? 'rgba(255,195,107,.24)' : 'rgba(255,195,107,.06)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 90); ctx.lineTo(x + 18, y - 90); ctx.lineTo(x + 34, y + 15); ctx.lineTo(x - 34, y + 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#100e16';
      ctx.fillRect(x - 35, y - 15, 70, 44);
      ctx.fillRect(x - 30, y + 20, 60, 8);
      ctx.fillStyle = '#4b3328';
      ctx.fillRect(x - 31, y - 11, 62, 36);
      ctx.fillStyle = '#8b5d3b';
      ctx.fillRect(x - 27, y - 8, 54, 29);
      ctx.fillStyle = '#b8844e';
      ctx.fillRect(x - 27, y - 8, 54, 6);
      ctx.fillStyle = '#5e4730';
      ctx.fillRect(x - 25, y + 2, 50, 4);
      ctx.fillRect(x - 22, y + 12, 44, 3);
      ctx.fillStyle = '#d8a65b';
      ctx.fillRect(x - 33, y - 5, 5, 31);
      ctx.fillRect(x + 28, y - 5, 5, 31);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(x - 31, y - 4, 2, 12);
      ctx.fillRect(x + 29, y - 4, 2, 12);
      if (open) {
        ctx.save();
        ctx.translate(x, y - 14);
        ctx.rotate(-0.28);
        ctx.fillStyle = '#2a201d';
        ctx.fillRect(-35, -18, 70, 20);
        ctx.fillStyle = '#9a6843';
        ctx.fillRect(-31, -15, 62, 14);
        ctx.fillStyle = '#d39a55';
        ctx.fillRect(-31, -15, 62, 5);
        ctx.fillStyle = '#5e4730';
        ctx.fillRect(-27, -6, 54, 4);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(-4, -14, 8, 12);
        ctx.restore();
        for (let i = 0; i < 7; i++) {
          const cx = x - 21 + i * 7;
          const cy = y - 3 + Math.sin(i * 2) * 3;
          ctx.fillStyle = '#6c4523'; ctx.fillRect(cx - 3, cy - 5, 7, 10);
          ctx.fillStyle = '#ffc36b'; ctx.fillRect(cx - 2, cy - 4, 5, 8);
          ctx.fillStyle = '#fff0a8'; ctx.fillRect(cx - 1, cy - 3, 2, 5);
        }
        ctx.fillStyle = '#58e1d2';
        ctx.fillRect(x - 10, y - 7, 6, 6);
        ctx.fillStyle = '#c69aff';
        ctx.fillRect(x + 5, y - 5, 6, 6);
      } else {
        ctx.fillStyle = '#2a201d';
        ctx.fillRect(x - 34, y - 27, 68, 20);
        ctx.fillStyle = '#9a6843';
        ctx.fillRect(x - 30, y - 24, 60, 15);
        ctx.fillStyle = '#d39a55';
        ctx.fillRect(x - 30, y - 24, 60, 5);
        ctx.fillStyle = '#5e4730';
        ctx.fillRect(x - 28, y - 11, 56, 4);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(x - 7, y - 21, 14, 16);
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(x - 3, y - 18, 6, 9);
        ctx.fillStyle = '#58e1d2';
        ctx.fillRect(x - 2, y - 16, 4, 4);
      }
      ctx.fillStyle = '#ffc36b';
      ctx.globalAlpha = 0.5 + Math.sin(elapsed * 4) * 0.2;
      ctx.fillRect(x - 26, y - 34, 3, 3); ctx.fillRect(x + 23, y - 31, 3, 3); ctx.fillRect(x + 30, y - 12, 2, 2);
      ctx.globalAlpha = 1;
      if (!open && Math.random() < 0.12) addParticle(x + random(-28, 28), y - random(20, 55), '#ffc36b', 0.8, 2, 0, -20);
    } else if (roomType === 'rest') {
      const x = W / 2;
      const y = 185;
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + 30, 52, 12, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(101,227,177,.08)';
      ctx.beginPath();
      ctx.arc(x, y, 62 + Math.sin(elapsed * 2) * 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3c2b25';
      ctx.fillRect(x - 24, y + 16, 48, 9);
      ctx.fillRect(x - 18, y + 10, 9, 18);
      ctx.fillRect(x + 9, y + 10, 9, 18);
      ctx.fillStyle = '#ff756c';
      const flame = Math.sin(elapsed * 9) * 4;
      ctx.fillRect(x - 13, y - 12, 26, 30);
      ctx.fillRect(x - 8, y - 24 - flame, 16, 25);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(x - 7, y - 4, 14, 19);
      ctx.fillRect(x - 3, y - 15 - flame, 6, 18);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(x - 2, y + 1, 4, 9);
      if (Math.random() < 0.12) addParticle(x + random(-8, 8), y - 22, '#ffc36b', 0.7, 2, random(-6, 6), -30);
    } else if (roomType === 'shop') {
      const x = W / 2;
      const y = 185;
      const bob = Math.sin(elapsed * 2.2) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,.36)';
      ctx.beginPath();
      ctx.ellipse(x, y + 36, 78, 13, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,195,107,.08)';
      ctx.beginPath();
      ctx.arc(x, y, 86 + Math.sin(elapsed * 2) * 3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#33271f';
      ctx.fillRect(x - 78, y - 58, 12, 94);
      ctx.fillRect(x + 66, y - 58, 12, 94);
      ctx.fillStyle = '#6f4932';
      ctx.fillRect(x - 82, y - 62, 164, 13);
      ctx.fillStyle = '#b8844e';
      ctx.fillRect(x - 76, y - 60, 152, 5);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(x - 70, y - 48, 14, 18);
      ctx.fillRect(x + 56, y - 48, 14, 18);
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.fillStyle = '#171b22';
      ctx.fillRect(-22, -32, 44, 48);
      ctx.fillStyle = '#5c4335';
      ctx.fillRect(-18, -28, 36, 39);
      ctx.fillStyle = '#9a6843';
      ctx.fillRect(-18, -28, 10, 36);
      ctx.fillStyle = '#2a201d';
      ctx.fillRect(-12, -26, 5, 30);
      ctx.fillRect(8, -26, 5, 30);
      ctx.fillStyle = '#c99a62';
      ctx.fillRect(-2, -18, 4, 4);
      ctx.fillRect(-2, -7, 4, 4);
      ctx.fillRect(-2, 4, 4, 4);
      ctx.fillStyle = '#d6b58f';
      ctx.fillRect(-16, -43, 5, 9);
      ctx.fillRect(12, -43, 5, 9);
      ctx.fillRect(-13, -48, 26, 21);
      ctx.fillStyle = '#1b2028';
      ctx.fillRect(-17, -57, 34, 12);
      ctx.fillRect(-10, -65, 20, 10);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(-14, -54, 28, 4);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(7, -55, 5, 5);
      ctx.fillStyle = '#2a201d';
      ctx.fillRect(-10, -44, 7, 2);
      ctx.fillRect(4, -44, 7, 2);
      ctx.fillRect(-7, -40, 4, 4);
      ctx.fillRect(5, -40, 4, 4);
      ctx.fillStyle = '#e7d3b5';
      ctx.fillRect(-5, -32, 11, 4);
      ctx.fillStyle = '#7a5540';
      ctx.fillRect(-3, -30, 7, 2);
      const wave = Math.sin(elapsed * 4) * 4;
      ctx.fillStyle = '#5c4335';
      ctx.fillRect(17, -20, 10, 24);
      ctx.fillRect(20, -26 - wave, 8, 12);
      ctx.fillStyle = '#d6b58f';
      ctx.fillRect(21, -31 - wave, 7, 8);
      ctx.fillStyle = '#5c4335';
      ctx.fillRect(-28, -18, 9, 22);
      ctx.fillStyle = '#d6b58f';
      ctx.fillRect(-30, -3, 8, 7);
      ctx.fillStyle = '#3c2b20';
      ctx.fillRect(-42, -8, 4, 17);
      ctx.fillRect(-34, -8, 4, 17);
      ctx.fillRect(-43, -12, 14, 5);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(-40, -7, 8, 11);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(-38, -5, 4, 6);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(-30, -3, 8, 8);
      ctx.restore();
      ctx.fillStyle = '#201b18';
      ctx.fillRect(x - 70, y + 13, 140, 26);
      ctx.fillStyle = '#805737';
      ctx.fillRect(x - 65, y + 13, 130, 9);
      ctx.fillStyle = '#b8844e';
      ctx.fillRect(x - 65, y + 13, 130, 4);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(x - 48, y - 2, 10, 15);
      ctx.fillStyle = '#a99aff';
      ctx.fillRect(x - 25, y - 5, 10, 18);
      ctx.fillStyle = '#ff9466';
      ctx.fillRect(x - 2, y, 10, 13);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(x + 27, y - 7, 13, 20);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(x + 31, y - 3, 5, 9);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(x + 45, y + 8, 6, 4);
      ctx.fillRect(x + 52, y + 10, 5, 3);
      if (Math.random() < 0.06) addParticle(x + random(-50, 50), y - random(10, 45), '#ffc36b', 0.7, 2, 0, -18);
    }
    if (roomType === 'forge') {
      const x = W / 2;
      const y = 185;
      const glow = 0.2 + Math.sin(elapsed * 4) * 0.08;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(x, y + 45, 82, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,148,102,${glow})`;
      ctx.beginPath(); ctx.arc(x, y - 5, 78 + Math.sin(elapsed * 3) * 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1a1112'; ctx.fillRect(x - 60, y - 45, 120, 88);
      ctx.fillStyle = '#49312a'; ctx.fillRect(x - 52, y - 38, 104, 72);
      ctx.fillStyle = '#6f4932'; ctx.fillRect(x - 44, y - 30, 88, 55);
      ctx.fillStyle = '#ff9466'; ctx.fillRect(x - 31, y - 21, 62, 37);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(x - 23, y - 14, 46, 23);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(x - 13, y - 8, 26, 12);
      ctx.fillStyle = '#2b211d'; ctx.fillRect(x - 68, y + 25, 136, 19);
      ctx.fillStyle = '#a97842'; ctx.fillRect(x - 62, y + 25, 124, 6);
      ctx.fillStyle = '#1a1112'; ctx.fillRect(x - 46, y - 61, 20, 22); ctx.fillRect(x + 26, y - 61, 20, 22);
      ctx.fillStyle = '#ff9466'; ctx.fillRect(x - 42, y - 57, 12, 14); ctx.fillRect(x + 30, y - 57, 12, 14);
      for (let i = 0; i < 5; i++) {
        const sparkX = x + Math.sin(elapsed * 2 + i * 2) * 48;
        const sparkY = y - 30 - ((elapsed * 25 + i * 17) % 55);
        ctx.fillStyle = i % 2 ? '#ffc36b' : '#ff9466';
        ctx.fillRect(Math.round(sparkX), Math.round(sparkY), 3, 3);
      }
      ctx.fillStyle = '#ffc36b'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText('STAR FORGE', x, y + 65); ctx.textAlign = 'left';
    } else if (roomType === 'carnival') {
      drawMiniMerchantAt(305, 185, 0.82);
      drawLotteryMachineAt(480, 185, 0.82);
      drawLuckyWheelAt(655, 185, 0.82);
    } else if (roomType === 'lottery') {
      drawLotteryMachineAt(W / 2, 185, 1.15);
    } else if (roomType === 'wheel') {
      drawLuckyWheelAt(W / 2, 185, 1.15);
    } else if (roomType === 'blackmarket') {
      drawBlackMerchantAt(W / 2, 185, 1.15);
    }
  }

  function drawHazards() {
    for (const hazard of hazards) {
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      if (hazard.timer > 0) {
        const progress = 1 - hazard.timer / hazard.max;
        ctx.strokeStyle = `rgba(255,117,108,${0.4 + progress * 0.5})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, hazard.r, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,117,108,${progress * 0.14})`;
        ctx.beginPath();
        ctx.arc(0, 0, hazard.r * progress, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255,94,79,${clamp(-hazard.timer * 2, 0, 0.55)})`;
        ctx.beginPath();
        ctx.arc(0, 0, hazard.r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ffbd8a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, hazard.r * clamp(-hazard.timer * 3, 0, 1), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawMenuScene() {
    player.x = W / 2;
    player.y = H / 2 + 75;
    player.angle = -0.45;
    player.moving = false;
    drawPlayer();
    drawEnemyShape('slime', W / 2 - 235, H / 2 + 88, 1, 0, elapsed, '#80d45e', false);
    drawEnemyShape('bat', W / 2 + 220, H / 2 + 30 + Math.sin(elapsed * 2) * 10, 1, 0, elapsed, '#b38aff', false);
    drawEnemyShape('gunner', W / 2 + 255, H / 2 + 145, 1, 0, elapsed, '#ff9466', false);
    for (let i = 0; i < 14; i++) {
      const x = hash(i, 2) * W;
      const y = (hash(i, 8) * H + elapsed * (8 + i % 4)) % H;
      ctx.fillStyle = i % 3 ? 'rgba(184,243,107,.24)' : 'rgba(88,225,210,.25)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawMeleeArc() {
    if (player.meleeTimer <= 0 || getCurrentWeapon().type !== 'melee') return;
    const progress = 1 - player.meleeTimer / 0.24;
    const radius = getWeaponStats().range;
    const sweepDirection = Math.cos(player.meleeAngle) < 0 ? -1 : 1;
    const angle = player.meleeAngle + (progress - 0.5) * 2.1 * sweepDirection;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.globalAlpha = (1 - progress) * 0.7;
    const gradient = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
    gradient.addColorStop(0, 'rgba(88,225,210,0)');
    gradient.addColorStop(0.65, 'rgba(88,225,210,.22)');
    gradient.addColorStop(1, 'rgba(184,243,107,.02)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, angle - 1.15, angle + 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#baf9ef';
    ctx.lineWidth = 5 - progress * 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.9, angle - 1.05, angle + 1.05);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(88,225,210,.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.68, angle - 1.1, angle + 1.1);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayer() {
    const p = player;
    if (p.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0 && state === 'playing') ctx.globalAlpha = 0.5;
    const direction = Math.round((((p.angle % TAU) + TAU) % TAU) / (Math.PI / 4)) % 8;
    const front = direction >= 1 && direction <= 3;
    const back = direction >= 5 && direction <= 7;
    const side = direction === 0 || direction === 4;
    const face = direction === 0 ? 1 : direction === 4 ? -1 : front ? (direction === 1 ? 1 : direction === 3 ? -1 : 0) : 0;
    const anchors = [{ x: 16, y: -8 }, { x: 13, y: 1 }, { x: 0, y: 10 }, { x: -13, y: 1 }, { x: -16, y: -8 }, { x: -13, y: -16 }, { x: 0, y: -18 }, { x: 13, y: -16 }];

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.scale(1.12, 1.12);
    ctx.fillStyle = 'rgba(0,0,0,.36)';
    ctx.beginPath();
    ctx.ellipse(0, 20, p.dashTimer > 0 ? 27 : 21, 6, 0, 0, TAU);
    ctx.fill();
    if (p.charging && getCurrentWeapon().charge) {
      const ratio = clamp(p.chargeTimer / getCurrentWeapon().charge, 0, 1);
      ctx.strokeStyle = 'rgba(101,227,177,' + (0.35 + ratio * 0.55) + ')';
      ctx.lineWidth = 2 + ratio * 2;
      ctx.beginPath();
      ctx.arc(0, -4, 28 + ratio * 10, -Math.PI / 2, -Math.PI / 2 + TAU * ratio);
      ctx.stroke();
      if (Math.random() < 0.25) addParticle(p.x + random(-22, 22), p.y + random(-24, 18), '#65e3b1', 0.35, 2, 0, -20);
    }

    const bob = p.moving ? Math.sin(elapsed * 18) * 1.4 : Math.sin(elapsed * 3) * 0.6;
    const step = p.moving ? Math.sin(elapsed * 18) * 3 : 0;
    ctx.translate(0, bob);
    if (p.dashTimer > 0) ctx.scale(1.1, 0.92);
    else if (p.landingTimer > 0) {
      const squash = p.landingTimer / 0.18;
      ctx.scale(1 + squash * 0.08, 1 - squash * 0.1);
      ctx.translate(0, squash * 3);
    } else if (p.moving) ctx.rotate(p.moveX * 0.025);
    if (p.switchPose > 0) ctx.rotate(Math.sin((1 - p.switchPose / 0.28) * Math.PI) * -0.06);
    if (p.hitFlash > 0) ctx.rotate(Math.sin(elapsed * 45) * p.hitFlash * 0.08);

    const backX = -Math.cos(p.angle);
    const backY = -Math.sin(p.angle);
    const scarfWave = Math.sin(elapsed * 8) * 3 + (p.moving ? Math.sin(elapsed * 18) * 4 : 0);
    ctx.fillStyle = '#111e27';
    ctx.fillRect(backX * 15 - 7, -16 + backY * 15, 14, 22);
    ctx.fillStyle = '#304a52';
    ctx.fillRect(backX * 17 - 5, -15 + backY * 17, 10, 18);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(backX * 18 - 5, -5 + backY * 18, 10, 4);
    ctx.fillStyle = '#172a33';
    ctx.fillRect(backX * 24 - 6 + scarfWave, -8 + backY * 24, 10, 6);
    ctx.fillRect(backX * 20 - 4, -12 + backY * 20 - scarfWave * 0.5, 8, 5);

    const legShift = side ? face * step * 0.55 : step;
    ctx.fillStyle = '#07121b';
    ctx.fillRect(-12, -3, 9, 20 + legShift);
    ctx.fillRect(3, -3, 9, 20 - legShift);
    ctx.fillStyle = '#263d48';
    ctx.fillRect(-10, -2, 7, 15 + legShift);
    ctx.fillRect(3, -2, 7, 15 - legShift);
    ctx.fillStyle = '#3e5b64';
    ctx.fillRect(-10, 2, 7, 6 + legShift);
    ctx.fillRect(3, 2, 7, 6 - legShift);
    ctx.fillStyle = '#0b1820';
    ctx.fillRect(-11, 13 + legShift, 9, 7);
    ctx.fillRect(2, 13 - legShift, 9, 7);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(-11, 17 + legShift, 9, 2);
    ctx.fillRect(2, 17 - legShift, 9, 2);
    ctx.fillStyle = '#172c35';
    ctx.fillRect(-10, 8 + legShift, 7, 5);
    ctx.fillRect(3, 8 - legShift, 7, 5);

    const farArmX = direction === 0 ? -13 : direction === 4 ? 13 : -13;
    ctx.fillStyle = '#172a33';
    ctx.fillRect(farArmX, -13, 7, 22);
    ctx.fillStyle = '#3e5b64';
    ctx.fillRect(farArmX + 1, -11, 5, 14);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(farArmX + 1, 5, 5, 6);

    ctx.fillStyle = '#07121b';
    ctx.fillRect(back ? -13 : -14, -17, back ? 26 : 28, 31);
    ctx.fillStyle = '#e7f1e9';
    ctx.fillRect(back ? -10 : -11, -14, back ? 20 : 22, 24);
    ctx.fillStyle = '#b7c9c7';
    ctx.fillRect(back ? -10 : -11, 3, back ? 20 : 22, 7);
    ctx.fillStyle = '#243c46';
    ctx.fillRect(back ? -10 : -11, -12, 7, 20);
    ctx.fillStyle = '#344f59';
    ctx.fillRect(back ? -8 : -9, -11, 5, 15);
    ctx.fillStyle = '#b8f36b';
    ctx.fillRect(back ? -10 : -11, -13, 6, 4);
    ctx.fillRect(back ? 5 : 6, -10, 5, 11);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(1, -8, 6, 5);
    ctx.fillStyle = '#263d48';
    ctx.fillRect(-15, -15, 7, 10);
    ctx.fillRect(8, -15, 7, 10);
    ctx.fillStyle = '#6f8d8c';
    ctx.fillRect(-14, -14, 5, 3);
    ctx.fillRect(9, -14, 5, 3);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-14, -6, 3, 3);
    ctx.fillStyle = '#172c35';
    ctx.fillRect(-12, 6, 24, 4);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-2, 6, 4, 4);

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(-9, -12, 2, 12);
    ctx.fillRect(-7, -31, 11, 1);
    ctx.fillRect(-10, 1, 2, 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#6f8d8c';
    ctx.fillRect(7, -8, 2, 8);
    ctx.fillRect(-12, -10, 2, 7);
    ctx.fillStyle = '#172a33';
    ctx.fillRect(-8, 9, 5, 2);
    ctx.fillRect(4, 9, 5, 2);
    ctx.fillStyle = '#b8f36b';
    ctx.fillRect(-9, -16, 2, 2);
    ctx.fillRect(8, -13, 2, 2);
    ctx.fillStyle = '#0c1b24';
    ctx.fillRect(-7, 10, 5, 5);
    ctx.fillRect(3, 10, 5, 5);
    ctx.fillStyle = '#496671';
    ctx.fillRect(-6, 10, 3, 3);
    ctx.fillRect(4, 10, 3, 3);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(side ? (face === 1 ? 6 : -9) : -5, -20, side ? 4 : 10, 2);
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.32;
    ctx.fillRect(-8, -33, 2, 2);
    ctx.fillRect(6, -29, 2, 2);
    ctx.globalAlpha = 1;

    if (back) {
      ctx.fillStyle = '#172a33';
      ctx.fillRect(-9, -10, 18, 19);
      ctx.fillStyle = '#3f626a';
      ctx.fillRect(-7, -8, 14, 14);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(-5, -6, 10, 3);
      ctx.fillStyle = '#b8f36b';
      ctx.fillRect(-2, -1, 4, 5);
    } else {
      ctx.fillStyle = '#263d48';
      ctx.fillRect(-13, -14, 6, 17);
      ctx.fillStyle = '#496671';
      ctx.fillRect(-12, -12, 4, 10);
    }

    ctx.fillStyle = '#07121b';
    ctx.fillRect(-12, -34, 24, 21);
    ctx.fillStyle = '#263d48';
    ctx.fillRect(-10, -32, 20, 17);
    ctx.fillStyle = '#3c5660';
    ctx.fillRect(-9, -32, 18, 5);
    ctx.fillStyle = '#617d84';
    ctx.fillRect(-8, -31, 12, 1);
    ctx.fillRect(-10, -29, 2, 7);
    ctx.fillStyle = '#172a33';
    ctx.fillRect(7, -29, 2, 9);
    ctx.fillRect(-6, -18, 12, 2);
    ctx.fillStyle = '#ffc36b';
    ctx.fillRect(-10, -19, 2, 2);
    if (!back) {
      ctx.fillStyle = '#e7f1e9';
      ctx.fillRect(side ? (face === 1 ? -2 : -8) : -8, -27, side ? 10 : 16, 9);
      ctx.fillStyle = '#d6b58f';
      ctx.fillRect(side ? (face === 1 ? 2 : -8) : -6, -25, side ? 6 : 12, 6);
      const blink = Math.sin(elapsed * 0.8) > 0.988;
      if (p.hitFlash > 0) {
        ctx.fillStyle = '#6e2f3c';
        const ex = side ? (face === 1 ? 4 : -6) : -5;
        ctx.fillRect(ex, -24, 2, 2); ctx.fillRect(ex + 3, -21, 2, 2);
        ctx.fillRect(ex + 3, -24, 2, 2); ctx.fillRect(ex, -21, 2, 2);
      } else {
        ctx.fillStyle = blink ? '#d6b58f' : '#0c2029';
        ctx.fillRect(side ? (face === 1 ? 4 : -6) : -5, -23, 3, blink ? 1 : 3);
        if (!side) ctx.fillRect(3, -23, 3, blink ? 1 : 3);
      }
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(side ? (face === 1 ? -1 : -10) : -10, -30, side ? 11 : 20, 6);
      ctx.fillStyle = '#bff9ed';
      ctx.fillRect(side ? (face === 1 ? 3 : -8) : -7, -29, side ? 5 : 14, 2);
    } else {
      ctx.fillStyle = '#172a33';
      ctx.fillRect(-8, -27, 16, 10);
      ctx.fillStyle = '#3f626a';
      ctx.fillRect(-6, -25, 12, 6);
    }
    ctx.fillStyle = '#b8f36b';
    ctx.fillRect(-6, -35, 12, 3);
    ctx.fillRect(-9, -32, 3, 5);
    ctx.fillStyle = '#ff9466';
    ctx.fillRect(back ? -9 : 7, -27, 6, 3);

    const nearArmX = direction === 0 ? 13 : direction === 4 ? -13 : face >= 0 ? 13 : -13;
    ctx.fillStyle = '#07121b';
    ctx.fillRect(nearArmX, -13, 7, 20);
    ctx.fillStyle = '#5c4335';
    ctx.fillRect(nearArmX + 1, -11, 5, 13);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(nearArmX + 1, 4, 5, 6);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(nearArmX + 1, 8, 5, 2);

    if (p.hitFlash > 0) {
      ctx.globalAlpha = p.hitFlash * 4;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-14, -35, 28, 58);
    }

    const anchor = anchors[direction];
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    drawHeldWeapon(p);
    ctx.restore();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawHeldWeapon(p) {
    const weapon = getCurrentWeapon();
    ctx.save();
    ctx.scale(1.12, 1.12);
    const switchArc = p.switchPose > 0 ? Math.sin((1 - p.switchPose / 0.28) * Math.PI) : 0;
    ctx.translate(0, -5 + switchArc * 6);
    ctx.rotate(p.angle - switchArc * 0.75);
    const chargePull = p.charging && weapon.charge ? p.chargeTimer / weapon.charge : 0;
    ctx.translate(-p.muzzle * 90 - chargePull * 13, 0);
    if (Math.cos(p.angle - switchArc * 0.75) < 0) ctx.scale(1, -1);
    ctx.fillStyle = '#07121b';
    ctx.fillRect(-9, -5, 13, 10);
    ctx.fillStyle = '#d6b58f';
    ctx.fillRect(-5, -3, 8, 6);
    ctx.fillStyle = '#58e1d2';
    ctx.fillRect(-5, 2, 8, 2);
    const id = player.weapons[player.currentWeapon];
    if (weapon.type === 'melee') {
      if (p.meleeTimer > 0) ctx.rotate((1 - p.meleeTimer / 0.24 - 0.5) * (id === 'blades' ? 2.8 : id === 'spear' ? 1.2 : 2.1));
      else ctx.rotate(id === 'spear' ? -0.18 : -0.55);
      if (id === 'hammer') {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-10, -5, 30, 10);
        ctx.fillStyle = '#6f4932';
        ctx.fillRect(-7, -3, 26, 6);
        ctx.fillStyle = '#ffb36b';
        ctx.fillRect(15, -17, 24, 34);
        ctx.fillStyle = '#d98c4f';
        ctx.fillRect(19, -13, 16, 26);
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(20, -10, 5, 20);
        ctx.fillStyle = '#3c2b20';
        ctx.fillRect(12, -8, 6, 16);
      } else if (id === 'spear') {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-16, -4, 34, 8);
        ctx.fillStyle = '#3e6b52';
        ctx.fillRect(-13, -2, 52, 4);
        ctx.fillStyle = '#65e3b1';
        ctx.fillRect(35, -8, 19, 16);
        ctx.fillStyle = '#d9fff2';
        ctx.fillRect(48, -5, 12, 10);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(29, -7, 5, 14);
      } else if (id === 'blades') {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-8, -11, 16, 22);
        ctx.fillStyle = '#5c3249';
        ctx.fillRect(-5, -8, 10, 16);
        ctx.fillStyle = '#ff7aa8';
        ctx.fillRect(5, -17, 35, 8);
        ctx.fillRect(5, 9, 35, 8);
        ctx.fillStyle = '#ffd7e5';
        ctx.fillRect(14, -16, 26, 3);
        ctx.fillRect(14, 10, 26, 3);
        ctx.fillStyle = '#ffe48a';
        ctx.fillRect(3, -5, 5, 10);
      } else if (id === 'scythe') {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-14, -4, 48, 8);
        ctx.fillStyle = '#3c2b45';
        ctx.fillRect(-11, -2, 41, 4);
        ctx.fillStyle = '#c69aff';
        ctx.fillRect(24, -29, 13, 40);
        ctx.fillRect(36, -35, 29, 11);
        ctx.fillRect(56, -29, 11, 21);
        ctx.fillStyle = '#e2d8ff';
        ctx.fillRect(27, -27, 5, 35);
        ctx.fillRect(39, -33, 23, 3);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(18, -8, 8, 16);
      } else if (id === 'gauntlets') {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-11, -15, 27, 30);
        ctx.fillRect(13, -11, 21, 22);
        ctx.fillStyle = '#6f4932';
        ctx.fillRect(-8, -12, 20, 24);
        ctx.fillRect(16, -8, 14, 16);
        ctx.fillStyle = '#ffb36b';
        ctx.fillRect(-5, -10, 14, 6);
        ctx.fillRect(19, -6, 9, 5);
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(-1, -9, 6, 3);
        ctx.fillRect(22, -5, 4, 2);
        ctx.fillStyle = '#ff6377';
        ctx.fillRect(-9, 7, 21, 4);
      } else {
        ctx.fillStyle = '#07121b';
        ctx.fillRect(-7, -5, 20, 10);
        ctx.fillStyle = '#263d48';
        ctx.fillRect(-4, -4, 15, 8);
        ctx.fillStyle = '#58e1d2';
        ctx.fillRect(7, -10, 6, 20);
        ctx.fillStyle = '#b8f36b';
        ctx.fillRect(12, -8, 5, 16);
        ctx.fillStyle = '#d9fff2';
        ctx.fillRect(17, -5, 30, 10);
        ctx.fillRect(43, -3, 10, 6);
        ctx.fillStyle = '#58e1d2';
        ctx.fillRect(20, -3, 26, 3);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(-8, -7, 5, 14);
      }
      const meleeQuality = rarityInfo(getWeaponRarity());
      ctx.fillStyle = meleeQuality.color;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(id === 'spear' ? 39 : id === 'hammer' ? 20 : 18, id === 'hammer' ? -14 : -6, 3, 3);
      ctx.fillRect(id === 'spear' ? 48 : id === 'hammer' ? 30 : 28, id === 'hammer' ? 8 : 3, 2, 2);
      ctx.globalAlpha = 1;
      if (p.meleeTimer > 0) {
        ctx.fillStyle = 'rgba(184,243,107,.25)';
        ctx.fillRect(45, -12, 22, 24);
        ctx.fillStyle = '#efffcf';
        ctx.fillRect(49, -3, 23, 6);
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#07121b';
    if (id === 'rail') {
      ctx.fillRect(-12, -7, 20, 14);
      ctx.fillRect(-2, -8, 48, 14);
      ctx.fillRect(42, -5, 34, 9);
      ctx.fillRect(74, -6, 8, 11);
      ctx.fillStyle = '#334f5b';
      ctx.fillRect(-9, -5, 16, 10);
      ctx.fillRect(0, -6, 43, 11);
      ctx.fillStyle = '#617581';
      ctx.fillRect(7, -7, 30, 3);
      ctx.fillStyle = '#a99aff';
      ctx.fillRect(15, -3, 22, 4);
      ctx.fillRect(48, -3, 24, 3);
      ctx.fillStyle = '#e2d8ff';
      ctx.fillRect(76, -3, 4, 5);
      ctx.fillStyle = '#182d36';
      ctx.fillRect(8, 4, 9, 10);
    } else if (id === 'scatter') {
      ctx.fillRect(-10, -9, 20, 17);
      ctx.fillRect(-2, -10, 36, 19);
      ctx.fillRect(31, -8, 28, 8);
      ctx.fillRect(31, 2, 28, 8);
      ctx.fillStyle = '#5c4335';
      ctx.fillRect(-7, -7, 16, 13);
      ctx.fillRect(0, -8, 31, 15);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(12, -5, 14, 5);
      ctx.fillStyle = '#a66b47';
      ctx.fillRect(34, -6, 22, 4);
      ctx.fillRect(34, 4, 22, 4);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(55, -6, 5, 4);
      ctx.fillRect(55, 4, 5, 4);
      ctx.fillStyle = '#182d36';
      ctx.fillRect(7, 5, 9, 10);
    } else if (id === 'smg') {
      ctx.fillRect(-8, -8, 17, 15);
      ctx.fillRect(-1, -9, 30, 17);
      ctx.fillRect(26, -6, 19, 11);
      ctx.fillStyle = '#2f5b50';
      ctx.fillRect(-5, -6, 14, 11);
      ctx.fillRect(1, -7, 25, 13);
      ctx.fillStyle = '#65e3b1';
      ctx.fillRect(10, -4, 11, 4);
      ctx.fillStyle = '#1c3c35';
      ctx.fillRect(8, 5, 8, 12);
      ctx.fillRect(17, 4, 6, 8);
      ctx.fillStyle = '#d9ffe9';
      ctx.fillRect(42, -3, 4, 5);
    } else if (id === 'revolver') {
      ctx.fillRect(-12, -8, 20, 16);
      ctx.fillRect(2, -7, 34, 13);
      ctx.fillRect(34, -5, 18, 9);
      ctx.fillStyle = '#6f5736';
      ctx.fillRect(-9, -5, 14, 10);
      ctx.fillRect(4, -5, 27, 9);
      ctx.fillStyle = '#ffd36b';
      ctx.fillRect(12, -3, 12, 4);
      ctx.fillStyle = '#3c2b20';
      ctx.fillRect(-6, 5, 9, 13);
      ctx.fillRect(1, 5, 6, 8);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(49, -3, 4, 5);
    } else if (id === 'crossbow') {
      ctx.fillRect(-20, -6, 42, 12);
      ctx.fillRect(16, -3, 34, 6);
      ctx.fillStyle = '#3e6b52';
      ctx.fillRect(-17, -4, 34, 8);
      ctx.fillStyle = '#9bd47a';
      ctx.fillRect(-8, -17, 6, 34);
      ctx.fillRect(5, -14, 6, 28);
      ctx.fillStyle = '#d9f7c2';
      ctx.fillRect(-6, -15, 15, 2);
      ctx.fillRect(-6, 13, 15, 2);
      ctx.fillStyle = '#65e3b1';
      ctx.fillRect(12, -1, 36, 2);
      ctx.fillStyle = '#e7fff2';
      ctx.fillRect(43, -3, 8, 6);
    } else if (id === 'grenade') {
      ctx.fillRect(-14, -11, 24, 22);
      ctx.fillRect(3, -12, 38, 24);
      ctx.fillRect(36, -9, 19, 18);
      ctx.fillStyle = '#6f4932';
      ctx.fillRect(-11, -8, 18, 16);
      ctx.fillRect(5, -9, 31, 18);
      ctx.fillStyle = '#ff9466';
      ctx.fillRect(12, -5, 16, 7);
      ctx.fillStyle = '#3c2b20';
      ctx.fillRect(-2, 9, 11, 12);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(51, -6, 6, 11);
    } else if (id === 'laser') {
      ctx.fillRect(-16, -7, 22, 14);
      ctx.fillRect(-2, -8, 48, 15);
      ctx.fillRect(43, -5, 30, 9);
      ctx.fillStyle = '#2b5357';
      ctx.fillRect(-13, -4, 17, 8);
      ctx.fillRect(0, -5, 40, 10);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(8, -3, 24, 4);
      ctx.fillRect(46, -2, 23, 3);
      ctx.fillStyle = '#d9fff7';
      ctx.fillRect(68, -3, 6, 5);
      ctx.fillStyle = '#182d36';
      ctx.fillRect(4, 6, 9, 10);
    } else if (id === 'burst') {
      ctx.fillRect(-15, -8, 23, 16);
      ctx.fillRect(0, -9, 38, 18);
      ctx.fillRect(34, -7, 20, 14);
      ctx.fillStyle = '#6f5736';
      ctx.fillRect(-12, -5, 18, 10);
      ctx.fillRect(2, -6, 31, 12);
      ctx.fillStyle = '#ffd36b';
      ctx.fillRect(12, -3, 17, 5);
      ctx.fillRect(38, -4, 12, 7);
      ctx.fillStyle = '#3c2b20';
      ctx.fillRect(-4, 6, 10, 13);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(51, -3, 5, 5);
      ctx.fillStyle = '#b8844e';
      ctx.fillRect(21, -10, 5, 4);
      ctx.fillRect(30, -10, 5, 4);
    } else if (id === 'rocket') {
      ctx.fillRect(-20, -12, 32, 24);
      ctx.fillRect(4, -13, 48, 26);
      ctx.fillRect(47, -10, 22, 20);
      ctx.fillStyle = '#4f5b45';
      ctx.fillRect(-17, -9, 25, 18);
      ctx.fillRect(7, -10, 39, 20);
      ctx.fillStyle = '#ff9466';
      ctx.fillRect(16, -6, 22, 10);
      ctx.fillRect(50, -7, 15, 13);
      ctx.fillStyle = '#2b211d';
      ctx.fillRect(-2, 10, 12, 12);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(63, -5, 7, 9);
      ctx.fillStyle = '#b8f36b';
      ctx.fillRect(-23, -8, 5, 16);
    } else if (id === 'plasma') {
      ctx.fillRect(-18, -10, 27, 20);
      ctx.fillRect(0, -12, 40, 24);
      ctx.fillRect(36, -8, 25, 16);
      ctx.fillStyle = '#3c3157';
      ctx.fillRect(-15, -7, 21, 14);
      ctx.fillRect(2, -9, 33, 18);
      ctx.fillStyle = '#a99aff';
      ctx.fillRect(9, -5, 20, 8);
      ctx.fillRect(40, -4, 17, 6);
      ctx.fillStyle = '#e2d8ff';
      ctx.fillRect(55, -3, 7, 5);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(-8, 7, 10, 11);
      ctx.fillRect(8, 7, 7, 8);
    } else if (id === 'frost') {
      ctx.fillRect(-16, -10, 24, 20); ctx.fillRect(0, -11, 42, 22); ctx.fillRect(38, -8, 27, 7); ctx.fillRect(38, 2, 27, 7);
      ctx.fillStyle = '#31556b'; ctx.fillRect(-13, -7, 18, 14); ctx.fillRect(2, -8, 35, 16);
      ctx.fillStyle = '#8fd8ff'; ctx.fillRect(8, -5, 20, 4); ctx.fillRect(8, 2, 20, 4);
      ctx.fillStyle = '#d9f6ff'; ctx.fillRect(13, -4, 12, 2); ctx.fillRect(13, 3, 12, 2);
      ctx.fillStyle = '#1c3c35'; ctx.fillRect(-3, 7, 11, 13);
      ctx.fillStyle = '#fff'; ctx.fillRect(61, -7, 5, 5); ctx.fillRect(61, 3, 5, 5);
      ctx.fillStyle = '#8fd8ff'; ctx.fillRect(30, -13, 5, 4); ctx.fillRect(42, -13, 5, 4);
    } else if (id === 'carbine') {
      ctx.fillRect(-14, -8, 23, 16); ctx.fillRect(0, -7, 46, 14); ctx.fillRect(42, -5, 26, 10);
      ctx.fillStyle = '#5e4730'; ctx.fillRect(-11, -5, 18, 10); ctx.fillRect(2, -4, 39, 8);
      ctx.fillStyle = '#ffd36b'; ctx.fillRect(10, -2, 18, 3); ctx.fillRect(48, -2, 13, 3);
      ctx.fillStyle = '#2b211d'; ctx.fillRect(5, 6, 9, 13); ctx.fillRect(17, 5, 6, 8);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(64, -3, 5, 5);
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(29, -9, 5, 4); ctx.fillRect(37, -9, 5, 4);
    } else if (id === 'flame') {
      ctx.fillRect(-18, -11, 28, 22); ctx.fillRect(2, -10, 43, 20); ctx.fillRect(41, -8, 23, 16);
      ctx.fillStyle = '#4f3a2b'; ctx.fillRect(-15, -8, 22, 16); ctx.fillRect(4, -7, 36, 14);
      ctx.fillStyle = '#ff9466'; ctx.fillRect(11, -4, 18, 7); ctx.fillRect(45, -4, 13, 7);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(17, -2, 9, 3);
      ctx.fillStyle = '#2b211d'; ctx.fillRect(-2, 9, 12, 13); ctx.fillRect(12, 8, 8, 9);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(60, -5, 6, 9);
      ctx.fillStyle = '#ff6377'; ctx.fillRect(-9, -13, 6, 4);
    } else if (id === 'chakram') {
      ctx.fillStyle = '#07121b'; ctx.fillRect(-8, -16, 22, 32); ctx.fillRect(8, -11, 13, 22);
      ctx.fillStyle = '#65e3b1'; ctx.fillRect(-4, -12, 14, 24);
      ctx.fillStyle = '#d9fff2'; ctx.fillRect(0, -8, 7, 16);
      ctx.fillStyle = '#2b5357'; ctx.fillRect(17, -4, 17, 8);
      ctx.fillStyle = '#b8f36b'; ctx.fillRect(30, -9, 8, 18);
      ctx.fillStyle = '#fff'; ctx.fillRect(32, -5, 4, 10);
    } else {
      ctx.fillRect(-10, -8, 18, 15);
      ctx.fillRect(-3, -9, 34, 17);
      ctx.fillRect(28, -6, 23, 12);
      ctx.fillRect(47, -7, 9, 14);
      ctx.fillStyle = '#334f5b';
      ctx.fillRect(-7, -6, 15, 11);
      ctx.fillRect(0, -7, 29, 13);
      ctx.fillRect(30, -4, 21, 8);
      ctx.fillStyle = '#496671';
      ctx.fillRect(2, -7, 21, 4);
      ctx.fillRect(33, -4, 15, 3);
      ctx.fillStyle = '#182d36';
      ctx.fillRect(8, 4, 10, 10);
      ctx.fillRect(13, 11, 7, 5);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(10, -4, 12, 5);
      ctx.fillRect(15, 5, 5, 6);
      ctx.fillStyle = '#b8f36b';
      ctx.fillRect(23, -3, 5, 3);
      ctx.fillRect(48, -4, 6, 8);
      ctx.fillStyle = '#d8ffb0';
      ctx.fillRect(51, -2, 3, 4);
      ctx.fillStyle = '#78929a';
      ctx.fillRect(37, -5, 3, 2);
      ctx.fillRect(42, -5, 3, 2);
    }
    const gunQuality = rarityInfo(getWeaponRarity());
    ctx.fillStyle = gunQuality.color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(4, -6, 5, 2);
    ctx.fillRect(18, 5, 3, 2);
    ctx.fillRect(id === 'rail' ? 61 : 36, -5, 3, 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d9e7e6';
    ctx.globalAlpha = 0.38;
    ctx.fillRect(2, -6, 9, 1);
    ctx.fillRect(25, -5, 7, 1);
    ctx.fillRect(7, 4, 2, 2);
    ctx.fillRect(31, 4, 2, 2);
    ctx.globalAlpha = 1;
    if (p.muzzle > 0) {
      ctx.fillStyle = `${weapon.color}55`;
      ctx.fillRect(52, -12, 22, 23);
      ctx.fillStyle = '#f4ffdc';
      ctx.fillRect(52, -6, 18, 11);
      ctx.fillStyle = weapon.color;
      ctx.fillRect(55, -2, 22, 4);
      ctx.fillRect(59, -7, 10, 14);
    }
    ctx.restore();
  }

  function drawEnemies() {
    for (const enemy of enemies) {
      if (enemy.dead) {
        if (!isBossType(enemy.type) || enemy.deathTimer <= 0) continue;
        const progress = 1 - enemy.deathTimer / (enemy.deathDuration || 3.2);
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.globalAlpha = Math.max(0, 1 - progress * progress);
        ctx.rotate(progress * 0.35);
        ctx.scale(1 + progress * 0.2, Math.max(0.05, 1 - progress * 0.9));
        drawEnemyShape(enemy.type, 0, 0, 1, enemy.angle, elapsed + enemy.id * 5, progress > 0.45 ? '#fff0b0' : enemy.color, progress > 0.25, enemy);
        ctx.restore();
        for (let i = 0; i < 3; i++) {
          const angle = elapsed * 2 + i * TAU / 3;
          ctx.fillStyle = `rgba(255,195,107,${1 - progress})`;
          ctx.fillRect(enemy.x + Math.cos(angle) * (25 + progress * 55) - 3, enemy.y + Math.sin(angle) * (25 + progress * 55) - 3, 6, 6);
        }
        continue;
      }
      const spawnScale = clamp(1 - enemy.spawnTime / 0.55, 0.05, 1);
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.scale(spawnScale, spawnScale);
      drawEnemyShape(enemy.type, 0, 0, 1, enemy.angle, elapsed + enemy.id * 5, enemy.color, enemy.hitFlash > 0, enemy);
      ctx.restore();
      if (!isBossType(enemy.type) && enemy.spawnTime <= 0 && enemy.hp < enemy.maxHp) drawEnemyHealth(enemy);
      if (enemy.chargeState === 'windup') {
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(elapsed * 25) * 0.12;
        ctx.strokeStyle = '#ffb36b';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y);
        ctx.lineTo(enemy.x + enemy.chargeX * 500, enemy.y + enemy.chargeY * 500);
        ctx.stroke();
        ctx.restore();
      }
    }
    enemies = enemies.filter((enemy) => !enemy.dead || (isBossType(enemy.type) && enemy.deathTimer > 0));
  }

  function drawEnemyHealth(enemy) {
    const width = enemy.type === 'boss' ? 90 : 34;
    const y = -enemy.r - 15;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(enemy.x - width / 2 - 1, y - 1, width + 2, 6);
    ctx.fillStyle = enemy.type === 'boss' ? '#ff6e9d' : '#ff9466';
    ctx.fillRect(enemy.x - width / 2, y, width * clamp(enemy.hp / enemy.maxHp, 0, 1), 4);
  }

  function drawEnemyShape(type, x, y, scale, angle, time, color, hit, enemy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath();
    ctx.ellipse(0, isBossType(type) ? 30 : 15, isBossType(type) ? 48 : 17, isBossType(type) ? 13 : 5, 0, 0, TAU);
    ctx.fill();
    if (hit) color = '#ffffff';
    if (type === 'slime') {
      const cycle = Math.sin(time * 5.5);
      const squish = cycle * 0.09;
      ctx.translate(0, -Math.max(0, cycle) * 9);
      ctx.scale(1 + squish, 1 - squish);
      ctx.fillStyle = '#0a1b16';
      ctx.fillRect(-18, -10, 36, 24);
      ctx.fillRect(-12, -16, 24, 33);
      ctx.fillStyle = color;
      ctx.fillRect(-15, -9, 30, 21);
      ctx.fillRect(-10, -14, 20, 28);
      ctx.fillStyle = '#b9ee83';
      ctx.fillRect(-10, -11, 9, 4);
      ctx.fillRect(-13, -7, 4, 7);
      ctx.fillStyle = '#6aae4c';
      ctx.fillRect(7, 4, 7, 5);
      const lookX = Math.cos(angle) * 1.5;
      const lookY = Math.sin(angle) * 1.2;
      ctx.fillStyle = '#11231b';
      ctx.fillRect(-7 + lookX, -2 + lookY, 5, 6);
      ctx.fillRect(4 + lookX, -2 + lookY, 5, 6);
      ctx.fillStyle = '#efffdc';
      ctx.fillRect(-6 + lookX, -2 + lookY, 2, 2);
      ctx.fillRect(5 + lookX, -2 + lookY, 2, 2);
      ctx.fillStyle = '#315b31';
      ctx.fillRect(-2, 5, 5, 2);
    } else if (type === 'bat') {
      const flap = Math.sin(time * 15) * 7;
      ctx.rotate(Math.sin(time * 7) * 0.08);
      ctx.fillStyle = '#1a1229';
      ctx.fillRect(-22, -7 - flap, 12, 14 + flap);
      ctx.fillRect(10, -7 - flap, 12, 14 + flap);
      ctx.fillRect(-27, -11 - flap, 9, 8);
      ctx.fillRect(18, -11 - flap, 9, 8);
      ctx.fillStyle = color;
      ctx.fillRect(-19, -5 - flap, 10, 10 + flap);
      ctx.fillRect(9, -5 - flap, 10, 10 + flap);
      ctx.fillStyle = '#d7b9ff';
      ctx.fillRect(-18, -4 - flap, 7, 3);
      ctx.fillRect(11, -4 - flap, 7, 3);
      ctx.fillStyle = '#241935';
      ctx.fillRect(-10, -12, 20, 24);
      ctx.fillStyle = color;
      ctx.fillRect(-7, -9, 14, 17);
      ctx.fillRect(-10, -15, 5, 7);
      ctx.fillRect(5, -15, 5, 7);
      ctx.fillStyle = '#ffe48a';
      ctx.fillRect(-5, -4, 3, 3);
      ctx.fillRect(3, -4, 3, 3);
    } else if (type === 'gunner') {
      const face = Math.cos(angle) >= 0 ? 1 : -1;
      const step = Math.sin(time * 9) * 2;
      const recoil = enemy?.muzzle > 0 ? -3 : 0;
      ctx.fillStyle = '#25171b';
      ctx.fillRect(-13, -16, 26, 31);
      ctx.fillStyle = color;
      ctx.fillRect(-10, -13, 20, 20);
      ctx.fillStyle = '#ffd19b';
      ctx.fillRect(-7, -12, 14, 7);
      ctx.fillStyle = '#b9654e';
      ctx.fillRect(-9, -11, 5, 13);
      ctx.fillStyle = '#391d24';
      ctx.fillRect(-11, 6 + step, 8, 10 - step);
      ctx.fillRect(3, 6 - step, 8, 10 + step);
      ctx.fillStyle = '#ffe48a';
      ctx.fillRect(face === 1 ? 1 : -7, -7, 7, 4);
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(face === 1 ? 4 : -5, -7, 3, 2);
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(recoil, 0);
      ctx.fillStyle = '#25171b';
      ctx.fillRect(3, -4, 26, 8);
      ctx.fillStyle = '#9a4e45';
      ctx.fillRect(5, -3, 21, 5);
      ctx.fillStyle = '#e6a06d';
      ctx.fillRect(12, -2, 9, 2);
      if (enemy?.muzzle > 0) {
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(27, -6, 12, 11);
        ctx.fillStyle = '#ff9466';
        ctx.fillRect(30, -2, 13, 4);
      }
      ctx.restore();
    } else if (type === 'charger') {
      const face = Math.cos(angle) >= 0 ? 1 : -1;
      const windup = enemy?.chargeState === 'windup';
      const charging = enemy?.chargeState === 'charge';
      if (windup) ctx.translate(Math.sin(time * 38) * 2, 0);
      const leg = charging ? Math.sin(time * 24) * 4 : Math.sin(time * 6) * 1.5;
      ctx.fillStyle = '#2d2017';
      ctx.fillRect(-22, -12, 43, 25);
      ctx.fillRect(-17, -18, 29, 36);
      ctx.fillStyle = color;
      ctx.fillRect(-18, -9, 37, 18);
      ctx.fillRect(-13, -15, 24, 29);
      ctx.fillStyle = '#fff0d0';
      ctx.fillRect(face === 1 ? 6 : -18, -14, 10, 5);
      ctx.fillRect(face === 1 ? 14 : -20, -17, 4, 9);
      ctx.fillStyle = '#4a3022';
      ctx.fillRect(-14, 8, 7, 9 + leg);
      ctx.fillRect(7, 8, 7, 9 - leg);
      ctx.fillStyle = '#e59b54';
      ctx.fillRect(-12, -13, 15, 4);
      ctx.fillRect(-16, -7, 5, 12);
      ctx.fillStyle = '#2d2017';
      ctx.fillRect(face === 1 ? 9 : -6, -4, 5, 5);
      ctx.fillStyle = '#ff6e64';
      ctx.fillRect(face === 1 ? 10 : -5, -3, 3, 3);
      if (windup) {
        ctx.strokeStyle = '#ffb36b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 29 + Math.sin(time * 20) * 2, 0, TAU);
        ctx.stroke();
      }
    } else if (type === 'spitter') {
      const pulse = Math.sin(time * 4) * 1.5;
      ctx.translate(0, pulse);
      ctx.fillStyle = '#14271b';
      ctx.fillRect(-19, -13, 38, 29);
      ctx.fillRect(-13, -20, 26, 38);
      ctx.fillStyle = color;
      ctx.fillRect(-16, -10, 32, 23);
      ctx.fillRect(-10, -17, 20, 31);
      ctx.fillStyle = '#d6ffa1';
      ctx.fillRect(-12, -14, 9, 5);
      ctx.fillRect(-16, -8, 5, 10);
      ctx.fillStyle = '#548f45';
      ctx.fillRect(-14, 8, 9, 7);
      ctx.fillRect(6, 8, 9, 7);
      ctx.fillStyle = '#20351f';
      ctx.fillRect(-9, -5, 6, 7);
      ctx.fillRect(5, -5, 6, 7);
      ctx.fillStyle = '#f0ffcf';
      ctx.fillRect(-8, -4, 3, 3);
      ctx.fillRect(6, -4, 3, 3);
      ctx.fillStyle = '#294a25';
      ctx.fillRect(-6, 5, 14, 5 + Math.max(0, Math.sin(time * 3)) * 3);
      ctx.fillStyle = '#b7f27b';
      ctx.fillRect(-18, -18, 7, 7);
      ctx.fillRect(12, -18, 7, 7);
      ctx.fillRect(-21, -9, 5, 8);
    } else if (type === 'summoner') {
      const bob = -Math.sin(time * 2.5) * 5;
      ctx.translate(0, bob);
      if (enemy?.state === 'casting') {
        ctx.strokeStyle = 'rgba(198,154,255,.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 15, 30 + Math.sin(time * 12) * 4, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = '#1b1328';
      ctx.fillRect(-18, -23, 36, 43);
      ctx.fillRect(-13, -31, 26, 16);
      ctx.fillStyle = color;
      ctx.fillRect(-14, -19, 28, 32);
      ctx.fillRect(-9, -27, 18, 14);
      ctx.fillStyle = '#4b3568';
      ctx.fillRect(-14, 4, 28, 9);
      ctx.fillStyle = '#261b37';
      ctx.fillRect(-9, -17, 18, 13);
      ctx.fillStyle = '#ffe48a';
      ctx.fillRect(-6, -13, 3, 3);
      ctx.fillRect(4, -13, 3, 3);
      ctx.fillStyle = '#6b4b8d';
      ctx.fillRect(17, -22, 5, 43);
      ctx.fillStyle = '#d7b9ff';
      ctx.fillRect(14, -28, 11, 9);
      for (let i = 0; i < 3; i++) {
        const a = time * 1.8 + i * TAU / 3;
        ctx.fillStyle = i % 2 ? '#58e1d2' : '#ffc36b';
        ctx.fillRect(Math.cos(a) * 28 - 2, Math.sin(a) * 18 - 20, 5, 5);
      }
    } else if (type === 'assassin') {
      const face = Math.cos(angle) >= 0 ? 1 : -1;
      const windup = enemy?.state === 'windup';
      if (windup) ctx.globalAlpha = 0.55 + Math.sin(time * 25) * 0.25;
      ctx.fillStyle = '#271522';
      ctx.fillRect(-12, -19, 24, 35);
      ctx.fillStyle = color;
      ctx.fillRect(-9, -15, 18, 24);
      ctx.fillStyle = '#52283f';
      ctx.fillRect(-9, 2, 18, 7);
      ctx.fillStyle = '#1a1420';
      ctx.fillRect(-10, -28, 20, 14);
      ctx.fillStyle = '#ff7aa8';
      ctx.fillRect(-8, -26, 16, 5);
      ctx.fillStyle = '#ffe48a';
      ctx.fillRect(face === 1 ? 2 : -6, -20, 5, 3);
      ctx.fillStyle = '#3c2033';
      ctx.fillRect(-10, 8, 7, 12);
      ctx.fillRect(3, 8, 7, 12);
      ctx.fillStyle = '#ff7aa8';
      ctx.fillRect(-face * 17 - 4, -13, 9, 5);
      ctx.fillRect(-face * 20 - 3, -8, 7, 4);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#2a1724';
      ctx.fillRect(4, -12, 25, 4);
      ctx.fillRect(4, 9, 25, 4);
      ctx.fillStyle = '#ffd7e5';
      ctx.fillRect(12, -12, 20, 2);
      ctx.fillRect(12, 10, 20, 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (type === 'turret') {
      ctx.fillStyle = '#2c261c';
      ctx.fillRect(-22, 4, 44, 17);
      ctx.fillRect(-16, -8, 32, 20);
      ctx.fillStyle = color;
      ctx.fillRect(-18, 2, 36, 12);
      ctx.fillRect(-12, -5, 24, 14);
      ctx.fillStyle = '#6f5736';
      ctx.fillRect(-10, -3, 20, 5);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = '#2c261c';
      ctx.fillRect(-2, -7, 30, 14);
      ctx.fillStyle = '#a97842';
      ctx.fillRect(2, -5, 24, 10);
      ctx.fillStyle = '#ffc36b';
      ctx.fillRect(11, -3, 11, 3);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(27, -3, 5, 5);
      ctx.restore();
      ctx.fillStyle = '#ff756c';
      ctx.fillRect(-3, -10, 6, 5);
    } else if (type === 'orbiter') {
      const pulse = Math.sin(time * 4) * 2;
      ctx.fillStyle = '#102a2c';
      ctx.fillRect(-15, -15, 30, 30);
      ctx.fillStyle = color;
      ctx.fillRect(-11, -11, 22, 22);
      ctx.fillStyle = '#d9fff7';
      ctx.fillRect(-6, -6 + pulse, 12, 12);
      ctx.fillStyle = '#58e1d2';
      ctx.fillRect(-3, -3 + pulse, 6, 6);
      for (let i = 0; i < 3; i++) {
        const a = time * 2 + i * TAU / 3;
        ctx.save();
        ctx.translate(Math.cos(a) * 27, Math.sin(a) * 20);
        ctx.rotate(a);
        ctx.fillStyle = '#153238';
        ctx.fillRect(-7, -5, 14, 10);
        ctx.fillStyle = i % 2 ? '#b8f36b' : '#58e1d2';
        ctx.fillRect(-4, -2, 8, 4);
        ctx.restore();
      }
    } else if (type === 'laserDrone') {
      const rotor = Math.sin(time * 22) * 3;
      const charging = enemy?.state === 'windup';
      ctx.translate(0, -8 + Math.sin(time * 4) * 3);
      ctx.fillStyle = '#102a2c'; ctx.fillRect(-25, -8 - rotor, 18, 4); ctx.fillRect(7, -8 + rotor, 18, 4);
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(-22, -9 - rotor, 12, 2); ctx.fillRect(10, -9 + rotor, 12, 2);
      ctx.fillStyle = '#07151d'; ctx.fillRect(-18, -8, 36, 24); ctx.fillRect(-12, -14, 24, 8);
      ctx.fillStyle = '#31556b'; ctx.fillRect(-14, -5, 28, 17);
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(-10, -3, 20, 5);
      ctx.fillStyle = charging ? '#fff0b0' : '#ff6377'; ctx.fillRect(-5, 1, 10, 7);
      ctx.fillStyle = '#d9fff7'; ctx.fillRect(-2, 2, 4, 4);
      ctx.fillStyle = '#182d36'; ctx.fillRect(-10, 11, 5, 7); ctx.fillRect(5, 11, 5, 7);
      if (charging) {
        ctx.strokeStyle = `rgba(88,225,210,${0.35 + Math.sin(time * 18) * 0.2})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 3, 15 + Math.sin(time * 12) * 2, 0, TAU); ctx.stroke();
      }
    } else if (type === 'sparkCrawler') {
      const leg = Math.sin(time * 16) * 3;
      const windup = enemy?.chargeState === 'windup';
      if (windup) ctx.translate(Math.sin(time * 35) * 2, 0);
      ctx.fillStyle = '#2c261c'; ctx.fillRect(-18, -4, 36, 18);
      ctx.fillStyle = '#6f5736'; ctx.fillRect(-14, -1, 28, 12);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-9, -3, 18, 5);
      ctx.fillStyle = '#2c261c';
      ctx.fillRect(-16, 8, 5, 9 + leg); ctx.fillRect(-7, 9, 4, 8 - leg); ctx.fillRect(5, 9, 4, 8 + leg); ctx.fillRect(13, 8, 5, 9 - leg);
      ctx.fillStyle = '#ff9466'; ctx.fillRect(-15, 14 + leg, 4, 3); ctx.fillRect(13, 14 - leg, 4, 3);
      ctx.fillStyle = '#ff6377'; ctx.fillRect(7, 1, 7, 5);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(9, 2, 3, 2);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-24, -2, 7, 3); ctx.fillRect(-29, 1, 6, 2);
    } else if (type === 'phaseWraith') {
      const fading = enemy?.state === 'teleport';
      ctx.translate(0, -7 + Math.sin(time * 3.5) * 4);
      if (fading) ctx.globalAlpha = 0.35 + Math.sin(time * 26) * 0.22;
      ctx.fillStyle = '#160f24';
      ctx.beginPath(); ctx.moveTo(-20, 24); ctx.lineTo(-14, -12); ctx.lineTo(-7, -25); ctx.lineTo(8, -25); ctx.lineTo(16, -10); ctx.lineTo(22, 24); ctx.lineTo(10, 18); ctx.lineTo(2, 26); ctx.lineTo(-7, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b2b56';
      ctx.beginPath(); ctx.moveTo(-15, 20); ctx.lineTo(-10, -9); ctx.lineTo(-4, -19); ctx.lineTo(6, -19); ctx.lineTo(12, -7); ctx.lineTo(17, 20); ctx.lineTo(8, 15); ctx.lineTo(0, 21); ctx.lineTo(-8, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#21192f'; ctx.fillRect(-10, -14, 20, 14);
      ctx.fillStyle = '#c69aff'; ctx.fillRect(-6, -10, 4, 4); ctx.fillRect(3, -10, 4, 4);
      ctx.fillStyle = '#e2d8ff'; ctx.fillRect(-5, -9, 2, 2); ctx.fillRect(4, -9, 2, 2);
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(-13, 5, 4, 4); ctx.fillRect(10, 8, 3, 3);
      ctx.globalAlpha = 1;
    } else if (type === 'hexMage') {
      ctx.translate(0, -5 + Math.sin(time * 3) * 3);
      ctx.fillStyle = '#111a2e';
      ctx.beginPath(); ctx.moveTo(-23, 29); ctx.lineTo(-15, -12); ctx.lineTo(-7, -25); ctx.lineTo(8, -25); ctx.lineTo(17, -10); ctx.lineTo(24, 29); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b3d61';
      ctx.beginPath(); ctx.moveTo(-17, 25); ctx.lineTo(-11, -9); ctx.lineTo(-4, -19); ctx.lineTo(5, -19); ctx.lineTo(12, -7); ctx.lineTo(18, 25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8fb7ff'; ctx.fillRect(-11, -7, 22, 5); ctx.fillRect(-14, 13, 28, 3);
      ctx.fillStyle = '#17233b'; ctx.fillRect(-11, -22, 22, 17);
      ctx.fillStyle = '#e2d8ff'; ctx.fillRect(-6, -16, 12, 6);
      ctx.fillStyle = '#17233b'; ctx.fillRect(-2, -15, 4, 3);
      ctx.save(); ctx.translate(22, 2); ctx.rotate(-0.25);
      ctx.fillStyle = '#111a2e'; ctx.fillRect(-2, -31, 5, 58);
      ctx.strokeStyle = '#8fb7ff'; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; const x = Math.cos(a) * 9; const y = -34 + Math.sin(a) * 9; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.closePath(); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 3; i++) { const a = time * 2 + i * TAU / 3; ctx.fillStyle = i % 2 ? '#58e1d2' : '#8fb7ff'; ctx.fillRect(Math.cos(a) * 24 - 2, Math.sin(a) * 17 - 2, 5, 5); }
    } else if (type === 'sunFin') {
      const flap = Math.sin(time * 5) * 6;
      ctx.translate(0, -5);
      ctx.fillStyle = '#3b2430';
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-42, -24 - flap); ctx.lineTo(-32, 2); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(42, -24 - flap); ctx.lineTo(32, 2); ctx.lineTo(12, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9466'; ctx.fillRect(-36, -19 - flap, 16, 4); ctx.fillRect(20, -19 - flap, 16, 4);
      ctx.fillStyle = '#5e4730'; ctx.fillRect(-17, -13, 34, 30); ctx.fillRect(-10, -20, 20, 10);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-12, -9, 24, 17);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(-6, -5, 12, 9);
      ctx.fillStyle = '#ff6377'; ctx.fillRect(-3, -3, 6, 5);
      ctx.fillStyle = '#3b2430'; ctx.fillRect(-9, 15, 5, 10); ctx.fillRect(5, 15, 5, 10);
    } else if (type === 'cometImp') {
      const dash = enemy?.state === 'dash';
      ctx.fillStyle = '#3b1d2d';
      ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-42, -10); ctx.lineTo(-31, 2); ctx.lineTo(-48, 8); ctx.lineTo(-14, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7aa8'; ctx.fillRect(-35, -5, 18, 4); ctx.fillRect(-42, 5, 16, 3);
      ctx.fillStyle = '#271522'; ctx.fillRect(-14, -17, 28, 34); ctx.fillRect(-10, -25, 7, 12); ctx.fillRect(4, -25, 7, 12);
      ctx.fillStyle = '#ff7aa8'; ctx.fillRect(-11, -14, 22, 9); ctx.fillRect(-8, -23, 4, 8); ctx.fillRect(5, -23, 4, 8);
      ctx.fillStyle = '#ffe48a'; ctx.fillRect(-7, -10, 5, 4); ctx.fillRect(3, -10, 5, 4);
      ctx.fillStyle = '#3b1d2d'; ctx.fillRect(-11, 13, 7, 10); ctx.fillRect(5, 13, 7, 10);
      if (dash) { ctx.strokeStyle = 'rgba(255,122,168,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke(); }
    } else if (type === 'boss2') {
      const pulse = Math.sin(time * 4) * 3;
      const enraged = enemy && enemy.hp < enemy.maxHp * 0.5;
      const casting = enemy?.state === 'teleport';
      ctx.translate(0, -12 + Math.sin(time * 2.4) * 5);
      if (casting) ctx.globalAlpha = 0.35 + Math.sin(time * 28) * 0.25;
      ctx.save();
      ctx.rotate(time * 0.45);
      ctx.strokeStyle = enraged ? 'rgba(255,122,168,.75)' : 'rgba(198,154,255,.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 9]);
      ctx.beginPath(); ctx.arc(0, -30, 47, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 5; i++) {
        const a = time * 1.4 + i * TAU / 5;
        ctx.fillStyle = '#160f24'; ctx.fillRect(Math.cos(a) * 47 - 6, -30 + Math.sin(a) * 47 - 6, 12, 12);
        ctx.fillStyle = i % 2 ? '#58e1d2' : '#e2d8ff'; ctx.fillRect(Math.cos(a) * 47 - 3, -30 + Math.sin(a) * 47 - 3, 6, 6);
      }
      ctx.restore();
      ctx.fillStyle = '#0d0a18';
      ctx.beginPath(); ctx.moveTo(-42, 38); ctx.lineTo(-30, -16); ctx.lineTo(-16, -34); ctx.lineTo(16, -34); ctx.lineTo(31, -14); ctx.lineTo(43, 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3b2b56';
      ctx.beginPath(); ctx.moveTo(-34, 34); ctx.lineTo(-25, -12); ctx.lineTo(-13, -27); ctx.lineTo(13, -27); ctx.lineTo(26, -11); ctx.lineTo(35, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c427a';
      ctx.beginPath(); ctx.moveTo(-23, 28); ctx.lineTo(-18, -9); ctx.lineTo(-8, -21); ctx.lineTo(8, -21); ctx.lineTo(19, -8); ctx.lineTo(25, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#21192f'; ctx.fillRect(-23, 20, 46, 9);
      ctx.fillStyle = '#a99aff'; ctx.fillRect(-20, 18, 40, 3);
      ctx.fillStyle = '#160f24'; ctx.fillRect(-25, -49, 50, 30); ctx.fillRect(-18, -58, 36, 12);
      ctx.fillStyle = '#6b4b8d'; ctx.fillRect(-20, -45, 40, 23);
      ctx.fillStyle = '#21192f'; ctx.fillRect(-15, -38, 30, 15);
      ctx.fillStyle = enraged ? '#ff7aa8' : '#ffe994'; ctx.fillRect(-10, -34 + pulse, 20, 9);
      ctx.fillStyle = '#fff7da'; ctx.fillRect(-6, -32 + pulse, 12, 5);
      ctx.fillStyle = '#160f24'; ctx.fillRect(-3, -31 + pulse, 6, 3);
      ctx.fillStyle = '#c69aff'; ctx.fillRect(-28, -22, 8, 29); ctx.fillRect(20, -22, 8, 29);
      ctx.fillStyle = '#d8c5ff'; ctx.fillRect(-26, -19, 4, 20); ctx.fillRect(22, -19, 4, 20);
      ctx.save(); ctx.translate(39, -4); ctx.rotate(-0.18 + Math.sin(time * 2) * 0.08);
      ctx.fillStyle = '#160f24'; ctx.fillRect(-3, -48, 7, 86);
      ctx.fillStyle = '#6b4b8d'; ctx.fillRect(-1, -44, 3, 76);
      ctx.fillStyle = '#c69aff'; ctx.fillRect(-12, -57, 25, 22); ctx.fillRect(-7, -64, 15, 10);
      ctx.fillStyle = '#e2d8ff'; ctx.fillRect(-7, -54, 15, 11);
      ctx.fillStyle = '#fff7da'; ctx.fillRect(-3, -51, 7, 6);
      ctx.restore();
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(-30, 8, 5, 5); ctx.fillRect(25, 8, 5, 5);
      ctx.globalAlpha = 1;
    } else if (type === 'boss3') {
      const pulse = Math.sin(time * 4) * 3;
      const enraged = enemy && enemy.hp < enemy.maxHp * 0.5;
      const wing = Math.sin(time * 2.2) * 5;
      ctx.fillStyle = '#160d18';
      ctx.beginPath(); ctx.moveTo(-28, -30); ctx.lineTo(-76, -54 - wing); ctx.lineTo(-64, -12); ctx.lineTo(-86, 2 + wing); ctx.lineTo(-42, 13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(28, -30); ctx.lineTo(76, -54 - wing); ctx.lineTo(64, -12); ctx.lineTo(86, 2 + wing); ctx.lineTo(42, 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5e4730';
      ctx.beginPath(); ctx.moveTo(-31, -27); ctx.lineTo(-67, -46 - wing); ctx.lineTo(-57, -13); ctx.lineTo(-75, -3 + wing); ctx.lineTo(-38, 7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(31, -27); ctx.lineTo(67, -46 - wing); ctx.lineTo(57, -13); ctx.lineTo(75, -3 + wing); ctx.lineTo(38, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9466'; ctx.fillRect(-65, -39 - wing, 17, 5); ctx.fillRect(48, -39 - wing, 17, 5); ctx.fillRect(-70, -7 + wing, 13, 4); ctx.fillRect(57, -7 + wing, 13, 4);
      ctx.fillStyle = '#160d18'; ctx.fillRect(-48, 26, 27, 28); ctx.fillRect(21, 26, 27, 28);
      ctx.fillStyle = '#3b2430'; ctx.fillRect(-43, 31, 17, 18); ctx.fillRect(26, 31, 17, 18);
      ctx.fillStyle = '#a97842'; ctx.fillRect(-46, -40, 92, 79);
      ctx.fillStyle = '#5e4730'; ctx.fillRect(-39, -34, 78, 65);
      ctx.fillStyle = '#3b2430'; ctx.fillRect(-51, -37, 20, 40); ctx.fillRect(31, -37, 20, 40);
      ctx.fillStyle = '#ff9466'; ctx.fillRect(-47, -31, 12, 25); ctx.fillRect(35, -31, 12, 25);
      ctx.fillStyle = '#160d18'; ctx.fillRect(-35, -62, 17, 32); ctx.fillRect(18, -62, 17, 32);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-31, -57, 9, 22); ctx.fillRect(22, -57, 9, 22);
      ctx.fillStyle = '#1b1119'; ctx.fillRect(-31, -19, 62, 35);
      ctx.fillStyle = enraged ? '#ff6377' : '#ffc36b'; ctx.fillRect(-24, -14 + pulse, 48, 25);
      ctx.fillStyle = '#fff7da'; ctx.fillRect(-16, -10 + pulse, 32, 16);
      ctx.fillStyle = '#ff7aa8'; ctx.fillRect(-8, -7 + pulse, 16, 9);
      ctx.fillStyle = '#1b1119'; ctx.fillRect(-3, -5 + pulse, 6, 4);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-28, 10, 6, 5); ctx.fillRect(22, 10, 6, 5);
      for (let i = 0; i < 6; i++) {
        const a = time * (enraged ? 1.2 : 0.65) + i * TAU / 6;
        ctx.save(); ctx.translate(Math.cos(a) * 59, Math.sin(a) * 45 - 8); ctx.rotate(a);
        ctx.fillStyle = '#1b1119'; ctx.fillRect(-8, -11, 16, 22);
        ctx.fillStyle = i % 2 ? '#ff7aa8' : '#ffc36b'; ctx.fillRect(-5, -8, 10, 16);
        ctx.fillStyle = '#fff0b0'; ctx.fillRect(-2, -5, 4, 10); ctx.restore();
      }
      if (enraged) {
        ctx.strokeStyle = 'rgba(255,99,119,.7)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, -5, 67 + Math.sin(time * 6) * 3, 0, TAU); ctx.stroke();
      }
    } else if (type === 'boss') {
      const pulse = Math.sin(time * 3) * 2;
      const enraged = enemy && enemy.hp < enemy.maxHp * 0.5;
      const face = Math.cos(angle) >= 0 ? 1 : -1;
      ctx.scale(face, 1);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-28, 37, 20, 27); ctx.fillRect(8, 37, 20, 27);
      ctx.fillStyle = '#52345e'; ctx.fillRect(-24, 40, 14, 19); ctx.fillRect(10, 40, 14, 19);
      ctx.fillStyle = '#ff6e9d'; ctx.fillRect(-25, 55, 16, 5); ctx.fillRect(9, 55, 16, 5);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-38, -28, 76, 72);
      ctx.fillStyle = '#52345e'; ctx.fillRect(-32, -23, 64, 61);
      ctx.fillStyle = color; ctx.fillRect(-26, -18, 52, 15); ctx.fillRect(-31, -4, 10, 34); ctx.fillRect(21, -4, 10, 34);
      ctx.fillStyle = '#e49ac1'; ctx.fillRect(-22, -16, 17, 4); ctx.fillRect(8, -16, 14, 4);
      ctx.fillStyle = '#21192f'; ctx.fillRect(-24, 6, 48, 17);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-4, 8, 8, 12);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-29, -55, 58, 37); ctx.fillRect(-21, -64, 42, 13);
      ctx.fillStyle = '#8f527f'; ctx.fillRect(-24, -50, 48, 27);
      ctx.fillStyle = '#21192f'; ctx.fillRect(-19, -43, 38, 17);
      ctx.fillStyle = enraged ? '#ff3d6e' : '#ffe994'; ctx.fillRect(-13, -39 + pulse, 26, 11);
      ctx.fillStyle = '#fff7da'; ctx.fillRect(-8, -37 + pulse, 16, 6);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-3, -36 + pulse, 6, 3);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-58, -23, 22, 48); ctx.fillRect(36, -23, 22, 48);
      ctx.fillStyle = '#8f527f'; ctx.fillRect(-53, -18, 13, 35); ctx.fillRect(40, -18, 13, 35);
      ctx.fillStyle = '#58e1d2'; ctx.fillRect(-49, -12, 6, 20); ctx.fillRect(43, -12, 6, 20);
      ctx.save(); ctx.translate(53, 4); ctx.rotate(enemy?.chargeState === 'windup' ? -1.1 : -0.35 + Math.sin(time * 2) * 0.08);
      ctx.fillStyle = '#120b1c'; ctx.fillRect(-4, -10, 9, 48);
      ctx.fillStyle = '#d88cae'; ctx.fillRect(-2, -7, 5, 39);
      ctx.fillStyle = '#ffc36b'; ctx.fillRect(-12, -13, 25, 7);
      ctx.fillStyle = '#e49ac1'; ctx.fillRect(4, -34, 10, 29); ctx.fillRect(10, -29, 15, 8);
      ctx.fillStyle = '#fff7da'; ctx.fillRect(7, -31, 4, 22); ctx.fillRect(13, -28, 10, 3);
      ctx.restore();
      ctx.strokeStyle = enraged ? 'rgba(255,80,120,.65)' : 'rgba(255,233,148,.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -22, 43 + Math.sin(time * 4) * 2, 0, TAU); ctx.stroke();
      ctx.scale(face, 1);

    }
    ctx.restore();
  }

  function drawBullets() {
    ctx.lineCap = 'square';
    for (const bullet of bullets) {
      ctx.save();
      ctx.strokeStyle = bullet.critical ? '#ffe38a' : (bullet.color || '#b8f36b');
      const fast = Math.hypot(bullet.vx, bullet.vy) > 1200;
      ctx.lineWidth = bullet.explosive ? 7 : bullet.critical ? 5 : fast ? 2 : 3;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = bullet.explosive ? 16 : 10;
      ctx.beginPath();
      ctx.moveTo(bullet.px, bullet.py);
      ctx.lineTo(bullet.x, bullet.y);
      ctx.stroke();
      if (bullet.explosive) {
        ctx.fillStyle = '#ffd38a';
        ctx.fillRect(bullet.x - 5, bullet.y - 5, 10, 10);
        ctx.fillStyle = '#fff4c4';
        ctx.fillRect(bullet.x - 2, bullet.y - 2, 4, 4);
      } else {
        ctx.fillStyle = '#f2ffd9';
        ctx.fillRect(bullet.x - 2, bullet.y - 2, fast ? 5 : 4, fast ? 2 : 4);
      }
      ctx.restore();
    }
  }

  function drawEnemyBullets() {
    for (const bullet of enemyBullets) {
      ctx.save();
      ctx.strokeStyle = bullet.color;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bullet.px, bullet.py);
      ctx.lineTo(bullet.x, bullet.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#2a1420';
      ctx.fillRect(bullet.x - bullet.r - 1, bullet.y - bullet.r - 1, bullet.r * 2 + 2, bullet.r * 2 + 2);
      ctx.fillStyle = bullet.color;
      ctx.fillRect(bullet.x - bullet.r, bullet.y - bullet.r, bullet.r * 2, bullet.r * 2);
      ctx.fillStyle = '#ffe3d2';
      ctx.fillRect(bullet.x - 1, bullet.y - 1, 2, 2);
      ctx.restore();
    }
  }

  function drawWeaponTexture(context, weaponId, x, y, scale = 1, angle = 0) {
    const weapon = WEAPONS[weaponId] || WEAPONS.pulse;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(scale, scale);
    if (weaponId === 'hammer') {
      context.fillStyle = '#07121b'; context.fillRect(-28, -5, 38, 10);
      context.fillStyle = '#6f4932'; context.fillRect(-25, -3, 32, 6);
      context.fillStyle = '#ffb36b'; context.fillRect(7, -20, 28, 40);
      context.fillStyle = '#d98c4f'; context.fillRect(11, -15, 20, 30);
      context.fillStyle = '#fff0b0'; context.fillRect(13, -11, 6, 22);
    } else if (weaponId === 'spear') {
      context.fillStyle = '#07121b'; context.fillRect(-32, -4, 62, 8);
      context.fillStyle = '#3e6b52'; context.fillRect(-29, -2, 58, 4);
      context.fillStyle = '#65e3b1'; context.fillRect(24, -11, 24, 22);
      context.fillStyle = '#d9fff2'; context.fillRect(40, -7, 15, 14);
      context.fillStyle = '#ffc36b'; context.fillRect(17, -9, 6, 18);
    } else if (weaponId === 'blades') {
      context.fillStyle = '#07121b'; context.fillRect(-18, -12, 15, 24);
      context.fillStyle = '#5c3249'; context.fillRect(-15, -9, 10, 18);
      context.fillStyle = '#ff7aa8'; context.fillRect(-3, -20, 40, 9); context.fillRect(-3, 11, 40, 9);
      context.fillStyle = '#ffd7e5'; context.fillRect(7, -19, 30, 3); context.fillRect(7, 12, 30, 3);
    } else if (weaponId === 'burst') {
      context.fillStyle = '#07121b'; context.fillRect(-28, -9, 25, 18); context.fillRect(-8, -10, 43, 20); context.fillRect(31, -8, 24, 16);
      context.fillStyle = '#6f5736'; context.fillRect(-25, -6, 20, 12); context.fillRect(-5, -7, 34, 14);
      context.fillStyle = '#ffd36b'; context.fillRect(6, -4, 20, 6); context.fillRect(34, -5, 15, 8);
      context.fillStyle = '#3c2b20'; context.fillRect(-9, 7, 11, 14);
    } else if (weaponId === 'rocket') {
      context.fillStyle = '#07121b'; context.fillRect(-34, -14, 36, 28); context.fillRect(-4, -15, 54, 30); context.fillRect(45, -12, 27, 24);
      context.fillStyle = '#4f5b45'; context.fillRect(-31, -11, 29, 22); context.fillRect(-1, -12, 43, 24);
      context.fillStyle = '#ff9466'; context.fillRect(11, -7, 26, 12); context.fillRect(47, -9, 18, 16);
      context.fillStyle = '#2b211d'; context.fillRect(-7, 12, 13, 13);
    } else if (weaponId === 'plasma') {
      context.fillStyle = '#07121b'; context.fillRect(-30, -12, 30, 24); context.fillRect(-6, -14, 46, 28); context.fillRect(36, -10, 30, 20);
      context.fillStyle = '#3c3157'; context.fillRect(-27, -9, 24, 18); context.fillRect(-3, -11, 39, 22);
      context.fillStyle = '#a99aff'; context.fillRect(5, -6, 24, 10); context.fillRect(40, -5, 21, 8);
      context.fillStyle = '#e2d8ff'; context.fillRect(59, -4, 8, 6);
    } else if (weaponId === 'sword') {
      context.fillStyle = '#07121b';
      context.fillRect(-24, -5, 18, 10);
      context.fillStyle = '#263d48';
      context.fillRect(-21, -3, 14, 6);
      context.fillStyle = '#ffc36b';
      context.fillRect(-5, -10, 5, 20);
      context.fillStyle = '#07121b';
      context.fillRect(0, -7, 44, 14);
      context.fillStyle = '#58e1d2';
      context.fillRect(2, -4, 40, 8);
      context.fillStyle = '#d9fff2';
      context.fillRect(8, -2, 34, 4);
      context.fillStyle = '#b8f36b';
      context.fillRect(40, -3, 10, 6);
    } else if (weaponId === 'scatter') {
      context.fillStyle = '#07121b';
      context.fillRect(-28, -9, 22, 18);
      context.fillRect(-10, -10, 38, 20);
      context.fillRect(25, -8, 30, 7);
      context.fillRect(25, 2, 30, 7);
      context.fillStyle = '#6f4932';
      context.fillRect(-25, -6, 17, 12);
      context.fillStyle = '#a66b47';
      context.fillRect(-8, -7, 30, 14);
      context.fillStyle = '#ffc36b';
      context.fillRect(2, -4, 16, 4);
      context.fillStyle = '#4b3328';
      context.fillRect(28, -6, 24, 3);
      context.fillRect(28, 4, 24, 3);
      context.fillStyle = '#fff0b0';
      context.fillRect(51, -6, 5, 3);
      context.fillRect(51, 4, 5, 3);
    } else if (weaponId === 'smg') {
      context.fillStyle = '#07121b';
      context.fillRect(-22, -8, 18, 16);
      context.fillRect(-7, -10, 34, 19);
      context.fillRect(24, -6, 22, 11);
      context.fillStyle = '#2f5b50';
      context.fillRect(-19, -5, 14, 10);
      context.fillRect(-4, -7, 27, 13);
      context.fillStyle = '#65e3b1';
      context.fillRect(5, -4, 13, 4);
      context.fillStyle = '#1c3c35';
      context.fillRect(2, 5, 9, 14);
      context.fillRect(14, 5, 6, 9);
      context.fillStyle = '#d9ffe9';
      context.fillRect(42, -3, 5, 5);
    } else if (weaponId === 'rail') {
      context.fillStyle = '#07121b';
      context.fillRect(-30, -7, 22, 14);
      context.fillRect(-12, -8, 48, 15);
      context.fillRect(33, -5, 36, 9);
      context.fillStyle = '#334f5b';
      context.fillRect(-27, -4, 17, 8);
      context.fillRect(-9, -5, 40, 10);
      context.fillStyle = '#617581';
      context.fillRect(-4, -8, 31, 3);
      context.fillStyle = '#a99aff';
      context.fillRect(5, -2, 22, 4);
      context.fillRect(38, -2, 26, 3);
      context.fillStyle = '#e2d8ff';
      context.fillRect(66, -3, 5, 5);
      context.fillStyle = '#182d36';
      context.fillRect(0, 5, 9, 11);
    } else if (weaponId === 'revolver') {
      context.fillStyle = '#07121b';
      context.fillRect(-24, -8, 20, 16);
      context.fillRect(-7, -7, 35, 13);
      context.fillRect(26, -5, 22, 9);
      context.fillStyle = '#6f5736';
      context.fillRect(-21, -5, 15, 10);
      context.fillRect(-4, -4, 28, 8);
      context.fillStyle = '#ffd36b';
      context.fillRect(5, -2, 12, 4);
      context.fillStyle = '#3c2b20';
      context.fillRect(-12, 5, 9, 13);
      context.fillStyle = '#fff0b0';
      context.fillRect(45, -3, 5, 5);
    } else if (weaponId === 'crossbow') {
      context.fillStyle = '#07121b';
      context.fillRect(-28, -6, 48, 12);
      context.fillRect(16, -3, 38, 6);
      context.fillStyle = '#3e6b52';
      context.fillRect(-25, -4, 40, 8);
      context.fillStyle = '#9bd47a';
      context.fillRect(-12, -18, 6, 36);
      context.fillRect(3, -15, 6, 30);
      context.fillStyle = '#d9f7c2';
      context.fillRect(-10, -16, 18, 2);
      context.fillRect(-10, 14, 18, 2);
      context.fillStyle = '#65e3b1';
      context.fillRect(10, -1, 42, 2);
      context.fillStyle = '#e7fff2';
      context.fillRect(47, -3, 9, 6);
    } else if (weaponId === 'grenade') {
      context.fillStyle = '#07121b';
      context.fillRect(-24, -11, 26, 22);
      context.fillRect(-4, -12, 40, 24);
      context.fillRect(32, -9, 24, 18);
      context.fillStyle = '#6f4932';
      context.fillRect(-21, -8, 20, 16);
      context.fillRect(-1, -9, 33, 18);
      context.fillStyle = '#ff9466';
      context.fillRect(7, -5, 17, 7);
      context.fillStyle = '#3c2b20';
      context.fillRect(-8, 9, 11, 12);
      context.fillStyle = '#fff0b0';
      context.fillRect(51, -6, 7, 11);
    } else if (weaponId === 'laser') {
      context.fillStyle = '#07121b';
      context.fillRect(-28, -7, 24, 14);
      context.fillRect(-9, -8, 50, 15);
      context.fillRect(38, -5, 34, 9);
      context.fillStyle = '#2b5357';
      context.fillRect(-25, -4, 19, 8);
      context.fillRect(-6, -5, 42, 10);
      context.fillStyle = '#58e1d2';
      context.fillRect(2, -3, 26, 4);
      context.fillRect(41, -2, 27, 3);
      context.fillStyle = '#d9fff7';
      context.fillRect(68, -3, 7, 5);
      context.fillStyle = '#182d36';
      context.fillRect(-2, 6, 9, 10);
    } else if (weaponId === 'frost') {
      context.fillStyle = '#07121b'; context.fillRect(-32, -10, 25, 20); context.fillRect(-12, -11, 46, 22); context.fillRect(30, -8, 30, 7); context.fillRect(30, 2, 30, 7);
      context.fillStyle = '#31556b'; context.fillRect(-29, -7, 20, 14); context.fillRect(-9, -8, 38, 16);
      context.fillStyle = '#8fd8ff'; context.fillRect(-3, -5, 22, 4); context.fillRect(-3, 2, 22, 4);
      context.fillStyle = '#d9f6ff'; context.fillRect(2, -4, 14, 2); context.fillRect(2, 3, 14, 2);
      context.fillStyle = '#1c3c35'; context.fillRect(-7, 7, 11, 14);
      context.fillStyle = '#fff'; context.fillRect(56, -7, 6, 5); context.fillRect(56, 3, 6, 5);
    } else if (weaponId === 'carbine') {
      context.fillStyle = '#07121b'; context.fillRect(-30, -8, 25, 16); context.fillRect(-10, -7, 50, 14); context.fillRect(36, -5, 30, 10);
      context.fillStyle = '#5e4730'; context.fillRect(-27, -5, 19, 10); context.fillRect(-7, -4, 42, 8);
      context.fillStyle = '#ffd36b'; context.fillRect(1, -2, 20, 3); context.fillRect(43, -2, 15, 3);
      context.fillStyle = '#2b211d'; context.fillRect(-1, 6, 10, 14); context.fillRect(12, 5, 6, 9);
      context.fillStyle = '#fff0b0'; context.fillRect(62, -3, 6, 5);
      context.fillStyle = '#58e1d2'; context.fillRect(24, -9, 5, 4); context.fillRect(33, -9, 5, 4);
    } else if (weaponId === 'flame') {
      context.fillStyle = '#07121b'; context.fillRect(-34, -12, 30, 24); context.fillRect(-8, -11, 47, 22); context.fillRect(35, -9, 28, 18);
      context.fillStyle = '#4f3a2b'; context.fillRect(-31, -9, 24, 18); context.fillRect(-5, -8, 39, 16);
      context.fillStyle = '#ff9466'; context.fillRect(4, -5, 20, 8); context.fillRect(40, -5, 16, 8);
      context.fillStyle = '#ffc36b'; context.fillRect(10, -3, 10, 3);
      context.fillStyle = '#2b211d'; context.fillRect(-6, 9, 12, 14); context.fillRect(9, 8, 8, 10);
      context.fillStyle = '#fff0b0'; context.fillRect(59, -5, 7, 9);
      context.fillStyle = '#ff6377'; context.fillRect(-17, -14, 7, 4);
    } else if (weaponId === 'scythe') {
      context.fillStyle = '#07121b'; context.fillRect(-30, -5, 52, 10);
      context.fillStyle = '#3c2b45'; context.fillRect(-27, -3, 45, 6);
      context.fillStyle = '#c69aff'; context.fillRect(10, -30, 14, 42); context.fillRect(24, -36, 31, 12); context.fillRect(48, -30, 12, 22);
      context.fillStyle = '#e2d8ff'; context.fillRect(14, -28, 6, 36); context.fillRect(28, -34, 24, 4);
      context.fillStyle = '#ffc36b'; context.fillRect(4, -9, 8, 18);
    } else if (weaponId === 'gauntlets') {
      context.fillStyle = '#07121b'; context.fillRect(-24, -16, 29, 32); context.fillRect(1, -12, 25, 24);
      context.fillStyle = '#6f4932'; context.fillRect(-21, -13, 23, 26); context.fillRect(4, -9, 18, 18);
      context.fillStyle = '#ffb36b'; context.fillRect(-16, -11, 15, 6); context.fillRect(8, -7, 11, 5);
      context.fillStyle = '#fff0b0'; context.fillRect(-12, -10, 7, 3); context.fillRect(12, -6, 6, 2);
      context.fillStyle = '#ff6377'; context.fillRect(-20, 8, 22, 5);
    } else if (weaponId === 'chakram') {
      context.fillStyle = '#07121b'; context.fillRect(-18, -19, 27, 38); context.fillRect(4, -13, 16, 26);
      context.fillStyle = '#65e3b1'; context.fillRect(-14, -15, 18, 30);
      context.fillStyle = '#d9fff2'; context.fillRect(-8, -10, 9, 20);
      context.fillStyle = '#2b5357'; context.fillRect(17, -5, 21, 10);
      context.fillStyle = '#b8f36b'; context.fillRect(34, -11, 10, 22);
      context.fillStyle = '#fff'; context.fillRect(37, -6, 4, 12);
    } else {
      context.fillStyle = '#07121b';
      context.fillRect(-27, -8, 20, 16);
      context.fillRect(-10, -9, 38, 18);
      context.fillRect(25, -6, 26, 12);
      context.fillRect(48, -7, 9, 14);
      context.fillStyle = '#334f5b';
      context.fillRect(-24, -5, 16, 10);
      context.fillRect(-7, -6, 31, 12);
      context.fillRect(28, -3, 23, 7);
      context.fillStyle = '#496671';
      context.fillRect(-3, -7, 23, 4);
      context.fillStyle = '#58e1d2';
      context.fillRect(5, -3, 14, 5);
      context.fillStyle = '#b8f36b';
      context.fillRect(20, -2, 6, 3);
      context.fillRect(49, -4, 6, 7);
      context.fillStyle = '#d8ffb0';
      context.fillRect(52, -2, 3, 4);
    }
    context.restore();
  }

  function drawWeaponPreview() {
    weaponPreviewCtx.clearRect(0, 0, weaponPreview.width, weaponPreview.height);
    weaponPreviewCtx.imageSmoothingEnabled = false;
    const quality = rarityInfo(getWeaponRarity());
    weaponPreviewCtx.fillStyle = quality.color + '14';
    weaponPreviewCtx.fillRect(2, 2, weaponPreview.width - 4, weaponPreview.height - 4);
    drawWeaponTexture(weaponPreviewCtx, player.weapons[player.currentWeapon], weaponPreview.width / 2, weaponPreview.height / 2, 1.15, -0.08);
  }

  function drawDrops() {
    for (const drop of drops) {
      const bob = Math.sin(drop.phase) * 3;
      ctx.save();
      ctx.translate(drop.x, drop.y + bob);
      if (drop.type === 'coin') {
        ctx.fillStyle = 'rgba(255,174,80,.12)';
        ctx.fillRect(-10, -10, 20, 20);
        ctx.fillStyle = '#6c4523';
        ctx.fillRect(-5, -7, 10, 14);
        ctx.fillStyle = '#ffc36b';
        ctx.fillRect(-4, -6, 8, 12);
        ctx.fillStyle = '#fff0a8';
        ctx.fillRect(-2, -4, 3, 7);
      } else if (drop.type === 'weapon') {
        const weapon = WEAPONS[drop.weaponId];
        ctx.fillStyle = 'rgba(88,225,210,.1)';
        ctx.beginPath();
        ctx.ellipse(0, 15, 34, 8, 0, 0, TAU);
        ctx.fill();
        const quality = rarityInfo(drop.quality);
        ctx.strokeStyle = quality.color + 'aa';
        ctx.lineWidth = 2 + rarityIndex(drop.quality) * 0.5;
        ctx.beginPath();
        ctx.ellipse(0, 15, 28 + Math.sin(drop.phase) * 3, 6, 0, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = quality.color;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(-31, -19, 3, 3);
        ctx.fillRect(28, -16, 2, 2);
        ctx.globalAlpha = 1;
        drawWeaponTexture(ctx, drop.weaponId, 0, 0, 0.72, -0.18 + Math.sin(drop.phase) * 0.06);
        if (drop.nearPlayer) {
          ctx.fillStyle = '#ffc36b';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('E', 0, -27);
          ctx.textAlign = 'left';
        }
      } else {
        ctx.fillStyle = 'rgba(100,230,160,.12)';
        ctx.fillRect(-11, -11, 22, 22);
        ctx.fillStyle = '#1e5540';
        ctx.fillRect(-7, -7, 14, 14);
        ctx.fillStyle = '#8ee6a5';
        ctx.fillRect(-5, -5, 10, 10);
        ctx.fillStyle = '#e3ffe9';
        ctx.fillRect(-2, -4, 4, 8);
        ctx.fillRect(-4, -2, 8, 4);
      }
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      const size = p.size * clamp(p.life / p.maxLife + 0.2, 0, 1);
      ctx.fillRect(Math.round(p.x - size / 2), Math.round(p.y - size / 2), Math.ceil(size), Math.ceil(size));
    }
    ctx.globalAlpha = 1;
  }

  function drawDamageTexts() {
    ctx.textAlign = 'center';
    for (const text of damageTexts) {
      ctx.globalAlpha = clamp(text.life / text.maxLife * 1.6, 0, 1);
      ctx.font = `${text.critical ? 'bold 16' : 'bold 12'}px monospace`;
      ctx.fillStyle = '#071018';
      ctx.fillText(text.text, text.x + 1, text.y + 1);
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x, text.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawVignette() {
    const gradient = ctx.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, W * 0.62);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,.44)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  }

  function drawCrosshair() {
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / Math.max(1, rect.width);
    const size = 10 * ratio;
    ctx.save();
    ctx.translate(Math.round(mouse.screenX), Math.round(mouse.screenY));
    ctx.strokeStyle = '#d9ffad';
    ctx.lineWidth = Math.max(1.5, 2 * ratio);
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(-size, 0); ctx.lineTo(-size * 0.45, 0);
    ctx.moveTo(size * 0.45, 0); ctx.lineTo(size, 0);
    ctx.moveTo(0, -size); ctx.lineTo(0, -size * 0.45);
    ctx.moveTo(0, size * 0.45); ctx.lineTo(0, size);
    ctx.stroke();
    ctx.fillStyle = '#b8f36b';
    ctx.fillRect(-ratio, -ratio, ratio * 2, ratio * 2);
    ctx.restore();
  }

  function drawPortrait() {
    portraitCtx.clearRect(0, 0, 96, 96);
    portraitCtx.save();
    portraitCtx.imageSmoothingEnabled = false;
    portraitCtx.translate(48, 58 + Math.sin(elapsed * 2.5));
    portraitCtx.scale(2.25, 2.25);
    portraitCtx.fillStyle = '#111e27';
    portraitCtx.fillRect(-14, -16, 28, 34);
    portraitCtx.fillStyle = '#263d48';
    portraitCtx.fillRect(-11, 4, 9, 15);
    portraitCtx.fillRect(2, 4, 9, 15);
    portraitCtx.fillStyle = '#58e1d2';
    portraitCtx.fillRect(-11, 16, 9, 3);
    portraitCtx.fillRect(2, 16, 9, 3);
    portraitCtx.fillStyle = '#e7f1e9';
    portraitCtx.fillRect(-10, -13, 20, 21);
    portraitCtx.fillStyle = '#243c46';
    portraitCtx.fillRect(-10, -10, 7, 17);
    portraitCtx.fillStyle = '#344f59';
    portraitCtx.fillRect(-8, -9, 5, 13);
    portraitCtx.fillStyle = '#b8f36b';
    portraitCtx.fillRect(-10, -12, 6, 4);
    portraitCtx.fillRect(5, -9, 5, 10);
    portraitCtx.fillStyle = '#58e1d2';
    portraitCtx.fillRect(1, -7, 6, 5);
    portraitCtx.fillStyle = '#07121b';
    portraitCtx.fillRect(-12, -32, 24, 20);
    portraitCtx.fillStyle = '#263d48';
    portraitCtx.fillRect(-10, -30, 20, 16);
    portraitCtx.fillStyle = '#3c5660';
    portraitCtx.fillRect(-9, -30, 18, 5);
    portraitCtx.fillStyle = '#617d84';
    portraitCtx.fillRect(-8, -29, 12, 1);
    portraitCtx.fillRect(-10, -27, 2, 7);
    portraitCtx.fillStyle = '#ffffff';
    portraitCtx.globalAlpha = 0.45;
    portraitCtx.fillRect(-8, -11, 2, 12);
    portraitCtx.fillRect(-7, -29, 11, 1);
    portraitCtx.globalAlpha = 1;
    portraitCtx.fillStyle = '#e7f1e9';
    portraitCtx.fillRect(-8, -25, 10, 10);
    portraitCtx.fillStyle = '#d6b58f';
    portraitCtx.fillRect(2, -22, 6, 6);
    portraitCtx.fillStyle = '#0c2029';
    portraitCtx.fillRect(5, -21, 3, 3);
    portraitCtx.fillStyle = '#58e1d2';
    portraitCtx.fillRect(1, -28, 10, 6);
    portraitCtx.fillStyle = '#bff9ed';
    portraitCtx.fillRect(5, -27, 5, 2);
    portraitCtx.fillStyle = '#b8f36b';
    portraitCtx.fillRect(-6, -33, 10, 3);
    portraitCtx.restore();
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const frameDelta = Math.max(0, (now - lastFrame) / 1000);
    lastFrame = now;
    renderAccumulator += frameDelta;
    const steps = Math.floor((renderAccumulator + 0.0001) / FRAME_INTERVAL);
    if (steps < 1) return;
    const dt = Math.min(0.033, steps * FRAME_INTERVAL);
    renderAccumulator = Math.max(0, renderAccumulator - dt);
    elapsed += dt;
    if (state === 'playing') update(dt);
    else updateParticles(dt);
    draw();
    fpsFrames++;
    fpsTimer += dt;
    if (fpsTimer >= 0.6) {
      $('fpsLabel').textContent = Math.round(fpsFrames / fpsTimer);
      fpsFrames = 0;
      fpsTimer = 0;
    }
  }

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    const screenX = (event.clientX - rect.left) / rect.width * canvas.width;
    const screenY = (event.clientY - rect.top) / rect.height * canvas.height;
    mouse.screenX = screenX;
    mouse.screenY = screenY;
    mouse.x = (screenX - view.ox) / view.scale;
    mouse.y = (screenY - view.oy) / view.scale;
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', (event) => {
    collapseFloatMenu();
    if (event.button !== 0 || state !== 'playing') return;
    updatePointer(event);
    mouse.down = true;
    canvas.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener('pointerup', () => { mouse.down = false; handleFireRelease(); });
  canvas.addEventListener('wheel', (event) => {
    if (state !== 'playing') return;
    event.preventDefault();
    switchWeapon();
  }, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('contextmenu', (event) => {
    if (!event.target.closest('input, textarea')) event.preventDefault();
  });
  document.addEventListener('selectstart', (event) => {
    if (!event.target.closest('input, textarea')) event.preventDefault();
  });
  document.addEventListener('gesturestart', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j'].includes(key)) event.preventDefault();
    keys.add(key);
    if (key === ' ' && !event.repeat) dash();
    if (key === 'q' && !event.repeat) switchWeapon();
    if (key === 'f' && !event.repeat) toggleAutoFire();
    if (key === 'e' && !event.repeat) tryInteract();
    if (key === 'escape' && !event.repeat && !$('historyModal').classList.contains('hidden')) {
      closeHistory();
      return;
    }
    if (key === 'escape' && !event.repeat && !$('buildModal').classList.contains('hidden')) {
      closeBuild();
      return;
    }
    if ((key === 'escape' || key === 'p') && !event.repeat && !$('guideModal').classList.contains('hidden')) {
      closeGuide();
      return;
    }
    if (key === 'escape' && !event.repeat && $('floatingActions').classList.contains('expanded')) {
      collapseFloatMenu();
      return;
    }
    if (key === 'escape' && !event.repeat && state === 'special') {
      finishSpecial();
      return;
    }
    if (key === 'escape' && !event.repeat && state === 'shop') {
      leaveShop();
      return;
    }
    if (key === 'escape' && !event.repeat && layoutMode) {
      closeLayoutEditor();
      return;
    }
    if (key === 'escape' && !event.repeat && !$('dashboardDrawer').classList.contains('hidden')) {
      closeDashboard();
      return;
    }
    if ((key === 'escape' || key === 'p') && !event.repeat) togglePause();
    if (key === 'enter' && !event.repeat && (state === 'menu' || state === 'end')) startGame();
    if (state === 'upgrade' && ['1', '2', '3'].includes(key) && !event.repeat) selectUpgrade(Number(key) - 1);
  });
  window.addEventListener('keyup', (event) => { const key = event.key.toLowerCase(); keys.delete(key); if (key === 'j') handleFireRelease(); });
  window.addEventListener('blur', () => {
    saveGame();
    keys.clear();
    mouse.down = false;
    if (state === 'playing') togglePause();
  });
  window.addEventListener('beforeunload', saveGame);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });

  const joystick = $('joystick');
  const joystickKnob = $('joystickKnob');
  let joystickPointer = null;
  function moveJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const max = rect.width * 0.32;
    const length = Math.hypot(dx, dy);
    if (length > max) { dx = dx / length * max; dy = dy / length * max; }
    touch.x = dx / max;
    touch.y = dy / max;
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  joystick.addEventListener('pointerdown', (event) => {
    joystickPointer = event.pointerId;
    touch.active = true;
    joystick.setPointerCapture(event.pointerId);
    moveJoystick(event);
  });
  joystick.addEventListener('pointermove', (event) => { if (event.pointerId === joystickPointer) moveJoystick(event); });
  function releaseJoystick() {
    joystickPointer = null;
    touch.active = false;
    touch.x = 0;
    touch.y = 0;
    joystickKnob.style.transform = '';
  }
  joystick.addEventListener('pointerup', releaseJoystick);
  joystick.addEventListener('pointercancel', releaseJoystick);
  $('touchFire').addEventListener('pointerdown', (event) => { touch.firing = true; event.currentTarget.setPointerCapture(event.pointerId); });
  $('touchFire').addEventListener('pointerup', () => { touch.firing = false; handleFireRelease(); });
  $('touchFire').addEventListener('pointercancel', () => { touch.firing = false; handleFireRelease(); });
  $('touchDash').addEventListener('pointerdown', dash);
  $('touchSwitch').addEventListener('pointerdown', switchWeapon);
  $('touchInteract').addEventListener('pointerdown', tryInteract);
  $('hudAutoFireBtn').addEventListener('click', toggleAutoFire);
  $('floatAutoFireBtn').addEventListener('click', toggleAutoFire);
  $('pauseAutoFireBtn').addEventListener('click', toggleAutoFire);
  $('hudWeapon0').addEventListener('click', () => switchToWeapon(0));
  $('hudWeapon1').addEventListener('click', () => switchToWeapon(1));

  $('startBtn').addEventListener('click', () => startGame('campaign'));
  $('endlessBtn').addEventListener('click', () => startGame('endless'));
  $('trialBtn').addEventListener('click', () => startGame('trial'));
  $('continueBtn').addEventListener('click', continueGame);
  $('saveExitBtn').addEventListener('click', returnToMenu);
  $('againBtn').addEventListener('click', () => startGame(currentMode()));
  $('historyBtn').addEventListener('click', openHistory);
  $('endHistoryBtn').addEventListener('click', openHistory);
  $('closeHistory').addEventListener('click', closeHistory);
  $('exportJsonBtn').addEventListener('click', () => exportHistory('json'));
  $('exportCsvBtn').addEventListener('click', () => exportHistory('csv'));
  $('historyModal').addEventListener('click', (event) => { if (event.target === $('historyModal')) closeHistory(); });
  $('portraitButton').addEventListener('click', openBuild);
  $('hudProfileBtn').addEventListener('click', openBuild);
  $('closeBuild').addEventListener('click', closeBuild);
  $('closeBuildBtn').addEventListener('click', closeBuild);
  $('buildModal').addEventListener('click', (event) => { if (event.target === $('buildModal')) closeBuild(); });
  $('dashboardBtn').addEventListener('click', openDashboard);
  $('closeDashboard').addEventListener('click', closeDashboard);
  $('drawerBackdrop').addEventListener('click', closeDashboard);
  $('pauseBtn').addEventListener('click', togglePause);
  $('resumeBtn').addEventListener('click', togglePause);
  $('restartBtn').addEventListener('click', () => startGame(currentMode()));
  function syncSoundButtons() {
    for (const id of ['soundBtn', 'floatSoundBtn']) {
      $(id).classList.toggle('muted', muted);
      $(id).setAttribute('aria-label', muted ? '开启音效' : '关闭音效');
    }
  }

  function toggleSound() {
    muted = !muted;
    syncSoundButtons();
    if (!muted) initAudio();
  }

  $('soundBtn').addEventListener('click', toggleSound);
  $('floatSoundBtn').addEventListener('click', toggleSound);
  $('updateBtn').addEventListener('click', () => window.VaultAndroid?.checkForUpdate());
  $('floatUpdateBtn').addEventListener('click', () => window.VaultAndroid?.checkForUpdate());
  $('floatDashboardBtn').addEventListener('click', openDashboard);
  $('floatMenuBtn').addEventListener('click', toggleFloatMenu);
  $('floatPauseBtn').addEventListener('click', togglePause);
  $('floatLayoutBtn').addEventListener('click', openLayoutEditor);
  $('pauseLayoutBtn').addEventListener('click', openLayoutEditor);
  $('doneLayoutBtn').addEventListener('click', closeLayoutEditor);
  $('resetLayoutBtn').addEventListener('click', resetButtonLayout);
  $('leaveShopBtn').addEventListener('click', leaveShop);
  $('refreshShopBtn').addEventListener('click', refreshShop);
  $('enterChapterBtn').addEventListener('click', enterNextChapter);
  $('leaveSpecialBtn').addEventListener('click', finishSpecial);
  $('guideBtn').addEventListener('click', () => $('guideModal').classList.remove('hidden'));
  $('closeGuide').addEventListener('click', closeGuide);
  $('gotItBtn').addEventListener('click', () => {
    closeGuide();
    if (state === 'menu') startGame();
  });
  $('guideModal').addEventListener('click', (event) => { if (event.target === $('guideModal')) closeGuide(); });

  function loadButtonLayout() {
    const merged = JSON.parse(JSON.stringify(DEFAULT_BUTTON_LAYOUT));
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) || 'null');
      if (!saved) return merged;
      for (const key of Object.keys(DEFAULT_BUTTON_LAYOUT)) {
        if (Number.isFinite(saved[key]?.x) && Number.isFinite(saved[key]?.y)) {
          merged[key] = { x: clamp(saved[key].x, 0.04, 0.96), y: clamp(saved[key].y, 0.04, 0.96) };
        }
      }
    } catch (_) {}
    return merged;
  }

  function applyButtonLayout() {
    const wrap = $('canvasWrap');
    const rect = wrap.getBoundingClientRect();
    document.querySelectorAll('[data-layout-key]').forEach((element) => {
      const key = element.dataset.layoutKey;
      const position = buttonLayout[key] || DEFAULT_BUTTON_LAYOUT[key];
      if (!position) return;
      if (position.custom === false) {
        element.style.removeProperty('left');
        element.style.removeProperty('top');
        element.style.removeProperty('right');
        element.style.removeProperty('bottom');
        return;
      }
      const edgeMargin = position.edge ? 0.003 : 0.01;
      const marginX = Math.min(0.2, (element.offsetWidth || 70) / 2 / Math.max(1, rect.width) + edgeMargin);
      const marginY = Math.min(0.2, (element.offsetHeight || 50) / 2 / Math.max(1, rect.height) + edgeMargin);
      element.style.left = `${clamp(position.x, marginX, 1 - marginX) * 100}%`;
      element.style.top = `${clamp(position.y, marginY, 1 - marginY) * 100}%`;
      element.style.right = 'auto';
      element.style.bottom = 'auto';
    });
    const menuRect = $('floatMenuBtn').getBoundingClientRect();
    if (menuRect.width > 0) {
      $('floatActionGroup').style.right = `${Math.max(8, rect.right - menuRect.right)}px`;
      $('floatActionGroup').style.top = `${Math.max(8, menuRect.bottom - rect.top + 8)}px`;
    }
  }

  function saveButtonLayout() {
    try { localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(buttonLayout)); } catch (_) {}
  }

  function openLayoutEditor() {
    if (layoutMode) return;
    collapseFloatMenu();
    if (state === 'playing') togglePause();
    layoutMode = true;
    $('pauseScreen').classList.add('hidden');
    $('layoutScreen').classList.remove('hidden');
    $('stageFrame').classList.add('layout-editing');
    requestAnimationFrame(applyButtonLayout);
  }

  function closeLayoutEditor() {
    if (!layoutMode) return;
    layoutMode = false;
    layoutDrag = null;
    $('layoutScreen').classList.add('hidden');
    $('stageFrame').classList.remove('layout-editing');
    if (state === 'paused') $('pauseScreen').classList.remove('hidden');
    saveButtonLayout();
  }

  function resetButtonLayout() {
    buttonLayout = JSON.parse(JSON.stringify(DEFAULT_BUTTON_LAYOUT));
    applyButtonLayout();
    saveButtonLayout();
  }

  function initLayoutEditor() {
    document.querySelectorAll('[data-layout-key]').forEach((element) => {
      element.addEventListener('pointerdown', (event) => {
        if (!layoutMode) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        element.setPointerCapture(event.pointerId);
        layoutDrag = { key: element.dataset.layoutKey, element, pointerId: event.pointerId };
      }, true);
      element.addEventListener('pointermove', (event) => {
        if (!layoutMode || !layoutDrag || layoutDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        const rect = $('canvasWrap').getBoundingClientRect();
        const edgeMargin = buttonLayout[layoutDrag.key]?.edge ? 0.003 : 0.01;
        const marginX = Math.min(0.2, element.offsetWidth / 2 / rect.width + edgeMargin);
        const marginY = Math.min(0.2, element.offsetHeight / 2 / rect.height + edgeMargin);
        const position = {
          x: clamp((event.clientX - rect.left) / rect.width, marginX, 1 - marginX),
          y: clamp((event.clientY - rect.top) / rect.height, marginY, 1 - marginY),
          edge: Boolean(buttonLayout[layoutDrag.key]?.edge)
        };
        buttonLayout[layoutDrag.key] = position;
        element.style.left = `${position.x * 100}%`;
        element.style.top = `${position.y * 100}%`;
      });
      element.addEventListener('pointerup', (event) => {
        if (!layoutMode || !layoutDrag || layoutDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        layoutDrag = null;
        saveButtonLayout();
      });
      element.addEventListener('pointercancel', () => { if (layoutMode) layoutDrag = null; });
    });
    document.addEventListener('click', (event) => {
      if (layoutMode && event.target.closest('[data-layout-key]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  function closeGuide() {
    $('guideModal').classList.add('hidden');
  }

  if (window.VaultAndroid) {
    $('updateBtn').classList.remove('hidden');
    $('floatUpdateBtn').classList.remove('hidden');
  }
  updateContinueButton();
  initLayoutEditor();
  applyButtonLayout();
  buildMap();
  resizeCanvas();
  if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe($('canvasWrap'));
  else window.addEventListener('resize', resizeCanvas);
  updateUI();
  requestAnimationFrame(loop);
})();
