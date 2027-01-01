'use strict';
/* =====================================================================
   도담록 (v1.1)  ·  오리지널 IP · 16:9 웹게임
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
const SKINS = {
  village: { id: 'village', name: '고요한 달빛 마을', img: 'assets/courtyard_village.png', desc: '등불이 흔들리는 달빛 아래의 작은 마을', price: 0, leaf: 'mote', accent: '#ffcf7a' },
  sakura: { id: 'sakura', name: '보랏빛 벚꽃 마을', img: 'assets/courtyard_sakura.png', desc: '거대한 벚꽃나무 아래 보랏빛 꽃잎이 흩날리는 마을', price: 0, leaf: 'petal', accent: '#f3a8ff' },
  autumn: { id: 'autumn', name: '단풍 노을 마을', img: 'assets/autumn_courtyard.png', desc: '붉게 물든 단풍과 은은한 등불이 어우러진 마을', price: 80, leaf: 'maple', accent: '#ff9a5c' }
};
const SKIN_ORDER = ['village', 'sakura', 'autumn'];

const RARITY_BASE = {
  R: { hp: 900, atk: 150, def: 55, spd: 100, crit: 0.05 },
  SR: { hp: 1150, atk: 195, def: 70, spd: 105, crit: 0.08 },
  SSR: { hp: 1400, atk: 250, def: 85, spd: 110, crit: 0.10 },
  SP: { hp: 1650, atk: 305, def: 95, spd: 116, crit: 0.12 }
};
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
  atkUp: { name: '공격 증가', short: '공↑', kind: 'good' },
  defUp: { name: '방어 증가', short: '방↑', kind: 'good' },
  spdUp: { name: '속도 증가', short: '속↑', kind: 'good' },
  shield: { name: '보호막', short: '보호막', kind: 'good' },
  atkDown: { name: '공격 약화', short: '공↓', kind: 'bad' },
  defDown: { name: '방어 약화', short: '방↓', kind: 'bad' },
  weak: { name: '취약', short: '취약', kind: 'bad' },
  poison: { name: '중독', short: '독', kind: 'bad' },
  freeze: { name: '빙결', short: '빙결', kind: 'cc' },
  stun: { name: '기절', short: '기절', kind: 'cc' },
  silence: { name: '침묵', short: '침묵', kind: 'cc' }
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
    names: ['월광 베기', '월광 부적', '백월 강림'],
    desc: ['적 하나를 부채 끝 달빛으로 벤다.', '월광을 새긴 부적으로 170% 피해를 주고, 60% 확률로 방어 약화를 새긴다.', '하늘에 백월을 띄워 모든 적에게 128% 피해를 주고 아군 전체의 공격을 높인다.']
  },
  {
    id: 'yukino', name: '설녀', rarity: 'R', role: '속공', img: 'assets/yukino.png', voice: 'assets/v_yukino.mp3',
    quote: '눈이 내리면… 제가 먼저 나서겠습니다.',
    names: ['설화 베기', '눈꽃 세례', '빙결의 설화'], fx: ['slash', 'slash', 'pillar'], skillStatus: 'freeze', skillStatusChance: 0.35, ultStatus: 'freeze', ultStatusChance: 0.45, ultMult: 1.1
  },
  {
    id: 'kazeno', name: '카제노', rarity: 'R', role: '공격', img: 'assets/kazeno.png', voice: null,
    quote: '바람의 궤적은 화살보다 빠르지.',
    names: ['바람 화살', '돌풍 연사', '풍신의 활시위'], fx: ['slash', 'slash', 'pillar']
  },
  {
    id: 'chochin', name: '쵸친', rarity: 'R', role: '치유', img: 'assets/chochin.png', voice: null,
    quote: '어둠이 무섭지 않아요, 제가 등불을 밝힐게요!',
    names: ['등불 툭툭', '온기 나눔', '환한 등불 축제'], fx: ['slash', 'heal', 'heal']
  },
  {
    id: 'momo', name: '모모', rarity: 'R', role: '공격', img: 'assets/momo.png', voice: null,
    quote: '불꽃놀이 시작이야!',
    names: ['불씨 손가락', '작열 연격', '불꽃 대축제'], fx: ['slash', 'fire', 'fire'], fx2: 'fire'
  },
  {
    id: 'kappa', name: '갓파', rarity: 'R', role: '방어', img: 'assets/kappa.png', voice: null,
    quote: '오, 오리 나오면 안 내놓는다?',
    names: ['머리찍기', '늪의 껍질', '습지의 분노'], fx: ['slash', 'ring', 'slash']
  },
  {
    id: 'kohaku', name: '코하쿠', rarity: 'SR', role: '속공', img: 'assets/kohaku.png', voice: null,
    quote: '코하쿠는 말이야, 꼬리가 아홉 개가 될 때까지 너의 편!',
    names: ['여우불', '구미의 춤', '천여우의 초월'], fx: ['slash', 'fire', 'fire'], fx2: 'fire', skillStatus: 'poison', skillStatusChance: 0.5, ultStatus: 'poison', ultStatusChance: 0.5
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
    id: 'amaterasu', name: '아마테라', rarity: 'SP', role: '치유', img: 'assets/amaterasu.png', voice: 'assets/v_ssr.mp3',
    quote: '해가 기울어도, 이 마을에는 빛이 남는다.',
    names: ['해가 비추기', '천광의 가호', '만개 광휘'], fx: ['slash', 'heal', 'pillar'], mult: 1.08
  },
  {
    id: 'reika', name: '레이카', rarity: 'SP', role: '공격', img: 'assets/reika.png', voice: 'assets/v_akatsuki.mp3',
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
const TOTAL_CODEX = Object.keys(CHARS).length;
const CHAR_BACK = { sira: 'assets/back_seimei.png', yukino: 'assets/back_yuki.png', kohaku: 'assets/back_kohaku.png' };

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
  '1-1': { bg: 'assets/bg_forest_battle.png', lines: [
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
  { id: 'cheer', icon: '友', name: '벗 응원 1회', desc: '벗에게 응원을 보낸다', need: 1, rw: { sushi: 20 } }
];
const HINTS = [
  '마을 뒤편 붉은 토리이 문(여정)을 누르면 달빛 고개로 여정을 떠날 수 있어요.',
  '부적이 10장 있으니, 오른쪽 등불의 소환실에서 첫 소환을 해 보세요!',
  '진법은 3명까지 출전! 식신 목록에서 어혼을 끼우면 전투가 훨씬 수월해요.',
  '상점의 마을 스킨에서 보랏빛 벚꽃 마을로 바꿔 보세요.',
  '도깨비불은 최대 8개까지 모여요. 필살기는 3개를 씁니다.',
  '벗에게 초밥을 선물받으면 기력이 회복돼요.'
];
const BUBBLE_LINES = {
  left: ['달빛이 참 곱네요… 오늘은 어디로 가 볼까요?', '등불이 흔들리는 걸 보니, 고갯길에 뭔가 있나 봐요.', '초밥이 부족하면 벗들에게 부탁해 보세요.'],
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
   2. STATE
   ===================================================================== */
const SAVE_KEY = 'moon_garden_save_v3';
let state = null;
let curScreen = 'courtyard';

function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function defaultState() {
  return {
    name: '세이메이', sound: true, lv: 1, exp: 0, gold: 20000, jade: 300, sushi: 100, sushiMax: 100, tickets: 10,
    skin: 'village', skins: { village: true, sakura: true, autumn: false },
    chars: { sira: { lv: 1, exp: 0, souls: [null, null] }, yukino: { lv: 1, exp: 0, souls: [null, null] }, kohaku: { lv: 1, exp: 0, souls: [null, null] } },
    newFlags: {},
    party: ['sira', 'yukino', 'kohaku'],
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
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      state = Object.assign(defaultState(), s);
      state.chars = state.chars || {};
      ['sira'].forEach(id => { if (!state.chars[id]) state.chars[id] = { lv: 1, exp: 0, souls: [null, null] }; });
      state.party = (state.party || []).filter(id => state.chars[id]);
      if (!state.party.length) state.party = ['sira'];
      Object.values(state.chars).forEach(c => { if (!Array.isArray(c.souls)) c.souls = [null, null]; });
      state.stats = Object.assign({ wins: 0, summons: 0, totalDmg: 0 }, state.stats || {});
      if (state.name === '백월의 시라') state.name = '세이메이';
      return;
    }
  } catch (e) { console.warn('load failed', e); }
  state = defaultState();
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_moon' });
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_wind' });
  state.souls.push({ uid: 's' + (state.soulUid++), id: 's_guard' });
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { } }, 80);
}
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { } }

/* =====================================================================
   3. AUDIO — BGM(마을/전투) + 동양풍 SFX (비프음 없음)
   ===================================================================== */
