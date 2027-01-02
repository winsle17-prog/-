'use strict';
/* =====================================================================
   도담록 (v1.3)  ·  오리지널 IP · 16:9 웹게임
   전원 3D 3/4 사선 전투 씬(세이메이·설녀·코하쿠·도깨비) · 원작 고증 스킬
   · 머리 위 단일 체력바 · 결빙/기절 3D 표현 · 컷인 정리
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const stage = $('#stage');

/* =====================================================================
   1. DATA
   ===================================================================== */
/* ---- 가로 파노라마 마을: 3패널 × 1280 = 3840px (좌우 자유 패닝) ---- */
const WORLD_W = 3840;
const PAN_VIEW = 1280;
const SKIN_LIST = [
  { id: 'village', name: '여름 달빛 마을', season: 'summer', img: 'assets/courtyard_summer.jpg', desc: '등불이 흔들리는 여름 달빛 아래의 작은 마을', leaf: 'mote', accent: '#ffcf7a', bgm: 'courtyard', unlock: { type: 'free' } },
  { id: 'winter', name: '겨울 눈 내리는 마을', season: 'winter', img: 'assets/courtyard_winter.jpg', desc: '눈이 소복이 쌓인 고요한 겨울 밤의 마을', leaf: 'snow', accent: '#bfe4ff', bgm: 'winter', unlock: { type: 'free' } },
  { id: 'sakura', name: '보랏빛 벚꽃 마을', season: 'sakura', img: 'assets/courtyard_sakura.jpg', desc: '거대한 벚꽃나무 아래 보랏빛 꽃잎이 흩날리는 마을', leaf: 'petal', accent: '#f3a8ff', bgm: 'courtyard', unlock: { type: 'clearOrJade', stage: '1-3', chapter: '제1장', jade: 200, label: '제1장 클리어 또는 곡옥 200' } },
  { id: 'autumn', name: '단풍 노을 마을', season: 'autumn', img: 'assets/courtyard_autumn.jpg', desc: '붉게 물든 단풍과 은은한 등불이 어우러진 마을', leaf: 'maple', accent: '#ff9a5c', bgm: 'courtyard', unlock: { type: 'clearOrJade', stage: '2-3', chapter: '제2장', jade: 300, label: '제2장 클리어 또는 곡옥 300' } }
];
const SKINS = {};
SKIN_LIST.forEach(sk => { sk.pan = { left: `assets/pan_${sk.season}_left.jpg`, center: sk.img, right: `assets/pan_${sk.season}_right.jpg` }; SKINS[sk.id] = sk; });
const SKIN_ORDER = SKIN_LIST.map(s => s.id);
const TITLES = [
  { id: 'new', name: '새내기 음양사', need: () => true },
  { id: 'lv5', name: '달빛 순례자', need: () => state.lv >= 5 },
  { id: 'clear1', name: '고개지기', need: () => !!state.cleared['1-3'] },
  { id: 'clear2', name: '붉은 등불의 친구', need: () => !!state.cleared['2-3'] },
  { id: 'win5', name: '백귀의 친구', need: () => (state.stats.wins || 0) >= 5 },
  { id: 'codex8', name: '전서 수집가', need: () => Object.keys(state.chars).length >= 8 },
  { id: 'summon10', name: '부적 명인', need: () => (state.stats.summons || 0) >= 10 }
];
function titleObj(id) { return TITLES.find(t => t.id === id) || TITLES[0]; }
function titleUnlocked(t) { try { return !!t.need(); } catch (e) { return false; } }
function curTitleName() { const t = titleObj(state.title); return t.name; }
const MAX_FEATURED = 4;

/* v1.2 등급 체계: N · R · SR · SSR (SP 등급 제외) */
const RARITY_BASE = {
  N: { hp: 780, atk: 128, def: 48, spd: 96, crit: 0.04 },
  R: { hp: 900, atk: 150, def: 55, spd: 100, crit: 0.05 },
  SR: { hp: 1150, atk: 195, def: 70, spd: 105, crit: 0.08 },
  SSR: { hp: 1400, atk: 250, def: 85, spd: 110, crit: 0.10 }
};
const RAR_COLOR = { N: '#a9b8c8', R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d' };
const ROLE_MOD = {
  '공격': { hp: 0.9, atk: 1.2, def: 0.95, spd: 0, crit: 0.03 },
  '속공': { hp: 0.92, atk: 1.06, def: 0.9, spd: 16, crit: 0.12 },
  '치유': { hp: 1.08, atk: 0.86, def: 1.0, spd: 4, crit: 0 },
  '보조': { hp: 1.0, atk: 0.9, def: 1.0, spd: 8, crit: 0 },
  '방어': { hp: 1.26, atk: 0.8, def: 1.45, spd: -4, crit: 0 },
  '백귀술사': { hp: 1.0, atk: 1.0, def: 1.0, spd: 0, crit: 0 }
};
const ROLE_BADGE = { '공격': '刃', '속공': '迅', '치유': '癒', '보조': '祝', '방어': '盾', '백귀술사': '陰', '보스': '魁', '요괴': '妖' };

/* ---- statuses ---- */
const STATUS = {
  atkUp: { name: '공격력 증가', short: '공↑', kind: 'good' },
  defUp: { name: '방어력 증가', short: '방↑', kind: 'good' },
  spdUp: { name: '속도 증가', short: '속↑', kind: 'good' },
  shield: { name: '보호막', short: '보호막', kind: 'good' },
  atkDown: { name: '공격력 감소', short: '공↓', kind: 'bad' },
  defDown: { name: '방어력 감소', short: '방↓', kind: 'bad' },
  weak: { name: '받는 피해 증가', short: '받피해↑', kind: 'bad' },
  poison: { name: '중독', short: '독', kind: 'bad' },
  freeze: { name: '빙결', short: '빙결', kind: 'cc' },
  stun: { name: '기절', short: '기절', kind: 'cc' },
  silence: { name: '침묵', short: '침묵', kind: 'cc' }
};
/* v1.3.4: 버프/디버프 미니 아이콘 — 붉은 계열 ▲ = 긍정 버프 · 푸른 계열 ▼ = 부정 디버프 */
const BF_SVG = {
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l8.6 10.2h-5v7.4H8.4v-7.4h-5z" fill="currentColor"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.8L3.4 10.6h5V3.2h7.2v7.4h5z" fill="currentColor"/></svg>',
  shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l7.6 2.8v5.8c0 4.7-3.2 8.6-7.6 10.4-4.4-1.8-7.6-5.7-7.6-10.4V5.4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 6.4v10.8M8.2 10.2h7.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

/* ---- skill factory ---- */
const SK = (o) => Object.assign({ cost: 0, kind: 'dmg', mult: 1.0, hits: 1, target: 'one', fx: 'slash', status: null, statusChance: 0, buff: null, buffTurns: 3, healPct: 0, shieldPct: 0, energy: 1 }, o);
const DEFAULT_KITS = {
  '공격': () => ({
    basic: SK({ mult: 1.0, fx: 'slash' }),
    skill: SK({ cost: 2, mult: 1.85, fx: 'slash', status: 'atkDown', statusChance: 0.55 }),
    ult: SK({ cost: 3, mult: 1.18, target: 'all', fx: 'pillar' })
  }),
  '속공': () => ({
    basic: SK({ mult: 0.98, fx: 'slash' }),
    skill: SK({ cost: 2, mult: 0.92, hits: 2, fx: 'slash', status: 'poison', statusChance: 0.4 }),
    ult: SK({ cost: 3, mult: 2.75, fx: 'slash', buff: 'spdUp' })
  }),
  '치유': () => ({
    basic: SK({ mult: 0.9, fx: 'slash' }),
    skill: SK({ cost: 2, kind: 'heal', healPct: 0.28, target: 'low', fx: 'heal' }),
    ult: SK({ cost: 3, kind: 'heal', healPct: 0.2, target: 'all', fx: 'heal', buff: 'atkUp' })
  }),
  '보조': () => ({
    basic: SK({ mult: 0.95, fx: 'slash' }),
    skill: SK({ cost: 2, kind: 'buff', buff: 'atkUp', target: 'all', fx: 'ring' }),
    ult: SK({ cost: 3, mult: 1.05, target: 'all', fx: 'pillar', status: 'atkDown', statusChance: 0.8 })
  }),
  '방어': () => ({
    basic: SK({ mult: 0.95, fx: 'slash' }),
    skill: SK({ cost: 2, kind: 'shield', shieldPct: 0.18, buff: 'defUp', target: 'all', fx: 'ring' }),
    ult: SK({ cost: 3, mult: 2.45, fx: 'slash', buff: 'defUp' })
  }),
  '백귀술사': () => ({
    basic: SK({ mult: 1.0, fx: 'slash' }),
    skill: SK({ cost: 2, mult: 1.7, fx: 'dark', status: 'defDown', statusChance: 0.6 }),
    ult: SK({ cost: 3, mult: 1.28, target: 'all', fx: 'pillar', buff: 'atkUp' })
  })
};

function mkChar(def) {
  const base = RARITY_BASE[def.rarity] || RARITY_BASE.R;
  const rm = ROLE_MOD[def.role] || ROLE_MOD['공격'];
  return Object.assign({
    hp: Math.round(base.hp * rm.hp), atk: Math.round(base.atk * rm.atk), def: Math.round(base.def * rm.def),
    spd: Math.round(base.spd + rm.spd), crit: +(base.crit + rm.crit).toFixed(2)
  }, def);
}

/* ---- original roster (v1.1 simplified names) ---- */
const CHARS = {};
[
  {
    id: 'sira', name: '세이메이', rarity: 'SSR', role: '백귀술사', img: 'assets/sira.png', voice: null, fixed: true,
    hp: 1450, atk: 240, def: 92, spd: 112, crit: 0.12,
    quote: '달이 기울면 이 마을의 백귀가 길을 연다.',
    names: ['부적 공격', '언령·멸', '언령·수'],
    desc: ['달빛을 새긴 한지 부적을 날려 적 하나를 친다.', '언령을 새긴 부적으로 170% 피해를 주고, 60% 확률로 방어 약화를 새긴다.', '하늘에 백월 결계를 펼쳐 모든 적에게 128% 피해를 주고 아군 전체의 공격을 높인다.']
  },
  {
    id: 'yukino', name: '설녀', rarity: 'R', role: '속공', img: 'assets/yukino.png', voice: 'assets/v_yukino.mp3',
    quote: '눈이 내리면… 제가 먼저 나서겠습니다.',
    names: ['눈덩이', '눈보라', '빙결의 설화'], fx: ['slash', 'slash', 'pillar'], skillStatus: 'freeze', skillStatusChance: 0.35, ultStatus: 'freeze', ultStatusChance: 0.45, ultMult: 1.1,
    desc: ['차갑게 빛나는 얼음 눈덩이를 던져 적 하나를 맞힌다.', '휘몰아치는 눈보라로 적을 두 번 할퀴며 35% 확률로 빙결시킨다.', '모든 적을 얼음으로 묶어 110% 피해를 주고 45% 확률로 빙결시킨다.']
  },
  {
    id: 'kazeno', name: '카제노', rarity: 'R', role: '공격', img: 'assets/kazeno.png', voice: null,
    quote: '바람의 궤적은 화살보다 빠르지.',
    names: ['바람 화살', '돌풍 연사', '풍신의 활시위'], fx: ['slash', 'slash', 'pillar']
  },
  {
    id: 'chochin', name: '쵸친', rarity: 'N', role: '치유', img: 'assets/chochin.png', voice: null,
    quote: '어둠이 무섭지 않아요, 제가 등불을 밝힐게요!',
    names: ['등불 툭툭', '온기 나눔', '환한 등불 축제'], fx: ['slash', 'heal', 'heal']
  },
  {
    id: 'momo', name: '모모', rarity: 'R', role: '공격', img: 'assets/momo.png', voice: null,
    quote: '불꽃놀이 시작이야!',
    names: ['불씨 손가락', '작열 연격', '불꽃 대축제'], fx: ['slash', 'fire', 'fire'], fx2: 'fire'
  },
  {
    id: 'kappa', name: '갓파', rarity: 'N', role: '방어', img: 'assets/kappa.png', voice: null,
    quote: '오, 오리 나오면 안 내놓는다?',
    names: ['머리찍기', '늪의 껍질', '습지의 분노'], fx: ['slash', 'ring', 'slash']
  },
  {
    id: 'kohaku', name: '코하쿠', rarity: 'SR', role: '속공', img: 'assets/kohaku.png', voice: null,
    quote: '코하쿠는 말이야, 꼬리가 아홉 개가 될 때까지 너의 편!',
    names: ['여우불', '구미의 춤', '천여우의 초월'], fx: ['slash', 'fire', 'fire'], fx2: 'fire', skillStatus: 'poison', skillStatusChance: 0.5, ultStatus: 'poison', ultStatusChance: 0.5,
    desc: ['청록빛 여우불 화살을 날려 적 하나를 꿰뚫는다.', '붉고 황금빛 꼬리가 춤추듯 두 번 휘둘러 50% 확률로 중독을 남긴다.', '천여우의 경지를 열어 적 전체를 불꽃으로 태운다.']
  },
  {
    id: 'akatsuki', name: '자목동자', rarity: 'SR', role: '공격', img: 'assets/akatsuki.png', voice: 'assets/v_akatsuki.mp3',
    quote: '타오르지 않는 것은, 이 마을에 남지 못한다.',
    names: ['홍염 참', '화륜 일섬', '홍염 폭풍'], fx: ['slash', 'fire', 'fire'], fx2: 'fire', ultStatus: 'stun', ultStatusChance: 0.4
  },
  {
    id: 'tenmaru', name: '다이텐구', rarity: 'SR', role: '보조', img: 'assets/tenmaru.png', voice: 'assets/v_tenmaru.mp3',
    quote: '바람이 부는 곳에 내 주인이 선다.',
    names: ['깃바람 베기', '폭풍의 고동', '천공의 회오리'], fx: ['slash', 'ring', 'pillar'], ultStatus: 'silence', ultStatusChance: 0.45
  },
  {
    id: 'aoi', name: '아오이', rarity: 'SR', role: '치유', img: 'assets/aoi.png', voice: null,
    quote: '이 숲의 나뭇결이 당신의 상처를 읽습니다.',
    names: ['잎사귀 심지', '새순 치유', '천년의 수호수'], fx: ['slash', 'heal', 'heal']
  },
  {
    id: 'yama', name: '산토끼', rarity: 'SR', role: '보조', img: 'assets/yama.png', voice: null,
    quote: '달방아 빨리 찧어야 한방 간다!',
    names: ['방망이 콩', '신바람 북', '달방아 대소동'], fx: ['slash', 'ring', 'ring'], skillBuff: 'spdUp'
  },
  {
    id: 'sakura', name: '사쿠라', rarity: 'SR', role: '공격', img: 'assets/sakura.png', voice: null,
    quote: '꽃잎이 질 때까지가 한 호흡입니다.',
    names: ['꽃잎 베기', '첫 꽃잎', '벚꽃 만개'], fx: ['slash', 'slash', 'pillar'], skillStatus: 'weak', skillStatusChance: 0.5
  },
  {
    id: 'hozuki', name: '카구야히메', rarity: 'SSR', role: '공격', img: 'assets/hozuki.png', voice: 'assets/v_ssr.mp3',
    quote: '월궁의 마을은 외로웠기에, 당신을 기다렸다.',
    names: ['월궁의 옷깃', '월광 낙하', '월하강림'], fx: ['slash', 'dark', 'pillar'], fx2: 'dark', mult: 1.08
  },
  {
    id: 'suzuka', name: '스즈카', rarity: 'SSR', role: '속공', img: 'assets/suzuka.png', voice: 'assets/v_ssr.mp3',
    quote: '꽃은 피고 지고… 그렇게 몇 번이고 당신을 굽어봤다.',
    names: ['화첨 단격', '홍련 화살', '천화의 춤'], fx: ['slash', 'fire', 'fire'], fx2: 'fire', mult: 1.05
  },
  {
    id: 'byakko', name: '긴가', rarity: 'SSR', role: '방어', img: 'assets/byakko.png', voice: 'assets/v_ssr.mp3',
    quote: '백호의 이름으로, 이 길을 지킨다.',
    names: ['호爪 할퀴기', '백호의 창방패', '백호 강림'], fx: ['slash', 'ring', 'slash']
  },
  {
    id: 'raiden', name: '라이덴', rarity: 'SSR', role: '공격', img: 'assets/raiden.png', voice: 'assets/v_ssr.mp3',
    quote: '천둥은 심판이 오기 전에 울린다.',
    names: ['번개 베기', '뇌명 일도', '만뢰 귀환'], fx: ['slash', 'lightning', 'lightning'], fx2: 'lightning', mult: 1.1
  },
  {
    id: 'amaterasu', name: '아마테라', rarity: 'SSR', role: '치유', img: 'assets/amaterasu.png', voice: 'assets/v_ssr.mp3',
    quote: '해가 기울어도, 이 마을에는 빛이 남는다.',
    names: ['해가 비추기', '천광의 가호', '만개 광휘'], fx: ['slash', 'heal', 'pillar'], mult: 1.08
  },
  {
    id: 'reika', name: '레이카', rarity: 'SSR', role: '공격', img: 'assets/reika.png', voice: 'assets/v_akatsuki.mp3',
    quote: '홍련은 불 지르는 것이 아니라… 태워 버리는 것.',
    names: ['홍련 베기', '연옥의 불꽃', '홍련 만개'], fx: ['slash', 'fire', 'fire'], fx2: 'fire', mult: 1.12
  }
].forEach(d => {
  const c = mkChar(d);
  const kit = DEFAULT_KITS[c.role]();
  const fx = d.fx || [];
  const b = Object.assign({}, kit.basic, { name: c.names[0], desc: c.desc ? c.desc[0] : '', fx: fx[0] || kit.basic.fx });
  const s = Object.assign({}, kit.skill, { name: c.names[1], desc: c.desc ? c.desc[1] : '', fx: fx[1] || kit.skill.fx });
  const u = Object.assign({}, kit.ult, { name: c.names[2], desc: c.desc ? c.desc[2] : '', fx: fx[2] || kit.ult.fx });
  if (c.fx2 && s.kind === 'dmg') { s.fx = c.fx2; if (u.kind === 'dmg') u.fx = c.fx2; }
  else if (c.fx2 && s.kind !== 'dmg' && u.kind === 'dmg') u.fx = c.fx2;
  if (c.skillStatus) { s.status = c.skillStatus; s.statusChance = c.skillStatusChance || 0.4; }
  if (c.skillBuff) { s.buff = c.skillBuff; }
  if (c.ultStatus) { u.status = c.ultStatus; u.statusChance = c.ultStatusChance || 0.4; }
  if (c.ultMult) u.mult = c.ultMult;
  if (c.mult) { if (b.kind === 'dmg') b.mult *= c.mult; if (s.kind === 'dmg') s.mult *= c.mult; if (u.kind === 'dmg') u.mult *= c.mult; }
  if (d.role === '백귀술사') u.buffAll = true;
  c.kit = { basic: b, skill: s, ult: u };
  CHARS[c.id] = c;
});
const ROSTER_IDS = Object.keys(CHARS).filter(id => !CHARS[id].fixed);
let TOTAL_CODEX = Object.keys(CHARS).length;
const CHAR_BACK = { sira: 'assets/back_seimei.png', yukino: 'assets/back_yuki.png', kohaku: 'assets/back_kohaku.png' };

/* ---- v1.2 스킬별 컬러 아이콘 & 전투 VFX 스타일 ---- */
const CHAR_SKICON = {
  sira: { basic: 'sk_talisman_hit', skill: 'sk_metsu', ult: 'sk_guard' },
  yukino: { basic: 'sk_snowball', skill: 'sk_blizzard', ult: 'sk_el_ice' },
  kohaku: { basic: 'sk_foxfire', skill: 'sk_fox_dance', ult: 'sk_el_fire' },
  hozuki: { basic: 'sk_el_dark', skill: 'sk_el_dark', ult: 'sk_el_dark' },
  akatsuki: { basic: 'sk_el_fire', skill: 'sk_el_fire', ult: 'sk_el_fire' },
  raiden: { basic: 'sk_el_lightning', skill: 'sk_el_lightning', ult: 'sk_el_lightning' },
  suzuka: { basic: 'sk_el_fire', skill: 'sk_el_fire', ult: 'sk_el_fire' },
  reika: { basic: 'sk_el_fire', skill: 'sk_el_fire', ult: 'sk_el_fire' },
  amaterasu: { basic: 'sk_el_talisman', skill: 'sk_el_heal', ult: 'sk_el_heal' },
  tenmaru: { basic: 'sk_el_wind', skill: 'sk_el_wind', ult: 'sk_el_wind' },
  kazeno: { basic: 'sk_el_wind', skill: 'sk_el_wind', ult: 'sk_el_wind' }
};
function skillIconFor(charId, key, sk) {
  const m = CHAR_SKICON[charId]; if (m && m[key]) return 'assets/' + m[key] + '.png';
  if (sk) {
    if (sk.kind === 'heal') return 'assets/sk_el_heal.png';
    if (sk.kind === 'buff' || sk.kind === 'shield') return 'assets/sk_guard.png';
    const f = { fire: 'sk_el_fire', dark: 'sk_el_dark', lightning: 'sk_el_lightning', heal: 'sk_el_heal', ring: 'sk_guard', pillar: 'sk_el_talisman', slash: 'sk_el_slash' }[sk.fx];
    if (f) return 'assets/' + f + '.png';
  }
  return 'assets/sk_el_slash.png';
}
const CHAR_VFX = {
  sira: { basic: 'talisman', skill: 'metsu', ult: 'hex' },
  yukino: { basic: 'ice', skill: 'blizzard', ult: 'ice' },
  kohaku: { basic: 'foxfire', skill: 'foxdance', ult: 'foxfire' },
  hozuki: { basic: 'dark', skill: 'dark', ult: 'dark' },
  akatsuki: { basic: 'fire', skill: 'fire', ult: 'fire' },
  raiden: { basic: 'lightning', skill: 'lightning', ult: 'lightning' },
  suzuka: { basic: 'fire', skill: 'fire', ult: 'fire' },
  reika: { basic: 'fire', skill: 'fire', ult: 'fire' },
  amaterasu: { basic: 'talisman', skill: 'heal', ult: 'heal' },
  tenmaru: { basic: 'wind', skill: 'wind', ult: 'wind' },
  kazeno: { basic: 'wind', skill: 'wind', ult: 'wind' }
};
function vfxStyleFor(charId, key, sk) {
  const m = CHAR_VFX[charId]; if (m && m[key]) return m[key];
  if (sk.kind === 'heal') return 'heal';
  if (sk.kind === 'buff' || sk.kind === 'shield') return 'buff';
  return ({ fire: 'fire', dark: 'dark', lightning: 'lightning', pillar: 'talisman', ring: 'buff', heal: 'heal', slash: 'slash' })[sk.fx] || 'slash';
}
Object.values(CHARS).forEach(c => {
  ['basic', 'skill', 'ult'].forEach(k => {
    const sk = c.kit[k]; sk.key = k; sk.vfx = vfxStyleFor(c.id, k, sk); sk.icon = skillIconFor(c.id, k, sk);
  });
});
/* ---- v1.3 세이메이: 원작 《음양사》 기준 — 부적 평타 + 언령 3종(멸·성·수) ---- */
(function () {
  const c = CHARS.sira;
  const basic = SK({ name: '부적 공격', mult: 1.0, fx: 'talisman', target: 'one', energy: 1, cost: 0 });
  basic.desc = '달빛을 새긴 한지 부적 1장을 날려 적 하나를 친다.';
  /* v1.3.4: 음양사(세이메이)는 도깨비불을 쓰지 않는다 — 모든 스킬 소모 0 · 짧은 재사용 대기(턴)만 */
  const metsu = SK({ name: '언령·멸', kind: 'debuff', cost: 0, target: 'all', fx: 'dark', status: 'weak', statusChance: 1, energy: 0 });
  metsu.desc = '적 전체에 받는 피해 +30%를 2턴 부여한다(직접 피해 없음). 언령·성과 중첩된다. 재사용 2턴.';
  const star = SK({ name: '언령·성', kind: 'buff', cost: 0, target: 'all', buff: 'atkUp', buffTurns: 3, fx: 'ring', energy: 0 });
  star.desc = '하늘의 별을 불러 아군 전체의 공격을 높인다 (+32% · 3턴). 재사용 2턴.';
  const su = SK({ name: '언령·수', kind: 'shield', cost: 0, target: 'all', shieldPct: 0.24, fx: 'ring', energy: 0 });
  su.desc = '백월의 결계를 펼쳐 아군 전체를 감싸는 보호막을 만든다 (최대 생명 24% 흡수 · 3턴). 재사용 3턴.';
  basic.key = 'basic'; basic.vfx = 'talisman'; basic.icon = 'assets/sk_talisman_hit.png';
  metsu.key = 'skill'; metsu.vfx = 'metsu'; metsu.icon = 'assets/sk_metsu.png'; metsu.cd = 2;
  star.key = 'skill2'; star.vfx = 'star'; star.icon = 'assets/sk_el_lightning.png'; star.cd = 2;
  su.key = 'ult'; su.vfx = 'hex'; su.icon = 'assets/sk_guard.png'; su.cd = 3;
  c.kit = { basic, skill: metsu, skill2: star, ult: su };
})();
/* ---- v1.3.4 설녀: 원작 《음양사》 기준 — 평타(도깨비불 0) · 빙갑술 패시브(0) · 눈보라(도깨비불 3) ---- */
(function () {
  const c = CHARS.yukino;
  const basic = SK({ name: '눈덩이', mult: 1.0, fx: 'ice', target: 'one', cost: 0, energy: 0 });
  basic.desc = '손끝에 맺힌 날카로운 고드름 하나를 곧게 날려 적 하나를 꿰뚫는다.';
  const armor = SK({ name: '빙갑술', kind: 'shield', cost: 0, target: 'self', shieldPct: 0.18, fx: 'ring', energy: 0 });
  armor.desc = '몸을 감싸는 서리 갑옷 — 최대 생명 18%를 흡수하는 보호막을 두른다 (재사용 3턴).';
  const bliz = SK({ name: '눈보라', kind: 'dmg', cost: 3, mult: 1.05, target: 'all', fx: 'blizzard', status: 'freeze', statusChance: 0.35, energy: 0, ult: true });
  bliz.desc = '몰아치는 눈보라가 적 전체를 세 차례 후두두둑 내리꽂으며 35% 확률로 빙결시킨다.';
  basic.key = 'basic'; basic.vfx = 'ice';
  armor.key = 'skill'; armor.vfx = 'buff'; armor.cd = 3;
  bliz.key = 'ult'; bliz.vfx = 'blizzard';
  c.kit = { basic, skill: armor, ult: bliz };
})();
/* 스킬 시전 기합 보이스 (일본어) — 시전 시 BGM 덕킹 */
const SKILL_VOICE = {
  sira: { skill: 'assets/voices/seimei_metsu.mp3', ult: 'assets/voices/seimei_guard.mp3' },
  yukino: { skill: 'assets/voices/yuki_blizzard.mp3' },
  kohaku: { skill: 'assets/voices/kohaku_dance.mp3' },
  hozuki: { skill: 'assets/voices/kagura_butterfly.mp3', ult: 'assets/voices/kagura_butterfly.mp3' }
};

/* ---- enemies ---- */
const ENEMIES = {
  e_oni: { name: '도깨비 패거리', img: 'assets/e_oni.png', hp: 640, atk: 92, def: 30, spd: 88, crit: 0.03, sk: { name: '몽둥이 휘두르기', mult: 1.5 } },
  e_karasu: { name: '까마귀 요괴', img: 'assets/e_karasu.png', hp: 520, atk: 98, def: 22, spd: 104, crit: 0.06, sk: { name: '검은 깃털', mult: 1.4 } },
  e_hone: { name: '뼈걸이 요괴', img: 'assets/e_hone.png', hp: 720, atk: 104, def: 34, spd: 92, crit: 0.04, sk: { name: '뼈 손톱', mult: 1.55, status: 'poison' } },
  e_aoandon: { name: '푸른 등불 귀', img: 'assets/e_aoandon.png', hp: 600, atk: 108, def: 26, spd: 100, crit: 0.05, sk: { name: '푸른 불꽃', mult: 1.5, status: 'atkDown' } },
  e_kijo: { name: '홍련 산귀신', img: 'assets/e_kijo.png', hp: 900, atk: 118, def: 40, spd: 96, crit: 0.06, sk: { name: '핏빛 손톱', mult: 1.6, status: 'atkDown' } },
  e_yasha: { name: '붉은 야차', img: 'assets/e_yasha.png', hp: 1050, atk: 128, def: 48, spd: 98, crit: 0.07, sk: { name: '쇠도끼 내려치기', mult: 1.65 } },
  e_ubume: { name: '비구름 우부메', img: 'assets/e_ubume.png', hp: 980, atk: 122, def: 38, spd: 106, crit: 0.06, sk: { name: '빗줄기 휘감기', mult: 1.45, status: 'freeze' } },
  e_kuro: { name: '그림자 술사', img: 'assets/e_kuro.png', hp: 1650, atk: 132, def: 52, spd: 104, crit: 0.08, boss: true, immune: ['defDown'], immuneLabel: '방어 저항', trait: '빙결 통함 · 방어력 감소 저항 · HP 50% 이하 시 도깨비불 1 흡수', sk: { name: '그림자 저주', mult: 1.55, status: 'poison' } },
  e_higan: { name: '홍화의 요녀', img: 'assets/e_higan.png', hp: 2300, atk: 152, def: 58, spd: 108, crit: 0.09, boss: true, immune: ['stun', 'freeze'], vuln: { poison: 1.5 }, trait: '기절·빙결 면역 · 독 취약 (받는 독 피해 +50%)', sk: { name: '홍화 만발', mult: 1.7, status: 'atkDown' } },
  e_orochi: { name: '고대 이무기', img: 'assets/e_orochi.png', hp: 5200, atk: 182, def: 70, spd: 112, crit: 0.1, boss: true, immune: ['stun', 'freeze', 'silence'], trait: '기절·빙결·침묵 면역 · HP 40% 이하 광폭화 (공격력 +25%)', sk: { name: '여덟 갈래 독니', mult: 1.85, status: 'poison' } }
};

/* ---- stages ---- */
const CHAPTERS = [
  {
    id: 'ch1', name: '제1장 달빛 고개의 그림자', sub: '달빛 고개 · 고요한 마을 외곽', bg: 'assets/bg_shrine.jpg',
    stages: [
      { id: '1-1', name: '길 잃은 등불', x: 20, y: 72, desc: '고갯길 초입, 등불을 노리는 도깨비 패거리가 어슬렁댄다.', enemies: [{ ref: 'e_oni', lv: 1 }, { ref: 'e_oni', lv: 1 }], cost: 5, rw: { gold: 650, exp: 60, jade: 6 }, drop: { id: 's_moon', chance: 0.6 } },
      { id: '1-2', name: '안개 낀 고갯길', x: 44, y: 44, desc: '안개 사이로 까마귀 요괴와 뼈걸이가 길을 막아선다.', enemies: [{ ref: 'e_karasu', lv: 2 }, { ref: 'e_oni', lv: 2 }, { ref: 'e_hone', lv: 2 }], cost: 5, rw: { gold: 880, exp: 85, jade: 8 }, drop: { id: 's_wind', chance: 0.6 } },
      { id: '1-3', name: '그림자 도깨비 대장', x: 74, y: 62, boss: true, desc: '고개를 점령한 그림자 술사. 어둠의 저주를 조심하라.', enemies: [{ ref: 'e_kuro', lv: 3 }, { ref: 'e_oni', lv: 3 }, { ref: 'e_oni', lv: 3 }], cost: 5, rw: { gold: 1500, exp: 150, jade: 20, ticket: 1 }, drop: { id: 's_flame', chance: 0.8 } }
    ]
  },
  {
    id: 'ch2', name: '제2장 붉은 등불 거리', sub: '붉은 등불이 흔들리는 축제의 거리', bg: 'assets/bg_night.jpg',
    stages: [
      { id: '2-1', name: '붉은 등불 골목', x: 22, y: 66, desc: '축제의 불빛 아래, 푸른 등불 귀가 사람들의 그림자를 훔친다.', enemies: [{ ref: 'e_aoandon', lv: 4 }, { ref: 'e_karasu', lv: 4 }, { ref: 'e_aoandon', lv: 4 }], cost: 5, rw: { gold: 1100, exp: 110, jade: 10 }, drop: { id: 's_guard', chance: 0.5 } },
      { id: '2-2', name: '빗소리 다리', x: 48, y: 38, desc: '비구름 우부메가 다리 위로 소나기를 쏟아붓는다.', enemies: [{ ref: 'e_ubume', lv: 5 }, { ref: 'e_hone', lv: 5 }, { ref: 'e_yasha', lv: 5 }], cost: 5, rw: { gold: 1400, exp: 140, jade: 12 }, drop: { id: 's_frost', chance: 0.5 } },
      { id: '2-3', name: '홍화의 요녀', x: 76, y: 60, boss: true, desc: '거리의 축제를 멈춘 홍화의 요녀. 붉은 꽃잎이 칼이 된다.', enemies: [{ ref: 'e_higan', lv: 6 }, { ref: 'e_kijo', lv: 6 }, { ref: 'e_yasha', lv: 6 }], cost: 5, rw: { gold: 2400, exp: 240, jade: 35, ticket: 1 }, drop: { id: 's_moonlit', chance: 0.9 } }
    ]
  },
  {
    id: 'dungeon', name: '영혼 던전 · 고대 이무기', sub: '봉인된 우물 아래 잠든 거대한 뱀', bg: 'assets/bg_dungeon.jpg',
    stages: [
      { id: 'dg-1', name: '고대 이무기', x: 50, y: 50, boss: true, desc: '맹독의 여덟 갈래 독니. 어혼이 탐내는 최상급 영혼을 품었다.', enemies: [{ ref: 'e_orochi', lv: 8 }], cost: 10, rw: { gold: 3200, exp: 320, jade: 50 }, drop: { id: 's_heaven', chance: 1.0 }, soul2: { id: 's_moonlit', chance: 0.7 } }
    ]
  }
];

/* ---- story cutscenes (1-1, 1-3, 2-1, 2-3, 영혼 던전) ---- */
const STORY = {
  '1-1': { bg: 'assets/arena_ch1_wide_cliff.jpg', lines: [
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '달이 높이 떴군. 고갯길 초입에 도깨비들의 기운이 어른거려.' },
    { who: '설녀', img: 'assets/yukino.png', side: 'ally', text: '저 등불… 누군가 길을 잃고 도깨비에게 쫓기고 있어요.' },
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '서두르자. 달빛이 기울기 전에 길을 되찾아야 한다.' }
  ] },
  '1-3': { bg: 'assets/bg_boss_arena.png', lines: [
    { who: '그림자 술사', img: 'assets/e_kuro.png', side: 'enemy', text: '어둠 속에서 기어 나온 백귀들이여… 이 고개를 넘지 못하리라.' },
    { who: '코하쿠', img: 'assets/kohaku.png', side: 'ally', text: '흥! 도깨비불을 몽땅 빼앗아 갈 속셈이지?' },
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '그림자에 삼켜진 등불을 돌려받겠다. 부적으로 길을 여노라.' }
  ] },
  '2-1': { bg: 'assets/bg_village_battle.png', lines: [
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '붉은 등불이 흔들리는 거리… 축제의 웃음소리가 어딘가 무겁게 가라앉아 있다.' },
    { who: '코하쿠', img: 'assets/kohaku.png', side: 'ally', text: '저 골목, 푸른 등불이 사람들의 그림자를 훔치고 있어!' },
    { who: '설녀', img: 'assets/yukino.png', side: 'ally', text: '그림자를 잃으면 길을 돌아가지 못해요. 어서 쫓아가요!' }
  ] },
  '2-3': { bg: 'assets/bg_boss_arena.png', lines: [
    { who: '홍화의 요녀', img: 'assets/e_higan.png', side: 'enemy', text: '어서 오라, 작은 퇴마사들. 붉은 꽃잎이 너희를 맞이하리니.' },
    { who: '코하쿠', img: 'assets/kohaku.png', side: 'ally', text: '불에 타지 않는 꽃이 어디 있겠어! 코하쿠가 꼬리로 날려 버릴게.' },
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '얼음도 기절도 통하지 않는 몸… 독으로 숨통을 조여 가자.' }
  ] },
  'dg-1': { bg: 'assets/bg_boss_arena.png', lines: [
    { who: '아오이', img: 'assets/aoi.png', side: 'ally', text: '우물 아래 잠든 이무기가 깨어났습니다. 봉인이 풀리려 하고 있어요.' },
    { who: '세이메이', img: 'assets/sira.png', side: 'ally', text: '고대의 독니… 빙결도 기절도 침묵도 통하지 않을지 모른다. 호흡을 가다듬어라.' },
    { who: '설녀', img: 'assets/yukino.png', side: 'ally', text: '넘어뜨릴 수 없다면, 끝까지 버텨 내겠습니다.' }
  ] }
};

/* ---- souls (어혼) ---- */
const SOULS = {
  s_moon: { id: 's_moon', name: '달빛 어혼', rarity: 'R', stat: 'atkPct', val: 0.10, txt: '공격 +10%' },
  s_wind: { id: 's_wind', name: '질풍 어혼', rarity: 'R', stat: 'spd', val: 8, txt: '속도 +8' },
  s_guard: { id: 's_guard', name: '수호 어혼', rarity: 'R', stat: 'hpPct', val: 0.12, txt: '생명 +12%' },
  s_flame: { id: 's_flame', name: '맹염 어혼', rarity: 'SR', stat: 'atkPct', val: 0.16, txt: '공격 +16%' },
  s_frost: { id: 's_frost', name: '설원 어혼', rarity: 'SR', stat: 'defPct', val: 0.22, txt: '방어 +22%' },
  s_moonlit: { id: 's_moonlit', name: '월하 어혼', rarity: 'SSR', stat: 'atkPct', val: 0.22, crit: 0.08, txt: '공격 +22% · 치명 +8%' },
  s_heaven: { id: 's_heaven', name: '천광 어혼', rarity: 'SSR', stat: 'hpPct', val: 0.25, atkPct: 0.10, txt: '생명 +25% · 공격 +10%' }
};

const FRIEND_DEFS = [
  { id: 'f1', name: '스즈', lv: 14, ch: 'yama', note: '방금 전 접속' },
  { id: 'f2', name: '렌', lv: 11, ch: 'chochin', note: '1시간 전 접속' },
  { id: 'f3', name: '미나', lv: 17, ch: 'kazeno', note: '방금 전 접속' },
  { id: 'f4', name: '겐', lv: 9, ch: 'kappa', note: '어제 접속' },
  { id: 'f5', name: '사쿠라', lv: 15, ch: 'sakura', note: '3시간 전 접속' }
];
const GUILD_MEMBERS = [
  { name: '서원장 아오이', pts: 12400, note: '접속 중' },
  { name: '스즈', pts: 9800, note: '접속 중' },
  { name: '렌', pts: 7600, note: '1시간 전' },
  { name: '미나', pts: 7200, note: '접속 중' },
  { name: '세이메이', pts: 0, note: '나' }
];
const MISSION_DEFS = [
  { id: 'checkin', icon: '序', name: '음양료 출석', desc: '달빛 서원에 출석한다', need: 1, rw: { gold: 1200, jade: 10 } },
  { id: 'win', icon: '旅', name: '여정 전투 3회 승리', desc: '여정에서 전투에 승리한다', need: 3, rw: { gold: 2500 } },
  { id: 'summon', icon: '符', name: '식신 소환 1회', desc: '부적 또는 곡옥으로 소환한다', need: 1, rw: { ticket: 1 } },
  { id: 'soul', icon: '魂', name: '어혼 장착 1회', desc: '식신 목록에서 어혼을 장착한다', need: 1, rw: { jade: 20 } },
  { id: 'cheer', icon: '友', name: '친구 응원 1회', desc: '친구에게 응원을 보낸다', need: 1, rw: { sushi: 20 } }
];
const HINTS = [
  '마을 뒤편 붉은 토리이 문(여정)을 누르면 달빛 고개로 여정을 떠날 수 있어요.',
  '부적이 10장 있으니, 오른쪽 등불의 소환실에서 첫 소환을 해 보세요!',
  '진법은 3명까지 출전! 식신 목록에서 어혼을 끼우면 전투가 훨씬 수월해요.',
  '왼쪽 위 내 프로필에서 마을 풍경(계절)과 대표 식신, 칭호를 바꿀 수 있어요.',
  '도깨비불은 최대 8개까지 모여요. 필살기는 3개를 씁니다.',
  '마을은 좌우로 밀어 둘러볼 수 있어요. 왼쪽 툇마루에는 쉬고 있는 식신들이 있어요.'
];
const BUBBLE_LINES = {
  left: ['달빛이 참 곱네요… 오늘은 어디로 가 볼까요?', '등불이 흔들리는 걸 보니, 고갯길에 뭔가 있나 봐요.', '초밥이 부족하면 친구들에게 부탁해 보세요.'],
  center: ['음, 부적의 기운이 느껴져…', '달이 기울기 전에 여정을 다녀올까요?', '오늘도 평화로운 마을이군요.'],
  right: ['흥, 내 칼이 심심하다고.', '저 등불 너머에 새로운 동료가 기다리고 있겠군.', '영혼 던전의 이무기는… 만만치 않아.']
};

/* ---- ranking (퇴마 서열표) ---- */
const RANK_NPCS = [
  { name: '렌지', floor: 42, dmg: 1284500, codex: 18 },
  { name: '미즈키', floor: 38, dmg: 1102300, codex: 18 },
  { name: '사쿠야', floor: 35, dmg: 984200, codex: 17 },
  { name: '토우야', floor: 31, dmg: 812700, codex: 16 },
  { name: '나기사', floor: 27, dmg: 705400, codex: 15 },
  { name: '히카루', floor: 22, dmg: 538900, codex: 14 },
  { name: '스이렌', floor: 18, dmg: 402300, codex: 12 },
  { name: '카에데', floor: 13, dmg: 268100, codex: 10 },
  { name: '야토', floor: 9, dmg: 154800, codex: 8 }
];

/* =====================================================================
   2. STATE + 간편 로그인 (계정별 세이브 분리: dodamrok_user_<id>)
   ===================================================================== */
const ACCT_PREFIX = 'dodamrok_save_';          /* v1.3.1: 로그인한 아이디·비밀번호의 계정별 세이브 */
const LEGACY_ACCT_PREFIX = 'dodamrok_user_';   /* v1.2까지의 계정별 세이브 키 — 자동 이주 */
const ACCOUNT_STORE_KEY = 'dodamrok_accounts_v1';   /* 로컬 계정 명단 { id: { h: 비밀번호 해시, at: 가입시각 } } */
const LAST_USER_KEY = 'dodamrok_last_user';
const AUTO_LOGIN_KEY = 'dodamrok_auto_login';   /* v1.3.4: 같은 기기·브라우저에서 자동 로그인 (로그아웃 시 삭제) */
const LEGACY_KEY = 'moon_garden_save_v3';
let currentUser = null;
let state = null;
let curScreen = 'title';
function acctKey(id) { return ACCT_PREFIX + id; }
function legacyAcctKey(id) { return LEGACY_ACCT_PREFIX + id; }
function cleanUserId(raw) { return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 16); }
function acctRegistry() { try { const o = JSON.parse(localStorage.getItem(ACCOUNT_STORE_KEY) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
function acctRegistrySave(o) { try { localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(o)); } catch (e) { } }
/* 비밀번호는 평문으로 저장하지 않는다 — 아이디를 섞은 소금값 + 반복 해시(FNV-1a × 2계열) */
function hashPw(id, pw) {
  let s = 'dodamrok::' + id + '::v1|' + pw, h1 = 0x811c9dc5 >>> 0, h2 = 0x1000193 >>> 0;
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = (Math.imul(h2 ^ c, 0x85ebca6b) + i) >>> 0; }
    s = h1.toString(16) + ':' + h2.toString(16) + '|' + s;
  }
  return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
}
function hasAccount(id) { try { return !!(localStorage.getItem(acctKey(id)) || localStorage.getItem(legacyAcctKey(id))); } catch (e) { return false; } }

function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function defaultState(uname) {
  return {
    name: uname || '세이메이', sound: true, lv: 1, exp: 0, gold: 20000, jade: 300, sushi: 100, sushiMax: 100, tickets: 10,
    skin: 'village', skins: { village: true, winter: true, sakura: false, autumn: false },
    title: 'new', avatar: 'sira', featured: ['yukino'], shake: false,
    chars: { sira: { lv: 1, exp: 0, souls: [null, null] }, yukino: { lv: 1, exp: 0, souls: [null, null] }, kohaku: { lv: 1, exp: 0, souls: [null, null] } },
    newFlags: {},
    /* v1.3.4: 코하쿠는 전투 편성에서 제외 — 세이메이 + 설녀 2인 출전 */
    party: ['sira', 'yukino'],
    souls: [], soulUid: 1,
    cleared: {}, stars: {},
    mail: [
      { id: 'm1', ic: '封', title: '도담록에 오신 것을 환영합니다', sub: '달빛 서원이 드리는 첫 인사', rw: { gold: 5000, tickets: 3, jade: 100 }, claimed: false },
      { id: 'm2', ic: '花', title: '봄맞이 달빛 점검 보상', sub: '마을을 산뜻하게 가꿀 수 있도록', rw: { jade: 50, sushi: 20 }, claimed: false }
    ],
    guild: { lv: 3, exp: 1240, points: 0 },
    missions: { prog: { checkin: 0, win: 0, summon: 0, soul: 0, cheer: 0 }, claimed: {} },
    friends: {}, day: todayStr(), lastSushiTs: Date.now(), mailSeq: 10,
    stats: { wins: 0, summons: 0, totalDmg: 0 }
  };
}
function freshDaily() {
  const t = todayStr();
  if (state.day !== t) {
    state.day = t;
    state.missions = { prog: { checkin: 0, win: 0, summon: 0, soul: 0, cheer: 0 }, claimed: {} };
    state.friends = {};
  }
  const now = Date.now();
  if (state.sushi < state.sushiMax && state.lastSushiTs) {
    const gain = Math.floor((now - state.lastSushiTs) / 240000);
    if (gain > 0) { state.sushi = Math.min(state.sushiMax, state.sushi + gain); state.lastSushiTs = now; }
  } else state.lastSushiTs = now;
}
function normalizeState(s, fallbackName) {
  state = Object.assign(defaultState(fallbackName), s || {});
  state.chars = state.chars || {};
  ['sira'].forEach(id => { if (!state.chars[id]) state.chars[id] = { lv: 1, exp: 0, souls: [null, null] }; });
  state.party = (state.party || []).filter(id => state.chars[id]);
  if (!state.party.length) state.party = ['sira'];
  /* v1.3 편성 규칙: 음양사(주인공)는 한 명만 출전, 나머지 자리는 식신 */
  let onmSeen = false;
  state.party = state.party.filter(id => { const m = (id === 'sira' || (CHARS[id] && CHARS[id].role === '백귀술사')); if (!m) return true; if (onmSeen) return false; onmSeen = true; return true; });
  /* v1.3.4: 이전 버전 세이브에서도 전투 편성의 코하쿠를 제거 (NPC 대사·마을 계획은 유지) */
  state.party = state.party.filter(id => id !== 'kohaku');
  if (!state.party.length) state.party = ['sira'];
  Object.values(state.chars).forEach(c => { if (!Array.isArray(c.souls)) c.souls = [null, null]; });
  state.stats = Object.assign({ wins: 0, summons: 0, totalDmg: 0 }, state.stats || {});
  if (state.name === '백월의 시라') state.name = '세이메이';
  state.skins = Object.assign({ village: true, winter: true, sakura: false, autumn: false }, state.skins || {});
  state.skins.village = true; state.skins.winter = true;
  if (!SKINS[state.skin]) state.skin = 'village';
  ('village winter sakura autumn').split(' ').forEach(id => { if (SKINS[id].unlock.type === 'free') state.skins[id] = true; });
  if (!titleObj(state.title)) state.title = 'new';
  if (!state.avatar || !CHARS[state.avatar]) state.avatar = 'sira';
  if (!Array.isArray(state.featured)) state.featured = [];
  state.featured = state.featured.filter((id, i, arr) => id && id !== 'sira' && CHARS[id] && state.chars[id] && arr.indexOf(id) === i).slice(0, MAX_FEATURED);
  state.shake = !!state.shake;
  return state;
}
function loadState(id) {
  currentUser = id;
  try { localStorage.setItem(LAST_USER_KEY, id); } catch (e) { }
  let raw = null;
  try { raw = localStorage.getItem(acctKey(id)) || localStorage.getItem(legacyAcctKey(id)); } catch (e) { }
  if (raw) {
    try { const s = JSON.parse(raw); return normalizeState(s, id); } catch (e) { console.warn('load failed', e); }
  }
  state = defaultState(id);
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_moon' });
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_wind' });
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_guard' });
  saveNow();
  return state;
}
/* v1.1 이전 통합 세이브가 있으면 첫 계정으로 이주 */
function migrateLegacyAccount() {
  try {
    const last = localStorage.getItem(LAST_USER_KEY);
    if (last) return last;
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      let nm = '세이메이';
      try { const o = JSON.parse(legacy); if (o && o.name) nm = cleanUserId(o.name) || '세이메이'; } catch (e) { }
      if (!localStorage.getItem(acctKey(nm))) localStorage.setItem(acctKey(nm), legacy);
      localStorage.setItem(LAST_USER_KEY, nm);
      return nm;
    }
  } catch (e) { }
  return '';
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { if (currentUser && state) localStorage.setItem(acctKey(currentUser), JSON.stringify(state)); } catch (e) { } }, 80);
}
function saveNow() { try { if (currentUser && state) localStorage.setItem(acctKey(currentUser), JSON.stringify(state)); } catch (e) { } }
/* v1.3.1: 매 순간 자동 세이브 — 탭이 가려지거나 페이지를 떠날 때, 그리고 5초마다 한 번 더 */
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(saveTimer); saveNow(); } });
  window.addEventListener('pagehide', () => { clearTimeout(saveTimer); saveNow(); });
  setInterval(() => { if (currentUser && state) saveNow(); }, 5000);
}

/* =====================================================================
   3. AUDIO — 합성 클릭 비프음 전면 삭제 · 진동 + 종이 바스락 + BGM 4트랙 + 보이스 덕킹
   ===================================================================== */
function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
let AC = null;
function ac() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
}
function noiseBurst(dur, o = {}) {
  const c = ac(); if (!c) return;
  const { vol = 0.03, delay = 0, type = 'lowpass', freq = 800, q = 0.5, freqTo = null } = o;
  try {
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (e) { }
}
/* 두루마리 개폐: 부드러운 저역 필터 종이 바스락 (낮은 볼륨) */
function sfxPaper() {
  if (!state || !state.sound) return;
  noiseBurst(0.42, { vol: 0.032, type: 'lowpass', freq: 760, q: 0.4, freqTo: 380 });
  noiseBurst(0.30, { vol: 0.02, delay: 0.14, type: 'lowpass', freq: 980, q: 0.5, freqTo: 500 });
}
/* 일반 메뉴·버튼: 비프음 없는 가벼운 진동만 */
const SFX = {
  click() { vib(10); },
  tab() { vib(10); },
  paper() { sfxPaper(); },
  hit() { }, skill() { }, ult() { }, heal() { }, buff() { }, win() { }, lose() { }, summon() { },
  coin() { vib(8); },
  err() { vib([12, 50, 12]); }
};

/* ---- BGM 관리: 마을 2종(여름/겨울) + 일반 전투 + 보스전 · 보이스 시 덕킹 ---- */
const BGM = {
  tracks: {}, cur: null, unlocked: false, ducked: false,
  init() {
    if (this.tracks.courtyard) return;
    const mk = (src) => { const a = new Audio(); a.loop = true; a.preload = 'none'; a.src = src; a.volume = 0; return a; };
    this.tracks.courtyard = mk('assets/bgm_courtyard.mp3');
    this.tracks.winter = mk('assets/bgm_winter.mp3');
    this.tracks.battle = mk('assets/bgm_battle.mp3');
    this.tracks.boss = mk('assets/bgm_boss.mp3');
  },
  baseVol(name) { return name === 'battle' ? 0.24 : name === 'boss' ? 0.26 : 0.26; },
  targetVol(name) { return this.ducked ? 0.09 : this.baseVol(name); },
  unlock() {
    this.init();
    if (this.unlocked) return;
    this.unlocked = true;
    if (state && state.sound) this.play(this.cur || 'courtyard');
  },
  play(name) {
    if (!name) return;
    this.cur = name;
    if (!this.unlocked || !state || !state.sound) return;
    this.init();
    const next = this.tracks[name]; if (!next) return;
    Object.keys(this.tracks).forEach(k => {
      if (k !== name) {
        const prev = this.tracks[k];
        if (!prev.paused) this._fade(prev, 0, 900, () => { try { prev.pause(); } catch (e) { } });
      }
    });
    try { const p = next.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
    this._fade(next, this.targetVol(name), 1400);
  },
  duck(on) {
    this.ducked = !!on;
    if (!this.unlocked || !state || !state.sound || !this.cur) return;
    const a = this.tracks[this.cur]; if (!a || a.paused) return;
    this._fade(a, this.targetVol(this.cur), on ? 220 : 900);
  },
  _fade(a, to, ms, done) {
    clearInterval(a._fi);
    const from = a.volume, t0 = performance.now();
    a._fi = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      try { a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch (e) { }
      if (k >= 1) { clearInterval(a._fi); if (done) done(); }
    }, 40);
  },
  pauseAll() {
    Object.values(this.tracks).forEach(a => { clearInterval(a._fi); try { a.pause(); } catch (e) { } });
  },
  resume() {
    if (!state || !state.sound || !this.unlocked || !this.cur) return;
    const a = this.tracks[this.cur]; if (!a) return;
    try { const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
    this._fade(a, this.targetVol(this.cur), 900);
  }
};
const VOICES = {};
function playVoice(src, o = {}) {
  if (!state || !state.sound || !src) return null;
  try {
    if (!VOICES[src]) { VOICES[src] = new Audio(src); VOICES[src].preload = 'auto'; }
    const a = VOICES[src];
    try { a.pause(); } catch (e) { }
    clearInterval(a._fi);
    a.currentTime = 0; a.volume = 0;
    const target = o.vol || 0.92, fadeMs = o.fade || 0;
    const p = a.play(); if (p && p.catch) p.catch(() => { });
    if (fadeMs > 0) {
      const t0 = performance.now();
      a._fi = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / fadeMs);
        try { a.volume = target * k; } catch (e) { }
        if (k >= 1) clearInterval(a._fi);
      }, 30);
    } else a.volume = target;
    if (o.duck) {
      BGM.duck(true);
      clearTimeout(a._dk);
      const restore = () => BGM.duck(false);
      const onEnd = () => { a.removeEventListener('ended', onEnd); restore(); };
      a.addEventListener('ended', onEnd);
      a._dk = setTimeout(() => { a.removeEventListener('ended', onEnd); restore(); }, Math.max(1500, (o.hold || 3800)));
    }
    return a;
  } catch (e) { return null; }
}
function stopVoices() { Object.values(VOICES).forEach(a => { clearTimeout(a._dk); clearInterval(a._fi); try { a.pause(); a.currentTime = 0; } catch (e) { } }); BGM.duck(false); }

/* =====================================================================
   4. SMALL UI HELPERS
   ===================================================================== */
let toastTimer = null;
function toast(msg, ms = 2300) {
  [$('#toast'), $('#titleToast')].forEach(t => {
    if (!t) return;
    t.innerHTML = msg; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), ms);
  });
}
let btTimer = null;
function bigToast(title, sub, ms = 1700) {
  const t = $('#bigToast'); t.innerHTML = `<div class="bt-t">${title}</div><div class="bt-s">${sub || ''}</div>`;
  t.classList.remove('hidden'); requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(btTimer); btTimer = setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.classList.add('hidden'), 300); }, ms);
}
function bgmForCourtyard() { const sk = state && SKINS[state.skin]; return (sk && sk.bgm) || 'courtyard'; }
function showScreen(name) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const el = $('#scr-' + name); if (el) el.classList.add('active');
  curScreen = name;
  /* v1.3 살아있는 전투 배경(안개·등롱·영불) — 전투 화면일 때만 가동 */
  if (window.BattleAmbient) { if (name === 'battle') BattleAmbient.start(); else BattleAmbient.stop(); }
  if (name === 'title') return;
  if (name !== 'battle') BGM.play(bgmForCourtyard());
  if (name === 'courtyard') enterCourtyard();
}
function openOverlay(id) { $('#' + id).classList.remove('hidden'); }
function closeOverlay(id) { $('#' + id).classList.add('hidden'); }

/* v1.3.3: 모바일 실제 보이는 영역(주소창·안전영역 제외) 안에 16:9 무대를 통째로 맞춘다.
   window.visualViewport 로 주소창이 떠 있을 때의 진짜 높이를 읽고, env(safe-area-inset-*) 만큼 비운다. */
function safeInsets() {
  const cs = getComputedStyle(document.documentElement);
  const n = k => parseFloat(cs.getPropertyValue(k)) || 0;
  return { t: n('--sat'), r: n('--sar'), b: n('--sab'), l: n('--sal') };
}
function resize() {
  const iw = window.innerWidth || 1280, ih = window.innerHeight || 720;
  const vv = window.visualViewport;
  const vw = Math.max(1, vv ? Math.min(iw, vv.width) : iw);
  const vh = Math.max(1, vv ? Math.min(ih, vv.height) : ih);
  const ins = safeInsets();
  const aw = Math.max(1, vw - ins.l - ins.r), ah = Math.max(1, vh - ins.t - ins.b);
  const s = Math.min(aw / 1280, ah / 720);
  stage.style.setProperty('--sc', s);
  stage.style.left = (ins.l + aw / 2) + 'px';
  stage.style.top = (ins.t + ah / 2) + 'px';
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  stage.classList.toggle('portrait-mode', vh > vw);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => { resize(); setTimeout(resize, 120); setTimeout(resize, 420); });
window.addEventListener('pageshow', () => { resize(); setTimeout(resize, 140); });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resize);
  window.visualViewport.addEventListener('scroll', resize);
}
window.addEventListener('load', () => { resize(); setTimeout(resize, 100); setTimeout(resize, 350); setTimeout(resize, 900); });

/* =====================================================================
   5. RESOURCES / TOP BAR
   ===================================================================== */
function expNeed(lv) { return 100 + (lv - 1) * 80; }
function charExpNeed(lv) { return 60 + (lv - 1) * 45; }
function updateRes() {
  $('#valGold').textContent = fmt(state.gold);
  $('#valJade').textContent = fmt(state.jade);
  $('#valSushi').textContent = state.sushi + '/' + state.sushiMax;
  const lv = state.lv, need = expNeed(lv);
  $('#pfLv').textContent = 'Lv.' + lv;
  $('#pfExpFill').style.width = clamp(state.exp / need * 100, 0, 100) + '%';
  $('#pfName').textContent = state.name;
  const avatarId = (state.avatar && CHARS[state.avatar]) ? state.avatar : 'sira';
  const av = $('#pfAvatar'); if (av) av.src = CHARS[avatarId].img;
  const pt = $('#pfTitle'); if (pt) pt.textContent = curTitleName();
  const si = $('#soundIcon');
  si.textContent = state.sound ? '♪' : '♪';
  si.className = state.sound ? 'snd-on' : 'snd-off';
  const unclaimed = state.mail.filter(m => !m.claimed).length;
  $('#mailDot').classList.toggle('on', unclaimed > 0);
  const topRes = `<div class="res-chip"><span class="res-ic ic-gold">◈</span><b>${fmt(state.gold)}</b></div>
    <div class="res-chip"><span class="res-ic ic-jade">◆</span><b>${fmt(state.jade)}</b></div>
    <div class="res-chip"><span class="res-ic ic-sushi">力</span><b>${state.sushi}/${state.sushiMax}</b></div>
    <div class="res-chip"><span class="res-ic ic-ticket">符</span><b>${state.tickets}</b></div>`;
  const ex = $('#exRes'), sm = $('#smRes');
  if (ex) ex.innerHTML = topRes; if (sm) sm.innerHTML = topRes;
  updateDockBadges();
}
function updateDockBadges() {
  const q = claimableMissions();
  const b = $('#hdBadge'); if (!b) return;
  b.textContent = q; b.classList.toggle('on', q > 0);
}
function claimableMissions() {
  let n = 0;
  MISSION_DEFS.forEach(m => { if (!state.missions.claimed[m.id] && (state.missions.prog[m.id] || 0) >= m.need) n++; });
  return n;
}
function addRes(rw, silent) {
  if (!rw) return;
  if (rw.gold) state.gold += rw.gold;
  if (rw.jade) state.jade += rw.jade;
  if (rw.tickets) state.tickets += rw.tickets;
  if (rw.sushi) state.sushi = Math.min(state.sushiMax + 20, state.sushi + rw.sushi);
  if (rw.exp) addPlayerExp(rw.exp);
  if (!silent) { updateRes(); save(); }
}
function addPlayerExp(n) {
  state.exp += n;
  let leveled = false;
  while (state.exp >= expNeed(state.lv) && state.lv < 60) { state.exp -= expNeed(state.lv); state.lv++; leveled = true; }
  if (leveled) bigToast('레벨 업!', `Lv.${state.lv} — 달빛의 힘이 깃든다`, 1600);
}
function gainCharExp(charId, n) {
  const c = state.chars[charId]; if (!c) return;
  const def = CHARS[charId]; if (!def || def.fixed) return;
  c.exp += n; let up = 0;
  while (c.exp >= charExpNeed(c.lv) && c.lv < 30) { c.exp -= charExpNeed(c.lv); c.lv++; up++; }
  if (up) bigToast('식신 성장!', `${def.name} Lv.${c.lv}`, 1300);
}
function missionAdd(id, n = 1) {
  state.missions.prog[id] = (state.missions.prog[id] || 0) + n;
  updateDockBadges(); save();
}
function fmtRw(rw) {
  const a = [];
  if (rw.gold) a.push(`금화 ${fmt(rw.gold)}`);
  if (rw.jade) a.push(`곡옥 ${fmt(rw.jade)}`);
  if (rw.tickets) a.push(`부적 ${rw.tickets}`);
  if (rw.sushi) a.push(`초밥 ${rw.sushi}`);
  return a.join(' · ');
}

/* =====================================================================
   6. COURTYARD — 가로 파노라마 마을(자유 패닝) + 대표 캐릭터 + 계절 스킨
   ===================================================================== */
const PAN_MIN = -(WORLD_W - PAN_VIEW);   /* -2560 */
/* v1.5: 세로(portrait) 정원에서는 무대가 화면을 가득 채우는 커버 크롭이라 좌우 팬 범위가 넓어진다 */
function panMinX() { try { return (window.V15 && V15.panMin) ? V15.panMin() : PAN_MIN; } catch (e) { return PAN_MIN; } }
const pan = { x: -1280, vel: 0, dragging: false, pointerId: null, startX: 0, startPan: 0, lastX: 0, lastT: 0, raf: 0, lastFrame: 0, inited: false };

function skinUnlocked(id) { const sk = SKINS[id]; return !!(sk && (state.skins[id] || sk.unlock.type === 'free')); }
function skinClearMet(id) { const sk = SKINS[id]; return !!(sk && sk.unlock.type === 'clearOrJade' && state.cleared[sk.unlock.stage]); }
function unlockSkin(id) {
  const sk = SKINS[id]; if (!sk) return false;
  if (skinUnlocked(id)) return true;
  const u = sk.unlock;
  if (u.type === 'free') { state.skins[id] = true; return true; }
  if (skinClearMet(id)) { state.skins[id] = true; SFX.coin(); save(); return true; }
  if (state.jade >= u.jade) { state.jade -= u.jade; state.skins[id] = true; SFX.coin(); updateRes(); save(); return true; }
  SFX.err(); toast(`곡옥이 부족해요! (${u.label})`);
  return false;
}

function applySkin(id) {
  const sk = (SKINS[id] && skinUnlocked(id)) ? SKINS[id] : SKINS.village;
  state.skin = sk.id;
  stage.dataset.skin = 'village';   /* 모든 계절이 같은 파노라마 구도 → 핫스팟 좌표 공용 */
  stage.dataset.season = sk.id;
  document.documentElement.style.setProperty('--cy-img', `url("${sk.img}")`);
  $$('#cyPanels .cy-panel').forEach((el, i) => {
    const key = ['left', 'center', 'right'][i];
    el.style.backgroundImage = `url("${sk.pan[key]}")`;
  });
  fxSkin = sk.leaf;
  resetParts();
  renderCast();
  renderBubbles();
  if (curScreen === 'courtyard') BGM.play(sk.bgm || 'courtyard');
  save();
}

/* ---- 대표 캐릭터 배치 (빈 마을 배경 위: 중앙=내 대표 음양사·대표 식신 / 좌측 툇마루=휴식 식신) ---- */
const CAST_POS = {
  hero: { x: 1905, y: 614, h: 264 },
  featured: [{ x: 1672, y: 618, h: 236 }, { x: 2282, y: 624, h: 234 }, { x: 1548, y: 592, h: 204 }, { x: 2400, y: 580, h: 200 }],
  rest: [{ x: 270, y: 600, h: 196 }, { x: 470, y: 566, h: 170 }],
  rest2: [{ x: 3006, y: 602, h: 188 }, { x: 3188, y: 566, h: 170 }]
};
function castList() {
  const hero = (state.avatar && CHARS[state.avatar]) ? state.avatar : 'sira';
  const featured = (state.featured || []).filter((id, i, arr) => id && id !== hero && CHARS[id] && state.chars[id] && arr.indexOf(id) === i).slice(0, MAX_FEATURED);
  const owned = ['sira'].concat(ROSTER_IDS).filter(id => state.chars[id]);
  const restPool = owned.filter(id => id !== hero && !featured.includes(id) && id !== 'sira');
  const rest = restPool.slice(0, 4);
  return { hero, featured, rest: rest.slice(0, 2), rest2: rest.slice(2, 4) };
}
function renderCast() {
  const box = $('#cyCast'); if (!box || !state) return;
  const c = castList();
  const fig = (id, p, cls) => {
    const def = CHARS[id]; if (!def) return '';
    return `<div class="cast-fig ${cls}" data-cid="${id}" style="left:${p.x}px;bottom:${720 - p.y}px;height:${p.h}px">
      <div class="cast-shadow"></div>
      <img src="${def.img}" alt="${esc(def.name)}" draggable="false">
      <span class="cast-name">${esc(def.name)}</span>
    </div>`;
  };
  let h = fig(c.hero, CAST_POS.hero, 'hero');
  c.featured.forEach((id, i) => { h += fig(id, CAST_POS.featured[i] || CAST_POS.featured[CAST_POS.featured.length - 1], 'feat'); });
  c.rest.forEach((id, i) => { h += fig(id, CAST_POS.rest[i], 'rest'); });
  c.rest2.forEach((id, i) => { h += fig(id, CAST_POS.rest2[i], 'rest'); });
  box.innerHTML = h;
  $$('.cast-fig', box).forEach(el => el.addEventListener('click', (e) => {
    e.stopPropagation();
    const d = CHARS[el.dataset.cid]; if (!d) return;
    SFX.click(); toast(`${esc(d.name)} · “${esc(d.quote)}”`);
  }));
}
function renderBubbles() {
  const box = $('#bubbles'); if (!box || !state) return;
  const c = castList();
  const keys = ['center', 'left', 'right'];
  const pos = [c.hero].concat(c.featured.slice(0, 2));
  const marks = ['?', '…', '!'];
  box.innerHTML = pos.map((id, i) => {
    const def = CHARS[id]; if (!def) return '';
    const p = i === 0 ? CAST_POS.hero : CAST_POS.featured[i - 1];
    const top = p.y - p.h - 16;
    return `<button class="bubble" data-k="${keys[i]}" style="left:${p.x}px;top:${top}px;animation-delay:${i * 0.6}s">${marks[i]}</button>`;
  }).join('');
  $$('.bubble', box).forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation(); SFX.click();
    toast(pick(BUBBLE_LINES[b.dataset.k]));
  }));
}

/* ---- 파노라마 패닝: 드래그한 픽셀만큼 1:1 자유 이동(스냅 없음) + 약한 관성 ---- */
function updatePan() {
  pan.x = clamp(pan.x, panMinX(), 0);
  const world = $('#cyWorld'); if (!world) return;
  world.style.transform = `translate3d(${pan.x}px,0,0)`;
  const cast = $('#cyCast'); if (cast) cast.style.transform = `translate3d(${pan.x * 0.045}px,0,0)`;
  stage.style.setProperty('--px2', (pan.x / 2560 * 9) + 'px');
  stage.style.setProperty('--py2', '0px');
  const progress = clamp(-pan.x / (WORLD_W - PAN_VIEW), 0, 1);
  const active = Math.round(progress * 2);
  $$('#cyDots button').forEach((b, i) => b.classList.toggle('on', i === active));
  const hint = $('#cySwipeHint'); if (hint) hint.classList.toggle('hide', Math.abs(pan.x + 1280) > 90);
}
function panScale() { const r = stage.getBoundingClientRect(); return (r.width / 1280) || 1; }
function panFrame(t) {
  if (!pan.dragging) {
    if (Math.abs(pan.vel) > 0.02) {
      const dt = Math.min(34, Math.max(1, t - (pan.lastFrame || t))); pan.lastFrame = t;
      pan.x += pan.vel * dt;
      if (pan.x > 0 || pan.x < panMinX()) { pan.x = clamp(pan.x, panMinX(), 0); pan.vel = 0; }
      pan.vel *= Math.pow(0.88, dt / 16.67);
      updatePan();
      pan.raf = requestAnimationFrame(panFrame);
      return;
    }
    pan.raf = 0; pan.vel = 0; return;
  }
  pan.raf = requestAnimationFrame(panFrame);
}
function panPointerDown(e) {
  if (curScreen !== 'courtyard') return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target.closest && e.target.closest('button, .overlay, .scroll-dock, .cy-dots, .cy-par, .toast, .modal-gen, .cast-fig, .cy-kohaku, .cy-doll, .bubble')) return;
  pan.dragging = true; pan.pointerId = e.pointerId;
  pan.startX = e.clientX; pan.startPan = pan.x; pan.lastX = e.clientX; pan.lastT = performance.now(); pan.vel = 0;
  cancelAnimationFrame(pan.raf); pan.raf = requestAnimationFrame(panFrame);
  try { $('#cyPan').setPointerCapture(e.pointerId); } catch (err) { }
  $('#cyPan').classList.add('dragging');
}
function panPointerMove(e) {
  if (!pan.dragging || e.pointerId !== pan.pointerId) return;
  const sc = panScale();
  const now = performance.now();
  const dx = (e.clientX - pan.startX) / sc;
  pan.x = clamp(pan.startPan + dx, panMinX(), 0);
  const dt = Math.max(1, now - pan.lastT);
  const inst = ((e.clientX - pan.lastX) / sc) / dt;
  pan.vel = pan.vel * 0.6 + inst * 0.4;
  pan.lastX = e.clientX; pan.lastT = now;
  updatePan();
}
function panPointerUp(e) {
  if (!pan.dragging || (e && e.pointerId !== undefined && e.pointerId !== pan.pointerId)) return;
  pan.dragging = false; pan.pointerId = null;
  $('#cyPan').classList.remove('dragging');
  if (performance.now() - pan.lastT > 120) pan.vel = 0;
  /* 약한 관성 감쇠만 (px/ms): 최대 ~70px 미끄러짐, 강제 스냅 없음 */
  pan.vel = clamp(pan.vel * 0.85, -0.55, 0.55);
  pan.lastFrame = performance.now();
  if (Math.abs(pan.vel) > 0.03) { cancelAnimationFrame(pan.raf); pan.raf = requestAnimationFrame(panFrame); }
  else { pan.vel = 0; updatePan(); }
}
$('#cyPan').addEventListener('pointerdown', panPointerDown);
$('#cyPan').addEventListener('pointermove', panPointerMove);
$('#cyPan').addEventListener('pointerup', panPointerUp);
$('#cyPan').addEventListener('pointercancel', panPointerUp);
$('#cyPan').addEventListener('pointerleave', panPointerUp);
$('#cyPan').addEventListener('dragstart', e => e.preventDefault());
$$('#cyDots button').forEach(b => b.addEventListener('click', () => {
  SFX.click();
  const zone = +b.dataset.zone;
  const viewW = (window.V15 && V15.viewW) ? V15.viewW : PAN_VIEW;
  const target = -zone * (WORLD_W - viewW) / 2;
  pan.vel = 0; cancelAnimationFrame(pan.raf);
  const from = pan.x, t0 = performance.now(), dur = 620;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e2 = 1 - Math.pow(1 - k, 3);
    pan.x = from + (target - from) * e2; updatePan();
    if (k < 1) pan.raf = requestAnimationFrame(step);
  };
  pan.raf = requestAnimationFrame(step);
}));
function enterCourtyard() {
  if (!pan.inited) { pan.x = -1280; pan.inited = true; }
  renderCast(); renderBubbles(); updatePan();
}

/* ---- courtyard particle FX ---- */
const fxCanvas = $('#fxCanvas'); const fxCtx = fxCanvas.getContext('2d');
let fxSkin = 'mote';
const parts = [];
function spawnPart(init) {
  const W = 1280, H = 720;
  const kind = fxSkin;
  let p = { x: Math.random() * W, y: init ? Math.random() * H : -20, seed: Math.random() * 1000 };
  if (kind === 'mote') { p.w = rnd(2, 4.5); p.vx = rnd(-0.15, 0.15); p.vy = rnd(-0.28, -0.06); p.ph = rnd(0, 6.28); p.kind = 'mote'; }
  else if (kind === 'snow') { p.w = rnd(1.6, 4.2); p.vx = rnd(-0.32, -0.06); p.vy = rnd(0.34, 0.78); p.ph = rnd(0, 6.28); p.kind = 'snow'; }
  else if (kind === 'petal') { p.w = rnd(6, 11); p.vx = rnd(-0.38, -0.1); p.vy = rnd(0.32, 0.68); p.rot = rnd(0, 6.28); p.vr = rnd(-0.016, 0.016); p.kind = 'petal'; }
  else { p.w = rnd(7, 13); p.vx = rnd(-0.62, -0.18); p.vy = rnd(0.3, 0.7); p.rot = rnd(0, 6.28); p.vr = rnd(-0.026, 0.026); p.kind = 'maple'; }
  return p;
}
function resetParts() { parts.length = 0; const n = fxSkin === 'mote' ? 46 : fxSkin === 'snow' ? 70 : 34; for (let i = 0; i < n; i++) parts.push(spawnPart(true)); }
resetParts();
let lastT = performance.now();
function fxLoop(t) {
  const dt = Math.min(48, t - lastT); lastT = t;
  fxCtx.clearRect(0, 0, 1280, 720);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.kind === 'mote') {
      p.ph += dt * 0.0012;
      p.x += p.vx * dt * 0.035 + Math.sin(p.ph) * 0.1;
      p.y += p.vy * dt * 0.035;
      if (p.y < -10) { parts[i] = spawnPart(false); parts[i].y = 730; continue; }
      const a = 0.28 + 0.38 * Math.abs(Math.sin(p.ph * 1.7));
      fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.w, 0, 6.283);
      const g = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w * 4);
      g.addColorStop(0, `rgba(255,236,170,${a})`); g.addColorStop(1, 'rgba(255,200,90,0)');
      fxCtx.fillStyle = g; fxCtx.fill();
    } else if (p.kind === 'snow') {
      p.ph += dt * 0.0016;
      p.x += (p.vx + Math.sin(p.ph) * 0.26) * dt * 0.045;
      p.y += p.vy * dt * 0.045;
      if (p.y > 730 || p.x < -30) { parts[i] = spawnPart(false); parts[i].x = Math.random() * 1300; continue; }
      const a = 0.55 + 0.35 * Math.abs(Math.sin(p.ph * 1.3));
      const g = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w * 3);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.45, `rgba(220,238,255,${a * 0.55})`); g.addColorStop(1, 'rgba(200,225,255,0)');
      fxCtx.fillStyle = g; fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.w * 3, 0, 6.283); fxCtx.fill();
    } else {
      p.rot += p.vr * dt * 0.045;
      p.x += (p.vx + Math.sin(p.rot) * 0.24) * dt * 0.042;
      p.y += p.vy * dt * 0.048;
      if (p.y > 730 || p.x < -40) { parts[i] = spawnPart(false); continue; }
      fxCtx.save(); fxCtx.translate(p.x, p.y); fxCtx.rotate(p.rot);
      if (p.kind === 'petal') {
        fxCtx.fillStyle = 'rgba(255,170,225,0.76)';
        fxCtx.beginPath(); fxCtx.ellipse(0, 0, p.w, p.w * 0.55, 0, 0, 6.283); fxCtx.fill();
      } else {
        fxCtx.fillStyle = p.seed % 3 < 1 ? 'rgba(255,120,50,0.82)' : p.seed % 3 < 2 ? 'rgba(230,70,40,0.82)' : 'rgba(255,170,60,0.82)';
        for (let k = 0; k < 5; k++) { fxCtx.save(); fxCtx.rotate(k * 1.2566); fxCtx.beginPath(); fxCtx.ellipse(0, -p.w * 0.55, p.w * 0.32, p.w * 0.62, 0, 0, 6.283); fxCtx.fill(); fxCtx.restore(); }
      }
      fxCtx.restore();
    }
  }
  requestAnimationFrame(fxLoop);
}
requestAnimationFrame(fxLoop);

/* hotspots & top buttons */
$('#hsExplore').addEventListener('click', () => { SFX.click(); openExplore(); });
$('#hsSummon').addEventListener('click', () => { SFX.click(); openSummon(); });
$('#hsVillage').addEventListener('click', () => { SFX.click(); openVillageMenu(); });
$('#btnProfile').addEventListener('click', () => { SFX.click(); openProfile(); });
$('#btnMail').addEventListener('click', () => { SFX.click(); openMail(); });
$('#btnRank').addEventListener('click', () => { SFX.click(); openRanking(); });
$('#btnSound').addEventListener('click', () => {
  state.sound = !state.sound; updateRes(); save();
  if (state.sound) { BGM.unlock(); BGM.resume(); SFX.click(); toast('사운드 켜짐'); }
  else { BGM.pauseAll(); stopVoices(); toast('사운드 꺼짐'); }
});
$('#btnSettings').addEventListener('click', () => { SFX.click(); openSettings(); });

/* ---- bottom scroll dock ---- */
let dockOpen = false;
function setDockOpen(open, silent) {
  dockOpen = open;
  const wrap = $('#scrollDock');
  wrap.classList.toggle('open', open);
  $('#dockToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  $('#dockToggle').title = open ? '두루마리 접기' : '두루마리 펼치기';
  $('#hanjiPanel').setAttribute('aria-hidden', open ? 'false' : 'true');
  stage.classList.toggle('dock-open', open);
  if (!silent) SFX.paper();
}
$('#dockToggle').addEventListener('click', () => setDockOpen(!dockOpen));
$$('.hd-tab').forEach(b => b.addEventListener('click', () => { SFX.click(); openPanel(b.dataset.tab); }));

const VILLAGE_ITEMS = [
  { icon: '盾', name: '결계', desc: '달빛 결계를 펼쳐 아군 전체의 방어를 높인다', run: () => { addBuffToParty('defUp'); toast('달빛 결계가 펼쳐졌다! 아군 전체 방어 증가'); } },
  { icon: '魂', name: '어혼 던전', desc: '고대 이무기에게서 희귀 어혼을 얻는다', run: () => { showScreen('explore'); exploreState.chapter = 'dungeon'; exploreState.stage = null; renderExplore(); } },
  { icon: '彩', name: '마을 풍경', desc: '계절 마을과 대표 식신을 바꾼다 (내 프로필)', run: () => openProfile('scenery') },
  { icon: '序', name: '퇴마 서열표', desc: '달빛 서원에 새겨진 이달의 퇴마 서열', run: () => openRanking() },
  { icon: '旅', name: '여정', desc: '마을 밖 달빛 고개로 여정을 떠난다', run: () => openExplore() }
];
function openVillageMenu() {
  const modal = showModal('마을', '달빛 아래, 마을에서 이어지는 길', `<div class="sh-grid" style="grid-template-columns:repeat(3,1fr)">${VILLAGE_ITEMS.map((it, i) => `
    <button class="sh-card" data-vi="${i}" style="cursor:pointer"><span class="sh-ic">${it.icon}</span><b>${it.name}</b><small>${it.desc}</small></button>`).join('')}</div>`);
  $$('[data-vi]', modal).forEach(b => b.addEventListener('click', () => {
    SFX.click(); closeModal(modal);
    VILLAGE_ITEMS[+b.dataset.vi].run();
  }));
}
let partyFieldBuff = 0;
function addBuffToParty(type) { partyFieldBuff = type === 'defUp' ? 1 : 0; save(); }

/* =====================================================================
   7. GENERIC MODAL + RANKING
   ===================================================================== */
function showModal(title, sub, bodyHtml, cls = '') {
  const ov = document.createElement('div');
  ov.className = 'overlay modal-gen';
  ov.style.zIndex = 90;
  ov.innerHTML = `<div class="panel-card small ${cls}"><div class="panel-head"><div class="panel-title">${title}</div><div class="panel-sub">${sub || ''}</div><button class="panel-close">✕</button></div><div class="panel-body">${bodyHtml}</div></div>`;
  stage.appendChild(ov);
  const close = () => closeModal(ov);
  ov.querySelector('.panel-close').addEventListener('click', () => { SFX.click(); close(); });
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  return ov;
}
function closeModal(ov) { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); }

let rankTab = 'floor';
function myRankStats() {
  const cleared = Object.keys(state.cleared).filter(k => state.cleared[k]);
  const floor = cleared.reduce((n, id) => n + (id === 'dg-1' ? 15 : 4), 0);
  return { floor, dmg: Math.round(state.stats.totalDmg || 0), codex: Object.keys(state.chars).length };
}
function openRanking() { rankTab = 'floor'; renderRanking(); openOverlay('rankModal'); }
function renderRanking() {
  const me = myRankStats();
  const valOf = { floor: u => u.floor, dmg: u => u.dmg, codex: u => u.codex }[rankTab];
  const fmtV = { floor: v => `${v}층`, dmg: v => fmt(v), codex: v => `${v} / ${TOTAL_CODEX}종` }[rankTab];
  const rows = RANK_NPCS.map(n => ({ name: n.name, v: valOf(n), me: false }))
    .concat([{ name: state.name + ' (나)', v: valOf(me), me: true }])
    .sort((a, b) => b.v - a.v);
  $$('#rankTabs .rank-tab').forEach(t => t.classList.toggle('on', t.dataset.rt === rankTab));
  $('#rankList').innerHTML = rows.map((r, i) => `<div class="rank-row ${r.me ? 'me' : ''}">
    <span class="rk-no">${i + 1}</span>
    <span class="rk-name">${esc(r.name)}</span>
    <span class="rk-val">${fmtV(r.v)}</span>
    <span class="rk-seal">${r.me ? '印' : ''}</span>
  </div>`).join('');
}
$$('#rankTabs .rank-tab').forEach(t => t.addEventListener('click', () => { SFX.click(); rankTab = t.dataset.rt; renderRanking(); }));

/* =====================================================================
   8. EXPLORE (여정)
   ===================================================================== */
const exploreState = { chapter: 'ch1', stage: null };
function chapterUnlocked(chId) {
  if (chId === 'ch1') return true;
  return !!state.cleared['1-3'];
}
function stageUnlocked(chId, idx) {
  if (!chapterUnlocked(chId)) return false;
  if (idx === 0) return true;
  const ch = CHAPTERS.find(c => c.id === chId);
  return !!state.cleared[ch.stages[idx - 1].id];
}
function openExplore() {
  exploreState.chapter = chapterUnlocked('ch2') && state.cleared['1-3'] ? (exploreState.chapter || 'ch1') : 'ch1';
  showScreen('explore'); renderExplore(); updateRes();
}
function allStages() { const a = []; CHAPTERS.forEach(c => c.stages.forEach(s => a.push({ ch: c, st: s }))); return a; }
function renderExplore() {
  $('#exChapters').innerHTML = CHAPTERS.map(c => {
    const unlocked = chapterUnlocked(c.id);
    const done = c.stages.every(s => state.cleared[s.id]);
    return `<button class="ex-ch ${exploreState.chapter === c.id ? 'active' : ''}" data-ch="${c.id}" ${unlocked ? '' : 'disabled style="opacity:.45"'}>
      <b>${unlocked ? c.name : '봉인된 장'}</b><small>${unlocked ? c.sub + (done ? ' · 완료' : '') : '제1장 클리어 후 개방'}</small></button>`;
  }).join('');
  $$('#exChapters .ex-ch').forEach(b => b.addEventListener('click', () => { SFX.click(); exploreState.chapter = b.dataset.ch; exploreState.stage = null; renderExplore(); }));
  const ch = CHAPTERS.find(c => c.id === exploreState.chapter) || CHAPTERS[0];
  $('#exMap').innerHTML = ch.stages.map((s, i) => {
    const un = stageUnlocked(ch.id, i), cl = !!state.cleared[s.id];
    return `<button class="ex-node ${s.boss ? 'boss' : ''} ${un ? '' : 'locked'} ${exploreState.stage === s.id ? 'sel' : ''}" data-st="${s.id}" style="left:${s.x}%;top:${s.y}%">
      <span class="nd-dot">${cl ? '✦' : s.boss ? '魁' : (i + 1)}</span>
      <span class="nd-name">${un ? s.name : '봉인됨'}</span>
      <span class="nd-star">${cl ? '★'.repeat(state.stars[s.id] || 1) : ''}</span>
    </button>`;
  }).join('');
  $$('#exMap .ex-node').forEach(b => b.addEventListener('click', () => {
    const s = ch.stages.find(x => x.id === b.dataset.st);
    const idx = ch.stages.indexOf(s);
    if (!stageUnlocked(ch.id, idx)) { SFX.err(); toast('앞선 거점을 먼저 클리어해야 해요.'); return; }
    SFX.click(); exploreState.stage = s.id; renderExplore();
  }));
  const sel = ch.stages.find(s => s.id === exploreState.stage) || ch.stages.find((s, i) => stageUnlocked(ch.id, i)) || ch.stages[0];
  const un = stageUnlocked(ch.id, ch.stages.indexOf(sel));
  const en = sel.enemies.map(e => ENEMIES[e.ref]);
  const drop = sel.drop ? SOULS[sel.drop.id] : null;
  const traits = en.filter(e => e.trait).map(e => `<div class="d-trait"><b>${esc(e.name)}</b> — ${esc(e.trait)}</div>`).join('');
  $('#exDetail').innerHTML = `
    <div class="d-ch">${ch.name}</div>
    <h3>${un ? sel.name : '봉인된 거점'}</h3>
    <div class="d-desc">${un ? sel.desc : '앞선 거점을 클리어해야 길이 열립니다.'}</div>
    <div class="d-enemies">${en.map(e => `<img src="${e.img}" alt="${esc(e.name)}" title="${esc(e.name)}">`).join('')}</div>
    ${traits}
    <div class="d-rw">
      <div>적: <b>${en.map(e => esc(e.name)).join(', ')}</b></div>
      <div>보상: <b>금화 ${fmt(sel.rw.gold)} · 경험 ${sel.rw.exp} · 곡옥 ${sel.rw.jade}${sel.rw.ticket ? ' · 부적 ' + sel.rw.ticket : ''}</b></div>
      <div>드롭: <b class="r-${drop ? drop.rarity : 'R'}" style="color:var(--rc)">${drop ? drop.name + ' (' + drop.txt + ')' : '-'}</b></div>
    </div>
    <button class="btn-main" id="btnEnter" ${un ? '' : 'disabled'}><b>입장</b><small>초밥 ${sel.cost} 소모</small></button>`;
  const enter = $('#btnEnter'); if (enter) enter.addEventListener('click', () => { if (!un) return; SFX.click(); tryEnterStage(ch, sel); });
}
function tryEnterStage(ch, st) {
  if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요! 상점에서 구매하거나 친구에게 선물받으세요.'); return; }
  state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
  startBattle(ch, st);
}

/* =====================================================================
   9. SUMMON — 오망성 그리기(붓 떼면 즉시 중단 · 자동완성/자동소환 금지) + 수동 탭 소환 연출
   ===================================================================== */
const RAR_ORDER = { N: 1, R: 2, SR: 3, SSR: 4 };
const DUP_JADE = { N: 8, R: 15, SR: 30, SSR: 80 };
function openSummon() {
  showScreen('summon'); renderSummonTop(); resetDraw(); updateRes();
}
function renderSummonTop() {
  $('#smCost1').textContent = `부적 1 · 보유 ${state.tickets}`;
  $('#smCost10').textContent = `부적 10 · 보유 ${state.tickets}`;
}
const drawCanvas = $('#drawCanvas'); const dctx = drawCanvas.getContext('2d');
let drawEnergy = 0, drawing = false, activePointer = null, lastPt = null, drawGuideT = 0, drawnLen = 0, amuletDone = false;
let strokes = [];        /* 획 단위 붓자국 — 손을 떼면 새 획으로만 이어진다 (절대 연결 X) */
let vertexChain = [];    /* 오망성 꼭짓점 방문 순서 추적 */
const STAR = [];
(function () {
  const cx = 260, cy = 208, R = 148;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * (Math.PI * 4 / 5); STAR.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
})();
const STAR_HIT_R = 40;
function resetDraw() {
  drawEnergy = 0; drawing = false; activePointer = null; lastPt = null; drawnLen = 0; amuletDone = false; strokes = []; vertexChain = [];
  updateDrawUI();
}
function updateDrawUI() {
  $('#drawFill').style.width = clamp(drawEnergy, 0, 100) + '%';
  $('#drawPct').textContent = '영력 ' + Math.round(drawEnergy) + '%';
  $('#drawTip').textContent = amuletDone ? '오망성이 완성되었다! 아래 印 ×1 로 소환하세요'
    : drawnLen > 0 ? '계속 그려 오망성 다섯 꼭짓점을 순서대로 이어 보세요 (↺ 지우기 가능)'
      : '부적 위에 손가락으로 별을 그려 보세요';
  const c = $('#btnDrawClear'); if (c) c.classList.toggle('on', drawnLen > 0 || strokes.length > 0);
  drawCanvas.classList.toggle('done', amuletDone);
}
function drawAmulet() {
  drawGuideT += 0.016;
  dctx.clearRect(0, 0, 520, 440);
  const cx = 260, cy = 208;
  const g = dctx.createRadialGradient(cx, cy, 10, cx, cy, 230);
  g.addColorStop(0, amuletDone ? 'rgba(255,190,90,.32)' : 'rgba(90,60,170,.35)'); g.addColorStop(1, 'rgba(20,14,44,0)');
  dctx.fillStyle = g; dctx.fillRect(0, 0, 520, 440);
  dctx.lineWidth = 2; dctx.strokeStyle = 'rgba(240,196,106,.55)';
  dctx.beginPath(); dctx.arc(cx, cy, 172, 0, 6.283); dctx.stroke();
  dctx.setLineDash([6, 8]); dctx.strokeStyle = 'rgba(240,196,106,.35)';
  dctx.beginPath(); dctx.arc(cx, cy, 158, 0, 6.283); dctx.stroke(); dctx.setLineDash([]);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * 6.283; dctx.strokeStyle = 'rgba(240,196,106,.35)'; dctx.lineWidth = 1.5;
    dctx.beginPath(); dctx.moveTo(cx + Math.cos(a) * 172, cy + Math.sin(a) * 172); dctx.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186); dctx.stroke();
  }
  dctx.setLineDash([10, 10]); dctx.lineWidth = 3; dctx.strokeStyle = amuletDone ? 'rgba(255,230,150,.9)' : 'rgba(255,214,120,.5)';
  dctx.beginPath(); STAR.forEach((p, i) => i ? dctx.lineTo(p[0], p[1]) : dctx.moveTo(p[0], p[1])); dctx.closePath(); dctx.stroke(); dctx.setLineDash([]);
  STAR.forEach((p, i) => {
    const passed = vertexChain.includes(i);
    dctx.beginPath(); dctx.arc(p[0], p[1], passed ? 9 : 6, 0, 6.283);
    dctx.fillStyle = passed ? 'rgba(255,236,170,.98)' : 'rgba(255,230,160,.85)'; dctx.fill();
  });
  dctx.font = '700 30px "Gowun Batang","Noto Serif CJK KR",serif'; dctx.textAlign = 'center'; dctx.fillStyle = 'rgba(255,220,150,.3)';
  dctx.fillText('退 魔 召 靈', cx, cy + 6);
  /* 붓자국: 획(stroke) 단위로만 그린다 — 서로 다른 획은 절대 이어 그리지 않음 */
  const drawStroke = (arr, baseAlpha) => {
    if (!arr || arr.length < 2) return;
    for (let i = 1; i < arr.length; i++) {
      const k = i / arr.length;
      dctx.strokeStyle = `rgba(255,214,120,${(baseAlpha || 1) * (0.35 + 0.6 * k)})`;
      dctx.lineWidth = 3 + k * 4.5; dctx.lineCap = 'round';
      dctx.shadowBlur = 16; dctx.shadowColor = 'rgba(255,190,90,.9)';
      dctx.beginPath(); dctx.moveTo(arr[i - 1].x, arr[i - 1].y); dctx.lineTo(arr[i].x, arr[i].y); dctx.stroke();
    }
    dctx.shadowBlur = 0;
  };
  strokes.forEach(arr => drawStroke(arr, amuletDone ? 1 : 0.9));
  if (drawEnergy > 0) {
    dctx.lineWidth = 7; dctx.strokeStyle = 'rgba(255,220,130,.95)'; dctx.shadowBlur = 14; dctx.shadowColor = 'rgba(255,190,90,.9)';
    dctx.beginPath(); dctx.arc(cx, cy, 196, -Math.PI / 2, -Math.PI / 2 + Math.min(1, drawEnergy / 100) * 6.283); dctx.stroke(); dctx.shadowBlur = 0;
  }
  if (amuletDone) {
    dctx.fillStyle = `rgba(255,230,170,${0.1 + 0.09 * Math.sin(drawGuideT * 6)})`; dctx.fillRect(0, 0, 520, 440);
  }
  requestAnimationFrame(drawAmulet);
}
requestAnimationFrame(drawAmulet);
function canvasPt(e) {
  const r = drawCanvas.getBoundingClientRect();
  const sc = r.width / 520;
  return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
}
function tryVertex(p) {
  if (amuletDone) return;
  for (let i = 0; i < 5; i++) {
    const v = STAR[i];
    if (Math.hypot(p.x - v[0], p.y - v[1]) <= STAR_HIT_R) {
      const last = vertexChain.length ? vertexChain[vertexChain.length - 1] : -1;
      if (last === i) return;
      if (last === -1) { vertexChain = [i]; return; }
      const dF = (i - last + 5) % 5, dR = (last - i + 5) % 5;
      if (dF === 2 || dR === 2) vertexChain.push(i);
      else if (dF === 1 || dR === 1) vertexChain = [i];   /* 이웃 꼭짓점 = 새로운 획 시작 */
      const last5 = vertexChain.slice(-5);
      if (last5.length === 5 && new Set(last5).size === 5) completeAmulet();
      return;
    }
  }
}
function completeAmulet() {
  if (amuletDone) return;
  amuletDone = true; drawEnergy = 100;
  vib([12, 40, 22]);
  updateDrawUI();
  toast('오망성이 완성되었다! 아래 印 ×1 로 소환해 보세요.', 2100);
}
function onDrawDown(e) {
  e.preventDefault();
  if (curScreen !== 'summon') return;
  if (activePointer !== null) return;
  activePointer = e.pointerId; drawing = true;
  lastPt = canvasPt(e);
  strokes.push([lastPt]);
  try { drawCanvas.setPointerCapture(e.pointerId); } catch (err) { }
  tryVertex(lastPt);
  updateDrawUI();
}
function onDrawMove(e) {
  if (!drawing || e.pointerId !== activePointer) return;
  const p = canvasPt(e);
  if (!lastPt) { lastPt = p; strokes.push([p]); return; }
  const d = Math.hypot(p.x - lastPt.x, p.y - lastPt.y);
  if (d <= 1.2) return;
  if (Math.hypot(p.x - 260, p.y - 208) < 214) drawnLen += d;
  const arr = strokes[strokes.length - 1];
  if (arr) { arr.push(p); if (arr.length > 280) arr.shift(); }
  lastPt = p;
  if (!amuletDone) drawEnergy = Math.min(88, drawnLen / 15);
  tryVertex(p);
  updateDrawUI();
}
function endStroke(e) {
  if (activePointer === null) return;
  if (e && e.pointerId !== undefined && e.pointerId !== activePointer) return;
  const pid = activePointer;
  drawing = false; activePointer = null; lastPt = null;
  try { if (drawCanvas.hasPointerCapture && drawCanvas.hasPointerCapture(pid)) drawCanvas.releasePointerCapture(pid); } catch (err) { }
}
drawCanvas.addEventListener('pointerdown', onDrawDown);
drawCanvas.addEventListener('pointermove', onDrawMove);
drawCanvas.addEventListener('pointerup', endStroke);
drawCanvas.addEventListener('pointercancel', endStroke);
drawCanvas.addEventListener('pointerleave', endStroke);
drawCanvas.addEventListener('lostpointercapture', endStroke);
window.addEventListener('blur', () => endStroke());
document.addEventListener('visibilitychange', () => { if (document.hidden) endStroke(); });
$('#btnDrawClear').addEventListener('click', () => { vib(10); resetDraw(); toast('부적을 지웠어요. 오망성을 처음부터 다시 그려 보세요.', 1700); });
function consumeTicket(n) { if (state.tickets >= n) { state.tickets -= n; renderSummonTop(); updateRes(); save(); return true; } return false; }
$('#btnSum1').addEventListener('click', () => { SFX.click(); if (!consumeTicket(1)) { SFX.err(); toast('신비한 부적이 부족해요! 상점에서 구매하거나 곡옥으로 소환하세요.'); return; } doSummon(1); });
$('#btnSum10').addEventListener('click', () => { SFX.click(); if (!consumeTicket(10)) { SFX.err(); toast('부적이 10장 필요해요! (보유 ' + state.tickets + ')'); return; } doSummon(10); });
$('#btnSumJade').addEventListener('click', () => {
  SFX.click();
  if (state.jade < 30) { SFX.err(); toast('곡옥이 부족해요!'); return; }
  state.jade -= 30; updateRes(); save(); doSummon(1);
});

function rollRarity(guaranteeSR) {
  const r = Math.random();
  let rar = r < 0.08 ? 'SSR' : r < 0.37 ? 'SR' : r < 0.75 ? 'R' : 'N';
  if (guaranteeSR && RAR_ORDER[rar] < RAR_ORDER.SR) rar = 'SR';
  return rar;
}
function grantChar(id) {
  const def = CHARS[id]; const isNew = !state.chars[id];
  if (isNew) { state.chars[id] = { lv: 1, exp: 0, souls: [null, null] }; state.newFlags[id] = true; }
  let dupJade = 0;
  if (!isNew) { dupJade = DUP_JADE[def.rarity]; state.jade += dupJade; }
  return { id, isNew, dupJade, rarity: def.rarity };
}
function doSummon(count) {
  const results = [];
  let guarantee = count >= 10;
  for (let i = 0; i < count; i++) {
    const rar = rollRarity(guarantee);
    if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
    const pool = ROSTER_IDS.filter(id => CHARS[id].rarity === rar);
    const res = grantChar(pick(pool));
    results.push(res);
  }
  state.stats.summons += count;
  missionAdd('summon', count);
  updateRes(); save();
  playSummonCinematic(results);
}

/* ---- 소환 연출: N/R/SR 즉시 등장 · SSR 수동 탭 4단계(완전 암전 → 대사 → 등급 → 전신/이름) ---- */
const SUMMON_JP = {
  hozuki: '「月の宮より参ります。どうか、この夜を共に。」',
  suzuka: '「花は散れど、想いは散らぬ。」',
  byakko: '「白き虎の名において、この道を守る。」',
  raiden: '「雷鳴は裁きの先触れ。」',
  amaterasu: '「陽の光よ、この地を照らせ。」',
  reika: '「紅蓮の炎に、触れてみるか。」',
  sira: '「月の光よ、我と共にあれ。」'
};
const SUMMON_SUB = { hozuki: '월궁에서 온 달의 공주', suzuka: '꽃을 새기는 속공의 명수', byakko: '길을 지키는 백호', raiden: '천둥의 심판자', amaterasu: '해를 비추는 대음양사', reika: '홍련을 태우는 화신' };
let cineToken = 0;
function cineWaitTap(cine, token) {
  return new Promise(resolve => {
    const done = () => {
      cine.removeEventListener('pointerdown', done, true);
      if (token === cineToken) resolve();
    };
    setTimeout(() => { if (token === cineToken) cine.addEventListener('pointerdown', done, true); }, 70);
  });
}
async function playSummonCinematic(results) {
  const token = ++cineToken;
  const cine = $('#cine');
  const best = results.slice().sort((a, b) => RAR_ORDER[b.rarity] - RAR_ORDER[a.rarity])[0];
  const def = CHARS[best.id]; const rar = best.rarity;
  const rc = RAR_COLOR[rar] || '#ffbe4d';
  const voice = def.voice || (rar === 'SSR' ? 'assets/v_ssr.mp3' : null);
  cine.classList.remove('hidden', 'burst');
  cine.innerHTML = '';
  vib(18);

  const finish = async () => {
    stopVoices();
    if (results.length > 1) {
      const grid = document.createElement('div');
      grid.className = 'cine-ten';
      grid.innerHTML = `<h3>10연차 소환 결과</h3><div class="ten-grid">${results.map((r, i) => {
        const d = CHARS[r.id]; const c = RAR_COLOR[r.rarity] || '#888';
        return `<div class="ten-card r-${r.rarity}" style="--rc:${c};animation-delay:${i * 0.06}s">${r.isNew ? '<span class="tc-new">NEW</span>' : ''}<span class="tc-r">${r.rarity}</span><img src="${d.img}" alt=""><span class="tc-n">${esc(d.name)}</span></div>`;
      }).join('')}</div><button class="btn-main" id="tenOk"><b>확인</b></button>`;
      cine.appendChild(grid);
      await new Promise(res => { grid.querySelector('#tenOk').addEventListener('click', res, { once: true }); });
    }
    if (token !== cineToken) return;
    cine.classList.add('hidden'); cine.innerHTML = '';
    updateRes(); renderSummonTop(); saveNow();
  };

  if (rar !== 'SSR') {
    /* ---- N / R / SR : 진동 → 바로 깔끔하게 등장 (암전 없음) ---- */
    cine.innerHTML = `
      <div class="cine-bg ${rar}"></div>
      <div class="cine-rays on"></div>
      <img class="cine-char show full" src="${def.img}" alt="" style="--cc:${rc}">
      <div class="cine-quote on">“${esc(def.quote)}”</div>
      <div class="cine-banner on" style="--rc:${rc}">
        <div class="cine-rar">${rar}</div>
        <div class="cine-name">${esc(def.name)}</div>
        <div class="cine-sub">${best.isNew ? '새로운 식신 획득!' : '중복 획득 · 곡옥 +' + best.dupJade}</div>
      </div>
      <div class="cine-tap on">화면을 탭하세요</div>`;
    if (rar === 'SR' && voice) playVoice(voice, { fade: 220 });
    await cineWaitTap(cine, token);
    if (token !== cineToken) return;
    await finish();
    return;
  }

  /* ---- SSR : 4단계 수동 탭 연출 (자동 스킵 절대 금지!) ---- */
  cine.innerHTML = `
    <div class="cine-black" id="cineBlack"></div>
    <div class="cine-burst" id="cineBurst"><span class="cb-pillar"></span><span class="cb-star"></span><span class="cb-ring"></span></div>
    <div class="cine-grade" id="cineGrade" style="--rc:${rc}"><span class="cg-rar">SSR</span><span class="cg-sub">${esc(SUMMON_SUB[best.id] || '달빛이 머문 식신')}</span></div>
    <div class="cine-voice" id="cineVoice">
      <div class="cine-vline">${esc(SUMMON_JP[best.id] || '「…이 몸, 부름에 응하리라。」')}</div>
      <div class="cine-vname">— ${esc(def.name)}</div>
    </div>
    <img class="cine-char" id="cineChar" src="${def.img}" alt="">
    <div class="cine-banner" id="cineBanner" style="--rc:${rc}">
      <div class="cine-rar">SSR</div>
      <div class="cine-name">${esc(def.name)}</div>
      <div class="cine-sub">${best.isNew ? '새로운 식신 획득!' : '중복 획득 · 곡옥 +' + best.dupJade}</div>
    </div>
    <div class="cine-tap" id="cineTap">화면을 탭하세요</div>`;
  const el = (q) => cine.querySelector(q);
  /* 1) 완전 암전 + 0.8초 조용한 정적 */
  await sleep(800);
  if (token !== cineToken) return;
  /* 2) 일본어 대사 + 음성 페이드인 → 사용자 탭까지 대기 (자동 스킵 없음) */
  el('#cineVoice').classList.add('on');
  el('#cineTap').classList.add('on');
  playVoice(voice, { fade: 900 });
  await cineWaitTap(cine, token);
  if (token !== cineToken) return;
  /* 3) 탭 → 빛기둥/오망성 폭발 + 등급 공개 → 대기 */
  el('#cineVoice').classList.remove('on');
  el('#cineTap').classList.remove('on');
  cine.classList.add('burst');
  el('#cineBurst').classList.add('on');
  el('#cineGrade').classList.add('on');
  vib([14, 40, 24]);
  await sleep(110);
  if (token !== cineToken) return;
  await cineWaitTap(cine, token);
  if (token !== cineToken) return;
  /* 4) 탭 → 전신 일러스트 + 이름 공개 → 대기 */
  el('#cineGrade').classList.remove('on');
  el('#cineChar').classList.add('show', 'full');
  el('#cineBanner').classList.add('on');
  await sleep(110);
  if (token !== cineToken) return;
  await cineWaitTap(cine, token);
  if (token !== cineToken) return;
  /* 5) 탭 → 결과 화면 / 다음 */
  await finish();
}

/* =====================================================================
   10. BATTLE — 2.5D 대각선 원근 전투
   ===================================================================== */
let B = null;
const WIN_LINES = { '공격': '…끝났군.', '속공': '바람이 멎으면, 승부도 끝나지.', '치유': '다들 무사한가요. 그걸로 됐어요.', '보조': '모두의 힘이 닿았군.', '방어': '길은 지켜졌다.', '백귀술사': '달빛이 돌아왔다.' };
const SPEED = () => (B && (B.speed || (B.fast ? 2 : 1))) || 1;   /* v1.9: 1x / 2x / 3x 배속 */
const sl = ms => new Promise(r => setTimeout(r, ms / (B ? SPEED() : 1)));
const FX_ACCENT = { slash: '#f0d9a8', fire: '#f0945a', dark: '#a892e8', heal: '#9fdcb8', lightning: '#f0dc7a', pillar: '#f0d9a8', ring: '#e8c78a', talisman: '#ffe6a0', metsu: '#ff9a5c', star: '#ffe08a', hex: '#bfe0ff', blizzard: '#bfe8ff', foxfire: '#9ff5e0', foxdance: '#ffd98a', ice: '#bfe8ff' };
const MEDAL_INFO = { basic: { label: '기본 공격' }, skill: { label: '스킬' }, skill2: { label: '언령' }, ult: { label: '필살' } };
const MEDAL_KEYS = ['basic', 'skill', 'skill2', 'ult'];

/* =====================================================================
   v1.3 진형 좌표 테이블 (3/4 사선 원형 돌마당 호 위 배치 · 최대 아군 5명 확장 지원)
   x,y = 발 위치(px) · h = 화면상 키(px) · 원형 마당: 중심(676,508) · rx≈455 · ry≈162
   v1.3.2 새 넓은 달빛 절벽 마당(arena_ch1_wide_cliff.jpg) 실측 기준 — 시선 중심축:
   토리이 문 안 돌계단(≈770~860, 300~335) → 길 어귀 → 메달리온 상단 가장자리(≈640~840, 365~405) → 메달리온 중심(642,446) → 앞마당(480,690)
   · 아군 = 왼쪽 아래 바깥 흙길(메달리온 바깥) — 앞(아래)으로 올수록 크게, 뒤(위)로 갈수록 작게 (원근 키)
   · 적군 = 토리이 문에서 걸어 나와 길 어귀/메달리온 위쪽에 선 원근 축소 진형 (아군 대비 ≈58%)
   · 메달리온 중앙은 활짝 비워 두어 시선축이 그대로 관통한다
   ===================================================================== */
const ALLY_ARC = {
  /* 전열(축에 가까운 안쪽 줄) — 아래(가까이)일수록 크게 */
  front: [
    { x: 224, y: 548, h: 182, w: 132 },
    { x: 328, y: 612, h: 190, w: 132 },
    { x: 412, y: 670, h: 198, w: 132 },
    { x: 58, y: 562, h: 184, w: 132 }
  ],
  /* 후열(바깥 왼쪽 아래 줄) */
  back: [
    { x: 66, y: 622, h: 192, w: 132 },
    { x: 190, y: 674, h: 200, w: 132 },
    { x: 30, y: 692, h: 200, w: 132 },
    { x: 286, y: 688, h: 198, w: 132 }
  ]
};
/* 전열-후열 편성 프리셋 (5명 확장용): 1-4 / 2-3 / 3-2 / 4-1 */
const ALLY_FORMATIONS = {
  '1-4': { front: 1, back: 4 }, '2-3': { front: 2, back: 3 }, '3-2': { front: 3, back: 2 }, '4-1': { front: 4, back: 1 },
  '1-0': { front: 1, back: 0 }, '1-1': { front: 1, back: 1 }, '2-1': { front: 2, back: 1 }, '1-2': { front: 1, back: 2 }
};
/* v1.3.4 기본 진형(파티 순서대로):
   [0] 세이메이 = 키 100% 기준(≈186px) · [1] 설녀 = 세이메이보다 확실히 작게(≈160px, 떠다니는 높이까지 머리가 세이메이 아래) */
const ALLY_SLOTS = [
  { x: 112, y: 548, h: 186, w: 132 },   /* 세이메이 — 왼쪽 바깥 흙길, 키 기준 100% */
  { x: 252, y: 604, h: 160, w: 132 },   /* 설녀 — 그 오른쪽 아래, 세이메이보다 작게 */
  { x: 394, y: 660, h: 176, w: 132 },
  { x: 34, y: 600, h: 186, w: 132 },
  { x: 270, y: 688, h: 192, w: 132 }
];
function allySlotsFor(n, formation) {
  n = Math.max(1, n || 1);
  if (n <= 5 && !formation) return ALLY_SLOTS.slice(0, n);
  const f = ALLY_FORMATIONS[formation || '2-3'] || ALLY_FORMATIONS['2-3'];
  const out = [];
  for (let i = 0; i < f.front; i++) out.push(ALLY_ARC.front[i % ALLY_ARC.front.length]);
  for (let i = 0; i < f.back; i++) out.push(ALLY_ARC.back[i % ALLY_ARC.back.length]);
  return out.slice(0, n);
}
function enemySlots(list) {
  /* v1.3.4: 적군은 조각된 원형 메달리온 바깥 — 토리이 문 앞 어두운 돌길/이끼 흙길 위에 선다.
     왼쪽 적은 더 멀리(위쪽·작게), 오른쪽 적은 카메라 쪽으로 더 가까이(아래쪽·크게) — 아군의 시선축과 수직인 사선 탄젠트를 따라
     두 도깨비가 나란히(옆으로) 서서 아군을 마주한다. 메달리온 중앙은 100% 비어 있다. */
  const n = list.length;
  const bossIdx = list.findIndex(u => u.boss);
  if (n === 1) return [{ x: 778, y: 366, h: 110, w: 132 }];
  if (n === 2) return [{ x: 726, y: 350, h: 100, w: 132 }, { x: 828, y: 380, h: 108, w: 132 }];
  const mk = (arr) => { if (bossIdx >= 0) arr[bossIdx] = Object.assign({}, arr[bossIdx], { h: Math.round(arr[bossIdx].h * 1.16), w: 140, y: arr[bossIdx].y - 3 }); return arr; };
  if (n === 3) return mk([{ x: 706, y: 346, h: 96, w: 132 }, { x: 790, y: 366, h: 102, w: 132 }, { x: 874, y: 388, h: 108, w: 132 }]);
  return mk([{ x: 668, y: 342, h: 94, w: 132 }, { x: 748, y: 356, h: 98, w: 132 }, { x: 828, y: 374, h: 104, w: 132 }, { x: 906, y: 394, h: 110, w: 132 }]);
}
function battleBgFor(ch, st) {
  if (ch.id === 'ch1') return 'assets/arena_ch1_open_moon.jpg';   /* v2.3: 1장 전투장 — 넓은 달빛 마당(도리이 원경·열린 하늘, 사용자 확정 v6) */
  if (st.boss || ch.id === 'dungeon') return 'assets/bg_boss_arena.png';
  if (ch.id === 'ch2') return 'assets/bg_village_battle.png';
  return 'assets/bg_forest_battle.png';
}

/* =====================================================================
   Canvas 2D 전투 VFX 레이어 (#battleVfxCanvas) — 투사체 포물선 · 명중 파편 · 눈보라 · 주술진 · 먹빛 연기
   ===================================================================== */
const vfxCanvas = $('#battleVfxCanvas');
const vctx = vfxCanvas.getContext('2d');
const VFX_THEME = {
  ice: { core: '#ffffff', mid: 'rgba(170,225,255,1)', glow: 'rgba(100,185,255,', spark: ['#d8f2ff', '#9fd8ff', '#6cb8ff'], shape: 'ice' },
  fire: { core: '#fff3c4', mid: 'rgba(255,190,110,1)', glow: 'rgba(255,120,50,', spark: ['#ffe07a', '#ff9a4a', '#ff5a2a'], shape: 'ember' },
  foxfire: { core: '#fff7d0', mid: 'rgba(120,240,215,1)', glow: 'rgba(70,220,190,', spark: ['#9ff7e2', '#ffd76a', '#5fe0c8'], shape: 'ember' },
  talisman: { core: '#fffbe0', mid: 'rgba(255,220,130,1)', glow: 'rgba(255,190,80,', spark: ['#fff0b0', '#ffd76a', '#ffb347'], shape: 'spark' },
  dark: { core: '#f0e0ff', mid: 'rgba(180,130,255,1)', glow: 'rgba(130,80,230,', spark: ['#d4b0ff', '#a070ff', '#7a48e0'], shape: 'ember' },
  wind: { core: '#f0fff4', mid: 'rgba(140,240,180,1)', glow: 'rgba(60,200,130,', spark: ['#c4ffd8', '#7fe8ac', '#3fbf88'], shape: 'spark' },
  lightning: { core: '#fffde0', mid: 'rgba(255,240,150,1)', glow: 'rgba(255,225,90,', spark: ['#fff8c0', '#ffe07a', '#ffc84a'], shape: 'spark' },
  slash: { core: '#fff6e0', mid: 'rgba(255,230,180,1)', glow: 'rgba(255,200,120,', spark: ['#fff0c8', '#ffd9a0', '#f0b070'], shape: 'spark' },
  metsu: { core: '#fff7d6', mid: 'rgba(255,150,80,1)', glow: 'rgba(255,80,40,', spark: ['#ffe07a', '#ff7a4a', '#ff3d2a'], shape: 'spark' },
  hex: { core: '#ffffff', mid: 'rgba(210,235,255,1)', glow: 'rgba(160,205,255,', spark: ['#fff3c8', '#ffe08a', '#a8d4ff'], shape: 'spark' }
};
function vfxTheme(style) { return VFX_THEME[style] || VFX_THEME.slash; }
const VFX = {
  parts: [], shots: [], arrays: [], running: false, raf: 0, last: 0, blizUntil: 0, blizNext: 0, flashUntil: 0,
  start() { if (this.running) return; this.running = true; this.last = performance.now(); const loop = (t) => { if (!this.running) return; const dt = Math.min(34, t - this.last); this.last = t; this.step(dt, t); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); },
  stop() { this.running = false; cancelAnimationFrame(this.raf); this.shots.forEach(sh => { try { if (sh.resolve) sh.resolve(); } catch (e) { } }); this.parts = []; this.shots = []; this.arrays = []; this.blizUntil = 0; this.blizWavesLeft = 0; this.blizNextFx = 0; this.flashUntil = 0; if (vctx) vctx.clearRect(0, 0, 1280, 720); const f = $('#btFrost'); if (f) f.classList.remove('on'); },
  add(p) { p.age = 0; this.parts.push(p); return p; },
  /* v1.3.4: opts.straight = 곧게(베지어 호 없이) · opts.mat = 발사 전 손끝에서 맺히는 재질화 시간(ms) */
  shot(from, to, style, dur = 560, opts = {}) {
    return new Promise(resolve => {
      const dx = to.x - from.x, dy = to.y - from.y;
      const ctrl = opts.straight ? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
        : { x: from.x + dx * 0.5 + rnd(-26, 26), y: Math.min(from.y, to.y) - rnd(96, 156) };
      this.shots.push({ from, to, ctrl, style, dur: Math.max(160, dur), age: 0, x: from.x, y: from.y, lastTrail: -999, mat: opts.mat || 0, straight: !!opts.straight, resolve });
      this.start();
    });
  },
  /* 설녀 평타: 손끝 앞에서 고드름 하나가 잠깐 맺혔다가 → 곧게 적에게 날아간다 */
  iceBolt(from, to, dur = 260) {
    return this.shot(from, to, 'icebolt', dur, { straight: true, mat: 150 });
  },
  burst(x, y, style, crit, small) {
    const th = vfxTheme(style); const n = small ? 7 : (crit ? 20 : 12);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), sp = rnd(2.0, crit ? 7.4 : (small ? 4.2 : 5.4));
      this.add({ kind: th.shape === 'ice' ? 'shard' : 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, g: 0.24, life: rnd(360, 620), size: rnd(2.4, small ? 5 : 6.5), rot: rnd(0, 6.28), vr: rnd(-0.3, 0.3), col: pick(th.spark), glow: th.glow });
    }
    if (!small) for (let i = 0; i < 2; i++) this.add({ kind: 'smoke', x: x + rnd(-14, 14), y: y + rnd(-10, 10), vx: rnd(-0.5, 0.5), vy: rnd(-0.9, -0.2), r: rnd(8, 15), gr: 0.22, life: rnd(460, 760), col: style === 'ice' ? 'rgba(200,232,255,' : th.glow });
    this.start();
  },
  array(x, y, color, dur = 1400, rot0 = 0, opts = {}) { this.arrays.push({ x, y, color, age: 0, life: dur, rot0, kind: (opts && opts.kind) || '', sy: (opts && opts.sy) || 1, maxR: (opts && opts.maxR) || 276, big: !!(opts && opts.big) }); this.start(); },
  /* v1.3.4 눈보라: 네온 고드름 기둥·화면 안개 세차 전부 삭제.
     수채화 톤의 옅은 청백 서리바람 + 가느다란 서리 칼날(needle)이
     적 진형 구역에만 '후두두둑' 세 차례 물결(한 물결 4~5개)로 사선 낙하 — 가까울수록 크고 또렷, 멀수록 작고 부드럽게. */
  IC_ROT: 0.58,
  frostWave(z) {
    const pts = (z && z.pts && z.pts.length) ? z.pts : [{ x: 780, y: 368 }];
    const yTop = Math.min.apply(null, pts.map(p => p.y)) - 70, yBot = Math.max.apply(null, pts.map(p => p.y)) + 8;
    for (let i = 0; i < 5; i++) {
      const p = pick(pts);
      const tx = p.x + rnd(-32, 32), ty = clamp(p.y + rnd(-62, 8), yTop, yBot);
      const depth = clamp((ty - yTop) / Math.max(1, (yBot - yTop)), 0.08, 1);   /* 1 = 가까이(아래), 0 = 멀리(위) */
      const th = this.IC_ROT + rnd(-0.03, 0.03);
      const dx = -Math.sin(th), dy = Math.cos(th);
      const dist = rnd(210, 280);
      const life = rnd(230, 310);
      const sp = dist / (life / 16.67);
      this.add({ kind: 'needle', delay: rnd(0, 150) + i * 12, x: tx - dx * dist, y: ty - dy * dist, vx: dx * sp, vy: dy * sp,
        len: (42 + depth * 50) * rnd(0.88, 1.14), wd: 1.4 + depth * 1.5, rot: th, life, land: [tx, ty], depth });
    }
    this.start();
  },
  frostBurst(x, y) {
    /* 명중 지점의 작은 수채화 서리 파문 — 가느다란 칼날 2개 + 바닥 파문 */
    for (let i = 0; i < 2; i++) {
      const th = this.IC_ROT + rnd(-0.03, 0.03), dx = -Math.sin(th), dy = Math.cos(th);
      const tx = x + rnd(-18, 18), ty = y + rnd(-26, 8); const dist = 130, life = rnd(210, 260), sp = dist / (life / 16.67);
      this.add({ kind: 'needle', delay: rnd(0, 50), x: tx - dx * dist, y: ty - dy * dist, vx: dx * sp, vy: dy * sp, len: rnd(40, 58), wd: rnd(1.3, 1.9), rot: th, life, land: [tx, ty], depth: 0.75 });
    }
    this.add({ kind: 'ripple', x, y, r: 5, gr: 0.5, life: 520, depth: 0.8 });
    for (let i = 0; i < 6; i++) { const a = rnd(0, 6.283), r0 = rnd(6, 40); this.add({ kind: 'snow', x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0 * 0.5 - 10, vx: rnd(-2.2, -0.6), vy: rnd(0.6, 2.6), r: rnd(0.9, 1.9), life: rnd(200, 340) }); }
    this.start();
  },
  /* 설녀 평타 명중: 작고 또렷한 서리 한줌 (파문 + 가는 얼음 알갱이) */
  frostPuff(x, y) {
    this.add({ kind: 'ripple', x, y, r: 4, gr: 0.36, life: 380, depth: 0.55 });
    for (let i = 0; i < 6; i++) {
      const a = rnd(0, 6.283), sp = rnd(1.2, 2.8);
      this.add({ kind: 'shard', x: x + rnd(-4, 4), y: y + rnd(-6, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, g: 0.16, life: rnd(260, 460), size: rnd(1.8, 3.4), rot: rnd(0, 6.28), vr: rnd(-0.3, 0.3), col: pick(['#f4fcff', '#d6f2ff', '#b6e4ff']), glow: 'rgba(170,224,255,' });
    }
    for (let i = 0; i < 4; i++) this.add({ kind: 'snow', x: x + rnd(-10, 10), y: y + rnd(-10, 6), vx: rnd(-1.6, -0.4), vy: rnd(-0.8, 1.2), r: rnd(0.8, 1.6), life: rnd(220, 360) });
    this.start();
  },
  needleLand(p) {
    const lx = (p.land && p.land[0]) || p.x, ly = (p.land && p.land[1]) || p.y;
    this.add({ kind: 'ripple', x: lx, y: ly, r: 3, gr: 0.42 + (p.depth || 0.5) * 0.2, life: 440, depth: p.depth || 0.5 });
    for (let i = 0; i < 2; i++) this.add({ kind: 'snow', x: lx + rnd(-9, 9), y: ly + rnd(-6, 2), vx: rnd(-3.4, -0.8), vy: rnd(-1.6, 0.4), r: rnd(0.8, 1.6), life: rnd(200, 360) });
  },
  blizzard(dur = 2100, pts) {
    const now = performance.now();
    this.blizUntil = now + dur;
    const P = (pts && pts.length) ? pts.map(p => ({ x: p.x, y: p.y })) : [{ x: 780, y: 368 }];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    this.blizZone = { pts: P, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x0: x0 - 40, x1: x1 + 40, y0: y0 - 100, y1: y1 + 12 };
    this.blizWavesLeft = 3; this.blizNextWave = now + 20; this.blizNextFx = now;
    /* v1.3.4: 전면 냉기 안개 세차(.bt-frost) 제거 — 화면은 맑게, 서리 바람은 적 구역에만 */
    const f = $('#btFrost'); if (f) f.classList.remove('on');
    this.start();
  },
  koSmoke(x, y) {
    for (let i = 0; i < 18; i++) {
      const a = rnd(0, 6.283), r0 = rnd(0, 34);
      this.add({ kind: 'smoke', x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0 * 0.7, vx: rnd(-0.7, 0.7), vy: rnd(-1.5, -0.35), r: rnd(10, 24), gr: 0.3, life: rnd(600, 1100), col: i % 3 === 0 ? 'rgba(70,50,110,' : 'rgba(12,9,22,' });
    }
    this.start();
  },
  step(dt, now) {
    const c = vctx; c.clearRect(0, 0, 1280, 720);
    if (now < this.blizUntil) {
      const z = this.blizZone || { pts: [{ x: 780, y: 368 }], cx: 780, cy: 368, x0: 700, x1: 860, y0: 270, y1: 390 };
      /* 후두두둑 — 250ms 간격으로 세 차례 물결 */
      if (this.blizWavesLeft > 0 && now >= this.blizNextWave) {
        this.blizWavesLeft--; this.blizNextWave = now + 250; this.frostWave(z);
      }
      /* 수채화 톤의 옅은 청백 서리바람 띠 — 적 구역 안에서만 천천히 흐른다 */
      if (now >= this.blizNextFx) {
        this.blizNextFx = now + 120;
        const wx = rnd(z.x0 - 10, Math.max(z.x0 - 9, z.x1 - 60)), wy = rnd(z.cy - 64, z.cy + 6);
        this.add({ kind: 'fog', x: wx + 60, y: wy, vx: rnd(-2.4, -1.4), vy: rnd(0.1, 0.45), rx: rnd(76, 124), ry: rnd(17, 28), rot: rnd(-0.28, -0.12), life: rnd(620, 960), op: rnd(0.04, 0.078), tint: '214,238,255' });
        if (Math.random() < 0.55) this.add({ kind: 'snow', x: rnd(z.x0, z.x1), y: rnd(z.y0, z.cy), vx: rnd(-4.4, -2.4), vy: rnd(1.4, 3.2), r: rnd(0.8, 1.5), life: rnd(260, 420) });
      }
    }
    /* 투사체 (베지어 호 또는 곧은 직선 · v1.3.4: 질주 전 재질화 opts.mat) */
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i]; sh.age += dt;
      const pre = sh.mat || 0;
      if (sh.age < pre) { sh.x = sh.from.x; sh.y = sh.from.y; this.drawShot(c, sh, 0, dt, 0); continue; }
      const u = Math.min(1, (sh.age - pre) / sh.dur); const e = u, iv = 1 - e;
      sh.x = iv * iv * sh.from.x + 2 * iv * e * sh.ctrl.x + e * e * sh.to.x;
      sh.y = iv * iv * sh.from.y + 2 * iv * e * sh.ctrl.y + e * e * sh.to.y;
      this.drawShot(c, sh, u, dt, 1);
      if (u >= 1) {
        if (sh.style === 'icebolt') this.frostPuff(sh.to.x, sh.to.y);
        else if (sh.style === 'talisman') this.burst(sh.to.x, sh.to.y, 'talisman', false, true);
        else this.burst(sh.to.x, sh.to.y, sh.style);
        this.shots.splice(i, 1); if (sh.resolve) sh.resolve();
      }
    }
    /* 주술진/마법진 */
    for (let i = this.arrays.length - 1; i >= 0; i--) {
      const e = this.arrays[i]; e.age += dt; const k = Math.min(1, e.age / e.life);
      if (k >= 1) { this.arrays.splice(i, 1); continue; }
      this.drawArray(c, e, k);
    }
    /* 파티클 */
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.age += dt;
      const dly = p.delay || 0;
      if (p.age < dly) continue;
      const kk = (p.age - dly) / p.life;
      if (kk >= 1) { if (p.kind === 'needle') this.needleLand(p); this.parts.splice(i, 1); continue; }
      const f = dt / 16.67;
      p.x += (p.vx || 0) * f; p.y += (p.vy || 0) * f;
      if (p.g) p.vy += p.g * f;
      if (p.kind === 'smoke') { p.vx *= 0.985; p.r += (p.gr || 0.24) * f; }
      if (p.kind === 'ripple') p.r += (p.gr || 0.5) * f;
      if (p.rot !== undefined && p.vr) p.rot += p.vr * f;
      this.drawPart(c, p, kk);
    }

  },
  drawShot(c, sh, u, dt, born = 1) {
    c.save();
    if (sh.style === 'talisman') {
      /* 세이메이 평타: 회전하며 곧게 날아가는 한지 부적 1장 (발광 구체 없음) */
      const ang = Math.atan2(sh.to.y - sh.from.y, sh.to.x - sh.from.x);
      c.translate(sh.x, sh.y); c.rotate(ang + Math.sin(u * 14) * 0.32);
      c.shadowBlur = 10; c.shadowColor = 'rgba(255,206,110,.85)';
      const g = c.createLinearGradient(-9, -16, 9, 16);
      g.addColorStop(0, '#fff3cf'); g.addColorStop(.55, '#ffe4a0'); g.addColorStop(1, '#f4c874');
      c.fillStyle = g; c.strokeStyle = '#a8641f'; c.lineWidth = 1.6;
      c.beginPath(); c.rect(-8.5, -15, 17, 30); c.fill(); c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(165,42,43,.85)'; c.lineWidth = 1.4;
      c.strokeRect(-5.6, -12.2, 11.2, 24.4);
      c.fillStyle = '#a52a2b';
      c.fillRect(-1.6, -9.5, 3.2, 7.5); c.fillRect(-4.2, -1.2, 8.4, 1.8); c.fillRect(-2.6, 3, 5.2, 1.6); c.fillRect(-0.9, 6, 1.8, 5);
    } else if (sh.style === 'metsu') {
      /* 언령·멸: 주홍 인장을 두른 황금 부적 1장이 회전하며 날아간다 (구체 광휘 없음) */
      const ang = Math.atan2(sh.to.y - sh.from.y, sh.to.x - sh.from.x);
      c.translate(sh.x, sh.y); c.rotate(ang + Math.sin(u * 14) * 0.36);
      c.shadowBlur = 12; c.shadowColor = 'rgba(255,100,50,.9)';
      const g2 = c.createLinearGradient(-12, -20, 12, 20);
      g2.addColorStop(0, '#fff0c0'); g2.addColorStop(.6, '#ffd98c'); g2.addColorStop(1, '#f0a860');
      c.fillStyle = g2; c.strokeStyle = '#a52a2b'; c.lineWidth = 2.2;
      c.beginPath(); c.rect(-11.5, -20, 23, 40); c.fill(); c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(165,42,43,.9)'; c.lineWidth = 1.6; c.strokeRect(-7.6, -16.4, 15.2, 32.8);
      c.fillStyle = '#b4272c';
      c.fillRect(-2, -13, 4, 10); c.fillRect(-5.4, -1.6, 10.8, 2.2); c.fillRect(-3.4, 3.4, 6.8, 2); c.fillRect(-1.2, 7.4, 2.4, 6);
    } else if (sh.style === 'icebolt') {
      /* 설녀 평타: 손끝에서 잠깐 맺혔다가 곧게 날아가는 날카로운 반투명 고드름 1개 */
      const ang = Math.atan2(sh.to.y - sh.from.y, sh.to.x - sh.from.x);
      const grow = born ? 1 : clamp(0.25 + (sh.age / Math.max(1, sh.mat || 150)) * 0.75, 0.25, 1);
      c.translate(sh.x, sh.y); c.rotate(ang);
      c.globalAlpha = born ? 1 : clamp(sh.age / Math.max(1, (sh.mat || 150) * 0.5), 0.2, 1);
      c.scale(grow, grow);
      const L = 46, W = 8.4;
      const g = c.createLinearGradient(-L * 0.5, 0, L * 0.5, 0);
      g.addColorStop(0, 'rgba(214,240,255,.18)'); g.addColorStop(.4, 'rgba(214,242,255,.82)'); g.addColorStop(1, '#ffffff');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(L * 0.5, 0); c.lineTo(L * 0.12, W * 0.5); c.lineTo(-L * 0.5, W * 0.2); c.lineTo(-L * 0.5, -W * 0.2); c.lineTo(L * 0.12, -W * 0.5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 1.1; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = 'rgba(143,201,238,.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-L * 0.44, 0); c.lineTo(L * 0.42, 0); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(-L * 0.1, -W * 0.14, L * 0.2, W * 0.1, 0, 0, 6.283); c.fill();
    } else if (sh.style === 'hex') {
      /* 언령·수: 은빛·황금빛 육각 결계 인장 (구체 광휘 없음) */
      c.translate(sh.x, sh.y); c.rotate(u * 5);
      c.strokeStyle = 'rgba(255,244,210,.95)'; c.lineWidth = 3; c.shadowBlur = 12; c.shadowColor = 'rgba(170,215,255,.95)';
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const x = Math.cos(a) * 16, y = Math.sin(a) * 16; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); } c.closePath(); c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(180,220,255,.9)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 21, 0, 6.283); c.stroke();
    } else if (sh.style === 'foxfire') {
      c.translate(sh.x, sh.y); c.rotate(Math.atan2(sh.y - sh.ctrl.y, sh.x - sh.ctrl.x) + Math.PI);
      c.fillStyle = 'rgba(120,240,215,.85)'; c.shadowBlur = 14; c.shadowColor = 'rgba(90,230,200,.95)';
      c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-12, -9, 6, 0); c.quadraticCurveTo(-12, 9, -34, 0); c.fill();
      c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(6, 0, 5, 0, 6.283); c.fill();
    } else if (sh.style === 'fire') {
      c.translate(sh.x, sh.y); c.rotate(u * 9);
      c.fillStyle = 'rgba(255,150,70,.8)';
      for (let i = 0; i < 3; i++) { c.rotate(2.094); c.beginPath(); c.ellipse(0, -10, 5, 11, 0, 0, 6.283); c.fill(); }
    } else if (sh.style === 'dark') {
      c.translate(sh.x, sh.y); c.rotate(-u * 5);
      c.strokeStyle = 'rgba(200,150,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 14, 0, 4.2); c.stroke();
    } else if (sh.style === 'wind') {
      c.translate(sh.x, sh.y); c.rotate(u * 8);
      c.strokeStyle = 'rgba(160,245,195,.9)'; c.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 9 + i * 5, i * 2, i * 2 + 2.6); c.stroke(); }
    } else {
      c.fillStyle = 'rgba(255,244,214,.95)'; c.beginPath(); c.arc(sh.x, sh.y, 3.2, 0, 6.283); c.fill();
    }
    c.restore();
    /* 잔상: 불꽃류만 은은한 불티 · 고드름은 작은 서리 알갱이만 (구체 광휘·두꺼운 잔상 없음) */
    if ((sh.style === 'fire' || sh.style === 'foxfire') && sh.age - sh.lastTrail > 30) {
      sh.lastTrail = sh.age; const th = vfxTheme(sh.style);
      this.add({ kind: 'ember', x: sh.x + rnd(-6, 6), y: sh.y + rnd(-6, 6), vx: rnd(-1, 1), vy: rnd(-1.4, 0.2), g: -0.02, life: rnd(300, 520), size: rnd(1.4, 2.6), col: pick(th.spark), glow: th.glow });
    } else if (sh.style === 'icebolt' && born && sh.age - sh.lastTrail > 34) {
      sh.lastTrail = sh.age;
      this.add({ kind: 'snow', x: sh.x + rnd(-5, 5), y: sh.y + rnd(-5, 5), vx: rnd(-0.8, 0.2), vy: rnd(-0.4, 0.6), r: rnd(0.7, 1.5), life: rnd(180, 300) });
    }
  },
  drawArray(c, e, k) {
    const ease = 1 - Math.pow(1 - Math.min(1, k * 3), 3);
    const maxR = e.maxR || 276;
    const R = maxR * (0.1667 + 0.8333 * ease);
    const a = k < 0.74 ? 1 : Math.max(0, (1 - k) / 0.26);
    c.save(); c.translate(e.x, e.y); c.scale(1, e.sy || 1); c.rotate(e.rot0 + k * 0.8);
    c.globalAlpha = a;
    if (e.kind === 'metsu') {
      /* 언령·멸: 오망성·음양태극이 새겨진 주홍·금빛 결계진 (적 발밑에 펼쳐짐) */
      const gold = 'rgba(255,214,130,1)', red = 'rgba(255,108,64,1)';
      c.shadowBlur = 16; c.shadowColor = 'rgba(255,120,60,.9)';
      c.strokeStyle = red; c.lineWidth = Math.max(2.2, R * 0.022); c.beginPath(); c.arc(0, 0, R, 0, 4.2); c.stroke();
      c.strokeStyle = gold; c.lineWidth = Math.max(1.4, R * 0.013); c.beginPath(); c.arc(0, 0, R * 0.9, 0, 4.2); c.stroke();
      c.setLineDash([Math.max(3, R * 0.05), Math.max(3, R * 0.045)]); c.beginPath(); c.arc(0, 0, R * 1.07, 0, 4.2); c.stroke(); c.setLineDash([]);
      /* 64괘 눈금 */
      c.strokeStyle = 'rgba(255,180,110,.85)'; c.lineWidth = Math.max(1, R * 0.012);
      for (let i = 0; i < 48; i++) { const an = i * Math.PI / 24; const r1 = R * 0.9, r2 = R * (i % 4 === 0 ? 1.02 : 0.965); c.beginPath(); c.moveTo(Math.cos(an) * r1, Math.sin(an) * r1); c.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); c.stroke(); }
      /* 오망성(별) + 내접 오각형 */
      const drawPoly = (rr, step, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * (Math.PI * 4 / 5); const x = Math.cos(an) * rr, y = Math.sin(an) * rr; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); } c.closePath(); c.stroke(); };
      c.shadowColor = 'rgba(255,170,90,.95)'; drawPoly(R * 0.86, 2, gold, Math.max(2.2, R * 0.026));
      c.shadowColor = 'rgba(255,90,50,.95)'; drawPoly(R * 0.86, 1, red, Math.max(1.6, R * 0.018));
      const pentR = R * 0.86 * (Math.sin(Math.PI / 10) / Math.sin(3 * Math.PI / 10));
      c.shadowColor = 'rgba(255,214,130,.9)'; drawPoly(pentR, 1, 'rgba(255,236,180,.9)', Math.max(1.2, R * 0.012));
      /* 중심 음양태극 */
      const tr = Math.max(5, R * 0.2);
      c.fillStyle = 'rgba(255,236,190,.92)'; c.beginPath(); c.arc(0, 0, tr, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(190,52,40,.95)'; c.beginPath(); c.arc(0, 0, tr, -Math.PI / 2, Math.PI / 2, false); c.arc(0, tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, true); c.arc(0, -tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, false); c.fill();
      c.fillStyle = 'rgba(190,52,40,.95)'; c.beginPath(); c.arc(0, tr / 2, tr * 0.16, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(255,236,190,.95)'; c.beginPath(); c.arc(0, -tr / 2, tr * 0.16, 0, 6.283); c.fill();
    } else {
      c.strokeStyle = e.color; c.lineWidth = 3; c.shadowBlur = 20; c.shadowColor = e.color;
      c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.stroke();
      c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R * 0.86, 0, 6.283); c.stroke();
      c.setLineDash([8, 10]); c.beginPath(); c.arc(0, 0, R * 1.06, 0, 6.283); c.stroke(); c.setLineDash([]);
      c.lineWidth = 3.4; c.beginPath();
      for (let i = 0; i < 5; i++) { const ang = -Math.PI / 2 + i * (Math.PI * 4 / 5); const x = Math.cos(ang) * R * 0.86, y = Math.sin(ang) * R * 0.86; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.closePath(); c.stroke();
    }
    c.restore();
  },
  drawPart(c, p, k) {
    const fade = 1 - k;
    c.save();
    if (p.kind === 'needle') {
      /* v1.3.4 수채화 톤 서리 칼날 — 가늘고 또렷한 침(needle). 가까울수록 크고 진하며, 멀수록 작고 부드럽다 */
      const L = p.len || 56, W = p.wd || 2.0, dp = (p.depth == null ? 0.6 : p.depth);
      c.translate(p.x, p.y); c.rotate(p.rot || 0.58);
      c.globalAlpha = Math.min(1, k * 7) * Math.min(1, (1 - k) * 3.4) * (0.42 + 0.56 * dp);
      const g = c.createLinearGradient(0, L * 0.5, 0, -L * 0.5);
      g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(0.34, 'rgba(228,246,255,.86)'); g.addColorStop(1, 'rgba(206,236,255,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(0, L * 0.5); c.lineTo(W * 0.5, L * 0.1); c.lineTo(W * 0.34, -L * 0.5); c.lineTo(-W * 0.34, -L * 0.5); c.lineTo(-W * 0.5, L * 0.1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,' + (0.42 + 0.45 * dp).toFixed(2) + ')'; c.lineWidth = Math.max(0.7, W * 0.42);
      c.beginPath(); c.moveTo(0, L * 0.47); c.lineTo(0, -L * 0.3); c.stroke();
    } else if (p.kind === 'ripple') {
      /* 바닥 서리 파문 — 납작한 타원 고리가 옅게 퍼진다 */
      const rr = p.r || 4, dp = (p.depth == null ? 0.6 : p.depth);
      c.translate(p.x, p.y); c.scale(1, 0.36);
      c.globalAlpha = Math.min(1, k * 6) * Math.pow(fade, 1.1) * (0.34 + 0.4 * dp);
      c.strokeStyle = 'rgba(232,248,255,1)'; c.lineWidth = 1.7;
      c.beginPath(); c.arc(0, 0, rr, 0, 6.283); c.stroke();
      c.globalAlpha *= 0.55; c.strokeStyle = 'rgba(190,228,255,1)'; c.lineWidth = 1.1;
      c.beginPath(); c.arc(0, 0, rr * 0.62, 0, 6.283); c.stroke();
      /* 넓고 부드러운 바람 안개 띠 (가는 선 없음 — 소프트 방사형 볼륨) */
      const rx = p.rx || 150, ry = p.ry || 50, op = p.op || 0.25, tn = p.tint || '224,242,255';
      c.translate(p.x, p.y); if (p.rot) c.rotate(p.rot);
      c.globalAlpha = Math.min(1, k * 3.2) * Math.pow(fade, 0.7);
      c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(' + tn + ',' + Math.min(1, op * 1.18).toFixed(3) + ')');
      g.addColorStop(0.5, 'rgba(' + tn + ',' + (op * 0.6).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + tn + ',0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill();
    } else if (p.kind === 'flake') {
      /* 크고 흐린 보케 눈송이 — 소프트 블러 원 + 작은 밝은 심 */
      const rr = p.r || 6;
      c.translate(p.x, p.y);
      c.globalAlpha = Math.min(1, k * 3.2) * Math.pow(fade, 0.75);
      const g2 = c.createRadialGradient(0, 0, 0, 0, 0, rr);
      g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(0.3, 'rgba(238,250,255,.72)'); g2.addColorStop(0.66, 'rgba(208,238,255,.32)'); g2.addColorStop(1, 'rgba(190,230,255,0)');
      c.fillStyle = g2; c.beginPath(); c.arc(0, 0, rr, 0, 6.283); c.fill();
      c.globalAlpha *= 0.6; c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(0, 0, Math.max(1, rr * 0.2), 0, 6.283); c.fill();
    } else if (p.kind === 'snow') {
      c.globalAlpha = 0.88 * Math.min(1, k * 4) * Math.pow(fade, 0.85); c.fillStyle = '#f6fdff';
      c.shadowBlur = 5; c.shadowColor = 'rgba(190,232,255,.95)';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill(); c.shadowBlur = 0;
    } else if (p.kind === 'streak') {
      const sp = Math.hypot(p.vx || 1, p.vy || 0) || 1;
      const tx2 = p.x - (p.vx / sp) * p.w, ty2 = p.y - (p.vy / sp) * p.w;
      c.globalAlpha = Math.min(1, k * 3) * Math.pow(fade, 0.65) * 0.85;
      const g = c.createLinearGradient(p.x, p.y, tx2, ty2);
      g.addColorStop(0, 'rgba(250,254,255,.95)'); g.addColorStop(0.5, 'rgba(200,235,255,.5)'); g.addColorStop(1, 'rgba(170,215,255,0)');
      c.strokeStyle = g; c.lineWidth = 2.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tx2, ty2); c.stroke();
    } else if (p.kind === 'smoke') {
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.8);
      g.addColorStop(0, p.col + (0.5 * fade).toFixed(3) + ')'); g.addColorStop(1, p.col + '0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r * 1.8, 0, 6.283); c.fill();
    } else if (p.kind === 'snow') {
      c.globalAlpha = 0.8 * fade; c.fillStyle = '#f2fbff';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill();
    } else if (p.kind === 'shard') {
      c.translate(p.x, p.y); c.rotate(p.rot || 0); c.globalAlpha = fade;
      c.fillStyle = p.col; c.shadowBlur = 10; c.shadowColor = p.glow + '.9)';
      c.beginPath(); c.moveTo(0, -p.size * 1.6); c.lineTo(p.size, 0); c.lineTo(0, p.size * 1.6); c.lineTo(-p.size, 0); c.closePath(); c.fill();
    } else if (p.kind === 'trail') {
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.4);
      g.addColorStop(0, p.col); g.addColorStop(1, p.glow + '0)');
      c.globalAlpha = fade; c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.size * 2.4, 0, 6.283); c.fill();
    } else if (p.kind === 'spark' || p.kind === 'ember') {
      c.globalAlpha = fade; c.strokeStyle = p.col; c.lineWidth = p.kind === 'ember' ? 2.2 : 2.6; c.lineCap = 'round';
      c.shadowBlur = 10; c.shadowColor = p.glow + '.9)';
      const sp = Math.hypot(p.vx || 0, p.vy || 0) || 1;
      const len = Math.min(18, sp * 2.4);
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - (p.vx || 0) / sp * len, p.y - (p.vy || 0) / sp * len); c.stroke();
    }
    c.restore();
  }
};
function unitScreenPos(u) { return unitPos(u); }

function skillTags(sk) {
  const t = [];
  if (sk.kind === 'dmg') t.push(sk.target === 'all' ? '광역' : '단일');
  if (sk.kind === 'debuff') { t.push('적 전체'); t.push('디버프'); }
  if (sk.kind === 'heal') t.push('회복');
  if (sk.kind === 'buff') t.push('버프');
  if (sk.shieldPct) t.push('보호막');
  if (sk.status && sk.kind !== 'debuff') t.push('디버프');
  if (sk.buff && sk.kind !== 'buff') t.push('버프');
  if (sk.cost > 0) t.push('도깨비불 ' + sk.cost); else if (sk.key && sk.key !== 'basic') t.push('도깨비불 0');
  if (sk.cd) t.push('재사용 ' + sk.cd + '턴');
  return t;
}
function skillDetailLines(sk) {
  const L = [];
  if (sk.kind === 'dmg') {
    const per = Math.round(sk.mult / (sk.hits || 1) * 100);
    L.push((sk.hits > 1 ? `${sk.hits}회 · 각 ${per}% 피해` : `피해 ${per}%`) + (sk.target === 'all' ? ' · 적 전체' : ' · 적 1명'));
  }
  if (sk.kind === 'heal') {
    L.push(`생명 ${Math.round(sk.healPct * 100)}% + 공격력 50% 회복 · ` + (sk.target === 'all' ? '아군 전체' : '가장 지친 아군 1명'));
  }
  if (sk.kind === 'buff') {
    if (sk.buff === 'atkUp') L.push('아군 전체 공격 증가 +32% · 3턴');
    else if (sk.buff === 'defUp') L.push('아군 전체 방어 증가 +45% · 3턴');
    else if (sk.buff === 'spdUp') L.push('아군 전체 속도 증가 +30% · 3턴');
  }
  if (sk.kind === 'debuff') {
    const nm = STATUS[sk.status].name;
    L.push(`적 전체 ${nm} · 2턴` + (sk.status === 'weak' ? ' (받는 피해 +30% · 언령·성과 중첩)' : ''));
  }
  if (sk.shieldPct) L.push(`보호막 — 최대 생명 ${Math.round(sk.shieldPct * 100)}%까지 피해 흡수 · 3턴`);
  if (sk.status && sk.kind !== 'debuff') {
    const nm = STATUS[sk.status].name, c = Math.round(sk.statusChance * 100);
    let eff = '', turns = 3;
    if (sk.status === 'atkDown') eff = '공격 -28%';
    else if (sk.status === 'defDown') eff = '방어 -25%';
    else if (sk.status === 'weak') { eff = '받는 피해 +30% (언령·성과 중첩)'; turns = 2; }
    else if (sk.status === 'poison') eff = '매 턴 최대 생명 6% 피해';
    else if (sk.status === 'freeze') { eff = '행동 불가'; turns = 2; }
    else if (sk.status === 'stun') { eff = '행동 불가'; turns = 1; }
    else if (sk.status === 'silence') eff = '스킬 사용 불가';
    L.push(`${nm} ${c >= 100 ? '' : c + '% '}· ${turns}턴 (${eff})`);
  }
  if (sk.kind === 'dmg' && sk.buff) {
    if (sk.buff === 'defUp') L.push('자신 방어 증가 +45% · 3턴');
    else if (sk.buff === 'spdUp') L.push('자신 속도 증가 +30% · 3턴');
    else if (sk.buff === 'atkUp') L.push(sk.buffAll ? '아군 전체 공격 증가 +32% · 3턴' : '자신 공격 증가 +32% · 3턴');
  }
  if (sk.kind === 'shield' && sk.buff === 'defUp') L.push('아군 전체 방어 증가 +45% · 3턴');
  if (sk.cost) L.push(`도깨비불 소모 ${sk.cost}`);
  else if (sk.key && sk.key !== 'basic') L.push(sk.cd ? `도깨비불 0 · 재사용 대기 ${sk.cd}턴` : '도깨비불 0');
  return L;
}

function statWithSouls(charId, lv) {
  const def = CHARS[charId];
  const sc = 1 + 0.13 * (lv - 1);
  let hp = def.hp * sc, atk = def.atk * sc, dfn = def.def * sc, spd = def.spd, crit = def.crit;
  const cs = state.chars[charId];
  if (cs && cs.souls) {
    cs.souls.forEach(uid => {
      if (!uid) return;
      const inst = state.souls.find(s => s.uid === uid); if (!inst) return;
      const sd = SOULS[inst.id]; if (!sd) return;
      if (sd.stat === 'atkPct') atk *= 1 + sd.val;
      if (sd.stat === 'hpPct') hp *= 1 + sd.val;
      if (sd.stat === 'defPct') dfn *= 1 + sd.val;
      if (sd.stat === 'spd') spd += sd.val;
      if (sd.crit) crit += sd.crit;
      if (sd.atkPct) atk *= 1 + sd.atkPct;
    });
  }
  return { hp: Math.round(hp), atk: Math.round(atk), def: Math.round(dfn), spd: Math.round(spd), crit: +crit.toFixed(2) };
}
function makeAllyUnit(charId, slot) {
  const def = CHARS[charId]; const cs = state.chars[charId];
  const st = statWithSouls(charId, cs.lv);
  return {
    uid: 'a' + slot, side: 'ally', charId, name: def.name, img: def.img, backImg: CHAR_BACK[charId] || null, lv: cs.lv, role: def.role, rarity: def.rarity,
    maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd, crit: st.crit, gauge: 0, statuses: [], shield: 0, dead: false,
    cds: {}, immune: [], vuln: null, boss: false, kit: def.kit, isPlayer: !!def.fixed, el: null, slotEl: null, dmgDealt: 0
  };
}
function makeEnemyUnit(ref, lv, idx) {
  const def = ENEMIES[ref];
  const sc = 1 + 0.16 * (lv - 1);
  const kit = {
    basic: SK({ name: '공격', mult: 1.0, fx: 'slash', energy: 0 }),
    skill: SK({ name: def.sk.name, mult: def.sk.mult, fx: def.sk.status === 'freeze' ? 'dark' : def.sk.status ? 'fire' : 'slash', status: def.sk.status || null, statusChance: def.sk.status ? 0.45 : 0, energy: 0 })
  };
  return {
    uid: 'e' + idx, side: 'enemy', ref, name: def.name, img: def.img, lv, role: def.boss ? '보스' : '요괴', boss: !!def.boss,
    maxHp: Math.round(def.hp * sc), hp: Math.round(def.hp * sc), atk: Math.round(def.atk * sc), def: Math.round(def.def * sc), spd: def.spd, crit: def.crit || 0.05,
    gauge: 0, statuses: [], shield: 0, dead: false, kit, el: null, slotEl: null, dmgDealt: 0,
    immune: def.immune || [], immuneLabel: def.immuneLabel || '면역', vuln: def.vuln || null, trait: def.trait || '',
    absorbed: false, enraged: false
  };
}

function startBattle(ch, st, opts) {
  opts = opts || {};
  const allies = state.party.map((id, i) => makeAllyUnit(id, i));
  const enemies = st.enemies.map((e, i) => makeEnemyUnit(e.ref, e.lv, i));
  $('#btBg').style.backgroundImage = `url("${battleBgFor(ch, st)}")`;
  $('#btStageName').textContent = `${ch.name.split(' · ')[0]} · ${st.name}`;
  B = {
    ch, st, allies, enemies, round: 1, dokko: 3, auto: false, fast: false, over: false, running: false,
    awaiting: false, awaitTarget: null, resolveAction: null, actor: null, actionOwner: null, lastTick: performance.now(), lastOrder: 0,
    turnCount: 0, started: false,
    /* v1.3.4: 도깨비불은 3/8로 시작 · 아군 5턴마다 +3 → +4 → +5 충전 · 적 클릭으로 선택한 대상 */
    allyTurns: 0, regenStep: 0, selectedTarget: null
  };
  if (partyFieldBuff) { allies.forEach(a => addStatus(a, 'defUp', 99)); partyFieldBuff = 0; }
  $('#btAllies').innerHTML = ''; $('#btEnemies').innerHTML = ''; $('#btFx').innerHTML = ''; $('#btActions').innerHTML = ''; $('#btTurnOrder').innerHTML = '';
  hideActor(); hideSkillTip(); VFX.stop();
  if (Battle3D) { Battle3D.detach(true); Battle3D.load(); }
  const aps = allySlotsFor(allies.length);
  allies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btAllies').appendChild(el); placeUnit(u, aps[i] || aps[aps.length - 1]); });
  const eps = enemySlots(enemies);
  enemies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btEnemies').appendChild(el); placeUnit(u, eps[i]); });
  B.selectedTarget = enemies.find(e => !e.dead) || null;   /* 기본 선택: 첫 번째 살아 있는 적 (발밑 붉은 링) */
  if (Battle3D && Battle3D.ready) Battle3D.attach();
  if (opts.auto != null) B.auto = !!opts.auto;
  if (opts.fast != null) B.fast = !!opts.fast;
  if (opts.speed != null) B.speed = clamp(opts.speed, 1, 3);
  refreshAllUnits();
  renderDokko(); renderRound(); renderTg(); renderTurnOrder();
  setActionOwner(allies.find(a => !a.dead) || allies[0], false);   /* v1.3.3: 우하단 스킬 메달 상시 표시(대기) */
  showScreen('battle');
  BGM.play((st.boss || ch.id === 'dungeon') ? 'boss' : 'battle');
  const begin = () => {
    if (!B) return;
    banner(st.boss ? '보스전 · ' + st.name : st.name);
    SFX.buff();
    if (!B.running) { B.running = true; B.lastTick = performance.now(); battleLoop(); }
  };
  if (STORY[st.id] && !opts.skipStory) runStory(st.id, begin); else begin();
}
function runStory(id, done) {
  const data = STORY[id]; if (!data) { done(); return; }
  const ov = $('#story'); let i = 0, closed = false;
  $('#storyBg').style.backgroundImage = `url("${data.bg}")`;
  ov.classList.remove('hidden');
  const render = () => {
    const ln = data.lines[i];
    const img = $('#storyImg'); img.src = ln.img; img.alt = ln.who;
    $('#storyName').textContent = ln.who;
    $('#storyText').textContent = ln.text;
    const p = $('#storyPortrait');
    p.className = 'story-portrait ' + (ln.side || 'ally');
    void p.offsetWidth; p.classList.add('show');
    $('#storyText').classList.remove('show'); void $('#storyText').offsetWidth; $('#storyText').classList.add('show');
    $('#storyHint').textContent = (i < data.lines.length - 1) ? '클릭하여 계속 ▸' : '클릭하여 전투 시작 ▸';
  };
  const close = () => {
    if (closed) return; closed = true;
    ov.classList.add('hidden'); ov.onclick = null; $('#storySkip').onclick = null;
    done();
  };
  render();
  ov.onclick = (e) => {
    if (e.target.closest('#storySkip')) return;
    SFX.click(); i++;
    if (i >= data.lines.length) close(); else render();
  };
  $('#storySkip').onclick = (e) => { e.stopPropagation(); SFX.click(); close(); };
}
function banner(text) {
  const b = $('#btBanner'); b.textContent = text; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function buildUnitEl(u) {
  const slot = document.createElement('div');
  slot.className = 'uslot ' + u.side + (u.boss ? ' boss' : '');
  slot.dataset.uid = u.uid;
  const isBack = u.side === 'ally' && !!u.backImg;
  const art = isBack ? u.backImg : u.img;
  const imm = (u.immune && u.immune.length) ? `<span class="u-imm" title="${u.immune.map(t => STATUS[t].name).join(', ')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="rgba(16,13,24,.94)" stroke="currentColor" stroke-width="1.6"/></svg><b>${esc(u.immuneLabel)}</b></span>` : '';
  slot.innerHTML = `
    <div class="u-ring"><svg class="ring-spin" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(255,224,144,.95)" stroke-width="3.6"/>
      <circle cx="100" cy="100" r="85" fill="none" stroke="rgba(255,188,92,.6)" stroke-width="1.8"/>
      <path d="M100 14 L126 80 L196 82 L140 124 L160 192 L100 152 L40 192 L60 124 L4 82 L74 80 Z" fill="none" stroke="#ffe2a0" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="100" cy="100" r="62" fill="none" stroke="rgba(255,216,124,.78)" stroke-width="2.2" stroke-dasharray="5 6"/>
      <circle cx="100" cy="100" r="47" fill="none" stroke="rgba(255,204,112,.5)" stroke-width="1.6"/>
    </svg></div>
    <div class="u-shadow"></div>
    <div class="u-tgt" aria-hidden="true"><i></i></div>
    <div class="unit ${u.side} ${isBack ? 'back' : 'alt'}">
      <img class="u-art" src="${art}" alt="${esc(u.name)}" draggable="false">
      <div class="u-fx"><span class="u-dome"></span><span class="u-frost"><i></i><i></i><i></i></span><span class="u-mark"></span></div>
      ${imm}
      <div class="u-buffs"></div>
      <div class="u-plate"><span class="u-snow" aria-hidden="true"><svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 1.6v20.8M2.6 6.8l18.8 10.4M21.4 6.8L2.6 17.2"/><path d="M9.4 3.6 12 5.2l2.6-1.6M9.4 20.4 12 18.8l2.6 1.6M3.6 9.6 5.9 12l-2.3 2.4M20.4 9.6 18.1 12l2.3 2.4"/></g></svg></span><div class="u-bar"><i></i></div></div>
    </div>`;
  if (u.side === 'enemy') slot.querySelector('.unit').addEventListener('click', () => onEnemyClick(u));
  u.el = slot.querySelector('.unit');
  return slot;
}
function placeUnit(u, p) {
  /* v1.3: x,y=발 위치 · h=화면상 키 — 3D 유닛은 Battle3D가 매 프레임 투영해 갱신한다 */
  const H = p.h || 190, W = p.w || 132;
  u.slotCfg = p;
  u.slotEl.style.left = p.x + 'px';
  u.slotEl.style.top = (p.y - H) + 'px';
  u.slotEl.style.width = W + 'px';
  u.slotEl.style.height = H + 'px';
  u.slotEl.style.transform = p.s ? `translateX(-50%) scale(${p.s})` : 'translateX(-50%)';
  u.slotEl.style.zIndex = u.side === 'ally' ? String(6 - (u.uid.charCodeAt(1) || 0)) : String(4);
  u.feetY = p.y;
}
function refreshUnit(u) {
  if (!u.el) return;
  const pct = clamp(u.hp / u.maxHp * 100, 0, 100);
  const bar = u.el.querySelector('.u-bar i'); if (bar) bar.style.width = pct + '%';
  const bf = u.el.querySelector('.u-buffs');
  if (bf) bf.innerHTML = u.statuses.filter(s => s.type !== 'freeze' && s.type !== 'stun').map(s => {
    /* v1.3.4: 지속 텍스트 칩 금지 — 체력바 위 작은 색상 아이콘(붉은 ▲ 긍정 / 푸른 ▼ 부정) + 우하단 남은 턴 숫자 */
    const st = STATUS[s.type];
    const bad = st.kind === 'bad' || st.kind === 'cc';
    const glyph = s.type === 'shield' ? BF_SVG.shield : (bad ? BF_SVG.down : BF_SVG.up);
    const num = s.turns < 90 ? `<i class="bf-n">${s.turns}</i>` : '';
    return `<span class="bf-ic ${bad ? 'bad' : 'good'} t-${s.type}" title="${st.name} (${s.turns}턴)">${glyph}${num}</span>`;
  }).join('');
  u.el.classList.toggle('dead', u.dead);
  u.slotEl && u.slotEl.classList.toggle('dead', u.dead);
  if (B && u.side === 'enemy' && u.dead && B.selectedTarget === u) {
    const nx = B.enemies.find(e => !e.dead) || null; B.selectedTarget = nx;
    B.enemies.forEach(e => { if (e.slotEl) e.slotEl.classList.toggle('selected', !e.dead && e === nx); });
  }
  if (u.slotEl) u.slotEl.classList.toggle('selected', !u.dead && !!B && B.selectedTarget === u);
  const has = t => u.statuses.some(s => s.type === t);
  u.el.classList.toggle('frozen', has('freeze'));
  u.el.classList.toggle('stunned', has('stun'));
  u.el.classList.toggle('mark-metsu', has('defDown') || has('weak'));
  u.el.classList.toggle('shielded', u.shield > 0 || has('shield'));
  u.el.classList.toggle('buffed', has('atkUp') || has('defUp') || has('spdUp'));
  u.el.classList.toggle('poisoned', has('poison'));
  u.el.classList.toggle('silenced', has('silence'));
}
function refreshAllUnits() { if (!B) return; [...B.allies, ...B.enemies].forEach(refreshUnit); }
/* v1.3.4 도깨비불: 아군 5턴마다 +3 → +4 → +5 충전 — 다음 충전까지 쌓인 아군 턴 비율을 가는 진행 스트립에 */
function dokkoProgress() {
  if (!B) return 0;
  return clamp(((B.allyTurns || 0) % 5) / 5 * 100, 0, 100);
}
function dokkoNextGain() {
  if (!B) return 3;
  return [3, 4, 5][Math.min(B.regenStep || 0, 2)];
}
function updateDokkoProgress() {
  const pe = document.querySelector('#btDokko .dk-prog i'); if (!pe) return;
  pe.style.width = dokkoProgress().toFixed(1) + '%';
}
/* v1.3.3 도깨비불 게이지 — 원작처럼 얇은 나무/청동 베이스 + 얕은 접시 8칸 위로 둥둥 떠다니는 유령불꽃
   · 횃불 칸: 접시 위 공중에 떠 있는 유령불꽃 SVG(바깥불꽃·심지·꼬리·잔불) + 아래쪽 청록 광휘
   · 빈 칸: 얕고 납작한 빈 접시만 (두꺼운 빈 고리 없음) */
const DK_GHOST_SVG = `<span class="dk-halo"></span><svg class="dk-ghost" viewBox="0 0 32 56" aria-hidden="true">
      <path class="gh-outer" d="M16 54.5C10.2 54.5 5.8 50.2 5.8 44.6C5.8 39.4 8.8 36 11.2 32.2C13.4 28.6 14.8 24.6 14.4 20.4C14.1 17.2 13.2 14.2 11.4 11.6C14.2 13.2 16.4 15.6 18 18.4C20 21.8 23 24.2 25.2 28C27.4 31.8 27.8 36.8 27 41.2C26 48.6 22 54.5 16 54.5Z" fill="url(#dkFlameGrad)"/>
      <path class="gh-core" d="M16 53.4C13 53.4 10.6 50.6 10.7 47C10.8 43.8 12.8 41.4 14.4 38.4C15.6 36.2 16.2 33.8 16.6 31.2C17.7 33.6 19 35.8 20.1 38.2C21.4 41 21.7 43.8 21.3 47C20.8 51 19 53.4 16 53.4Z" fill="url(#dkCoreGrad)"/>
      <path class="gh-tail" d="M11.4 12C9.2 8.4 9.6 4.2 13.6 0.8C13.9 1.1 14 1.4 14 1.7C11.8 4.4 12 7.4 15.2 9.2C13.7 9.9 12.4 10.8 11.4 12Z" fill="#c8f4ff"/>
      <circle class="gh-ember" cx="19.5" cy="4" r="1.25" fill="#eafcff"/>
    </svg>`;
function renderDokko() {
  const box = $('#btDokko'); if (!box) return;
  let socks = '';
  for (let i = 0; i < 8; i++) {
    const on = i < B.dokko;
    socks += `<span class="dk-sock${on ? ' on' : ''}" style="--i:${i}">${on ? DK_GHOST_SVG : ''}</span>`;
  }
  const gain = dokkoNextGain();
  box.innerHTML = `<svg class="dk-defs" width="0" height="0" aria-hidden="true"><defs>
      <linearGradient id="dkFlameGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8fbff"/><stop offset=".32" stop-color="#8fe9ff"/><stop offset=".68" stop-color="#43b8f6"/><stop offset="1" stop-color="#2a7fe0" stop-opacity=".25"/></linearGradient>
      <linearGradient id="dkCoreGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f4fdff" stop-opacity=".95"/><stop offset=".42" stop-color="#bff4ff" stop-opacity=".72"/><stop offset="1" stop-color="#8fe8ff" stop-opacity="0"/></linearGradient>
    </defs></svg>
    <span class="dk-frac"><b>${B.dokko}</b><small>/8</small></span>
    <div class="dk-mid">
      <div class="dk-socks">${socks}</div>
      <div class="dk-prog"><i style="width:${dokkoProgress().toFixed(1)}%"></i></div>
    </div>
    <span class="dk-next" title="아군 5턴마다 도깨비불 +${gain}"><svg class="dk-next-flame" viewBox="0 0 32 56" aria-hidden="true">
      <path class="nd-outer" d="M16 54.5C10.2 54.5 5.8 50.2 5.8 44.6C5.8 39.4 8.8 36 11.2 32.2C13.4 28.6 14.8 24.6 14.4 20.4C14.1 17.2 13.2 14.2 11.4 11.6C14.2 13.2 16.4 15.6 18 18.4C20 21.8 23 24.2 25.2 28C27.4 31.8 27.8 36.8 27 41.2C26 48.6 22 54.5 16 54.5Z" fill="url(#dkFlameGrad)"/>
      <path class="nd-core" d="M16 53.4C13 53.4 10.6 50.6 10.7 47C10.8 43.8 12.8 41.4 14.4 38.4C15.6 36.2 16.2 33.8 16.6 31.2C17.7 33.6 19 35.8 20.1 38.2C21.4 41 21.7 43.8 21.3 47C20.8 51 19 53.4 16 53.4Z" fill="url(#dkCoreGrad)"/>
    </svg><b>+${gain}</b></span>`;
  refreshActionAffordability();
}
function renderRound() { $('#btRound').textContent = '턴 ' + B.round; }
function renderTg() {
  const a = $('#tgAuto'), s = $('#tgSpeed');
  a.textContent = B.auto ? '자동' : '수동';
  a.classList.toggle('on', !B.auto);
  const sp = B.speed || (B.fast ? 2 : 1);
  s.textContent = '×' + sp;
  s.classList.toggle('on', sp > 1);
  s.classList.toggle('sp3', sp >= 3);
  s.dataset.speed = String(sp);
  s.setAttribute('aria-label', '전투 속도 ×' + sp);
}
function renderTurnOrder() {
  /* v1.3.4: 우측 세로 ATB 트랙 — 각 유닛 아이콘을 u.gauge(0→100)에 1:1로 매핑해 절대 위치(top:g%)
     · 빠른/비슷한 속도의 유닛은 서로 바짝 붙거나 살짝 겹치고, 느린 유닛은 위에 한참 처져 있다
     · 궤도(레일) 위를 실시간으로 미끄러져 내려와 바닥의 턴 도래 지점에서 행동 */
  const box = $('#btTurnOrder'); if (!box || !B) return;
  if (!box.querySelector('.atb-rail')) box.innerHTML = '<i class="atb-rail"></i><i class="atb-cap"></i>';
  const all = [...B.allies, ...B.enemies];
  const list = all.filter(u => !u.dead).sort((a, b) => (b.gauge + (b === B.actor ? 200 : 0)) - (a.gauge + (a === B.actor ? 200 : 0)));
  const seen = {};
  list.forEach((u, i) => {
    seen[u.uid] = 1;
    let el = box.querySelector('.to-item[data-uid="' + u.uid + '"]');
    if (!el) {
      el = document.createElement('div');
      el.dataset.uid = u.uid; el.title = u.name;
      const ord = all.indexOf(u);
      el.style.setProperty('--o', ([-15, -5, 5, 15][ord % 4]) + 'px');   /* 고정 가로 오프셋으로 겹쳐도 얼굴이 읽히게 */
      el.innerHTML = `<img src="${u.img}" alt="" draggable="false">`;
      box.appendChild(el);
    }
    const g = clamp(u.gauge || 0, 0, 100);
    el.className = 'to-item ' + u.side + (u === B.actor ? ' cur' : '') + (u.boss ? ' boss' : '') + (g >= 99.5 ? ' ready' : '') + (u === B.selectedTarget ? ' selected' : '');
    el.style.setProperty('--g', g.toFixed(1));
    el.style.top = g.toFixed(1) + '%';
    el.style.zIndex = String(10 + Math.round(g));
  });
  [...box.querySelectorAll('.to-item')].forEach(el => { if (!seen[el.dataset.uid]) el.remove(); });
}
$('#tgAuto').addEventListener('click', () => {
  if (!B) return; SFX.click(); B.auto = !B.auto; renderTg();
  if (B.auto && B.awaiting && B.resolveAction) {
    const u = B.currentActor; const sk = allyAI(u); const tg = pickTargetForAI(u, sk);
    clearTargeting(); setActionsBusy(); hideSkillTip();
    const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; r({ sk, target: tg });
  }
});
$('#tgSpeed').addEventListener('click', () => {
  if (!B) return; SFX.click();
  const cur = B.speed || (B.fast ? 2 : 1);
  const next = cur >= 3 ? 1 : cur + 1;   /* ×1 → ×2 → ×3 → ×1 순환 (v1.9) */
  B.speed = next; B.fast = next > 1; renderTg();
});
/* ===== v1.3.1 전투 상단 아이콘 메뉴(↩ · 음양료 · 채팅) ===== */
function resumeBattleFromMenu() {
  closeOverlay('btMenuModal');
  if (B) B.paused = false;
}
function battleExitToExplore() {
  if (!B) return;
  B.over = true; B.running = false; B.paused = false;
  const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; if (r) r({ abort: true });
  $('#btActions').innerHTML = ''; hideActor(); hideSkillTip(); $('#story').classList.add('hidden');
  closeOverlay('btMenuModal'); closeOverlay('btFriendsModal'); closeOverlay('btChatModal');
  showScreen('explore'); renderExplore();
}
async function restartBattleFromMenu() {
  const old = B; if (!old) return;
  const ch = old.ch, st = old.st, auto = old.auto, fast = old.fast, speed = old.speed;
  old.over = true; old.running = false; old.paused = false;
  const r = old.resolveAction; old.resolveAction = null; old.awaiting = false; if (r) r({ abort: true });
  closeOverlay('btMenuModal'); $('#btActions').innerHTML = ''; hideActor(); hideSkillTip(); VFX.stop();
  if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요!'); B = null; showScreen('explore'); renderExplore(); return; }
  toast('전투를 처음부터 다시 시작합니다…', 1200);
  /* 진행 중인 턴 코루틴이 끝날 때까지 잠시 기다렸다가(최대 4초) 새 전투를 연다 */
  const t0 = performance.now();
  while (B === old && (old.turnBusy || old.awaiting) && performance.now() - t0 < 4000) await new Promise(res => setTimeout(res, 90));
  await new Promise(res => setTimeout(res, 60));
  B = null;
  state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
  startBattle(ch, st, { skipStory: true, auto, fast, speed });
}
function openBattleMenu() {
  if (!B) return;
  SFX.click(); B.paused = true;
  const sub = $('#btMenuSub'); if (sub) sub.textContent = B.ch.name.split(' · ')[0] + ' · ' + B.st.name;
  const body = $('#btMenuBody');
  body.innerHTML = `
    <div class="btm-grid">
      <button class="btm-btn primary" id="btmResume"><i>▶</i><b>계속하기</b><small>전투로 돌아갑니다</small></button>
      <button class="btm-btn" id="btmRetry"><i>↺</i><b>다시하기</b><small>이 무대를 처음부터</small></button>
      <button class="btm-btn" id="btmSet"><i>⚙</i><b>설정</b><small>사운드 · 화면 흔들림</small></button>
      <button class="btm-btn danger" id="btmExit"><i>⏻</i><b>퇴장</b><small>마을로 돌아갑니다</small></button>
    </div>
    <div class="btm-set hidden" id="btmSetBox">
      <div class="st-row"><div class="grow">사운드<small>마을·전투 배경음과 스킬 보이스</small></div><button class="sw ${state.sound ? 'on' : ''}" id="btmSwSound">${state.sound ? 'ON' : 'OFF'}</button></div>
      <div class="st-row" style="border:none"><div class="grow">화면 흔들림<small>치명타·필살 명중 시 화면이 살짝 흔들립니다</small></div><button class="sw ${state.shake ? 'on' : ''}" id="btmSwShake">${state.shake ? 'ON' : 'OFF'}</button></div>
    </div>`;
  openOverlay('btMenuModal');
  $('#btmResume').addEventListener('click', () => { SFX.click(); resumeBattleFromMenu(); });
  $('#btmRetry').addEventListener('click', () => { SFX.click(); restartBattleFromMenu(); });
  $('#btmSet').addEventListener('click', () => { SFX.click(); $('#btmSetBox').classList.toggle('hidden'); });
  $('#btmExit').addEventListener('click', () => { SFX.click(); battleExitToExplore(); });
  $('#btmSwSound').addEventListener('click', () => {
    state.sound = !state.sound; updateRes(); save();
    if (state.sound) { BGM.unlock(); BGM.resume(); } else { BGM.pauseAll(); stopVoices(); }
    const b = $('#btmSwSound'); b.textContent = state.sound ? 'ON' : 'OFF'; b.classList.toggle('on', state.sound);
  });
  $('#btmSwShake').addEventListener('click', () => {
    state.shake = !state.shake; vib(10); save();
    const b = $('#btmSwShake'); b.textContent = state.shake ? 'ON' : 'OFF'; b.classList.toggle('on', state.shake);
  });
}
function openBattleFriends() {
  if (!B) return;
  SFX.click(); B.paused = true;
  const allies = B.allies.filter(u => u.side === 'ally');
  const fr = Object.keys(state.friends || {});
  const guild = state.guild || { lv: 1, exp: 0 };
  $('#btFriendsBody').innerHTML = `
    <div class="btm-sec-t">함께 싸우는 식신</div>
    <div class="btm-people">${allies.map(u => `<div class="btm-person"><img src="${u.img}" alt=""><div><b>${esc(u.name)}</b><small>${esc(u.role)} · Lv.${u.lv}</small></div><span class="btm-hp">${Math.max(0, Math.round(u.hp))} / ${u.maxHp}</span></div>`).join('')}</div>
    <div class="btm-sec-t">음양료</div>
    <div class="btm-guild"><div><b>달빛 서원</b><small>음양료 Lv.${guild.lv || 1} · 기여 ${fmt(guild.exp || 0)}</small></div><span class="btm-tag">${fr.length ? '친구 ' + fr.length + '명' : '함께 걷는 이 없음'}</span></div>
    <div class="btm-note">친구·음양료 연동은 온라인 서버가 열리면 이어집니다. 지금은 이 기록에 남은 식신과 친구만 보여 줍니다.</div>`;
  openOverlay('btFriendsModal');
}
function openBattleChat() {
  if (!B) return;
  SFX.click(); B.paused = true;
  const msgs = [
    { who: '달빛 전서', role: '서원', txt: `「${B.st.name}」의 기운이 아직 마른 하늘에 남아 있다.` },
    { who: '설녀', role: '식신', txt: '발밑이 얼어붙어도 발걸음은 늦추지 않을게요.' },
    { who: '나', role: '백귀술사', txt: '한 줄기 달빛 아래, 모두 무사히 돌아오자.', me: true }
  ];
  const renderMsgs = () => `<div class="btm-chat">${msgs.map(m => `<div class="btm-msg ${m.me ? 'me' : ''}"><span class="btm-msg-who">${esc(m.who)}<small>${esc(m.role)}</small></span><p>${esc(m.txt)}</p></div>`).join('')}</div>`;
  $('#btChatBody').innerHTML = `<div id="btmChatList">${renderMsgs()}</div>
    <div class="btm-chat-input"><input id="btmChatInput" class="tt-input" maxlength="60" placeholder="한 줄 남겨 보기 (로컬 미리보기)" /><button class="btm-send" id="btmChatSend">전송</button></div>
    <div class="btm-note">오프라인 미리보기 — 다른 사람과의 월드 채팅은 추후 온라인 서버에서 열립니다.</div>`;
  const send = () => {
    const inp = $('#btmChatInput'); const t = (inp.value || '').trim();
    if (!t) { inp.focus(); return; }
    msgs.push({ who: state.name || '나', role: '백귀술사', txt: t.slice(0, 60), me: true });
    inp.value = ''; $('#btmChatList').innerHTML = renderMsgs();
    const l = $('#btmChatList .btm-chat'); if (l) l.scrollTop = l.scrollHeight;
  };
  $('#btmChatSend').addEventListener('click', send);
  $('#btmChatInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  openOverlay('btChatModal');
  const cl = $('#btmChatList .btm-chat'); if (cl) cl.scrollTop = cl.scrollHeight;
}
$('#btnBattleMenu').addEventListener('click', openBattleMenu);
$('#btnBattleFriends').addEventListener('click', openBattleFriends);
$('#btnBattleChat').addEventListener('click', openBattleChat);
$('#btMenuModal').addEventListener('click', e => { if (e.target.id === 'btMenuModal' || e.target.closest('.panel-close')) resumeBattleFromMenu(); });
['btFriendsModal', 'btChatModal'].forEach(id => { const el = $('#' + id); if (el) el.addEventListener('click', e => { if (e.target.id === id || e.target.closest('.panel-close')) { closeOverlay(id); if (B) B.paused = false; } }); });

function aliveOf(side) { return (side === 'ally' ? B.allies : B.enemies).filter(u => !u.dead); }
function hasStatus(u, t) { return u.statuses.some(s => s.type === t); }
function addStatus(u, type, turns, val) {
  const ex = u.statuses.find(s => s.type === type);
  const isNew = !ex;
  if (type === 'shield') {
    const amt = val || Math.round(u.maxHp * 0.18);
    if (ex) { ex.turns = Math.max(ex.turns, turns); ex.val = Math.max(ex.val, amt); } else u.statuses.push({ type, turns, val: amt });
    u.shield = u.statuses.find(s => s.type === 'shield').val;
  } else if (ex) ex.turns = Math.max(ex.turns, turns); else u.statuses.push({ type, turns });
  refreshUnit(u);
  /* v1.3.4: 버프/디버프가 '새로' 걸릴 때만 이름을 한 번 띄뜬다 (공격력 증가 · 받는 피해 증가 · 방어력 감소 …) —
     지속 중에는 체력바 위 미니 아이콘(▲/▼ + 남은 턴)만 보인다 */
  if (isNew && turns < 90 && u.el) {
    const st = STATUS[type];
    popText(u, st.name, (st.kind === 'bad' || st.kind === 'cc') ? 'debuff' : 'buff');
  }
}
function removeStatus(u, type) {
  u.statuses = u.statuses.filter(s => s.type !== type);
  if (type === 'shield') u.shield = 0;
  refreshUnit(u);
}
function tryStatus(src, t, type, chance, turnsOv) {
  if (t.dead || !type) return;
  if ((t.immune || []).includes(type)) {
    popText(t, (type === 'defDown' && t.immuneLabel === '방어 저항') ? '저항' : '면역', 'immune');
    return;
  }
  if (Math.random() >= chance) return;
  const turns = turnsOv || (type === 'freeze' ? 2 : (type === 'stun' ? 1 : 3));
  addStatus(t, type, turns);   /* 플로팅 이름 팝업은 addStatus가 한 번만 띄운다 */
}

function unitPos(u) {
  const r = u.el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const sc = sr.width / 1280;
  return { x: (r.left + r.width / 2 - sr.left) / sc, y: (r.top + r.height * 0.42 - sr.top) / sc };
}
/* 발 위치(화면 px) — 바닥 진법·배치 판정용 */
function unitFeetPos(u) {
  const r = u.el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const sc = sr.width / 1280;
  return { x: (r.left + r.width / 2 - sr.left) / sc, y: (r.bottom - sr.top) / sc };
}
function spawnFx(kind, target, big) {
  const p = unitPos(target); const fx = $('#btFx');
  let cls = 'fx-slash';
  if (kind === 'fire') cls = 'fx-slash fire';
  else if (kind === 'dark' || kind === 'ice') cls = 'fx-slash dark';
  else if (kind === 'pillar' || kind === 'heal') cls = 'fx-pillar' + (kind === 'heal' ? ' warm' : '');
  else if (kind === 'lightning') cls = 'fx-slash dark';
  else if (kind === 'ring') cls = 'fx-ring';
  if (kind === 'ring') { const e = document.createElement('div'); e.className = cls; e.style.left = '640px'; e.style.top = '420px'; fx.appendChild(e); setTimeout(() => e.remove(), 650); return; }
  const e = document.createElement('div'); e.className = cls;
  e.style.left = p.x + 'px'; e.style.top = kind === 'pillar' || kind === 'heal' ? (p.y - 40) + 'px' : p.y + 'px';
  if (kind === 'pillar' || kind === 'heal') e.style.height = (big ? 620 : 460) + 'px';
  fx.appendChild(e); setTimeout(() => e.remove(), 650);
  if (kind === 'lightning') {
    for (let i = 0; i < 3; i++) {
      const b = document.createElement('div'); b.className = 'fx-bolt';
      b.style.left = (p.x + rnd(-50, 50)) + 'px'; b.style.top = (p.y - 240) + 'px'; b.style.animationDelay = (i * 0.06) + 's';
      fx.appendChild(b); setTimeout(() => b.remove(), 500);
    }
  }
}
let shakeLock = false;
function shakeStage() {
  if (!state || !state.shake) return;          /* 설정 > 화면 흔들림 ON 일 때만 */
  if (shakeLock) return; shakeLock = true;
  stage.classList.add('shake'); setTimeout(() => { stage.classList.remove('shake'); shakeLock = false; }, 320);
}
function flashStage() { stage.classList.add('flash'); setTimeout(() => stage.classList.remove('flash'), 340); }
function hitStop(ms = 70) { return new Promise(r => setTimeout(r, ms)); }
function popText(u, txt, cls = '') {
  if (!u.el) return;
  const d = document.createElement('div'); d.className = 'dmg-pop ' + cls; d.innerHTML = txt;
  (u.slotEl || u.el).appendChild(d); setTimeout(() => d.remove(), 1500);   /* 1.4초 떠오름 */
}
/* 피격: 히트 번쩍임 + 밀림(knockback) — 3D 유닛은 Battle3D가 몸으로 반응 */
function hitImpact(t, crit) {
  if (!t.el) return;
  if (Battle3D) Battle3D.hitReact(t, crit);
  if (Battle3D && Battle3D.actorOf(t)) return;   /* 3D 모델은 히트 플래시·밀림을 3D로 표현 */
  t.el.classList.add('hitflash'); setTimeout(() => t.el.classList.remove('hitflash'), 140);
  t.el.classList.add('kb'); if (crit) t.el.classList.add('kb-strong');
  setTimeout(() => t.el.classList.remove('kb', 'kb-strong'), 360);
}
/* KO: 기울며 쓰러짐(0.5s) → 먹빛 연기로 흩어짐(0.6s) → 사라짐 */
function startKO(t) {
  if (t.dead) return;
  t.dead = true;
  if (t.el) { t.el.classList.remove('targetable'); t.el.classList.add('dying'); }
  if (t.slotEl) t.slotEl.classList.remove('turn');
  const p = unitPos(t);
  if (Battle3D) Battle3D.kill(t);
  setTimeout(() => { if (!t.el) return; t.el.classList.add('dissolve'); VFX.koSmoke(p.x, p.y - 30); }, 500);
  setTimeout(() => { if (t.el) { t.el.classList.remove('dying', 'dissolve'); t.el.classList.add('gone'); } }, 1160);
}

async function battleLoop() {
  const myB = B;
  B.lastTick = performance.now();
  while (B === myB && !B.over) {
    if (B.paused) { B.lastTick = performance.now(); await sleep(60); continue; }
    const now = performance.now();
    let dt = Math.min(80, now - B.lastTick); B.lastTick = now;
    if (!B.turnBusy) {
      [...B.allies, ...B.enemies].forEach(u => {
        if (u.dead) return;
        let sp = u.spd; if (hasStatus(u, 'spdUp')) sp *= 1.3;
        u.gauge = Math.min(100, u.gauge + sp * 0.00078 * dt * SPEED());
      });
      /* 행동게이지는 우측 세로 턴 순서 바에서만 표시 (캐릭터 밑 중복 게이지 제거) */
      if (now - B.lastOrder > 150) { B.lastOrder = now; renderTurnOrder(); updateDokkoProgress(); }
      const ready = [...B.allies, ...B.enemies].filter(u => !u.dead && u.gauge >= 100);
      if (ready.length) {
        ready.sort((a, b) => b.gauge - a.gauge || b.spd - a.spd);
        const u = ready[0];
        B.turnBusy = true;
        try { await takeTurn(u); } catch (e) { console.error('turn error', e); }
        B.turnBusy = false;
        if (B) { B.lastTick = performance.now(); if (!B.over) checkEnd(); }
      }
    }
    await sleep(36);
  }
}
function checkEnd() {
  if (!B || B.over) return false;
  if (!aliveOf('enemy').length) { endBattle('win'); return true; }
  if (!aliveOf('ally').length) { endBattle('lose'); return true; }
  return false;
}

async function takeTurn(u) {
  if (B.over) return;
  B.turnCount++;
  B.actor = u; u.el.classList.add('active'); if (u.side === 'ally') u.slotEl.classList.add('turn');
  if (u.side === 'ally') showActor(u);
  renderTurnOrder();
  if (hasStatus(u, 'poison')) {
    let d = Math.max(10, Math.round(u.maxHp * 0.06));
    if (u.vuln && u.vuln.poison) d = Math.round(d * u.vuln.poison);
    u.hp = Math.max(0, u.hp - d); popText(u, '독 ' + d, 'dot'); refreshUnit(u);
    if (u.hp <= 0) { startKO(u); await sl(720); if (u.side === 'ally') hideActor(); return endTurn(u); }
  }
  if (hasStatus(u, 'stun')) {
    popText(u, '기절', 'status'); removeStatus(u, 'stun');
    await sl(620);
    if (u.side === 'ally') hideActor();
    u.el.classList.remove('active'); u.slotEl.classList.remove('turn');
    return endTurn(u);
  }
  if (hasStatus(u, 'freeze')) {
    popText(u, '빙결', 'status'); removeStatus(u, 'freeze');
    await sl(650);
    if (u.side === 'ally') hideActor();
    u.el.classList.remove('active'); u.slotEl.classList.remove('turn');
    return endTurn(u);
  }
  if (u.side === 'ally') {
    if (B.auto) {
      const sk = allyAI(u); const tg = pickTargetForAI(u, sk);
      await performAction(u, sk, tg);
    } else {
      const choice = await waitPlayerAction(u);
      if (!choice || choice.abort || B.over) return;
      if (!choice.sk) { const sk2 = allyAI(u); await performAction(u, sk2, pickTargetForAI(u, sk2)); }
      else await performAction(u, choice.sk, choice.target);
    }
  } else {
    const sk = enemyAI(u); const tg = pickTargetForAI(u, sk);
    await performAction(u, sk, tg);
  }
  if (B.over) return;
  if (checkEnd()) return;
  if (u.side === 'ally') hideActor();
  u.el.classList.remove('active'); u.slotEl.classList.remove('turn');
  endTurn(u);
  renderTurnOrder();
  await sl(260);   /* 차분한 턴 호흡 */
}
function endTurn(u) {
  if (!u) return;
  u.gauge = 0;
  u.statuses.forEach(s => { if (s.turns < 90) s.turns--; });
  u.statuses = u.statuses.filter(s => s.turns > 0);
  if (!u.statuses.some(s => s.type === 'shield')) u.shield = 0;
  if (u.side === 'ally' && u.cds) { for (const k in u.cds) if (u.cds[k] > 0 && k !== u.cdFresh) u.cds[k]--; u.cdFresh = null; }
  let regenGain = 0;
  /* v1.3.4: 아군 턴이 5번 돌 때마다 도깨비불 +3 → +4 → +5 (최대 +5) */
  if (u.side === 'ally' && B) {
    B.allyTurns = (B.allyTurns || 0) + 1;
    if (B.allyTurns % 5 === 0) {
      regenGain = dokkoNextGain();
      B.dokko = Math.min(8, B.dokko + regenGain);
      B.regenStep = Math.min(2, (B.regenStep || 0) + 1);
    }
  }
  refreshUnit(u);
  if (B) { renderDokko(); renderTurnOrder(); }
  if (regenGain) {
    const box = $('#btDokko');
    if (box) { const f = document.createElement('span'); f.className = 'dk-gain-pop'; f.textContent = '+' + regenGain; box.appendChild(f); setTimeout(() => f.remove(), 1100); }
  }
}
/* v1.3.3: 전투 중 2D 초상화 제거 — showActor 는 우하단 스킬 메달의 주인만 바꾼다(흐린 대기 상태) */
function showActor(u) { setActionOwner(u, false); }
function hideActor() { setActionsBusy(); }

/* ---- v1.3.4 선택 대상 / 스킬 사용 가능 판정 (도깨비불 + 재사용 대기) ---- */
function skillCdLeft(u, sk) { return (sk && sk.cd && u && u.cds) ? (u.cds[sk.key] || 0) : 0; }
function isSpecialSkill(sk) { return !!(sk && sk.key && sk.key !== 'basic'); }
function skillBlocked(u, sk) {
  if (!sk) return true;
  if (hasStatus(u, 'silence') && isSpecialSkill(sk)) return true;
  if ((sk.cost || 0) > 0 && B && B.dokko < sk.cost) return true;
  if (skillCdLeft(u, sk) > 0) return true;
  return false;
}
function setSelectedTarget(u, silent) {
  if (!B) return;
  if (u && u.dead) u = null;
  B.selectedTarget = u;
  [...B.allies, ...B.enemies].forEach(x => {
    if (x.slotEl) x.slotEl.classList.toggle('selected', !x.dead && x === u);
    const ti = $$('#btTurnOrder .to-item[data-uid="' + x.uid + '"]')[0];
    if (ti) ti.classList.toggle('selected', !x.dead && x === u);
  });
  if (!silent) refreshActionAffordability();
}
function currentTarget(u) {
  if (!B) return null;
  const foes = aliveOf(u && u.side === 'enemy' ? 'ally' : 'enemy');
  if (!foes.length) return null;
  if (!u || u.side === 'ally') {
    const sel = B.selectedTarget;
    if (sel && !sel.dead && foes.includes(sel)) return sel;
  }
  return foes.slice().sort((a, b) => a.hp - b.hp)[0];
}

/* ---- player action UI : 원형 스킬 메달 + 길게 누르기/호버 설명 ---- */
function waitPlayerAction(u) {
  return new Promise(resolve => {
    B.awaiting = true; B.resolveAction = resolve; B.currentActor = u;
    setActionOwner(u, true);
  });
}
function clearTargeting() {
  if (!B) return;
  B.awaitTarget = null;
  $$('#btEnemies .unit').forEach(el => el.classList.remove('targetable'));
  $$('#btActions .medal').forEach(b => b.classList.remove('picked'));
}
function onEnemyClick(u) {
  if (!B || !u || u.dead || B.over) return;
  if (B.awaitTarget) {
    /* 대상 지정 모드: 클릭한 적으로 즉시 확정 */
    B.selectedTarget = u;
    const { sk } = B.awaitTarget;
    clearTargeting(); hideSkillTip();
    const r = B.resolveAction; B.resolveAction = null; B.awaiting = false;
    setActionsBusy();
    r({ sk, target: u });
    return;
  }
  if (B.paused) return;
  /* 평상시에도 적을 누르면 대상으로 선택된다 (발밑 붉은 과녁 링) */
  SFX.click(); vib(8);
  setSelectedTarget(u);
}
/* =====================================================================
   v1.3.4 스킬 문장(엠블럼) — AI풍 그림 아이콘 대신, 뜻이 또렷한 동양풍 먹선 SVG
   ===================================================================== */
function skillEmblemSvg(charId, key, sk) {
  const A = (inner) => `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;
  /* 세이메이: 부적 · 주홍 오망성 봉인(멸) · 금빛 해/별(성) · 육각 결계 방패(수) */
  if (charId === 'sira') {
    if (key === 'basic') return A(`<g transform="rotate(-14 32 32)">
      <rect x="21" y="9" width="22" height="46" rx="2.5" fill="#f3e2b4" stroke="#e7c273" stroke-width="2.4"/>
      <rect x="25" y="14" width="14" height="36" rx="1.5" fill="none" stroke="#b3262c" stroke-width="2"/>
      <path d="M32 17v13M27 23h10M28.5 30h7M32 33v14M28 37.5c2.6 2.4 5.4 2.4 8 0M28 42c2.6 2.4 5.4 2.4 8 0" fill="none" stroke="#b3262c" stroke-width="2.4" stroke-linecap="round"/>
    </g>`);
    if (key === 'skill') return A(`
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="#e0523e" stroke-width="2.8"/>
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="#e9b873" stroke-width="1.3" opacity=".85"/>
      <path d="M32 14.5l4.9 14.2 15 .6-11.9 9.2 4.4 14.4L32 44.2 19.6 52.9l4.4-14.4L12.1 29.3l15-.6z" fill="rgba(224,82,62,.22)" stroke="#ff6b52" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="32" cy="32" r="3.4" fill="#ffd88a"/>
    `);
    if (key === 'skill2') return A(`
      <circle cx="32" cy="32" r="9.5" fill="#f2c65a"/>
      <circle cx="32" cy="32" r="9.5" fill="none" stroke="#a8702a" stroke-width="2"/>
      <g stroke="#f6d47e" stroke-width="2.8" stroke-linecap="round">
        <path d="M32 10v6M32 48v6M10 32h6M48 32h6M16.5 16.5l4.2 4.2M43.3 43.3l4.2 4.2M47.5 16.5l-4.2 4.2M20.7 43.3l-4.2 4.2"/>
        <path d="M32 17.5v3.4M32 43v3.4M17.5 32h3.4M43 32h3.4" opacity=".7"/>
      </g>
      <path d="M32 27.4l1.7 3.9 4 .4-3 2.7.9 4.1-3.6-2.2-3.6 2.2.9-4.1-3-2.7 4-.4z" fill="#fff4cf"/>
    `);
    return A(`
      <path d="M32 9.5l19 10.6v21.8L32 52.5 13 41.9V20.1z" fill="rgba(150,200,255,.14)" stroke="#cfe3ff" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M32 17.5l12.4 7v15.4L32 47 19.6 39.9V24.5z" fill="none" stroke="#9fc6f2" stroke-width="1.6" opacity=".9"/>
      <path d="M32 24.5c4.4 2 7 4 7 8 0 4.6-3 7.3-7 9.3-4-2-7-4.7-7-9.3 0-4 2.6-6 7-8z" fill="rgba(207,227,255,.28)" stroke="#f2f7ff" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M32 27v11" stroke="#f2f7ff" stroke-width="1.8" stroke-linecap="round"/>
    `);
  }
  /* 설녀: 고드름 하나(평타) · 소용돌이 치는 서리 바람(빙갑술) · 여섯 갈래 눈꽃(눈보라) */
  if (charId === 'yukino') {
    if (key === 'basic') return A(`
      <path d="M32 6.5L41 23l-4.6 26.5L32 57.5l-4.4-8L23 23z" fill="rgba(214,240,255,.32)" stroke="#d9f1ff" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M32 8v47" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity=".92"/>
      <path d="M32 23l-4.4 6M32 23l4.4 6M32 34l-3.2 4.4" stroke="#a9d8f5" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
      <path d="M14 15l2.4 4.8L21 22l-4.6 2.2L14 29l-2.4-4.8L7 22l4.6-2.2z" fill="#eaf8ff" opacity=".9"/>
      <path d="M50 42l1.8 3.6 3.6 1.6-3.6 1.8L50 52.6l-1.8-3.6-3.6-1.8 3.6-1.6z" fill="#eaf8ff" opacity=".85"/>
    `);
    if (key === 'skill') return A(`
      <path d="M32 32c6-1 9.6-5.4 9-10.8-5.5-1.2-10.2 1.4-11.8 5.8" fill="none" stroke="#cfeaff" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M32 32c1 6 5.6 9.4 11 8.6 1-5.6-1.8-10.2-6.2-11.6" fill="none" stroke="#9fd2f2" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M32 32c-6 .8-9.8 5.2-9.4 10.6 5.6 1.4 10.4-1 12-5.4" fill="none" stroke="#cfeaff" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M32 32c-1.2-6-5.8-9.6-11.2-8.8-1.2 5.6 1.6 10.2 6 11.8" fill="none" stroke="#9fd2f2" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="3.2" fill="#f4fcff"/>
    `);
    return A(`
      <g stroke="#dcf2ff" stroke-width="2.8" stroke-linecap="round" fill="none">
        <path d="M32 7v50M10.3 19.5l43.4 25M53.7 19.5L10.3 44.5"/>
        <path d="M26 12l6 5 6-5M26 52l6-5 6 5M13.5 24l7.6-.8-1 7.6M50.5 40l-7.6.8 1-7.6M50.5 24l-7.6-.8 1 7.6M13.5 40l7.6.8-1-7.6"/>
      </g>
      <circle cx="32" cy="32" r="3.6" fill="#ffffff"/>
    `);
  }
  /* 그 외 식신: 스킬 성격에 따른 기본 문장 */
  const fx = sk && sk.fx;
  if (sk && sk.kind === 'heal') return A(`<path d="M32 10c10 10 14 17 14 24a14 14 0 0 1-28 0c0-7 4-14 14-24z" fill="rgba(160,240,200,.28)" stroke="#9fe6c0" stroke-width="2.6"/><path d="M32 26v18M23 35h18" stroke="#eafff4" stroke-width="2.6" stroke-linecap="round"/>`);
  if (sk && (sk.kind === 'buff' || sk.kind === 'shield')) return A(`<circle cx="32" cy="32" r="20" fill="none" stroke="#f6d47e" stroke-width="2.8"/><path d="M32 14l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="rgba(246,212,126,.26)" stroke="#ffe6a6" stroke-width="2.2" stroke-linejoin="round"/>`);
  if (fx === 'fire' || fx === 'lightning') return A(`<path d="M34 6l-14 28h10l-4 24 18-30H34l6-22z" fill="rgba(255,190,110,.32)" stroke="#ffc978" stroke-width="2.6" stroke-linejoin="round"/>`);
  if (fx === 'dark') return A(`<path d="M40 10a22 22 0 1 0 12 32A18 18 0 0 1 40 10z" fill="rgba(190,150,255,.3)" stroke="#cfb0ff" stroke-width="2.6" stroke-linejoin="round"/>`);
  if (fx === 'wind' || fx === 'ring') return A(`<path d="M10 26h28a7 7 0 1 0-7-7M10 36h38a7 7 0 1 1-7 7M16 46h16a6 6 0 1 1-6 6" fill="none" stroke="#a8f0cc" stroke-width="2.8" stroke-linecap="round"/>`);
  return A(`<path d="M12 48L44 12l8 8-32 36-12 2z" fill="rgba(255,228,180,.26)" stroke="#ffe2b0" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 42l8 8" stroke="#ffe2b0" stroke-width="2.2" stroke-linecap="round"/>`);
}

function showSkillTip(u, key, sk, pinned) {
  const tip = $('#btTip'); if (!tip) return;
  const silenced = hasStatus(u, 'silence'), special = isSpecialSkill(sk), cd = skillCdLeft(u, sk);
  let foot = '눌러서 사용';
  if (cd > 0) foot = `재사용 대기 중 — ${cd}턴 후 다시 사용`;
  else if (silenced && special) foot = '침묵 중 — 스킬을 쓸 수 없음';
  else if (B.dokko < sk.cost) foot = '도깨비불이 부족함';
  else if (special && sk.target === 'one') foot = '눌러서 사용 · 적을 누르면 대상 선택';
  tip.innerHTML = `<h4>${esc(sk.name)} <span class="tip-owner">${esc(u.name)} · ${MEDAL_INFO[key].label}</span></h4>
    <div class="tip-tags">${skillTags(sk).map(t => `<span class="tip-tag">${t}</span>`).join('')}</div>
    ${skillDetailLines(sk).map(l => `<div class="tip-line">${esc(l)}</div>`).join('')}
    <div class="tip-foot">${foot}</div>`;
  tip.classList.add('show'); tip.dataset.pinned = pinned ? '1' : '0';
}
function hideSkillTip() { const tip = $('#btTip'); if (tip) { tip.classList.remove('show'); tip.dataset.pinned = '0'; } }

function renderActionButtons(u, live) {
  const acts = $('#btActions');
  const mk = (key, sk) => {
    const cd = skillCdLeft(u, sk);
    const dis = skillBlocked(u, sk);
    const acc = FX_ACCENT[sk.fx] || '#f0d9a8';
    return `<button class="medal ${key} ${dis ? 'off' : ''}" data-sk="${key}" ${dis ? 'disabled' : ''} aria-label="${esc(sk.name)}">
      <span class="medal-disc" style="--acc:${acc}">${skillEmblemSvg(u.charId, key, sk)}</span>
      <span class="medal-cost${sk.cost ? '' : ' free'}">${sk.cost || 0}</span>
      ${cd > 0 ? `<span class="medal-cd">${cd}</span>` : ''}
    </button>`;
  };
  acts.innerHTML = MEDAL_KEYS.filter(k => u.kit[k]).map(k => mk(k, u.kit[k])).join('');
  /* v1.3.3: 플레이어 턴=live(밝게·터치 가능) / 연출·적 턴·자동=busy(흐리게 보이되 터치만 막음) */
  acts.classList.toggle('live', !!live);
  acts.classList.toggle('busy', !live);
  acts.dataset.owner = u.charId || '';
  $$('.medal', acts).forEach(btn => {
    const key = btn.dataset.sk, sk = u.kit[key];
    let lpTimer = null, lpFired = false;
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && acts.classList.contains('live')) showSkillTip(u, key, sk, false); });
    btn.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && $('#btTip').dataset.pinned !== '1') hideSkillTip(); });
    btn.addEventListener('pointerdown', e => {
      lpFired = false;
      clearTimeout(lpTimer);
      if (!acts.classList.contains('live')) return;
      lpTimer = setTimeout(() => { lpFired = true; showSkillTip(u, key, sk, true); }, 400);
    });
    const cancelLp = () => { clearTimeout(lpTimer); };
    btn.addEventListener('pointerup', cancelLp);
    btn.addEventListener('pointercancel', cancelLp);
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('click', () => {
      cancelLp();
      if (lpFired) { lpFired = false; return; }
      if (!B || !B.awaiting || !acts.classList.contains('live')) return;
      const cd = skillCdLeft(u, sk);
      if (cd > 0) { SFX.err(); toast('아직 재사용 대기 중이에요 (' + cd + '턴).'); return; }
      if (isSpecialSkill(sk) && hasStatus(u, 'silence')) { SFX.err(); toast('침묵 상태 — 스킬을 쓸 수 없어요.'); return; }
      if (B.dokko < sk.cost) { SFX.err(); toast('도깨비불이 부족해요!'); return; }
      SFX.click(); hideSkillTip();
      const needTarget = sk.kind === 'dmg' && sk.target === 'one';
      if (!needTarget) {
        clearTargeting(); const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; setActionsBusy();
        r({ sk, target: null }); return;
      }
      const alive = aliveOf('enemy');
      /* v1.3.4: 선택된 대상(발밑 붉은 링)이 살아 있으면 클릭 없이 바로 그 적에게 사용 */
      const sel = B.selectedTarget && !B.selectedTarget.dead && alive.includes(B.selectedTarget) ? B.selectedTarget : null;
      if (sel) {
        clearTargeting(); const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; setActionsBusy();
        r({ sk, target: sel }); return;
      }
      if (alive.length === 1) {
        clearTargeting(); const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; setActionsBusy();
        r({ sk, target: alive[0] }); return;
      }
      B.awaitTarget = { sk };
      $$('#btEnemies .unit').forEach(el => el.classList.toggle('targetable', !el.classList.contains('dead')));
      $$('.medal', acts).forEach(b => b.classList.toggle('picked', b === btn));
      toast('대상을 선택하세요', 1200);
    });
  });
}
/* v1.3.3: 우하단 스킬 메달은 사라지지 않는다 — 주인(아군)만 바꾸고, 플레이어 턴일 때만 밝게 활성화 */
function setActionOwner(u, live) {
  if (!u || !B) return;
  B.actionOwner = u;
  renderActionButtons(u, !!live);
}
function setActionsBusy() {
  const acts = $('#btActions'); if (!acts) return;
  acts.classList.remove('live'); acts.classList.add('busy');
  $$('.medal', acts).forEach(b => b.classList.remove('picked'));
  hideSkillTip();
}
/* 도깨비불/침묵/재사용 대기 변화 시 메달 사용가능 표시(.off)와 대기 숫자만 다시 계산 */
function refreshActionAffordability() {
  const acts = $('#btActions'); if (!acts || !B || !B.actionOwner) return;
  const u = B.actionOwner;
  $$('.medal', acts).forEach(btn => {
    const sk = u.kit[btn.dataset.sk]; if (!sk) return;
    const dis = skillBlocked(u, sk), cd = skillCdLeft(u, sk);
    btn.classList.toggle('off', dis);
    if (dis) btn.setAttribute('disabled', ''); else btn.removeAttribute('disabled');
    let cdEl = btn.querySelector('.medal-cd');
    if (cd > 0) { if (!cdEl) { cdEl = document.createElement('span'); cdEl.className = 'medal-cd'; btn.appendChild(cdEl); } cdEl.textContent = cd; }
    else if (cdEl) cdEl.remove();
  });
}

/* v1.3 세이메이 AI — 원작 기준: 받피해 증가(멸) → 아군 공격 증가(성) → 결계(수) → 부적 평타 */
function siraAI(u) {
  /* v1.3.4: 세이메이 스킬은 도깨비불 0 — 재사용 대기(턴)만 확인한다 */
  const k = u.kit, foes = aliveOf('enemy'), mates = aliveOf('ally');
  if (hasStatus(u, 'silence')) return k.basic;
  const ok = sk => sk && !skillBlocked(u, sk);
  if (!ok(k.skill) && !ok(k.skill2) && !ok(k.ult)) return k.basic;
  const weakable = foes.filter(f => !hasStatus(f, 'weak') && !(f.immune || []).includes('weak'));
  if (ok(k.skill) && weakable.length >= 1) return k.skill;
  const noAtk = mates.filter(m => !hasStatus(m, 'atkUp'));
  if (ok(k.skill2) && noAtk.length >= 2) return k.skill2;
  const noShield = mates.filter(m => !hasStatus(m, 'shield') && m.shield <= 0);
  if (ok(k.ult) && noShield.length >= 2) return k.ult;
  if (ok(k.skill2) && noAtk.length >= 1) return k.skill2;
  return k.basic;
}
function allyAI(u) {
  if (u.charId === 'sira') return siraAI(u);
  const k = u.kit, foes = aliveOf('enemy'), mates = aliveOf('ally');
  if (hasStatus(u, 'silence')) return k.basic;
  const ok = sk => sk && !skillBlocked(u, sk);
  const hurt = mates.filter(m => m.hp / m.maxHp < 0.62).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (k.ult.kind === 'heal' && hurt && mates.filter(m => m.hp / m.maxHp < 0.7).length >= 2 && ok(k.ult)) return k.ult;
  if (k.skill.kind === 'heal' && hurt && ok(k.skill)) return k.skill;
  if (k.skill.kind === 'shield' && ok(k.skill)) {
    if (k.skill.target === 'self') { if (!hasStatus(u, 'shield') && u.shield <= 0) return k.skill; }
    else if (mates.filter(m => !hasStatus(m, 'shield')).length >= 2) return k.skill;
  }
  if (k.skill.kind === 'buff' && ok(k.skill) && mates.filter(m => !hasStatus(m, k.skill.buff)).length >= 2) return k.skill;
  /* v1.3.4 설녀 눈보라(도깨비불 3): 적이 여럿이면 최우선으로 */
  if (ok(k.ult) && (k.ult.kind !== 'dmg' || k.ult.target === 'all' || k.ult.mult >= 2)) return k.ult;
  if (k.skill.kind === 'dmg' && ok(k.skill) && Math.random() < 0.55) return k.skill;
  return k.basic;
}
function enemyAI(u) {
  if (hasStatus(u, 'silence')) return u.kit.basic;
  if (u.boss && Math.random() < 0.45) return u.kit.skill;
  if (!u.boss && Math.random() < 0.28) return u.kit.skill;
  return u.kit.basic;
}
function pickTargetForAI(u, sk) {
  if (sk.kind === 'heal') {
    const mates = aliveOf(u.side).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    return sk.target === 'low' ? mates[0] : null;
  }
  if (sk.kind === 'buff' || sk.kind === 'shield' || sk.target === 'all') return null;
  const foes = aliveOf(u.side === 'ally' ? 'enemy' : 'ally');
  if (!foes.length) return null;
  if (u.side === 'enemy') {
    if (Math.random() < 0.45) return foes.slice().sort((a, b) => a.hp - b.hp)[0];
    return pick(foes);
  }
  /* v1.3.4: 아군 단일 대상 스킬은 선택된 대상(발밑 붉은 링) 우선, 없으면 가장 생명이 낮은 적 */
  const sel = currentTarget(u);
  if (sel) return sel;
  return foes.slice().sort((a, b) => a.hp - b.hp)[0];
}

function calcDamage(u, t, sk) {
  let atk = u.atk;
  if (hasStatus(u, 'atkUp')) atk *= 1.32;
  if (hasStatus(u, 'atkDown')) atk *= 0.72;
  let dfn = t.def;
  if (hasStatus(t, 'defUp')) dfn *= 1.45;
  if (hasStatus(t, 'defDown')) dfn *= 0.75;
  const perHit = sk.mult / (sk.hits || 1);
  const noise = rnd(0.93, 1.07);
  const crit = Math.random() < (u.crit || 0.05) && sk.kind === 'dmg';
  /* v1.6: 아미키리(網切) — 치명타 발생 시 대상 방어력 20% 무시 (v16 훅) */
  if (crit && typeof v16DefIgnore === 'function') { try { const ig = v16DefIgnore(u, t); if (ig) dfn *= (1 - ig); } catch (e) { } }
  let base = atk * perHit * (1 - dfn / (dfn + 520));
  base *= noise;
  if (hasStatus(t, 'weak')) base *= 1.3;
  if (crit) base *= 1.65;
  return { dmg: Math.max(1, Math.round(base)), crit };
}
function applyDamage(t, dmg) {
  let rest = dmg, absorbed = 0;
  if (t.shield > 0) {
    absorbed = Math.min(t.shield, rest);
    t.shield -= absorbed; rest -= absorbed;
    if (t.shield <= 0) { t.shield = 0; t.statuses = t.statuses.filter(s => s.type !== 'shield'); }
  }
  t.hp = Math.max(0, t.hp - rest);
  return { loss: rest, absorbed };
}
function onUnitDamaged(t) {
  if (!t || t.dead || !B) return;
  const r = t.hp / t.maxHp;
  if (t.ref === 'e_kuro' && !t.absorbed && r <= 0.5) {
    t.absorbed = true;
    if (B.dokko > 0) { B.dokko -= 1; renderDokko(); }
    popText(t, '도깨비불 흡수', 'dot');
    toast('그림자 술사가 HP 50% 이하에서 도깨비불 하나를 흡수했다!');
  }
  if (t.ref === 'e_orochi' && !t.enraged && r <= 0.4) {
    t.enraged = true; t.atk = Math.round(t.atk * 1.25);
    if (t.el) t.el.classList.add('enraged');
    popText(t, '광폭화!', 'crit');
    toast('고대 이무기가 광폭화했다! 공격력 +25%');
  }
}

/* v1.3.2 스킬 이름 배지: 큰 2D 컷인 일러스트·전폭 띠 없이, 화면 위쪽 중앙에 스킬 이름만 또렷하게
   떴다 사라진다 (non-blocking · pointer-events:none) — 3D 전투·시전 모션·VFX를 100% 가리지 않는다 */
function showCutin(u, sk, isUlt) {
  const layer = $('#btFx'); if (!layer) return;
  const old = layer.querySelector('.skill-badge'); if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'skill-badge' + (isUlt ? ' ult' : '');
  el.innerHTML = `<span class="sb-tag">${isUlt ? '필 살' : '스 킬'}</span><b>${esc(sk.name)}</b>`;
  layer.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 1350);
}

/* v1.3: 원작 《음양사》 고증 행동 연출 — 전진(고유 무게감) → 고유 모션 → 복귀.
   상태·버프는 3D 캐릭터 위에 직접 표현하고, 2D 폴백 유닛만 기존 CSS 연출을 쓴다. */
async function resolveHit(u, t, sk, style, isUlt, isAlly) {
  if (t.dead) return;
  const res = calcDamage(u, t, sk);
  const ap = applyDamage(t, res.dmg);
  if (isAlly) { u.dmgDealt = (u.dmgDealt || 0) + res.dmg; state.stats.totalDmg = (state.stats.totalDmg || 0) + res.dmg; }
  const tp = unitPos(t);
  const bstyle = style === 'blizzard' ? 'ice' : style === 'foxdance' ? 'foxfire' : style;
  VFX.burst(tp.x, tp.y, bstyle, res.crit, style === 'ice' && !res.crit);
  if (style === 'blizzard') VFX.frostBurst(tp.x, tp.y);
  hitImpact(t, res.crit);
  popText(t, res.crit ? '✦ ' + ap.loss : '' + ap.loss, res.crit ? 'crit' : '');
  if (ap.absorbed > 0) setTimeout(() => popText(t, '보호막 -' + ap.absorbed, 'tag'), 110);
  if (res.crit) { shakeStage(); if (isUlt) flashStage(); }
  if (t.hp <= 0 && !t.dead) startKO(t);
  refreshUnit(t);
  onUnitDamaged(t);
  if (sk.status && !t.dead) tryStatus(u, t, sk.status, sk.statusChance, sk.status === 'weak' ? 2 : undefined);
  refreshUnit(t);
  await hitStop(res.crit ? 88 : 66);
}

async function performAction(u, sk, target) {
  if (!B || B.over) return;
  const isAlly = u.side === 'ally';
  const key = sk.key || (sk === u.kit.basic ? 'basic' : sk === u.kit.skill ? 'skill' : sk === u.kit.skill2 ? 'skill2' : 'ult');
  const style = sk.vfx || 'slash';
  const isUlt = key === 'ult' || sk.cost >= 3;
  const P = Battle3D ? Battle3D.profile(u) : null;      /* 3D 배우 프로필 ('sira'|'yukino'|'kohaku'|'oni'), 없으면 2D 폴백 */
  const A3 = P ? Battle3D : null;
  if (sk.cost && isAlly) B.dokko = Math.max(0, B.dokko - sk.cost);
  if (isAlly && sk.cd && u.cds) { u.cds[key] = sk.cd; u.cdFresh = key; if (B.actionOwner === u) renderActionButtons(u, false); }   /* v1.3.4 재사용 대기 턴 시작 */
  const maybeCutin = () => { if (isAlly && key !== 'basic') showCutin(u, sk, isUlt); };   /* 기본 공격을 뺀 모든 아군 스킬에 이름 배지 */
  /* 일본어 기합 보이스 + BGM 덕킹 */
  if (isAlly) {
    const vsrc = (SKILL_VOICE[u.charId] && SKILL_VOICE[u.charId][key]) || (key === 'ult' && CHARS[u.charId] ? CHARS[u.charId].voice : null);
    if (vsrc) playVoice(vsrc, { duck: true, fade: 240, hold: 3400 });
  }
  u.el.classList.add('acting');

  /* ---------- 회복 ---------- */
  if (sk.kind === 'heal') {
    if (!A3) await sl(200); else await sl(140);         /* v1.3.2: 술사·원거리는 제자리 시전 */
    maybeCutin();
    let targets = sk.target === 'all' ? aliveOf(u.side) : aliveOf(u.side).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1);
    const cc = A3 ? A3.focusFeet(aliveOf(u.side)) : unitFeetPos(u);
    VFX.array(cc.x, cc.y, 'rgba(160,240,200,1)', 1100, 0, { sy: 0.42, maxR: 190 });
    if (A3) A3.cast(u, 'heal');
    await sl(340);
    targets.forEach(t => {
      let heal = Math.round(t.maxHp * sk.healPct + u.atk * 0.5);
      if (typeof v16HealAmp === 'function') { try { heal = v16HealAmp(u, t, heal); } catch (e) { } }   /* v1.6: 나무요괴 4세트 치유 +20% */
      t.hp = Math.min(t.maxHp, t.hp + heal);
      popText(t, '+' + heal, 'heal'); refreshUnit(t);
      const p2 = unitPos(t); const pl = document.createElement('div'); pl.className = 'fx-pillar warm'; pl.style.left = p2.x + 'px'; pl.style.top = (p2.y - 30) + 'px'; pl.style.height = '400px'; $('#btFx').appendChild(pl); setTimeout(() => pl.remove(), 950);
    });
    if (sk.buff) targets.forEach(t => addStatus(t, sk.buff, sk.buffTurns));
    await sl(640);
    if (A3) await A3.retreat(u);
    u.el.classList.remove('acting');
    await sl(160);
    return;
  }
  /* ---------- 버프: 세이메이 언령·성 — 아군 전체 공격 증가 + 금빛 기운 ---------- */
  if (sk.kind === 'buff') {
    if (!A3) await sl(200); else await sl(140);         /* v1.3.2: 제자리 시전 */
    maybeCutin();
    const targets = aliveOf(u.side);
    spawnFx('ring', u);
    const cc = A3 ? A3.focusFeet(targets) : unitFeetPos(u);
    VFX.array(cc.x, cc.y, 'rgba(255,214,120,1)', 1200, 0, { sy: 0.42, maxR: 200 });
    if (A3) A3.cast(u, 'star');
    await sl(340);
    targets.forEach(t => {
      addStatus(t, sk.buff, sk.buffTurns);   /* v1.3.4: 짧은 플로팅 팝업(공격력 증가 등)은 addStatus가 한 번만 띄운다 */
      const p2 = unitPos(t); VFX.burst(p2.x, p2.y, 'talisman', false, true);
    });
    await sl(620);
    if (A3) await A3.retreat(u);
    u.el.classList.remove('acting');
    await sl(160);
    return;
  }
  /* ---------- 디버프: 세이메이 언령·멸 — 직접 피해 없음. 부적 → 오망성·음양태극 진법 → 적 전체 받는 피해 +30% 2턴 ---------- */
  if (sk.kind === 'debuff') {
    const foes = aliveOf(u.side === 'ally' ? 'enemy' : 'ally');
    if (!foes.length) return;
    if (!A3) await sl(220); else await sl(140);         /* v1.3.2: 세이메이도 제자리에서 언령 */
    maybeCutin();
    if (A3) A3.cast(u, 'metsu');
    await sl(180);
    const c = A3 ? A3.focusFeet(foes) : unitPos(foes[0]);
    const from = unitPos(u), to = { x: c.x + rnd(-6, 6), y: c.y - 14 };
    vib([12, 30, 18]);
    await VFX.shot(from, to, 'metsu', 560 / SPEED());
    /* 부적 명중 → 적 전체 발밑에 오망성·음양태극 진법이 쫙 펼쳐진다 */
    VFX.array(to.x, to.y + 30, 'rgba(255,120,70,1)', 1750, 0, { kind: 'metsu', sy: 0.40, maxR: 196, big: true });
    VFX.array(to.x, to.y + 30, 'rgba(255,214,130,1)', 1900, 0.85, { kind: 'metsu', sy: 0.40, maxR: 172 });
    foes.forEach((t, i) => { const f = unitFeetPos(t); VFX.array(f.x, f.y + 2, 'rgba(255,140,90,1)', 1550, i * 0.8, { kind: 'metsu', sy: 0.40, maxR: 86 }); });
    vib([10, 26, 14]);
    await sl(120);
    foes.forEach(t => { tryStatus(u, t, sk.status || 'weak', 1, 2); refreshUnit(t); });
    await sl(820);
    if (A3) await A3.retreat(u);
    u.el.classList.remove('acting');
    await sl(160);
    return;
  }
  /* ---------- 보호막: 세이메이 언령·수 — 아군 전체 반투명 결계 돔 ---------- */
  if (sk.kind === 'shield') {
    if (!A3) await sl(200); else await sl(140);         /* v1.3.2: 제자리 시전 */
    maybeCutin();
    const targets = sk.target === 'self' ? [u] : aliveOf(u.side);   /* v1.3.4: 설녀 빙갑술은 자기 자신에게 */
    spawnFx('ring', u);
    if (A3) A3.cast(u, 'hex');
    await sl(260);
    targets.forEach(t => {
      let shAmt = Math.round(t.maxHp * sk.shieldPct);
      if (typeof v16HealAmp === 'function') { try { shAmt = v16HealAmp(u, t, shAmt); } catch (e) { } }   /* v1.6: 나무요괴 4세트 보호막 +20% */
      addStatus(t, 'shield', 2, shAmt);
      if (sk.buff) addStatus(t, sk.buff, sk.buffTurns);
      const f = unitFeetPos(t);
      VFX.array(f.x, f.y, 'rgba(255,226,150,1)', 1300, 0, { sy: 0.42, maxR: 108 });
      VFX.array(f.x, f.y, 'rgba(160,220,255,1)', 1500, 0.9, { sy: 0.42, maxR: 98 });
      if (!(Battle3D && Battle3D.actorOf(t))) {
        const sh = document.createElement('div'); sh.className = 'fx-dome-shield'; sh.style.left = f.x + 'px'; sh.style.top = (f.y - 88) + 'px';
        $('#btFx').appendChild(sh); setTimeout(() => sh.remove(), 1250);
      }
    });
    refreshAllUnits();
    await sl(700);
    if (A3) await A3.retreat(u);
    u.el.classList.remove('acting');
    await sl(160);
    return;
  }

  /* ---------- 피해 ---------- */
  let targets = sk.target === 'all' ? aliveOf(u.side === 'ally' ? 'enemy' : 'ally') : [target].filter(t => t && !t.dead);
  if (!targets.length) {
    /* v1.3.4: 대상이 없거나 쓰러졌으면 선택된 대상(붉은 링) → 가장 생명이 낮은 적 → 첫 번째 적 */
    const fb = (u.side === 'ally' ? currentTarget(u) : null) || aliveOf(u.side === 'ally' ? 'enemy' : 'ally')[0];
    targets = fb ? [fb] : [];
  }
  if (!targets.length) return;
  const multi = targets.length > 1;
  const hits = sk.hits || 1;
  const lungeCls = u.side === 'ally' ? 'lunge-right' : 'lunge-left';
  const PROJ = ['ice', 'blizzard', 'foxfire', 'foxdance', 'talisman', 'metsu', 'hex', 'fire', 'dark', 'wind'];
  const isProj = PROJ.includes(style);

  /* 도깨비(근접 N급): 실제로 적 앞까지 달려가 몽둥이를 휘두르고 돌아온다 */
  if (A3 && P === 'oni' && !isProj) {
    const tg = targets[0];
    await A3.meleeStrike(u, tg, async () => {
      const live = targets.filter(t => !t.dead);
      for (const t of live) {
        spawnFx(sk.fx, t, isUlt);
        await resolveHit(u, t, sk, style, isUlt, isAlly);
      }
    });
    if (sk.buff) { const list = sk.buffAll ? aliveOf('ally') : [u]; list.forEach(t => { if (!t.dead) addStatus(t, sk.buff, sk.buffTurns); }); }
    u.el.classList.remove('acting');
    await sl(140);
    return;
  }

  if (A3) {
    /* v1.3.2: 세이메이·설녀·코하쿠(술사·원거리)는 황금 턴 링 위 제자리에서 바로 시전한다.
       앞으로 걸어 나가 메달리온을 가로지르지 않는다 — 근접 도깨비는 위 meleeStrike에서 실제 돌진 */
  } else { u.el.classList.add(lungeCls); await sl(220); }
  maybeCutin();

  /* 광역/필드 연출 + 고유 시전 모션 */
  if (style === 'blizzard') {
    if (A3) A3.cast(u, 'blizzard');          /* 설녀: mage_soell_cast — 제자리에서 하늘로 팔을 들어 올리며 부유 상승 */
    /* v1.3.4: 눈보라 — 발사체 없음. 적 발밑 좌표들만 넘겨 그 구역에만 수채화 서리 칼날이 후두두둑 내린다 */
    const pts = aliveOf('enemy').map(t => { const a = A3 ? A3.actorOf(t) : null; return a ? { x: a.curSx, y: a.curSy } : unitFeetPos(t); });
    VFX.blizzard(2150, pts);
    await sl(700);
  } else if (style === 'foxdance') {
    if (A3) A3.cast(u, 'dance');               /* 코하쿠: 여우불 소용돌이 + 회전 춤 */
    const f = unitFeetPos(u);
    VFX.array(f.x, f.y, 'rgba(255,120,90,1)', 1250, 0.2, { sy: 0.42, maxR: 150 });
    VFX.array(f.x, f.y, 'rgba(120,240,215,1)', 1350, 1.0, { sy: 0.42, maxR: 126 });
    await sl(560);
  } else if (style === 'ice' && isUlt) {
    if (A3) A3.cast(u, 'blizzard');
    const pts = aliveOf('enemy').map(t => { const a = A3 ? A3.actorOf(t) : null; return a ? { x: a.curSx, y: a.curSy } : unitFeetPos(t); });
    VFX.blizzard(1800, pts);
    await sl(620);
  } else {
    if (A3) A3.cast(u, key === 'basic' ? 'basic' : 'skill');
    await sl(A3 ? 240 : 120);
  }

  for (let h = 0; h < hits; h++) {
    const live = targets.filter(t => !t.dead);
    if (!live.length) break;
    await Promise.all(live.map(async t => {
      const from = unitPos(u), to = unitPos(t);
      if (style === 'lightning') { spawnFx('lightning', t, isUlt); await sl(300); return; }
      /* v1.3.4: 눈보라는 발사체가 없다 — 서리 칼날은 이미 적 구역에만 내리고 있다 (손에서 푸른 구체 금지) */
      if (style === 'blizzard') { await sl(120); return; }
      if (isProj) {
        if (style === 'ice') {
          /* 설녀 평타: 손끝 앞에서 고드름이 잠깐 맺혔다가 → 곧게 날아간다 */
          const dx = to.x - from.x, dy = to.y - from.y, L = Math.hypot(dx, dy) || 1;
          const start = { x: from.x + dx / L * 46, y: from.y + dy / L * 46 - 8 };
          await VFX.iceBolt(start, { x: to.x + rnd(-6, 6), y: to.y + rnd(-10, 2) }, (multi ? 220 : 250) / SPEED());
        } else {
          const flyStyle = (style === 'foxdance') ? 'foxfire' : style;
          const dest = { x: to.x + rnd(-10, 10), y: to.y + rnd(-14, 4) };
          await VFX.shot(from, dest, flyStyle, (multi ? 400 : 480) / SPEED());
        }
      } else { await sl(240); }
    }));
    for (const t of live) { await resolveHit(u, t, sk, style, isUlt, isAlly); }
    if (h < hits - 1) await sl(320);
  }
  if (A3) u.el.classList.remove('acting');
  if (sk.buff) {
    const list = sk.buffAll ? aliveOf('ally') : [u];
    list.forEach(t => { if (!t.dead) addStatus(t, sk.buff, sk.buffTurns); });
  }
  await sl(A3 ? 300 : 360);
  if (A3) await A3.retreat(u); else u.el.classList.remove(lungeCls, 'acting');
  if (!A3) u.el.classList.remove('acting');
  await sl(140);
}

function endBattle(outcome) {
  if (!B || B.over) return;
  B.over = true;
  $('#btActions').innerHTML = ''; hideActor(); hideSkillTip();
  const st = B.st;
  if (outcome === 'win') {
    SFX.win();
    state.cleared[st.id] = true;
    state.stars[st.id] = 3;
    state.stats.wins++;
    const rw = Object.assign({}, st.rw);
    const drops = [];
    [st.drop, st.soul2].forEach(d => {
      if (d && Math.random() < d.chance) {
        const inst = { uid: 's' + (state.soulUid++), id: d.id, lv: 0 }; state.souls.push(inst);
        drops.push(SOULS[d.id]);
      }
    });
    state.gold += rw.gold; state.jade += rw.jade || 0; if (rw.ticket) state.tickets += rw.ticket; state.sushi = Math.min(state.sushiMax, state.sushi);
    addPlayerExp(rw.exp);
    state.party.forEach(id => gainCharExp(id, Math.round(rw.exp * 0.8)));
    missionAdd('win', 1);
    updateRes(); saveNow();
    let mvp = null;
    B.allies.forEach(a => { if (!mvp || (a.dmgDealt || 0) > (mvp.dmgDealt || 0)) mvp = a; });
    if (mvp && !(mvp.dmgDealt > 0)) mvp = B.allies.find(a => !a.dead) || B.allies[0];
    showResult(true, st, rw, drops, mvp);
  } else {
    SFX.lose();
    addPlayerExp(Math.round(st.rw.exp * 0.25));
    updateRes(); saveNow();
    showResult(false, st, { exp: Math.round(st.rw.exp * 0.25) }, []);
  }
}
function showResult(win, st, rw, drops, mvp) {
  const ov = $('#result');
  ov.classList.remove('hidden');
  const rwHtml = [];
  if (rw.gold) rwHtml.push(`<div class="rs-rw"><i>◈</i>금화 +${fmt(rw.gold)}</div>`);
  if (rw.exp) rwHtml.push(`<div class="rs-rw"><i>✦</i>경험 +${fmt(rw.exp)}</div>`);
  if (rw.jade) rwHtml.push(`<div class="rs-rw"><i>◆</i>곡옥 +${rw.jade}</div>`);
  if (rw.ticket) rwHtml.push(`<div class="rs-rw"><i>符</i>부적 +${rw.ticket}</div>`);
  const dropHtml = drops.map(d => `<div class="rs-drop r-${d.rarity}" style="--rc:${{ R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d' }[d.rarity]}">${d.name} <small>${d.txt}</small></div>`).join('');
  let mvpHtml = '';
  if (win && mvp) {
    const def = CHARS[mvp.charId];
    mvpHtml = `<div class="mvp-fig">
      <div class="mvp-art"><img src="${def.img}" alt=""></div>
      <div class="mvp-line">“${WIN_LINES[def.role] || '…끝났군.'}”</div>
      <div class="mvp-name">${esc(def.name)}</div>
      <div class="mvp-dmg">누적 피해 ${fmt(mvp.dmgDealt || 0)}</div>
    </div>`;
  }
  ov.innerHTML = `<div class="rs-card ${win ? 'win' : 'lose'} ${mvpHtml ? 'has-mvp' : ''}">
    <div class="rs-main">
      <h2>${win ? '승 리' : '패 배'}</h2>
      <div class="rs-sub">${win ? esc(st.name) + ' — 달빛이 승리를 비춘다' : '달빛 아래로 물러났다… 진법을 정비해 다시 도전하자'}</div>
      <div class="rs-rewards">${rwHtml.join('')}</div>
      <div class="rs-drops">${dropHtml}</div>
      <div class="rs-btns">
        <button class="btn-main" id="rsRetry"><b>다시 도전</b><small>초밥 ${st.cost}</small></button>
        <button class="btn-main alt" id="rsBack"><b>돌아가기</b><small>여정 지도로</small></button>
      </div>
    </div>
    ${mvpHtml}
  </div>`;
  ov.querySelector('#rsBack').addEventListener('click', () => { SFX.click(); ov.classList.add('hidden'); B = null; showScreen('explore'); renderExplore(); updateRes(); });
  ov.querySelector('#rsRetry').addEventListener('click', () => {
    SFX.click();
    if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요!'); return; }
    ov.classList.add('hidden'); B = null;
    state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
    const ch = CHAPTERS.find(c => c.stages.includes(st));
    startBattle(ch, st);
  });
}

/* =====================================================================
   11. PANELS (dock tabs)
   ===================================================================== */
let panelTab = 'codex', shopTab = 'items';
function openPanel(tab, sub) {
  panelTab = tab;
  if (tab === 'shop' && sub === 'skins') shopTab = 'skins'; else if (tab === 'shop' && !sub) shopTab = shopTab || 'items';
  $('#panel').classList.remove('hidden');
  renderPanel();
}
function closePanel() { $('#panel').classList.add('hidden'); }
$('#panelClose').addEventListener('click', () => { SFX.click(); closePanel(); });
$('#panel').addEventListener('click', e => { if (e.target.id === 'panel') closePanel(); });
const rarColor = r => RAR_COLOR[r] || '#9aa';
function chCardHtml(id, opts = {}) {
  const def = CHARS[id]; const owned = !!state.chars[id];
  const lv = owned ? state.chars[id].lv : 0;
  const onm = def.role === '백귀술사';   /* v1.5: 음양사는 등급 배지 대신 陰 */
  return `<div class="ch-card r-${def.rarity} ${owned ? '' : 'unowned'}" data-cid="${id}" style="--rc:${rarColor(def.rarity)}">
    <span class="cc-rar rch ${onm ? 'r-onm' : ''}">${onm ? '陰' : def.rarity}</span>
    ${owned ? `<span class="cc-lv">Lv.${lv}</span>` : (opts.newFlag && state.newFlags[id] ? '<span class="cc-new">NEW</span>' : '')}
    <div class="cc-art"><img src="${def.img}" alt=""></div>
    <span class="cc-name">${owned ? esc(def.name) : '???'}</span>
  </div>`;
}
function renderPanel() {
  const body = $('#panelBody'), title = $('#panelTitle'), sub = $('#panelSub');
  body.scrollTop = 0;
  if (panelTab === 'codex') { title.textContent = '도감'; sub.textContent = '도담록에 기록된 식신들'; body.innerHTML = renderCodex(); bindCodex(); }
  else if (panelTab === 'party') { title.textContent = '진법'; sub.textContent = '삼인 진법 · 출전 편성'; body.innerHTML = renderParty(); bindParty(); }
  else if (panelTab === 'guild') { title.textContent = '음양료'; sub.textContent = '달빛 서원 · 月下書院'; body.innerHTML = renderGuild(); bindGuild(); }
  else if (panelTab === 'shop') { title.textContent = '상점'; sub.textContent = '금화·곡옥·마을 스킨'; body.innerHTML = renderShop(); bindShop(); }
  else if (panelTab === 'quest') { title.textContent = '의뢰'; sub.textContent = '오늘의 일일 의뢰'; body.innerHTML = renderQuest(); bindQuest(); }
  else if (panelTab === 'friends') { title.textContent = '친구'; sub.textContent = '응원과 초밥 선물'; body.innerHTML = renderFriends(); bindFriends(); }
  else if (panelTab === 'spells') { title.textContent = '음양술'; sub.textContent = state.name; body.innerHTML = renderSpells(); }
  else if (panelTab === 'roster') { title.textContent = '식신 목록'; sub.textContent = '보유 식신 · 레벨업 · 어혼'; body.innerHTML = renderRoster(); bindRoster(); }
}

/* ---- codex ---- */
function renderCodex() {
  const owned = ROSTER_IDS.filter(id => state.chars[id]).length;
  const pct = owned / ROSTER_IDS.length * 100;
  return `<div class="cd-prog"><b>수집 ${owned} / ${ROSTER_IDS.length}</b><div class="bar"><i style="width:${pct}%"></i></div><b>${Math.round(pct)}%</b></div>
    <div class="grid-chars">${['sira', ...ROSTER_IDS].map(id => chCardHtml(id)).join('')}</div>
    <div id="codexDetail" style="margin-top:18px"></div>`;
}
function bindCodex() {
  $$('#panelBody .ch-card').forEach(c => c.addEventListener('click', () => {
    SFX.click(); const id = c.dataset.cid, def = CHARS[id], owned = !!state.chars[id];
    const d = $('#codexDetail');
    const st = owned ? statWithSouls(id, state.chars[id].lv) : null;
    d.innerHTML = `<div class="gd-box" style="display:flex;gap:18px;align-items:center">
      <img src="${def.img}" style="height:150px;width:auto;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6))">
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:10px"><span class="rch r-${def.rarity}">${def.rarity}</span><b style="font-family:var(--serif);font-size:26px;color:#fff1d6">${owned ? esc(def.name) : '??? (미획득)'}</b><span style="color:var(--gold);font-size:17px">${ROLE_BADGE[def.role]} ${def.role}</span></div>
        <p style="margin:8px 0 0;font-size:17px;color:#d9cfe8">${owned ? '“' + esc(def.quote) + '”' : '아직 소환되지 않은 식신이다. 소환실에서 인연을 맺어 보자.'}</p>
        ${owned ? `<div style="margin-top:8px;font-size:16px;color:#cfc3e2">생명 ${fmt(st.hp)} · 공격 ${fmt(st.atk)} · 방어 ${fmt(st.def)} · 속도 ${st.spd}</div>` : ''}
      </div></div>`;
  }));
}

/* ---- party (진법) ---- */
function renderParty() {
  const slots = [0, 1, 2].map(i => {
    const id = state.party[i];
    if (!id) return `<div class="pt-slot"><span class="ps-empty">빈 자리</span></div>`;
    const def = CHARS[id], cs = state.chars[id], st = statWithSouls(id, cs.lv);
    return `<div class="pt-slot filled r-${def.rarity}" data-slot="${i}" style="--rc:${rarColor(def.rarity)}">
      <span class="ps-leader">${i === 0 ? '★ 진두' : '출전'}</span>
      <button class="ps-remove" data-rm="${i}" title="빼기">✕</button>
      <img src="${def.img}" alt="">
      <span class="ps-name">${esc(def.name)}</span>
      <span class="ps-meta">Lv.${cs.lv} · ${ROLE_BADGE[def.role]} ${def.role}</span>
      <span class="ps-meta">생명 ${fmt(st.hp)} · 공격 ${fmt(st.atk)} · 속도 ${st.spd}</span>
    </div>`;
  }).join('');
  const list = ROSTER_IDS.concat(['sira']).filter(id => state.chars[id]).map(id => {
    const def = CHARS[id], cs = state.chars[id];
    const inP = state.party.includes(id);
    return `<button class="pt-item r-${def.rarity} ${inP ? 'in' : ''}" data-add="${id}" style="--rc:${rarColor(def.rarity)}">
      <img src="${def.img}" alt=""><span>${esc(def.name)}</span><span style="font-size:13px;color:${rarColor(def.rarity)}">${def.rarity} · Lv.${cs.lv}</span></button>`;
  }).join('');
  return `<div class="pt-wrap">
    <div class="pt-slots">${slots}</div>
    <div class="pt-sum">출전 ${state.party.length}/3 · 보유 식신 ${Object.keys(state.chars).length}명</div>
    <div class="pt-hint">음양사(주인공)는 한 명만 출전하고, 나머지 자리는 식신으로 채워요 — 아래 목록을 눌러 넣거나 뺄 수 있어요 (최대 3명)</div>
    <div class="pt-list">${list}</div>
  </div>`;
}
function bindParty() {
  $$('#panelBody [data-rm]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); SFX.click(); const i = +b.dataset.rm;
    if (state.party.length <= 1) { toast('최소 1명은 출전해야 해요.'); return; }
    state.party.splice(i, 1); save(); renderPanel(); updateRes();
  }));
  $$('#panelBody [data-add]').forEach(b => b.addEventListener('click', () => {
    SFX.click(); const id = b.dataset.add;
    const i = state.party.indexOf(id);
    if (i >= 0) { if (state.party.length <= 1) { toast('최소 1명은 출전해야 해요.'); return; } state.party.splice(i, 1); }
    else { if (state.party.length >= 3) { toast('진법은 3명까지 출전할 수 있어요. 먼저 한 명을 빼 주세요.'); return; } if ((id === 'sira' || CHARS[id].role === '백귀술사') && state.party.some(pid => pid === 'sira' || CHARS[pid].role === '백귀술사')) { toast('음양사(주인공)는 한 명만 출전할 수 있어요. 나머지 자리는 식신으로 채워 주세요.'); return; } state.party.push(id); }
    save(); renderPanel(); updateRes();
  }));
}

/* ---- guild (음양료) ---- */
function renderGuild() {
  const checked = state.missions.prog.checkin >= 1;
  const done = state.missions.claimed.checkin;
  const members = GUILD_MEMBERS.map(m => `<div class="gd-row gd-mem"><i>${m.name[0]}</i><span class="grow">${m.name}${m.note === '나' ? ' <small>(나)</small>' : ''}</span><small>${m.note === '나' ? fmt(state.guild.points) : fmt(m.pts)}점</small></div>`).join('');
  const gq = [
    { n: '서원 기부', d: '금화 1,000을 기부하면 서원 경험치 +50', ok: true },
    { n: '달빛 결계 점검', d: '결계를 펼쳐 진법 방어 증가 (마을 → 결계)', ok: false },
    { n: '어혼 봉헌', d: '여분의 어혼은 아직 봉헌할 수 없다', ok: false }
  ].map(q => `<div class="gd-row"><span class="grow">${q.n}<br><small>${q.d}</small></span><button class="gd-btn" data-gq="${q.n}" ${q.ok ? '' : 'disabled'}>${q.ok ? '실행' : '준비 중'}</button></div>`).join('');
  return `<div class="gd-wrap">
    <div style="display:flex;flex-direction:column;gap:14px">
      <div class="gd-banner">
        <h3>달빛 서원</h3>
        <p>月下書院 · Lv.${state.guild.lv} · 서원 점수 ${fmt(state.guild.exp + state.guild.points)}</p>
      </div>
      <div class="gd-box">
        <h4>음양료 일일 출석</h4>
        <div class="gd-row"><span class="grow">출석하면 <b style="color:#ffe6b8">금화 1,200 · 곡옥 10</b>을 받아요<small style="margin-left:8px">${checked ? '오늘 출석 완료' : '아직 출석 전'}</small></span>
          <button class="gd-btn" id="btnCheckin" ${checked ? 'disabled' : ''}>${checked ? (done ? '수령 완료' : '출석 완료') : '출석하기'}</button></div>
        <div class="gd-row"><span class="grow">서원 기부<small style="display:block">금화 1,000 → 서원 점수 +50</small></span><button class="gd-btn" id="btnDonate">기부</button></div>
      </div>
      <div class="gd-box">
        <h4>음양료 의뢰</h4>
        ${gq}
      </div>
    </div>
    <div class="gd-box">
      <h4>음양료원 (${GUILD_MEMBERS.length})</h4>
      ${members}
      <div class="gd-row" style="margin-top:10px"><span class="grow" style="font-size:14px;color:var(--muted)">서원 점수의 일부는 매주 음양료 보상으로 돌아와요.</span></div>
    </div>
  </div>`;
}
function bindGuild() {
  const ck = $('#btnCheckin');
  if (ck) ck.addEventListener('click', () => {
    if (state.missions.prog.checkin >= 1) return;
    SFX.coin(); state.missions.prog.checkin = 1; state.guild.points += 100;
    const m = MISSION_DEFS.find(x => x.id === 'checkin');
    addRes(m.rw); state.missions.claimed.checkin = true;
    toast('음양료 출석 완료! 금화 1,200 · 곡옥 10 획득');
    updateRes(); save(); renderPanel(); updateDockBadges();
  });
  const dn = $('#btnDonate');
  if (dn) dn.addEventListener('click', () => {
    if (state.gold < 1000) { SFX.err(); toast('금화가 부족해요.'); return; }
    SFX.coin(); state.gold -= 1000; state.guild.exp += 50; state.guild.points += 50;
    toast('달빛 서원에 금화 1,000을 기부했습니다. 서원 점수 +50');
    updateRes(); save(); renderPanel();
  });
  const gq = $('[data-gq="서원 기부"]');
  if (gq) gq.addEventListener('click', () => { if (state.gold < 1000) { SFX.err(); toast('금화가 부족해요.'); return; } SFX.coin(); state.gold -= 1000; state.guild.exp += 50; state.guild.points += 50; toast('서원 점수 +50'); updateRes(); save(); renderPanel(); });
}

/* ---- shop ---- */
const SHOP_ITEMS = [
  { id: 't1', ic: '符', name: '신비한 부적 ×1', desc: '식신 소환 1회', cost: { gold: 9000 }, rw: { tickets: 1 } },
  { id: 't5', ic: '符', name: '신비한 부적 ×5', desc: '10연차를 노려 보자', cost: { jade: 110 }, rw: { tickets: 5 } },
  { id: 's50', ic: '力', name: '초밥 ×30', desc: '여정 기력 회복', cost: { gold: 4000 }, rw: { sushi: 30 } },
  { id: 's50j', ic: '力', name: '초밥 ×60', desc: '기력이 든든하게', cost: { jade: 30 }, rw: { sushi: 60 } }
];
function canAfford(cost) { return Object.entries(cost).every(([k, v]) => state[k] >= v); }
function payCost(cost) { Object.entries(cost).forEach(([k, v]) => state[k] -= v); }
function costTxt(cost) { return Object.entries(cost).map(([k, v]) => (k === 'gold' ? '◈ ' : k === 'jade' ? '◆ ' : '') + fmt(v)).join(' '); }
function renderShop() {
  const tabs = `<div class="sh-tabs"><button class="sh-tab ${shopTab === 'items' ? 'on' : ''}" data-sht="items">물품</button><button class="sh-tab ${shopTab === 'skins' ? 'on' : ''}" data-sht="skins">마을 스킨</button></div>`;
  if (shopTab === 'skins') {
    return tabs + `<div class="sh-skins">${SKIN_ORDER.map(skinCardHtml).join('')}</div>
    <div style="margin-top:16px;font-size:15px;color:var(--muted)">※ 마을 풍경(계절 스킨)은 왼쪽 위 <b>내 프로필</b>에서도 바꿀 수 있어요. 여름·겨울은 기본 해금, 벚꽃·단풍은 플레이로 해금됩니다.</div>`;
  }
  return tabs + `<div class="sh-grid">${SHOP_ITEMS.map(it => {
    const ok = canAfford(it.cost);
    return `<div class="sh-card"><span class="sh-ic">${it.ic}</span><b>${it.name}</b><small>${it.desc}</small>
      <button class="btn-buy" data-buyitem="${it.id}" ${ok ? '' : 'disabled'}>${costTxt(it.cost)}</button></div>`;
  }).join('')}</div>
  <div style="margin-top:16px;font-size:15px;color:var(--muted)">보유: ◈ 금화 ${fmt(state.gold)} · ◆ 곡옥 ${fmt(state.jade)} · 符 부적 ${state.tickets} · 力 초밥 ${state.sushi}/${state.sushiMax}</div>`;
}
function bindShop() {
  $$('#panelBody .sh-tab').forEach(t => t.addEventListener('click', () => { SFX.click(); shopTab = t.dataset.sht; renderPanel(); }));
  bindSkinCards($('#panelBody'), () => renderPanel());
  $$('#panelBody [data-buyitem]').forEach(b => b.addEventListener('click', () => {
    const it = SHOP_ITEMS.find(x => x.id === b.dataset.buyitem);
    if (!canAfford(it.cost)) { SFX.err(); toast('재화가 부족해요!'); return; }
    SFX.coin(); payCost(it.cost); addRes(it.rw);
    toast('구매 완료! ' + fmtRw(it.rw)); renderPanel();
  }));
}

/* ---- quest (의뢰) ---- */
function renderQuest() {
  const rows = MISSION_DEFS.map(m => {
    const prog = Math.min(m.need, state.missions.prog[m.id] || 0);
    const claimed = !!state.missions.claimed[m.id];
    const ready = !claimed && prog >= m.need;
    return `<div class="q-row">
      <div class="q-ic">${m.icon}</div>
      <div class="q-info"><b>${m.name}</b><div class="q-bar"><i style="width:${prog / m.need * 100}%"></i></div><small>${m.desc} · ${prog}/${m.need}</small></div>
      <div class="q-rw">${fmtRw(m.rw)}</div>
      <button class="q-btn ${ready ? 'claim' : ''}" data-q="${m.id}" ${ready ? '' : 'disabled'}>${claimed ? '완료' : ready ? '수령' : '진행 중'}</button>
    </div>`;
  }).join('');
  return `<div class="q-list">${rows}</div>
    <div style="margin-top:16px;font-size:15px;color:var(--muted)">일일 의뢰는 매일 자정에 새로 시작됩니다.</div>`;
}
function bindQuest() {
  $$('#panelBody [data-q]').forEach(b => b.addEventListener('click', () => {
    const m = MISSION_DEFS.find(x => x.id === b.dataset.q);
    if (!m || state.missions.claimed[m.id] || (state.missions.prog[m.id] || 0) < m.need) return;
    SFX.coin(); state.missions.claimed[m.id] = true; addRes(m.rw);
    toast(m.name + ' 보상 획득! ' + fmtRw(m.rw));
    updateRes(); save(); renderPanel(); updateDockBadges();
  }));
}

/* ---- friends (친구) ---- */
function renderFriends() {
  const rows = FRIEND_DEFS.map(f => {
    const st = state.friends[f.id] || {};
    const def = CHARS[f.ch];
    return `<div class="fr-row">
      <div class="fr-av"><img src="${def.img}" alt=""></div>
      <div class="fr-info"><b>${f.name} <small style="font-family:var(--sans);color:var(--gold);font-size:14px">Lv.${f.lv}</small></b><small>${f.note}</small></div>
      <button class="fr-btn" data-cheer="${f.id}" ${st.cheered ? 'disabled' : ''}>${st.cheered ? '응원 완료' : '응원 보내기 (+◈ 400)'}</button>
      <button class="fr-btn gift" data-gift="${f.id}" ${st.gifted ? 'disabled' : ''}>${st.gifted ? '선물 완료' : '초밥 선물 (+15)'}</button>
    </div>`;
  }).join('');
  return `<div class="fr-list">${rows}</div>
    <div style="margin-top:14px;font-size:15px;color:var(--muted)">응원과 선물은 친구마다 하루 1회씩 가능합니다. · 초밥 현재 ${state.sushi}/${state.sushiMax}</div>`;
}
function bindFriends() {
  $$('#panelBody [data-cheer]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.cheer; const st = state.friends[id] || (state.friends[id] = {});
    if (st.cheered) return; st.cheered = true; SFX.coin(); addRes({ gold: 400 }); missionAdd('cheer', 1);
    toast('응원을 보냈어요! 금화 +400'); save(); renderPanel();
  }));
  $$('#panelBody [data-gift]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.gift; const st = state.friends[id] || (state.friends[id] = {});
    if (st.gifted) return;
    if (state.sushi >= state.sushiMax + 20) { SFX.err(); toast('초밥이 가득 찼어요!'); return; }
    st.gifted = true; SFX.coin(); state.sushi = Math.min(state.sushiMax + 20, state.sushi + 15); updateRes();
    toast('초밥 선물 도착! 초밥 +15'); save(); renderPanel();
  }));
}

/* ---- spells (세이메이) ---- */
function renderSpells() {
  const def = CHARS.sira; const lv = state.chars.sira.lv;
  const st = statWithSouls('sira', lv);
  const sk = [def.kit.basic, def.kit.skill, def.kit.ult];
  const kinds = ['basic', 'skill', 'ult'];
  const tags = ['기본', '스킬 · 도깨비불 2', '필살 · 도깨비불 3'];
  return `<div class="sp-wrap">
    <div class="sp-art"><img src="${def.img}" alt=""><div class="sp-name"><b>${def.name}</b><small>${ROLE_BADGE[def.role]} 백귀술사 · Lv.${lv}</small></div></div>
    <div class="sp-skills">
      ${sk.map((s, i) => `<div class="sp-skill"><div class="sk-ic"><img src="${s.icon}" alt="" draggable="false"></div><div><b>${esc(s.name)}</b><span class="sk-tag">${tags[i]}</span><p>${esc(s.desc)}</p><div class="sk-detail">${skillDetailLines(s).join(' · ')}</div></div></div>`).join('')}
      <div class="sp-stats">
        <div class="sp-stat"><small>생명</small><b>${fmt(st.hp)}</b></div>
        <div class="sp-stat"><small>공격</small><b>${fmt(st.atk)}</b></div>
        <div class="sp-stat"><small>방어</small><b>${fmt(st.def)}</b></div>
        <div class="sp-stat"><small>속도</small><b>${st.spd}</b></div>
        <div class="sp-stat"><small>치명</small><b>${Math.round(st.crit * 100)}%</b></div>
      </div>
      <div style="font-size:15px;color:var(--muted);display:flex;justify-content:space-between;padding:2px 4px">
        <span>경험 ${fmt(state.exp)} / ${fmt(expNeed(lv))}</span><span>누적 승리 ${state.stats.wins}회</span><span>누적 소환 ${state.stats.summons}회</span>
      </div>
    </div>
  </div>`;
}

/* ---- roster (식신 목록) ---- */
let rosterSel = 'sira';
function renderRoster() {
  const owned = Object.keys(state.chars);
  if (!state.chars[rosterSel]) rosterSel = owned[0];
  const list = owned.map(id => {
    const def = CHARS[id], cs = state.chars[id];
    return `<button class="rs-item r-${def.rarity} ${id === rosterSel ? 'on' : ''}" data-rs="${id}" style="--rc:${rarColor(def.rarity)}">
      <img src="${def.img}" alt=""><span class="ri-t"><b>${esc(def.name)}</b><small>${def.rarity} · Lv.${cs.lv} · ${def.role}</small></span></button>`;
  }).join('');
  const id = rosterSel, def = CHARS[id], cs = state.chars[id];
  const isFeat = (state.featured || []).includes(id);
  const st = statWithSouls(id, cs.lv);
  const cost = Math.round(180 * Math.pow(cs.lv, 1.35));
  const soulSlots = [0, 1].map(i => {
    const uid = cs.souls[i]; const inst = uid ? state.souls.find(s => s.uid === uid) : null; const sd = inst ? SOULS[inst.id] : null;
    if (!sd) return `<div class="soul-slot" data-soulslot="${i}"><span class="ss-empty">＋ 어혼 장착</span></div>`;
    return `<div class="soul-slot filled r-${sd.rarity}" data-soulslot="${i}" style="--rc:${rarColor(sd.rarity)}"><b>${sd.name}</b><span class="ss-stat">${sd.txt}</span><small>${sd.rarity} 어혼 · 눌러서 교체/해제</small></div>`;
  }).join('');
  return `<div class="rs-wrap">
    <div class="rs-list">${list}</div>
    <div class="rs-detail">
      <div class="rs-art r-${def.rarity}" style="--rc:${rarColor(def.rarity)}"><img src="${def.img}" alt=""></div>
      <div class="rs-info">
        <h3><span class="rch r-${def.rarity}">${def.rarity}</span>${esc(def.name)}<span style="font-size:17px;color:var(--gold);letter-spacing:0">${ROLE_BADGE[def.role]} ${def.role} · Lv.${cs.lv}</span></h3>
        <p class="rs-quote">“${esc(def.quote)}”</p>
        <div class="rs-stats">
          <div class="rs-stat"><small>생명</small><b>${fmt(st.hp)}</b></div>
          <div class="rs-stat"><small>공격</small><b>${fmt(st.atk)}</b></div>
          <div class="rs-stat"><small>방어</small><b>${fmt(st.def)}</b></div>
          <div class="rs-stat"><small>속도</small><b>${st.spd}</b></div>
        </div>
        <div class="rs-actions">
          ${def.fixed ? `<span style="font-size:15px;color:var(--muted)">주인공은 전투 경험으로 성장합니다</span>` : `<button class="btn-main" id="btnLvUp" ${cs.lv >= 30 ? 'disabled' : ''}><b>레벨업 +1</b><small>◈ ${fmt(cost)}${cs.lv >= 30 ? ' · 최대 레벨' : ''}</small></button>
          <span style="font-size:15px;color:var(--muted)">경험 ${fmt(cs.exp)} / ${fmt(charExpNeed(cs.lv))}</span>`}
          ${def.fixed ? '' : `<button class="btn-main ${isFeat ? 'jade' : 'alt'}" id="btnFeat"><b>${isFeat ? '대표 해제' : '대표로 세우기'}</b><small>마을에 세우기</small></button>`}
          <button class="btn-main alt" id="btnDetailSkills"><b>스킬 보기</b><small>기본 · 스킬 · 필살</small></button>
        </div>
        <div class="rs-souls">${soulSlots}</div>
        <div style="font-size:14px;color:var(--muted)">어혼 ${state.souls.length}개 보유 · 장착 시 능력치에 즉시 반영</div>
      </div>
    </div>
  </div>`;
}
function bindRoster() {
  $$('#panelBody [data-rs]').forEach(b => b.addEventListener('click', () => { SFX.click(); rosterSel = b.dataset.rs; renderPanel(); }));
  const up = $('#btnLvUp');
  if (up) up.addEventListener('click', () => {
    const id = rosterSel, def = CHARS[id], cs = state.chars[id];
    const cost = Math.round(180 * Math.pow(cs.lv, 1.35));
    if (cs.lv >= 30) return;
    if (state.gold < cost) { SFX.err(); toast('금화가 부족해요! (필요 ' + fmt(cost) + ')'); return; }
    SFX.buff(); state.gold -= cost; cs.lv++;
    bigToast('레벨 업!', `${def.name} Lv.${cs.lv}`, 1200);
    updateRes(); save(); renderPanel();
  });
  const ft = $('#btnFeat');
  if (ft) ft.addEventListener('click', () => {
    SFX.click(); const id = rosterSel;
    if (!CHARS[id] || CHARS[id].fixed) return;
    const i = state.featured.indexOf(id);
    if (i >= 0) { state.featured.splice(i, 1); toast(CHARS[id].name + ' — 대표 식신에서 내렸어요.'); }
    else {
      if (state.featured.length >= MAX_FEATURED) { SFX.err(); toast('대표 식신은 최대 ' + MAX_FEATURED + '명까지 세울 수 있어요.'); return; }
      state.featured.push(id); toast(CHARS[id].name + ' — 마을에 대표로 세웠어요!');
    }
    renderCast(); renderBubbles(); save(); renderPanel(); updateRes();
  });
  const ds = $('#btnDetailSkills');
  if (ds) ds.addEventListener('click', () => {
    SFX.click(); const def = CHARS[rosterSel]; const ks = [def.kit.basic, def.kit.skill, def.kit.ult];
    const kinds = ['basic', 'skill', 'ult'];
    showModal(esc(def.name) + ' 스킬', def.role + ' · ' + def.rarity, `<div class="sp-skills">${ks.map((s, i) => `<div class="sp-skill"><div class="sk-ic"><img src="${s.icon}" alt="" draggable="false"></div><div><b>${esc(s.name)}</b><span class="sk-tag">${i === 0 ? '기본' : '도깨비불 ' + s.cost}</span><p>${esc(s.desc || skillDetailLines(s).join(' · '))}</p><div class="sk-detail">${skillDetailLines(s).join(' · ')}</div></div></div>`).join('')}</div>`);
  });
  $$('#panelBody [data-soulslot]').forEach(s => s.addEventListener('click', () => openSoulPicker(rosterSel, +s.dataset.soulslot)));
}
function openSoulPicker(charId, slot) {
  SFX.click();
  const cs = state.chars[charId]; const def = CHARS[charId];
  const list = state.souls.filter(inst => {
    const owner = Object.keys(state.chars).find(cid => (state.chars[cid].souls || []).includes(inst.uid));
    return !owner || owner === charId;
  });
  const eqUid = cs.souls[slot];
  const html = `<div class="soul-pick">
    ${list.map(inst => { const sd = SOULS[inst.id]; const isEq = inst.uid === eqUid; return `<button class="soul-card r-${sd.rarity}" data-pick="${inst.uid}" style="--rc:${rarColor(sd.rarity)};${isEq ? 'border-color:var(--gold);box-shadow:0 0 12px rgba(240,196,106,.5)' : ''}"><b>${sd.name} ${isEq ? '· 장착 중' : ''}</b><small>${sd.txt}</small><em>${sd.rarity} 어혼${state.chars[charId].souls.includes(inst.uid) ? ' · 이 식신이 장착' : ''}</em></button>`; }).join('') || '<div class="empty-note">보유한 어혼이 없어요. 여정에서 어혼을 얻어 보세요!</div>'}
  </div>
  <div style="margin-top:14px;display:flex;gap:10px;justify-content:center">
    ${eqUid ? '<button class="q-btn" id="soulUnequip">장착 해제</button>' : ''}
  </div>`;
  const modal = showModal('어혼 · ' + def.name, '슬롯 ' + (slot + 1), html);
  $$('[data-pick]', modal).forEach(b => b.addEventListener('click', () => {
    const uid = b.dataset.pick;
    cs.souls = cs.souls.map(x => x === uid ? null : x);
    cs.souls[slot] = uid;
    Object.keys(state.chars).forEach(cid => { if (cid !== charId) state.chars[cid].souls = state.chars[cid].souls.map(x => x === uid ? null : x); });
    SFX.buff(); missionAdd('soul', 1); save(); closeModal(modal); renderPanel(); updateRes(); toast('어혼을 장착했습니다!');
  }));
  const un = $('#soulUnequip', modal);
  if (un) un.addEventListener('click', () => { cs.souls[slot] = null; SFX.click(); save(); closeModal(modal); renderPanel(); toast('어혼을 해제했습니다.'); });
}

/* =====================================================================
   12. MAIL / SETTINGS
   ===================================================================== */
function openMail() { renderMail(); openOverlay('mailModal'); }
function renderMail() {
  const b = $('#mailBody');
  if (!state.mail.length) { b.innerHTML = '<div class="empty-note">우편함이 비어 있어요.</div>'; return; }
  b.innerHTML = state.mail.map(m => `<div class="ml-row">
    <span class="ml-ic">${m.ic}</span>
    <div class="ml-tx"><b>${esc(m.title)}</b><small>${esc(m.sub)}</small></div>
    <div><div class="ml-rw">${fmtRw(m.rw)}</div>${m.claimed ? '<span style="font-size:14px;color:#8a90a8">수령 완료</span>' : `<button class="q-btn claim" data-ml="${m.id}">수령</button>`}</div>
  </div>`).join('') + `<div style="text-align:center;margin-top:12px"><button class="q-btn" id="mailAll">전체 수령</button></div>`;
  $$('#mailBody [data-ml]').forEach(btn => btn.addEventListener('click', () => { claimMail(btn.dataset.ml); }));
  const all = $('#mailAll'); if (all) all.addEventListener('click', () => { state.mail.filter(m => !m.claimed).forEach(m => { addRes(m.rw, true); m.claimed = true; }); SFX.coin(); updateRes(); save(); renderMail(); });
}
function claimMail(id) {
  const m = state.mail.find(x => x.id === id); if (!m || m.claimed) return;
  m.claimed = true; SFX.coin(); addRes(m.rw); updateRes(); save(); renderMail();
  toast('우편 보상 수령! ' + fmtRw(m.rw));
}
$('#mailModal').addEventListener('click', e => { if (e.target.id === 'mailModal') closeOverlay('mailModal'); });
$('#rankModal').addEventListener('click', e => { if (e.target.id === 'rankModal') closeOverlay('rankModal'); });
$$('[data-close]').forEach(b => b.addEventListener('click', () => closeOverlay(b.dataset.close)));

function openSettings() {
  const b = $('#setBody');
  b.innerHTML = `
    <div class="st-row"><div class="grow">사운드<small>마을·전투 배경음과 스킬 보이스</small></div><button class="sw ${state.sound ? 'on' : ''}" id="swSound">${state.sound ? 'ON' : 'OFF'}</button></div>
    <div class="st-row"><div class="grow">화면 흔들림<small>치명타·필살 명중 시 화면이 살짝 흔들립니다 (기본 OFF 권장)</small></div><button class="sw ${state.shake ? 'on' : ''}" id="swShake">${state.shake ? 'ON' : 'OFF'}</button></div>
    <div class="st-row"><div class="grow">마을 풍경<small>현재: ${SKINS[state.skin].name} · 내 프로필에서 전환</small></div><button class="sw" id="swSkin">변경</button></div>
    <div class="st-row"><div class="grow">저장<small>진행 상황은 이 기기의 계정(${esc(currentUser || '')})에 자동 저장됩니다</small></div><button class="sw" id="swSave">지금 저장</button></div>
    <div class="st-row"><div class="grow">계정 · 자동 로그인<small>이 기기에서는 다음 접속 때 「${esc(currentUser || '')}」(으)로 바로 입장합니다 · 로그아웃하면 자동 로그인이 풀리고 입장 화면으로 돌아갑니다</small></div><button class="st-danger" id="swLogout">로그아웃</button></div>
    <div class="st-row"><div class="grow">게임 정보<small>도담록 · 오리지널 IP · 등급 N · R · SR · SSR</small></div><span style="font-size:14px;color:var(--muted)">v1.3.4</span></div>
    <div class="st-row" style="border:none"><div class="grow">처음부터<small>이 계정의 진행도를 지우고 새로 시작합니다</small></div><button class="st-danger" id="swReset">초기화</button></div>`;
  openOverlay('setModal');
  $('#swSound').addEventListener('click', () => {
    state.sound = !state.sound; updateRes(); save();
    if (state.sound) { BGM.unlock(); BGM.resume(); SFX.click(); } else { BGM.pauseAll(); stopVoices(); }
    openSettings();
  });
  $('#swShake').addEventListener('click', () => {
    state.shake = !state.shake; vib(10); save();
    toast(state.shake ? '화면 흔들림 켜짐' : '화면 흔들림 꺼짐', 1400);
    openSettings();
  });
  $('#swSkin').addEventListener('click', () => { SFX.click(); closeOverlay('setModal'); openProfile('scenery'); });
  $('#swSave').addEventListener('click', () => { saveNow(); SFX.coin(); toast('저장되었습니다.'); });
  const swLogout = $('#swLogout');
  if (swLogout) swLogout.addEventListener('click', () => { SFX.click(); closeOverlay('setModal'); logoutToTitle(); });
  let armed = false;
  $('#swReset').addEventListener('click', () => {
    if (!armed) { armed = true; $('#swReset').textContent = '정말 초기화?'; return; }
    try { if (currentUser) { localStorage.removeItem(acctKey(currentUser)); localStorage.removeItem(legacyAcctKey(currentUser)); } localStorage.removeItem('moon_garden_save_v2'); localStorage.removeItem('moon_garden_save_v1'); } catch (e) { }
    location.reload();
  });
}
$('#setModal').addEventListener('click', e => { if (e.target.id === 'setModal') closeOverlay('setModal'); });

/* back buttons */
$$('[data-back]').forEach(b => b.addEventListener('click', () => { SFX.click(); showScreen(b.dataset.back); updateRes(); }));

/* =====================================================================
   12.5 전투 3D 연출 — 세이메이 v3 GLB (원작 일러스트풍 언릿/셀 셰이딩 · Three.js 로컬 번들)
        WebGL 로드 실패 시 기존 2D 뒷모습(back_seimei.png)을 그대로 유지하는 폴백
   ===================================================================== */
/* =====================================================================
   12. Battle3D — v1.3 통합 3D 전투 무대
       세이메이·설녀·코하쿠·도깨비를 하나의 Three.js 3/4 사선 원근 씬에 배치
       · 대기: 제자리 걷기 금지 — 차분한 호흡·바람 흔들림만
       · 행동: 진형 앞으로 전진 → 고유 모션 → 자기 자리 복귀 (캐릭터별 무게감)
       · 부유 프롭: 설녀 얼음 결정·고드름+서리 안개 / 코하쿠 여우불 / 세이메이 부적 / 도깨비 엷은 기운
       · 상태: 결빙=반투명 얼음 결정+푸른 틴트+서리 입자 / 기절=노란 별·링 회전+띠용띠용 흔들림
   ===================================================================== */
/* 물러난 달빛 배경 위에서 또렷이 살아나는 쿨 문라이트 틴트 — 과한 흰 발광 없이 배경보다 밝게 */
/* v2.6 — 24인 v2 3D 모델 전원 투입(assets/models_v26/<id>.glb).
   인간형 19명 = 리깅(Running/Walking 클립) · 비인간형 5명(kohaku·yama·mengpo·shishio·enma) = 정적 GLB */
const B3D_MODELS = {
  sira:      { url: 'assets/models_v26/sira.glb',      tint: 0xd4e0eb },  /* 세이메이 */
  yukino:    { url: 'assets/models_v26/yukino.glb',    tint: 0xd0e4f6 },  /* 설녀 — 창백한 냉기 톤 */
  kohaku:    { url: 'assets/models_v26/kohaku.glb',    tint: 0xd8e0e8 },  /* 코하쿠 — 정적 */
  oni:       { url: 'assets/models_v26/oni.glb',       tint: 0xd4d6dc },  /* 적도깨비(아군 도깨비·적 e_oni 공용) */
  kagura:    { url: 'assets/models_v26/kagura.glb',    tint: 0xe4d6d4 },  /* 카구라 — 붉은 무녀복 */
  tenmaru:   { url: 'assets/models_v26/tenmaru.glb',   tint: 0xd4d8e8 },  /* 다이텐구 — 푸른 천구 */
  akatsuki:  { url: 'assets/models_v26/akatsuki.glb',  tint: 0xdcd0ca },  /* 자목동자 — 어두운 귀신 무사 */
  zashiki:   { url: 'assets/models_v26/zashiki.glb',   tint: 0xe6d8ca },  /* 좌부동자 — 붉은 도롱이 동자 */
  yama:      { url: 'assets/models_v26/yama.glb',      tint: 0xecdfd6 },  /* 산토끼 — 정적 */
  ubume:     { url: 'assets/models_v26/ubume.glb',     tint: 0xd6d4e4 },  /* 고획조 — 깃털 우산 어미 새 */
  mio:       { url: 'assets/models_v26/mio.glb',       tint: 0xe2d4d4 },  /* 삼미호 — 붉은 여우 소녀 */
  hiromasa:  { url: 'assets/models_v26/hiromasa.glb',  tint: 0xd8cfc4 },  /* 히로마사 — 활의 음양사 */
  /* v2.6 신규 12인 */
  shuten:    { url: 'assets/models_v26/shuten.glb',    tint: 0xdcd2e6 },  /* 주천동자 (Mixamo 54관절 리깅) */
  arakawa:   { url: 'assets/models_v26/arakawa.glb',   tint: 0xd6dcec },  /* 아라카와 */
  enma:      { url: 'assets/models_v26/enma.glb',      tint: 0xd8d4e0 },  /* 염라 — 정적 */
  ryomen:    { url: 'assets/models_v26/ryomen.glb',    tint: 0xe2d2cc },  /* 양면불 */
  shishio:   { url: 'assets/models_v26/shishio.glb',   tint: 0xe6dcd0 },  /* 시시오 — 4족 사슴 켄타우로스(정적) */
  aoandon:   { url: 'assets/models_v26/aoandon.glb',   tint: 0xcfe0ea },  /* 청행등 */
  momo:      { url: 'assets/models_v26/momo.glb',      tint: 0xf0d8d8 },  /* 모모카 */
  shiro_mujo:{ url: 'assets/models_v26/shiro_mujo.glb', tint: 0xe0e2ee }, /* 백무상 */
  kuro_mujo: { url: 'assets/models_v26/kuro_mujo.glb', tint: 0xd0d0dc },  /* 흑무상 */
  mengpo:    { url: 'assets/models_v26/mengpo.glb',    tint: 0xdcd6e2 },  /* 맹파 — 정적 */
  inugami:   { url: 'assets/models_v26/inugami.glb',   tint: 0xdcd4d0 },  /* 이누가미 */
  hone_onna: { url: 'assets/models_v26/hone_onna.glb', tint: 0xe2dce4 }   /* 골녀 */
};
/* 개성 프로필: 이동 방식·속도·대기 호흡·시전 모션 (식신별 무게감) · size = 세이메이(1.0) 대비 상대 키 */
const B3D_PERSONA = {
  sira:   { move: 'walk',  speed: 150, anim: 'walk', animScale: 0.85, stepPx: 62, hover: 0.0,  bobAmp: 0.022, bobFreq: 1.3, sway: 0.022, yawSway: 0.038, lean: 0.03 },
  yukino: { move: 'walk',  speed: 175, anim: 'walk', animScale: 0.95, stepPx: 66, hover: 0.03, bobAmp: 0.04,  bobFreq: 1.1,  sway: 0.026, yawSway: 0.05,  lean: 0.06 },
  kohaku: { move: 'run',   speed: 300, anim: 'run',  animScale: 1.22, stepPx: 82, hover: 0.0,  bobAmp: 0.048, bobFreq: 3.0,  sway: 0.016, yawSway: 0.05,  lean: 0.09 },
  oni:    { move: 'run',   speed: 190, anim: 'run',  animScale: 1.45, stepPx: 70, hover: 0.0,  bobAmp: 0.036, bobFreq: 2.0,  sway: 0.055, yawSway: 0.045, lean: 0.08 },
  /* 기존 12인 (v2 리깅 모델 기준) */
  kagura:   { move: 'walk',  speed: 180, anim: 'walk', animScale: 0.95, stepPx: 68, hover: 0.02, bobAmp: 0.034, bobFreq: 1.12, sway: 0.03,  yawSway: 0.05,  lean: 0.055, size: 0.96 },
  tenmaru:  { move: 'walk',  speed: 150, anim: 'walk', animScale: 0.86, stepPx: 62, hover: 0.04, bobAmp: 0.032, bobFreq: 1.25, sway: 0.022, yawSway: 0.04,  lean: 0.032, size: 1.03 },
  akatsuki: { move: 'walk',  speed: 138, anim: 'walk', animScale: 0.80, stepPx: 58, hover: 0.0,  bobAmp: 0.026, bobFreq: 1.35, sway: 0.02,  yawSway: 0.032, lean: 0.036, size: 1.04 },
  zashiki:  { move: 'walk',  speed: 165, anim: 'walk', animScale: 1.15, stepPx: 54, hover: 0.0,  bobAmp: 0.034, bobFreq: 1.9,  sway: 0.03,  yawSway: 0.05,  lean: 0.045, size: 0.86 },
  yama:     { move: 'run',   speed: 205, anim: 'run',  animScale: 1.28, stepPx: 70, hover: 0.0,  bobAmp: 0.05,  bobFreq: 2.3,  sway: 0.028, yawSway: 0.055, lean: 0.075, size: 0.88 },
  ubume:    { move: 'walk',  speed: 170, anim: 'walk', animScale: 0.9,  stepPx: 62, hover: 0.03, bobAmp: 0.04,  bobFreq: 1.1,  sway: 0.028, yawSway: 0.045, lean: 0.06,  size: 0.99 },
  mio:      { move: 'run',   speed: 190, anim: 'run',  animScale: 1.05, stepPx: 64, hover: 0.02, bobAmp: 0.04,  bobFreq: 1.6,  sway: 0.03,  yawSway: 0.05,  lean: 0.06,  size: 0.95 },
  hiromasa: { move: 'walk',  speed: 148, anim: 'walk', animScale: 0.9,  stepPx: 62, hover: 0.0,  bobAmp: 0.026, bobFreq: 1.35, sway: 0.022, yawSway: 0.038, lean: 0.035, size: 1.0 },
  /* v2.6 신규 12인 */
  shuten:    { move: 'walk',  speed: 150, anim: 'walk', animScale: 0.88, stepPx: 62, hover: 0.01, bobAmp: 0.028, bobFreq: 1.3,  sway: 0.022, yawSway: 0.04,  lean: 0.035, size: 1.0 },
  arakawa:   { move: 'walk',  speed: 152, anim: 'walk', animScale: 0.9,  stepPx: 62, hover: 0.0,  bobAmp: 0.026, bobFreq: 1.25, sway: 0.024, yawSway: 0.04,  lean: 0.036, size: 0.98 },
  enma:      { move: 'glide', speed: 170, anim: null,   animScale: 1.0,  stepPx: 64, hover: 0.06, bobAmp: 0.05,  bobFreq: 0.95, sway: 0.03,  yawSway: 0.05,  lean: 0.06,  size: 1.05 },
  ryomen:    { move: 'run',   speed: 195, anim: 'run',  animScale: 1.15, stepPx: 68, hover: 0.0,  bobAmp: 0.038, bobFreq: 1.8,  sway: 0.04,  yawSway: 0.05,  lean: 0.07,  size: 1.06 },
  shishio:   { move: 'run',   speed: 205, anim: 'run',  animScale: 1.3,  stepPx: 74, hover: 0.015, bobAmp: 0.046, bobFreq: 1.9,  sway: 0.022, yawSway: 0.045, lean: 0.05,  size: 1.02 },
  aoandon:   { move: 'glide', speed: 185, anim: null,   animScale: 1.0,  stepPx: 68, hover: 0.09, bobAmp: 0.05,  bobFreq: 1.05, sway: 0.03,  yawSway: 0.05,  lean: 0.07,  size: 0.97 },
  momo:      { move: 'walk',  speed: 162, anim: 'walk', animScale: 1.1,  stepPx: 54, hover: 0.0,  bobAmp: 0.034, bobFreq: 1.85, sway: 0.03,  yawSway: 0.05,  lean: 0.045, size: 0.9 },
  shiro_mujo:{ move: 'glide', speed: 180, anim: null,   animScale: 1.0,  stepPx: 66, hover: 0.055, bobAmp: 0.042, bobFreq: 1.1, sway: 0.026, yawSway: 0.045, lean: 0.06,  size: 0.98 },
  kuro_mujo: { move: 'glide', speed: 180, anim: null,   animScale: 1.0,  stepPx: 66, hover: 0.055, bobAmp: 0.042, bobFreq: 1.05, sway: 0.026, yawSway: 0.045, lean: 0.06,  size: 0.98 },
  mengpo:    { move: 'glide', speed: 160, anim: null,   animScale: 1.0,  stepPx: 60, hover: 0.04, bobAmp: 0.038, bobFreq: 1.15, sway: 0.028, yawSway: 0.045, lean: 0.05,  size: 0.96 },
  inugami:   { move: 'run',   speed: 200, anim: 'run',  animScale: 1.2,  stepPx: 68, hover: 0.0,  bobAmp: 0.04,  bobFreq: 2.0,  sway: 0.03,  yawSway: 0.05,  lean: 0.07,  size: 0.95 },
  hone_onna: { move: 'walk',  speed: 168, anim: 'walk', animScale: 0.95, stepPx: 64, hover: 0.04, bobAmp: 0.036, bobFreq: 1.2,  sway: 0.028, yawSway: 0.045, lean: 0.055, size: 1.0 }
};
/* v2.6: 정적 GLB(스킨·클립 없음) 5종 — 마을·전투에서 호흡/둥실/미세 기울기 절차 연출 파라미터 */
const B3D_STATIC = {
  kohaku:  { breathe: 0.03,  freq: 1.55, float: 0.02,  roll: 0.022, yaw: 0.05,  squash: 0.014 },
  yama:    { breathe: 0.036, freq: 1.9,  float: 0.025, roll: 0.024, yaw: 0.055, squash: 0.018 },
  mengpo:  { breathe: 0.028, freq: 0.95, float: 0.04,  roll: 0.016, yaw: 0.04,  squash: 0.01 },
  shishio: { breathe: 0.024, freq: 1.15, float: 0.012, roll: 0.02,  yaw: 0.035, squash: 0.01 },
  enma:    { breathe: 0.032, freq: 0.8,  float: 0.05,  roll: 0.014, yaw: 0.045, squash: 0.01 }
};
/* 스킨드 메시(clone) — 본·스켈레톤 참조를 복제본 안으로 다시 연결 */
function b3dCloneSkinned(source) {
  const sourceLookup = new Map(), cloneLookup = new Map();
  const clone = source.clone();
  const walk = (a, b) => { sourceLookup.set(b, a); cloneLookup.set(a, b); const ca = a.children, cb = b.children; for (let i = 0; i < ca.length; i++) walk(ca[i], cb[i]); };
  walk(source, clone);
  clone.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const src = sourceLookup.get(node);
    const srcBones = src.skeleton.bones;
    node.skeleton = src.skeleton.clone();
    node.bindMatrix.copy(src.bindMatrix);
    node.skeleton.bones = srcBones.map(b => cloneLookup.get(b));
    node.bind(node.skeleton, node.bindMatrix);
  });
  return clone;
}

const Battle3D = {
  supported: !!(window.THREE && THREE.GLTFLoader && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } })()),
  loading: false, ready: false, failed: false, active: false,
  renderer: null, scene: null, camera: null, canvas: null,
  tpl: {}, actors: [], raf: 0, lastT: 0, t: 0, tex: {},
  camPos: [0, 7.6, 12.2], camLook: [0, 0.72, -0.15],   /* 높은 3/4 사선(≈29°) — 원작 전투 카메라 구도 */

  /* ---------- 초기화 ---------- */
  ensureRenderer() {
    if (this.renderer) return true;
    if (!this.supported) return false;
    try {
      const c = $('#battle3dCanvas'); if (!c) { this.supported = false; return false; }
      this.canvas = c;
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      r.setSize(1280, 720, false);
      r.setClearColor(0x000000, 0);
      r.outputEncoding = THREE.sRGBEncoding;
      r.toneMapping = THREE.NoToneMapping;
      this.renderer = r;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(30, 1280 / 720, 0.1, 80);
      this.camera.position.set(this.camPos[0], this.camPos[1], this.camPos[2]);
      this.camera.lookAt(this.camLook[0], this.camLook[1], this.camLook[2]);
      this.camera.updateMatrixWorld();
      this.tex.soft = this.makeSoftTex();
      this.tex.talisman = this.makeTalismanTex();
      return true;
    } catch (e) { console.warn('battle3d webgl init failed', e); this.supported = false; return false; }
  },
  makeSoftTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  },
  makeTalismanTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#ffeaae'; x.fillRect(0, 0, 64, 160);
    x.strokeStyle = '#c2843a'; x.lineWidth = 5; x.strokeRect(3, 3, 58, 154);
    x.fillStyle = '#b3262c';
    x.beginPath(); x.arc(32, 40, 14, 0, 6.283); x.fill();
    x.fillRect(26, 64, 12, 18); x.fillRect(26, 92, 12, 48);
    x.fillStyle = '#ffeaae'; x.beginPath(); x.arc(32, 40, 4.5, 0, 6.283); x.fill();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  },
  /* v2.6 — 지연 로딩(lazy-load) + 캐시: 전원(24인+적)을 한꺼번에 받지 않고 지금 화면에 필요한 캐릭터만 받는다 */
  loadKey(k, cb) {
    if (this.tpl[k]) { if (cb) cb(true); return; }
    if (this.tpl[k] === null && !((this._tries && this._tries[k]) < 2)) { if (cb) cb(false); return; }
    if (this.tpl[k] === null) delete this.tpl[k];   /* 일시 실패분 재시도 허용 */
    const cfg = B3D_MODELS[k]; if (!cfg) { this.tpl[k] = null; if (cb) cb(false); return; }
    if (!this._pending) this._pending = {};
    let q = this._pending[k];
    if (q) { if (cb) q.push(cb); return; }
    q = this._pending[k] = []; if (cb) q.push(cb);
    const done = () => {
      const list = this._pending[k] || []; delete this._pending[k];
      const okm = !!this.tpl[k];
      if (!okm) {
        /* 일시적 네트워크 오류면 한 번 더 시도할 수 있게 요청 표시를 지운다(무한 재시도 방지: 최대 2회) */
        this._tries = this._tries || {};
        this._tries[k] = (this._tries[k] || 0) + 1;
        if (this._wantSet) delete this._wantSet[k];
      }
      try { window.dispatchEvent(new CustomEvent('b3d:model', { detail: { key: k, ok: okm } })); } catch (e) { }
      list.forEach(fn => { try { fn(okm); } catch (e) { } });
    };
    try {
      const loader = this._loader || (this._loader = new THREE.GLTFLoader());
      loader.load(cfg.url, (gltf) => {
        try { this.prepareModel(k, gltf); } catch (e) { console.warn('b3d prepare failed', k, e); this.tpl[k] = null; }
        done();
      }, undefined, (err) => { console.warn('b3d load failed', k, err); this.tpl[k] = null; done(); });
    } catch (e) { console.warn('b3d loader error', k, e); this.tpl[k] = null; done(); }
  },
  want(keys, cb) {
    if (!this.ensureRenderer()) { this.failed = true; return; }
    if (!this._wantSet) this._wantSet = {};
    const need = [];
    (keys || []).forEach(k => {
      if (!k || !B3D_MODELS[k]) return;
      if (this.tpl[k]) return;
      if (this.tpl[k] === null && !((this._tries && this._tries[k]) < 2)) return;
      if (this.tpl[k] === null) delete this.tpl[k];
      if (this._wantSet[k]) return;
      this._wantSet[k] = 1; need.push(k);
    });
    if (!need.length) { if (cb) cb(); return; }
    let left = need.length;
    need.forEach(k => this.loadKey(k, () => {
      left--;
      if (left > 0) return;
      if (Object.keys(this.tpl).some(x => this.tpl[x])) this.ready = true;
      if (cb) cb();
    }));
  },
  totalModels() { return Object.keys(B3D_MODELS).length; },
  loadedCount() { return Object.keys(this.tpl || {}).filter(k => this.tpl[k]).length; },
  /* 지금 화면에 실제로 나오는 캐릭터 키만 모은다 (마을 캐스트 · 전투 출전/적) */
  neededKeys() {
    const out = [];
    const add = (k) => { if (k && B3D_MODELS[k] && out.indexOf(k) < 0) out.push(k); };
    try {
      if (typeof curScreen !== 'undefined' && curScreen === 'battle' && B) {
        (B.allies || []).forEach(u => add(u && u.charId));
        (B.enemies || []).forEach(u => { if (u) add(this.enemyKeyOf(u)); });
      } else {
        const box = document.getElementById('cyCast');
        if (box) {
          box.querySelectorAll('.cast-fig[data-cid]').forEach(el => add(el.dataset.cid));
          if (box.querySelector('.cy-kohaku')) add('kohaku_npc');
        }
        add((typeof state !== 'undefined' && state && state.avatar) ? state.avatar : 'sira');
      }
    } catch (e) { }
    if (!out.length) out.push('sira');
    return out;
  },
  enemyKeyOf(u) {
    if (!u) return null;
    try { if (window.V23 && V23.enemyModelKey) return V23.enemyModelKey(u.ref); } catch (e) { }
    return (u.ref === 'e_oni' && this.tpl.oni) ? 'oni' : null;
  },
  load() {
    if (this.loading) return;
    if (!this.ensureRenderer()) { this.failed = true; return; }
    const keys = this.neededKeys().filter(k => B3D_MODELS[k]);
    const fresh = keys.filter(k => this.tpl[k] === undefined && !(this._pending && this._pending[k]));
    if (!fresh.length) {
      if (keys.some(k => this.tpl[k])) { this.ready = true; if (curScreen === 'battle' && B && !this.active) this.attach(); }
      else if (!this.failed) { /* 아직 로딩 중인 키가 있음 → 완료 이벤트에서 ready 처리 */ }
      return;
    }
    this.loading = true;
    this.want(fresh, () => {
      this.loading = false;
      if (Object.keys(this.tpl).some(k => this.tpl[k])) {
        this.ready = true;
        if (curScreen === 'battle' && B && !this.active) this.attach();
      } else this.failed = true;
    });
  },
  prepareModel(k, gltf) {
    const root = gltf.scene;
    root.traverse(o => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.frustumCulled = false;
        const old = o.material; const map = old && old.map ? old.map : null;
        if (map) { map.encoding = THREE.sRGBEncoding; map.flipY = false; map.needsUpdate = true; }
        /* 원작 일러스트풍 언릿/셀: 과한 광택·흰 발광 없이 텍스처 색 그대로 */
        o.material = new THREE.MeshBasicMaterial({ map: map, color: 0xffffff, side: THREE.DoubleSide, skinning: true, toneMapped: false });
        o.renderOrder = 2;
      }
    });
    /* v2.6: 스킨드 메시는 Box3.setFromObject(기하 bbox×노드 행렬)가 실제 렌더 크기와 다르다
       (v2 24인 리깅 GLB: Armature 0.01·mesh 0.01·inverseBind 100배 → 실제 스킨드 키는 1.9).
       boneTransform으로 실제 스킨드 정점을 샘플링해 정확한 키로 정규화한다. */
    let box = new THREE.Box3();
    let skinned = false;
    try {
      root.updateMatrixWorld(true);
      const v = new THREE.Vector3();
      root.traverse(o => {
        if (o.isSkinnedMesh) {
          skinned = true;
          const pos = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
          if (!pos) return;
          const step = Math.max(1, Math.floor(pos.count / 300));
          for (let i = 0; i < pos.count; i += step) {
            v.fromBufferAttribute(pos, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld);
            box.expandByPoint(v);
          }
        } else if (o.isMesh) {
          if (o.geometry && o.geometry.computeBoundingBox) o.geometry.computeBoundingBox();
          const gb = o.geometry && o.geometry.boundingBox;
          if (gb) { const b2 = gb.clone().applyMatrix4(o.matrixWorld); box.union(b2); }
        }
      });
    } catch (e) { skinned = false; }
    if (!isFinite(box.min.y) || !isFinite(box.max.y) || box.max.y - box.min.y < 1e-4) box = new THREE.Box3().setFromObject(root);
    const h = (box.max.y - box.min.y) || 1.9;
    const sc = 1.9 / h;
    root.scale.setScalar(sc);
    root.position.set(0, -(box.min.y || 0) * sc, 0);
    const clips = {};
    (gltf.animations || []).forEach(cl => { clips[cl.name] = cl; });
    const walkClip = clips['Walking'] || clips['Running'] || null;
    const idleT = walkClip ? this.findIdleTime(root, walkClip) : 0;
    this.tpl[k] = { root, clips, idleT, normH: h, normSc: sc, skinned: skinned };
  },
  /* 걷기 클립에서 좌우 발이 가장 가깝게 모이는(다리가 교차하는) 시점 = 차분히 서 있는 대기 자세 */
  findIdleTime(root, clip) {
    try {
      const mixer = new THREE.AnimationMixer(root);
      const act = mixer.clipAction(clip); act.play();
      /* GLTFLoader가 노드 이름의 ':'를 제거하므로(mixamorigLeftFoot) 이름 끝으로 찾는다 */
      let lf = null, rf = null;
      root.traverse(o => {
        if (!o.isBone && !o.name) return;
        if (/LeftFoot$/i.test(o.name) || /LeftToeBase$/i.test(o.name)) lf = lf || o;
        if (/RightFoot$/i.test(o.name) || /RightToeBase$/i.test(o.name)) rf = rf || o;
      });
      let best = 0, bestD = 1e9;
      const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
      if (lf && rf) {
        const N = 32;
        for (let i = 0; i < N; i++) {
          const t = clip.duration * i / N;
          mixer.setTime(t); root.updateMatrixWorld(true);
          lf.getWorldPosition(v1); rf.getWorldPosition(v2);
          const d = Math.hypot(v1.x - v2.x, v1.z - v2.z);
          if (d < bestD) { bestD = d; best = t; }
        }
      }
      act.stop(); mixer.stopAllAction();
      return best;
    } catch (e) { return 0; }
  },

  /* ---------- 투영 유틸 (1280x720 디자인 px ↔ 월드) ---------- */
  worldFromScreen(sx, sy) {
    const v = new THREE.Vector3((sx / 1280) * 2 - 1, -((sy / 720) * 2 - 1), 0.5).unproject(this.camera);
    const dir = v.sub(this.camera.position).normalize();
    const t = -this.camera.position.y / (dir.y || -1);
    return { x: this.camera.position.x + dir.x * t, z: this.camera.position.z + dir.z * t };
  },
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * 1280, y: (-v.y * 0.5 + 0.5) * 720 };
  },
  /* 큰 달이 화면 왼쪽 위에 있으므로, 지면 그림자는 오른쪽 아래로 길게 뻗는다 (화면 px 기준 방향 → 월드 x,z + 그룹 yaw) */
  shadowDir() {
    if (this._shDir) return this._shDir;
    const a = this.worldFromScreen(560, 436), b = this.worldFromScreen(800, 548);
    let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    this._shDir = { dx, dz, yaw: Math.atan2(-dx, -dz) };
    return this._shDir;
  },
  softMat(color, opacity, additive) {
    return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  },

  /* ---------- 무대 구성 ---------- */
  actorOf(u) { return (u && u._a3) ? u._a3 : null; },
  profile(u) { const a = this.actorOf(u); return a ? a.key : null; },
  keyFor(u) { if (!u) return null; if (u.side === 'ally') return this.tpl[u.charId] ? u.charId : null; const k = this.enemyKeyOf(u); return (k && this.tpl[k]) ? k : null; },
  centroid(list) { if (!list.length) return { x: 640, y: 500 }; let x = 0, y = 0; list.forEach(a => { x += a.curSx; y += a.curSy; }); return { x: x / list.length, y: y / list.length }; },
  focusFeet(list) {
    const pts = (list || []).filter(u => u && u.el).map(u => { const a = this.actorOf(u); return a ? { x: a.curSx, y: a.curSy } : unitFeetPos(u); });
    if (!pts.length) return { x: 640, y: 520 };
    let x = 0, y = 0; pts.forEach(p => { x += p.x; y += p.y; });
    return { x: x / pts.length, y: y / pts.length };
  },
  feetOf(u) { const a = this.actorOf(u); return a ? { x: a.curSx, y: a.curSy } : unitFeetPos(u); },

  attach() {
    if (!this.ready || !B || !this.renderer) return;
    this.detach();
    this.actors = [];
    const add = (u) => { const k = this.keyFor(u); if (k) { const a = this.makeActor(u, k); if (a) this.actors.push(a); } };
    B.allies.forEach(add); B.enemies.forEach(add);
    /* v1.5: 3D 모델이 아직 없는 아군(삼미호·히로마사 — 메시 리깅 대기)은 앞모습 A포즈 컷아웃 대신
       어둠 실루엣 토큰으로 통일해 뒤모습 3D 식신들과 방향감이 어긋나지 않게 한다 */
    B.allies.forEach(u => { if (!u._a3 && u.el) u.el.classList.add('v15-sil'); });
    if (!this.actors.length) return;
    /* 진형 방향(원작 구도):
       · 아군 = 화면 안쪽(위쪽)으로 등을 보이며 오른쪽 위 적 궁으로 살짝 틀어진 3/4 뒷모습
         (왼쪽 가장자리일수록 안쪽으로 더 틀어 오른쪽을 향함 — 옆모습 금지)
       · 적군 = 화면 밖(아래 왼쪽) 아군을 향한 3/4 정면 */
    this.actors.forEach(a => {
      if (a.unit.side === 'ally') {
        const t = clamp((420 - a.home.sx) / 320, 0, 1);
        a.home.yaw = 2.96 - t * 0.44;      /* ≈ 2.52(왼쪽 바깥) ~ 2.96(안쪽) rad : 등 뒤 3/4 시점, 축 너머 적군 쪽 */
      } else {
        const t = clamp((a.home.sx - 660) / 210, 0, 1);
        a.home.yaw = -0.96 - t * 0.10;     /* ≈ -0.96 ~ -1.06 rad : 토리이 길목에서 왼쪽 아래(아군·카메라)를 향한 3/4 정면 */
      }
      a.yaw = a.home.yaw; a.yawT = a.home.yaw;
    });
    this.active = true; this.lastT = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t));
  },
  detach() {
    this.active = false;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    this.actors.forEach(a => this.disposeActor(a));
    this.actors = [];
    if (B) [].concat(B.allies, B.enemies).forEach(u => { u._a3 = null; if (u.slotEl) u.slotEl.classList.remove('has3d'); if (u.el) u.el.classList.remove('has3d', 'v15-sil'); });
  },
  disposeActor(a) {
    try {
      if (a.root && a.root.parent) a.root.parent.remove(a.root);
      if (a.castG && a.castG.parent) a.castG.parent.remove(a.castG);
      (a.owned || []).forEach(o => { try { if (o && o.dispose) o.dispose(); } catch (e) { } });
      (a.mats || []).forEach(m => { try { m.dispose(); } catch (e) { } });
    } catch (e) { }
    a.unit._a3 = null;
  },

  makeActor(u, key) {
    const tpl = this.tpl[key]; if (!tpl) return null;
    const cfg = B3D_MODELS[key], P = B3D_PERSONA[key];
    const slot = u.slotCfg || { x: 600, y: 560, h: 180, w: 132 };
    const homeW = this.worldFromScreen(slot.x, slot.y);
    const p0 = this.project(homeW.x, 0, homeW.z), p1 = this.project(homeW.x, 1.9, homeW.z);
    const scale = slot.h / Math.max(8, (p0.y - p1.y));

    const model = b3dCloneSkinned(tpl.root);
    const mats = [];
    model.traverse(o => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.material = o.material.clone();
        o.material.color.setHex(cfg.tint); o.material.toneMapped = false; o.material.skinning = true;
        o.frustumCulled = false; o.renderOrder = 2; mats.push(o.material);
      }
    });
    /* 도깨비(N급)는 살짝 더 작고 통통하게 (키 -6% · 폭 +8%) · v1.5 식신별 상대 키(size) 반영 */
    const sizeM = P.size || 1;
    const sx2 = (key === 'oni' ? 1.08 : 1) * sizeM, sy2 = (key === 'oni' ? 0.94 : 1) * sizeM;
    /* v1.3.4 / v2.6: 본 추출 — Mixamo 54관절(shuten: mixamorig:*)·Meshy API 24관절(Spine01/Spine02/neck) 모두 공통 매핑 */
    const bones = {};
    model.traverse(o => {
      if (!o.isBone) return;
      const nm = String(o.name || '').toLowerCase();
      let hit = null;
      if (/righthand$/.test(nm)) hit = 'RightHand';
      else if (/lefthand$/.test(nm)) hit = 'LeftHand';
      else if (/rightforearm$/.test(nm)) hit = 'RightForeArm';
      else if (/leftforearm$/.test(nm)) hit = 'LeftForeArm';
      else if (/rightarm$/.test(nm)) hit = 'RightArm';
      else if (/leftarm$/.test(nm)) hit = 'LeftArm';
      else if (/rightshoulder$/.test(nm)) hit = 'RightShoulder';
      else if (/leftshoulder$/.test(nm)) hit = 'LeftShoulder';
      else if (/spine0?2$/.test(nm)) hit = 'Spine2';
      else if (/spine0?1$/.test(nm)) hit = 'Spine1';
      else if (/spine$/.test(nm)) hit = 'Spine';
      else if (/neck$/.test(nm)) hit = 'Neck';
      else if (/head$/.test(nm)) hit = 'Head';
      else if (/hips$/.test(nm)) hit = 'Hips';
      if (hit && !bones[hit]) bones[hit] = o;
    });
    const root = new THREE.Group();
    root.add(model);
    root.scale.set(scale * sx2, scale * sy2, scale * sx2);
    root.rotation.order = 'YXZ';
    root.position.set(homeW.x, 0, homeW.z);
    this.scene.add(root);

    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    if (tpl.clips['Walking']) actions.walk = mixer.clipAction(tpl.clips['Walking']);
    if (tpl.clips['Running']) actions.run = mixer.clipAction(tpl.clips['Running']);
    if (tpl.clips['mage_soell_cast']) { actions.cast = mixer.clipAction(tpl.clips['mage_soell_cast']); actions.cast.setLoop(THREE.LoopOnce, 1); actions.cast.clampWhenFinished = true; }
    /* v1.5: oni_v4_anim.glb 의 실제 Attack · Hit_Reaction 클립 */
    if (tpl.clips['Attack']) { actions.attack = mixer.clipAction(tpl.clips['Attack']); actions.attack.setLoop(THREE.LoopOnce, 1); actions.attack.clampWhenFinished = true; }
    if (tpl.clips['Hit_Reaction']) { actions.hit = mixer.clipAction(tpl.clips['Hit_Reaction']); actions.hit.setLoop(THREE.LoopOnce, 1); actions.hit.clampWhenFinished = true; }
    const idleClip = tpl.clips['Walking'] || tpl.clips['Running'] || tpl.clips['mage_soell_cast']; 
    actions.idle = mixer.clipAction(idleClip);

    const a = {
      key, persona: P, unit: u, root, model, mats, mixer, actions, curName: '', curAct: null,
      idleT: tpl.idleT || 0, baseTint: cfg.tint, frozen: false, phase: Math.random() * 6.283,
      home: { sx: slot.x, sy: slot.y, wx: homeW.x, wz: homeW.z, yaw: 0 },
      wx: homeW.x, wz: homeW.z, scale, scaleY: scale * sy2,
      yaw: 0, yawT: 0, rise: 0, riseT: 0, mvAmt: 0,
      mv: null, castFx: null, spin: 0, hopT: null, leanT: null, strike: null, hitT: 0, hitAmp: 0.12, ko: null, dead: false,
      props: [], propG: null, fxG: null, ice: null, star: null, ringGold: null, ringBad: null, shield: null,
      burst: null, burstAge: 9, burstLife: 1, castRing: null, castG: null, castM: null, castMat: null,
      curSx: slot.x, curSy: slot.y, curTop: slot.y - slot.h, lastMist: 0, owned: [],
      bones, boneBase: null, baseSX: scale * sx2, baseSY: scale * sy2, windup: null
    };
    u._a3 = a;
    if (u.el) u.el.classList.add('has3d');
    if (u.slotEl) u.slotEl.classList.add('has3d');
    this.buildProps(a);
    this.buildStatusFx(a);
    /* 발밑 접지 그림자(진하고 넓은 AO) + 은은한 접지 링 (돌바닥·흙길에 확실히 딛고 선 느낌) */
    const csg = new THREE.PlaneGeometry(1, 1);
    const csm = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    const cshadow = new THREE.Mesh(csg, csm); cshadow.rotation.x = -Math.PI / 2; cshadow.position.y = 0.012; cshadow.scale.set(1.56, 1.14, 1); root.add(cshadow); a.owned.push(csg, csm);
    /* 한 겹 더 작고 진한 접지 코어 — 발바닥 바로 밑을 단단히 조여 준다 */
    const csm2 = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false });
    const ccore = new THREE.Mesh(csg, csm2); ccore.rotation.x = -Math.PI / 2; ccore.position.y = 0.013; ccore.scale.set(0.86, 0.62, 1); root.add(ccore); a.owned.push(csm2);
    const crgeo = new THREE.RingGeometry(0.33, 0.36, 26);
    const crmat = new THREE.MeshBasicMaterial({ color: 0x9cc6d6, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const cring = new THREE.Mesh(crgeo, crmat); cring.rotation.x = -Math.PI / 2; cring.position.y = 0.016; root.add(cring); a.owned.push(crgeo, crmat);
    a.contactShadow = cshadow; a.contactCore = ccore; a.contactRing = cring;
    /* 달빛(화면 왼쪽 위 큰 달) 방향의 길게 드리우는 지면 그림자 — 월드 좌표계에 고정(캐릭터가 돌아도 방향 유지) */
    const shd = this.shadowDir();
    const shg = new THREE.PlaneGeometry(1, 1); shg.translate(0, 0.5, 0);   /* 발밑에서 바깥(+Y)으로 뻗는 길쭉한 타원 */
    const shm = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    const shMesh = new THREE.Mesh(shg, shm); shMesh.rotation.x = -Math.PI / 2; shMesh.scale.set(1.34, 2.3, 1);
    const shG = new THREE.Group(); shG.rotation.y = shd.yaw; shG.add(shMesh); shG.position.set(homeW.x, 0.006, homeW.z); this.scene.add(shG);
    a.castG = shG; a.castM = shMesh; a.castMat = shm; a.owned.push(shg, shm);
    this.setAct(a, 'idle', 0);
    return a;
  },

  /* ---------- 캐릭터별 떠다니는 3D 프롭 (N/R 담백 · SR 은은 · SSR 화려) ---------- */
  buildProps(a) {
    const G = new THREE.Group(); a.root.add(G); a.propG = G;
    if (a.key === 'yukino') {
      /* 설녀: 반투명 얼음 결정 4 + 고드름 2 (총 6개) 부유/회전 + 발밑 서리 안개 */
      for (let i = 0; i < 6; i++) {
        const isIcicle = i >= 4;
        const geo = isIcicle ? new THREE.ConeGeometry(0.036, 0.27, 5) : new THREE.OctahedronGeometry(0.085, 0);
        const mat = this.softMat(isIcicle ? 0xbfe4fa : 0xa8d8f2, isIcicle ? 0.5 : 0.42, false);
        const m = new THREE.Mesh(geo, mat);
        if (isIcicle) { m.rotation.x = Math.PI; m.scale.set(0.85, 0.88, 0.85); } else m.scale.set(0.58, 1.85, 0.58);
        G.add(m); a.owned.push(geo, mat);
        a.props.push({ m, r: 0.46 + (i % 3) * 0.11, h: 0.62 + i * 0.2, spd: (i % 2 ? -1 : 1) * (0.26 + i * 0.045), ph: i * 1.05, spin: 0.45 + i * 0.1 });
      }
      const mg = new THREE.PlaneGeometry(1.55, 1.55);
      const mm = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xcfe9ff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const mist = new THREE.Mesh(mg, mm); mist.rotation.x = -Math.PI / 2; mist.position.y = 0.035; G.add(mist); a.owned.push(mg, mm);
      a.mist = mist;
    } else if (a.key === 'kohaku') {
      /* 코하쿠: 작은 여우불 3개 부유 */
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group();
        const core = new THREE.SphereGeometry(0.048, 10, 8);
        const cm = new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffe9a8 : 0xc8fff2, toneMapped: false });
        g.add(new THREE.Mesh(core, cm));
        const hg = new THREE.PlaneGeometry(0.4, 0.4);
        const hm = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: i === 1 ? 0xffd98a : 0x7ff0d8, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const halo = new THREE.Mesh(hg, hm); g.add(halo);
        G.add(g); a.owned.push(core, cm, hg, hm);
        a.props.push({ g, halo, r: 0.5 + i * 0.09, h: 0.86 + i * 0.27, spd: (i % 2 ? -1 : 1) * (0.55 + i * 0.1), ph: i * 2.1, wisp: true });
      }
    } else if (a.key === 'sira') {
      /* 세이메이(v1.3.1): 떠다니는 종이 부적 프롭 제거 — 뒤에서 옆면을 보면 얇은 금색 막대로, 앞면을 보면 낯선 주황 사각형으로 보여 어색했다.
         이제 아주 작고 은은한 금빛 티끌만 몸 둘레 바깥을 천천히 떠돈다 (SSR) */
      for (let i = 0; i < 6; i++) {
        const g = new THREE.PlaneGeometry(0.058, 0.058);
        const m = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xffe6a8, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const mk = new THREE.Mesh(g, m); G.add(mk); a.owned.push(g, m);
        a.props.push({ m: mk, r: 0.74 + (i % 3) * 0.12, h: 0.66 + (i * 0.21) % 1.16, spd: (i % 2 ? -1 : 1) * (0.16 + i * 0.025), ph: i * 1.3, mote: true });
      }
    } else if (a.key === 'oni') {
      /* 도깨비(N급): 엷은 붉은 기운 몇 점 — 소박하게 */
      for (let i = 0; i < 7; i++) {
        const g = new THREE.PlaneGeometry(0.11, 0.11);
        const m = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xd4583e, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
        const mk = new THREE.Mesh(g, m); G.add(mk); a.owned.push(g, m);
        a.props.push({ m: mk, r: 0.3 + (i % 3) * 0.15, h: 0.14 + i * 0.1, spd: (i % 2 ? -1 : 1) * 0.15, ph: i * 0.9, dust: true });
      }
    }
  },

  /* ---------- 상태 시각화(3D) ---------- */
  buildStatusFx(a) {
    const G = new THREE.Group(); a.root.add(G); a.fxG = G;
    /* ── v1.3.2 빙결(원작 《음양사》 고증): 발밑 서리 안개 원반 위로 비대칭 뾰족 얼음 결정이 솟아오른다 ──
       반투명 청록빛 얼음 기둥 여러 개가 몸을 둘러싸고, 흰-청 하이라이트 모서리(EdgesGeometry)로 또렷하게 번쩍인다 */
    const ice = new THREE.Group(); ice.visible = false; G.add(ice);
    /* 부드러운 서리 안개 원형 바닥(2겹) + 서리 고리 */
    const mstG = new THREE.PlaneGeometry(1.62, 1.62);
    const mstM = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xbfe8ff, transparent: true, opacity: 0.66, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const iceMist = new THREE.Mesh(mstG, mstM); iceMist.rotation.x = -Math.PI / 2; iceMist.position.y = 0.028; ice.add(iceMist);
    const mstG2 = new THREE.PlaneGeometry(1.0, 1.0);
    const mstM2 = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xf4fcff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const iceMist2 = new THREE.Mesh(mstG2, mstM2); iceMist2.rotation.x = -Math.PI / 2; iceMist2.position.y = 0.034; ice.add(iceMist2);
    const iceRingG = new THREE.RingGeometry(0.36, 0.42, 26);
    const iceRingM = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const iceRing = new THREE.Mesh(iceRingG, iceRingM); iceRing.rotation.x = -Math.PI / 2; iceRing.position.y = 0.03; ice.add(iceRing);
    /* 캐릭터에 감도는 냉기 아우라 (가산 혼합 청록 빛살) */
    const auraG = new THREE.PlaneGeometry(1.28, 1.95);
    const auraM = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0x4fb6ff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    const aura = new THREE.Mesh(auraG, auraM); aura.position.y = 0.98; ice.add(aura);
    /* 비대칭으로 솟아오른 뾰족 얼음 결정들 — 5각 뿔대(위로 뾰족) + 흰-청 모서리 라인 */
    const crysGeo = new THREE.ConeGeometry(0.155, 1, 5, 1); crysGeo.translate(0, 0.5, 0);
    const crysEdge = new THREE.EdgesGeometry(crysGeo);
    const crysM1 = new THREE.MeshBasicMaterial({ color: 0x63c8ff, transparent: true, opacity: 0.52, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const crysM2 = new THREE.MeshBasicMaterial({ color: 0xbdeaff, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const edgeM = new THREE.LineBasicMaterial({ color: 0xf4feff, transparent: true, opacity: 0.95, toneMapped: false });
    /* [각도, 반지름, 높이, 굵기, 기울기x, 기울기z] — 높이·굵기를 일부러 제각각(비대칭)으로 */
    const crysSpec = [
      [0.15, 0.34, 1.90, 0.86, 0.05, 0.03],
      [0.95, 0.45, 1.34, 0.96, 0.20, -0.15],
      [1.75, 0.50, 0.78, 1.08, 0.30, 0.10],
      [2.55, 0.37, 1.58, 0.88, 0.12, 0.18],
      [3.35, 0.47, 1.06, 0.94, 0.24, -0.22],
      [4.15, 0.40, 1.72, 0.82, 0.08, 0.20],
      [4.95, 0.50, 0.60, 1.12, 0.32, -0.08],
      [5.65, 0.33, 1.24, 0.90, 0.16, 0.12],
      [1.30, 0.20, 0.52, 0.78, 0.42, 0.30],
      [2.10, 0.24, 0.44, 0.72, 0.40, -0.34]
    ];
    const crysShards = [];
    crysSpec.forEach(([ang, rr, hh, ww, tx2, tz2], i) => {
      const g = new THREE.Group();
      g.position.set(Math.cos(ang) * rr, 0, Math.sin(ang) * rr);
      g.rotation.order = 'YXZ'; g.rotation.set(tz2, ang * 1.3, tx2);
      const m = new THREE.Mesh(crysGeo, i % 3 === 0 ? crysM2 : crysM1); m.scale.set(ww, hh, ww); g.add(m);
      const e = new THREE.LineSegments(crysEdge, edgeM); e.scale.set(ww * 1.012, hh * 1.004, ww * 1.012); g.add(e);
      ice.add(g); crysShards.push(g);
    });
    const N = 18, pos = new Float32Array(N * 3), sp = [];
    for (let i = 0; i < N; i++) { const an = rnd(0, 6.283), rr = rnd(0.08, 0.54); pos[i * 3] = Math.cos(an) * rr; pos[i * 3 + 1] = rnd(0.05, 1.9); pos[i * 3 + 2] = Math.sin(an) * rr; sp.push(rnd(0.22, 0.55)); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sm = new THREE.PointsMaterial({ size: 0.055, color: 0xeaf9ff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, sizeAttenuation: true });
    const frost = new THREE.Points(sg, sm); ice.add(frost);
    a.ice = { g: ice, pts: sg, sp, mat: crysM1, mat2: crysM2, edge: edgeM, mist: mstM, mist2: mstM2, ringM: iceRingM, aura: auraM, shards: crysShards };
    a.owned.push(mstG, mstM, mstG2, mstM2, auraG, auraM, iceRingG, iceRingM, crysGeo, crysEdge, crysM1, crysM2, edgeM, sg, sm);

    /* ── v1.3.2 기절(원작 《음양사》 고증): 머리 위 가느다란 황금 궤도 링 2겹이 서로 반대로 돌고,
       작고 또렷한 오각 별(노랑-흰 빛)들이 궤도를 따라 매끄럽게 돈다 (+ 머리 흔들림은 updateActor에서) ── */
    const st = new THREE.Group(); st.visible = false; st.position.y = 2.12; G.add(st);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.046 : 0.112; const an = -Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(an) * rr, y = Math.sin(an) * rr; if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y); }
    starShape.closePath();
    const starGeo = new THREE.ShapeGeometry(starShape);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, side: THREE.DoubleSide, toneMapped: false });
    const starGlowGeo = new THREE.PlaneGeometry(0.30, 0.30);
    const starGlowMat = new THREE.MeshBasicMaterial({ map: this.tex.soft, color: 0xffdf66, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const mkOrbit = (R, tube, tiltX, tiltZ, nStars) => {
      const tilt = new THREE.Group(); tilt.rotation.set(tiltX, 0, tiltZ); st.add(tilt);
      const spin = new THREE.Group(); tilt.add(spin);
      const tg = new THREE.TorusGeometry(R, tube, 6, 34);
      const tm = new THREE.MeshBasicMaterial({ color: 0xffd65a, transparent: true, opacity: 0.9, toneMapped: false });
      const ring = new THREE.Mesh(tg, tm); ring.rotation.x = Math.PI / 2; spin.add(ring);
      const holders = [];
      for (let i = 0; i < nStars; i++) {
        const an = i * (Math.PI * 2 / nStars) + 0.35;
        const holder = new THREE.Group(); holder.position.set(Math.cos(an) * R, 0, Math.sin(an) * R); spin.add(holder);
        const glow = new THREE.Mesh(starGlowGeo, starGlowMat); holder.add(glow);
        const s = new THREE.Mesh(starGeo, starMat); s.position.z = 0.001; holder.add(s);
        holders.push(holder);
      }
      a.owned.push(tg, tm);
      return { tilt, spin, ring, holders };
    };
    const orb1 = mkOrbit(0.37, 0.011, 0.20, 0.0, 4);
    const orb2 = mkOrbit(0.27, 0.009, -0.22, 0.30, 3);
    a.star = { g: st, orb1, orb2 }; a.owned.push(starGeo, starMat, starGlowGeo, starGlowMat);

    /* 바닥 링: 버프(금) / 디버프(주홍·보라) */
    const ringGeo = new THREE.RingGeometry(0.46, 0.54, 28);
    const gm = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const gr = new THREE.Mesh(ringGeo, gm); gr.rotation.x = -Math.PI / 2; gr.position.y = 0.02; gr.visible = false; G.add(gr);
    const bm = new THREE.MeshBasicMaterial({ color: 0xff7a55, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const br = new THREE.Mesh(ringGeo, bm); br.rotation.x = -Math.PI / 2; br.position.y = 0.025; br.visible = false; G.add(br);
    a.ringGold = gr; a.ringBad = br; a.owned.push(ringGeo, gm, bm);

    /* 보호막: 반투명 결계 돔 */
    const dg = new THREE.SphereGeometry(0.66, 18, 12);
    const dm = new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.17, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const dome = new THREE.Mesh(dg, dm); dome.position.y = 0.86; dome.scale.y = 1.42; dome.visible = false; G.add(dome);
    a.shield = { g: dome, mat: dm }; a.owned.push(dg, dm);

    /* 시전 파티클 버스트 */
    const N2 = 30, bp = new Float32Array(N2 * 3), bvel = [], bbase = [];
    for (let i = 0; i < N2; i++) {
      const an = Math.random() * 6.283, rr = 0.22 + Math.random() * 0.5;
      const x = Math.cos(an) * rr, y = 0.25 + Math.random() * 1.5, z = Math.sin(an) * rr;
      bp[i * 3] = x; bp[i * 3 + 1] = y; bp[i * 3 + 2] = z; bbase.push(x, y, z);
      bvel.push([Math.cos(an) * (0.3 + Math.random() * 0.8), 0.45 + Math.random() * 1.1, Math.sin(an) * (0.3 + Math.random() * 0.8)]);
    }
    const bg2 = new THREE.BufferGeometry(); bg2.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const bm2 = new THREE.PointsMaterial({ size: 0.085, color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
    const burst = new THREE.Points(bg2, bm2); burst.visible = false; G.add(burst);
    a.burst = { pts: burst, mat: bm2, geo: bg2, vel: bvel, base: bbase, N: N2 };
    a.owned.push(bg2, bm2);

    /* 시전 링 펄스 */
    const crg = new THREE.RingGeometry(0.44, 0.50, 40);
    const crm = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const cr = new THREE.Mesh(crg, crm); cr.rotation.x = -Math.PI / 2; cr.position.y = 0.03; cr.visible = false; G.add(cr);
    a.castRing = { m: cr, mat: crm, t: 0 }; a.owned.push(crg, crm);
  },

  /* ---------- 애니메이션 전환 ---------- */
  setAct(a, name, fade = 0.2) {
    const next = a.actions[name];
    if (a.curName === name && a.curAct === (next || null)) return;
    const prev = a.curAct;
    if (name !== 'idle') a.boneBase = null;   /* 클립이 본을 움직이는 동안은 절차적 본 포즈를 끔다 */
    if (next) {
      next.reset();
      if (name === 'idle') { next.time = a.idleT; next.paused = true; next.setEffectiveTimeScale(1); next.setLoop(THREE.LoopRepeat, Infinity); }
      else if (name === 'walk' || name === 'run') { next.paused = false; next.setEffectiveTimeScale(a.persona.animScale || 1); next.setLoop(THREE.LoopRepeat, Infinity); }
      else if (name === 'attack') { next.paused = false; next.setEffectiveTimeScale(1.7); next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
      else if (name === 'hit') { next.paused = false; next.setEffectiveTimeScale(2.1); next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
      else { next.paused = false; next.setEffectiveTimeScale(1.35); next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
      next.setEffectiveWeight(1);
      if (fade > 0 && prev) next.fadeIn(fade);
      next.play();
    }
    if (prev && prev !== next) { if (fade > 0) prev.fadeOut(fade); else prev.stop(); }
    a.curName = name; a.curAct = next || null;
  },
  endCast(a) {
    a.riseT = 0;
    if (a.curName === 'cast') this.setAct(a, 'idle', 0.25);
  },

  /* ---------- 행동 API ---------- */
  moveActor(a, tx, tz, dur, kind) {
    return new Promise(res => {
      if (a.ko) { res(); return; }
      if (a.mv && a.mv.resolve) { try { a.mv.resolve(); } catch (e) { } }
      a.mv = { fx: a.wx, fz: a.wz, tx, tz, t0: performance.now(), dur: Math.max(60, dur), kind, resolve: res };
      if (kind === 'walk') { if (a.actions.walk) this.setAct(a, 'walk', 0.16); else if (a.actions.run) this.setAct(a, 'run', 0.16); }
      else if (kind === 'run') { if (a.actions.run) this.setAct(a, 'run', 0.14); else if (a.actions.walk) this.setAct(a, 'walk', 0.14); }
      else if (kind === 'glide') { this.setAct(a, 'idle', 0.18); }   /* 설녀: 다리는 그대로, 부유 활강 */
    });
  },
  async advance(u, opt = {}) {
    const a = this.actorOf(u);
    if (!a) { u.el.classList.add(u.side === 'ally' ? 'lunge-right' : 'lunge-left'); await sl(200); return; }
    if (a.ko) return;
    const P = a.persona;
    let tx, ty;
    if (opt.tx != null) { tx = opt.tx; ty = opt.ty; }
    else {
      const dist = opt.px != null ? opt.px : P.stepPx;
      /* 바라보는 정면(화면 안쪽)을 따라 한 걸음 전진 — 모델 정면 +Z, 화면 방향 = (sin yaw, cos yaw) */
      tx = a.home.sx + Math.sin(a.home.yaw) * dist; ty = a.home.sy + Math.cos(a.home.yaw) * dist;
    }
    const dist = Math.hypot(tx - a.home.sx, ty - a.home.sy);
    const w = this.worldFromScreen(tx, ty);
    const spd = opt.speed || P.speed;
    const dur = Math.max(150, dist / spd * 1000 / SPEED());
    await this.moveActor(a, w.x, w.z, dur, opt.kind || P.move);
  },
  async retreat(u) {
    const a = this.actorOf(u);
    if (!a) { u.el.classList.remove('lunge-right', 'lunge-left'); await sl(120); return; }
    this.endCast(a);
    if (a.ko) return;
    const dist = Math.hypot(a.curSx - a.home.sx, a.curSy - a.home.sy);
    if (dist < 2) { a.wx = a.home.wx; a.wz = a.home.wz; this.setAct(a, 'idle', 0.2); return; }
    const dur = Math.max(150, dist / (a.persona.speed * 1.05) * 1000 / SPEED());
    await this.moveActor(a, a.home.wx, a.home.wz, dur, a.persona.move);
  },
  cast(u, kind) {
    const a = this.actorOf(u); if (!a || a.ko) return;
    a.castFx = { kind, t0: performance.now() };
    const col = { blizzard: 0xbfe8ff, dance: 0xffb070, star: 0xffe08a, hex: 0xbfe0ff, metsu: 0xff8a5a, heal: 0xa8f0c8, basic: 0xffe2a0 }[kind] || 0xffe2a0;
    a.burst.mat.color.setHex(col); a.burstAge = 0; a.burstLife = (kind === 'blizzard' || kind === 'hex') ? 1200 : 780;
    a.burst.pts.visible = true;
    a.castRing.mat.color.setHex(col); a.castRing.m.visible = true; a.castRing.t = 0;
    if (kind === 'blizzard') { if (a.actions.cast) this.setAct(a, 'cast', 0.2); a.riseT = 0.30; }   /* 설녀: 하늘로 팔을 들어 올리며 크게 부유 상승 */
    else if (a.key === 'yukino' && a.actions.cast) { this.setAct(a, 'cast', 0.15); a.riseT = kind === 'basic' ? 0.16 : 0.22; }   /* 설녀 평타·빙갑술도 팔을 우아하게 들어 올리며 부유 */
    else if (kind === 'dance') { a.spin = 0.0001; a.hopT = 0.0001; }                                /* 코하쿠: 회전 춤 */
    else if (a.key === 'kohaku' && kind === 'basic') { a.hopT = 0.0001; }
    else { a.leanT = 0.0001; }
  },
  async meleeStrike(u, t, onHit) {
    const a = this.actorOf(u);
    if (!a) { await sl(200); try { await onHit(); } catch (e) { console.error(e); } return; }
    /* v1.3.4: 도깨비는 몸을 움츠리는 귀여운 준비 동작(웅크리기) 뒤에 힘차게 달려든다 */
    a.windup = { t0: performance.now(), dur: 300 / SPEED() };
    await sl(290 / SPEED());
    a.windup = null;
    if (a.ko) return;
    const tgt = this.feetOf(t);
    const dx = a.home.sx - tgt.x, dy = a.home.sy - tgt.y; const L = Math.hypot(dx, dy) || 1;
    const spot = { x: tgt.x + dx / L * 64, y: tgt.y + dy / L * 64 };     /* 대상 바로 앞(내 쪽) */
    const w = this.worldFromScreen(spot.x, spot.y);
    const dist = Math.hypot(spot.x - a.home.sx, spot.y - a.home.sy);
    const dur = Math.max(170, dist / (a.persona.speed * 1.3) * 1000 / SPEED());
    await this.moveActor(a, w.x, w.z, dur, 'run');
    if (a.ko) return;
    a.yawT = Math.atan2(tgt.x - spot.x, tgt.y - spot.y); a.yaw = a.yawT;   /* 대상 쪽으로 몸을 돌려 */
    a.strike = { t0: performance.now(), dur: 420 / SPEED() };
    if (a.actions.attack) this.setAct(a, 'attack', 0.06);   /* v1.5: 실제 Attack 클립 (oni_v4_anim) */
    await sl(130 / SPEED());
    try { await onHit(); } catch (e) { console.error('melee hit', e); }
    await sl(Math.max(40, (a.actions.attack ? 520 : 290) / SPEED()));
    a.strike = null;
    await this.retreat(u);
  },
  hitReact(u, crit) {},
  kill(u) {
    const a = this.actorOf(u); if (!a) return;
    a.ko = { t0: performance.now() };
    a.mv = null; a.strike = null; a.hitT = 0;
    if (a.curAct && a.curName !== 'idle') this.setAct(a, 'idle', 0.2);
  },

  /* ---------- v1.3.4 절차적 본 포즈 (Mixamo 본 add-on) ---------- */
  captureBones(a) {
    const base = {};
    for (const n in a.bones) base[n] = a.bones[n].quaternion.clone();
    a.boneBase = base;
  },
  applyBones(a, deltas, frozen) {
    if (!a.bones || !a.boneBase) return;
    const q = this._pq || (this._pq = new THREE.Quaternion());
    const e = this._pe || (this._pe = new THREE.Euler());
    for (const name in a.bones) {
      const bone = a.bones[name], base = a.boneBase[name]; if (!bone || !base) continue;
      bone.quaternion.copy(base);
      const dl = deltas && deltas[name];
      if (dl && !frozen) { e.set(dl[0] || 0, dl[1] || 0, dl[2] || 0, 'XYZ'); q.setFromEuler(e); bone.quaternion.multiply(q); }
    }
  },
  computePose(a, dt, sec, t, now, ctx) {
    const P = { yaw: 0, pitch: 0, roll: 0, push: 0, y: 0, squash: 1, bones: {} };
    const key = a.key, phase = a.phase, B0 = P.bones;
    const br = Math.sin(t * 0.001 * (a.persona.bobFreq || 1) * 6.283 + phase);
    const s2 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    /* 1) 대기: 살아 있는 호흡 + 머리·소매·옷자락 바람 흔들림 (제자리 걷기 없음 · 멈춘 조각상 금지) */
    if (!ctx.frozen) {
      if (key === 'sira') {
        const sway = Math.sin(t * 0.0011 + phase), sway2 = Math.sin(t * 0.0007 + phase * 1.7);
        P.pitch += br * 0.014; P.roll += sway2 * 0.02;
        B0.Spine = [br * 0.024, sway2 * 0.045, 0];
        B0.Spine2 = [br * 0.02, 0, sway2 * 0.022];
        B0.Neck = [br * -0.012, sway * 0.03, 0];
        B0.Head = [br * -0.018, sway * 0.075, 0];
        B0.RightArm = [0, 0, 0.06 + sway * 0.05 + br * 0.02];
        B0.LeftArm = [0, 0, -0.06 + sway * 0.05 + br * 0.02];
        B0.RightForeArm = [0, 0, 0.04 + sway2 * 0.03];
        B0.LeftForeArm = [0, 0, -0.04 - sway2 * 0.03];
      } else if (key === 'yukino') {
        const sway = Math.sin(t * 0.0012 + phase), sway2 = Math.sin(t * 0.0008 + phase * 1.4);
        P.pitch += br * 0.018; P.roll += sway2 * 0.03;
        B0.Spine = [br * 0.02, sway2 * 0.05, sway * 0.025];
        B0.Spine2 = [br * 0.016, 0, sway * 0.022];
        B0.Head = [br * -0.016, sway * 0.08, sway2 * 0.02];
        B0.RightArm = [0, 0, 0.09 + sway * 0.07 + br * 0.025];
        B0.LeftArm = [0, 0, -0.09 + sway * 0.07 + br * 0.025];
        B0.RightForeArm = [0, 0, 0.06 + sway2 * 0.04];
        B0.LeftForeArm = [0, 0, -0.06 - sway2 * 0.04];
      } else if (key === 'oni') {
        const sway = Math.sin(t * 0.0016 + phase);
        P.pitch += br * 0.03; P.roll += sway * 0.05;
        B0.Spine = [br * 0.035, sway * 0.07, 0];
        B0.Head = [br * -0.03, -sway * 0.12, sway * 0.04];
        B0.RightArm = [0, sway * 0.08, 0.08 + br * 0.03];
        B0.LeftArm = [0, -sway * 0.08, -0.08 + br * 0.03];
      } else if (key === 'kohaku') {
        P.roll += Math.sin(t * 0.0014 + phase) * 0.04;
        B0.Spine = [br * 0.025, Math.sin(t * 0.001 + phase) * 0.06, 0];
        B0.Head = [0, Math.sin(t * 0.0009 + phase) * 0.1, 0];
      } else {
        /* v1.5 신규 3D 식신 공통 — 차분한 호흡 + 머리·팔·소매 바람 흔들림 (모델별 개성 가미) */
        const sway = Math.sin(t * 0.0012 + phase), sway2 = Math.sin(t * 0.0006 + phase * 1.7);
        const amp = (key === 'zashiki' || key === 'yama') ? 1.35 : 1;
        P.pitch += br * 0.016 * amp; P.roll += sway2 * 0.022 * amp;
        B0.Spine = [br * 0.022 * amp, sway2 * 0.05, sway * 0.022];
        B0.Spine2 = [br * 0.018, 0, sway * 0.02];
        B0.Neck = [br * -0.01, sway * 0.028, 0];
        B0.Head = [br * -0.016, sway * 0.07, sway2 * 0.02];
        if (key === 'tenmaru') {
          B0.RightArm = [0, sway * 0.05, 0.10 + br * 0.03 + sway2 * 0.04];
          B0.LeftArm = [0, -sway * 0.05, -0.10 + br * 0.03 - sway2 * 0.04];
          B0.RightForeArm = [0, 0, 0.05 + sway * 0.04]; B0.LeftForeArm = [0, 0, -0.05 - sway * 0.04];
        } else if (key === 'akatsuki') {
          B0.RightArm = [0, sway * 0.04, 0.08 + br * 0.022]; B0.LeftArm = [0, -sway * 0.04, -0.08 + br * 0.022];
          B0.RightForeArm = [0, 0, 0.06 + sway2 * 0.03]; B0.LeftForeArm = [0, 0, -0.06 - sway2 * 0.03];
        } else if (key === 'yama') {
          B0.RightArm = [0, sway * 0.07, 0.12 + br * 0.05]; B0.LeftArm = [0, -sway * 0.07, -0.12 + br * 0.05];
          B0.RightForeArm = [0, 0, 0.10 + sway2 * 0.06]; B0.LeftForeArm = [0, 0, -0.10 - sway2 * 0.06];
        } else if (key === 'zashiki') {
          B0.RightArm = [0, sway * 0.06, 0.13 + br * 0.04]; B0.LeftArm = [0, -sway * 0.06, -0.13 + br * 0.04];
        } else if (key === 'kagura' || key === 'ubume') {
          B0.RightArm = [0, sway * 0.05, 0.09 + sway2 * 0.05 + br * 0.02]; B0.LeftArm = [0, -sway * 0.05, -0.09 + sway2 * 0.05 + br * 0.02];
          B0.RightForeArm = [0, 0, 0.06 + sway * 0.04]; B0.LeftForeArm = [0, 0, -0.06 - sway * 0.04];
        }
      }
    }
    /* 2) 세이메이: 품위 있는 예비 동작(몸 돌리기) → 팔·소매를 크게 휘둘러 부적을 내보내는 궤적 → 천천히 여운 정리 */
    if (a.castFx && !ctx.frozen) {
      const dur = ({ blizzard: 980, basic: 780, skill: 860, metsu: 860, star: 1000, hex: 1000, basic2: 780, heal: 820, dance: 900 })[a.castFx.kind] || 820;
      const ck = (now - a.castFx.t0) / dur;
      if (ck < 1.3) {
        const c = clamp(ck, 0, 1);
        const wind = s2(c / 0.24) * (1 - s2((c - 0.24) / 0.32));
        const sweep = s2((c - 0.24) / 0.32) * (1 - s2((c - 0.62) / 0.38));
        if (key === 'sira') {
          P.yaw += wind * 0.44 - sweep * 0.52;
          P.pitch += -wind * 0.07 + sweep * 0.17;
          P.roll += -wind * 0.06 + sweep * 0.11;
          P.push += sweep * 0.34;
          P.y += -wind * 0.03 + sweep * 0.07;
          B0.Spine = [-wind * 0.08 + sweep * 0.2, wind * 0.32 - sweep * 0.38, sweep * 0.06];
          B0.Spine2 = [-wind * 0.06 + sweep * 0.15, wind * 0.2 - sweep * 0.24, 0];
          B0.Head = [0, -wind * 0.2 + sweep * 0.26, 0];
          /* 팔: 예비 동작에서 뒤·위로 들어올린 오른팔을, 내보낼 때 앞으로 크게 휘둘러 내린다 */
          if (a.castFx.kind === 'basic') {
            B0.RightArm = [0, wind * 0.45 - sweep * 1.1, wind * 1.25 - sweep * 1.1];
            B0.RightForeArm = [0, wind * 0.25 - sweep * 0.55, wind * 0.15 - sweep * 0.3];
            B0.LeftArm = [0, wind * -0.2 + sweep * 0.55, -wind * 0.3 + sweep * 0.85];
          } else if (a.castFx.kind === 'metsu') {
            B0.RightArm = [0, wind * 0.5 - sweep * 0.85, wind * 1.35 - sweep * 1.2];
            B0.RightForeArm = [0, wind * 0.3 - sweep * 0.45, 0];
            B0.LeftArm = [0, wind * -0.25 + sweep * 0.75, -wind * 0.35 + sweep * 1.0];
          } else {
            B0.RightArm = [0, wind * 0.35 - sweep * 0.45, wind * 1.5 - sweep * 0.55];
            B0.RightForeArm = [0, 0, wind * 0.3 - sweep * 0.2];
            B0.LeftArm = [0, wind * -0.3 + sweep * 0.4, -wind * 1.5 + sweep * 0.6];
            B0.LeftForeArm = [0, 0, -wind * 0.3 + sweep * 0.2];
          }
        } else if (key === 'oni' && !ctx.moving) {
          P.squash *= 1 - sweep * 0.07;
        } else if (key !== 'sira' && key !== 'oni' && key !== 'kohaku' && key !== 'yukino' && !ctx.moving) {
          /* v1.5 신규 3D 식신 시전 — 몸을 살짝 뒤로 젖혔다가 앞으로 밀며 양팔을 들어 올려 영력을 모아 내보낸다 */
          const lift = key === 'tenmaru' ? 1.35 : ((key === 'kagura' || key === 'ubume') ? 1.15 : 1.0);
          P.pitch += -wind * 0.06 + sweep * 0.12;
          P.y += -wind * 0.02 + sweep * 0.05;
          P.push += sweep * 0.2;
          B0.Spine = [-wind * 0.06 + sweep * 0.14, wind * 0.16 - sweep * 0.2, 0];
          B0.Head = [0, -wind * 0.12 + sweep * 0.16, 0];
          B0.RightArm = [0, wind * 0.25 - sweep * 0.5, (wind * 1.15 - sweep * 0.9) * lift];
          B0.RightForeArm = [0, 0, wind * 0.3 - sweep * 0.25];
          B0.LeftArm = [0, -wind * 0.22 + sweep * 0.28, (-wind * 1.05 + sweep * 0.95) * lift];
          B0.LeftForeArm = [0, 0, -wind * 0.28 + sweep * 0.22];
        }
      }
    }
    /* 3) 도깨비 근접: 몸을 웅크리는 귀여운 예비 동작 → 통통 흔들며 돌진 → 크게 휘두르는 일격 */
    if (key === 'oni') {
      if (a.windup && !ctx.frozen) {
        const k = s2((now - a.windup.t0) / a.windup.dur); const w = Math.sin(k * Math.PI * 0.5);
        P.squash *= 1 - 0.2 * w; P.pitch += 0.28 * w; P.yaw += -0.38 * w; P.y += -0.05 * w;
        B0.Spine = [(B0.Spine ? B0.Spine[0] : 0) + 0.24 * w, -0.25 * w, 0];
        B0.RightArm = [0, 0.5 * w, 0.75 * w]; B0.RightForeArm = [0, 0.4 * w, 0];
        B0.LeftArm = [0, -0.3 * w, -0.5 * w];
        B0.Head = [-0.12 * w, 0.2 * w, 0];
      }
      if (a.mv && !ctx.frozen) {   /* 통통 흔들걸음 */
        const wob = Math.sin(t * 0.017 + phase);
        P.roll += wob * 0.12; P.squash *= 1 + wob * 0.055; P.y += Math.abs(wob) * 0.045;
        B0.Spine = [(B0.Spine ? B0.Spine[0] : 0), wob * 0.16, wob * 0.06];
      }
      if (a.strike && !ctx.frozen) {   /* 몽둥이 일격 — 몸통 회전 + 팔 스윙 */
        const sk3 = Math.min(1, (now - a.strike.t0) / a.strike.dur); const sw = Math.sin(sk3 * Math.PI);
        P.yaw += Math.sin(sk3 * Math.PI * 2) * 0.62;
        P.pitch += sw * 0.3; P.roll += sw * 0.15; P.squash *= 1 - sw * 0.07;
        B0.Spine = [0.32 * sw, -0.5 * sw, 0];
        B0.RightArm = [-1.5 * sw, 0.6 * sw, -1.0 * sw]; B0.RightForeArm = [-0.6 * sw, 0, 0];
        B0.LeftArm = [0, -0.5 * sw, 0.4 * sw];
      }
    }
    /* 4) 피격 반동 — 맞은 순간 몸이 뒤로 젖혀지며 움찔 */
    if (a.hitT > 0 && !ctx.frozen) {
      const hr = Math.sin(clamp(a.hitT / 0.24, 0, 1) * Math.PI);
      P.pitch -= hr * 0.26; P.roll += hr * 0.1; P.squash *= 1 - hr * 0.075; P.push -= hr * 0.14;
      B0.Spine = [(B0.Spine ? B0.Spine[0] : 0) - hr * 0.22, 0, hr * 0.06];
      B0.Head = [(B0.Head ? B0.Head[0] : 0) - hr * 0.14, 0, 0];
    }
    /* 4.6) v2.6: 정적 GLB(스킨·클립 없음 — 코하쿠·산토끼·맹파·시시오·염라) — 본 대신 몸 전체로 호흡·둥실·미세 기울기 */
    if (!ctx.frozen && (!a.bones || !Object.keys(a.bones).length)) {
      const S2 = (typeof B3D_STATIC !== 'undefined' && B3D_STATIC[key]) || { breathe: 0.026, freq: 1.3, float: 0.02, roll: 0.02, yaw: 0.045, squash: 0.012 };
      const bt = Math.sin(t * 0.001 * S2.freq * 6.283 + phase);
      const bt2 = Math.sin(t * 0.0007 + phase * 1.37);
      P.y += bt * S2.breathe + S2.float + Math.sin(t * 0.0009 + phase) * 0.012;
      P.pitch += bt * 0.014 * (ctx.moving ? 1.8 : 1);
      P.roll += bt2 * S2.roll + (ctx.moving ? Math.sin(t * 0.009 + phase) * 0.028 : 0);
      P.yaw += Math.sin(t * 0.0006 + phase * 0.8) * S2.yaw;
      P.squash *= 1 + bt * S2.squash;
    }
    /* 5) 빙결: 부유 정지 (얼음 결정은 별도 상태 FX가 그린다) */
    if (ctx.frozen) { P.yaw = 0; P.pitch = 0; P.roll = 0; P.push = 0; P.y = 0; P.squash = 1; P.bones = {}; }
    return P;
  },
  /* ---------- 매 프레임 ---------- */
  loop(t) {
    if (!this.active) { this.raf = 0; return; }
    if (curScreen !== 'battle' || !B) { this.detach(); return; }
    const dt = Math.min(50, t - this.lastT); this.lastT = t; this.t += dt;
    const sec = dt / 1000;
    for (let i = 0; i < this.actors.length; i++) { try { this.updateActor(this.actors[i], dt, sec, this.t); } catch (e) { console.error('b3d update', e); } }
    try { this.renderer.render(this.scene, this.camera); } catch (e) { }
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  },
  updateActor(a, dt, sec, t) {
    const u = a.unit, P = a.persona, now = performance.now(), root = a.root;

    /* 1) 이동 보간 */
    if (a.mv) {
      const k = Math.min(1, (now - a.mv.t0) / a.mv.dur);
      const e = a.mv.kind === 'run' ? (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) : (k * k * (3 - 2 * k));
      a.wx = a.mv.fx + (a.mv.tx - a.mv.fx) * e;
      a.wz = a.mv.fz + (a.mv.tz - a.mv.fz) * e;
      if (k >= 1) {
        const res = a.mv.resolve; a.mv = null;
        if (!a.ko) this.setAct(a, 'idle', 0.2);
        if (res) res();
      }
    }
    const moving = !!a.mv;
    a.mvAmt += ((moving ? 1 : 0) - a.mvAmt) * Math.min(1, sec * 10);

    /* 2) 상태 */
    const has = (tp) => u.statuses.some(s => s.type === tp);
    const frozen = has('freeze'), stunned = has('stun');
    /* 재질 색: 달빛 야간 톤 기본 + 현 턴 시전자·피격 순간에만 잠깐 밝아짐(주연 부각) */
    const actingNow = (B && B.actor === u) || (a.castFx && now - a.castFx.t0 < 950) || !!a.strike;
    let boost = actingNow ? 0.34 : 0;
    if (a.hitT > 0) boost = Math.max(boost, 0.5);
    if (frozen !== a.frozen || a.tintApplied === undefined || Math.abs(boost - (a.curBoost === undefined ? -1 : a.curBoost)) > 0.02) {
      a.frozen = frozen; a.curBoost = boost; a.tintApplied = true;
      const th = frozen ? 0x6fb6ff : a.baseTint;
      const r0 = (th >> 16) & 255, g0 = (th >> 8) & 255, b0 = th & 255;
      const col = (Math.round(r0 + (255 - r0) * boost) << 16) | (Math.round(g0 + (255 - g0) * boost) << 8) | Math.round(b0 + (255 - b0) * boost);
      for (const m of a.mats) m.color.setHex(col);
    }

    /* 3) KO */
    if (a.ko) {
      const k = Math.min(1, (now - a.ko.t0) / 700);
      const fk = Math.min(1, Math.max(0, (now - a.ko.t0 - 380) / 680));
      root.rotation.order = 'YXZ';
      root.rotation.set(-k * 1.22, a.yaw, 0);
      root.position.set(a.wx, -k * 0.08, a.wz);
      for (const m of a.mats) { if (!m.transparent) m.transparent = true; m.opacity = 1 - fk; }
      if (a.propG) a.propG.visible = fk < 0.25;
      if (a.fxG) a.fxG.visible = false;
      if (a.castMat) a.castMat.opacity = 0.55 * Math.max(0, 1 - k);
      if (a.dead || fk >= 1) { if (a.castG) a.castG.visible = false; }
      if (fk >= 1 && !a.dead) { a.dead = true; root.visible = false; }
      return;
    }

    /* 4) 방향 */
    let d = a.yawT - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    a.yaw += d * Math.min(1, sec * 7);
    const yaw = a.yaw + Math.sin(t * 0.0006 + a.phase) * (moving ? P.yawSway * 0.3 : P.yawSway);

    /* 5) 대기 호흡·바람 흔들림 (제자리 걷기 없음) */
    const ph = t * 0.001 * P.bobFreq * 6.283 + a.phase;
    let y = P.hover, roll = Math.sin(t * 0.0009 + a.phase) * P.sway, pitch = 0;
    if (frozen) { y = P.hover * 0.4; roll = 0; }
    else if (stunned) {
      y += Math.abs(Math.sin(t * 0.009)) * 0.02;
      roll += Math.sin(t * 0.012) * 0.17; pitch += Math.cos(t * 0.009) * 0.05;   /* 띠용띠용 헤롱헤롱 */
    } else if (a.key === 'kohaku') {
      y += Math.abs(Math.sin(ph)) * P.bobAmp * (moving ? 1.5 : 1) + a.mvAmt * 0.03;
      roll += Math.sin(ph * 0.5) * 0.035;
    } else if (a.key === 'oni') {
      y += Math.abs(Math.sin(ph)) * P.bobAmp * (moving ? 1.7 : 1);
      roll += moving ? Math.sin(t * 0.014) * 0.13 : Math.sin(ph) * 0.05;         /* 통통 흔들걸음 */
    } else if (a.key === 'yukino') {
      y += Math.sin(ph) * P.bobAmp * (1 - a.mvAmt * 0.5);
    } else {
      y += Math.sin(ph) * P.bobAmp;                                              /* 세이메이: 차분한 숨쉬기 */
      if (P.leanBreath) pitch += Math.sin(ph * 0.5 + a.phase) * P.leanBreath;    /* 적 3D: 은은한 상체 기울기 */
      if (P.rollBreath) roll += Math.sin(ph * 0.37 + a.phase * 1.3) * P.rollBreath;
    }
    a.rise += (a.riseT - a.rise) * Math.min(1, sec * 4);
    y += a.rise;
    pitch += a.mvAmt * P.lean;
    if (a.key === 'yukino' && moving) roll += Math.sin(t * 0.004) * 0.03;

    if (a.hopT != null) { a.hopT += dt; const hk = Math.min(1, a.hopT / (460 / SPEED())); y += Math.sin(hk * Math.PI) * 0.24; if (hk >= 1) a.hopT = null; }
    let spinYaw = 0;
    if (a.spin) { a.spin += dt; const sk2 = Math.min(1, a.spin / (620 / SPEED())); spinYaw = sk2 * Math.PI * 2; if (sk2 >= 1) a.spin = 0; }
    if (a.leanT != null) { a.leanT += dt; const lk = Math.min(1, a.leanT / (420 / SPEED())); pitch += Math.sin(lk * Math.PI) * 0.16; y += Math.sin(lk * Math.PI) * 0.02; if (lk >= 1) a.leanT = null; }

    /* 6) 근접 휘두르기 */
    let push = 0, twist = 0;
    if (a.strike) {
      const sk3 = Math.min(1, (now - a.strike.t0) / a.strike.dur);
      const sw = Math.sin(sk3 * Math.PI);
      push = sw * 0.42; twist = Math.sin(sk3 * Math.PI * 2) * 0.35; pitch += sw * 0.2; y += sw * 0.06;
      if (sk3 >= 1) a.strike = null;
    }
    /* 7) 피격 반동 */
    let kb = 0;
    if (a.hitT > 0) { a.hitT = Math.max(0, a.hitT - sec); kb = Math.sin((a.hitT / 0.24) * Math.PI) * a.hitAmp; }

    /* 접지 그림자·링·서리 안개는 캐릭터가 떠오르거나 흔들려도 바닥에 붙어 있게 */
    if (a.contactShadow) { a.contactShadow.position.y = 0.012 - y; a.contactShadow.material.opacity = Math.max(0.28, 0.6 - Math.max(0, y) * 0.5); }
    if (a.contactCore) { a.contactCore.position.y = 0.013 - y; a.contactCore.material.opacity = Math.max(0.22, 0.62 - Math.max(0, y) * 0.45); }
    if (a.contactRing) a.contactRing.position.y = 0.016 - y;
    if (a.mist) a.mist.position.y = 0.032 - y;

    /* v1.3.4: 절차적 포즈 — 대기 호흡·바람 흔들림 · 세이메이 부적 휘두르기 · 설녀 부유 시전 · 도깨비 웅크리기·몰아치기·피격 반동 */
    const pose = this.computePose(a, dt, sec, t, now, { frozen, stunned, moving });
    pitch += pose.pitch; roll += pose.roll; twist += pose.yaw; push += pose.push; y += pose.y;
    const sq = pose.squash || 1, invq = 1 / Math.sqrt(sq);
    if (a.baseSX) root.scale.set(a.baseSX * invq, a.baseSY * sq, a.baseSX * invq);

    /* root 배치 */
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    root.rotation.order = 'YXZ';
    root.rotation.set(pitch, yaw + spinYaw + twist, roll);
    root.position.set(a.wx + fx * (push - kb), y, a.wz + fz * (push - kb));

    /* 8) 믹서 (빙결 중에는 캐릭터 애니메이션을 그 자리에 얼려 멈춘다) */
    a.mixer.timeScale = frozen ? 0 : ((B && (B.speed || (B.fast ? 2 : 1))) || 1);
    a.mixer.update(sec);
    /* v1.5: 원샷 클립(공격·피격)이 끝나면 곧바로 대기 자세로 복귀 */
    if ((a.curName === 'attack' || a.curName === 'hit') && a.curAct && !a.curAct.isRunning() && !a.mv) this.setAct(a, 'idle', 0.16);
    if ((a.curName === 'idle' || !a.curName) && !a.boneBase && a.bones.RightArm) this.captureBones(a);
    this.applyBones(a, pose.bones, frozen);

    /* 9) 프롭 */
    for (let i = 0; i < a.props.length; i++) {
      const pr = a.props[i];
      const ang = t * 0.001 * pr.spd + pr.ph;
      const px2 = Math.cos(ang) * pr.r, pz2 = Math.sin(ang) * pr.r;
      const py2 = pr.h + Math.sin(t * 0.0016 + pr.ph) * 0.05;
      if (pr.wisp) { pr.g.position.set(px2, py2, pz2); if (pr.halo) pr.halo.lookAt(this.camera.position); }
      else if (pr.paper) { pr.m.position.set(px2, py2, pz2); pr.m.rotation.y = t * 0.001 * pr.spin + pr.ph; pr.m.rotation.z = Math.sin(t * 0.001 + pr.ph) * 0.25; }
      else { pr.m.position.set(px2, py2, pz2); if (pr.spin) { pr.m.rotation.y = t * 0.001 * pr.spin + pr.ph; pr.m.rotation.x = Math.sin(t * 0.0007 + pr.ph) * 0.4; } if (pr.mote || pr.dust) pr.m.lookAt(this.camera.position); }
    }
    if (a.mist) { a.mist.rotation.z += sec * 0.15; a.mist.material.opacity = 0.36 + Math.sin(t * 0.0018) * 0.08; }

    /* 10) 상태 이펙트 */
    if (a.ice) {
      a.ice.g.visible = frozen;
      if (frozen) {
        /* 서리 입자가 얼음 결정 틈에서 천천히 떠오른다 */
        const arr = a.ice.pts.attributes.position.array;
        for (let i = 0; i < a.ice.sp.length; i++) { arr[i * 3 + 1] += a.ice.sp[i] * sec * 0.5; if (arr[i * 3 + 1] > 2.0) arr[i * 3 + 1] = 0.04; }
        a.ice.pts.attributes.position.needsUpdate = true;
        /* 얼음 결정은 고정 — 표면 하이라이트만 은은하게 숨 쉰다 */
        const pl = 0.5 + 0.5 * Math.sin(t * 0.0035 + a.phase);
        a.ice.mat.opacity = 0.44 + pl * 0.10; a.ice.mat2.opacity = 0.30 + pl * 0.10;
        a.ice.edge.opacity = 0.78 + pl * 0.20;
        a.ice.mist.opacity = 0.52 + pl * 0.16; a.ice.ringM.opacity = 0.36 + pl * 0.22; a.ice.aura.opacity = 0.26 + pl * 0.14;
      }
    }
    if (a.star) {
      a.star.g.visible = stunned;
      if (stunned) {
        a.star.g.position.y = 2.12 + Math.sin(t * 0.006) * 0.025;
        a.star.orb1.spin.rotation.y += sec * 4.2;
        a.star.orb2.spin.rotation.y -= sec * 5.6;
        const camP = this.camera.position;
        a.star.orb1.holders.forEach(h => h.lookAt(camP));
        a.star.orb2.holders.forEach(h => h.lookAt(camP));
      }
    }
    const buffed = has('atkUp') || has('defUp') || has('spdUp');
    const debuffed = has('weak') || has('defDown') || has('atkDown') || has('poison');
    a.ringGold.visible = buffed; if (buffed) a.ringGold.rotation.z += sec * 0.5;
    a.ringBad.visible = debuffed; if (debuffed) { a.ringBad.rotation.z -= sec * 0.7; a.ringBad.material.color.setHex(has('weak') ? 0xff7a55 : 0xb070ff); }
    const shielded = u.shield > 0 || has('shield');
    a.shield.g.visible = shielded;
    if (shielded) { const k2 = 1 + Math.sin(t * 0.003) * 0.025; a.shield.g.scale.set(k2, 1.42 * k2, k2); }

    /* 11) 시전 버스트·링 펄스 */
    if (a.burstAge < a.burstLife) {
      a.burstAge += dt; const bk = Math.min(1, a.burstAge / a.burstLife);
      a.burst.pts.visible = true; a.burst.mat.opacity = (1 - bk) * 0.95;
      const arr = a.burst.geo.attributes.position.array, tt = a.burstAge / 1000;
      for (let i = 0; i < a.burst.N; i++) { const v = a.burst.vel[i]; arr[i * 3] = a.burst.base[i * 3] + v[0] * tt * 1.4; arr[i * 3 + 1] = a.burst.base[i * 3 + 1] + v[1] * tt * 1.4 - 0.8 * tt * tt; arr[i * 3 + 2] = a.burst.base[i * 3 + 2] + v[2] * tt * 1.4; }
      a.burst.geo.attributes.position.needsUpdate = true;
    } else a.burst.pts.visible = false;
    if (a.castRing.m.visible) {
      a.castRing.t += dt; const ck = Math.min(1, a.castRing.t / (760 / SPEED()));
      const sc2 = 0.85 + ck * 0.75; a.castRing.m.scale.set(sc2, sc2, sc2); a.castRing.mat.opacity = (1 - ck) * 0.7;
      if (ck >= 1) a.castRing.m.visible = false;
    }
    /* 12) 설녀 발밑 서리 궤적 */
    if (a.key === 'yukino' && (moving || (a.castFx && a.castFx.kind === 'blizzard' && now - a.castFx.t0 < 2200)) && now - a.lastMist > 70) {
      a.lastMist = now;
      VFX.add({ kind: 'smoke', x: a.curSx + rnd(-14, 14), y: a.curSy + rnd(-6, 2), vx: rnd(-.5, .5), vy: rnd(-.45, -.12), r: rnd(7, 13), gr: 0.2, life: rnd(420, 700), col: 'rgba(205,235,255,' });
      if (!VFX.running) VFX.start();
    }

    /* 13) DOM(체력바·상태칩) 동기화 + 월드 고정 달빛 그림자 위치 */
    const bx = a.wx + fx * (push - kb), bz = a.wz + fz * (push - kb);
    if (a.castG) {
      a.castG.position.set(bx, 0.006, bz);
      const sc0 = a.scale, sw = a.key === 'oni' ? 1.14 : 1;
      a.castM.scale.set(1.34 * sc0 * sw, 2.3 * sc0 * (a.scaleY / a.scale), 1);
      a.castMat.opacity = Math.max(0.16, 0.55 - Math.max(0, y) * 0.32);
    }
    const feet = this.project(bx, 0, bz);
    const topP = this.project(bx, (P.hover + a.rise) + 1.9 * a.scaleY, bz);
    a.curSx = feet.x; a.curSy = feet.y; a.curTop = topP.y;
    u.feetY = feet.y;
    if (u.slotEl) {
      const hpx = Math.max(40, feet.y - topP.y);
      u.slotEl.style.left = feet.x.toFixed(1) + 'px';
      u.slotEl.style.top = topP.y.toFixed(1) + 'px';
      u.slotEl.style.height = hpx.toFixed(1) + 'px';
    }
  }
};
Battle3D.hitReact = function (u, crit) {
  const a = this.actorOf(u); if (!a || a.ko) return;
  a.hitT = crit ? 0.36 : 0.26; a.hitAmp = crit ? 0.3 : 0.18;
  /* v1.5: Hit_Reaction 클립이 있는 모델(oni_v4_anim)은 실제 피격 모션 재생 — 공격·이동 중에는 절차 반동만 */
  if (a.actions.hit && a.curName !== 'attack' && a.curName !== 'hit' && !a.mv && !u.statuses.some(s => s.type === 'freeze')) {
    this.setAct(a, 'hit', 0.04);
    if (a.curAct) a.curAct.setEffectiveTimeScale(crit ? 2.0 : 2.2);
  }
};
window.Battle3D = Battle3D;
window.Seimei3D = Battle3D;   /* v1.2 호환 별칭 */

/* =====================================================================
   12.5 BattleAmbient — v1.3 살아있는 배경
        · CSS: 토리이 뒤·돌마당 가장자리 안개 띠가 천천히 미끄러짐, 두 돌등롱 불빛이 숨 쉬듯 흔들림
        · 캔버스: 영불 5 · 반딧불 9 · 밤 먼지 22 · 안개 덩어리 7 이 실시간으로 떠다님
   ===================================================================== */
const BattleAmbient = {
  canvas: null, ctx: null, raf: 0, lastT: 0, t: 0, active: false, inited: false,
  sprites: null, wisps: [], flies: [], dust: [], fogs: [],
  init() {
    if (this.inited) return true;
    const c = document.getElementById('battleAmbCanvas'); if (!c) return false;
    this.canvas = c; this.ctx = c.getContext('2d'); if (!this.ctx) return false;
    const mk = (r, g, b) => {
      const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
      gr.addColorStop(0.28, 'rgba(' + r + ',' + g + ',' + b + ',.55)');
      gr.addColorStop(0.62, 'rgba(' + r + ',' + g + ',' + b + ',.16)');
      gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return s;
    };
    this.sprites = { cool: mk(204, 240, 255), warm: mk(255, 232, 176) };
    for (let i = 0; i < 5; i++) this.wisps.push({ x: rnd(120, 1160), y: rnd(330, 640), vx: rnd(-9, 9), vy: rnd(-3, 3), r: rnd(15, 26), ph: rnd(0, 6.28), sp: rnd(.5, .95), life: rnd(6, 12), age: rnd(0, 8), warm: i % 3 === 0 });
    for (let i = 0; i < 9; i++) this.flies.push({ x: rnd(70, 1210), y: rnd(280, 660), r: rnd(2.0, 3.4), ph: rnd(0, 6.28), sp: rnd(.35, .75), drift: rnd(.6, 1.3), life: rnd(7, 14), age: rnd(0, 10), warm: i % 4 === 0 });
    for (let i = 0; i < 22; i++) this.dust.push({ x: rnd(20, 1260), y: rnd(240, 700), r: rnd(.7, 1.7), vx: rnd(-4, 4), vy: rnd(-5, -1.2), ph: rnd(0, 6.28), sp: rnd(.8, 1.8) });
    for (let i = 0; i < 7; i++) {
      const gnd = i < 4;
      this.fogs.push({ gnd, x: rnd(-150, 1150), y: gnd ? rnd(520, 660) : rnd(170, 320), rx: gnd ? rnd(190, 320) : rnd(170, 280), ry: gnd ? rnd(40, 70) : rnd(34, 58), vx: gnd ? rnd(4, 9) : rnd(2.5, 6), op: gnd ? rnd(.10, .17) : rnd(.08, .15), ph: rnd(0, 6.28) });
    }
    this.inited = true; return true;
  },
  start() {
    if (this.active) return;
    if (!this.init()) return;
    this.active = true; this.lastT = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t));
  },
  stop() { this.active = false; if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } if (this.ctx) this.ctx.clearRect(0, 0, 1280, 720); },
  loop(t) {
    if (!this.active) { this.raf = 0; return; }
    if (curScreen !== 'battle') { this.stop(); return; }
    const dt = Math.min(50, t - this.lastT); this.lastT = t; this.t += dt;
    this.draw(dt / 1000, this.t);
    this.raf = requestAnimationFrame((tt) => this.loop(tt));
  },
  draw(dtS, t) {
    const c = this.ctx; c.clearRect(0, 0, 1280, 720);
    /* 안개 덩어리 — 천천히 흐르며 가장자리에서 사라지고 다시 나타남 */
    for (const f of this.fogs) {
      f.x += f.vx * dtS; if (f.x > 1280 + f.rx) f.x = -f.rx;
      const a = f.op * (0.78 + 0.22 * Math.sin(t * 0.00022 + f.ph));
      c.save(); c.translate(f.x, f.y + Math.sin(t * 0.00035 + f.ph) * 6); c.scale(1, f.ry / f.rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, f.rx);
      g.addColorStop(0, 'rgba(186,224,236,' + a.toFixed(3) + ')'); g.addColorStop(0.55, 'rgba(168,214,232,' + (a * 0.55).toFixed(3) + ')'); g.addColorStop(1, 'rgba(160,208,230,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, f.rx, 0, 6.283); c.fill(); c.restore();
    }
    /* 밤 먼지 — 아주 작고 느리게 떠오르며 반짝 */
    for (const p of this.dust) {
      p.x += (p.vx + Math.sin(t * 0.0006 + p.ph) * 3) * dtS; p.y += p.vy * dtS;
      if (p.y < 220) { p.y = rnd(640, 710); p.x = rnd(20, 1260); }
      if (p.x < 0) p.x = 1270; if (p.x > 1280) p.x = 10;
      const a = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.0011 * p.sp + p.ph));
      c.globalAlpha = a; c.drawImage(this.sprites.cool, p.x - p.r * 3, p.y - p.r * 3, p.r * 6, p.r * 6);
    }
    c.globalAlpha = 1;
    /* 영불 — 느리게 메어다니며 부드럽게 피고 짐 */
    for (const w of this.wisps) {
      w.age += dtS; if (w.age > w.life) { w.age = 0; w.life = rnd(7, 13); w.x = rnd(120, 1160); w.y = rnd(330, 640); w.vx = rnd(-9, 9); w.vy = rnd(-3, 3); }
      w.x += (w.vx + Math.sin(t * 0.00045 * w.sp + w.ph) * 10) * dtS;
      w.y += (w.vy + Math.cos(t * 0.0006 * w.sp + w.ph * 1.7) * 7) * dtS;
      if (w.x < 60) w.vx = Math.abs(w.vx); if (w.x > 1220) w.vx = -Math.abs(w.vx);
      if (w.y < 300) w.vy = Math.abs(w.vy); if (w.y > 665) w.vy = -Math.abs(w.vy);
      const lk = w.age / w.life; const env = Math.min(1, lk * 4) * Math.min(1, (1 - lk) * 4);
      const a = Math.max(0, env * (0.62 + 0.3 * Math.sin(t * 0.002 * w.sp + w.ph)));
      if (a <= 0.01) continue;
      const spr = w.warm ? this.sprites.warm : this.sprites.cool;
      c.globalAlpha = a * 0.85; c.drawImage(spr, w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
      c.globalAlpha = a; c.drawImage(spr, w.x - w.r * 0.34, w.y - w.r * 0.34, w.r * 0.68, w.r * 0.68);
    }
    c.globalAlpha = 1;
    /* 반딧불 — 가볍게 떠다니며 반짝 */
    for (const f of this.flies) {
      f.age += dtS; if (f.age > f.life) { f.age = 0; f.life = rnd(8, 14); f.x = rnd(70, 1210); f.y = rnd(280, 660); }
      f.x += (Math.sin(t * 0.001 * f.sp + f.ph) * 14 * f.drift + Math.cos(t * 0.00037 + f.ph) * 6) * dtS;
      f.y += (Math.cos(t * 0.0009 * f.sp + f.ph * 1.3) * 9 * f.drift - 1.4) * dtS;
      if (f.y < 250) f.y = 660; if (f.x < 40) f.x = 1240; if (f.x > 1240) f.x = 40;
      const lk = f.age / f.life; const env = Math.min(1, lk * 5) * Math.min(1, (1 - lk) * 5);
      const tw = 0.55 + 0.45 * Math.sin(t * 0.0042 * f.sp + f.ph * 3);
      const a = Math.max(0, env * tw * 0.85);
      c.globalAlpha = a; c.drawImage(f.warm ? this.sprites.warm : this.sprites.cool, f.x - f.r * 3, f.y - f.r * 3, f.r * 6, f.r * 6);
    }
    c.globalAlpha = 1;
  }
};
window.BattleAmbient = BattleAmbient;

/* =====================================================================
   13. 간편 로그인 + INIT
   ===================================================================== */
const PROF_NOOP = 0;
let profModal = null;
function skinCardHtml(id) {
  const sk = SKINS[id]; const owned = skinUnlocked(id); const eq = state.skin === id;
  let btn;
  if (eq) btn = `<button class="sk-btn" disabled>✓ 장착 중</button>`;
  else if (owned) btn = `<button class="sk-btn" data-skin-equip="${id}">장착하기</button>`;
  else if (skinClearMet(id)) btn = `<button class="sk-btn unlock" data-skin-unlock="${id}">해금하기 · 무료 (${sk.unlock.chapter} 클리어)</button>`;
  else btn = `<button class="sk-btn unlock" data-skin-unlock="${id}">해금 · ◆ ${sk.unlock.jade} (${sk.unlock.label})</button>`;
  const badge = eq ? '장착 중' : owned ? '보유 중' : skinClearMet(id) ? '해금 가능' : '잠금';
  return `<div class="sk-card ${eq ? 'on' : ''} ${owned ? '' : 'locked'}" data-skin-card="${id}">
    <span class="sk-badge">${badge}</span>
    <div class="sk-img" style="background-image:url('${sk.img}')">${owned ? '' : '<span class="sk-lock">🔒</span>'}</div>
    <div class="sk-info"><b>${sk.name}</b><small>${sk.desc}</small>${owned ? '' : `<em class="sk-cond">${sk.unlock.label}</em>`}</div>
    ${btn}
  </div>`;
}
function bindSkinCards(root, after) {
  $$('[data-skin-equip]', root).forEach(b => b.addEventListener('click', () => {
    SFX.click(); applySkin(b.dataset.skinEquip); toast(SKINS[b.dataset.skinEquip].name + ' 적용!'); if (after) after();
  }));
  $$('[data-skin-unlock]', root).forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.skinUnlock;
    if (unlockSkin(id)) { applySkin(id); toast(SKINS[id].name + ' 해금! 마을 풍경이 바뀌었어요'); if (after) after(); }
  }));
}
function openProfile(focus) {
  if (profModal) { closeModal(profModal); profModal = null; }
  const owned = ['sira'].concat(ROSTER_IDS).filter((id, i, a) => state.chars[id] && a.indexOf(id) === i);
  const featured = state.featured || [];
  const rk = myRankStats();
  const avatarId = (state.avatar && CHARS[state.avatar]) ? state.avatar : 'sira';
  const html = `
    <div class="pf-grid">
      <div class="pf-col">
        <div class="pf-sec">
          <h4><span>名</span> 닉네임</h4>
          <div class="pf-nick"><input id="profNick" class="tt-input small" maxlength="12" value="${esc(state.name)}" /><button class="q-btn claim" id="profNickSave">저장</button></div>
        </div>
        <div class="pf-sec">
          <h4><span>號</span> 칭호 선택</h4>
          <div class="pf-titles">${TITLES.map(t => { const ok = titleUnlocked(t); const on = state.title === t.id; return `<button class="pf-chip ${on ? 'on' : ''} ${ok ? '' : 'locked'}" data-title="${t.id}" ${ok ? '' : 'disabled'}>${ok ? '' : '🔒 '}${t.name}</button>`; }).join('')}</div>
        </div>
        <div class="pf-sec">
          <h4><span>顔</span> 초상화 선택 <small>(대표 음양사)</small></h4>
          <div class="pf-avatars">${owned.map(id => { const def = CHARS[id]; return `<button class="pf-av ${avatarId === id ? 'on' : ''}" data-avatar="${id}" title="${esc(def.name)}"><img src="${def.img}" alt=""><span>${esc(def.name)}</span></button>`; }).join('')}</div>
        </div>
        <div class="pf-sec">
          <h4><span>星</span> 대표 식신 <small>(마을에 서는 식신 · 최대 ${MAX_FEATURED}명)</small></h4>
          <div class="pf-feats">${owned.filter(id => id !== avatarId).map(id => {
            const def = CHARS[id]; const on = featured.includes(id);
            return `<button class="pf-feat ${on ? 'on' : ''}" data-feat="${id}"><img src="${def.img}" alt=""><span>${esc(def.name)}</span><i>${on ? '대표' : '대기'}</i></button>`;
          }).join('')}</div>
          <div class="pf-note">식신을 눌러 대표로 세우거나 내릴 수 있어요. 대표 식신은 마을 중앙에 서고, 나머지 식신은 툇마루에서 쉬어요.</div>
        </div>
        <div class="pf-sec">
          <h4><span>序</span> 퇴마 서열 요약</h4>
          <div class="pf-rank">
            <div><small>던전 층수</small><b>${rk.floor}층</b></div>
            <div><small>누적 피해</small><b>${fmt(rk.dmg)}</b></div>
            <div><small>도감 수집</small><b>${rk.codex} / ${TOTAL_CODEX}</b></div>
          </div>
        </div>
        <div class="pf-sec pf-acct">
          <h4><span>帳</span> 계정</h4>
          <div class="pf-acct-row"><span>현재 아이디: <b>${esc(currentUser || state.name)}</b> · 이 기기 자동 로그인 중 (다음 접속 때 바로 입장)</span>
            <button class="st-danger" id="profLogout">로그아웃 · 다른 계정으로 전환</button></div>
        </div>
      </div>
      <div class="pf-col">
        <div class="pf-sec">
          <h4><span>景</span> 마을 풍경 <small>(계절 스킨 · 좌우로 밀어 둘러보세요)</small></h4>
          <div class="sh-skins pf-skins">${SKIN_ORDER.map(skinCardHtml).join('')}</div>
          <div class="pf-note">기본 해금: 여름 달빛 마을 · 겨울 눈 내리는 마을 / 플레이 해금: 보랏빛 벚꽃 마을(제1장 클리어 또는 곡옥 200) · 단풍 노을 마을(제2장 클리어 또는 곡옥 300)</div>
        </div>
      </div>
    </div>`;
  const modal = showModal(`내 프로필 · ${esc(state.name)}`, `Lv.${state.lv} · ${curTitleName()} · ${esc(currentUser || '')}`, html, 'profile-card');
  profModal = modal;
  const rerender = () => openProfile();
  modal.querySelector('.panel-close').addEventListener('click', () => { profModal = null; }, true);
  const saveNick = () => {
    const v = cleanUserId($('#profNick', modal).value);
    if (!v) { SFX.err(); toast('닉네임을 한 글자 이상 입력해 주세요.'); return; }
    state.name = v; updateRes(); saveNow(); toast('닉네임이 「' + esc(v) + '」(으)로 바뀌었어요.'); rerender();
  };
  $('#profNickSave', modal).addEventListener('click', () => { SFX.click(); saveNick(); });
  $('#profNick', modal).addEventListener('keydown', e => { if (e.key === 'Enter') saveNick(); });
  $$('[data-title]', modal).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; SFX.click(); state.title = b.dataset.title; updateRes(); save(); toast('칭호 변경: ' + titleObj(state.title).name); rerender(); }));
  $$('[data-avatar]', modal).forEach(b => b.addEventListener('click', () => {
    SFX.click(); state.avatar = b.dataset.avatar;
    state.featured = (state.featured || []).filter(id => id !== state.avatar);
    updateRes(); renderCast(); renderBubbles(); save(); toast('대표 음양사: ' + CHARS[state.avatar].name); rerender();
  }));
  $$('[data-feat]', modal).forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.feat; SFX.click();
    const hero = (state.avatar && CHARS[state.avatar]) ? state.avatar : 'sira';
    if (id === hero) return;
    const i = state.featured.indexOf(id);
    if (i >= 0) { state.featured.splice(i, 1); }
    else {
      if (state.featured.length >= MAX_FEATURED) { SFX.err(); toast('대표 식신은 최대 ' + MAX_FEATURED + '명까지 세울 수 있어요.'); return; }
      state.featured.push(id);
    }
    renderCast(); renderBubbles(); save(); rerender();
  }));
  bindSkinCards(modal, rerender);
  $('#profLogout', modal).addEventListener('click', () => { SFX.click(); closeModal(modal); profModal = null; logoutToTitle(); });
}

let titleMode = 'login';   /* v1.3.1 로컬 계정 로그인/회원가입 */
function setTitleMode(m) {
  titleMode = (m === 'signup') ? 'signup' : 'login';
  const tL = $('#ttTabLogin'), tS = $('#ttTabSignup');
  if (tL) tL.classList.toggle('on', titleMode === 'login');
  if (tS) tS.classList.toggle('on', titleMode === 'signup');
  const card = $('#ttCard'); if (card) card.dataset.mode = titleMode;
  refreshTitleUi();
}
function refreshTitleUi() {
  const inp = $('#loginId'); if (!inp) return;
  const id = cleanUserId(inp.value);
  const btnTxt = $('#loginBtnTxt'), hint = $('#loginHint');
  if (titleMode === 'signup') {
    btnTxt.textContent = '회원가입';
    if (!id) { hint.textContent = '새 아이디와 비밀번호를 정해 주세요.'; hint.className = 'tt-hint'; return; }
    if (acctRegistry()[id]) { hint.textContent = '「' + id + '」은 이미 가입된 아이디예요 — 로그인으로 이어가세요.'; hint.className = 'tt-hint err'; }
    else { hint.textContent = '「' + id + '」의 새 달빛 기록을 시작합니다.'; hint.className = 'tt-hint new'; }
    return;
  }
  btnTxt.textContent = '로그인';
  if (!id) { hint.textContent = ''; hint.className = 'tt-hint'; return; }
  if (acctRegistry()[id]) { hint.textContent = '「' + id + '」의 저장된 달빛 기록을 불러옵니다.'; hint.className = 'tt-hint existing'; }
  else { hint.textContent = '아직 가입하지 않은 아이디예요 — 회원가입을 해 주세요.'; hint.className = 'tt-hint new'; }
}
function enterGame(id, pw, mode) {
  id = cleanUserId(id);
  pw = String(pw == null ? ($('#loginPw') ? $('#loginPw').value : '') : pw);
  mode = mode || titleMode;
  const inp = $('#loginId');
  const pi = $('#loginPw'), hint = $('#loginHint');
  if (!id) { SFX.err(); toast('아이디를 입력해 주세요.'); if (inp) inp.focus(); return; }
  if (!pw || !pw.trim()) { SFX.err(); toast('비밀번호를 입력해 주세요.'); if (pi) pi.focus(); return; }
  if (inp) inp.value = id;
  const reg = acctRegistry();
  const h = hashPw(id, pw);
  if (mode === 'signup') {
    if (reg[id]) { SFX.err(); toast('이미 가입된 아이디예요. 로그인으로 이어 가세요.'); setTitleMode('login'); return; }
    reg[id] = { h, at: Date.now() };
    acctRegistrySave(reg);
  } else {
    const acc = reg[id];
    if (!acc || acc.h !== h) {
      SFX.err();
      toast('아이디 또는 비밀번호가 일치하지 않아요.');
      if (hint) { hint.textContent = '아이디 또는 비밀번호가 일치하지 않아요.' + (acc ? '' : ' · 처음이라면 회원가입'); hint.className = 'tt-hint err'; }
      return;
    }
  }
  const existing = hasAccount(id);
  loadState(id);
  freshDaily();
  applySkin(state.skin);
  updateRes();
  renderSummonTop();
  setDockOpen(false, true);
  pan.inited = false;
  BGM.unlock();                 /* 입장 버튼 클릭 제스처로 자동재생 해제 */
  showScreen('courtyard');
  BGM.play(bgmForCourtyard());
  saveNow();
  /* v1.3.4: 같은 기기·브라우저에서는 다음부터 자동 로그인 */
  try { localStorage.setItem(AUTO_LOGIN_KEY, id); } catch (e) { }
  toast(existing ? `「${esc(id)}」의 기록을 이어갑니다. 어서 오세요!` : `「${esc(id)}」의 달빛 기록이 시작됩니다!`, 2300);
}
/* v1.3.4: 자동 로그인 — 저장된 계정이 있으면 입장 화면을 건너뛰고 바로 마을로. 로그아웃/계정 변경 시 플래그 삭제 */
function autoLoginResume() {
  try {
    const id = cleanUserId(localStorage.getItem(AUTO_LOGIN_KEY) || '');
    if (!id) return '';
    const reg = acctRegistry();
    if (!reg[id] || !hasAccount(id)) { localStorage.removeItem(AUTO_LOGIN_KEY); return ''; }
    loadState(id);
    freshDaily();
    applySkin(state.skin);
    updateRes();
    renderSummonTop();
    setDockOpen(false, true);
    pan.inited = false;
    BGM.unlock();
    showScreen('courtyard');
    BGM.play(bgmForCourtyard());
    saveNow();
    toast(`자동 로그인 — 「${esc(id)}」의 달빛 기록을 이어갑니다.`, 2200);
    return id;
  } catch (e) { console.warn('auto login failed', e); return ''; }
}
function logoutToTitle() {
  saveNow(); stopVoices(); BGM.pauseAll(); BGM.cur = null; VFX.stop();
  B = null;
  const prev = currentUser;
  try { localStorage.removeItem(AUTO_LOGIN_KEY); } catch (e) { }   /* 자동 로그인 해제 — 계정 전환 가능 */
  state = null; currentUser = null;
  const inp = $('#loginId'); if (inp) inp.value = prev || '';
  const pw = $('#loginPw'); if (pw) pw.value = '';
  showScreen('title');
  setTitleMode('login');
  toast('다른 계정으로 전환합니다.', 1600);
}
function bindLoginUi() {
  const inp = $('#loginId');
  const pw = $('#loginPw');
  if (inp) {
    inp.addEventListener('input', refreshTitleUi);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (pw && !pw.value) pw.focus(); else enterGame(inp.value); } });
  }
  if (pw) {
    pw.addEventListener('input', refreshTitleUi);
    pw.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enterGame(inp ? inp.value : ''); } });
  }
  const btn = $('#btnLogin');
  if (btn) btn.addEventListener('click', () => enterGame(inp ? inp.value : ''));
  const tl = $('#ttTabLogin'), ts = $('#ttTabSignup');
  if (tl) tl.addEventListener('click', () => { SFX.click(); setTitleMode('login'); });
  if (ts) ts.addEventListener('click', () => { SFX.click(); setTitleMode('signup'); });
}
function init() {
  resize();
  bindLoginUi();
  SKIN_LIST.forEach(sk => { [sk.pan.left, sk.pan.center, sk.pan.right].forEach(src => { const i = new Image(); i.src = src; }); });
  Object.values(CHAR_BACK).forEach(src => { const i = new Image(); i.src = src; });
  const last = migrateLegacyAccount();
  const inp = $('#loginId'); if (inp) inp.value = last || '';
  refreshTitleUi();
  showScreen('title');
  autoLoginResume();   /* v1.3.4: 같은 기기면 자동 로그인으로 바로 마을 입장 */
  /* 툴팁: 다른 곳을 누르면 닫힘 */
  stage.addEventListener('pointerdown', e => {
    const tip = $('#btTip');
    if (tip && tip.classList.contains('show') && tip.dataset.pinned === '1' && !(e.target.closest && e.target.closest('.medal'))) hideSkillTip();
  }, true);
  window.MG = {
    get state() { return state; }, get currentUser() { return currentUser; },
    CHARS, ENEMIES, CHAPTERS, SKINS, SKIN_LIST, STORY, SOULS, BGM, SFX, VFX, pan, RAR_COLOR, TITLES,
    openExplore, openSummon, openPanel, openRanking, openProfile, startBattle, tryEnterStage, doSummon, playSummonCinematic,
    applySkin, updateRes, showScreen, enterGame, logoutToTitle, renderExplore, renderPanel, renderRanking, renderCast, renderBubbles,
    saveNow, setDockOpen, skinUnlocked, unlockSkin, skillIconFor, skillEmblemSvg, setSelectedTarget, currentTarget, dokkoNextGain, autoLoginResume, Seimei3D, Battle3D, BattleAmbient, getB: () => B,
    dbgDraw: () => ({ drawnLen, drawEnergy, amuletDone, strokes: strokes.length, chain: vertexChain.length }),
    dbg: { tryStatus, onUnitDamaged, applyDamage, calcDamage, addStatus, hasStatus, refreshUnit, renderDokko, VFX, startKO, hitImpact, popText, endTurn }
  };
}
init();
