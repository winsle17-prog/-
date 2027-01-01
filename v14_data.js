'use strict';
/* =====================================================================
   도담록 v1.4 — 원작 《음양사 for kakao》(2017.8.1) 고증 데이터 확장
   · 음양사 3인(세이메이 · 카구라 · 히로마사) + 도담록 통일 화풍 식신 로스터
   · 원작 어혼 14종(2·4세트 효과 · 요일 드랍 · 6슬롯 · +15 강화)
   · 제1장~제18장 원작 스토리 챕터 + 던전 허브(각성 · 어혼 오로치 1~10층 · 결계 돌파 · 백귀야행)
   ===================================================================== */

/* ---------- 1. 식신 로스터 재구성 ---------- */
(function applyV14Roster() {
  /* 구버전 비원작·구화풍 로스터 정리 (통일 화풍 시트 100% 사용) */
  ['kazeno', 'chochin', 'momo', 'kappa', 'sakura', 'aoi', 'hozuki', 'suzuka', 'byakko', 'raiden', 'amaterasu', 'reika'].forEach(id => { delete CHARS[id]; });
  /* 코하쿠는 정원 안내 NPC 전용 — 플레이어블/소환/도감에서 제외 */
  if (CHARS.kohaku) CHARS.kohaku.fixed = true;
  /* 설녀: 원작 《음양사》 등급은 SR */
  CHARS.yukino.rarity = 'SR';
  CHARS.yukino.cv = '스와 아야카';
  CHARS.sira.cv = '스기야마 노리아키';

  const mkSkill = (o) => Object.assign({ cost: 0, kind: 'dmg', mult: 1.0, hits: 1, target: 'one', fx: 'slash', status: null, statusChance: 0, buff: null, buffTurns: 3, healPct: 0, shieldPct: 0, energy: 1 }, o);

  function finalize(c) {
    ['basic', 'skill', 'skill2', 'ult'].forEach(k => {
      const sk = c.kit[k]; if (!sk) return;
      sk.key = k;
      if (!sk.vfx) sk.vfx = vfxStyleFor(c.id, k, sk);
      if (!sk.icon) sk.icon = skillIconFor(c.id, k, sk);
    });
    CHARS[c.id] = c;
    return c;
  }
  function buildDefKit(d) {
    const c = mkChar(d);
    const kit = DEFAULT_KITS[c.role]();
    const fx = d.fx || [];
    const nm = d.names, ds = d.desc || [];
    const b = Object.assign({}, kit.basic, { name: nm[0], desc: ds[0] || '', fx: fx[0] || kit.basic.fx });
    const s = Object.assign({}, kit.skill, { name: nm[1], desc: ds[1] || '', fx: fx[1] || kit.skill.fx });
    const u = Object.assign({}, kit.ult, { name: nm[2], desc: ds[2] || '', fx: fx[2] || kit.ult.fx });
    if (d.skillStatus) { s.status = d.skillStatus; s.statusChance = d.skillStatusChance || 0.4; }
    if (d.ultStatus) { u.status = d.ultStatus; u.statusChance = d.ultStatusChance || 0.4; }
    if (d.skillBuff) s.buff = d.skillBuff;
    if (d.ultMult) u.mult = d.ultMult;
    if (d.skillCd) s.cd = d.skillCd;
    if (d.ultCd) u.cd = d.ultCd;
    c.kit = { basic: b, skill: s, ult: u };
    return finalize(c);
  }

  /* --- 세이메이(기존 유지) --- */
  CHARS.sira.roleName = '음양사';

  /* --- 카구라 · 히로마사 (원작 음양사 2인) --- */
  const kagura = mkChar({
    id: 'kagura', name: '카구라', rarity: 'SSR', role: '백귀술사', fixed: true, cv: '쿠기미야 리에',
    img: 'assets/kagura.png', voice: 'assets/voices/kagura_butterfly.mp3',
    hp: 1380, atk: 220, def: 88, spd: 116, crit: 0.08,
    quote: '「질풍이여, 이 몸의 소매를 타고 춤추라.」',
    desc: ['우산을 휘둘러 적 하나에게 공격력 100%의 피해를 준다.',
      '질풍의 힘으로 아군 전체의 공격력을 3턴간 높인다 (원작: 아군 1명 즉시 재행동). 재사용 2턴.',
      '요력이 담긴 우산을 펼쳐 아군 전체를 감싸 최대 생명 24%를 흡수하는 보호막을 만든다. 재사용 3턴.',
      '명계의 나비를 불러 적 전체에 2턴간 받는 피해 증가를 새긴다. 재사용 2턴.']
  });
  kagura.kit = {
    basic: mkSkill({ name: '우산 공격', desc: kagura.desc[0], mult: 1.0, fx: 'slash', cost: 0, energy: 0 }),
    skill: mkSkill({ name: '영매-질풍', desc: kagura.desc[1], kind: 'buff', target: 'all', buff: 'atkUp', buffTurns: 3, fx: 'ring', cost: 0, energy: 0, cd: 2 }),
    skill2: mkSkill({ name: '소환-우산', desc: kagura.desc[2], kind: 'shield', target: 'all', shieldPct: 0.24, fx: 'ring', cost: 0, energy: 0, cd: 3 }),
    ult: mkSkill({ name: '영매-지옥나비', desc: kagura.desc[3], kind: 'debuff', target: 'all', status: 'weak', statusChance: 1, fx: 'dark', cost: 0, energy: 0, cd: 2 })
  };
  finalize(kagura);

  const hiromasa = mkChar({
    id: 'hiromasa', name: '히로마사', rarity: 'SSR', role: '백귀술사', fixed: true, cv: '스즈키 타츠히사',
    img: 'assets/hiromasa.png', voice: null,
    hp: 1400, atk: 252, def: 84, spd: 114, crit: 0.12,
    quote: '「파마의 화살은 어둠을 꿰뚫는다.」',
    desc: ['영력이 담긴 화살을 쏘아 적 하나에게 공격력 100%의 피해를 준다.',
      '화살 3발을 쏘아 적 하나를 3회 공격한다 (80% → 90% → 100%). 재사용 2턴.',
      '영력이 담긴 화살을 2발 쏘아 적 전체에게 90%의 피해를 준다.',
      '흑표를 불러 아군 전체의 공세를 높이고 3턴간 공격력을 올린다. 재사용 3턴.']
  });
  hiromasa.kit = {
    basic: mkSkill({ name: '파마의 화살', desc: hiromasa.desc[0], mult: 1.0, fx: 'talisman', cost: 0, energy: 0 }),
    skill: mkSkill({ name: '삼연살', desc: hiromasa.desc[1], mult: 0.86, hits: 3, fx: 'slash', cost: 0, energy: 0, cd: 2 }),
    skill2: mkSkill({ name: '연속 발사', desc: hiromasa.desc[2], mult: 0.9, hits: 1, target: 'all', fx: 'talisman', cost: 0, energy: 0, cd: 2 }),
    ult: mkSkill({ name: '비술-표안', desc: hiromasa.desc[3], kind: 'buff', target: 'all', buff: 'atkUp', buffTurns: 3, fx: 'ring', cost: 0, energy: 0, cd: 3 })
  };
  finalize(hiromasa);

  /* --- 설녀(기존) 원작 등급 표기 정리 --- */
  CHARS.yukino.rarity = 'SR';

  /* --- 신규 통일 화풍 식신 6종 + N 도깨비 --- */
  buildDefKit({
    id: 'mio', name: '삼미호', rarity: 'R', role: '속공', img: 'assets/mio.png', cv: '사와시로 미유키',
    hp: 960, atk: 168, def: 58, spd: 112, crit: 0.08,
    quote: '「어머, 나를 유혹해 볼 셈이야?」',
    names: ['여우 발톱', '유혹', '홍안'],
    desc: ['붉은 발톱으로 적 하나를 할퀴어 공격력 100%의 피해를 준다.',
      '미혹의 기운으로 적 전체를 농락해 105%의 피해를 주고 50% 확률로 공격력을 낮춘다.',
      '홍안의 매혹으로 적 전체를 휩쓸어 125%의 피해를 주고 50% 확률로 중독을 남긴다.'],
    fx: ['slash', 'dark', 'fire'], skillStatus: 'atkDown', skillStatusChance: 0.5, ultStatus: 'poison', ultStatusChance: 0.5
  });
  buildDefKit({
    id: 'zashiki', name: '좌부동자', rarity: 'R', role: '보조', img: 'assets/zashiki.png', cv: '타케우치 쥰코',
    hp: 1020, atk: 128, def: 66, spd: 104, crit: 0.03,
    quote: '「잠시 운 좀 빌릴게요.」',
    names: ['영혼의 불꽃', '복운번영', '전화위복'],
    desc: ['영혼의 불꽃을 내뿜어 적 하나에게 100%의 피해를 주고 50% 확률로 도깨비불을 1개 획득한다.',
      '복운번영 — 아군 전체의 공격력을 높여 다음 턴을 노린다 (원작: 기선 도깨비불 획득).',
      '전화위복 — 자신의 생명을 대가로 아군 전체의 공세를 크게 끌어올린다 (공격 +32% · 3턴).'],
    fx: ['slash', 'ring', 'ring'], skillBuff: 'atkUp', ultMult: 1.0
  });
  (function () {
    const c = CHARS.zashiki;
    c.kit.skill = mkSkill({ name: '복운번영', desc: c.desc[1], kind: 'buff', target: 'all', buff: 'defUp', buffTurns: 3, fx: 'ring', cost: 2, energy: 1 });
    c.kit.ult = mkSkill({ name: '전화위복', desc: c.desc[2], kind: 'buff', target: 'all', buff: 'atkUp', buffTurns: 3, fx: 'ring', cost: 3, energy: 1 });
    c.kit.skill.key = 'skill'; c.kit.skill.vfx = 'buff'; c.kit.skill.icon = skillIconFor('zashiki', 'skill', c.kit.skill);
    c.kit.ult.key = 'ult'; c.kit.ult.vfx = 'star'; c.kit.ult.icon = skillIconFor('zashiki', 'ult', c.kit.ult);
  })();
  buildDefKit({
    id: 'yama', name: '산토끼', rarity: 'R', role: '보조', img: 'assets/yamausagi.png', cv: '토요사키 아키',
    hp: 980, atk: 138, def: 62, spd: 110, crit: 0.04,
    quote: '「달방아 찧기 바쁘다구요! 토끼춤 한 판 춰요!」',
    names: ['때리기', '토끼춤', '행운의 주사위'],
    desc: ['긴 귀를 휘둘러 적 하나에게 100%의 피해를 준다.',
      '신나는 토끼춤으로 아군 전체의 속도와 공세를 북돋운다 (공격력 증가 · 3턴).',
      '행운의 주사위를 굴려 아군 전체의 사기를 끌어올린다 (공격 +32% · 3턴).'],
    fx: ['slash', 'ring', 'ring'], skillBuff: 'atkUp', ultMult: 1.0
  });
  buildDefKit({
    id: 'ubume', name: '고획조', rarity: 'SR', role: '공격', img: 'assets/ubume.png', cv: '유키나리 토아',
    hp: 1180, atk: 212, def: 72, spd: 108, crit: 0.1,
    quote: '「이 깃털 아래, 아이를 지키는 어미의 칼날이 서려 있다.」',
    names: ['우산 베기', '천상학참', '협전'],
    desc: ['깃털 우산을 세워 적 하나를 벤다 (공격력 100%의 피해).',
      '하늘을 가르는 학의 칼날로 적 전체를 세 번 베어 120%의 피해를 주고 35% 확률로 방어를 약화한다.',
      '협전 — 깃털 칼날이 적 전체를 휩쓸어 135%의 피해를 주고 40% 확률로 방어를 약화한다.'],
    fx: ['slash', 'slash', 'slash'], skillStatus: 'defDown', skillStatusChance: 0.35, ultStatus: 'defDown', ultStatusChance: 0.4
  });
  (function () { const c = CHARS.ubume; c.kit.skill.mult = 0.5; c.kit.skill.hits = 3; c.kit.skill.target = 'all'; c.kit.ult.mult = 1.35; c.kit.ult.target = 'all'; })();
  buildDefKit({
    id: 'akatsuki', name: '자목동자', rarity: 'SSR', role: '공격', img: 'assets/ibaraki.png', cv: '후쿠야마 쥰',
    hp: 1420, atk: 262, def: 86, spd: 112, crit: 0.12,
    quote: '「이 한 팔로, 하늘까지 닿아 보이겠다.」',
    names: ['흑염', '지옥의 손', '전가'],
    desc: ['검은 불꽃을 두른 손으로 적 하나를 친다 (공격력 100%의 피해).',
      '거대한 지옥의 손을 불러 적 하나를 움켜쥐어 220%의 피해를 준다. 재사용 2턴.',
      '분노를 전가해 적 전체를 검은 화염으로 휩쓸어 128%의 피해를 주고 45% 확률로 기절시킨다.'],
    fx: ['slash', 'dark', 'fire'], ultStatus: 'stun', ultStatusChance: 0.45, ultMult: 1.28
  });
  (function () { const c = CHARS.akatsuki; c.kit.skill.mult = 2.2; c.kit.skill.target = 'one'; c.kit.skill.cd = 2; c.kit.skill.fx = 'dark'; c.kit.skill.vfx = 'dark'; c.kit.skill.icon = 'assets/sk_el_dark.png'; })();
  buildDefKit({
    id: 'tenmaru', name: '오오텐구', rarity: 'SSR', role: '보조', img: 'assets/ootengu.png', cv: '마에노 토모아키',
    hp: 1400, atk: 252, def: 88, spd: 110, crit: 0.1,
    quote: '「큰 바람은, 이 날개 끝에서 시작된다.」',
    names: ['깃털 폭풍', '강철의 깃', '진혼의 바람'],
    desc: ['거대한 날개를 퍼덕여 깃털 폭풍을 일으켜 적 전체에 105%의 피해를 준다.',
      '강철 같은 깃털로 적 전체를 두 번 베어 110%의 피해를 주고 45% 확률로 침묵시킨다.',
      '진혼의 바람으로 적 전체를 할퀴어 132%의 피해를 주고 60% 확률로 방어를 약화시킨다.'],
    fx: ['slash', 'wind', 'pillar'], ultStatus: 'defDown', ultStatusChance: 0.6, ultMult: 1.32
  });
  (function () { const c = CHARS.tenmaru; c.kit.skill.mult = 0.55; c.kit.skill.hits = 2; c.kit.skill.target = 'all'; c.kit.skill.status = 'silence'; c.kit.skill.statusChance = 0.45; c.kit.skill.fx = 'wind'; c.kit.skill.vfx = 'wind'; c.kit.skill.icon = 'assets/sk_el_wind.png'; c.kit.basic.target = 'all'; c.kit.basic.mult = 1.05; c.kit.ult.target = 'all'; c.kit.ult.mult = 1.32; })();
  buildDefKit({
    id: 'oni', name: '도깨비', rarity: 'N', role: '공격', img: 'assets/e_oni.png', cv: null,
    hp: 820, atk: 132, def: 50, spd: 98, crit: 0.04,
    quote: '「힝! 내 몽둥이 맛 좀 봐라!」',
    names: ['몽둥이 휘두르기', '엉거주춤 돌진', '도깨비 방망이'],
    desc: ['나무 몽둥이를 휘둘러 적 하나를 100%의 피해로 친다.',
      '비틀비틀 달려들어 적 하나를 150%의 피해로 내려친다.',
      '큰 방망이로 적 전체를 후려쳐 110%의 피해를 주고 35% 확률로 기절시킨다.'],
    fx: ['slash', 'slash', 'pillar'], ultStatus: 'stun', ultStatusChance: 0.35
  });

  /* ROSTER_IDS 재구성: 음양사 3인 + 식신 (통일 화풍 시트 100%) */
  const order = ['sira', 'kagura', 'hiromasa', 'tenmaru', 'akatsuki', 'yukino', 'ubume', 'mio', 'zashiki', 'yama', 'oni'];
  ROSTER_IDS.length = 0;
  order.forEach(id => { if (CHARS[id]) ROSTER_IDS.push(id); });
  try { TOTAL_CODEX = order.length; } catch (e) { }
  window.V14_ROSTER = order;
})();