let AC = null;
function ac() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
}
function tone(freq, dur, o = {}) {
  const c = ac(); if (!c) return;
  const { type = 'sine', vol = 0.05, delay = 0, attack = 0.01, slideTo = null, vib = 0, vibRate = 5 } = o;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    if (vib) {
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = vibRate; lg.gain.value = vib; lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination); osc.start(t0); osc.stop(t0 + dur + 0.05);
  } catch (e) { }
}
function noiseBurst(dur, o = {}) {
  const c = ac(); if (!c) return;
  const { vol = 0.08, delay = 0, type = 'bandpass', freq = 1200, q = 0.8, freqTo = null } = o;
  try {
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (e) { }
}
/* 목탁 + 풍경 */
function woodKnock(delay, vol) {
  tone(178, 0.22, { type: 'sine', vol, delay, slideTo: 146, attack: 0.004 });
  tone(356, 0.09, { type: 'triangle', vol: vol * 0.32, delay, slideTo: 300 });
  noiseBurst(0.06, { delay, vol: vol * 0.45, type: 'lowpass', freq: 420, q: 0.7 });
}
function chime(freqs, vol, delay) {
  freqs.forEach((f, i) => tone(f, 1.15 + i * 0.25, { type: 'sine', vol, delay: delay + i * 0.055, attack: 0.004 }));
}
function sfxWood() {
  if (!state || !state.sound) return;
  woodKnock(0, 0.1);
  chime([1568, 2093], 0.026, 0.05);
}
function sfxPaper() {
  if (!state || !state.sound) return;
  noiseBurst(0.26, { vol: 0.055, freq: 2600, q: 0.5, freqTo: 1500 });
  noiseBurst(0.16, { vol: 0.042, delay: 0.09, freq: 3400, q: 0.7 });
  noiseBurst(0.13, { vol: 0.03, delay: 0.2, freq: 1900, q: 0.6 });
}
const SFX = {
  click() { sfxWood(); },
  tab() { sfxWood(); },
  paper() { sfxPaper(); },
  hit() { if (!state.sound) return; noiseBurst(0.09, { vol: 0.12, type: 'lowpass', freq: 520, q: 0.8 }); tone(110, 0.13, { type: 'sine', vol: 0.08, slideTo: 62 }); },
  skill() { if (!state.sound) return; noiseBurst(0.22, { vol: 0.06, freq: 900, q: 0.9, freqTo: 2400 }); chime([880, 1320], 0.03, 0.03); },
  ult() { if (!state.sound) return; tone(74, 0.5, { type: 'sine', vol: 0.16, slideTo: 50, attack: 0.005 }); noiseBurst(0.25, { vol: 0.08, type: 'lowpass', freq: 380 }); [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.035, delay: 0.12 + i * 0.08 })); },
  heal() { if (!state.sound) return; [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.7, { type: 'sine', vol: 0.042, delay: i * 0.08 })); },
  buff() { if (!state.sound) return; [523, 659].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.045, delay: i * 0.09 })); tone(1318, 0.6, { type: 'sine', vol: 0.022, delay: 0.12 }); },
  win() { if (!state.sound) return; [523, 587, 659, 784, 1047].forEach((f, i) => { tone(f, 0.9, { type: 'triangle', vol: 0.04, delay: i * 0.12 }); tone(f * 2, 0.5, { type: 'sine', vol: 0.016, delay: i * 0.12 }); }); },
  lose() { if (!state.sound) return; [392, 330, 262].forEach((f, i) => tone(f, 1.0, { type: 'sine', vol: 0.055, delay: i * 0.18, slideTo: f * 0.94 })); },
  coin() { if (!state.sound) return; chime([1760, 2349], 0.032, 0); },
  summon(rar) {
    if (!state.sound) return;
    if (rar === 'R') { chime([784, 988], 0.038, 0); }
    else if (rar === 'SR') { [587, 698, 880, 1047].forEach((f, i) => tone(f, 0.8, { type: 'triangle', vol: 0.038, delay: i * 0.09 })); chime([1568], 0.028, 0.3); }
    else { tone(62, 0.9, { type: 'sine', vol: 0.17, slideTo: 44, attack: 0.004 }); noiseBurst(0.4, { vol: 0.085, type: 'lowpass', freq: 300 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 1.1, { type: 'sine', vol: 0.032, delay: 0.15 + i * 0.09 })); }
  },
  err() { if (!state.sound) return; woodKnock(0, 0.075); woodKnock(0.12, 0.06); }
};

/* ---- BGM manager: 마을 ↔ 전투 부드러운 전환 ---- */
const BGM = {
  tracks: {}, cur: null, unlocked: false,
  init() {
    if (this.tracks.courtyard) return;
    const mk = (src) => { const a = new Audio(src); a.loop = true; a.preload = 'auto'; a.volume = 0; return a; };
    this.tracks.courtyard = mk('assets/bgm_courtyard.mp3');
    this.tracks.battle = mk('assets/bgm_battle.mp3');
  },
  unlock() {
    this.init();
    if (this.unlocked) return;
    this.unlocked = true;
    if (state.sound) this.play(this.cur || (curScreen === 'battle' ? 'battle' : 'courtyard'));
  },
  play(name) {
    this.cur = name;
    if (!this.unlocked || !state.sound) return;
    this.init();
    const next = this.tracks[name]; if (!next) return;
    if (!next.paused && next.volume > 0.05) return;
    const prevName = Object.keys(this.tracks).find(k => k !== name && !this.tracks[k].paused);
    if (prevName) {
      const prev = this.tracks[prevName];
      this._fade(prev, 0, 900, () => { try { prev.pause(); } catch (e) { } });
    }
    try { const p = next.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
    this._fade(next, name === 'battle' ? 0.24 : 0.28, 1400);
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
    if (!state.sound || !this.unlocked || !this.cur) return;
    const a = this.tracks[this.cur]; if (!a) return;
    try { const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
    this._fade(a, this.cur === 'battle' ? 0.24 : 0.28, 700);
  }
};
const VOICES = {};
function playVoice(src) {
  if (!state.sound || !src) return;
  try {
    if (!VOICES[src]) { VOICES[src] = new Audio(src); VOICES[src].preload = 'auto'; }
    const a = VOICES[src]; a.currentTime = 0; a.volume = 0.9;
    const p = a.play(); if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}
function stopVoices() { Object.values(VOICES).forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) { } }); }

/* =====================================================================
   4. SMALL UI HELPERS
   ===================================================================== */
let toastTimer = null;
function toast(msg, ms = 2200) {
  const t = $('#toast'); t.innerHTML = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
let btTimer = null;
function bigToast(title, sub, ms = 1700) {
  const t = $('#bigToast'); t.innerHTML = `<div class="bt-t">${title}</div><div class="bt-s">${sub || ''}</div>`;
  t.classList.remove('hidden'); requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(btTimer); btTimer = setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.classList.add('hidden'), 300); }, ms);
}
function showScreen(name) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const el = $('#scr-' + name); if (el) el.classList.add('active');
  curScreen = name;
  BGM.play(name === 'battle' ? 'battle' : 'courtyard');
}
function openOverlay(id) { $('#' + id).classList.remove('hidden'); }
function closeOverlay(id) { $('#' + id).classList.add('hidden'); }

function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = Math.min(vw / 1280, vh / 720);
  stage.style.setProperty('--sc', s);
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  stage.classList.toggle('portrait-mode', vh > vw);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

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
   6. COURTYARD
   ===================================================================== */
function applySkin(id) {
  const sk = SKINS[id] || SKINS.village;
  state.skin = sk.id;
  stage.dataset.skin = sk.id;
  $('#cyBg').style.backgroundImage = `url("${sk.img}")`;
  document.documentElement.style.setProperty('--cy-img', `url("${sk.img}")`);
  renderBubbles();
  fxSkin = sk.leaf;
  save();
}
function renderBubbles() {
  const skin = state.skin;
  const pos = skin === 'sakura'
    ? [{ k: 'left', x: 12.5, y: 44, t: '…' }, { k: 'center', x: 48.4, y: 45.5, t: '?' }, { k: 'right', x: 76.6, y: 46, t: '!' }]
    : [{ k: 'left', x: 18.5, y: 44, t: '…' }, { k: 'center', x: 50.5, y: 42, t: '?' }, { k: 'right', x: 73.4, y: 47.2, t: '!' }];
  const box = $('#bubbles');
  box.innerHTML = pos.map((p, i) => `<button class="bubble" data-k="${p.k}" style="left:${p.x}%;top:${p.y}%;animation-delay:${i * 0.5}s">${p.t}</button>`).join('');
  $$('.bubble', box).forEach(b => b.addEventListener('click', () => {
    SFX.click();
    toast(pick(BUBBLE_LINES[b.dataset.k]));
  }));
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
  else if (kind === 'petal') { p.w = rnd(6, 11); p.vx = rnd(-0.65, -0.15); p.vy = rnd(0.55, 1.15); p.rot = rnd(0, 6.28); p.vr = rnd(-0.025, 0.025); p.kind = 'petal'; }
  else { p.w = rnd(7, 13); p.vx = rnd(-1.1, -0.3); p.vy = rnd(0.5, 1.2); p.rot = rnd(0, 6.28); p.vr = rnd(-0.04, 0.04); p.kind = 'maple'; }
  return p;
}
function resetParts() { parts.length = 0; const n = fxSkin === 'mote' ? 46 : 34; for (let i = 0; i < n; i++) parts.push(spawnPart(true)); }
resetParts();
let lastT = performance.now();
function fxLoop(t) {
  const dt = Math.min(48, t - lastT); lastT = t;
  fxCtx.clearRect(0, 0, 1280, 720);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.kind === 'mote') {
      p.ph += dt * 0.002;
      p.x += p.vx * dt * 0.06 + Math.sin(p.ph) * 0.22;
      p.y += p.vy * dt * 0.06;
      if (p.y < -10) { parts[i] = spawnPart(false); parts[i].y = 730; continue; }
      const a = 0.35 + 0.45 * Math.abs(Math.sin(p.ph * 1.7));
      fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.w, 0, 6.283);
      const g = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w * 4);
      g.addColorStop(0, `rgba(255,236,170,${a})`); g.addColorStop(1, 'rgba(255,200,90,0)');
      fxCtx.fillStyle = g; fxCtx.fill();
    } else {
      p.rot += p.vr * dt * 0.06;
      p.x += (p.vx + Math.sin(p.rot) * 0.35) * dt * 0.06;
      p.y += p.vy * dt * 0.08;
      if (p.y > 730 || p.x < -40) { parts[i] = spawnPart(false); continue; }
      fxCtx.save(); fxCtx.translate(p.x, p.y); fxCtx.rotate(p.rot);
      if (p.kind === 'petal') {
        fxCtx.fillStyle = 'rgba(255,170,225,0.78)';
        fxCtx.beginPath(); fxCtx.ellipse(0, 0, p.w, p.w * 0.55, 0, 0, 6.283); fxCtx.fill();
      } else {
        fxCtx.fillStyle = pick(['rgba(255,120,50,0.85)', 'rgba(230,70,40,0.85)', 'rgba(255,170,60,0.85)']);
        for (let k = 0; k < 5; k++) { fxCtx.save(); fxCtx.rotate(k * 1.2566); fxCtx.beginPath(); fxCtx.ellipse(0, -p.w * 0.55, p.w * 0.32, p.w * 0.62, 0, 0, 6.283); fxCtx.fill(); fxCtx.restore(); }
      }
      fxCtx.restore();
    }
  }
  requestAnimationFrame(fxLoop);
}
requestAnimationFrame(fxLoop);

