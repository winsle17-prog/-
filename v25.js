'use strict';
/* =====================================================================
   도담록 v2.5 — 24인 v2 일러 · 마을 v10 · 스킬 아이콘 71종 · 스토리/퀘스트
   · 승인된 v2 일러 24인(기존 12 교체 + 신규 12) → assets/v25_<id>.png
   · 신규 12인(원작 초고증 스킬·각성·대사) → 도감·소환 풀(+20% 가중)·파티·전투·결계돌파
   · 스킬 아이콘 71종 선명화(256×256) → assets/sk25_<id>_s{1,2,3}.png
   · 새 마을 배경 v10(courtyard_sakura_v2.jpg 3840×720)에 맞춘 배치·자유배회·핫스팟
   · 여정/소환 상단 바 재화 SVG 통일
   · 제1장~제3장 스토리·퀘스트(마을 ?/… 대화 → 챕터 해금 → 전투 → '일단락' 컷인)
   ===================================================================== */
(function v25Boot() {
  if (window.V25 && window.V25.booted) return;
  const V25 = window.V25 = window.V25 || {};
  V25.version = '2.5'; V25.booted = true;
  const D = window.V25_DATA || { art: {}, skillIcons: {}, newChars: [] };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ART = D.art || {};
  const SKI = D.skillIcons || {};
  const NEWDEFS = D.newChars || [];
  const OLD2NEW = { momoka: 'momo', hakumujo: 'shiro_mujo', kuromujo: 'kuro_mujo', manpa: 'mengpo', honeonna: 'hone_onna' };
  const ALL24 = Object.keys(ART);

  /* =================================================================
     1. 승인된 v2 일러 24인 — 기존 일러 참조 전면 교체
     ================================================================= */
  try {
    Object.keys(ART).forEach(id => {
      const c = CHARS[id]; if (!c) return;
      c.img = ART[id]; c.artTone = 'v25';
    });
    if (window.V23) {
      V23.art = function () {
        const out = {};
        Object.keys(ART).forEach(id => { out[id] = { id: id, tone: 'v25', url: ART[id], file: ART[id], source: 'v25_v2', kind: (CHARS[id] && CHARS[id].role === '백귀술사') ? '음양사' : (id === 'kohaku' ? 'NPC' : '식신'), exists: !!CHARS[id] }; });
        return out;
      };
      V23.kohakuArt = ART.kohaku;
    }
    /* v22 초기화가 구 일러로 되돌린 뒤일 수 있으므로 한 번 더 확정 (자목동자 포함) */
    Object.keys(ART).forEach(id => { const c = CHARS[id]; if (c) c.img = ART[id]; });
    V25.art = ART;
  } catch (e) { console.warn('v25 art', e); }

  /* =================================================================
     2. 스킬 아이콘 71종 (256×256 선명화) — 24인 전원 연결
     ================================================================= */
  function iconKeyFor(cid, key) {
    const m = SKI[cid]; if (!m) return null;
    if (key === 'basic') return m.s1 || null;
    if (key === 'skill') return m.s2 || null;
    if (key === 'ult') return m.s3 || null;
    return null;             /* skill2(음양사 3인)는 기존 sk23_*_skill2 유지 */
  }
  try {
    const _prevIcon = window.skillIconFor;
    window.skillIconFor = function (charId, key, sk) {
      const nm = iconKeyFor(charId, key);
      if (nm) return 'assets/' + nm + '.png';
      return _prevIcon ? _prevIcon.apply(this, arguments) : 'assets/sk_el_slash.png';
    };
    try { skillIconFor = window.skillIconFor; } catch (e) { }
    const art = (window.V23 && V23.battleUI && V23.battleUI.medalArt) || null;
    Object.keys(SKI).forEach(id => {
      const c = CHARS[id]; if (!c || !c.kit) return;
      ['basic', 'skill', 'ult'].forEach(k => {
        const nm = iconKeyFor(id, k);
        if (nm && c.kit[k]) { c.kit[k].icon = 'assets/' + nm + '.png'; if (art) { if (!art[id]) art[id] = {}; art[id][k] = nm; } }
      });
    });
    V25.skillIcons = SKI;
  } catch (e) { console.warn('v25 skill icons', e); }

  /* =================================================================
     3. 신규 12인 등록 — 스펙(스킬 Lv.1~5·불 소모·각성·대사)
     ================================================================= */
  const NEW_IDS = NEWDEFS.map(n => n.id);
  try {
    /* v2.3 자리표시(실루엣) 중 id가 다른 5인 정리 */
    Object.keys(OLD2NEW).forEach(oldId => { if (CHARS[oldId] && CHARS[oldId].v23early) delete CHARS[oldId]; });
    NEWDEFS.forEach(n => {
      /* 기존 v23 자리표시(동일 id 6인 포함)를 스펙 캐릭터로 대체 */
      const c = mkChar({
        id: n.id, name: n.name, rarity: n.rarity, role: n.role, img: ART[n.id], cv: n.cv || null,
        hp: n.stats.hp, atk: n.stats.atk, def: n.stats.def, spd: n.stats.spd, crit: n.stats.crit,
        quote: n.quote || '…', desc: n.desc || ['', '', ''], voice: null,
        jaName: n.nameHanja || n.name, v25new: true, v23early: true, silhouette: false,
        awakenBonus: n.awakenBonus, roleSpec: n.roleSpec, bio25: n.bio, statsSpec: n.statsSpec, design: n.design
      });
      const kit = {};
      ['basic', 'skill', 'ult'].forEach(k => {
        const src = n.kit[k]; if (!src) return;
        const sk = Object.assign({}, src);
        sk.key = k;
        sk.icon = 'assets/' + (iconKeyFor(n.id, k) || 'sk_el_slash') + '.png';
        if (!sk.vfx) sk.vfx = 'slash';
        if (sk.cost == null) sk.cost = 0;
        kit[k] = sk;
      });
      c.kit = kit;
      CHARS[n.id] = c;
    });
    /* v2.3 초창기 순서 배열에서 자리표시 id → 새 id 로 교체(순서 유지) */
    if (window.V23 && V23.earlyOrder) {
      ['SSR', 'SR', 'R', 'N'].forEach(g => {
        const arr = V23.earlyOrder[g]; if (!Array.isArray(arr)) return;
        for (let i = 0; i < arr.length; i++) if (OLD2NEW[arr[i]]) arr[i] = OLD2NEW[arr[i]];
      });
    }
    /* 재질의 — 풀·도감 순번 */
    V23.pool = function (rar) {
      const list = (V23.earlyOrder && V23.earlyOrder[rar]) || [];
      return list.filter(id => CHARS[id] && !CHARS[id].fixed);
    };
    V23.poolAll = function () {
      const out = [];
      ['SSR', 'SR', 'R', 'N'].forEach(g => V23.pool(g).forEach(id => out.push(id)));
      return out;
    };
    V23.poolIndex = function (id) { return V23.poolAll().indexOf(id); };
    try { V23.roster = V23.poolAll(); } catch (e) { }
    /* 플레이어블 로스터(파티·식신록·도감 메인·결계돌파)에 신규 12인 추가 */
    const roster = window.V14_ROSTER || [];
    NEW_IDS.forEach(id => { if (roster.indexOf(id) < 0) roster.push(id); });
    window.V14_ROSTER = roster;
    try { if (typeof ROSTER_IDS !== 'undefined' && Array.isArray(ROSTER_IDS)) NEW_IDS.forEach(id => { if (ROSTER_IDS.indexOf(id) < 0) ROSTER_IDS.push(id); }); } catch (e) { }
    try { TOTAL_CODEX = roster.length; } catch (e) { }
    /* 도감 전기(傳記) — 오리지널 해설 */
    NEWDEFS.forEach(n => { try { if (typeof CODEX_BIO !== 'undefined') CODEX_BIO[n.id] = n.bio; } catch (e) { } });
    /* 도깨비(oni)는 원작 2스킬만 — 필살 제거 */
    try { if (CHARS.oni && CHARS.oni.kit) { delete CHARS.oni.kit.ult; CHARS.oni.kit.twoSkill = true; } } catch (e) { }
    V25.roster = roster; V25.newIds = NEW_IDS;
    try { window.V25_EXTRA_SHIKI = NEW_IDS.slice(); } catch (e) { }
  } catch (e) { console.warn('v25 roster', e); }

  /* ---- 소환 풀: 초창기 순서 + v2.5 신규 12인 원작 확률 +20% 가중 ---- */
  const NEW_BOOST = 1.2;
  function pickWeighted(pool, rar) {
    if (!pool.length) return null;
    let sum = 0; const w = pool.map(id => { const b = (NEW_IDS.indexOf(id) >= 0) ? NEW_BOOST : 1; sum += b; return b; });
    let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  function v25Summon(count) {
    const results = [];
    let guarantee = count >= 10;
    for (let i = 0; i < count; i++) {
      const rar = rollRarity(guarantee);
      if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
      const pool = V23.pool(rar);
      const res = grantChar(pickWeighted(pool, rar));
      results.push(res);
    }
    state.stats.summons += count;
    missionAdd('summon', count);
    try { if (window.V19 && V19.daily && V19.daily.add) V19.daily.add('summon', 1); } catch (e) { }   /* v2.5: 일일 임무 '식신 소환 1회' 카운트 복구 */
    updateRes(); save();
    playSummonCinematic(results);
    window.__v23LastSummon = { count: count, results: results.map(r => r.id), pool: results.map(r => r.rarity), at: Date.now() };
    window.__v25LastSummon = window.__v23LastSummon;
  }
  try { doSummon = v25Summon; } catch (e) { console.warn('v25 doSummon', e); }
  try {
    V23.summonPure = function (count) {
      const out = [];
      let guarantee = count >= 10;
      for (let i = 0; i < count; i++) {
        const rar = rollRarity(guarantee);
        if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
        const pool = V23.pool(rar);
        out.push({ rarity: rar, pool: pool.slice(), picked: pickWeighted(pool, rar) });
      }
      return out;
    };
    V25.summonPure = V23.summonPure;
  } catch (e) { }

  /* =================================================================
     4. 새 마을 배경 v10 — 캐릭터/핫스팟/자유배회 좌표 재배치
     ================================================================= */
  const LS25 = {
    hero: { x: 1700, y: 665, h: 212 },
    kohaku: { x: 1470, y: 638, h: 104 },
    sides: {
      sira: { x: 1330, y: 628, h: 168 },
      kagura: { x: 2850, y: 500, h: 172, seat: true },     /* 신사 툇마루(엔가와)에 걸터앉음 */
      hiromasa: { x: 1990, y: 655, h: 184 }
    },
    feat: [{ x: 1560, y: 668, h: 152 }, { x: 2340, y: 652, h: 148 }, { x: 1190, y: 640, h: 150 }],
    rest: [{ x: 700, y: 640, h: 142 }, { x: 920, y: 630, h: 136 }, { x: 3470, y: 640, h: 142 }, { x: 3600, y: 630, h: 138 }],
    dolls: { mail: { x: 1756, y: 678 }, sushi: { x: 1818, y: 678 }, gift: { x: 1116, y: 672 } },
    sign: { x: 1995, y: 615 },
    hot: { journey: { x: 2168, y: 330 }, summon: { x: 2478, y: 250 }, village: { x: 1998, y: 350 } }
  };
  const ROAM25 = [
    /* 위쪽 경계(왼→오): 왼쪽 광장 → 긴 나무울타리 앞 → 벚나무·등롱·벤치 앞 → 토리이·표지판 아래 → 신사 툇마루·계단 앞 → 오른쪽 도리이 길 */
    [140, 616], [250, 592], [430, 548], [600, 536], [860, 540], [890, 600], [1180, 606], [1260, 605],
    [1300, 580], [1370, 580], [1420, 610], [1880, 612],
    [1905, 520], [2420, 520], [2465, 655], [3190, 660], [3210, 690], [3335, 690], [3360, 620], [3400, 520], [3790, 514],
    /* 아래쪽 경계(오→왼) */
    [3790, 708], [3400, 712], [2800, 712], [2200, 712], [1600, 712], [1000, 712], [140, 708]
  ];
  const KAGURA25 = [[2842, 498], [2860, 496], [2864, 506], [2844, 510]];
  const DOLLS25 = { mail: [1752, 664, 1812, 684], sushi: [1814, 664, 1874, 684], gift: [1112, 660, 1172, 680] };
  try {
    if (window.V21 && V21.layout) {
      const L = V21.layout;
      Object.keys(LS25).forEach(k => { L[k] = LS25[k]; });
    }
    if (window.V23 && V23.villageRoam) {
      const poly = V23.villageRoam.poly;
      if (Array.isArray(poly)) { poly.length = 0; ROAM25.forEach(p => poly.push(p.slice())); }
      const kg = V23.villageRoam.kagura;
      if (Array.isArray(kg)) { kg.length = 0; KAGURA25.forEach(p => kg.push(p.slice())); }
      const dl = V23.villageRoam.dolls;
      if (dl) Object.keys(DOLLS25).forEach(k => { if (Array.isArray(dl[k])) { dl[k].length = 0; DOLLS25[k].forEach(v => dl[k].push(v)); } });
    }
    V25.village = { layout: LS25, roam: ROAM25, kagura: KAGURA25, dolls: DOLLS25 };
  } catch (e) { console.warn('v25 village layout', e); }

  /* =================================================================
     5. 여정·소환 상단 바 — 마을과 같은 재화 SVG(+ 버튼)로 통일
     ================================================================= */
  function resHtmlSvg() {
    const I = (window.V24 && V24.debug && V24.debug.icons) || window.__v24Icons || null;
    if (!I) return null;
    return '<div class="res-chip"><span class="res-ic ic-gold">' + I.gold + '</span><b>' + fmt(state.gold) + '</b></div>' +
      '<div class="res-chip"><span class="res-ic ic-jade">' + I.jade + '</span><b>' + fmt(state.jade) + '</b></div>' +
      '<div class="res-chip"><span class="res-ic ic-sushi">' + I.sushi + '</span><b>' + state.sushi + '/' + state.sushiMax + '</b></div>' +
      '<div class="res-chip"><span class="res-ic ic-ticket">符</span><b>' + state.tickets + '</b></div>';
  }
  try {
    const _v25PrevUpdateRes = updateRes;
    updateRes = function () {
      const r = _v25PrevUpdateRes.apply(this, arguments);
      try {
        const h = resHtmlSvg();
        if (h) {
          const ex = $('#exRes'), sm = $('#smRes');
          if (ex && ex.dataset.v25svg !== '1') { ex.dataset.v25svg = '1'; }
          if (sm && sm.dataset.v25svg !== '1') { sm.dataset.v25svg = '1'; }
          if (ex) ex.innerHTML = h;
          if (sm) sm.innerHTML = h;
        }
      } catch (e) { }
      return r;
    };
    try { if (window.MG) MG.updateRes = updateRes; } catch (e) { }
  } catch (e) { console.warn('v25 updateRes', e); }

  /* =================================================================
     6. 스토리 데이터 — 제1장~제3장 (오리지널 대사)
     ================================================================= */
  const CH_META = {
    1: { name: '제1장 참새기담', short: '참새기담', seal: '一' },
    2: { name: '제2장 행복의 저편', short: '행복의 저편', seal: '二' },
    3: { name: '제3장 봉황숲의 점성술사', short: '봉황숲의 점성술사', seal: '三' }
  };
  const QUESTS = [
    { id: 'q1', ch: 1, type: 'talk', speaker: 'kohaku', seal: '?', title: '정원의 수상한 소문', desc: '마을의 코하쿠(?)에게 말을 걸어 정원에 떠도는 소문을 들어 본다.', rw: { jade: 50, gold: 1500 }, unlock: 1 },
    { id: 'q2', ch: 1, type: 'win', stage: '1-1', seal: '一', title: '길 잃은 참새', desc: '여정 · 제1장 1-1 「참새기담 · 입구」를 승리한다.', rw: { tickets: 1 } },
    { id: 'q3', ch: 1, type: 'win', stage: '1-2', seal: '二', title: '안갯길의 발자국', desc: '여정 · 제1장 1-2 「참새기담 · 안갯길」을 승리한다.', rw: { jade: 30 } },
    { id: 'q4', ch: 1, type: 'win', stage: '1-3', seal: '三', title: '참새기담, 끝맺음', desc: '여정 · 제1장 1-3 보스를 격파한다.', rw: { gold: 2500, darumaShards: 5 } },
    { id: 'q5', ch: 2, type: 'talk', speaker: 'side', seal: '…', title: '붉은 등불 너머의 소문', desc: '마을의 곁을 지키는 음양사(…)와 이야기를 나눈다.', rw: { jade: 60, tickets: 1 }, unlock: 2 },
    { id: 'q6', ch: 2, type: 'win', stage: '2-1', seal: '一', title: '붉은 등불 골목', desc: '여정 · 제2장 2-1 「행복의 저편 · 입구」를 승리한다.', rw: { gold: 2000 } },
    { id: 'q7', ch: 2, type: 'win', stage: '2-2', seal: '二', title: '빗소리 다리', desc: '여정 · 제2장 2-2 「행복의 저편 · 안갯길」을 승리한다.', rw: { jade: 40 } },
    { id: 'q8', ch: 2, type: 'win', stage: '2-3', seal: '三', title: '행복의 저편, 끝맺음', desc: '여정 · 제2장 2-3 보스를 격파한다.', rw: { gold: 3000, darumaShards: 8 } },
    { id: 'q9', ch: 3, type: 'talk', speaker: 'kohaku', seal: '?', title: '봉황숲의 점성술사', desc: '마을의 코하쿠(?)가 전하는 봉황숲의 소문을 듣는다.', rw: { jade: 80, tickets: 1 }, unlock: 3 },
    { id: 'q10', ch: 3, type: 'win', stage: '3-1', seal: '一', title: '봉황숲 입구', desc: '여정 · 제3장 3-1 「봉황숲의 점성술사 · 입구」를 승리한다.', rw: { gold: 2500 } },
    { id: 'q11', ch: 3, type: 'win', stage: '3-2', seal: '二', title: '수상한 별자리', desc: '여정 · 제3장 3-2 「봉황숲의 점성술사 · 안갯길」을 승리한다.', rw: { jade: 50 } },
    { id: 'q12', ch: 3, type: 'win', stage: '3-3', seal: '三', title: '봉황숲, 끝맺음', desc: '여정 · 제3장 3-3 보스를 격파하고 초반 이야기를 마무리한다.', rw: { gold: 4000, jade: 100, darumaShards: 10, tickets: 1 }, unlock: 4 }
  ];
  const QIDX = {}; QUESTS.forEach((q, i) => { QIDX[q.id] = i; });

  /* 마을 ?/… 대화 대본 — 화자: 코하쿠(kohaku) / 곁의 음양사(sira·kagura·hiromasa) */
  const TALK_STORY = {
    q1: [
      { who: '코하쿠', cid: 'kohaku', text: '세이메이! 마침 잘 왔어요. 정원 벚나무 아래에 참새들이 자꾸 뭔가를 물어 오고 있단 말이죠.' },
      { who: '세이메이', cid: 'sira', text: '참새가… 물어 오는 건 보통 먹이가 아닐 텐데.' },
      { who: '코하쿠', cid: 'kohaku', text: '맞아요! 반짝이는 부적 조각이래요. 너머 고갯길에서 누가 부적을 찢어 흘린 모양이에요.' },
      { who: '세이메이', cid: 'sira', text: '붉은 토리이 너머 여정의 기운이 흔들리고 있어. 그렇다면 제1장 — 참새기담부터 시작하자.' },
      { who: '코하쿠', cid: 'kohaku', text: '여정 문을 열어 뒀어요! 고갯길 초입부터 차근차근 쫓아가 보자고요.' }
    ],
    q5: [
      { who: '음양사', cid: 'hiromasa', text: '붉은 등불 거리 쪽에서 수상한 기운이 올라오고 있어. 방금 정원의 결계가 살짝 울렸지.' },
      { who: '세이메이', cid: 'sira', text: '참새기담을 매듭지으니 고갯길 너머 길이 보이는군. 등불 골목에서 누군가 그림자를 훔치고 있다.' },
      { who: '음양사', cid: 'hiromasa', text: '그렇다면 제2장 행복의 저편이다. 오래 잠든 동자의 약속이 얽혀 있다는 소문이었어.' },
      { who: '세이메이', cid: 'sira', text: '좋아. 붉은 등불 아래로 길을 틀자. 부적은 내가 미리 그어 두겠다.' }
    ],
    q9: [
      { who: '코하쿠', cid: 'kohaku', text: '세이메이, 이번엔 진짜 큰일이에요! 봉황숲 위로 별이 뒤집혀 떠올랐어요.' },
      { who: '세이메이', cid: 'sira', text: '별이 뒤집혔다… 점성술사가 사라졌다는 소문과 맞아떨어지는군.' },
      { who: '코하쿠', cid: 'kohaku', text: '숲에는 음기가 가득하고, 작은 천구들이 검은 날개로 길을 막고 있대요.' },
      { who: '세이메이', cid: 'sira', text: '봉황숲의 수수께끼를 풀 때가 됐군. 제3장으로 떠나자.' }
    ]
  };
  /* 스테이지 인트로 (탐험 진입 → 짧은 대화 → 전투) */
  const A = (id) => ART[id] || ('assets/v25_' + id + '.png');
  const STAGE_STORY = {
    '1-1': { bg: 'assets/arena_ch1_wide_cliff.jpg', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '고갯길 초입… 참새가 물어 온 부적 조각이 여기서부터 이어지고 있어.' },
      { who: '코하쿠', img: A('kohaku'), side: 'ally', text: '저기, 도깨비 패거리가 등불을 노리고 있어! 먼저 저들을 쫓아내자고요.' }
    ] },
    '1-2': { bg: 'assets/arena_ch1_wide_cliff.jpg', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '안개가 짙군. 발자국이 어지럽게 섞인 걸 보니 누군가 길을 잃은 모양이다.' },
      { who: '이누가미', img: A('inugami'), side: 'ally', text: '…참새 소리가 여기서 들렸다. 주인을 잃은 아이는 내가 지킨다.' }
    ] },
    '1-3': { bg: 'assets/bg_boss_arena.png', lines: [
      { who: '네코마타', img: 'assets/e_kijo.png', side: 'enemy', text: '냐하하, 작은 참새가 물어 온 부적은 이 몸의 먹이가 될 뿐.' },
      { who: '코하쿠', img: A('kohaku'), side: 'ally', text: '아홉 목숨이라니… 한 번에 두 번 셈 치고 싹둑 쳐 버리면 되죠!' },
      { who: '세이메이', img: A('sira'), side: 'ally', text: '참새기담을 여기서 닫겠다. 부적으로 길을 여노라.' }
    ] },
    '2-1': { bg: 'assets/bg_village_battle.png', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '붉은 등불이 흔들리는 거리… 축제의 웃음소리가 어딘가 무겁게 가라앉아 있다.' },
      { who: '코하쿠', img: A('kohaku'), side: 'ally', text: '저 골목, 푸른 등불이 사람들의 그림자를 훔치고 있어!' }
    ] },
    '2-2': { bg: 'assets/bg_village_battle.png', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '빗소리가 너무 차갑군. 다리 위에 누군가 오래 서 있는 기운이다.' },
      { who: '설녀', img: A('yukino'), side: 'ally', text: '사라진 그림자를 따라가면, 잊혀서는 안 될 약속이 기다리고 있을 거예요.' }
    ] },
    '2-3': { bg: 'assets/bg_boss_arena.png', lines: [
      { who: '폭주한 좌부동자', img: 'assets/e_oni.png', side: 'enemy', text: '비켜… 이 집은, 이 약속은 내가 지킬 거야!' },
      { who: '세이메이', img: A('sira'), side: 'ally', text: '어머니를 지키려는 집념이 요기를 뿜는다. 힘으로 누르지 말고 마음을 풀어야 한다.' },
      { who: '코하쿠', img: A('kohaku'), side: 'ally', text: '행복의 저편을 보여 주자고요! 우리가 함께 있으면 무섭지 않아요.' }
    ] },
    '3-1': { bg: 'assets/bg_shrine.jpg', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '봉황숲… 나무마다 음기가 서려 있다. 별빛도 땅에 닿지 못하는군.' },
      { who: '시시오', img: A('shishio'), side: 'ally', text: '숲의 바람이 운다. 이 길 끝에서 별을 읽던 자가 사라졌어.' }
    ] },
    '3-2': { bg: 'assets/bg_shrine.jpg', lines: [
      { who: '세이메이', img: A('sira'), side: 'ally', text: '점성술사의 흔적이 여기까지 이어진다. 별자리를 뒤집는 건 사람의 솜씨가 아니야.' },
      { who: '청행등', img: A('aoandon'), side: 'ally', text: '백 번째 이야기가 시작될 때, 꺼지지 않는 불꽃이 길을 밝혀 줄 거야.' }
    ] },
    '3-3': { bg: 'assets/bg_boss_arena.png', lines: [
      { who: '쇼텐구', img: 'assets/e_karasu.png', side: 'enemy', text: '검은 날개로 별을 덮어 버리면, 이 숲의 주인은 나 하나뿐!' },
      { who: '세이메이', img: A('sira'), side: 'ally', text: '봉황숲의 점성술사 — 그 수수께끼, 이 별자리와 함께 걷어 내겠다.' }
    ] }
  };
  try {
    Object.keys(STAGE_STORY).forEach(id => { STORY[id] = STAGE_STORY[id]; });
    V25.story = { stage: STAGE_STORY, talk: TALK_STORY, quests: QUESTS };
  } catch (e) { console.warn('v25 story', e); }

  /* =================================================================
     7. v2.5 스토리 상태 · 챕터 해금 · 퀘스트 진행/보상
     ================================================================= */
  function v25Ensure() {
    if (typeof state === 'undefined' || !state) return;
    try { if (window.V19 && V19.ensure) V19.ensure(); } catch (e) { }
    /* 구 id → 새 id (v2.3 자리표시 5인) 세이브 이주 */
    if (state.chars) {
      Object.keys(OLD2NEW).forEach(oldId => {
        const nid = OLD2NEW[oldId];
        if (state.chars[oldId]) { if (!state.chars[nid]) state.chars[nid] = state.chars[oldId]; delete state.chars[oldId]; }
      });
    }
    ['party', 'featured', 'spectators'].forEach(k => {
      if (Array.isArray(state[k])) state[k] = state[k].map(id => OLD2NEW[id] || id).filter((v, i, a) => a.indexOf(v) === i);
    });
    if (state.avatar && OLD2NEW[state.avatar]) state.avatar = OLD2NEW[state.avatar];
    if (!state.v25 || typeof state.v25 !== 'object') state.v25 = { quests: {}, cutins: {} };
    const s = state.v25;
    if (!s.quests || typeof s.quests !== 'object') s.quests = {};
    if (!s.cutins || typeof s.cutins !== 'object') s.cutins = {};
    QUESTS.forEach(q => {
      const cur = s.quests[q.id] || (s.quests[q.id] = { done: false, claimed: false });
      cur.claimed = !!cur.claimed;
      if (q.type === 'win') {
        /* 세이브 호환: 이미 클리어한 스테이지는 완료 처리 */
        if (state.cleared && state.cleared[q.stage]) cur.done = true;
      } else cur.done = !!cur.done;
    });
    /* v2.3 자리표시 5인 전기 호환(보유했던 캐릭터는 유지) */
    try { state.v25 = s; } catch (e) { }
  }
  function questDone(q) {
    if (!state || !state.v25) return false;
    if (q.type === 'win') return !!(state.cleared && state.cleared[q.stage]) || !!(state.v25.quests[q.id] && state.v25.quests[q.id].done);
    return !!(state.v25.quests[q.id] && state.v25.quests[q.id].done);
  }
  function questClaimed(q) { return !!(state && state.v25 && state.v25.quests[q.id] && state.v25.quests[q.id].claimed); }
  function questUnlocked(q) { const i = QIDX[q.id]; return i === 0 || questClaimed(QUESTS[i - 1]); }
  function questActiveTalk(cid) {
    for (let i = 0; i < QUESTS.length; i++) {
      const q = QUESTS[i];
      if (q.type !== 'talk') continue;
      if (!questUnlocked(q) || questDone(q)) continue;
      if (q.speaker === 'kohaku') { if (cid === 'kohaku') return q; }
      else if (q.speaker === 'side') {
        if (cid && cid !== 'kohaku' && CHARS[cid] && CHARS[cid].role === '백귀술사') {
          /* 곁의 음양사(주인공이 아닌 쪽) */
          let hero = (state && state.avatar) || 'sira';
          try { const c = window.v14CastList && window.v14CastList(); if (c && c.hero) hero = c.hero; } catch (e) { }
          if (cid !== hero) return q;
        }
      }
    }
    return null;
  }
  function rwChips(rw) {
    const out = [];
    if (rw.gold) out.push('<span>◈ 금화 +' + fmt(rw.gold) + '</span>');
    if (rw.jade) out.push('<span>◆ 곡옥 +' + fmt(rw.jade) + '</span>');
    if (rw.tickets) out.push('<span>符 부적 +' + rw.tickets + '</span>');
    if (rw.darumaShards) out.push('<span>❖ 달마 조각 +' + rw.darumaShards + '</span>');
    if (rw.sushi) out.push('<span>초밥 +' + rw.sushi + '</span>');
    return out.join('');
  }
  function grantQuestReward(q) {
    try { if (window.V19 && V19.missions && V19.missions.grant) V19.missions.grant(q.rw); else addRes(q.rw); } catch (e) { try { addRes(q.rw); } catch (er) { } }
    try { updateRes(); } catch (e) { }
    try { saveNow(); } catch (e) { }
  }
  function claimQuest(qid, opts) {
    v25Ensure();
    const q = QUESTS[QIDX[qid]]; if (!q) return { ok: false, reason: 'notfound' };
    const cur = state.v25.quests[q.id];
    if (cur.claimed) return { ok: false, reason: 'already' };
    if (!questUnlocked(q)) return { ok: false, reason: 'locked' };
    if (!questDone(q)) return { ok: false, reason: 'progress' };
    cur.claimed = true; cur.done = true;
    grantQuestReward(q);
    const info = { ok: true, id: q.id, title: q.title, rw: Object.assign({}, q.rw), unlock: q.unlock || null, at: Date.now() };
    window.__v25LastQuest = info;
    try {
      if (window.V19 && V19.missions && V19.missions.rwText) toast('퀘스트 보상 획득 — ' + q.title + ' · ' + V19.missions.rwText(q.rw), 2400);
      else toast('퀘스트 보상 획득 — ' + q.title, 2200);
      if (q.unlock) {
        const meta = CH_META[q.unlock];
        if (meta && q.unlock <= 3) bigToast('여정 해금!', meta.name + ' — 길이 열렸다', 1700);
        else if (q.unlock === 4) bigToast('초반 이야기 완주!', '제4장 이후의 여정도 걸어갈 수 있다', 1800);
      }
      try { SFX.coin(); } catch (e) { }
    } catch (e) { }
    refreshStoryMarks();
    try { if (typeof panelTab !== 'undefined' && panelTab === 'quest' && !$('#panel').classList.contains('hidden')) { if (window.V19 && V19.missions) V19.missions.tab('daily'); } } catch (e) { }
    try { renderPanel(); } catch (e) { }
    try { updateDockBadges(); } catch (e) { }
    return info;
  }
  function completeTalkQuest(q) {
    v25Ensure();
    const cur = state.v25.quests[q.id]; if (!cur || cur.claimed) return null;
    cur.done = true;
    return claimQuest(q.id);
  }
  function claimableStory() { return QUESTS.filter(q => questUnlocked(q) && questDone(q) && !questClaimed(q)).length; }
  function storyDoneCount() { return QUESTS.filter(q => questClaimed(q)).length; }

  /* ---- 챕터 해금: 제1~3장은 스토리 퀘스트, 제4장~ 은 기존 규칙(제1장 클리어) ---- */
  function anyCleared(ch) { return !!(ch && ch.stages && ch.stages.some(s => state && state.cleared && state.cleared[s.id])); }
  function v25ChapterUnlocked(chId) {
    const ch = (typeof CHAPTERS !== 'undefined') ? CHAPTERS.find(c => c.id === chId) : null;
    if (!ch) return false;
    const n = ch.num;
    if (n === 1) return questClaimed(QUESTS[0]) || anyCleared(ch);
    if (n === 2) return questClaimed(QUESTS[4]) || anyCleared(ch);
    if (n === 3) return questClaimed(QUESTS[8]) || anyCleared(ch);
    return questClaimed(QUESTS[11]) || !!(state.cleared && state.cleared['3-3']) || anyCleared(ch);
  }
  try {
    chapterUnlocked = function (chId) { try { return v25ChapterUnlocked(chId); } catch (e) { return chId === 'ch1'; } };
    window.chapterUnlocked = chapterUnlocked;
  } catch (e) { console.warn('v25 chapter unlock', e); }

  /* =================================================================
     8. 마을 ?/… 대화 → 스토리 퀘스트 진행 (붓파도 대화창 재사용)
     ================================================================= */
  let talkPoll = 0;
  function openStoryTalk(q, cid) {
    const lines0 = TALK_STORY[q.id] || [];
    const lines = lines0.map(ln => {
      const c = Object.assign({}, ln);
      if (q.speaker === 'side' && c.cid && CHARS[c.cid] && CHARS[c.cid].role === '백귀술사') {
        /* 곁의 음양사가 실제로 그 자리의 인물이 되도록 */
        if (typeof cid === 'string' && cid !== 'kohaku' && CHARS[cid] && CHARS[cid].role === '백귀술사' && !(state && state.avatar === cid)) c.cid = cid;
      }
      return c;
    });
    const speaker = q.speaker === 'kohaku' ? 'kohaku' : (cid && cid !== 'kohaku' ? cid : 'sira');
    /* , '…' 퀘스트 안내 리본 */
    try { if (window.V24 && V24.dialog && V24.dialog.open) V24.dialog.open(speaker, lines); else throw 0; } catch (e) { return; }
    window.__v25StoryTalk = { qid: q.id, speaker: speaker, at: Date.now() };
    const el = $('#cyDialog'); if (el) { el.classList.add('v25-story-dlg'); }
    clearInterval(talkPoll);
    talkPoll = setInterval(() => {
      const st = window.__v24Dialog;
      if (!st || !st.open) {
        clearInterval(talkPoll); talkPoll = 0;
        const el2 = $('#cyDialog'); if (el2) el2.classList.remove('v25-story-dlg');
        const info = completeTalkQuest(q);
        if (info && info.ok) window.__v25LastTalkDone = info;
      }
    }, 140);
  }
  function onStoryTapCapture(e) {
    try {
      if (typeof curScreen === 'undefined' || curScreen !== 'courtyard') return;
      if (!state) return;
      const t = e.target; if (!t || !t.closest) return;
      const isKohaku = !!t.closest('.cy-kohaku');
      const bubble = t.closest('#bubbles .bubble');
      const fig = t.closest('#cyCast .cast-fig');
      if (!isKohaku && !bubble && !fig) return;
      let cid = '';
      if (isKohaku || (bubble && bubble.dataset.b === 'kohaku')) cid = 'kohaku';
      else if (bubble && bubble.dataset.cid) cid = bubble.dataset.cid;
      else if (fig) cid = fig.dataset.cid || '';
      if (!cid) return;
      const q = questActiveTalk(cid);
      if (!q) return;
      e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault();
      try { SFX.click(); } catch (er) { }
      window.__v25LastCastTap = { cid: cid, marked: true, quest: q.id, at: Date.now() };
      openStoryTalk(q, cid);
    } catch (er) { console.warn('v25 story tap', er); }
  }
  try { document.addEventListener('click', onStoryTapCapture, true); } catch (e) { }

  /* 말풍선 강조 — 대화가 기다리는 캐릭터에 금빛 맥동 */
  function refreshStoryMarks() {
    try {
      v25Ensure();
      const bub = $('#bubbles'); if (!bub) return;
      bub.querySelectorAll('.bubble').forEach(b => {
        let cid = b.dataset.b === 'kohaku' ? 'kohaku' : (b.dataset.cid || '');
        const q = cid ? questActiveTalk(cid) : null;
        b.classList.toggle('v25-quest', !!q);
        if (q) b.dataset.v25q = q.id; else delete b.dataset.v25q;
      });
      const koh = $('#cyCast .cy-kohaku');
      if (koh) koh.classList.toggle('v25-quest', !!questActiveTalk('kohaku'));
      window.__v25Marks = $$('#bubbles .bubble').map(b => ({ cid: b.dataset.b === 'kohaku' ? 'kohaku' : (b.dataset.cid || ''), text: b.textContent.trim(), q: b.dataset.v25q || null }));
    } catch (e) { }
  }
  try { setInterval(refreshStoryMarks, 1200); document.addEventListener('DOMContentLoaded', refreshStoryMarks); } catch (e) { }

  /* =================================================================
     9. 챕터 클리어 컷인 — '일단락' 현판
     ================================================================= */
  function ensureCutin25() {
    let el = document.getElementById('v25Cutin');
    if (!el) {
      el = document.createElement('div'); el.id = 'v25Cutin'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div class="v25c-veil"></div>' +
        '<div class="v25c-board">' +
          '<div class="v25c-seal">結</div>' +
          '<div class="v25c-tx"><span class="v25c-big">일단락</span><span class="v25c-sub"></span><span class="v25c-small">一團落 · 달빛 아래 한 이야기가 매듭지어지다</span></div>' +
          '<i class="v25c-ink"></i>' +
        '</div>' +
        '<div class="v25c-hint">화면을 터치하면 계속 ▸</div>';
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { e.stopPropagation(); closeCutin25(); });
    }
    return el;
  }
  function closeCutin25() {
    const el = document.getElementById('v25Cutin'); if (!el) return;
    el.classList.remove('show');
    window.__v25Cutin = { show: false, chapter: null, at: Date.now() };
  }
  function showCutin25(ch) {
    const el = ensureCutin25();
    const meta = CH_META[ch.num] || { name: ch.name, short: ch.name };
    el.querySelector('.v25c-sub').textContent = meta.name + ' — 이야기 하나가 매듭지어졌다';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    window.__v25Cutin = { show: true, chapter: ch.num, name: ch.name, text: '일단락', at: Date.now() };
    try { if (window.SFX && SFX.buff) SFX.buff(); } catch (e) { }
    window.__v25CutinOpenAt = Date.now();
  }
  /* 승리 화면(다루마 3단계)이 보상 단계에 이르면 컷인을 띄운다 */
  let cutinWatch = 0;
  function watchChapterClear(st) {
    let ch = null;
    try { ch = (window.V14_findChapterForStage && V14_findChapterForStage(st)) || null; } catch (e) { }
    if (!ch) return;
    if (!(ch.num >= 1 && ch.num <= 3)) return;
    if (!st || !st.boss) return;
    v25Ensure();
    const key = 'ch' + ch.num;
    if (state.v25.cutins[key]) return;         /* 이미 본 컷인 */
    const armedAt = Date.now();
    clearInterval(cutinWatch);
    cutinWatch = setInterval(() => {
      try {
        if (Date.now() - armedAt > 9000) { clearInterval(cutinWatch); cutinWatch = 0; return; }
        const ov = document.getElementById('result');
        if (!ov || ov.classList.contains('hidden')) return;
        const V = window.__v24Victory;
        if (!(V && V.stage >= 3)) return;
        clearInterval(cutinWatch); cutinWatch = 0;
        state.v25.cutins[key] = true;
        try { saveNow(); } catch (e) { }
        showCutin25(ch);
      } catch (e) { }
    }, 120);
  }
  try {
    const _prevShowResult25 = showResult;
    showResult = function (win, st, rw, drops, mvp) {
      const r = _prevShowResult25.apply(this, arguments);
      try { if (win) watchChapterClear(st); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v25 showResult', e); }

  /* =================================================================
     10. 임무 패널 — '스토리' 탭 (튜토리얼/스토리 퀘스트 목록 · 보상 획득)
     ================================================================= */
  let v25QTab = '';
  function storyListHtml() {
    v25Ensure();
    const groups = [1, 2, 3].map(n => {
      const qs = QUESTS.filter(q => q.ch === n);
      const done = qs.filter(q => questClaimed(q)).length;
      const unlockedCh = v25ChapterUnlocked('ch' + n);
      const rows = qs.map(q => {
        const unlocked = questUnlocked(q), doneQ = questDone(q), claimed = questClaimed(q);
        const ready = unlocked && doneQ && !claimed;
        const prog = doneQ ? 1 : 0;
        const cls = 'v25q-row ' + q.type + (ready ? ' ready' : '') + (claimed ? ' done' : '') + (!unlocked ? ' locked' : '');
        let btn;
        if (claimed) btn = '<button class="v25q-btn" disabled>완료</button>';
        else if (!unlocked) btn = '<button class="v25q-btn" disabled>잠김</button>';
        else if (ready) btn = '<button class="v25q-btn claim" data-v25qclaim="' + q.id + '">보상 획득</button>';
        else if (q.type === 'talk') btn = '<button class="v25q-btn" disabled>대화하기</button>';
        else btn = '<button class="v25q-btn" disabled>진행 중</button>';
        return '<div class="' + cls + '" data-v25q="' + q.id + '">' +
          '<div class="v25q-ic">' + esc(q.seal || (q.type === 'talk' ? '?' : '旅')) + '</div>' +
          '<div class="v25q-tx"><div class="v25q-name">' + esc(q.title) +
            (q.type === 'talk' ? '<i>마을 대화' + (q.speaker === 'kohaku' ? ' · 코하쿠(?)' : ' · 곁의 음양사(…)') + '</i>' : '<i>여정 전투</i>') +
            (q.unlock && q.unlock <= 3 ? '<i>' + (unlockedCh ? '해금' : '해금 퀘스트') + ' · 제' + q.unlock + '장</i>' : (q.unlock === 4 ? '<i>제4장 이후 개방</i>' : '')) +
          '</div>' +
          '<div class="v25q-desc">' + esc(q.desc) + '</div>' +
          '<div class="v25q-prog"><div class="v25q-bar' + (doneQ ? ' done' : '') + '"><i style="width:' + (prog * 100) + '%"></i></div><span>' + prog + ' / 1</span></div>' +
          '<div class="v25q-rw">' + rwChips(q.rw) + '</div></div>' + btn + '</div>';
      }).join('');
      return '<div class="v25q-ch"><b>' + CH_META[n].seal + ' ' + esc(CH_META[n].name) + '</b><small>' + (unlockedCh ? '여정 개방됨' : '마을 대화로 해금') + '</small><i>' + done + ' / ' + qs.length + '</i></div>' + rows;
    }).join('');
    return '<div class="v25q-wrap">' + groups + '</div>' +
      '<div class="v25q-note">· 마을의 <b>?</b>(코하쿠) / <b>…</b>(곁의 음양사) 표시 캐릭터를 터치하면 붓파도 대화가 열리고, 대화를 마치면 퀘스트 완료 · 보상 지급과 함께 탐험 챕터가 열립니다.<br>· 전투 퀘스트는 스테이지를 승리하면 <b>보상 획득</b> 버튼이 켜집니다. (보상: 곡옥 · 금화 · 부적 · 달마 조각)</div>';
  }
  function bindStoryList() {
    const body = $('#panelBody'); if (!body) return;
    $$('[data-v25qclaim]', body).forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const info = claimQuest(b.dataset.v25qclaim);
      if (info && info.ok) window.__v25LastClaimed = info;
    }));
  }
  function relabelQuestButtons(body) {
    try {
      body.querySelectorAll('.v19-claim, .q-btn, .v25q-btn').forEach(b => {
        const t = (b.textContent || '').trim();
        if (b.classList.contains('claim') && (t === '수령' || t === '상자 열기')) b.textContent = '보상 획득';
        else if (b.disabled && t === '수령 완료') b.textContent = '완료';
      });
      const bb = body.querySelector('#v19BonusBtn');
      if (bb) { const t = (bb.textContent || '').trim(); if (bb.classList.contains('claim')) bb.textContent = '보상 획득'; else if (bb.disabled && t === '수령 완료') bb.textContent = '완료'; }
    } catch (e) { }
  }
  function decorateQuestPanel() {
    try {
      if (typeof panelTab === 'undefined' || panelTab !== 'quest') return;
      const pn = $('#panel'); if (pn) pn.dataset.v25tab = 'quest';
      const body = $('#panelBody'); if (!body) return;
      let tabs = body.querySelector('.v19-mis-tabs'); if (!tabs) return;
      /* 스토리 탭 버튼 추가(맨 앞) */
      let storyTab = tabs.querySelector('[data-v25qt]');
      if (!storyTab) {
        storyTab = document.createElement('button');
        storyTab.className = 'v19-mtab v25-mtab'; storyTab.dataset.v25qt = '1';
        tabs.insertBefore(storyTab, tabs.firstChild);
        storyTab.addEventListener('click', () => { try { SFX.click(); } catch (e) { } v25QTab = 'story'; try { if (window.V19 && V19.missions && V19.missions.tab) V19.missions.tab('daily'); } catch (e) { } renderPanel(); });
      }
      const claimable = claimableStory();
      storyTab.innerHTML = '스토리<i class="v19-tab-n">' + storyDoneCount() + '/' + QUESTS.length + '</i>' + (claimable ? '<b class="v19-reddot">' + claimable + '</b>' : '');
      storyTab.classList.toggle('on', v25QTab === 'story');
      if (v25QTab === 'story') {
        $$('.v19-mtab', tabs).forEach(b => { if (b !== storyTab) b.classList.remove('on'); });
        const mbody = body.querySelector('.v19-mis-body');
        if (mbody) { mbody.innerHTML = storyListHtml(); bindStoryList(); }
        const note = body.querySelector('.v19-mis-note'); if (note) note.textContent = '스토리 퀘스트 — 마을 대화와 여정 전투로 제1장~제3장을 이어 간다 · 일일 임무는 일일 탭에서 계속 확인할 수 있어요.';
        const tt = body.querySelector('.v19-mis-tt small'); if (tt) tt.textContent = '스토리 퀘스트 12계단 → 탐험 챕터 해금 · 일일 임무 6종 / 업적 5종';
      }
      relabelQuestButtons(body);
    } catch (e) { console.warn('v25 quest panel', e); }
  }
  try {
    const _prevRenderPanel25 = renderPanel;
    renderPanel = function () {
      const r = _prevRenderPanel25.apply(this, arguments);
      try {
        const pn = $('#panel'); if (pn && typeof panelTab !== 'undefined') pn.dataset.v25tab = panelTab;
        if (typeof panelTab !== 'undefined' && panelTab === 'quest') decorateQuestPanel();
        else if (typeof panelTab !== 'undefined' && panelTab === 'roster') decorateRosterPanel();
      } catch (e) { console.warn('v25 panel', e); }
      return r;
    };
    const _prevRenderExplore25 = renderExplore;
    renderExplore = function () {
      const r = _prevRenderExplore25.apply(this, arguments);
      try { refreshStoryMarks(); } catch (e) { }
      return r;
    };
    /* 다른 임무 탭을 누르면 스토리 탭 해제 */
    document.addEventListener('click', function (e) {
      const b = e.target && e.target.closest ? e.target.closest('.v19-mtab') : null;
      if (b && !b.dataset.v25qt) v25QTab = '';
    }, true);
  } catch (e) { console.warn('v25 panel hooks', e); }

  /* 빨간 점 배지 — 스토리 보상 대기 포함 */
  try {
    const _prevBadges25 = updateDockBadges;
    updateDockBadges = function () {
      const r = _prevBadges25.apply(this, arguments);
      try {
        const b = document.getElementById('hdBadge'); if (!b) return r;
        const n = claimableStory() + claimableMissions() + ((window.V19 && V19.daily) ? V19.daily.claimable() : 0) + ((window.V19 && V19.ach) ? V19.ach.claimable() : 0);
        b.textContent = n; b.classList.toggle('on', n > 0);
        const tab = document.querySelector('.hd-tab[data-tab="quest"]'); if (tab) tab.classList.toggle('ready', n > 0);
      } catch (e) { }
      return r;
    };
  } catch (e) { }

  /* =================================================================
     11. 도감·식신록 — v2.5 스펙 상세(스킬 Lv.1~5 · 불 소모 · 각성 · 대사)
     ================================================================= */
  function specById(id) { return NEWDEFS.find(n => n.id === id) || null; }
  function specHtml(id) {
    const n = specById(id); if (!n) return '';
    const skHtml = n.skills.map((s, i) => {
      const key = i === 0 ? 'basic' : i === 1 ? 'skill' : 'ult';
      const ic = 'assets/' + ((SKI[n.id] && SKI[n.id][key === 'basic' ? 's1' : key === 'skill' ? 's2' : 's3']) || 'sk_el_slash') + '.png';
      const cost = (s.onibi_cost == null) ? '패시브' : ('도깨비불 ' + s.onibi_cost);
      let lv = '';
      if (s.levels && typeof s.levels === 'object') {
        lv = '<div class="lv">' + Object.keys(s.levels).map(k => '<div><span>Lv.' + k + '</span>' + esc(s.levels[k]) + '</div>').join('') + '</div>';
      } else if (s.desc) {
        lv = '<div class="lv1">' + esc(s.desc) + '</div>';
      }
      const terms = (s.terms || []).length ? '<div class="v25spec-note">용어 · ' + s.terms.map(t => esc(t.name) + ' — ' + esc(t.desc)).join(' / ') + '</div>' : '';
      return '<div class="v25spec-sk" data-v25sk="' + key + '">' +
        '<div class="row"><span class="ic"><img src="' + ic + '" alt=""></span><b>' + esc(s.name) + '</b>' +
        '<span class="tag">' + esc(s.type || '') + '</span><span class="cost">' + esc(cost) + '</span></div>' +
        (s.quote ? '<div class="quote">' + esc(s.quote) + '</div>' : '') + lv + terms + '</div>';
    }).join('');
    const sp = n.statsSpec || {};
    const grade = (k) => sp[k] ? (sp[k].grade + '→' + sp[k].grade_awakened + ' (' + sp[k].base + '→' + sp[k].awakened + ')') : '';
    return '<div class="v25spec" data-v25spec="' + n.id + '">' +
      '<div class="v25spec-head"><span class="seal">' + esc(n.rarity[0]) + '</span><b>' + esc(n.name) + '</b><em>' + esc(n.rarity) + ' · ' + esc(n.role) + ' (' + esc(n.roleSpec) + ')</em>' +
      '<small>' + esc(n.nameHanja) + ' · CV ' + esc(n.cv || '-') + '</small></div>' +
      '<div class="v25spec-quote">“' + esc(n.quote || '') + '”</div>' +
      '<div class="v25spec-awaken">각성 효과 — ' + esc(n.awakenBonus || '') + '</div>' +
      '<div class="v25spec-awaken">원작 스탯 등급 — 공격 ' + esc(grade('atk')) + ' · 생명 ' + esc(grade('hp')) + ' · 방어 ' + esc(grade('def')) + ' · 속도 ' + esc(grade('spd')) + ' · 치명 ' + esc(grade('crit')) + '</div>' +
      '<div class="v25spec-note">' + esc(n.bio || '') + '</div>' + skHtml +
      '<div class="v25spec-note">출처: 나무위키 《음양사》 ' + esc(n.name) + ' 스킬 절(' + esc(n.namuRev || '2027-01-02 수집') + ') · ' + esc(D.source || '') + '</div></div>';
  }
  function appendSpecInto(container, id) {
    if (!container || !specById(id)) return;
    const old = container.querySelector('.v25spec'); if (old) old.remove();
    container.insertAdjacentHTML('beforeend', specHtml(id));
    container.dataset.v25spec = id;
  }
  try {
    const _prevRenderPanelSpec = renderPanel;
    renderPanel = function () {
      const r = _prevRenderPanelSpec.apply(this, arguments);
      try {
        if (typeof panelTab !== 'undefined' && panelTab === 'codex') {
          const sel = (typeof codexSel !== 'undefined') ? codexSel : null;
          const det = document.getElementById('codexDetail');
          if (det && sel && specById(sel)) appendSpecInto(det, sel);
        }
        if (typeof panelTab !== 'undefined' && panelTab === 'roster') {
          const rsel = (typeof rosterSel !== 'undefined') ? rosterSel : null;
          const art = document.querySelector('#panelBody .rs-art');
          if (art && rsel && specById(rsel)) {
            const box = art.parentNode; if (box && !box.querySelector('.v25spec')) { /* 식신록은 스킬 탭 설명으로 충분 */ }
          }
        }
      } catch (e) { }
      return r;
    };
    /* v2.3 초창기 도감 카드 클릭 → 상세에도 스펙 블록 */
    document.addEventListener('click', function (e) {
      const c = e.target && e.target.closest ? e.target.closest('.v23-card[data-cid]') : null; if (!c) return;
      const id = c.dataset.cid; if (!specById(id)) return;
      setTimeout(() => { try { const d = document.getElementById('v23CodexDetail'); if (d) { appendSpecInto(d, id); } } catch (er) { } }, 60);
    }, true);
  } catch (e) { console.warn('v25 codex spec', e); }

  /* =================================================================
     11.5 식신록 — 좌우 전환 화살표 · 원작 한지/목재 톤
     ================================================================= */
  function ownedRosterList() {
    try { return (window.V14_ROSTER || []).filter(id => state.chars[id] && CHARS[id]); } catch (e) { return []; }
  }
  function decorateRosterPanel() {
    try {
      const body = $('#panelBody'); if (!body) return;
      const art = body.querySelector('.rs-art'); if (!art) return;
      let cur = 'sira';
      try { cur = (typeof rosterSel !== 'undefined' && rosterSel) ? rosterSel : cur; } catch (e) { }
      const list = ownedRosterList(); const n = list.length; const i = Math.max(0, list.indexOf(cur));
      if (!art.querySelector('.v25-rs-arrow')) {
        const bp = document.createElement('button'); bp.type = 'button'; bp.className = 'v25-rs-arrow prev'; bp.setAttribute('aria-label', '이전 식신'); bp.innerHTML = '‹';
        const bn = document.createElement('button'); bn.type = 'button'; bn.className = 'v25-rs-arrow next'; bn.setAttribute('aria-label', '다음 식신'); bn.innerHTML = '›';
        const pos = document.createElement('span'); pos.className = 'v25-rs-pos';
        art.appendChild(bp); art.appendChild(bn); art.appendChild(pos);
        bp.addEventListener('click', (e) => { e.stopPropagation(); try { SFX.click(); } catch (er) { } stepRoster(-1); });
        bn.addEventListener('click', (e) => { e.stopPropagation(); try { SFX.click(); } catch (er) { } stepRoster(1); });
      }
      const pos = art.querySelector('.v25-rs-pos'); if (pos) pos.textContent = (i + 1) + ' / ' + n + ' · ' + (CHARS[cur] ? CHARS[cur].name : '');
      art.dataset.v25cid = cur;
    } catch (e) { console.warn('v25 roster decorate', e); }
  }
  function stepRoster(dir) {
    try {
      const list = ownedRosterList(); if (!list.length) return;
      let cur = (typeof rosterSel !== 'undefined') ? rosterSel : list[0];
      let i = list.indexOf(cur); if (i < 0) i = 0;
      i = (i + dir + list.length) % list.length;
      rosterSel = list[i];
      try { renderPanel(); } catch (e) { }
      window.__v25Roster = { sel: rosterSel, dir: dir, at: Date.now() };
    } catch (e) { }
  }

  /* =================================================================
     11.6 전투 준비(준비) — 한지/목재 트레이 · 큰 북 · 발판 터치 → 식신 바꾸기
     ================================================================= */
  const RD25 = { kind: null, idx: null, ch: null, st: null, begin: null };
  function v25StarOf(id) { try { return (window.V17 && V17.starOf) ? V17.starOf(id) : 0; } catch (e) { return 0; } }
  function ensureSwapEl(el) {
    let sw = el.querySelector('#v25Swap');
    if (!sw) { sw = document.createElement('div'); sw.id = 'v25Swap'; sw.className = 'v25-swap'; el.appendChild(sw); }
    return sw;
  }
  function closeSwap() {
    const el = $('#readyUI'); const sw = el && el.querySelector('#v25Swap'); if (sw) sw.classList.remove('show');
    RD25.kind = null; RD25.idx = null;
    window.__v25Ready = { swapOpen: false };
  }
  function openSwapFor(kind, idx, ch, st, begin) {
    const el = $('#readyUI'); if (!el) return;
    const sw = ensureSwapEl(el);
    RD25.kind = kind; RD25.idx = idx; RD25.ch = ch; RD25.st = st; RD25.begin = begin;
    const owned = ownedRosterList();
    const curId = kind === 'blue' ? (state.party[idx] || null) : ((state.spectators || [])[idx] || null);
    const cards = owned.map(id => {
      const d = CHARS[id], cs = state.chars[id];
      const isOnm = d.role === '백귀술사';
      const inP = state.party.includes(id), inS = (state.spectators || []).includes(id);
      const stars = v25StarOf(id);
      const disabled = (kind === 'blue') ? (!isOnm && curId && CHARS[curId] && CHARS[curId].role === '백귀술사') || (!isOnm && idx >= state.party.length && state.party.length >= 3)
        : isOnm;
      return '<button type="button" class="v25-swap-card' + (id === curId ? ' cur' : '') + (disabled ? ' disabled' : '') + '" data-v25pick="' + id + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="r">' + (isOnm ? '陰' : d.rarity) + '</span><span class="st">' + '★'.repeat(Math.max(0, Math.min(6, stars))) + '</span>' +
        '<img src="' + d.img + '" alt="' + esc(d.name) + '" draggable="false"><b>' + esc(d.name) + '</b><small>Lv.' + cs.lv + (inP ? ' · 출전' : inS ? ' · 관전' : '') + '</small></button>';
    }).join('');
    const label = kind === 'blue' ? ('출전 ' + (idx + 1) + '번 자리') : ('관전 ' + (idx + 1) + '번 자리');
    sw.innerHTML = '<div class="v25-swap-head"><b>식신 바꾸기</b><small>' + label + (curId ? ' · 현재 ' + esc(CHARS[curId].name) : ' · 빈 자리') + '</small>' +
      (curId && CHARS[curId] && CHARS[curId].role !== '백귀술사' ? '<button type="button" class="v25-swap-out" id="v25SwapOut">빼기</button>' : '') +
      '<button type="button" class="v25-swap-x" id="v25SwapX">닫기 ✕</button></div>' +
      '<div class="v25-swap-grid">' + cards + '</div>';
    sw.classList.add('show');
    sw.querySelectorAll('[data-v25pick]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); if (b.disabled) return; applySwap(kind, idx, b.dataset.v25pick); }));
    const bx = sw.querySelector('#v25SwapX'); if (bx) bx.addEventListener('click', (e) => { e.stopPropagation(); closeSwap(); });
    const bo = sw.querySelector('#v25SwapOut'); if (bo) bo.addEventListener('click', (e) => { e.stopPropagation(); removeFromSlot(kind, idx); });
    window.__v25Ready = { swapOpen: true, kind: kind, idx: idx, current: curId, cards: owned.map(id => ({ id: id, disabled: !!sw.querySelector('[data-v25pick="' + id + '"]').disabled })) };
  }
  function afterSwapChange() {
    const ch = RD25.ch, st = RD25.st, begin = RD25.begin;
    try { save(); } catch (e) { }
    closeSwap();
    try { if (typeof refreshReadyTeam === 'function') refreshReadyTeam(ch, st, begin); } catch (e) { console.warn('v25 refresh ready', e); }
    try { const tr = $('#readyUI .rd-tray'); if (tr) { tr.classList.add('v25-focus'); setTimeout(() => tr.classList.remove('v25-focus'), 950); } } catch (e) { }
  }
  function applySwap(kind, idx, pickId) {
    const d = CHARS[pickId]; if (!d) return false;
    const isOnm = d.role === '백귀술사';
    let party = state.party.slice(); let specs = (state.spectators || []).slice();
    if (kind === 'blue') {
      const cur = party[idx];
      if (isOnm) {
        state.avatar = pickId;
        const j = party.indexOf(pickId);
        if (j >= 0) { if (idx < party.length) { party[j] = cur || pickId; party[idx] = pickId; } }
        else if (cur && CHARS[cur] && CHARS[cur].role === '백귀술사') party[idx] = pickId;
        else {
          const oldJ = party.findIndex(x => CHARS[x] && CHARS[x].role === '백귀술사');
          if (oldJ >= 0) { if (idx < party.length) { party[oldJ] = cur; party[idx] = pickId; } else party[oldJ] = pickId; }
          else if (idx <= party.length && party.length < 3) party.splice(idx, 0, pickId);
          else { try { toast('출전은 3명까지예요.'); } catch (e) { } return false; }
        }
      } else {
        if (cur && CHARS[cur] && CHARS[cur].role === '백귀술사') { try { toast('음양사 자리에는 음양사만 설 수 있어요.'); } catch (e) { } return false; }
        const j = party.indexOf(pickId);
        if (j >= 0) {
          if (idx < party.length) { party[j] = party[idx]; party[idx] = pickId; if (!party[j]) party.splice(j, 1); }
          else { party.splice(j, 1); party.push(pickId); }
        } else {
          const si = specs.indexOf(pickId); if (si >= 0) specs.splice(si, 1);
          if (idx < party.length) {
            const prev = party[idx];
            if (prev && CHARS[prev] && CHARS[prev].role !== '백귀술사' && specs.length < 2 && !specs.includes(prev)) specs.push(prev);
            party[idx] = pickId;
          } else {
            if (party.length >= 3) { try { toast('출전은 3명까지예요.'); } catch (e) { } return false; }
            party.push(pickId);
          }
        }
      }
    } else {
      if (isOnm) { try { toast('관전 자리에는 음양사가 설 수 없어요.'); } catch (e) { } return false; }
      const si = specs.indexOf(pickId); const curS = specs[idx];
      if (si >= 0) { if (idx < specs.length) { specs[si] = curS || pickId; specs[idx] = pickId; } }
      else {
        const pi = party.indexOf(pickId); if (pi >= 0) party.splice(pi, 1);
        if (idx < specs.length) specs[idx] = pickId; else if (specs.length < 2) specs.push(pickId); else specs[0] = pickId;
      }
    }
    if (!party.length) party = [state.avatar || 'sira'];
    state.party = party.slice(0, 3);
    const seen = {};
    state.spectators = specs.filter(x => x && x !== state.avatar && !state.party.includes(x) && CHARS[x] && CHARS[x].role !== '백귀술사' && !seen[x] && (seen[x] = 1)).slice(0, 2);
    window.__v25SwapApplied = { kind: kind, idx: idx, pick: pickId, party: state.party.slice(), spectators: state.spectators.slice(), at: Date.now() };
    afterSwapChange();
    return true;
  }
  function removeFromSlot(kind, idx) {
    let party = state.party.slice(); let specs = (state.spectators || []).slice();
    if (kind === 'blue') {
      const cur = party[idx]; if (!cur) { closeSwap(); return; }
      if (CHARS[cur].role === '백귀술사') { try { toast('음양사는 빼 둘 수 없어요.'); } catch (e) { } return; }
      if (party.length <= 1) { try { toast('최소 한 명은 출전해야 해요.'); } catch (e) { } return; }
      party.splice(idx, 1);
    } else {
      specs.splice(idx, 1);
    }
    state.party = party; state.spectators = specs;
    window.__v25SwapRemoved = { kind: kind, idx: idx, party: state.party.slice(), spectators: state.spectators.slice(), at: Date.now() };
    afterSwapChange();
  }
  function decorateReady(ch, st, begin) {
    try {
      const el = $('#readyUI'); if (!el) return;
      const bottom = el.querySelector('.rd-bottom');
      if (bottom && !bottom.querySelector('.v25-rd-lead')) {
        const leadId = (state.avatar && CHARS[state.avatar]) ? state.avatar : 'sira';
        const lead = document.createElement('div'); lead.className = 'v25-rd-lead';
        lead.innerHTML = '<img src="' + CHARS[leadId].img + '" alt="' + esc(CHARS[leadId].name) + '" draggable="false"><b>' + esc(CHARS[leadId].name) + '</b>';
        bottom.insertBefore(lead, bottom.firstChild);
      }
      const hint = el.querySelector('.rd-hint');
      if (hint) hint.innerHTML = '발판(또는 카드)을 눌러 그 자리의 식신을 바로 바꿀 수 있어요 · <b>파란 발판 = 출전 3명</b> · <b>노란 발판 = 관전 2명</b>';
      el.querySelectorAll('.rd-card[data-rd]').forEach(c => {
        if (c.querySelector('.v25-stars')) return;
        const id = c.dataset.rd; const stars = v25StarOf(id);
        const s = document.createElement('i'); s.className = 'v25-stars'; s.textContent = '★'.repeat(Math.max(0, Math.min(6, stars)));
        c.appendChild(s);
      });
      /* 하단 트레이와 겹치지 않게 발판을 위로 올리고, 3D 배우 발밑에 맞춘다 */
      try {
        const BY = [448, 504, 560], SY = [430, 496];
        el.querySelectorAll('.rd-slot.spec').forEach(b => { const i = +b.dataset.rspec; b.style.top = ((SY[i] != null ? SY[i] : 460) - 26) + 'px'; });
        let lastX = 0, lastY = 560;
        el.querySelectorAll('.rd-slot.blue').forEach(b => { const i = +b.dataset.rslot; b.style.top = ((BY[i] != null ? BY[i] : 560) - 26) + 'px'; });
        window.__v25AlignReady = function () {
          try {
            if (!B || !B.allies) return;
            let lx = 280, ly = 574;
            B.allies.forEach((u, i) => {
              const b = el.querySelector('.rd-slot.blue[data-rslot="' + i + '"]'); if (!b) return;
              let hx = null, hy = null;
              try { const a = Battle3D.actorOf ? Battle3D.actorOf(u) : null; if (a && a.home && isFinite(a.home.sx) && u.el && u.el.classList.contains('has3d')) { hx = a.home.sx; hy = a.home.sy; } } catch (er) { }
              if (hx == null && u.slotEl && u.slotEl.getBoundingClientRect) {
                try { const r = u.slotEl.getBoundingClientRect(); const er = el.getBoundingClientRect(); if (r.width > 4 && r.height > 4) { hx = r.left - er.left + r.width / 2; hy = r.bottom - er.top - 6; } } catch (er) { }
              }
              if (hx == null) { try { const a = Battle3D.actorOf ? Battle3D.actorOf(u) : null; if (a && a.home && isFinite(a.home.sx)) { hx = a.home.sx; hy = a.home.sy; } } catch (er) { } }
              if (hx == null) { if (i === 0) { hx = 280; hy = 574; } else { hx = lx + 170; hy = ly; } }
              b.style.left = hx.toFixed(1) + 'px'; b.style.top = (hy + 4).toFixed(1) + 'px'; lx = hx; ly = hy;
            });
            const empty = el.querySelector('.rd-slot.blue:not(.filled)');
            if (empty) { empty.style.left = (lx + 170).toFixed(1) + 'px'; empty.style.top = (ly + 4).toFixed(1) + 'px'; }
          } catch (er) { }
        };
        window.__v25AlignReady();
        setTimeout(window.__v25AlignReady, 220); setTimeout(window.__v25AlignReady, 650); setTimeout(window.__v25AlignReady, 1200);
      } catch (e) { }
      ensureSwapEl(el);
      if (!el.dataset.v25slot) {
        el.dataset.v25slot = '1';
        el.addEventListener('click', (e) => {
          const sl = e.target && e.target.closest ? e.target.closest('.rd-slot') : null; if (!sl) return;
          e.stopPropagation(); e.preventDefault(); e.stopImmediatePropagation();
          try { SFX.click(); } catch (er) { }
          const isBlue = sl.classList.contains('blue');
          const idx = +(isBlue ? sl.dataset.rslot : sl.dataset.rspec);
          openSwapFor(isBlue ? 'blue' : 'spec', idx, ch, st, begin);
        }, true);
      }
      /* 트레이 카드에도 교체 안내 (처음 한 번만) */
      window.__v25Ready = { swapOpen: !!(el.querySelector('#v25Swap') && el.querySelector('#v25Swap').classList.contains('show')), party: state.party.slice(), spectators: (state.spectators || []).slice(), lead: (state.avatar || 'sira') };
    } catch (e) { console.warn('v25 ready decorate', e); }
  }
  try {
    const _prevRenderReadyUI = renderReadyUI;
    renderReadyUI = function (ch, st, begin) {
      const r = _prevRenderReadyUI.apply(this, arguments);
      try { decorateReady(ch, st, begin); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v25 ready hook', e); }
  V25.ready = { openSwap: function (kind, idx) { openSwapFor(kind, idx, RD25.ch, RD25.st, RD25.begin || (window.__v14Ready && window.__v14Ready.begin)); }, apply: applySwap, remove: removeFromSlot, info: () => window.__v25Ready || null, lastApplied: () => window.__v25SwapApplied || null };

  /* =================================================================
     12. 설정 버전 · 타이틀 배지
     ================================================================= */
  function patchSettings25() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v25-gver')) return;
      const prev = body.querySelector('.v24-gver') || body.querySelector('.v23-gver');
      const el = document.createElement('span'); el.className = 'v25-gver';
      el.innerHTML = '<b>v2.5</b><small>24인 v2 일러 · 마을 v10 파노라마 · 스킬 아이콘 71종 선명화 · 신규 12인(원작 스킬·각성·대사) · 제1~3장 스토리·퀘스트 · 여정 상단 바 SVG</small>';
      if (prev && prev.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else body.appendChild(el);
    } catch (e) { }
  }
  try {
    const _openSettings25 = openSettings;
    openSettings = function () { const r = _openSettings25.apply(this, arguments); try { patchSettings25(); } catch (e) { } return r; };
  } catch (e) { }
  try {
    const ver = $('#scr-title .v20-ver'); if (ver) ver.textContent = 'v2.5';
    const desc = document.querySelector('meta[name="description"]'); if (desc) desc.setAttribute('content', '도담록 · 달빛의 뜰 — 달빛 아래 백귀의 기록, 오리지널 동양풍 웹게임 v2.5');
  } catch (e) { }

  /* =================================================================
     13. 상태 훅 — 로드/정규화 때 v2.5 상태 보장
     ================================================================= */
  try {
    const _prevNorm25 = normalizeState;
    normalizeState = function (s, fb) { const r = _prevNorm25.apply(this, arguments); try { v25Ensure(); } catch (e) { } return r; };
    const _prevLoad25 = loadState;
    loadState = function (id) { const r = _prevLoad25.apply(this, arguments); try { v25Ensure(); } catch (e) { } return r; };
  } catch (e) { console.warn('v25 state hooks', e); }
  try { v25Ensure(); } catch (e) { }

  /* =================================================================
     14. 공개 API (검증용)
     ================================================================= */
  V25.quests = function () {
    v25Ensure();
    return QUESTS.map(q => ({ id: q.id, ch: q.ch, type: q.type, title: q.title, stage: q.stage || null, speaker: q.speaker || null, unlocked: questUnlocked(q), done: questDone(q), claimed: questClaimed(q), rw: q.rw }));
  };
  V25.claim = claimQuest;
  V25.done = function () { v25Ensure(); return { claimed: storyDoneCount(), total: QUESTS.length, claimable: claimableStory() }; };
  V25.chapterUnlocked = v25ChapterUnlocked;
  V25.pickWeighted = pickWeighted; V25.NEW_BOOST = NEW_BOOST;
  V25.talkQuestFor = questActiveTalk;
  V25.spec = specById;
  V25.cutin = { show: showCutin25, close: closeCutin25, info: () => window.__v25Cutin || { show: false } };
  V25.storyPanel = function () { v25QTab = 'story'; try { if (window.V19 && V19.missions) V19.missions.open('daily'); } catch (e) { } v25QTab = 'story'; try { renderPanel(); } catch (e) { } };
  V25.debug = { art: ART, skillIcons: SKI, newIds: NEW_IDS, roomPoly: ROAM25, layout: LS25, marks: () => window.__v25Marks || [] };
  V25.stepRoster = stepRoster; V25.closeSwap = closeSwap;
})();