/* ---------- 2. 챕터 보스용 원작 요괴 (기존 스프라이트 재사용) ---------- */
(function addAuthenticEnemies() {
  const mk = (id, base, name, trait) => {
    const b = ENEMIES[base];
    ENEMIES[id] = Object.assign({}, b, { name, boss: true, trait: trait || b.trait || '' });
  };
  mk('e_nekomata', 'e_kijo', '네코마타', '아홉 목숨 — 쓰러져도 되살아난다');
  mk('e_zashiki_b', 'e_oni', '폭주한 좌부동자', '어머니를 지키려는 집념이 요기를 뿜는다');
  mk('e_shotengu', 'e_karasu', '쇼텐구', '봉황숲의 검은 날개');
  mk('e_uwo', 'e_ubume', '우녀', '다리 위의 빗줄기');
  mk('e_aodokke', 'e_yasha', '청도깨비', '흑야산을 지키는 푸른 도깨비');
  mk('e_mugosa', 'e_hone', '무고사', '꿈을 좀먹는 독충의 술사');
  mk('e_yoho', 'e_aoandon', '요호', '기괴한 가면의 여우');
  mk('e_momoka', 'e_higan', '모모카', '복숭아꽃에 깃든 원한');
  mk('e_manpa', 'e_oni', '맹파', '밤중의 소동을 이끄는 검은 솥');
  mk('e_ibaraki_b', 'e_kuro', '자목동자', '하늘을 향한 지옥의 손');
  mk('e_momiji', 'e_kijo', '모미지', '붉게 물든 단풍의 귀신');
  mk('e_kuroseimei', 'e_kuro', '흑세이메이', '또 다른 세이메이 — 검은 부적');
  mk('e_yumiboss', 'e_ubume', '바람의 궁수', '휘몰아치는 바람을 실은 화살');
  mk('e_butterfly', 'e_karasu', '나비요정', '꿈속을 나는 나비의 날개');
  mk('e_jiangshi', 'e_hone', '첫째강시', '음계의 문을 지키는 강시');
  mk('e_musou', 'e_yasha', '흑무상 · 백무상', '명계의 저승사자 형제');
  mk('e_yaobikuni', 'e_higan', '야오비쿠니', '불사의 약을 품은 배신자');
  mk('e_final', 'e_kuro', '흑세이메이', '음과 양을 뒤바꾸려는 어둠의 음양사');
})();