/* ---- parallax ---- */
function onPointerMove(e) {
  if (curScreen !== 'courtyard') return;
  const r = stage.getBoundingClientRect();
  const nx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
  const ny = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  stage.style.setProperty('--px', (-nx * 7) + 'px');
  stage.style.setProperty('--py', (-ny * 4) + 'px');
  stage.style.setProperty('--px2', (nx * 10) + 'px');
  stage.style.setProperty('--py2', (ny * 6) + 'px');
}
function onPointerLeave() {
  stage.style.setProperty('--px', '0px'); stage.style.setProperty('--py', '0px');
  stage.style.setProperty('--px2', '0px'); stage.style.setProperty('--py2', '0px');
}
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerleave', onPointerLeave);

/* hotspots */
$('#hsExplore').addEventListener('click', () => { SFX.click(); openExplore(); });
$('#hsSummon').addEventListener('click', () => { SFX.click(); openSummon(); });
$('#hsVillage').addEventListener('click', () => { SFX.click(); openVillageMenu(); });
$('#btnSkinQuick').addEventListener('click', () => { SFX.click(); openPanel('shop', 'skins'); });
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
  if (!silent) SFX.paper();
}
$('#dockToggle').addEventListener('click', () => setDockOpen(!dockOpen));
$$('.hd-tab').forEach(b => b.addEventListener('click', () => { SFX.click(); openPanel(b.dataset.tab); }));

const VILLAGE_ITEMS = [
  { icon: '盾', name: '결계', desc: '달빛 결계를 펼쳐 아군 전체의 방어를 높인다', run: () => { addBuffToParty('defUp'); toast('달빛 결계가 펼쳐졌다! 아군 전체 방어 증가'); } },
  { icon: '魂', name: '어혼 던전', desc: '고대 이무기에게서 희귀 어혼을 얻는다', run: () => { showScreen('explore'); exploreState.chapter = 'dungeon'; exploreState.stage = null; renderExplore(); } },
  { icon: '彩', name: '마을 스킨', desc: '마을의 계절을 바꾼다 (보유 스킨 즉시 장착)', run: () => openPanel('shop', 'skins') },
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
  if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요! 상점에서 구매하거나 벗에게 선물받으세요.'); return; }
  state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
  startBattle(ch, st);
}

/* =====================================================================
   9. SUMMON
   ===================================================================== */
const RAR_ORDER = { R: 1, SR: 2, SSR: 3, SP: 4 };
const DUP_JADE = { R: 15, SR: 30, SSR: 80, SP: 150 };
function openSummon() {
  showScreen('summon'); renderSummonTop(); resetDraw(); updateRes();
}
function renderSummonTop() {
  $('#smCost1').textContent = `부적 1 · 보유 ${state.tickets}`;
  $('#smCost10').textContent = `부적 10 · 보유 ${state.tickets}`;
}
const drawCanvas = $('#drawCanvas'); const dctx = drawCanvas.getContext('2d');
let drawEnergy = 0, drawing = false, lastPt = null, trail = [], drawGuideT = 0;
const STAR = [];
(function () {
  const cx = 260, cy = 208, R = 148;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * (Math.PI * 4 / 5); STAR.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
})();
function resetDraw() { drawEnergy = 0; drawing = false; lastPt = null; trail = []; updateDrawUI(); }
function updateDrawUI() {
  $('#drawFill').style.width = drawEnergy + '%';
  $('#drawPct').textContent = '영력 ' + Math.round(drawEnergy) + '%';
  $('#drawTip').textContent = drawEnergy >= 100 ? '부적이 완성되었다!' : drawEnergy > 0 ? '계속 그려 영력을 채우세요' : '부적 위에 손가락으로 별을 그려 보세요';
}
function drawAmulet() {
  drawGuideT += 0.016;
  dctx.clearRect(0, 0, 520, 440);
  const cx = 260, cy = 208;
  const g = dctx.createRadialGradient(cx, cy, 10, cx, cy, 230);
  g.addColorStop(0, 'rgba(90,60,170,.35)'); g.addColorStop(1, 'rgba(20,14,44,0)');
  dctx.fillStyle = g; dctx.fillRect(0, 0, 520, 440);
  dctx.lineWidth = 2; dctx.strokeStyle = 'rgba(240,196,106,.55)';
  dctx.beginPath(); dctx.arc(cx, cy, 172, 0, 6.283); dctx.stroke();
  dctx.setLineDash([6, 8]); dctx.strokeStyle = 'rgba(240,196,106,.35)';
  dctx.beginPath(); dctx.arc(cx, cy, 158, 0, 6.283); dctx.stroke(); dctx.setLineDash([]);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * 6.283; dctx.strokeStyle = 'rgba(240,196,106,.35)'; dctx.lineWidth = 1.5;
    dctx.beginPath(); dctx.moveTo(cx + Math.cos(a) * 172, cy + Math.sin(a) * 172); dctx.lineTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186); dctx.stroke();
  }
  dctx.setLineDash([10, 10]); dctx.lineWidth = 3; dctx.strokeStyle = 'rgba(255,214,120,.5)';
  dctx.beginPath(); STAR.forEach((p, i) => i ? dctx.lineTo(p[0], p[1]) : dctx.moveTo(p[0], p[1])); dctx.closePath(); dctx.stroke(); dctx.setLineDash([]);
  STAR.forEach(p => { dctx.beginPath(); dctx.arc(p[0], p[1], 6, 0, 6.283); dctx.fillStyle = 'rgba(255,230,160,.85)'; dctx.fill(); });
  dctx.font = '700 30px "Gowun Batang","Noto Serif CJK KR",serif'; dctx.textAlign = 'center'; dctx.fillStyle = 'rgba(255,220,150,.3)';
  dctx.fillText('退 魔 召 靈', cx, cy + 6);
  if (trail.length > 1) {
    for (let i = 1; i < trail.length; i++) {
      const a = i / trail.length;
      dctx.strokeStyle = `rgba(255,214,120,${a * 0.95})`;
      dctx.lineWidth = 3 + a * 5; dctx.lineCap = 'round'; dctx.shadowBlur = 18; dctx.shadowColor = 'rgba(255,190,90,.95)';
      dctx.beginPath(); dctx.moveTo(trail[i - 1].x, trail[i - 1].y); dctx.lineTo(trail[i].x, trail[i].y); dctx.stroke();
    }
    dctx.shadowBlur = 0;
  }
  if (drawEnergy > 0) {
    dctx.lineWidth = 7; dctx.strokeStyle = 'rgba(255,220,130,.95)'; dctx.shadowBlur = 14; dctx.shadowColor = 'rgba(255,190,90,.9)';
    dctx.beginPath(); dctx.arc(cx, cy, 196, -Math.PI / 2, -Math.PI / 2 + Math.min(1, drawEnergy / 100) * 6.283); dctx.stroke(); dctx.shadowBlur = 0;
  }
  if (drawEnergy >= 100) {
    dctx.fillStyle = `rgba(255,230,170,${0.12 + 0.1 * Math.sin(drawGuideT * 9)})`; dctx.fillRect(0, 0, 520, 440);
  }
  requestAnimationFrame(drawAmulet);
}
requestAnimationFrame(drawAmulet);
function canvasPt(e) {
  const r = drawCanvas.getBoundingClientRect();
  const sc = r.width / 520;
  return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
}
drawCanvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (curScreen !== 'summon') return;
  drawCanvas.setPointerCapture(e.pointerId);
  drawing = true; lastPt = canvasPt(e); trail.push(lastPt);
  if (drawEnergy >= 100) return;
});
drawCanvas.addEventListener('pointermove', e => {
  if (!drawing) return;
  const p = canvasPt(e);
  if (lastPt) {
    const d = Math.hypot(p.x - lastPt.x, p.y - lastPt.y);
    if (d > 1.5) {
      if (Math.hypot(p.x - 260, p.y - 208) < 210) drawEnergy = Math.min(100, drawEnergy + d / 11);
      trail.push(p); if (trail.length > 120) trail.shift();
      lastPt = p; updateDrawUI();
      if (drawEnergy >= 100) { drawing = false; onAmuletComplete(); }
    }
  }
});
const endDraw = () => { drawing = false; lastPt = null; };
drawCanvas.addEventListener('pointerup', endDraw);
drawCanvas.addEventListener('pointercancel', endDraw);
drawCanvas.addEventListener('pointerleave', () => { lastPt = null; });
let amuletLock = false;
function onAmuletComplete() {
  if (amuletLock) return;
  amuletLock = true;
  setTimeout(() => { amuletLock = false; resetDraw(); }, 1800);
  if (!consumeTicket(1)) { SFX.err(); toast('신비한 부적이 부족해요! 상점에서 구매하거나 곡옥으로 소환하세요.'); return; }
  doSummon(1);
}
function consumeTicket(n) { if (state.tickets >= n) { state.tickets -= n; renderSummonTop(); updateRes(); save(); return true; } return false; }
$('#btnSum1').addEventListener('click', () => { SFX.click(); if (!consumeTicket(1)) { SFX.err(); toast('부적이 부족해요!'); return; } doSummon(1); });
$('#btnSum10').addEventListener('click', () => { SFX.click(); if (!consumeTicket(10)) { SFX.err(); toast('부적이 10장 필요해요! (보유 ' + state.tickets + ')'); return; } doSummon(10); });
$('#btnSumJade').addEventListener('click', () => {
  SFX.click();
  if (state.jade < 30) { SFX.err(); toast('곡옥이 부족해요!'); return; }
  state.jade -= 30; updateRes(); save(); doSummon(1);
});