/* ---------- 3. 제1장 ~ 제18장 (원작 2017 스토리 라인) + 던전 허브 ---------- */
const V14_CH_DEFS = [
  { n: 1, title: '참새기담', sub: '정원에 나타난 이누가미와 잃어버린 참새의 행방', boss: 'e_nekomata' },
  { n: 2, title: '행복의 저편', sub: '불로불사의 노부인과 좌부동자의 애틋한 약속', boss: 'e_zashiki_b' },
  { n: 3, title: '봉황숲의 점성술사', sub: '정체불명의 음기가 뒤덮은 봉황숲의 수수께끼', boss: 'e_shotengu' },
  { n: 4, title: '다리 위의 우녀', sub: '약해진 결계와 단교 위에 내리는 빗소리', boss: 'e_uwo' },
  { n: 5, title: '흑야산의 카미쿠이', sub: '사라진 카구라 — 머리카락을 먹는 요괴의 소문', boss: 'e_aodokke' },
  { n: 6, title: '비몽사몽', sub: '꿈과 현실의 경계에서 찾는 공포의 근원', boss: 'e_mugosa' },
  { n: 7, title: '잉어의 아름다움', sub: '연못가의 기괴한 가면과 불안해하는 갓파', boss: 'e_yoho' },
  { n: 8, title: '벚꽃과 복숭아꽃', sub: '광폭해진 벚꽃이 세이메이에게 묻는 복수', boss: 'e_momoka' },
  { n: 9, title: '한밤중의 소동', sub: '도성을 뛰어다니는 토끼 요괴의 소란', boss: 'e_manpa' },
  { n: 10, title: '누구를 위해 취하나', sub: '위협적인 기운을 풍기며 찾아온 자목동자', boss: 'e_ibaraki_b' },
  { n: 11, title: '붉게 물든 단풍숲', sub: '꿈은 인간의 내면을 비추는 거울', boss: 'e_momiji' },
  { n: 12, title: '또 다른 세이메이', sub: '악몽이 시작되는 또 하나의 세이메이', boss: 'e_kuroseimei' },
  { n: 13, title: '화살과 궁도', sub: '휘몰아치는 바람이 강력한 음기와 적을 싣고 온다', boss: 'e_yumiboss' },
  { n: 14, title: '꿈속의 만남', sub: '희미해져 가는 나비요정의 도움 요청', boss: 'e_butterfly' },
  { n: 15, title: '음계의 문', sub: '막내강시와 함께 잡혀간 오빠들을 구하러 가는 길', boss: 'e_jiangshi' },
  { n: 16, title: '명계의 심판', sub: '무상 형제의 도움으로 찾은 첫째강시', boss: 'e_musou' },
  { n: 17, title: '음양 역전', sub: '하늘이 어두워지고 도성 전체가 암흑에 휩싸인다', boss: 'e_yaobikuni' },
  { n: 18, title: '음양의 이치', sub: '남은 것은 현무가 수호하는 북쪽 흑야산뿐', boss: 'e_final' }
];
const V14_MOB_POOL = ['e_oni', 'e_karasu', 'e_hone', 'e_aoandon', 'e_kijo', 'e_yasha', 'e_ubume'];
(function rebuildChapters() {
  const list = [];
  V14_CH_DEFS.forEach(d => {
    const lv = 1 + (d.n - 1) * 3;
    const mob = (k) => V14_MOB_POOL[(d.n + k * 2) % V14_MOB_POOL.length];
    const bossDef = ENEMIES[d.boss];
    const bossCount = d.boss === 'e_musou' ? 2 : 1;
    const bosses = [];
    for (let i = 0; i < bossCount; i++) bosses.push({ ref: d.boss, lv: lv + 2 });
    if (bossCount === 1) bosses.push({ ref: mob(1), lv: lv + 1 }, { ref: mob(2), lv: lv + 1 });
    const ch = {
      id: 'ch' + d.n, num: d.n, name: `제${d.n}장 ${d.title}`, sub: d.sub, bg: null,
      stages: [
        {
          id: `${d.n}-1`, name: `${d.title} · 입구`, x: 22, y: 70,
          desc: `${d.sub}. 어둠이 스며든 길목에 요괴들이 어슬렁댄다.`,
          enemies: [{ ref: mob(0), lv }, { ref: mob(1), lv }, { ref: mob(2), lv }],
          cost: 3, rw: { gold: 600 + d.n * 380, exp: 55 + d.n * 42, jade: 5 + d.n * 2 }
        },
        {
          id: `${d.n}-2`, name: `${d.title} · 안갯길`, x: 48, y: 42,
          desc: `${d.title}의 한복판. 짙은 안개 너머 강한 기운이 엿보인다.`,
          enemies: [{ ref: mob(2), lv: lv + 1 }, { ref: mob(3), lv: lv + 1 }, { ref: mob(4), lv: lv + 1 }, { ref: mob(0), lv: lv + 1 }],
          cost: 3, rw: { gold: 800 + d.n * 460, exp: 75 + d.n * 50, jade: 7 + d.n * 2 }
        },
        {
          id: `${d.n}-3`, name: `${d.title} · ${bossDef.name}`, x: 75, y: 62, boss: true,
          desc: `${d.title}의 마지막 관문 — ${bossDef.name}. ${bossDef.trait || '강력한 요기가 어린다.'}`,
          enemies: bosses, cost: 4,
          rw: { gold: 1500 + d.n * 700, exp: 150 + d.n * 70, jade: 20 + d.n * 4, ticket: d.n % 2 === 0 ? 1 : 0 }
        }
      ]
    };
    list.push(ch);
  });
  CHAPTERS.length = 0;
  list.forEach(c => CHAPTERS.push(c));
  window.V14_CHAPTERS = CHAPTERS;
})();

/* ---- 던전 허브 (각성 · 어혼 오로치 1~10층 · 결계 돌파 · 백귀야행) ---- */
const V14_DUNGEONS = {
  soul: {
    name: '어혼 던전 · 무녀 오로치', sub: '요일마다 드랍되는 어혼이 다르다 · 토·일은 전 종류',
    floors: Array.from({ length: 10 }, (_, i) => {
      const f = i + 1;
      return {
        id: `soul-${f}`, name: `오로치 ${f}층`, x: 15 + (i % 5) * 17.5, y: i < 5 ? 68 : 36,
        boss: true, lv: 3 + f * 3,
        desc: `무녀 오로치가 지키는 어혼 던전 ${f}층. 층이 오를수록 더 높은 등급의 어혼이 떨어진다.`,
        enemies: [{ ref: 'e_orochi', lv: 2 + f * 3 }, { ref: 'e_karasu', lv: 1 + f * 3 }, { ref: 'e_abura' in ENEMIES ? 'e_abura' : 'e_hone', lv: 1 + f * 3 }],
        cost: 4, rw: { gold: 900 + f * 420, exp: 90 + f * 48, jade: 10 + f * 3 }, soulDrop: f
      };
    })
  },
  awaken: {
    name: '각성 던전', sub: '각성 재료를 모아 식신을 각성시킨다',
    floors: [
      { id: 'aw-fire', name: '화(火) 각성 · 1층', x: 24, y: 62, lv: 6, mat: 'fire', desc: '붉은 불꽃의 시련 — 화 속성 각성 재료(업화륜)를 모은다.', enemies: [{ ref: 'e_kijo', lv: 6 }, { ref: 'e_oni', lv: 5 }, { ref: 'e_oni', lv: 5 }], cost: 4, rw: { gold: 1800, exp: 160, jade: 15 } },
      { id: 'aw-water', name: '수(水) 각성 · 1층', x: 42, y: 44, lv: 8, mat: 'water', desc: '잔잔한 물결의 시련 — 수 속성 각성 재료(수령리)를 모은다.', enemies: [{ ref: 'e_ubume', lv: 8 }, { ref: 'e_karasu', lv: 7 }, { ref: 'e_karasu', lv: 7 }], cost: 4, rw: { gold: 2000, exp: 180, jade: 15 } },
      { id: 'aw-wind', name: '풍(風) 각성 · 1층', x: 60, y: 64, lv: 10, mat: 'wind', desc: '거센 바람의 시련 — 풍 속성 각성 재료(풍전부)를 모은다.', enemies: [{ ref: 'e_karasu', lv: 10 }, { ref: 'e_hone', lv: 9 }, { ref: 'e_oni', lv: 9 }], cost: 4, rw: { gold: 2400, exp: 210, jade: 18 } },
      { id: 'aw-thunder', name: '뇌(雷) 각성 · 1층', x: 78, y: 46, lv: 12, mat: 'thunder', desc: '울리는 천둥의 시련 — 뇌 속성 각성 재료(천뢰고)를 모은다.', enemies: [{ ref: 'e_yasha', lv: 12 }, { ref: 'e_aoandon', lv: 11 }, { ref: 'e_karasu', lv: 11 }], cost: 4, rw: { gold: 2800, exp: 250, jade: 22 } }
    ]
  },
  breach: {
    name: '결계 돌파', sub: '음양료와 함께 2개 부대를 편성해 결계를 무너뜨린다',
    floors: [
      { id: 'br-1', name: '결계 돌파 · 1층', x: 30, y: 58, lv: 12, desc: '첫 번째 결계진 — 약화된 수호 결계를 돌파하라.', enemies: [{ ref: 'e_aoandon', lv: 12 }, { ref: 'e_aoandon', lv: 12 }, { ref: 'e_hone', lv: 12 }], cost: 5, rw: { gold: 3600, exp: 300, jade: 30 } },
      { id: 'br-2', name: '결계 돌파 · 2층', x: 50, y: 40, lv: 20, desc: '두 번째 결계진 — 쌍둥이 수문장이 지킨다.', enemies: [{ ref: 'e_yasha', lv: 20 }, { ref: 'e_yasha', lv: 20 }], cost: 5, rw: { gold: 4800, exp: 420, jade: 35 } },
      { id: 'br-3', name: '결계 돌파 · 3층', x: 72, y: 60, lv: 28, desc: '세 번째 결계진 — 붉은 등불이 흔들린다.', enemies: [{ ref: 'e_higan', lv: 28 }, { ref: 'e_kijo', lv: 26 }, { ref: 'e_kijo', lv: 26 }], cost: 5, rw: { gold: 6400, exp: 560, jade: 45 } }
    ]
  },
  hyakki: {
    name: '백귀야행', sub: '끝없이 몰려오는 백귀의 행렬 — 오래 버틸수록 보상이 커진다',
    floors: [
      { id: 'hk-1', name: '백귀야행 · 첫째 밤', x: 30, y: 62, lv: 16, desc: '도깨비 패거리가 도성을 떠돈다.', enemies: [{ ref: 'e_oni', lv: 16 }, { ref: 'e_oni', lv: 16 }, { ref: 'e_oni', lv: 16 }, { ref: 'e_hone', lv: 16 }], cost: 5, rw: { gold: 3800, exp: 330, jade: 30 } },
      { id: 'hk-2', name: '백귀야행 · 둘째 밤', x: 52, y: 42, lv: 24, desc: '푸른 등불과 뼈 요괴가 떼지어 몰려온다.', enemies: [{ ref: 'e_aoandon', lv: 24 }, { ref: 'e_aoandon', lv: 24 }, { ref: 'e_hone', lv: 24 }, { ref: 'e_hone', lv: 24 }], cost: 5, rw: { gold: 5200, exp: 460, jade: 38 } },
      { id: 'hk-3', name: '백귀야행 · 셋째 밤', x: 74, y: 64, lv: 32, desc: '홍화의 요녀와 붉은 야차가 마지막 밤을 장식한다.', enemies: [{ ref: 'e_higan', lv: 32 }, { ref: 'e_yasha', lv: 30 }, { ref: 'e_yasha', lv: 30 }], cost: 5, rw: { gold: 7000, exp: 620, jade: 50 } }
    ]
  }
};
window.V14_DUNGEONS = V14_DUNGEONS;