function rollRarity(guaranteeSR) {
  const r = Math.random();
  let rar = r < 0.015 ? 'SP' : r < 0.10 ? 'SSR' : r < 0.40 ? 'SR' : 'R';
  if (guaranteeSR && rar === 'R') rar = 'SR';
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
    if (RAR_ORDER[rar] >= 2) guarantee = false;
    const pool = ROSTER_IDS.filter(id => CHARS[id].rarity === rar);
    const res = grantChar(pick(pool));
    results.push(res);
  }
  state.stats.summons += count;
  missionAdd('summon', count);
  updateRes(); save();
  playSummonCinematic(results);
}

/* ---- cinematic ---- */
let cineToken = 0;
async function playSummonCinematic(results) {
  const token = ++cineToken;
  const cine = $('#cine');
  const best = results.slice().sort((a, b) => RAR_ORDER[b.rarity] - RAR_ORDER[a.rarity])[0];
  const def = CHARS[best.id];
  const rar = best.rarity;
  const rc = { R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d', SP: '#ff6b9a' }[rar];
  const voice = def.voice || ((rar === 'SSR' || rar === 'SP') ? 'assets/v_ssr.mp3' : null);
  cine.classList.remove('hidden');
  cine.innerHTML = `
    <div class="cine-bg ${rar}"></div>
    <div class="cine-rays"></div>
    <div class="cine-rings">${rar !== 'R' ? '<span class="cine-ring"></span><span class="cine-ring"></span><span class="cine-ring"></span>' : ''}</div>
    <div class="cine-flash"></div>
    <img class="cine-ssr" src="assets/summon_ssr.webp" alt="">
    <div class="cine-quote">“${esc(def.quote)}”</div>
    <img class="cine-char" src="${def.img}" alt="" style="--cc:${rc}">
    <div class="cine-banner" style="--rc:${rc}">
      <div class="cine-rar">${rar}</div>
      <div class="cine-name">${esc(def.name)}</div>
      <div class="cine-sub">${best.isNew ? '새로운 식신 획득!' : '중복 획득 · 곡옥 +' + best.dupJade}</div>
    </div>
    <button class="cine-skip">건너뛰기 ▸</button>
    <button class="cine-ok btn-main"><b>확인</b></button>`;
  const skip = { v: false };
  cine.querySelector('.cine-skip').addEventListener('click', () => { skip.v = true; SFX.click(); });
  const wait = async ms => { const end = performance.now() + ms; while (performance.now() < end) { if (skip.v || token !== cineToken) return; await sleep(30); } };
  const ee = s => cine.querySelector(s);
  SFX.summon(rar);
  await wait(rar === 'R' ? 500 : rar === 'SR' ? 900 : 1100);
  if (token !== cineToken) return;
  if (rar === 'SSR' || rar === 'SP') {
    ee('.cine-rays').classList.add('on');
    ee('.cine-quote').classList.add('on');
    playVoice(voice);
    ee('.cine-char').classList.add('show');
    await wait(skip.v ? 0 : 1400);
    if (token !== cineToken) return;
    ee('.cine-ssr').classList.add('on');
    SFX.ult();
    await wait(skip.v ? 0 : 2600);
    if (token !== cineToken) return;
    ee('.cine-ssr').classList.remove('on');
    ee('.cine-char').classList.add('full');
    ee('.cine-banner').classList.add('on');
  } else {
    if (rar === 'SR' && voice) playVoice(voice);
    ee('.cine-quote').classList.add('on');
    ee('.cine-char').classList.add('show');
    await wait(skip.v ? 0 : 500);
    ee('.cine-char').classList.add('full');
    ee('.cine-banner').classList.add('on');
  }
  if (token !== cineToken) return;
  ee('.cine-ok').classList.add('on');
  await new Promise(res => { ee('.cine-ok').addEventListener('click', res, { once: true }); });
  if (token !== cineToken) return;
  SFX.click(); stopVoices();
  if (results.length > 1) {
    Array.from(cine.children).forEach(ch => { ch.style.visibility = 'hidden'; });
    const grid = document.createElement('div');
    grid.className = 'cine-ten';
    grid.innerHTML = `<h3>10연차 소환 결과</h3><div class="ten-grid">${results.map((r, i) => {
      const d = CHARS[r.id]; const c = { R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d', SP: '#ff6b9a' }[r.rarity];
      return `<div class="ten-card r-${r.rarity}" style="--rc:${c};animation-delay:${i * 0.06}s">${r.isNew ? '<span class="tc-new">NEW</span>' : ''}<span class="tc-r">${r.rarity}</span><img src="${d.img}" alt=""><span class="tc-n">${esc(d.name)}</span></div>`;
    }).join('')}</div><button class="btn-main" id="tenOk"><b>확인</b></button>`;
    cine.appendChild(grid);
    await new Promise(res => { grid.querySelector('#tenOk').addEventListener('click', res, { once: true }); });
  }
  if (token !== cineToken) return;
  cine.classList.add('hidden'); cine.innerHTML = '';
  updateRes(); renderSummonTop(); saveNow();
}

/* =====================================================================
   10. BATTLE — 2.5D 대각선 원근 전투
   ===================================================================== */
let B = null;
const WIN_LINES = { '공격': '…끝났군.', '속공': '바람이 멎으면, 승부도 끝나지.', '치유': '다들 무사한가요. 그걸로 됐어요.', '보조': '모두의 힘이 닿았군.', '방어': '길은 지켜졌다.', '백귀술사': '달빛이 돌아왔다.' };
const SPEED = () => (B && B.fast ? 2 : 1);
const sl = ms => new Promise(r => setTimeout(r, ms / (B ? SPEED() : 1)));
const FX_ACCENT = { slash: '#f0d9a8', fire: '#f0945a', dark: '#a892e8', heal: '#9fdcb8', lightning: '#f0dc7a', pillar: '#f0d9a8', ring: '#e8c78a' };
const MEDAL_INFO = { basic: { label: '기본 공격' }, skill: { label: '스킬' }, ult: { label: '필살' } };

/* 아군: 좌하단 대각선 진형(앞쪽=좌하단, 큰 스케일) / 적군: 우상단 원근 축소 */
const ALLY_SLOTS = [
  { x: 186, y: 660, s: 1.00, h: 338, w: 212 },
  { x: 362, y: 620, s: 0.94, h: 338, w: 212 },
  { x: 516, y: 584, s: 0.87, h: 338, w: 212 }
];
function enemySlots(list) {
  const n = list.length;
  const bossIdx = list.findIndex(u => u.boss);
  if (n === 1) return [{ x: 930, y: 520, s: 0.92, h: 300, w: 214 }];
  if (n === 2) return [{ x: 862, y: 505, s: 0.86, h: 300, w: 204 }, { x: 1006, y: 452, s: 0.76, h: 300, w: 204 }];
  if (bossIdx === 0) return [{ x: 842, y: 512, s: 0.88, h: 300, w: 214 }, { x: 996, y: 456, s: 0.77, h: 300, w: 204 }, { x: 700, y: 442, s: 0.72, h: 300, w: 198 }];
  return [{ x: 806, y: 512, s: 0.85, h: 300, w: 204 }, { x: 950, y: 462, s: 0.78, h: 300, w: 204 }, { x: 1020, y: 408, s: 0.71, h: 300, w: 198 }];
}
function battleBgFor(ch, st) {
  if (st.boss || ch.id === 'dungeon') return 'assets/bg_boss_arena.png';
  if (ch.id === 'ch2') return 'assets/bg_village_battle.png';
  return 'assets/bg_forest_battle.png';
}

function emblemSvg(kind, acc) {
  if (kind === 'basic') {
    return `<svg viewBox="0 0 64 64" fill="none" stroke="${acc}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="32" cy="32" r="25" stroke="rgba(240,220,180,.26)"/>
      <path d="M13 48C24 30 38 18 53 12" stroke-width="3.2"/>
      <path d="M43 48C49 42 53 34 54 24C46 28 39 36 35 45Z" fill="${acc}" fill-opacity=".24"/>
      <circle cx="18" cy="20" r="1.8" fill="${acc}" stroke="none"/>
      <circle cx="46" cy="19" r="1.2" fill="${acc}" stroke="none"/>
    </svg>`;
  }
  if (kind === 'skill') {
    return `<svg viewBox="0 0 64 64" fill="none" stroke="${acc}" stroke-width="2.1" stroke-linejoin="round">
      <circle cx="32" cy="32" r="25" stroke="rgba(240,220,180,.26)"/>
      <g fill="${acc}" fill-opacity=".26">
        <path d="M32 32C32 22 39 15 48 17C44 22 42 28 40 34C37 34 34 33 32 32Z"/>
        <path d="M32 32C22 32 15 25 17 16C22 20 28 22 34 24C34 27 33 30 32 32Z"/>
        <path d="M32 32C32 42 25 49 16 47C20 42 22 36 24 30C27 30 30 31 32 32Z"/>
      </g>
      <circle cx="32" cy="32" r="3.4" fill="${acc}"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 64" fill="none" stroke="${acc}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="32" cy="32" r="25" stroke="rgba(240,220,180,.26)"/>
    <circle cx="32" cy="32" r="11" fill="${acc}" fill-opacity=".24"/>
    <path d="M32 10v7M32 47v7M10 32h7M47 32h7M16.4 16.4l5 5M42.6 42.6l5 5M47.6 16.4l-5 5M21.4 42.6l-5 5" stroke-width="2.6"/>
    <path d="M32 24l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.3-4.2 6-.9z" fill="${acc}" fill-opacity=".66" stroke="none"/>
  </svg>`;
}

function skillTags(sk) {
  const t = [];
  if (sk.kind === 'dmg') t.push(sk.target === 'all' ? '광역' : '단일');
  if (sk.kind === 'heal') t.push('회복');
  if (sk.kind === 'buff') t.push('버프');
  if (sk.shieldPct) t.push('보호막');
  if (sk.status) t.push('디버프');
  if (sk.buff && sk.kind !== 'buff') t.push('버프');
  if (sk.energy > 0) t.push('행동게이지');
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
  if (sk.shieldPct) L.push(`보호막 — 최대 생명 ${Math.round(sk.shieldPct * 100)}%까지 피해 흡수 · 3턴`);
  if (sk.status) {
    const nm = STATUS[sk.status].name, c = Math.round(sk.statusChance * 100);
    let eff = '', turns = 3;
    if (sk.status === 'atkDown') eff = '공격 -28%';
    else if (sk.status === 'defDown') eff = '방어 -25%';
    else if (sk.status === 'weak') eff = '받는 피해 +20%';
    else if (sk.status === 'poison') eff = '매 턴 최대 생명 6% 피해';
    else if (sk.status === 'freeze') { eff = '행동 불가'; turns = 2; }
    else if (sk.status === 'stun') { eff = '행동 불가'; turns = 1; }
    else if (sk.status === 'silence') eff = '스킬 사용 불가';
    L.push(`${nm} ${c}% · ${turns}턴 (${eff})`);
  }
  if (sk.kind === 'dmg' && sk.buff) {
    if (sk.buff === 'defUp') L.push('자신 방어 증가 +45% · 3턴');
    else if (sk.buff === 'spdUp') L.push('자신 속도 증가 +30% · 3턴');
    else if (sk.buff === 'atkUp') L.push(sk.buffAll ? '아군 전체 공격 증가 +32% · 3턴' : '자신 공격 증가 +32% · 3턴');
  }
  if (sk.kind === 'shield' && sk.buff === 'defUp') L.push('아군 전체 방어 증가 +45% · 3턴');
  if (sk.energy > 0) L.push(`도깨비불 +${sk.energy}${sk.cost ? ` (소모 ${sk.cost})` : ''}`);
  else if (sk.cost) L.push(`도깨비불 소모 ${sk.cost}`);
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
    immune: [], vuln: null, boss: false, kit: def.kit, isPlayer: !!def.fixed, el: null, slotEl: null, dmgDealt: 0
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

function startBattle(ch, st) {
  const allies = state.party.map((id, i) => makeAllyUnit(id, i));
  const enemies = st.enemies.map((e, i) => makeEnemyUnit(e.ref, e.lv, i));
  $('#btBg').style.backgroundImage = `url("${battleBgFor(ch, st)}")`;
  $('#btStageName').textContent = `${ch.name.split(' · ')[0]} · ${st.name}`;
  B = {
    ch, st, allies, enemies, round: 1, dokko: 2, auto: false, fast: false, over: false, running: false,
    awaiting: false, awaitTarget: null, resolveAction: null, actor: null, lastTick: performance.now(), lastOrder: 0,
    turnCount: 0, started: false
  };
  if (partyFieldBuff) { allies.forEach(a => addStatus(a, 'defUp', 99)); partyFieldBuff = 0; }
  $('#btAllies').innerHTML = ''; $('#btEnemies').innerHTML = ''; $('#btFx').innerHTML = ''; $('#btActions').innerHTML = '';
  hideActor(); hideSkillTip();
  allies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btAllies').appendChild(el); placeUnit(u, ALLY_SLOTS[i] || ALLY_SLOTS[ALLY_SLOTS.length - 1]); });
  const eps = enemySlots(enemies);
  enemies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btEnemies').appendChild(el); placeUnit(u, eps[i]); });
  refreshAllUnits();
  renderDokko(); renderRound(); renderTg(); renderTurnOrder();
  showScreen('battle');
  const begin = () => {
    if (!B) return;
    banner(st.boss ? '보스전 · ' + st.name : st.name);
    SFX.buff();
    if (!B.running) { B.running = true; B.lastTick = performance.now(); battleLoop(); }
  };
  if (STORY[st.id]) runStory(st.id, begin); else begin();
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
      <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,214,120,.55)" stroke-width="2"/>
      <path d="M100 14 L126 80 L196 82 L140 124 L160 192 L100 152 L40 192 L60 124 L4 82 L74 80 Z" fill="none" stroke="#ffd98a" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="100" cy="100" r="60" fill="none" stroke="rgba(255,214,120,.35)" stroke-width="1.4" stroke-dasharray="4 6"/>
    </svg></div>
    <div class="u-shadow"></div>
    <div class="unit ${u.side} ${isBack ? 'back' : 'alt'}">
      <img class="u-art" src="${art}" alt="${esc(u.name)}" draggable="false">
      ${imm}
      <div class="u-buffs"></div>
      <div class="u-plate"><div class="u-name">${esc(u.name)}</div><div class="u-bar"><i></i></div><div class="u-hp"></div><div class="u-gauge"><i></i></div></div>
    </div>`;
  if (u.side === 'enemy') slot.querySelector('.unit').addEventListener('click', () => onEnemyClick(u));
  u.el = slot.querySelector('.unit');
  return slot;
}
function placeUnit(u, p) {
  const H = p.h || 300;
  u.slotEl.style.left = p.x + 'px';
  u.slotEl.style.top = (p.y - H) + 'px';
  u.slotEl.style.width = (p.w || 204) + 'px';
  u.slotEl.style.height = H + 'px';
  u.slotEl.style.transform = `translateX(-50%) scale(${p.s})`;
  u.slotEl.style.zIndex = u.side === 'ally' ? String(6 - (u.uid.charCodeAt(1) || 0)) : String(4);
  u.feetY = p.y;
}
function refreshUnit(u) {
  if (!u.el) return;
  const pct = clamp(u.hp / u.maxHp * 100, 0, 100);
  u.el.querySelector('.u-bar i').style.width = pct + '%';
  u.el.querySelector('.u-hp').textContent = `${Math.max(0, Math.round(u.hp))} / ${u.maxHp}`;
  u.el.querySelector('.u-gauge i').style.width = clamp(u.gauge, 0, 100) + '%';
  u.el.querySelector('.u-buffs').innerHTML = u.statuses.map(s => {
    const st = STATUS[s.type];
    return `<span class="bf ${st.kind}" title="${st.name} (${s.turns}턴)">${st.short}${s.turns < 90 && s.turns > 1 ? '<sup>' + s.turns + '</sup>' : ''}</span>`;
  }).join('');
  u.el.classList.toggle('dead', u.dead);
  u.slotEl && u.slotEl.classList.toggle('dead', u.dead);
}
function refreshAllUnits() { if (!B) return; [...B.allies, ...B.enemies].forEach(refreshUnit); }
function renderDokko() {
  const box = $('#btDokko'); if (!box) return;
  let h = '<span class="dk-label">도깨비불</span>';
  for (let i = 0; i < 8; i++) h += `<span class="dk-flame ${i < B.dokko ? 'on' : ''}"></span>`;
  h += `<span class="dk-count">${B.dokko}/8</span>`;
  box.innerHTML = h;
}
function renderRound() { $('#btRound').textContent = '턴 ' + B.round; }
function renderTg() {
  const a = $('#tgAuto'), s = $('#tgSpeed');
  a.textContent = B.auto ? '자동' : '수동';
  a.classList.toggle('on', !B.auto);
  s.classList.toggle('on', B.fast);
}
function renderTurnOrder() {
  const box = $('#btTurnOrder'); if (!box || !B) return;
  const list = [...B.allies, ...B.enemies].filter(u => !u.dead)
    .sort((a, b) => (b.gauge + (b === B.actor ? 200 : 0)) - (a.gauge + (a === B.actor ? 200 : 0)));
  box.innerHTML = list.map(u => `<div class="to-item ${u.side} ${u === B.actor ? 'cur' : ''} ${u.boss ? 'boss' : ''}" style="--g:${clamp(u.gauge, 0, 100)}" title="${esc(u.name)}"><img src="${u.img}" alt=""></div>`).join('');
}
$('#tgAuto').addEventListener('click', () => {
  if (!B) return; SFX.click(); B.auto = !B.auto; renderTg();
  if (B.auto && B.awaiting && B.resolveAction) {
    const u = B.currentActor; const sk = allyAI(u); const tg = pickTargetForAI(u, sk);
    clearTargeting(); $('#btActions').innerHTML = ''; hideSkillTip();
    const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; r({ sk, target: tg });
  }
});
$('#tgSpeed').addEventListener('click', () => { if (!B) return; SFX.click(); B.fast = !B.fast; renderTg(); });
$('#btnBattleExit').addEventListener('click', () => {
  if (!B) return; SFX.click(); B.over = true; B.running = false;
  const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; if (r) r({ abort: true });
  $('#btActions').innerHTML = ''; hideActor(); hideSkillTip(); $('#story').classList.add('hidden');
  showScreen('explore'); renderExplore();
});

function aliveOf(side) { return (side === 'ally' ? B.allies : B.enemies).filter(u => !u.dead); }
function hasStatus(u, t) { return u.statuses.some(s => s.type === t); }
function addStatus(u, type, turns, val) {
  const ex = u.statuses.find(s => s.type === type);
  if (type === 'shield') {
    const amt = val || Math.round(u.maxHp * 0.18);
    if (ex) { ex.turns = Math.max(ex.turns, turns); ex.val = Math.max(ex.val, amt); } else u.statuses.push({ type, turns, val: amt });
    u.shield = u.statuses.find(s => s.type === 'shield').val;
  } else if (ex) ex.turns = Math.max(ex.turns, turns); else u.statuses.push({ type, turns });
  refreshUnit(u);
}
function removeStatus(u, type) {
  u.statuses = u.statuses.filter(s => s.type !== type);
  if (type === 'shield') u.shield = 0;
  refreshUnit(u);
}
function tryStatus(src, t, type, chance) {
  if (t.dead || !type) return;
  if ((t.immune || []).includes(type)) {
    popText(t, (type === 'defDown' && t.immuneLabel === '방어 저항') ? '저항' : '면역', 'immune');
    return;
  }
  if (Math.random() >= chance) return;
  const turns = type === 'freeze' ? 2 : (type === 'stun' ? 1 : 3);
  addStatus(t, type, turns);
  setTimeout(() => popText(t, STATUS[type].short, 'dot'), 120);
}

function unitPos(u) {
  const r = u.el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const sc = sr.width / 1280;
  return { x: (r.left + r.width / 2 - sr.left) / sc, y: (r.top + r.height * 0.42 - sr.top) / sc };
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
  if (shakeLock) return; shakeLock = true;
  stage.classList.add('shake'); setTimeout(() => { stage.classList.remove('shake'); shakeLock = false; }, 320);
}
function flashStage() { stage.classList.add('flash'); setTimeout(() => stage.classList.remove('flash'), 320); }
function popText(u, txt, cls = '') {
  if (!u.el) return;
  const d = document.createElement('div'); d.className = 'dmg-pop ' + cls; d.innerHTML = txt;
  u.el.appendChild(d); setTimeout(() => d.remove(), 1000);
}

async function battleLoop() {
  B.lastTick = performance.now();
  while (B && !B.over) {
    const now = performance.now();
    let dt = Math.min(80, now - B.lastTick); B.lastTick = now;
    if (!B.turnBusy) {
      [...B.allies, ...B.enemies].forEach(u => {
        if (u.dead) return;
        let sp = u.spd; if (hasStatus(u, 'spdUp')) sp *= 1.3;
        u.gauge = Math.min(100, u.gauge + sp * 0.00078 * dt * SPEED());
      });
      [...B.allies, ...B.enemies].forEach(u => { if (u.el && !u.dead) u.el.querySelector('.u-gauge i').style.width = clamp(u.gauge, 0, 100) + '%'; });
      if (now - B.lastOrder > 150) { B.lastOrder = now; renderTurnOrder(); }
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
    if (u.hp <= 0) { u.dead = true; refreshUnit(u); if (u.side === 'ally') hideActor(); await sl(450); return endTurn(u); }
  }
  if (hasStatus(u, 'stun')) {
    popText(u, '기절', 'miss'); removeStatus(u, 'stun');
    await sl(620);
    if (u.side === 'ally') hideActor();
    u.el.classList.remove('active'); u.slotEl.classList.remove('turn');
    return endTurn(u);
  }
  if (hasStatus(u, 'freeze')) {
    popText(u, '빙결', 'miss'); removeStatus(u, 'freeze');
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
}
function endTurn(u) {
  if (!u) return;
  u.gauge = 0;
  u.statuses.forEach(s => { if (s.turns < 90) s.turns--; });
  u.statuses = u.statuses.filter(s => s.turns > 0);
  if (!u.statuses.some(s => s.type === 'shield')) u.shield = 0;
  refreshUnit(u);
  if (B) { renderDokko(); renderTurnOrder(); }
}
function showActor(u) {
  const a = $('#btActor');
  $('#btActorImg').src = u.img; $('#btActorName').textContent = u.name; $('#btActorRole').textContent = `${ROLE_BADGE[u.role] || ''} ${u.role} · Lv.${u.lv}`;
  a.classList.add('show');
}
function hideActor() { $('#btActor').classList.remove('show'); }

/* ---- player action UI : 원형 스킬 메달 + 길게 누르기/호버 설명 ---- */
function waitPlayerAction(u) {
  return new Promise(resolve => {
    B.awaiting = true; B.resolveAction = resolve; B.currentActor = u;
    renderActionButtons(u);
  });
}
function clearTargeting() {
  if (!B) return;
  B.awaitTarget = null;
  $$('#btEnemies .unit').forEach(el => el.classList.remove('targetable'));
  $$('#btActions .medal').forEach(b => b.classList.remove('picked'));
}
function onEnemyClick(u) {
  if (!B || !B.awaitTarget || u.dead) return;
  const { sk } = B.awaitTarget;
  clearTargeting(); hideSkillTip();
  const r = B.resolveAction; B.resolveAction = null; B.awaiting = false;
  $('#btActions').innerHTML = '';
  r({ sk, target: u });
}
function showSkillTip(u, key, sk, pinned) {
  const tip = $('#btTip'); if (!tip) return;
  const silenced = hasStatus(u, 'silence');
  let foot = '눌러서 사용';
  if (silenced && sk.cost > 0) foot = '침묵 중 — 스킬을 쓸 수 없음';
  else if (B.dokko < sk.cost) foot = '도깨비불이 부족함';
  tip.innerHTML = `<h4>${esc(sk.name)} <span class="tip-owner">${esc(u.name)} · ${MEDAL_INFO[key].label}</span></h4>
    <div class="tip-tags">${skillTags(sk).map(t => `<span class="tip-tag">${t}</span>`).join('')}</div>
    ${skillDetailLines(sk).map(l => `<div class="tip-line">${esc(l)}</div>`).join('')}
    <div class="tip-foot">${foot}</div>`;
  tip.classList.add('show'); tip.dataset.pinned = pinned ? '1' : '0';
}
function hideSkillTip() { const tip = $('#btTip'); if (tip) { tip.classList.remove('show'); tip.dataset.pinned = '0'; } }

function renderActionButtons(u) {
  const acts = $('#btActions');
  const silenced = hasStatus(u, 'silence');
  const mk = (key, sk) => {
    const dis = (B.dokko < sk.cost) || (silenced && sk.cost > 0);
    const acc = FX_ACCENT[sk.fx] || '#f0d9a8';
    return `<button class="medal ${key} ${dis ? 'off' : ''}" data-sk="${key}" ${dis ? 'disabled' : ''} aria-label="${esc(sk.name)}">
      <span class="medal-disc" style="--acc:${acc}">${emblemSvg(key, acc)}</span>
      <span class="medal-cost">${sk.cost}</span>
    </button>`;
  };
  acts.innerHTML = mk('basic', u.kit.basic) + mk('skill', u.kit.skill) + mk('ult', u.kit.ult);
  $$('.medal', acts).forEach(btn => {
    const key = btn.dataset.sk, sk = u.kit[key];
    let lpTimer = null, lpFired = false;
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showSkillTip(u, key, sk, false); });
    btn.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && $('#btTip').dataset.pinned !== '1') hideSkillTip(); });
    btn.addEventListener('pointerdown', e => {
      lpFired = false;
      clearTimeout(lpTimer);
      lpTimer = setTimeout(() => { lpFired = true; showSkillTip(u, key, sk, true); }, 400);
    });
    const cancelLp = () => { clearTimeout(lpTimer); };
    btn.addEventListener('pointerup', cancelLp);
    btn.addEventListener('pointercancel', cancelLp);
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('click', () => {
      cancelLp();
      if (lpFired) { lpFired = false; return; }
      if (!B || !B.awaiting) return;
      if (silenced && sk.cost > 0) { SFX.err(); toast('침묵 상태 — 스킬을 쓸 수 없어요.'); return; }
      if (B.dokko < sk.cost) { SFX.err(); toast('도깨비불이 부족해요!'); return; }
      SFX.click(); hideSkillTip();
      const needTarget = sk.kind === 'dmg' && sk.target === 'one';
      if (!needTarget) {
        clearTargeting(); const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; acts.innerHTML = '';
        r({ sk, target: null }); return;
      }
      const alive = aliveOf('enemy');
      if (alive.length === 1) {
        clearTargeting(); const r = B.resolveAction; B.resolveAction = null; B.awaiting = false; acts.innerHTML = '';
        r({ sk, target: alive[0] }); return;
      }
      B.awaitTarget = { sk };
      $$('#btEnemies .unit').forEach(el => el.classList.toggle('targetable', !el.classList.contains('dead')));
      $$('.medal', acts).forEach(b => b.classList.toggle('picked', b === btn));
      toast('대상을 선택하세요', 1200);
    });
  });
}

function allyAI(u) {
  const k = u.kit, foes = aliveOf('enemy'), mates = aliveOf('ally');
  if (hasStatus(u, 'silence')) return k.basic;
  const hurt = mates.filter(m => m.hp / m.maxHp < 0.62).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (k.ult.kind === 'heal' && hurt && mates.filter(m => m.hp / m.maxHp < 0.7).length >= 2 && B.dokko >= k.ult.cost) return k.ult;
  if (k.skill.kind === 'heal' && hurt && B.dokko >= k.skill.cost) return k.skill;
  if (k.skill.kind === 'shield' && B.dokko >= k.skill.cost && mates.filter(m => !hasStatus(m, 'shield')).length >= 2) return k.skill;
  if (k.skill.kind === 'buff' && B.dokko >= k.skill.cost && mates.filter(m => !hasStatus(m, k.skill.buff)).length >= 2) return k.skill;
  if (B.dokko >= k.ult.cost && (k.ult.kind !== 'dmg' || foes.length >= 2 || k.ult.mult >= 2)) return k.ult;
  if (B.dokko >= k.skill.cost && k.skill.kind === 'dmg' && Math.random() < 0.55) return k.skill;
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
  let base = atk * perHit * (1 - dfn / (dfn + 520));
  base *= rnd(0.93, 1.07);
  if (hasStatus(t, 'weak')) base *= 1.2;
  const crit = Math.random() < (u.crit || 0.05) && sk.kind === 'dmg';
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

/* 스킬 컷인: 1.0초, non-blocking (pointer-events:none) 사선 컷인 */
function showCutin(u, sk, isUlt) {
  const layer = $('#btFx'); if (!layer) return;
  const old = layer.querySelector('.cutin'); if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'cutin' + (isUlt ? ' ult' : '');
  el.innerHTML = `<div class="cutin-band"></div>
    <img class="cutin-art" src="${u.img}" alt="">
    <div class="cutin-text">
      <small>${ROLE_BADGE[u.role] || ''} ${esc(u.name)}</small>
      <b>${esc(sk.name)}</b>
      <span class="cutin-tag">${isUlt ? '필 살' : '스 킬'}</span>
    </div>`;
  layer.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 1060);
}

async function performAction(u, sk, target) {
  if (!B || B.over) return;
  const isAlly = u.side === 'ally';
  if (sk.cost && isAlly) B.dokko = Math.max(0, B.dokko - sk.cost);
  const tag = sk.kind === 'heal' ? 'heal' : (sk.kind === 'buff' || sk.kind === 'shield') ? 'buff' : sk.cost >= 3 ? 'ult' : sk.cost >= 2 ? 'skill' : 'hit';
  if (isAlly && (sk.cost >= 2)) showCutin(u, sk, sk.cost >= 3);
  if (tag === 'heal') SFX.heal(); else if (tag === 'buff') SFX.buff(); else if (tag === 'ult') SFX.ult(); else if (tag === 'skill') SFX.skill(); else SFX.hit();

  if (sk.kind === 'heal') {
    let targets = sk.target === 'all' ? aliveOf(u.side) : aliveOf(u.side).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1);
    const ring = document.createElement('div'); ring.className = 'fx-ring'; ring.style.left = (u.side === 'ally' ? 300 : 900) + 'px'; ring.style.top = '420px'; $('#btFx').appendChild(ring); setTimeout(() => ring.remove(), 650);
    await sl(200);
    targets.forEach(t => {
      const heal = Math.round(t.maxHp * sk.healPct + u.atk * 0.5);
      t.hp = Math.min(t.maxHp, t.hp + heal);
      popText(t, '+' + heal, 'heal'); refreshUnit(t);
      const p2 = unitPos(t); const pl = document.createElement('div'); pl.className = 'fx-pillar warm'; pl.style.left = p2.x + 'px'; pl.style.top = (p2.y - 30) + 'px'; pl.style.height = '400px'; $('#btFx').appendChild(pl); setTimeout(() => pl.remove(), 650);
    });
    if (sk.buff) targets.forEach(t => addStatus(t, sk.buff, sk.buffTurns));
    if (isAlly) { B.dokko = Math.min(8, B.dokko + (sk.energy || 0)); renderDokko(); }
    await sl(520);
    return;
  }
  if (sk.kind === 'buff') {
    const targets = aliveOf(u.side);
    spawnFx('ring', u);
    await sl(220);
    targets.forEach(t => {
      addStatus(t, sk.buff, sk.buffTurns);
      popText(t, sk.buff === 'atkUp' ? '공↑' : sk.buff === 'spdUp' ? '속↑' : '방↑', 'heal');
    });
    if (isAlly) { B.dokko = Math.min(8, B.dokko + (sk.energy || 0)); renderDokko(); }
    await sl(420);
    return;
  }
  if (sk.kind === 'shield') {
    const targets = aliveOf(u.side);
    spawnFx('ring', u);
    await sl(220);
    targets.forEach(t => {
      addStatus(t, 'shield', 3, Math.round(t.maxHp * sk.shieldPct));
      if (sk.buff) addStatus(t, sk.buff, sk.buffTurns);
      popText(t, '보호막', 'heal');
      const p2 = unitPos(t);
      const sh = document.createElement('div'); sh.className = 'shield-aura'; sh.style.left = p2.x + 'px'; sh.style.top = (p2.y - 20) + 'px';
      $('#btFx').appendChild(sh); setTimeout(() => sh.remove(), 800);
    });
    refreshAllUnits();
    if (isAlly) { B.dokko = Math.min(8, B.dokko + (sk.energy || 0)); renderDokko(); }
    await sl(460);
    return;
  }
  // damage
  let targets = sk.target === 'all' ? aliveOf(u.side === 'ally' ? 'enemy' : 'ally') : [target].filter(t => t && !t.dead);
  if (!targets.length) targets = aliveOf(u.side === 'ally' ? 'enemy' : 'ally').slice(0, 1);
  const multi = targets.length > 1;
  const lungeCls = u.side === 'ally' ? 'lunge-right' : 'lunge-left';
  if (!multi && (sk.hits || 1) <= 1) u.el.classList.add(lungeCls);
  u.el.classList.add('acting');
  await sl(150);
  const hits = sk.hits || 1;
  for (let h = 0; h < hits; h++) {
    for (const t of targets) {
      if (t.dead) continue;
      const res = calcDamage(u, t, sk);
      const ap = applyDamage(t, res.dmg);
      if (isAlly) { u.dmgDealt = (u.dmgDealt || 0) + res.dmg; state.stats.totalDmg = (state.stats.totalDmg || 0) + res.dmg; }
      spawnFx(sk.fx, t, sk.cost >= 3);
      popText(t, res.crit ? '✦ ' + ap.loss : '' + ap.loss, res.crit ? 'crit' : '');
      if (ap.absorbed > 0) setTimeout(() => popText(t, '보호막 -' + ap.absorbed, 'miss'), 90);
      t.el.classList.add('hit'); const tel = t.el; setTimeout(() => tel.classList.remove('hit'), 340);
      if (res.crit) { shakeStage(); if (sk.cost >= 3) flashStage(); }
      if (t.hp <= 0 && !t.dead) { t.dead = true; setTimeout(() => refreshUnit(t), 260); }
      refreshUnit(t);
      onUnitDamaged(t);
      if (sk.status && !t.dead) tryStatus(u, t, sk.status, sk.statusChance);
      refreshUnit(t);
    }
    await sl(hits > 1 ? 150 : 60);
  }
  u.el.classList.remove(lungeCls, 'acting');
  if (sk.buff) {
    const list = sk.buffAll ? aliveOf('ally') : [u];
    list.forEach(t => { if (!t.dead) addStatus(t, sk.buff, sk.buffTurns); });
  }
  if (isAlly) { B.dokko = Math.min(8, B.dokko + (sk.energy || 0)); renderDokko(); }
  await sl(360);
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
        const inst = { uid: 's' + (state.soulUid++), id: d.id }; state.souls.push(inst);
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
  const dropHtml = drops.map(d => `<div class="rs-drop r-${d.rarity}" style="--rc:${{ R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d', SP: '#ff6b9a' }[d.rarity]}">${d.name} <small>${d.txt}</small></div>`).join('');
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
const rarColor = r => ({ R: '#5eb0ff', SR: '#b980ff', SSR: '#ffbe4d', SP: '#ff6b9a' }[r] || '#9aa');
function chCardHtml(id, opts = {}) {
  const def = CHARS[id]; const owned = !!state.chars[id];
  const lv = owned ? state.chars[id].lv : 0;
  return `<div class="ch-card r-${def.rarity} ${owned ? '' : 'unowned'}" data-cid="${id}" style="--rc:${rarColor(def.rarity)}">
    <span class="cc-rar rch">${def.rarity}</span>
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
  else if (panelTab === 'friends') { title.textContent = '벗'; sub.textContent = '응원과 초밥 선물'; body.innerHTML = renderFriends(); bindFriends(); }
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
    <div class="pt-hint">아래 목록에서 식신을 눌러 진법에 넣거나 뺄 수 있어요 (최대 3명)</div>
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
    else { if (state.party.length >= 3) { toast('진법은 3명까지 출전할 수 있어요. 먼저 한 명을 빼 주세요.'); return; } state.party.push(id); }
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
    return tabs + `<div class="sh-skins">${SKIN_ORDER.map(id => {
      const sk = SKINS[id]; const owned = state.skins[id]; const eq = state.skin === id;
      const soldTxt = sk.price ? `◆ ${sk.price}` : '무료';
      let btn;
      if (eq) btn = `<button class="sk-btn" disabled>✓ 장착 중</button>`;
      else if (owned) btn = `<button class="sk-btn" data-equip="${id}">장착하기</button>`;
      else btn = `<button class="sk-btn" data-buy="${id}">구매 · ${soldTxt}</button>`;
      return `<div class="sk-card ${eq ? 'on' : ''}">
        <span class="sk-badge">${eq ? '장착 중' : owned ? '보유 중' : sk.price ? '곡옥 상점' : '무료'}</span>
        <div class="sk-img" style="background-image:url('${sk.img}')"></div>
        <div class="sk-info"><b>${sk.name}</b><small>${sk.desc}</small></div>
        ${btn}
      </div>`;
    }).join('')}</div>
    <div style="margin-top:16px;font-size:15px;color:var(--muted)">※ 장착한 마을 스킨은 메인 마을 배경에 바로 적용됩니다. 보랏빛 벚꽃 마을은 꽃잎이, 단풍 노을 마을은 단풍잎이 흩날려요.</div>`;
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
  $$('#panelBody [data-equip]').forEach(b => b.addEventListener('click', () => { SFX.click(); applySkin(b.dataset.equip); toast(SKINS[b.dataset.equip].name + ' 적용!'); renderPanel(); }));
  $$('#panelBody [data-buy]').forEach(b => b.addEventListener('click', () => {
    const sk = SKINS[b.dataset.buy];
    if (state.jade < sk.price) { SFX.err(); toast('곡옥이 부족해요! (필요 ' + sk.price + ')'); return; }
    SFX.coin(); state.jade -= sk.price; state.skins[sk.id] = true; applySkin(sk.id);
    toast(sk.name + ' 구매 완료! 마을에 적용되었어요'); updateRes(); save(); renderPanel();
  }));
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

/* ---- friends (벗) ---- */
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
    <div style="margin-top:14px;font-size:15px;color:var(--muted)">응원과 선물은 벗마다 하루 1회씩 가능합니다. · 초밥 현재 ${state.sushi}/${state.sushiMax}</div>`;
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
      ${sk.map((s, i) => `<div class="sp-skill"><div class="sk-ic">${emblemSvg(kinds[i], FX_ACCENT[s.fx] || '#f0d9a8')}</div><div><b>${esc(s.name)}</b><span class="sk-tag">${tags[i]}</span><p>${esc(s.desc)}</p><div class="sk-detail">${skillDetailLines(s).join(' · ')}</div></div></div>`).join('')}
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
  const ds = $('#btnDetailSkills');
  if (ds) ds.addEventListener('click', () => {
    SFX.click(); const def = CHARS[rosterSel]; const ks = [def.kit.basic, def.kit.skill, def.kit.ult];
    const kinds = ['basic', 'skill', 'ult'];
    showModal(esc(def.name) + ' 스킬', def.role + ' · ' + def.rarity, `<div class="sp-skills">${ks.map((s, i) => `<div class="sp-skill"><div class="sk-ic">${emblemSvg(kinds[i], FX_ACCENT[s.fx] || '#f0d9a8')}</div><div><b>${esc(s.name)}</b><span class="sk-tag">${i === 0 ? '기본' : '도깨비불 ' + s.cost}</span><p>${esc(s.desc || skillDetailLines(s).join(' · '))}</p><div class="sk-detail">${skillDetailLines(s).join(' · ')}</div></div></div>`).join('')}</div>`);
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
    <div class="st-row"><div class="grow">사운드<small>마을·전투 배경음과 효과음</small></div><button class="sw ${state.sound ? 'on' : ''}" id="swSound">${state.sound ? 'ON' : 'OFF'}</button></div>
    <div class="st-row"><div class="grow">마을 스킨<small>현재: ${SKINS[state.skin].name}</small></div><button class="sw" id="swSkin">변경</button></div>
    <div class="st-row"><div class="grow">저장<small>진행 상황은 이 기기에 자동 저장됩니다</small></div><button class="sw" id="swSave">지금 저장</button></div>
    <div class="st-row"><div class="grow">게임 정보<small>도담록 · 오리지널 IP</small></div><span style="font-size:14px;color:var(--muted)">v1.1</span></div>
    <div class="st-row" style="border:none"><div class="grow">처음부터<small>모든 진행도를 지우고 새로 시작합니다</small></div><button class="st-danger" id="swReset">초기화</button></div>`;
  openOverlay('setModal');
  $('#swSound').addEventListener('click', () => {
    state.sound = !state.sound; updateRes(); save();
    if (state.sound) { BGM.unlock(); BGM.resume(); SFX.click(); } else { BGM.pauseAll(); stopVoices(); }
    openSettings();
  });
  $('#swSkin').addEventListener('click', () => { SFX.click(); closeOverlay('setModal'); openPanel('shop', 'skins'); });
  $('#swSave').addEventListener('click', () => { saveNow(); SFX.coin(); toast('저장되었습니다.'); });
  let armed = false;
  $('#swReset').addEventListener('click', () => {
    if (!armed) { armed = true; $('#swReset').textContent = '정말 초기화?'; return; }
    localStorage.removeItem(SAVE_KEY); localStorage.removeItem('moon_garden_save_v2'); localStorage.removeItem('moon_garden_save_v1'); location.reload();
  });
}
$('#setModal').addEventListener('click', e => { if (e.target.id === 'setModal') closeOverlay('setModal'); });

/* back buttons */
$$('[data-back]').forEach(b => b.addEventListener('click', () => { SFX.click(); showScreen(b.dataset.back); updateRes(); }));

/* =====================================================================
   13. INIT
   ===================================================================== */
function init() {
  loadState();
  if (state.sound === undefined) state.sound = true;
  freshDaily();
  resize();
  Object.values(SKINS).forEach(sk => { const i = new Image(); i.src = sk.img; });
  Object.values(CHAR_BACK).forEach(src => { const i = new Image(); i.src = src; });
  applySkin(SKINS[state.skin] ? state.skin : 'village');
  updateRes();
  renderSummonTop();
  setDockOpen(false, true);
  showScreen('courtyard');
  save();
  // 첫 사용자 클릭: BGM 페이드인
  const firstGesture = () => { BGM.unlock(); window.removeEventListener('pointerdown', firstGesture, true); window.removeEventListener('keydown', firstGesture, true); };
  window.addEventListener('pointerdown', firstGesture, true);
  window.addEventListener('keydown', firstGesture, true);
  // 툴팁: 다른 곳을 누르면 닫힘
  stage.addEventListener('pointerdown', e => {
    const tip = $('#btTip');
    if (tip && tip.classList.contains('show') && tip.dataset.pinned === '1' && !(e.target.closest && e.target.closest('.medal'))) hideSkillTip();
  }, true);
  window.MG = { state, CHARS, ENEMIES, CHAPTERS, SKINS, STORY, SOULS, BGM, SFX, openExplore, openSummon, openPanel, openRanking, startBattle, tryEnterStage, doSummon, applySkin, updateRes, showScreen, renderExplore, renderPanel, renderRanking, saveNow, setDockOpen, getB: () => B, dbg: { tryStatus, onUnitDamaged, applyDamage, calcDamage, addStatus, hasStatus, refreshUnit, renderDokko } };
}
init();