/* ---------- 4. 원작 어혼 14종 (2·4세트 · 요일 드랍 · +15) ---------- */
const V14_SOUL_DEFS = [
  { id: 's_chinnyeo', name: '침녀', hanja: '針女', rarity: 'SR', twoKey: 'crit', twoVal: 0.15, two: '치명타 +15%', four: '치명타 시 40% 확률로 대상 최대 HP의 10% 추가 피해 (공격력 120% 상한)', days: '목·토·일', where: '어혼 던전(목·토·일) · 문어 · 신비상점' },
  { id: 's_parse', name: '파세', hanja: '破勢', rarity: 'SR', twoKey: 'crit', twoVal: 0.15, two: '치명타 +15%', four: 'HP가 70% 이상인 적에게 40% 추가 피해', days: '금·토·일', where: '제2장 · 어혼 던전(금·토·일) · 신비상점' },
  { id: 's_eummara', name: '음마라', hanja: '陰摩羅', rarity: 'SR', twoKey: 'atkPct', twoVal: 0.15, two: '공격 +15%', four: '적 처치 시 도깨비불 3개 획득', days: '수·토·일', where: '제3장 · 어혼 던전(수·토·일)' },
  { id: 's_jaeng', name: '쟁', hanja: '猙', rarity: 'SR', twoKey: 'atkPct', twoVal: 0.15, two: '공격 +15%', four: '피해를 받을 때 35% 확률로 일반 공격으로 반격', days: '화·토·일', where: '제5장 · 어혼 던전(화·토·일)' },
  { id: 's_siman', name: '심안', hanja: '心眼', rarity: 'SR', twoKey: 'atkPct', twoVal: 0.15, two: '공격 +15%', four: 'HP가 30% 이하인 적에게 50% 추가 피해', days: '목·토·일', where: '제10장 · 어혼 던전(목·토·일)' },
  { id: 's_jijang', name: '지장상', hanja: '地藏像', rarity: 'SR', twoKey: 'hpPct', twoVal: 0.15, two: '생명 +15%', four: '치명타를 맞으면 HP 10%를 흡수하는 보호막 생성 (30% 확률로 아군 보호)', days: '월·토·일', where: '어혼 던전(월·토·일) · 신비상점' },
  { id: 's_namuyo', name: '나무요괴', hanja: '樹妖', rarity: 'SR', twoKey: 'hpPct', twoVal: 0.15, two: '생명 +15%', four: '모든 치유 효과 20% 증가 (대상 HP 20% 이하이면 50%)', days: '목·토·일', where: '어혼 던전(목·토·일) · 신비상점' },
  { id: 's_bokgoyangi', name: '복고양이', hanja: '招財猫', rarity: 'SR', twoKey: 'defPct', twoVal: 0.30, two: '방어 +30%', four: '턴 시작 시 50% 확률로 도깨비불 2개 획득', days: '화·토·일', where: '제16장 · 어혼 던전(화·토·일)' },
  { id: 's_hwaryeong', name: '화령', hanja: '火靈', rarity: 'SR', twoKey: 'hit', twoVal: 0.15, two: '효과 적중 +15%', four: '전투 시작 시 도깨비불 3개 추가 획득', days: '토·일', where: '어혼 던전(토·일) · 신비상점' },
  { id: 's_jongnyeong', name: '종령', hanja: '鐘靈', rarity: 'SR', twoKey: 'hpPct', twoVal: 0.15, two: '생명 +15%', four: '피해를 줄 때 8% 확률로 대상을 기절시킴', days: '금·토·일', where: '제12장 · 어혼 던전(금·토·일)' },
  { id: 's_seoryuhon', name: '설유혼', hanja: '雪幽魂', rarity: 'SR', twoKey: 'hpPct', twoVal: 0.15, two: '생명 +15%', four: '피격 시 12% 확률로 공격자를 빙결시킴', days: '월·토·일', where: '어혼 던전(월·토·일)' },
  { id: 's_jogae', name: '조개정령', hanja: '蚌精', rarity: 'SR', twoKey: 'hit', twoVal: 0.15, two: '효과 적중 +15%', four: '전투 시작 시 1턴간 아군 전체에 HP 10% 보호막 생성', days: '금·토·일', where: '제11장 · 어혼 던전(금·토·일)' },
  { id: 's_amikiri', name: '아미키리', hanja: '網切', rarity: 'SR', twoKey: 'crit', twoVal: 0.15, two: '치명타 +15%', four: '치명타 발생 시 대상의 방어력 20% 무시', days: '월·토·일', where: '제14장 · 어혼 던전(월·토·일)' },
  { id: 's_pibok', name: '피복', hanja: '被服', rarity: 'SR', twoKey: 'hpPct', twoVal: 0.15, two: '생명 +15%', four: '받는 피해 30% 감소', days: '수·토·일', where: '제1장 · 어혼 던전(수·토·일)' }
];
const V14_SOULS = {};
V14_SOULS.s_moon = V14_SOUL_DEFS[0]; V14_SOULS.s_wind = V14_SOUL_DEFS[7]; V14_SOULS.s_guard = V14_SOUL_DEFS[5]; V14_SOULS.s_flame = V14_SOUL_DEFS[1]; V14_SOULS.s_frost = V14_SOUL_DEFS[6]; V14_SOULS.s_moonlit = V14_SOUL_DEFS[3]; V14_SOULS.s_heaven = V14_SOUL_DEFS[6];
(function replaceSouls() {
  Object.keys(SOULS).forEach(k => { delete SOULS[k]; });
  V14_SOUL_DEFS.forEach(s => { SOULS[s.id] = s; });
})();
window.V14_SOUL_DEFS = V14_SOUL_DEFS;
const SOUL_LEGACY_MAP = { s_moon: 's_chinnyeo', s_wind: 's_bokgoyangi', s_guard: 's_jijang', s_flame: 's_parse', s_frost: 's_namuyo', s_moonlit: 's_jaeng', s_heaven: 's_namuyo' };
const SOUL_SLOT_NAMES = ['1번 · 공격', '2번 · 공격%', '3번 · 방어', '4번 · 공격%', '5번 · 생명', '6번 · 치명타'];
const SOUL_SLOT_GLYPH = ['刃', '攻', '盾', '祝', '命', '暴'];
function soulById(id) { return SOULS[id] || SOULS.s_chinnyeo; }
function soulLv(inst) { return clamp(inst && inst.lv ? inst.lv : 0, 0, 15); }
/* 슬롯별 주옵션(강화 +lv) — 원작처럼 주옵션은 슬롯이 정한다 */
function soulSlotMain(slot, lv) {
  switch (slot) {
    case 0: return { atkFlat: Math.round(44 + 8.4 * lv) };
    case 1: return { atkPct: 0.06 + 0.009 * lv };
    case 2: return { defFlat: Math.round(12 + 2.6 * lv) };
    case 3: return { atkPct: 0.06 + 0.009 * lv };
    case 4: return { hpFlat: Math.round(130 + 28 * lv) };
    default: return { crit: 0.03 + 0.0025 * lv };
  }
}
function soulSlotMainTxt(slot, lv) {
  const m = soulSlotMain(slot, lv);
  if (m.atkFlat) return `공격 +${m.atkFlat}`;
  if (m.atkPct) return `공격 +${(m.atkPct * 100).toFixed(1)}%`;
  if (m.defFlat) return `방어 +${m.defFlat}`;
  if (m.hpFlat) return `생명 +${m.hpFlat}`;
  if (m.crit) return `치명타 +${(m.crit * 100).toFixed(1)}%`;
  return '';
}
/* 장착 어혼 6슬롯 → 세트 효과(2·4·6) 집계 */
function soulSetSummary(charId) {
  const cs = state.chars[charId]; const slots = (cs && cs.souls) || [];
  const cnt = {};
  slots.forEach(uid => {
    if (!uid) return;
    const inst = state.souls.find(s => s.uid === uid); if (!inst) return;
    const id = SOUL_LEGACY_MAP[inst.id] || inst.id;
    cnt[id] = (cnt[id] || 0) + 1;
  });
  const sets = [];
  Object.keys(cnt).forEach(id => {
    const n = cnt[id]; const sd = soulById(id);
    const twoTimes = n >= 6 ? 2 : 1;
    sets.push({ id, def: sd, count: n, twoOn: n >= 2, fourOn: n >= 4, twoTimes: n >= 2 ? twoTimes : 0 });
  });
  return sets;
}

/* ---------- 5. 상태 마이그레이션 ---------- */
function v14Playable(id) { return !!(CHARS[id] && V14_ROSTER.includes(id)); }
function ensureV14State() {
  if (!state) return;
  /* 음양사 3인은 처음부터 선택 가능 */
  ['sira', 'kagura', 'hiromasa'].forEach(id => {
    if (!state.chars[id]) state.chars[id] = { lv: 1, exp: 0, souls: [null, null, null, null, null, null] };
  });
  /* 어혼 6슬롯 마이그레이션 */
  Object.keys(state.chars).forEach(id => {
    const cs = state.chars[id]; if (!Array.isArray(cs.souls)) cs.souls = [];
    while (cs.souls.length < 6) cs.souls.push(null);
    if (cs.souls.length > 6) cs.souls.length = 6;
  });
  /* 어혼 인스턴스 마이그레이션 (구 id → 원작 어혼, lv 부여) */
  state.souls = (state.souls || []).map(s => {
    const id = SOUL_LEGACY_MAP[s.id] || s.id;
    /* v1.7: grade·substats 등 추가 필드 보존 */
    return Object.assign({}, s, { uid: s.uid || ('s' + (state.soulUid++)), id: SOULS[id] ? id : 's_chinnyeo', lv: s.lv || 0 });
  });
  state.soulUid = state.soulUid || 1;
  if (!state.souls.length) {
    [['s_chinnyeo', 6], ['s_chinnyeo', 3], ['s_parse', 4], ['s_parse', 0], ['s_bokgoyangi', 0]].forEach(([id, lv]) => {
      state.souls.push({ uid: 's' + (state.soulUid++), id, lv });
    });
  }
  /* v1.4 첫 이주: 기본 어혼을 5개까지 채워 세이메이 6슬롯에 자동 장착 (2세트 효과를 바로 체험) */
  if (!state.soulMigrated) {
    state.soulMigrated = true;
    const extra = [['s_chinnyeo', 6], ['s_parse', 4], ['s_parse', 0], ['s_bokgoyangi', 0], ['s_chinnyeo', 3]];
    let k = 0;
    while (state.souls.length < 5 && k < 20) {
      const e = extra[k % extra.length];
      state.souls.push({ uid: 's' + (state.soulUid++), id: e[0], lv: e[1] });
      k++;
    }
    if (state.souls[0]) state.souls[0].lv = Math.max(state.souls[0].lv || 0, 6);
    const anyEq = Object.values(state.chars).some(c => (c.souls || []).some(Boolean));
    if (!anyEq && state.souls.length) {
      const plan = [0, 5, 1, 3, 4];
      const cs0 = state.chars.sira;
      state.souls.slice(0, 5).forEach((inst, j) => { if (!cs0.souls[plan[j]]) cs0.souls[plan[j]] = inst.uid; });
    }
  }
  /* 편성 검증 */
  state.party = (state.party || []).filter(id => v14Playable(id) && state.chars[id]);
  if (!state.party.length) state.party = ['sira'];
  if (!Array.isArray(state.spectators)) state.spectators = [];
  state.spectators = state.spectators.filter(id => v14Playable(id) && state.chars[id] && !state.party.includes(id)).slice(0, 2);
  state.featured = (state.featured || []).filter((id, i, a) => v14Playable(id) && state.chars[id] && CHARS[id].role !== '백귀술사' && id !== state.avatar && a.indexOf(id) === i).slice(0, MAX_FEATURED);
  if (!state.avatar || !v14Playable(state.avatar) || CHARS[state.avatar].role !== '백귀술사') state.avatar = 'sira';
  if (!state.codexClaim) state.codexClaim = {};
  if (!state.awakened) state.awakened = {};
  if (!state.readyTeamDone) state.readyTeamDone = false;
  return state;
}
(function wrapStateFns() {
  const _origNorm = normalizeState;
  normalizeState = function (s, fb) { const r = _origNorm(s, fb); try { ensureV14State(); } catch (e) { console.warn('v14 normalize', e); } return r; };
})();

/* ---------- 6. 어혼 반영 능력치 (6슬롯 + 2·4세트) ---------- */
statWithSouls = function (charId, lv) {
  const def = CHARS[charId];
  const sc = 1 + 0.13 * (lv - 1);
  let hp = def.hp * sc, atk = def.atk * sc, dfn = def.def * sc, spd = def.spd, crit = def.crit;
  let hpFlat = 0, atkFlat = 0, defFlat = 0, atkPct = 0, hpPct = 0, defPct = 0, critAdd = 0;
  const cs = state.chars[charId];
  if (cs && cs.souls) {
    cs.souls.forEach((uid, slot) => {
      if (!uid) return;
      const inst = state.souls.find(s => s.uid === uid); if (!inst) return;
      const m = soulSlotMain(slot, soulLv(inst));
      if (m.atkFlat) atkFlat += m.atkFlat;
      if (m.atkPct) atkPct += m.atkPct;
      if (m.defFlat) defFlat += m.defFlat;
      if (m.hpFlat) hpFlat += m.hpFlat;
      if (m.crit) critAdd += m.crit;
    });
    soulSetSummary(charId).forEach(set => {
      const k = set.def.twoKey, v = set.def.twoVal * set.twoTimes;
      if (k === 'crit') critAdd += v;
      else if (k === 'atkPct') atkPct += v;
      else if (k === 'hpPct') hpPct += v;
      else if (k === 'defPct') defPct += v;
    });
  }
  hp = hp * (1 + hpPct) + hpFlat;
  atk = atk * (1 + atkPct) + atkFlat;
  dfn = dfn * (1 + defPct) + defFlat;
  crit += critAdd;
  return { hp: Math.round(hp), atk: Math.round(atk), def: Math.round(dfn), spd: Math.round(spd), crit: +crit.toFixed(3) };
};
window.V14 = { ensureState: ensureV14State, playable: v14Playable, soulSlotMain, soulSlotMainTxt, soulSetSummary, soulLv, soulById };
