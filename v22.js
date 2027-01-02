'use strict';
/* =====================================================================
   도담록 v2.2 — 풍성한 전투 · 직선 부적 · 로딩 · 새 BGM · 두루마리 도감 · P0 원작 시스템
   ① 새 동양 전통 악기 오리지널 BGM 3곡 교체(정원·전투·보스) + 크로스페이드
   ② 전 캐릭터 11인 고유 이펙트 3단(예비동작 → 직선 본 이펙트 → 여운)
      · 세이메이 평타: 포물선 이쑤시개 제거 → 품에서 금빛 부적 직선 투척 → 금빛 음양진 파열
      · 설녀 직선 얼음창+눈보라 링 · 오오텐구 금빛 깃털 회오리 · 자목동자 거대 보랏빛 손아귀
      · 고획조 우산 검기 3연타 · 삼미호 여우불+할퀴기 3연타 · 좌부동자 푸른 도깨비불 직선 투척
      · 산토끼 금빛 고리 파동 · 도깨비 붉은 충격파+도발 인장 · 카구라 나비 · 히로마사 화살
   ③ 전투 3D 카메라 좌우 드래그 회전(오비트) + 스킬 시전 줌인/패닝 → 복귀
      · 전투 진입 한지·먹빛 로딩(회전 음양진·로딩바·설화 팁)
      · 준비(READY) 식신 교체 파문 + 11인 고유 출전 대사 말풍선
   ④ 각성 차별화(금/주황 일반 vs 보라 테두리·보라/분홍 곡옥·覺 후광·강화 스킬) + 도감 등급별 두루마리(흑백→컬러)
   ⑤ 나무위키 고증 P0: 좌부동자 불 공급 엔진 · 산토끼 토끼춤 게이지+30% · 카구라 질풍 재행동
      · 세이메이 '부적·멸' · 설유혼 2세트 방어+30% · 결계 돌파 실패 무손실
      · 고획조 협공 · 자목동자 화풀이 · 설녀 얼음 갑옷 패시브
   ===================================================================== */
(function v22Boot() {
  if (window.V22) return;

  const REDUCE = (() => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } })();
  function SPD() { try { const v = SPEED(); return (typeof v === 'number' && v > 0) ? v : 1; } catch (e) { return 1; } }
  function nowMs() { return performance.now(); }
  function isAwakened(id) { try { return !!(state && state.awakened && state.awakened[id]); } catch (e) { return false; } }
  function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }

  const EVENTS = [];
  function logEv(o) { try { EVENTS.push(Object.assign({ at: Date.now() }, o)); if (EVENTS.length > 240) EVENTS.shift(); } catch (e) { } }

  /* =================================================================
     0. 새 BGM 3곡 — 크로스페이드 (설정 BGM 슬라이더·음소거 값은 BGM.targetVol 그대로 사용)
     ================================================================= */
  const BGM_INFO = {
    tracks: {
      courtyard: { file: 'assets/bgm_courtyard.mp3', name: '달빛 정원 (코토·샤쿠하치)', tag: '정원' },
      battle: { file: 'assets/bgm_battle.mp3', name: '백귀의 밤 (샤미센·타이코)', tag: '전투' },
      boss: { file: 'assets/bgm_boss.mp3', name: '대요괴 강림 (웅장한 타이코)', tag: '보스' }
    }
  };
  try {
    const _v22BgmPlay = BGM.play;
    BGM.play = function (name) {
      const prev = this.cur;
      const r = _v22BgmPlay.call(this, name);
      try {
        if (prev && prev !== name && this.tracks[prev]) this._fade(this.tracks[prev], 0, 1100, () => { try { this.tracks[prev].pause(); } catch (e) { } });
        if (this.tracks[name]) this._fade(this.tracks[name], this.targetVol(name), 1250);
        const lg = window.__v22Bgm || (window.__v22Bgm = { log: [] });
        lg.log.push({ name: name, prev: prev || null, at: Date.now(), src: this.tracks[name] ? this.tracks[name].src : '', vol: this.tracks[name] ? this.targetVol(name) : 0 });
        if (lg.log.length > 40) lg.log.shift();
        logEv({ ev: 'bgm', name: name, prev: prev });
      } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v22 bgm hook', e); }

  /* =================================================================
     1. 출전 대사 (전 캐릭터 11인 고유 한 줄)
     ================================================================= */
  const ENTRY_LINES = {
    sira: '부적 한 장이면 충분하다. 달 아래로 가자.',
    kagura: '질풍이여 — 이 몸의 소매를 타고 춤추라.',
    hiromasa: '파마의 화살은 어둠을 꿰뚫는다.',
    tenmaru: '큰 바람은, 이 날개 끝에서 시작된다.',
    akatsuki: '이 한 팔로, 하늘까지 닿아 보이겠다.',
    yukino: '눈이 내리면… 제가 먼저 나서겠습니다.',
    ubume: '이 깃털 아래, 어미의 칼날이 서려 있다.',
    mio: '어머, 나를 유혹해 볼 셈이야?',
    zashiki: '잠시 운 좀 빌릴게요. 불꽃은 제가 댈게요!',
    yama: '달방아 찧기 바쁘다구요! 토끼춤 한 판 춰요!',
    oni: '힝! 내 몽둥이 맛 좀 봐라!'
  };

  /* =================================================================
     2. P0 원작 시스템 교정 — 데이터
     ================================================================= */
  const P0 = { applied: [] };
  function v22PatchData() {
    try {
      /* ④ 세이메이 — 부적 계열 명칭 통일: 언령·멸 → 부적·멸 */
      const sira = CHARS.sira;
      if (sira && sira.kit && sira.kit.skill) {
        sira.kit.skill.name = '부적·멸';
        sira.kit.skill.desc = '주홍 인장을 두른 황금 부적을 날려 적 전체에 [부적·멸]을 새긴다 — 받는 피해 +30% · 2턴 (직접 피해 없음). 언령·성과 중첩된다. 재사용 2턴.';
        if (sira.desc) sira.desc[1] = sira.kit.skill.desc;
        P0.applied.push('sira:부적·멸');
      }

      /* ⑤ 설유혼 2세트 — 생명 +15% → 방어 +30% */
      if (typeof SOULS !== 'undefined' && SOULS.s_seoryuhon) {
        const sd = SOULS.s_seoryuhon;
        sd.twoKey = 'defPct'; sd.twoVal = 0.30; sd.two = '방어 +30%';
        P0.applied.push('설유혼:방어+30%');
      }

      /* ① 좌부동자 — 도깨비불 공급 엔진 복원 (아군 버프 오역 제거) */
      const z = CHARS.zashiki;
      if (z && z.kit) {
        const basic = z.kit.basic;
        basic.name = '영혼의 불꽃'; basic.mult = 1.0; basic.cost = 0; basic.hits = 1; basic.target = 'one'; basic.kind = 'dmg';
        basic.vfx = 'dark'; basic.fx = 'fire'; basic.status = null; basic.statusChance = 0;
        basic.desc = '푸른 영혼의 불꽃을 직선으로 내던져 적 하나에게 100%의 피해를 준다. 50% 확률로 도깨비불을 1개 얻는다.';
        basic.key = 'basic'; basic.icon = skillIconFor('zashiki', 'basic', basic);
        const skill = SK({
          name: '전화위복', kind: 'dokko', cost: 0, target: 'self', hpPct: 0.20, gain: 2, energy: 0, fx: 'fire', vfx: 'ghostflame'
        });
        skill.desc = '도깨비불 소모 없음 — 자신의 최대 생명 20%를 태워 도깨비불을 2개 즉시 얻는다 (각성 시 3개).';
        skill.key = 'skill'; skill.icon = 'assets/sk_el_fire.png';
        const ult = SK({
          name: '복운번영', kind: 'passive', passive: true, cost: 0, target: 'all', gain: 2, energy: 0, fx: 'ring', vfx: 'buff'
        });
        ult.desc = '패시브 · 기선(先機) — 전투 시작 시 도깨비불을 2개 더 안고 시작한다 (각성 시 3개).';
        ult.key = 'ult'; ult.icon = 'assets/sk_guard.png';
        z.kit = { basic: basic, skill: skill, ult: ult };
        z.passive = { name: '복운번영', desc: ult.desc, gain: 2, awGain: 3 };
        delete z.kit.skill2;
        P0.applied.push('좌부동자:도깨비불 엔진');
      }

      /* ② 산토끼 — 토끼춤: 아군 전체 행동게이지 +30% (2불) + 공격력 증가 2턴 */
      const y = CHARS.yama;
      if (y && y.kit && y.kit.skill) {
        const sk = y.kit.skill;
        sk.name = '토끼춤'; sk.kind = 'gauge'; sk.cost = 2; sk.target = 'all'; sk.gaugePct = 0.30; sk.buff = 'atkUp'; sk.buffTurns = 2;
        sk.fx = 'ring'; sk.vfx = 'buff'; sk.cd = 0;
        sk.desc = '신나는 토끼춤 — 아군 전체의 행동게이지를 30% 당기고 공격력을 높인다 (2턴 · 도깨비불 2).';
        if (y.desc) y.desc[1] = sk.desc;
        /* 필살 「행운의 주사위」 — 설명은 아군 전체 공격 증가인데 kind가 dmg로 남아 있던 것을 buff로 교정 */
        if (y.kit.ult) {
          const u = y.kit.ult;
          u.kind = 'buff'; u.target = 'all'; u.buff = 'atkUp'; u.buffTurns = 3; u.mult = 0; u.hits = 1; u.status = null; u.statusChance = 0;
          u.fx = 'ring'; u.vfx = 'buff'; u.cost = 3; u.name = '행운의 주사위';
          u.desc = '행운의 주사위를 굴려 아군 전체의 사기를 끌어올린다 (공격력 증가 +32% · 3턴 · 도깨비불 3).';
          if (y.desc) y.desc[2] = u.desc;
          u.icon = 'assets/sk_guard.png';
        }
        P0.applied.push('산토끼:토끼춤 게이지+30%');
      }

      /* ③ 카구라 — 영매·질풍: 아군 1명 즉시 재행동 1회 + 공격력 증가 (쿨 2턴) */
      const k = CHARS.kagura;
      if (k && k.kit && k.kit.skill) {
        const sk = k.kit.skill;
        sk.name = '영매·질풍'; sk.kind = 'react'; sk.cost = 0; sk.target = 'ally'; sk.buff = 'atkUp'; sk.buffTurns = 2; sk.cd = 2;
        sk.fx = 'wind'; sk.vfx = 'wind';
        sk.desc = '질풍의 힘을 실어 아군 1명(공격력이 가장 높은 아군)을 즉시 한 번 더 행동하게 하고 공격력을 높인다 (2턴). 재사용 2턴.';
        if (k.desc) k.desc[1] = sk.desc;
        P0.applied.push('카구라:영매·질풍 재행동');
      }

      /* 오오텐구 「강철의 깃」 — 설명은 전체 2회 피해인데 kind가 buff로 남아 피해가 없던 것을 dmg로 교정 */
      const t = CHARS.tenmaru;
      if (t && t.kit && t.kit.skill) { t.kit.skill.kind = 'dmg'; t.kit.skill.target = 'all'; t.kit.skill.hits = 2; t.kit.skill.mult = 0.55; t.kit.skill.status = 'silence'; t.kit.skill.statusChance = 0.45; t.kit.skill.buff = null; P0.applied.push('오오텐구:강철의깃 dmg'); }

      /* 도깨비 — 필살을 근접 충격파로 (부적 투척 아님) + 도발 인장 */
      const oni = CHARS.oni;
      if (oni && oni.kit && oni.kit.ult) {
        oni.kit.ult.vfx = 'slash'; oni.kit.ult.fx = 'pillar'; oni.kit.ult.name = '도깨비 방망이';
        oni.kit.ult.desc = '큰 방망이로 적 전체를 후려쳐 110%의 피해를 주고 35% 확률로 기절시킨다. 2턴간 도발 상태가 되어 적의 공격을 자기에게 끌어모은다.';
        if (oni.desc) oni.desc[2] = oni.kit.ult.desc;
      }

      /* 스킬 vfx 정리 (투사체 여부는 performAction의 PROJ 목록 기준) */
      try { CHARS.akatsuki.kit.skill.fx = 'dark'; CHARS.akatsuki.kit.skill.vfx = 'dark'; } catch (e) { }
    } catch (e) { console.warn('v22 data patch', e); }
  }

  /* 새 상태: 도발 */
  try {
    if (typeof STATUS !== 'undefined' && !STATUS.taunt) STATUS.taunt = { name: '도발', short: '도발', kind: 'good' };
  } catch (e) { }

  /* =================================================================
     3. 새 스킬 kind 표시 — 태그·상세 설명·문장(엠블럼)
     ================================================================= */
  try {
    const _v22SkillTags = skillTags;
    skillTags = function (sk) {
      const t = _v22SkillTags(sk) || [];
      try {
        if (sk && sk.kind === 'dokko') { t.unshift('도깨비불 공급'); t.push('생명 소모'); }
        if (sk && sk.kind === 'gauge') t.unshift('행동게이지 +' + Math.round((sk.gaugePct || 0.3) * 100) + '%');
        if (sk && sk.kind === 'react') t.unshift('즉시 재행동');
        if (sk && sk.kind === 'passive') t.unshift('패시브');
      } catch (e) { }
      return t;
    };
    const _v22SkillDetail = skillDetailLines;
    skillDetailLines = function (sk) {
      const L = _v22SkillDetail(sk) || [];
      try {
        if (sk && sk.kind === 'dokko') {
          L.push('자신 최대 생명 ' + Math.round((sk.hpPct || 0.2) * 100) + '% 희생 → 도깨비불 +' + (sk.gain || 2) + ' (각성 +' + ((sk.gain || 2) + 1) + ')');
          L.push('도깨비불 소모 0');
        } else if (sk && sk.kind === 'gauge') {
          L.push('아군 전체 행동게이지 +' + Math.round((sk.gaugePct || 0.3) * 100) + '% · 공격력 증가 +32% · 2턴');
          L.push('도깨비불 소모 ' + (sk.cost || 2));
        } else if (sk && sk.kind === 'react') {
          L.push('아군 1명 즉시 재행동 1회 · 공격력 증가 +32% · 2턴');
          L.push('도깨비불 0' + (sk.cd ? ' · 재사용 대기 ' + sk.cd + '턴' : ''));
        } else if (sk && sk.kind === 'passive') {
          L.push('전투 시작 시 도깨비불 +' + (sk.gain || 2) + ' (각성 +' + ((sk.gain || 2) + 1) + ')');
          L.push('자동 발동 · 패시브');
        }
      } catch (e) { }
      return L;
    };
  } catch (e) { console.warn('v22 skill text hook', e); }

  try {
    const _v22Emblem = skillEmblemSvg;
    skillEmblemSvg = function (charId, key, sk) {
      try {
        if (charId === 'zashiki') {
          if (key === 'basic') return `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8c7 9 13 13 13 22a13 13 0 0 1-26 0c0-5 2.5-8.5 6.5-12.5 0 4 1.4 6.2 3 7.3-1.2-6.4 1-12.4 3.5-16.8z" fill="rgba(110,220,255,.3)" stroke="#8fe6ff" stroke-width="2.6" stroke-linejoin="round"/><path d="M32 30c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z" fill="#eaffff" stroke="#bff3ff" stroke-width="1.6"/></svg>`;
          if (key === 'skill') return `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8c7 9 13 13 13 22a13 13 0 0 1-26 0c0-5 2.5-8.5 6.5-12.5 0 4 1.4 6.2 3 7.3-1.2-6.4 1-12.4 3.5-16.8z" fill="rgba(110,220,255,.34)" stroke="#8fe6ff" stroke-width="2.6" stroke-linejoin="round"/><path d="M18 54c6-3 12-3 14-3s8 0 14 3" fill="none" stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round"/><path d="M32 26v14M25 33h14" stroke="#eaffff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
        }
        if (charId === 'yama' && key === 'skill') return `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="none" stroke="#ffd98a" stroke-width="2.6"/><circle cx="32" cy="32" r="12" fill="none" stroke="#ffe9bd" stroke-width="2" stroke-dasharray="4 4"/><path d="M22 36l10-10 10 10M22 26l10-10 10 10" fill="none" stroke="#fff1cf" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        if (charId === 'kagura' && key === 'skill') return `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true"><path d="M12 34c8-14 22-16 30-6 4 5 4 12 0 16" fill="none" stroke="#9ff0d0" stroke-width="2.8" stroke-linecap="round"/><path d="M44 22l8 6-9 5" fill="none" stroke="#c4ffe4" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 44c8 6 18 6 26 0" fill="none" stroke="#7fe8bc" stroke-width="2.4" stroke-linecap="round"/></svg>`;
      } catch (e) { }
      return _v22Emblem(charId, key, sk);
    };
  } catch (e) { console.warn('v22 emblem hook', e); }

  /* 패시브 스킬은 메달·사용 불가 */
  try {
    const _v22SkillBlocked = skillBlocked;
    skillBlocked = function (u, sk) {
      if (sk && sk.passive) return true;
      return _v22SkillBlocked(u, sk);
    };
  } catch (e) { console.warn('v22 skillBlocked hook', e); }

  /* =================================================================
     4. P0 전투 메커니즘 — 좌부동자(불 엔진) · 산토끼(게이지) · 카구라(재행동) · 설녀(얼음 갑옷)
        · 고획조(협공) · 자목동자(화풀이) · 도깨비(도발) · 결계 돌파 무손실
     ================================================================= */
  /* ---- 4.1 startBattle: 좌부동자 기선(복운번영) · 도발 초기화 · 카메라 리셋 ---- */
  try {
    const _v22StartBattle = startBattle;
    startBattle = function (ch, st, opts) {
      const r = _v22StartBattle(ch, st, opts);
      try {
        if (B) {
          B._v22 = { breach: false, refunded: false };
          /* 결계 돌파 여부 기록 */
          try { B._v22.kind = (window.V17 && V17.stageKind) ? V17.stageKind(st) : ''; } catch (e) { B._v22.kind = ''; }
          B._v22.breach = (B._v22.kind === 'breach');
          /* ① 좌부동자 「복운번영」 — 기선: 전투 시작 시 도깨비불 +2 (각성 +3) */
          const z = (B.allies || []).find(a => a && a.charId === 'zashiki' && !a.dead);
          if (z && B.ready) {
            const aw = isAwakened('zashiki'); const gain = aw ? 3 : 2;
            const b0 = B.dokko; B.dokko = Math.min(8, B.dokko + gain);
            const got = B.dokko - b0;
            try { renderDokko(); } catch (e) { }
            try { popText(z, '복운번영 · 도깨비불 +' + got, 'soul'); } catch (e) { }
            window.__v22ZashikiPassive = { gain: got, aw: aw, dokko: B.dokko, at: Date.now() };
            logEv({ ev: 'zashikiPassive', gain: got, aw: aw });
          }
          window.__v22StageInfo = { id: st && st.id, kind: B._v22.kind, breach: B._v22.breach, cost: st && st.cost };
        }
      } catch (e) { console.warn('v22 startBattle', e); }
      return r;
    };
  } catch (e) { console.warn('v22 startBattle hook', e); }

  /* ---- 4.2 결계 돌파 실패 무손실 — 패배 시 소모 초밥 환급 (훈장·티켓 부당 차감 없음) ---- */
  try {
    const _v22EndBattle = endBattle;
    endBattle = function (outcome) {
      try {
        if (outcome !== 'win' && B && B.st && B.st._breach !== false) {
          let kind = ''; try { kind = (window.V17 && V17.stageKind) ? V17.stageKind(B.st) : ''; } catch (e) { }
          if (kind === 'breach' && !B.st._v22Refunded) {
            const cost = B.st.cost || 5;
            const s0 = state.sushi;
            state.sushi = Math.min(state.sushiMax || 100, state.sushi + cost);
            B.st._v22Refunded = true;
            window.__v22BreachRefund = { cost: cost, before: s0, after: state.sushi, at: Date.now(), medals: state.medals };
            logEv({ ev: 'breachRefund', cost: cost });
            try { updateRes(); saveNow(); } catch (e) { }
            try { toast('결계 돌파 실패 — 잃은 것은 없다. 초밥 ' + cost + '을 돌려받았다.'); } catch (e) { }
          }
        }
      } catch (e) { console.warn('v22 breach refund', e); }
      return _v22EndBattle(outcome);
    };
  } catch (e) { console.warn('v22 endBattle hook', e); }

  /* ---- 4.3 endTurn — 즉시 재행동(자신 대상) · 설녀 「얼음 갑옷」 패시브 ---- */
  try {
    const _v22EndTurn = endTurn;
    endTurn = function (u) {
      const r = _v22EndTurn(u);
      try {
        if (!B || !u) return r;
        /* 카구라 영매·질풍 — 대상이 자신이면 gauge 리셋 뒤 100으로 */
        if (B._v22SelfReact && B._v22SelfReact === u.uid) { u.gauge = 100; B._v22SelfReact = null; try { renderTurnOrder(); } catch (e) { } }
        /* 설녀 「얼음 갑옷」 — 턴 종료 시 자신 + 치명타가 가장 높은 아군 2명에게 빙갑 방패 (최대 생명 6% · 각성 12%) 1턴 */
        if (u.side === 'ally' && u.charId === 'yukino' && !u.dead && !B.over) {
          const aw = isAwakened('yukino'); const pct = aw ? 0.12 : 0.06;
          const mates = aliveOf('ally').slice().sort((a, b) => ((b.crit || 0) - (a.crit || 0)) || ((b.atk || 0) - (a.atk || 0)));
          const picks = [u].concat(mates.filter(x => x !== u).slice(0, 2)).filter(Boolean);
          picks.forEach(t => {
            if (t.dead) return;
            const amt = Math.max(1, Math.round(t.maxHp * pct));
            const cur = ((t.statuses.find(s => s.type === 'shield') || {}).val || 0);
            if (amt >= cur) { addStatus(t, 'shield', 1, amt); }
            try { popText(t, '얼음 갑옷 · 보호막 ' + fmt(amt), 'soul'); } catch (e) { }
          });
          window.__v22LastIceArmor = { by: 'yukino', aw: aw, pct: pct, targets: picks.map(x => x.uid), at: Date.now() };
          logEv({ ev: 'iceArmor', aw: aw, targets: picks.length });
          try { refreshAllUnits(); } catch (e) { }
        }
      } catch (e) { console.warn('v22 endTurn', e); }
      return r;
    };
  } catch (e) { console.warn('v22 endTurn hook', e); }

  /* ---- 4.4 적 대상 선택: 도발 상태의 아군 우선 ---- */
  try {
    const _v22PickTarget = pickTargetForAI;
    pickTargetForAI = function (u, sk) {
      try {
        if (u && u.side === 'enemy' && sk && (sk.kind === 'dmg') && !sk.target || (u && u.side === 'enemy' && sk && sk.kind === 'dmg' && sk.target !== 'all')) {
          const taunt = aliveOf('ally').find(a => !a.dead && hasStatus(a, 'taunt'));
          if (taunt) return taunt;
        }
      } catch (e) { }
      return _v22PickTarget(u, sk);
    };
  } catch (e) { console.warn('v22 pickTarget hook', e); }

  /* ---- 4.5 allyAI — 새 kind(도깨비불·게이지·재행동) 판단 ---- */
  try {
    const _v22AllyAI = allyAI;
    allyAI = function (u) {
      try {
        const k = u.kit; if (!k) return _v22AllyAI(u);
        if (hasStatus(u, 'silence')) return k.basic;
        /* 좌부동자: 도깨비불이 마르면 전화위복으로 불을 댄다 */
        if (u.charId === 'zashiki') {
          const sk = k.skill;
          if (sk && sk.kind === 'dokko' && !skillBlocked(u, sk) && B.dokko <= 4 && (u.hp / u.maxHp) > 0.45) return sk;
          return k.basic;
        }
        /* 산토끼: 아군 게이지가 덜 찬 자가 있으면 토끼춤 */
        if (u.charId === 'yama') {
          const sk = k.skill;
          if (sk && sk.kind === 'gauge' && !skillBlocked(u, sk)) {
            const low = aliveOf('ally').filter(a => (a.gauge || 0) < 72 && !(a === u && false));
            if (low.length >= 2) return sk;
          }
        }
        /* 카구라: 질풍 — 아군 중 게이지가 많이 남은(빠른 재행동 가치) 1명이 있으면 사용 */
        if (u.charId === 'kagura') {
          const sk = k.skill, sh = k.skill2, ult = k.ult;
          const ok = s => s && !skillBlocked(u, s);
          if (ok(sk)) {
            const mates = aliveOf('ally').filter(a => a !== u && !hasStatus(a, 'stun') && !hasStatus(a, 'freeze'));
            const best = mates.slice().sort((a, b) => (b.atk || 0) - (a.atk || 0))[0];
            if (best && (best.gauge || 0) < 60) return sk;
          }
          if (ok(sh) && aliveOf('ally').filter(a => !hasStatus(a, 'shield') && a.shield <= 0).length >= 2) return sh;
          if (ok(ult)) return ult;
          return k.basic;
        }
      } catch (e) { console.warn('v22 allyAI', e); }
      return _v22AllyAI(u);
    };
  } catch (e) { console.warn('v22 allyAI hook', e); }

  /* ---- 4.6 performAction 래퍼 — 커스텀 kind(도깨비불·게이지·재행동) 처리 ---- */
  const CUR = { u: null, sk: null, key: null, target: null };
  function keyOf(u, sk) {
    try {
      if (sk && sk.key) return sk.key;
      if (u && u.kit) { if (sk === u.kit.basic) return 'basic'; if (sk === u.kit.skill) return 'skill'; if (sk === u.kit.skill2) return 'skill2'; if (sk === u.kit.ult) return 'ult'; }
    } catch (e) { }
    return 'basic';
  }
  function showCutinSafe(u, sk, isUlt) { try { showCutin(u, sk, isUlt); } catch (e) { } }

  async function v22CustomAction(u, sk, key, target) {
    if (!B || B.over || !u || u.dead) return;
    const isAlly = u.side === 'ally';
    if (sk.cost && isAlly) { B.dokko = Math.max(0, B.dokko - sk.cost); try { renderDokko(); } catch (e) { } }
    if (isAlly && sk.cd && u.cds) { u.cds[key] = sk.cd; u.cdFresh = key; if (B.actionOwner === u) { try { renderActionButtons(u, false); } catch (e) { } } }
    if (isAlly) {
      try {
        const vsrc = (SKILL_VOICE[u.charId] && SKILL_VOICE[u.charId][key]) || (key === 'ult' && CHARS[u.charId] ? CHARS[u.charId].voice : null);
        if (vsrc) playVoice(vsrc, { duck: true, fade: 240, hold: 3400 });
      } catch (e) { }
    }
    try { u.el.classList.add('acting'); } catch (e) { }
    const A3 = (window.Battle3D && Battle3D.actorOf(u)) ? Battle3D : null;
    if (isAlly && key !== 'basic') showCutinSafe(u, sk, key === 'ult');
    try { Object.assign(CUR, { u: u, sk: sk, key: key, target: target || null }); } catch (e) { }
    const kind = sk.kind;
    try {
      if (kind === 'dokko') {
        try { if (A3) A3.cast(u, 'star'); } catch (e) { }
        V22FX.charge(() => V22FX.tpos(u), '#7fe4ff', 210 / SPD(), 30);
        V22FX.camFocus(u, u, { zoom: 0.07, hold: 560 });
        await sl(230);
        /* 자신의 생명을 태운다 */
        const hpc = Math.max(1, Math.round(u.maxHp * (sk.hpPct || 0.2)));
        const before = u.hp;
        u.hp = Math.max(1, u.hp - hpc);
        const lost = before - u.hp;
        try { popText(u, '생명 -' + fmt(lost), 'dot'); } catch (e) { }
        try { refreshUnit(u); } catch (e) { }
        /* 푸른 영불 폭발 */
        V22FX.ring(() => V22FX.tpos(u), { color: '#66dcff', color2: '#eaffff', r0: 14, r1: 156, life: 640, lw: 6, rings: 3 });
        V22FX.flash(() => V22FX.tpos(u), '#66dcff', 96, 360);
        V22FX.sparks(() => V22FX.tpos(u), { colors: ['#bff3ff', '#66dcff', '#eaffff'], n: 22, shape: 'ember', g: -0.05, sp: 5.4 });
        const gainMax = (sk.gain || 2) + (isAwakened(u.charId) ? 1 : 0);
        const b0 = B.dokko; B.dokko = Math.min(8, B.dokko + gainMax); const got = B.dokko - b0;
        try { renderDokko(); } catch (e) { }
        try { popText(u, '도깨비불 +' + got, 'buff'); } catch (e) { }
        window.__v22LastDokkoSkill = { by: u.charId, hpLost: lost, gain: got, aw: isAwakened(u.charId), dokko: B.dokko, at: Date.now() };
        logEv({ ev: 'dokkoSkill', gain: got, hpLost: lost });
        /* 영불 공급 파동 — 아군 전원에게 푸른 불꽃이 번진다 */
        await sl(130);
        aliveOf('ally').forEach((a, i) => {
          V22FX.later(i * 66, () => {
            V22FX.ring(() => V22FX.tpos(a), { color: '#66dcff', color2: '#dffaff', r0: 10, r1: 86, life: 540, lw: 4 });
            V22FX.sparks(() => V22FX.tpos(a), { colors: ['#bff3ff', '#66dcff'], n: 9, shape: 'ember', g: -0.05, sp: 3.4 });
          });
        });
        if (A3) { try { await A3.retreat(u); } catch (e) { } }
        try { u.el.classList.remove('acting'); } catch (e) { }
        await sl(460);
        return;
      }
      if (kind === 'gauge') {
        /* 산토끼 「토끼춤」 — 아군 전체 행동게이지 +30% (+공격력 증가 2턴) */
        try { if (A3) A3.cast(u, 'star'); } catch (e) { }
        V22FX.charge(() => V22FX.tpos(u), '#ffd98a', 200 / SPD(), 28);
        V22FX.camFocus(u, u, { zoom: 0.05, hold: 420 });
        await sl(210);
        const gainPct = sk.gaugePct || 0.30;
        V22FX.ring(() => V22FX.tpos(u), { color: '#ffd98a', color2: '#fff4d0', r0: 16, r1: 176, life: 720, lw: 7, rings: 3 });
        V22FX.chevrons(() => V22FX.tpos(u), { color: '#ffd98a', n: 5 });
        V22FX.sparks(() => V22FX.tpos(u), { colors: ['#ffe9a8', '#ffd98a', '#ffffff'], n: 16, shape: 'petal', g: 0.04, sp: 4.6 });
        await sl(150);
        const before = {};
        aliveOf('ally').forEach((a, i) => {
          const g0 = a.gauge || 0;
          a.gauge = Math.min(100, g0 + gainPct * 100);
          before[a.uid] = { g0: +g0.toFixed(1), g1: +a.gauge.toFixed(1), name: a.name };
          if (sk.buff) { try { addStatus(a, sk.buff, sk.buffTurns || 2); } catch (e) { } }
          V22FX.later(70 * i, () => {
            V22FX.ring(() => V22FX.tpos(a), { color: '#ffd98a', color2: '#fff6d8', r0: 12, r1: 92, life: 560, lw: 5 });
            V22FX.chevrons(() => V22FX.tpos(a), { color: '#ffd98a', n: 4 });
            V22FX.sparks(() => V22FX.tpos(a), { colors: ['#ffe9a8', '#ffd98a'], n: 8, shape: 'petal', g: 0.04, sp: 3.4 });
          });
          try { popText(a, '행동게이지 +' + Math.round(gainPct * 100) + '%', 'buff'); } catch (e) { }
        });
        window.__v22LastGaugeSkill = { by: u.charId, gainPct: gainPct, units: before, at: Date.now() };
        logEv({ ev: 'gaugeSkill', gainPct: gainPct, n: Object.keys(before).length });
        try { renderTurnOrder(); } catch (e) { }
        await sl(520);
        if (A3) { try { await A3.retreat(u); } catch (e) { } }
        try { u.el.classList.remove('acting'); } catch (e) { }
        await sl(140);
        return;
      }
      if (kind === 'react') {
        /* 카구라 「영매·질풍」 — 아군 1명 즉시 재행동 1회 (+공격력 증가) */
        try { if (A3) A3.cast(u, 'wind'); } catch (e) { }
        V22FX.charge(() => V22FX.tpos(u), '#a8f0d0', 200 / SPD(), 28);
        V22FX.camFocus(u, u, { zoom: 0.05, hold: 520 });
        await sl(230);
        let cands = aliveOf('ally').filter(a => a !== u && !hasStatus(a, 'stun') && !hasStatus(a, 'freeze'));
        cands.sort((a, b) => (b.atk || 0) - (a.atk || 0));
        const t = cands[0] || u;
        if (sk.buff) { try { addStatus(t, sk.buff, sk.buffTurns || 2); } catch (e) { } }
        if (t === u) B._v22SelfReact = u.uid; else t.gauge = 100;
        window.__v22LastReact = { by: u.charId, target: t.uid, targetChar: t.charId || null, targetName: t.name, self: t === u, gauge: t.gauge, at: Date.now() };
        logEv({ ev: 'react', target: t.uid, self: t === u });
        V22FX.ring(() => V22FX.tpos(t), { color: '#9ff0d0', color2: '#ffffff', r0: 14, r1: 128, life: 660, lw: 6, rings: 3 });
        V22FX.vortex(() => V22FX.tpos(t), { color: '#9ff0d0', r: 84, life: 760, n: 12 });
        V22FX.chevrons(() => V22FX.tpos(t), { color: '#a8f0d0', n: 5 });
        V22FX.sparks(() => V22FX.tpos(t), { colors: ['#c4ffe4', '#7fe8bc', '#ffffff'], n: 14, shape: 'petal', g: 0.03, sp: 4.4 });
        try { popText(t, '즉시 재행동!', 'buff'); } catch (e) { }
        try { renderTurnOrder(); } catch (e) { }
        await sl(520);
        if (A3) { try { await A3.retreat(u); } catch (e) { } }
        try { u.el.classList.remove('acting'); } catch (e) { }
        await sl(140);
        return;
      }
      if (kind === 'taunt') {
        /* 적도깨비 「도발」 / 「분노」 — 도발(적의 공격을 끌어모음) + 분노(공격력 증가), 필살은 적 전체 충격파 피해까지 */
        try { if (A3) A3.cast(u, 'star'); } catch (e) { }
        V22FX.charge(() => V22FX.tpos(u), '#ff6a4a', 200 / SPD(), 30);
        V22FX.camFocus(u, u, { zoom: 0.06, hold: 520 });
        await sl(220);
        V22FX.ring(() => V22FX.tpos(u), { color: '#ff5a3a', color2: '#ffd0a0', r0: 16, r1: 172, life: 680, lw: 7, rings: 3 });
        V22FX.sealStamp(() => V22FX.tpos(u), '挑', '#ff4a3a', 84, 60);
        V22FX.sparks(() => V22FX.tpos(u), { colors: ['#ff7a4a', '#ffc070', '#ffe6c0'], n: 18, sp: 5.6 });
        try { addStatus(u, 'taunt', key === 'ult' ? 3 : 2); addStatus(u, 'atkUp', key === 'ult' ? 3 : 2); } catch (e) { }
        try { popText(u, '분노!', 'buff'); } catch (e) { }
        const mult = sk.dmgMult || 0;
        const hitLog = [];
        if (mult > 0) {
          await sl(120);
          const foes = aliveOf('enemy').filter(e => !e.dead);
          for (const e of foes) {
            try {
              const res = calcDamage(u, e, { mult: mult, hits: 1, kind: 'dmg' });
              const ap = applyDamage(e, res.dmg);
              hitLog.push({ uid: e.uid, dmg: ap.loss, crit: !!res.crit });
              popText(e, res.crit ? ('✦ ' + ap.loss) : ('' + ap.loss), res.crit ? 'crit' : '');
              V22FX.ring(() => V22FX.tpos(e), { color: '#ff5a3a', color2: '#ffd0a0', r0: 14, r1: 152, life: 560, lw: 6, rings: 2 });
              V22FX.sparks(() => V22FX.tpos(e), { colors: ['#ff7a4a', '#ffc070', '#ffe6c0'], n: 12, sp: 5 });
              refreshUnit(e); onUnitDamaged(e);
              if (e.hp <= 0 && !e.dead) startKO(e);
              if (sk.stunChance && Math.random() < sk.stunChance) tryStatus(u, e, 'stun', 1, 1);
              refreshUnit(e);
            } catch (er) { console.warn('v22 taunt hit', er); }
          }
        }
        window.__v22LastTaunt = { by: u.charId, key: key, taunt: hasStatus(u, 'taunt'), atkUp: hasStatus(u, 'atkUp'), dmgMult: mult, hits: hitLog, at: Date.now() };
        logEv({ ev: 'taunt', key: key, hits: hitLog.length });
        try { renderTurnOrder(); } catch (e) { }
        await sl(480);
        if (A3) { try { await A3.retreat(u); } catch (e) { } }
        try { u.el.classList.remove('acting'); } catch (e) { }
        await sl(140);
        return;
      }
    } catch (e) { console.warn('v22 custom action', e); }
    finally { try { CUR.u = null; CUR.sk = null; CUR.key = null; CUR.target = null; } catch (e) { } }
    try { u.el.classList.remove('acting'); } catch (e) { }
  }

  try {
    const _v22PerformAction = performAction;
    performAction = async function (u, sk, target) {
      try {
        if (sk && (sk.kind === 'dokko' || sk.kind === 'gauge' || sk.kind === 'react' || sk.kind === 'taunt')) {
          const key = keyOf(u, sk);
          return await v22CustomAction(u, sk, key, target);
        }
      } catch (e) { console.warn('v22 performAction custom', e); }
      const prev = { u: CUR.u, sk: CUR.sk, key: CUR.key, target: CUR.target };
      try { V22FX.lastShot = null; } catch (e) { }
      const key = keyOf(u, sk);
      Object.assign(CUR, { u: u, sk: sk, key: key, target: target || null });
      try {
        const r = await _v22PerformAction(u, sk, target);
        return r;
      } finally {
        Object.assign(CUR, prev);
      }
    };
  } catch (e) { console.warn('v22 performAction hook', e); }

  /* =================================================================
     5. v22.css 로딩된 상태에서만 쓰는 공용 UI 조각 (곡옥·각성·도감 두루마리·로딩·준비 말풍선)
     ================================================================= */
  function magatamaHtml(aw) {
    const n = aw ? 4 : 3;
    let h = `<span class="v22-mag ${aw ? 'aw' : 'nm'}" aria-hidden="true">`;
    for (let i = 0; i < n; i++) h += '<i></i>';
    return h + '</span>';
  }
  function cidOfImg(img) {
    try {
      const src = (img.getAttribute('src') || '').split('?')[0];
      const id = Object.keys(CHARS).find(k => CHARS[k] && CHARS[k].img === src);
      return id || null;
    } catch (e) { return null; }
  }

  /* ---- 5.1 각성 표식 (금/주황 일반 vs 보라 각성 + 곡옥) — DOM 공용 ---- */
  function v22MarkEl(el, aw, small) {
    if (!el) return;
    el.classList.toggle('v22-aw', !!aw); el.classList.toggle('v22-nm', !aw);
    if (el.querySelector('.v22-mag')) return;
    const wrap = document.createElement('span'); wrap.className = 'v22-magwrap' + (small ? ' sm' : '');
    wrap.innerHTML = magatamaHtml(aw);
    el.appendChild(wrap);
  }
  function v22DecorateAwaken() {
    try {
      const body = $('#panelBody'); if (!body) return;
      /* 식신록 좌측 목록 */
      body.querySelectorAll('.rs-item[data-rs]').forEach(el => v22MarkEl(el, isAwakened(el.dataset.rs), true));
      /* 식신록 중앙 전신 · 어혼 원형 초상 */
      let sel = null; try { sel = (window.__getRoster && window.__getRoster().sel) || null; } catch (e) { }
      body.querySelectorAll('.rs-art, .ss-portrait').forEach(el => { if (sel) v22MarkEl(el, isAwakened(sel), false); });
      /* 도감 카드 */
      body.querySelectorAll('.ch-card[data-cid]').forEach(el => v22MarkEl(el, isAwakened(el.dataset.cid), true));
      /* 도감 상세 */
      body.querySelectorAll('.cd-d-art').forEach(el => { const b = body.querySelector('.cd-d-top b'); const cid = b ? Object.keys(CHARS).find(k => CHARS[k] && CHARS[k].name === b.textContent.trim()) : null; if (cid) v22MarkEl(el, isAwakened(cid), false); });
      /* 각성 패널 */
      body.querySelectorAll('.aw-art').forEach(el => { const cid = (typeof rosterSel !== 'undefined') ? rosterSel : null; if (cid) v22MarkEl(el, isAwakened(cid), false); });
    } catch (e) { console.warn('v22 decorate awaken', e); }
  }

  /* ---- 5.2 도감 등급별 두루마리 배너 (흑백 수묵 실루엣 → 보유 시 선명한 컬러 점등) ---- */
  const CODEX_SCROLL = [
    { g: 'SSR', label: 'SSR', sub: '전설의 대요괴' },
    { g: 'SR', label: 'SR', sub: '빼어난 요괴' },
    { g: 'R', label: 'R', sub: '익숙한 요괴' },
    { g: 'N', label: 'N', sub: '작은 요괴' }
  ];
  function v22DecorateCodex() {
    try {
      if (typeof panelTab === 'undefined' || panelTab !== 'codex') return;
      const body = $('#panelBody'); if (!body) return;
      const wrap = body.querySelector('.cd-grid-wrap'); if (!wrap) return;
      body.querySelectorAll('.v22-scrolls').forEach(e => e.remove());
      const roster = (window.V14_ROSTER || []).filter(id => CHARS[id] && CHARS[id].role !== '백귀술사');
      const box = document.createElement('div'); box.className = 'v22-scrolls';
      box.setAttribute('role', 'tablist'); box.setAttribute('aria-label', '등급별 두루마리');
      let html = '<div class="v22-scrolls-h"><b>도담록 두루마리</b><small>미보유 식신은 수묵 실루엣 · 인연을 맺으면 선명한 컬러로 점등</small></div><div class="v22-scroll-row">';
      CODEX_SCROLL.forEach(sc => {
        const ids = roster.filter(id => CHARS[id].rarity === sc.g);
        const have = ids.filter(id => state.chars[id]).length;
        const lit = ids.length > 0 && have >= ids.length;
        const on = (typeof codexFilter !== 'undefined') && (codexFilter === sc.g);
        html += `<button class="v22-scroll r-${sc.g}${have ? ' has' : ''}${lit ? ' lit' : ''}${on ? ' on' : ''}" data-v22scroll="${sc.g}" type="button" style="--rc:${rarColor(sc.g)}">
          <i class="sc-rod top"></i>
          <span class="sc-paper"><em>${sc.label}</em><b>${have} / ${ids.length}</b><small>${lit ? '점등 완성' : (have ? '점등 ' + have + '종' : '수묵 속에 잠듦')}</small></span>
          <i class="sc-rod bot"></i>
          <span class="sc-tassel"></span>
        </button>`;
      });
      html += '</div>';
      box.innerHTML = html;
      wrap.insertBefore(box, wrap.firstChild);
      box.querySelectorAll('[data-v22scroll]').forEach(b => b.addEventListener('click', () => {
        try { SFX.click(); } catch (e) { }
        const g = b.dataset.v22scroll;
        const f = body.querySelector('[data-cdf="' + g + '"]'); if (f) f.click();
      }));
      /* 등급 섹션/카드: 보유 = 컬러 점등, 미보유 = 흑백 수묵 실루엣 */
      wrap.querySelectorAll('.cd-sec').forEach(sec => {
        const m = /(?:^|\s)r-(SSR|SR|R|N)(?:\s|$)/.exec(sec.className || '');
        const cards = Array.from(sec.querySelectorAll('.ch-card[data-cid]'));
        cards.forEach(c => {
          const owned = !!state.chars[c.dataset.cid];
          c.classList.toggle('lit', owned); c.classList.toggle('ink', !owned);
        });
        if (m) {
          const owned = cards.filter(c => c.classList.contains('lit')).length;
          sec.classList.toggle('v22-lit', owned > 0); sec.classList.toggle('v22-ink', owned === 0);
          sec.dataset.v22Owned = String(owned); sec.dataset.v22Total = String(cards.length);
        }
      });
      /* 음양사 섹션은 항상 컬러(보유 시) */
      wrap.querySelectorAll('.cd-sec.onm .ch-card[data-cid]').forEach(c => { const owned = !!state.chars[c.dataset.cid]; c.classList.toggle('lit', owned); c.classList.toggle('ink', !owned); });
    } catch (e) { console.warn('v22 codex decorate', e); }
  }

  /* ---- 5.3 전투 메달 — 각성 강화 스킬 표시 + 곡옥 ---- */
  function v22DecorateBattleHud() {
    try {
      const acts = $('#btActions'); if (!acts) return;
      const owner = (typeof B !== 'undefined' && B) ? B.actionOwner : null;
      const aw = !!(owner && owner.side === 'ally' && isAwakened(owner.charId));
      acts.classList.toggle('v22-aw', aw); acts.classList.toggle('v22-nm', !!owner && owner.side === 'ally' && !aw);
      let tag = acts.querySelector('.v22-awtag');
      if (aw) {
        if (!tag) { tag = document.createElement('span'); tag.className = 'v22-awtag'; acts.appendChild(tag); }
        tag.innerHTML = '<b>覺</b> 각성 강화 스킬';
        acts.dataset.v22Awaken = '1';
      } else { if (tag) tag.remove(); acts.dataset.v22Awaken = '0'; }
    } catch (e) { }
  }
  try {
    const _v22SetActionOwner = setActionOwner;
    setActionOwner = function (u, live) { const r = _v22SetActionOwner(u, live); try { v22DecorateBattleHud(); } catch (e) { } return r; };
  } catch (e) { console.warn('v22 setActionOwner hook', e); }

  /* ---- 5.4 스킬 팁: 각성 강화 표시 ---- */
  try {
    const _v22ShowTip = showSkillTip;
    showSkillTip = function (u, key, sk, pinned) {
      _v22ShowTip(u, key, sk, pinned);
      try {
        const tip = $('#btTip'); if (!tip || !tip.classList.contains('show') || !u || u.side !== 'ally') return;
        if (!isAwakened(u.charId)) return;
        const note = document.createElement('div'); note.className = 'tip-line v22-tip-aw';
        const extra = { zashiki: '도깨비불 공급 +1', yama: '토끼춤 — 각성하여 얻은 춤', yukino: '얼음 갑옷 — 최대 생명 12% 방패', akatsuki: '화풀이 — 잉여 피해 100% 전이' }[u.charId] || '각성의 힘으로 강화됨';
        note.innerHTML = '<b>覺 각성</b> ' + extra;
        tip.appendChild(note);
      } catch (e) { }
    };
  } catch (e) { console.warn('v22 tip hook', e); }

  /* =================================================================
     6. 전투 진입 로딩 — 한지·먹빛 전환 + 회전하는 음양진 + 로딩 바 + 짧은 설화 팁
     ================================================================= */
  const LOADING = {
    active: false, tip: '', startedAt: 0, count: 0, dur: 860, hideAt: 0, lastEndAt: 0,
    tips: [
      '달빛이 드는 밤, 백귀는 부적의 첫 획을 따른다.',
      '식신은 도깨비불로 요술을 편다. 불은 아군의 턴이 돌 때마다 차오른다.',
      '어혼은 같은 이름을 둘 모으면 2세트, 넷 모으면 4세트의 힘을 깨운다.',
      '각성한 식신은 잠재력을 뚫고 새로운 빛과 강화된 요술을 얻는다.',
      '결계 돌파에서 패해도 잃는 것은 없다. 다시 부적을 들면 그만이다.',
      '전투 화면을 좌우로 드래그하면 시선을 돌려 싸움터를 볼 수 있다.',
      '탐험의 문이 열리면, 문 뒤의 요괴가 먼저 기척을 보낸다.'
    ]
  };
  function v22LoadingEl() {
    const scr = $('#scr-battle'); if (!scr) return null;
    let el = document.getElementById('v22Loading');
    if (!el) {
      el = document.createElement('div'); el.id = 'v22Loading'; el.className = 'v22-loading hidden';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `
        <div class="v22l-paper"></div><div class="v22l-ink"></div>
        <div class="v22l-sigil" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,226,160,.85)" stroke-width="2.4"/>
            <circle cx="100" cy="100" r="80" fill="none" stroke="rgba(255,190,110,.5)" stroke-width="1.4" stroke-dasharray="6 7"/>
            <path d="M100 22 L121 79 L182 81 L133 119 L150 177 L100 143 L50 177 L67 119 L18 81 L79 79 Z" fill="none" stroke="#ffe2a0" stroke-width="2.4" stroke-linejoin="round"/>
            <circle cx="100" cy="100" r="30" fill="rgba(18,12,30,.55)" stroke="rgba(255,226,160,.7)" stroke-width="1.6"/>
            <path d="M100 70a15 15 0 0 1 0 30a15 15 0 0 0 0 30a30 30 0 0 0 0-60z" fill="#ffe2a0"/>
            <circle cx="100" cy="85" r="4.2" fill="#1a1226"/><circle cx="100" cy="115" r="4.2" fill="#ffe2a0"/>
          </svg>
        </div>
        <div class="v22l-title"><b>道談録</b><span>달빛의 뜰</span></div>
        <div class="v22l-bar"><i></i></div>
        <div class="v22l-tip"></div>`;
      scr.appendChild(el);
    }
    return el;
  }
  function v22ShowLoading(label) {
    const el = v22LoadingEl(); if (!el) return;
    LOADING.count++;
    LOADING.tip = LOADING.tips[(LOADING.count - 1) % LOADING.tips.length];
    LOADING.startedAt = nowMs(); LOADING.active = true;
    LOADING.hideAt = LOADING.startedAt + LOADING.dur + 340;
    const tip = el.querySelector('.v22l-tip'); if (tip) tip.textContent = '❖ ' + LOADING.tip;
    el.dataset.count = String(LOADING.count); el.dataset.label = label || '';
    el.classList.remove('hidden', 'done', 'show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(LOADING._t1); clearTimeout(LOADING._t2);
    LOADING._t1 = setTimeout(() => { el.classList.add('done'); }, LOADING.dur);
    LOADING._t2 = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('show'); LOADING.active = false; LOADING.lastEndAt = nowMs(); }, LOADING.dur + 340);
    logEv({ ev: 'loading', count: LOADING.count, label: label || '' });
  }
  try {
    const _v22ShowScreen = showScreen;
    showScreen = function (name) {
      const wasBattle = (curScreen === 'battle');
      const r = _v22ShowScreen(name);
      try {
        if (name === 'battle') {
          let label = '전투'; try { if (window.B && B.st) { const k = B._v22 ? B._v22.kind : ''; label = k === 'soul' ? '어혼 던전' : k === 'awaken' ? '각성 던전' : k === 'breach' ? '결계 돌파' : (B.st.boss ? '보스전' : '전투'); if (!k) label = (B.st.boss ? '보스전' : '전투'); } } catch (e) { }
          v22ShowLoading(label);
        } else if (wasBattle) {
          try { V22FX.clear(); } catch (e) { }
        }
      } catch (e) { console.warn('v22 loading', e); }
      return r;
    };
    if (window.MG) MG.showScreen = showScreen;
  } catch (e) { console.warn('v22 showScreen hook', e); }

  /* =================================================================
     7. 준비(READY) — 식신 교체 파문 + 11인 고유 출전 대사 말풍선 + 각성 곡옥
     ================================================================= */
  function v22ReadyRipple(x, y, def) {
    const el = $('#readyUI'); if (!el) return;
    const r = document.createElement('i'); r.className = 'v22-rd-ripple r-' + (def ? def.rarity : 'R');
    r.style.left = x + 'px'; r.style.top = y + 'px';
    r.innerHTML = '<b></b><b></b>';
    el.appendChild(r);
    setTimeout(() => { try { r.remove(); } catch (e) { } }, 820);
  }
  function v22ReadyLine(id, kind) {
    const line = ENTRY_LINES[id]; if (!line) return;
    const def = CHARS[id]; if (!def) return;
    const el = $('#readyUI'); if (!el) return;
    el.querySelectorAll('.v22-rd-bubble').forEach(b => b.remove());
    const pi = (state.party || []).indexOf(id);
    const slot = pi >= 0 ? RD_SLOTS[pi] : null;
    const b = document.createElement('div'); b.className = 'v22-rd-bubble r-' + def.rarity;
    b.innerHTML = `<span class="rb-tail"></span><img src="${def.img}" alt=""><span class="rb-tx"><b>${esc(def.name)}${isAwakened(id) ? ' <em>覺</em>' : ''}</b><small>${esc(line)}</small></span>`;
    const bx = slot ? clampN(slot.x + 18, 16, 1020) : 420;
    const by = slot ? Math.max(48, slot.y - 120) : 220;
    b.style.left = bx + 'px'; b.style.top = by + 'px';
    el.appendChild(b);
    requestAnimationFrame(() => { try { b.classList.add('show'); } catch (e) { } });
    clearTimeout(v22ReadyLine._t);
    v22ReadyLine._t = setTimeout(() => { try { b.classList.remove('show'); setTimeout(() => b.remove(), 360); } catch (e) { } }, 2300);
    window.__v22ReadyLine = { id: id, name: def.name, line: line, kind: kind || 'swap', at: Date.now(), x: Math.round(bx), y: Math.round(by) };
    logEv({ ev: 'readyLine', id: id, kind: kind });
    if (slot) v22ReadyRipple(slot.x, slot.y, def);
  }
  function v22ReadyDecorate(el) {
    try {
      el = el || $('#readyUI'); if (!el) return;
      el.querySelectorAll('.rd-card[data-rd]').forEach(c => v22MarkEl(c, isAwakened(c.dataset.rd), true));
      el.querySelectorAll('.rd-slot.blue[data-rslot]').forEach(sl => {
        const u = (typeof B !== 'undefined' && B) ? B.allies[+sl.dataset.rslot] : null;
        if (u) v22MarkEl(sl, isAwakened(u.charId), true);
      });
      el.querySelectorAll('.rd-slot.spec[data-rspec]').forEach((sl, i) => { const id = (state.spectators || [])[i]; if (id) v22MarkEl(sl, isAwakened(id), true); });
      /* 새 카드/자리 클릭 → 출전 대사 (v14 핸들러 뒤에 실행) */
      el.querySelectorAll('.rd-card[data-rd]').forEach(c => c.addEventListener('click', () => {
        const id = c.dataset.rd;
        setTimeout(() => { try { if ((state.party || []).includes(id)) v22ReadyLine(id, 'card'); } catch (e) { } }, 30);
      }));
    } catch (e) { console.warn('v22 ready decorate', e); }
  }
  try {
    const _v22RefreshReady = refreshReadyTeam;
    refreshReadyTeam = function (ch, st, begin) {
      const before = (state.party || []).slice();
      const r = _v22RefreshReady(ch, st, begin);
      try {
        const after = state.party || [];
        const added = after.filter(id => before.indexOf(id) < 0);
        const removed = before.filter(id => after.indexOf(id) < 0);
        if (added.length || removed.length || !window.__v22ReadySwap || (Date.now() - window.__v22ReadySwap.at > 900)) {
          window.__v22ReadySwap = { added: added, removed: removed, party: after.slice(), at: Date.now() };
        }
        if (added.length) v22ReadyLine(added[0], 'swap');
      } catch (e) { console.warn('v22 ready swap', e); }
      return r;
    };
    const RD_DIFF = { lastParty: null };
    try { const _v22ShowReady = showReady; showReady = function () { RD_DIFF.lastParty = null; return _v22ShowReady.apply(this, arguments); }; } catch (e) { }
    const _v22RenderReady = renderReadyUI;
    renderReadyUI = function (ch, st, begin) {
      const r = _v22RenderReady(ch, st, begin);
      try {
        const cur = (state.party || []).slice(); const prev = RD_DIFF.lastParty;
        if (prev) {
          const added = cur.filter(id => prev.indexOf(id) < 0), removed = prev.filter(id => cur.indexOf(id) < 0);
          if (added.length || removed.length) {
            window.__v22ReadySwap = { added: added, removed: removed, party: cur, at: Date.now() };
            if (added.length) v22ReadyLine(added[0], 'swap');
          }
        }
        RD_DIFF.lastParty = cur;
        v22ReadyDecorate($('#readyUI'));
      } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v22 ready hooks', e); }

  /* =================================================================
     8. 패널(도감·식신록) 후처리 — 두루마리 배너 + 각성 곡옥/테두리
     ================================================================= */
  try {
    const _v22RenderPanel = renderPanel;
    renderPanel = function () {
      const r = _v22RenderPanel();
      try {
        v22DecorateCodex();
        v22DecorateAwaken();
        /* 식신록 스킬 탭: 패시브·각성 강화 표시 */
        try {
          const body = $('#panelBody');
          if (body && typeof panelTab !== 'undefined' && panelTab === 'roster') {
            body.querySelectorAll('.rs-item[data-rs]').forEach(it => {
              const def = CHARS[it.dataset.rs];
              const sk = def && def.kit && def.kit.ult;
              if (sk && sk.passive) { const sm = it.querySelector('.ri-t small'); if (sm && sm.textContent.indexOf('패시브') < 0) sm.textContent = 'Lv.' + state.chars[it.dataset.rs].lv + ' · 패시브'; }
            });
            body.querySelectorAll('.rs-skill').forEach((row, i) => {
              if (row.querySelector('.v22-passive-tag')) return;
              const b = row.querySelector('.rsk-top b'); if (!b) return;
              const def = CHARS[(typeof rosterSel !== 'undefined') ? rosterSel : '']; if (!def) return;
              const kit = def.kit; const keys = ['basic', 'skill', 'skill2', 'ult'].filter(k => kit[k]);
              const sk = kit[keys[i]]; if (!sk) return;
              if (sk.passive) { const sp = row.querySelector('.rsk-top span'); if (sp) sp.textContent = '패시브'; }
              if (isAwakened(def.id) && (def.id === 'yukino' || def.id === 'yama' || def.id === 'zashiki' || def.id === 'akatsuki')) {
                const em = document.createElement('i'); em.className = 'v22-aw-skilltag'; em.textContent = '覺 강화';
                row.querySelector('.rsk-top').appendChild(em);
              }
            });
          }
        } catch (e) { }
      } catch (e) { console.warn('v22 renderPanel hook', e); }
      return r;
    };
  } catch (e) { console.warn('v22 renderPanel hook', e); }

  /* =================================================================
     9. 설정 버전 패치
     ================================================================= */
  function v22PatchSettings() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v22-gver')) return;
      const prev = body.querySelector('.v21-gver') || body.querySelector('.v20-gver');
      const el = document.createElement('span'); el.className = 'v22-gver';
      el.innerHTML = '<b>v2.2</b><small>이전 v2.1 → v2.2 · 풍성한 전투 이펙트 · 직선 부적 · 전투 카메라 회전 · 로딩 · 새 BGM 3곡</small>';
      if (prev && prev.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else body.appendChild(el);
      try { v22LangRow(); } catch (e) { }
      try { v22LocalizeTree(document.getElementById('setModal')); } catch (e) { }
    } catch (e) { }
  }
  try {
    const _v22OpenSettings = openSettings;
    openSettings = function () { _v22OpenSettings(); try { v22PatchSettings(); } catch (e) { } };
  } catch (e) { console.warn('v22 settings hook', e); }

  /* ---- 5.5 승리 화면 — 출전/관전 카드·영웅 컷 각성 표식(보라 + 곡옥) ---- */
  function v22DecorateResult() {
    try {
      const ov = document.getElementById('result'); if (!ov || ov.classList.contains('hidden')) return;
      ov.querySelectorAll('.vic-card').forEach(c => {
        const img = c.querySelector('.vc-ic img') || c.querySelector('img');
        const id = cidOfImg(img);
        if (id) v22MarkEl(c, isAwakened(id), true);
      });
      ov.querySelectorAll('.vic-hfig').forEach(h => {
        const id = cidOfImg(h.querySelector('img'));
        if (!id) return;
        const aw = isAwakened(id);
        h.classList.toggle('v22-aw', aw); h.classList.toggle('v22-nm', !aw);
        if (aw && !h.querySelector('.v22-halo')) { const d = document.createElement('i'); d.className = 'v22-halo'; h.insertBefore(d, h.firstChild); }
        v22MarkEl(h, aw, true);
      });
    } catch (e) { console.warn('v22 result decorate', e); }
  }
  try {
    const _v22ShowResult = showResult;
    showResult = function (win, st, rw, drops, mvp) {
      const r = _v22ShowResult(win, st, rw, drops, mvp);
      try { if (win) v22DecorateResult(); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v22 showResult hook', e); }

  /* ==== 아래 PART2: 전투 카메라 · PART3: 전투 VFX 가 이어 붙는다 ==== */

  /* =================================================================
     PART 2 — 전투 3D 카메라 (좌우 드래그 오비트 · 스킬 시전 줌인/패닝 → 복귀) + 각성 3D 후광
     ================================================================= */
  const CAM = {
    yaw: 0, yawT: 0, zoom: 0, zoomT: 0, px: 0, pxT: 0, pz: 0, pzT: 0, py: 0, pyT: 0,
    dragging: false, drag: null, suppressUntil: 0, orbitCount: 0, focusCount: 0, lastAt: 0,
    yawMax: 0.52, basePos: [0, 7.6, 12.2], baseLook: [0, 0.72, -0.15], focusTimer: 0, bound: false
  };
  function v22CamApply() {
    const B3 = window.Battle3D; if (!B3 || !B3.camera) return null;
    const k = 0.17;
    CAM.yaw += (CAM.yawT - CAM.yaw) * k; CAM.zoom += (CAM.zoomT - CAM.zoom) * k;
    CAM.px += (CAM.pxT - CAM.px) * k; CAM.py += (CAM.pyT - CAM.py) * k; CAM.pz += (CAM.pzT - CAM.pz) * k;
    const look = [CAM.baseLook[0] + CAM.px, CAM.baseLook[1] + CAM.py, CAM.baseLook[2] + CAM.pz];
    const ox = CAM.basePos[0] - CAM.baseLook[0], oy = CAM.basePos[1] - CAM.baseLook[1], oz = CAM.basePos[2] - CAM.baseLook[2];
    const c = Math.cos(CAM.yaw), s = Math.sin(CAM.yaw);
    const vx = ox * c + oz * s, vz = -ox * s + oz * c;
    const z = 1 - CAM.zoom;
    const cam = B3.camera;
    cam.position.set(look[0] + vx * z, look[1] + oy * z, look[2] + vz * z);
    cam.lookAt(look[0], look[1], look[2]);
    try { cam.updateMatrixWorld(true); } catch (e) { }
    try { if (cam.matrixWorldInverse && cam.matrixWorldInverse.copy && cam.matrixWorld) cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } catch (e) { }
    try { const bg = document.getElementById('btBg'); if (bg) bg.style.transform = CAM.yaw === 0 && CAM.zoom === 0 && CAM.px === 0 && CAM.pz === 0 ? '' : ('translateX(' + (CAM.yaw * -150).toFixed(1) + 'px) scale(1.14)'); } catch (e) { }
    return { pos: [cam.position.x, cam.position.y, cam.position.z], look: look };
  }
  function v22CamReset() {
    CAM.yaw = CAM.yawT = 0; CAM.zoom = CAM.zoomT = 0; CAM.px = CAM.pxT = 0; CAM.py = CAM.pyT = 0; CAM.pz = CAM.pzT = 0;
    CAM.dragging = false; CAM.drag = null; clearTimeout(CAM.focusTimer);
    try { const scr = $('#scr-battle'); if (scr) scr.classList.remove('v22-orbiting'); } catch (e) { }
    try { const bg = document.getElementById('btBg'); if (bg) bg.style.transform = ''; } catch (e) { }
    try { v22CamApply(); } catch (e) { }
  }
  function v22CamState() {
    const B3 = window.Battle3D; let pos = null;
    try { const p = B3.camera.position; pos = { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3) }; } catch (e) { }
    return { yaw: +CAM.yaw.toFixed(4), yawT: +CAM.yawT.toFixed(4), zoom: +CAM.zoom.toFixed(4), zoomT: +CAM.zoomT.toFixed(4), px: +CAM.px.toFixed(3), pxT: +CAM.pxT.toFixed(3), pz: +CAM.pz.toFixed(3), pzT: +CAM.pzT.toFixed(3), pos: pos, orbitCount: CAM.orbitCount, focusCount: CAM.focusCount, dragging: !!CAM.dragging, yawMax: CAM.yawMax, active: !!(B3 && B3.active) };
  }
  function v22CamFocus(a, b, o) {
    o = o || {};
    try {
      const B3 = window.Battle3D; if (!B3 || !B3.camera || !B3.worldFromScreen) return;
      const pa = (a && typeof a === 'object' && typeof a.x === 'number') ? a : V22FX.tpos(a);
      const pb = (b && typeof b === 'object' && typeof b.x === 'number') ? b : V22FX.tpos(b);
      const wa = B3.worldFromScreen(pa.x, pa.y), wb = B3.worldFromScreen(pb.x, pb.y);
      const mx = (wa.x + wb.x) / 2, mz = (wa.z + wb.z) / 2;
      CAM.pxT = clampN(mx - CAM.baseLook[0], -1.5, 1.5);
      CAM.pzT = clampN(mz - CAM.baseLook[2], -2.2, 2.2);
      CAM.pyT = o.py != null ? o.py : -0.06;
      CAM.zoomT = o.zoom != null ? o.zoom : 0.12;
      CAM.focusCount++; CAM.lastAt = nowMs();
      clearTimeout(CAM.focusTimer);
      CAM.focusTimer = setTimeout(() => { CAM.pxT = 0; CAM.pzT = 0; CAM.pyT = 0; CAM.zoomT = 0; }, o.hold != null ? o.hold : 720);
      logEv({ ev: 'camFocus', zoom: CAM.zoomT, px: CAM.pxT, pz: CAM.pzT });
    } catch (e) { console.warn('v22 camFocus', e); }
  }

  /* ---- 좌우 드래그 → 3D 카메라 오비트 ---- */
  function v22BindOrbit() {
    const scr = $('#scr-battle'); if (!scr || CAM.bound) return; CAM.bound = true;
    scr.addEventListener('pointerdown', function (e) {
      try {
        if (curScreen !== 'battle' || !V22._battleActive()) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const t = e.target;
        if (t && t.closest && t.closest('button, .bt-actions, .bt-top, .bt-bottom, .bt-turnorder, .overlay, .ready-ui, .panel-card, .modal-gen, input, textarea, .bt-tip, .story')) return;
        CAM.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw0: CAM.yawT, moved: false };
      } catch (err) { }
    }, true);
    window.addEventListener('pointermove', function (e) {
      const d = CAM.drag; if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 8) {
        d.moved = true; CAM.dragging = true;
        try { scr.classList.add('v22-orbiting'); } catch (err) { }
      }
      if (!d.moved) return;
      const span = Math.min(1280, Math.max(320, window.innerWidth || 1280));
      CAM.yawT = clampN(d.yaw0 - (dx / span) * 2.2, -CAM.yawMax, CAM.yawMax);
    });
    const end = function (e) {
      const d = CAM.drag; if (!d || (e && e.pointerId != null && e.pointerId !== d.id)) return;
      CAM.drag = null;
      if (d.moved) {
        CAM.dragging = false; CAM.suppressUntil = nowMs() + 460; CAM.orbitCount++;
        try { scr.classList.remove('v22-orbiting'); } catch (err) { }
        logEv({ ev: 'orbit', yawT: +CAM.yawT.toFixed(3) });
      }
    };
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
    /* 오비트 드래그 직후의 click 은 대상 선택으로 전달하지 않는다 */
    scr.addEventListener('click', function (e) { if (nowMs() < CAM.suppressUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---- 3D 각성 후광/곡옥 (각성=보라·분홍 곡옥 4 + 후광 / 일반=금빛 곡옥 3) ---- */
  function v22AttachAuras(B3) {
    try {
      if (!window.THREE || !B3 || !B3.actors) return;
      B3.actors.forEach(a => {
        const u = a.unit; if (!u || u.side !== 'ally' || a.v22Aura) return;
        const aw = isAwakened(u.charId);
        const G = new THREE.Group();
        const ringGeo = new THREE.TorusGeometry(aw ? 0.44 : 0.36, aw ? 0.021 : 0.011, 6, 40);
        const ringMat = new THREE.MeshBasicMaterial({ color: aw ? 0xb98aff : 0xffc668, transparent: true, opacity: aw ? 0.92 : 0.46, toneMapped: false });
        const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = aw ? 2.24 : 2.1; G.add(ring);
        const orbs = []; const n = aw ? 4 : 3;
        const orbGeo = new THREE.SphereGeometry(0.045, 8, 6);
        for (let i = 0; i < n; i++) {
          const om = new THREE.MeshBasicMaterial({ color: aw ? (i % 2 ? 0xff8ad8 : 0x9a6cff) : 0xffc668, toneMapped: false });
          const o = new THREE.Mesh(orbGeo, om); G.add(o); orbs.push(o);
        }
        let halo = null;
        if (aw) {
          const hg = new THREE.PlaneGeometry(1.7, 1.9);
          const hm = new THREE.MeshBasicMaterial({ map: B3.tex.soft, color: 0x9a5cff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
          halo = new THREE.Mesh(hg, hm); halo.position.y = 1.05; G.add(halo);
        }
        a.root.add(G);
        a.v22Aura = { g: G, ring: ring, orbs: orbs, halo: halo, aw: aw, n: n };
      });
      window.__v22Auras = B3.actors.filter(a => a.v22Aura).map(a => ({ char: a.unit.charId, name: a.unit.name, aw: a.v22Aura.aw, orbs: a.v22Aura.n, halo: !!a.v22Aura.halo }));
    } catch (e) { console.warn('v22 auras', e); }
  }
  function v22UpdateAuras(t) {
    try {
      const B3 = window.Battle3D; if (!B3 || !B3.actors || !B3.camera) return;
      const sec = t * 0.001;
      B3.actors.forEach(a => {
        const au = a.v22Aura; if (!au) return;
        au.g.visible = !a.dead && !a.ko;
        if (au.halo) { try { au.halo.lookAt(B3.camera.position); au.halo.material.opacity = 0.4 + Math.sin(sec * 2.2 + a.phase) * 0.12; } catch (e) { } }
        au.ring.rotation.z = sec * (au.aw ? 0.9 : 0.45);
        for (let i = 0; i < au.orbs.length; i++) {
          const an = sec * (au.aw ? 1.5 : 1.0) + i * 6.283 / au.orbs.length;
          const r = au.aw ? 0.5 : 0.42;
          au.orbs[i].position.set(Math.cos(an) * r, (au.aw ? 2.3 : 2.16) + Math.sin(sec * 2 + i) * 0.035, Math.sin(an) * r);
          au.orbs[i].scale.set(1, 1.55, 1);
        }
      });
    } catch (e) { }
  }
  try {
    const _v22B3Loop = Battle3D.loop;
    Battle3D.loop = function (t) {
      try { v22CamApply(); v22UpdateAuras(t); } catch (e) { }
      return _v22B3Loop.call(this, t);
    };
    const _v22B3Attach = Battle3D.attach;
    Battle3D.attach = function () {
      try { v22CamReset(); } catch (e) { }
      const r = _v22B3Attach.apply(this, arguments);
      try { v22AttachAuras(this); } catch (e) { }
      return r;
    };
    const _v22B3Detach = Battle3D.detach;
    Battle3D.detach = function () { const r = _v22B3Detach.apply(this, arguments); try { v22CamReset(); } catch (e) { } return r; };
  } catch (e) { console.warn('v22 Battle3D hooks', e); }

  /* =================================================================
     PART 3 — 전투 VFX 엔진 (#v22VfxCanvas, 1280×720) · 캐릭터 11인 고유 3단 이펙트
       예비동작(기 모으기) → 직선·큰 본 이펙트(잔상·충격파) → 여운(바닥 문양·파티클·카메라)
     ================================================================= */
  function PP(v) { return (typeof v === 'function') ? v() : v; }
  function hexRgb(h) {
    try {
      h = String(h || '#ffffff').replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
    } catch (e) { return '255,255,255'; }
  }
  function softG(ctx, x, y, r, col, a) {
    if (!(r > 0)) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.5, 'rgba(' + col + ',' + (a * 0.42) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }

  /* ---- 바닥 문양 ---- */
  function drawSigilShape(ctx, kind, R, c1, c2) {
    if (kind === 'yin') {
      ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + c1 + ',.9)';
      ctx.strokeStyle = 'rgb(' + c2 + ')'; ctx.lineWidth = Math.max(2.2, R * 0.024); ctx.beginPath(); ctx.arc(0, 0, R, 0, 4.4); ctx.stroke();
      ctx.strokeStyle = 'rgb(' + c1 + ')'; ctx.lineWidth = Math.max(1.4, R * 0.014); ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, 4.4); ctx.stroke();
      ctx.setLineDash([Math.max(3, R * 0.05), Math.max(3, R * 0.045)]); ctx.beginPath(); ctx.arc(0, 0, R * 1.08, 0, 4.4); ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 40; i++) { const an = i * Math.PI / 20; const r1 = R * 0.9, r2 = R * (i % 4 === 0 ? 1.02 : 0.96); ctx.beginPath(); ctx.moveTo(Math.cos(an) * r1, Math.sin(an) * r1); ctx.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); ctx.stroke(); }
      const star = (rr, step, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * (Math.PI * 4 / 5); const x = Math.cos(an) * rr, y = Math.sin(an) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.stroke(); };
      ctx.shadowColor = 'rgba(' + c1 + ',.95)'; star(R * 0.86, 2, 'rgb(' + c1 + ')', Math.max(2.2, R * 0.026));
      ctx.shadowColor = 'rgba(' + c2 + ',.95)'; star(R * 0.86, 1, 'rgb(' + c2 + ')', Math.max(1.6, R * 0.018));
      const tr = Math.max(5, R * 0.2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,240,205,.95)'; ctx.beginPath(); ctx.arc(0, 0, tr, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgb(' + c2 + ')'; ctx.beginPath(); ctx.arc(0, 0, tr, -Math.PI / 2, Math.PI / 2, false); ctx.arc(0, tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, true); ctx.arc(0, -tr / 2, tr / 2, Math.PI / 2, -Math.PI / 2, false); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,205,.95)'; ctx.beginPath(); ctx.arc(0, tr / 2, tr * 0.16, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgb(' + c2 + ')'; ctx.beginPath(); ctx.arc(0, -tr / 2, tr * 0.16, 0, 6.283); ctx.fill();
    } else if (kind === 'hex') {
      ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + c1 + ',.9)'; ctx.strokeStyle = 'rgb(' + c1 + ')'; ctx.lineWidth = Math.max(2, R * 0.026);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; const x = Math.cos(an) * R, y = Math.sin(an) * R; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = 'rgb(' + c2 + ')'; ctx.lineWidth = Math.max(1.2, R * 0.014); ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, 6.283); ctx.stroke();
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(an) * R * 0.62, Math.sin(an) * R * 0.62); ctx.lineTo(Math.cos(an) * R, Math.sin(an) * R); ctx.stroke(); }
    } else if (kind === 'star') {
      ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + c1 + ',.9)'; ctx.strokeStyle = 'rgb(' + c1 + ')'; ctx.lineWidth = Math.max(2, R * 0.026);
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? R * 0.46 : R; const an = -Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(an) * rr, y = Math.sin(an) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = 'rgb(' + c2 + ')'; ctx.lineWidth = Math.max(1.2, R * 0.014); ctx.beginPath(); ctx.arc(0, 0, R * 1.06, 0, 6.283); ctx.stroke();
    } else {
      ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + c1 + ',.9)';
      ctx.strokeStyle = 'rgb(' + c1 + ')'; ctx.lineWidth = Math.max(1.8, R * 0.022);
      ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgb(' + c2 + ')'; ctx.lineWidth = Math.max(1.3, R * 0.016);
      for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(an) * R * 0.3, Math.sin(an) * R * 0.3); ctx.lineTo(Math.cos(an) * R, Math.sin(an) * R); ctx.stroke(); }
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; ctx.moveTo(Math.cos(an) * R * 0.72, Math.sin(an) * R * 0.72); ctx.lineTo(Math.cos(an + Math.PI / 4) * R * 0.72, Math.sin(an + Math.PI / 4) * R * 0.72); } ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  /* ---- 비행체 글리프 ---- */
  function drawTalismanCard(ctx) {
    ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(255,190,90,.95)';
    const gg = ctx.createLinearGradient(-13, -24, 13, 24); gg.addColorStop(0, '#fff6d8'); gg.addColorStop(.55, '#ffe08c'); gg.addColorStop(1, '#f2b450');
    ctx.fillStyle = gg; ctx.strokeStyle = '#a53a20'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.rect(-13, -24, 26, 48); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(180,40,40,.85)'; ctx.lineWidth = 1.4; ctx.strokeRect(-8.4, -19.2, 16.8, 38.4);
    ctx.fillStyle = '#b3262c';
    ctx.beginPath(); ctx.arc(0, -9, 5.4, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -9, 2.1, 0, 6.283); ctx.fillStyle = '#ffe9b0'; ctx.fill(); ctx.fillStyle = '#b3262c';
    ctx.fillRect(-1.5, 0, 3, 13); ctx.fillRect(-4.4, 5.5, 8.8, 2.2);
  }
  function drawArrow(ctx, col) {
    ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + col + ',.95)';
    ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(18, 0); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(12, 8); ctx.lineTo(17, 0); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 7, 0); ctx.lineTo(-48 + i * 7, -7); ctx.moveTo(-40 + i * 7, 0); ctx.lineTo(-48 + i * 7, 7); ctx.stroke(); }
    ctx.shadowBlur = 0;
  }
  function drawFeatherGlyph(ctx, col) {
    ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + col + ',.95)';
    const g = ctx.createLinearGradient(-20, 0, 22, 0); g.addColorStop(0, 'rgba(' + col + ',.25)'); g.addColorStop(.6, 'rgb(' + col + ')'); g.addColorStop(1, '#fffbe8');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(24, 0); ctx.quadraticCurveTo(4, -12, -20, -2); ctx.quadraticCurveTo(0, 3, 24, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.quadraticCurveTo(4, 12, -20, 2); ctx.quadraticCurveTo(0, -3, 24, 0); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  function drawFlameGlyph(ctx, col, ghost, t) {
    const fl = 1 + Math.sin((t || 0) * 0.02) * 0.12;
    ctx.shadowBlur = 18; ctx.shadowColor = 'rgba(' + col + ',.95)';
    const g = ctx.createLinearGradient(-30, 0, 22, 0); g.addColorStop(0, 'rgba(' + col + ',.1)'); g.addColorStop(.6, 'rgba(' + col + ',.85)'); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(24 * fl, 0); ctx.quadraticCurveTo(4, -15, -30, -3); ctx.quadraticCurveTo(-10, 0, -30, 3); ctx.quadraticCurveTo(4, 15, 24 * fl, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(8, 0, 9, 5, 0, 0, 6.283); ctx.fill();
    if (ghost) { ctx.fillStyle = 'rgba(230,255,255,.95)'; ctx.beginPath(); ctx.arc(9, 0, 2.6, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(20,60,90,.85)'; ctx.beginPath(); ctx.arc(7, -1.2, 0.9, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.arc(11, -1.2, 0.9, 0, 6.283); ctx.fill(); }
    ctx.shadowBlur = 0;
  }

  const V22FX = {
    cv: null, ctx: null, raf: 0, last: 0, items: [], timers: [], count: 0, lastShot: null, maxItems: 0,
    ensure() {
      try {
        let c = document.getElementById('v22VfxCanvas');
        if (!c) {
          const scr = $('#scr-battle'); if (!scr) return false;
          c = document.createElement('canvas'); c.id = 'v22VfxCanvas'; c.className = 'v22-vfx'; c.width = 1280; c.height = 720; c.setAttribute('aria-hidden', 'true');
          scr.appendChild(c);
        }
        if (c !== this.cv || !this.ctx) { this.cv = c; this.ctx = c.getContext('2d'); }
        return !!this.ctx;
      } catch (e) { return false; }
    },
    add(it) {
      if (!this.ensure()) return null;
      if (!it.t0) it.t0 = performance.now();
      this.items.push(it); this.count++;
      if (this.items.length > this.maxItems) this.maxItems = this.items.length;
      if (this.items.length > 160) this.items.splice(0, this.items.length - 160);
      if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); }
      return it;
    },
    later(ms, fn) {
      const id = setTimeout(() => { try { fn(); } catch (e) { console.warn('v22 fx later', e); } }, Math.max(0, ms));
      this.timers.push(id); if (this.timers.length > 260) this.timers.shift();
      return id;
    },
    clear() {
      this.items.length = 0; this.timers.forEach(clearTimeout); this.timers = [];
      this.ensure(); try { this.ctx.clearRect(0, 0, 1280, 720); } catch (e) { }
    },
    loop(t) {
      this.last = t; const c = this.ctx;
      if (!c) { this.raf = 0; return; }
      try { c.clearRect(0, 0, 1280, 720); } catch (e) { }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i]; const k = (t - it.t0) / it.life;
        if (k >= 1) { this.items.splice(i, 1); continue; }
        if (k < 0) continue;
        try { c.save(); it.draw(c, k, t, it); c.restore(); } catch (e) { }
      }
      if (this.items.length && curScreen === 'battle') this.raf = requestAnimationFrame((tt) => this.loop(tt));
      else { this.raf = 0; if (!this.items.length) { try { c.clearRect(0, 0, 1280, 720); } catch (e) { } } }
    },

    /* ---------- 화면 좌표 ---------- */
    tpos(u) {
      if (!u) return { x: 640, y: 340, fx: 640, fy: 420, h: 120 };
      let o = null;
      try {
        const A = (window.Battle3D && Battle3D.actorOf) ? Battle3D.actorOf(u) : null;
        if (A && isFinite(A.curSx) && isFinite(A.curSy)) { const h = Math.max(26, (A.curSy - A.curTop)); o = { x: A.curSx, y: A.curSy - h * 0.52, fx: A.curSx, fy: A.curSy, h: h }; }
      } catch (e) { }
      if (!o) { try { const p = unitPos(u); const f = unitFeetPos(u); o = { x: p.x, y: p.y, fx: f.x, fy: f.y, h: Math.max(30, f.y - p.y) }; } catch (e) { } }
      if (o && isFinite(o.x) && isFinite(o.y)) { u._v22pos = o; return o; }
      return u._v22pos || { x: 640, y: 340, fx: 640, fy: 420, h: 120 };
    },
    cpos(u) { return this.tpos(u); },
    camFocus(a, b, o) { v22CamFocus(a, b, o); },

    /* ---------- 기본 프리미티브 ---------- */
    charge(p, color, ms, size) {
      const col = hexRgb(color); const m = Math.max(40, ms || 240), sz = size || 28;
      const t0 = performance.now();
      V22FX.add({ t0: t0, life: m + 110, draw(ctx, k) {
        const q = PP(p); const tt = k * (m + 110); const prog = Math.min(1, tt / m);
        const a = prog < 1 ? 1 : Math.max(0, 1 - (tt - m) / 110);
        const r = sz * (1.55 - 0.95 * prog);
        ctx.globalAlpha = a;
        softG(ctx, q.x, q.y, r * 2.3, col, 0.42 + 0.2 * Math.sin(prog * 16));
        ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 2.4; ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + col + ',.95)';
        ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.92, 0, 0, 6.283); ctx.stroke();
        for (let i = 0; i < 10; i++) {
          const an = i * 0.628 + prog * 1.4; const d = (1 - prog) * sz * 2.6 + 5;
          ctx.beginPath(); ctx.moveTo(q.x + Math.cos(an) * (d + 15), q.y + Math.sin(an) * (d + 15) * 0.85); ctx.lineTo(q.x + Math.cos(an) * d, q.y + Math.sin(an) * d * 0.85); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } });
    },
    ring(p, o) {
      o = o || {};
      const col = hexRgb(o.color || '#ffe1a0'), col2 = hexRgb(o.color2 || o.color || '#ffffff');
      const life = o.life || 520, r0 = o.r0 != null ? o.r0 : 18, r1 = o.r1 != null ? o.r1 : 120, sy = o.sy || 0.42, lw = o.lw || 5, rings = o.rings || 2;
      const t0 = performance.now() + (o.delay || 0);
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const e = 1 - Math.pow(1 - k, 2.4); const r = r0 + (r1 - r0) * e; const a = k < 0.5 ? 1 : Math.max(0, (1 - k) / 0.5);
        ctx.translate(q.x, q.y + (o.dy || 0)); ctx.scale(1, sy);
        ctx.globalAlpha = a * 0.5;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(2, r)); g.addColorStop(0, 'rgba(' + col + ',.55)'); g.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
        for (let i = 0; i < rings; i++) {
          const rr = r * (1 - i * 0.22); if (rr < 1) continue;
          ctx.globalAlpha = a * (1 - i * 0.3);
          ctx.strokeStyle = i === 0 ? 'rgb(' + col2 + ')' : 'rgb(' + col + ')';
          ctx.lineWidth = Math.max(1.2, lw * (1 - i * 0.25) * (1 - k * 0.45));
          ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + col + ',.9)';
          ctx.beginPath(); ctx.arc(0, 0, rr, 0, 6.283); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } });
    },
    sigil(p, o) {
      o = o || {}; const kind = o.kind || 'yin';
      const c1 = hexRgb(o.color || '#ffd98a'), c2 = hexRgb(o.color2 || o.color || '#ff7a4a');
      const R = o.maxR || 110, life = o.life || 820, t0 = performance.now() + (o.delay || 0), spin = o.spin == null ? 1.1 : o.spin;
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const e = 1 - Math.pow(1 - Math.min(1, k * 3.4), 3); const rr = R * (0.2 + 0.8 * e);
        const a = k < 0.6 ? 1 : Math.max(0, (1 - k) / 0.4);
        ctx.globalAlpha = a; ctx.translate(q.x, q.y + (o.dy || 14)); ctx.scale(1, o.sy || 0.42); ctx.rotate((o.rot0 || 0) + k * spin);
        drawSigilShape(ctx, kind, rr, c1, c2);
      } });
    },
    flash(p, color, r, life) {
      const col = hexRgb(color || '#ffe1a0'); const t0 = performance.now(); const R = r || 70, L = life || 340;
      V22FX.add({ t0: t0, life: L, draw(ctx, k) {
        const q = PP(p); if (!q) return; const a = k < 0.22 ? k / 0.22 : Math.max(0, 1 - (k - 0.22) / 0.78);
        ctx.globalAlpha = a; softG(ctx, q.x, q.y, R * (0.7 + 0.55 * k), col, 0.78);
      } });
    },
    /* 직선 비행 (from → to 를 화면 좌표로 매 프레임 따라간다) */
    flight(from, to, dur, o) {
      o = o || {}; const shape = o.shape || 'card'; const col = hexRgb(o.color || '#ffe1a0');
      const t0 = performance.now(), hold = o.hold != null ? o.hold : 130, life = dur + hold, sc = o.scale || 1;
      V22FX.add({ t0: t0, life: life, draw(ctx, k, t) {
        const f = PP(from), g = PP(to); if (!f || !g) return;
        const el = k * life; const u = Math.min(1, el / dur);
        const ang = Math.atan2(g.y - f.y, g.x - f.x);
        const x = f.x + (g.x - f.x) * u, y = f.y + (g.y - f.y) * u;
        const fade = u < 1 ? 1 : Math.max(0, 1 - (el - dur) / hold);
        ctx.globalAlpha = fade;
        const bx = f.x + (g.x - f.x) * Math.max(0, u - 0.55), by = f.y + (g.y - f.y) * Math.max(0, u - 0.55);
        if (shape !== 'ice') {
          const gr = ctx.createLinearGradient(x, y, bx, by); gr.addColorStop(0, 'rgba(' + col + ',.8)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
          ctx.strokeStyle = gr; ctx.lineCap = 'round'; ctx.lineWidth = o.tail || 13; ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + col + ',.9)';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke(); ctx.shadowBlur = 0;
        }
        if (u >= 1) return;
        ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
        if (shape === 'card') drawTalismanCard(ctx);
        else if (shape === 'arrow') drawArrow(ctx, col);
        else if (shape === 'feather') drawFeatherGlyph(ctx, col);
        else if (shape === 'ghost') drawFlameGlyph(ctx, col, true, t);
        else if (shape === 'flame') drawFlameGlyph(ctx, col, false, t);
        else { softG(ctx, 0, 0, 22, col, 0.9); ctx.fillStyle = '#f6e9ff'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 4.4); ctx.stroke(); }
      } });
    },
    slash(p, o) {
      o = o || {}; const col = hexRgb(o.color || '#fff1d0');
      const len = o.len || 130, curve = o.curve || 44, life = o.life || 390, w = o.w || 9, ang = o.angle || 0;
      const t0 = performance.now() + (o.delay || 0);
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const sw = Math.min(1, k * 2.6); const a = k < 0.45 ? 1 : Math.max(0, (1 - k) / 0.55);
        ctx.translate(q.x, q.y); ctx.rotate(ang);
        for (let g2 = 0; g2 < 3; g2++) {
          const off = (g2 - 1) * 13; ctx.globalAlpha = a * (g2 === 0 ? 1 : 0.32);
          ctx.strokeStyle = g2 === 0 ? '#ffffff' : 'rgb(' + col + ')';
          ctx.lineWidth = (g2 === 0 ? w : w * 0.62) * (1 - k * 0.35); ctx.lineCap = 'round';
          ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + col + ',.95)';
          ctx.beginPath(); ctx.moveTo(-len * 0.5 * sw, -curve * 0.2 + off);
          ctx.quadraticCurveTo(0, -curve + off, len * 0.5 * sw, curve * 0.2 + off); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } });
    },
    claw(p, o) {
      o = o || {};
      const col = o.color || '#ff9a5c';
      for (let i = 0; i < 3; i++) V22FX.slash(p, { color: i === 1 ? '#fff1d8' : col, angle: (o.angle != null ? o.angle : -0.5) + i * 0.34, len: 150, curve: 30, w: 8, life: 420, delay: i * 55 });
    },
    sparks(p, o) {
      o = o || {};
      const n = o.n || 14; const cols = o.colors || ['#ffe6a0']; const spMax = o.sp || 5.2, life0 = o.life || 560;
      const ps = [];
      for (let i = 0; i < n; i++) {
        const full = (o.ang == null);
        const an = full ? Math.random() * 6.283 : o.ang + (Math.random() - 0.5) * (o.spread || 1.0);
        const s = (0.35 + Math.random() * 0.65) * spMax;
        ps.push({ vx: Math.cos(an) * s, vy: Math.sin(an) * s - (o.up != null ? o.up : 0.9), life: life0 * (0.6 + Math.random() * 0.5), col: cols[i % cols.length], r: (o.size || 3) * (0.6 + Math.random() * 0.8), shape: o.shape || 'spark', rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3 });
      }
      const g = o.g == null ? 0.11 : o.g; const t0 = performance.now() + (o.delay || 0);
      V22FX.add({ t0: t0, life: life0, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const tt = k * life0 / 16.67;
        for (const pt of ps) {
          const kk = Math.min(1, (k * life0) / pt.life); if (kk >= 1) continue;
          const px = q.x + pt.vx * tt, py = q.y + pt.vy * tt + g * tt * tt * 0.5;
          ctx.globalAlpha = 1 - kk;
          ctx.fillStyle = pt.col; ctx.shadowBlur = 8; ctx.shadowColor = pt.col;
          if (pt.shape === 'petal') { ctx.save(); ctx.translate(px, py); ctx.rotate(pt.rot + tt * pt.vr); ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 1.7, pt.r * 0.8, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
          else if (pt.shape === 'feather') { ctx.save(); ctx.translate(px, py); ctx.rotate(pt.rot + tt * pt.vr); ctx.beginPath(); ctx.moveTo(0, -pt.r * 2.6); ctx.quadraticCurveTo(pt.r * 1.4, 0, 0, pt.r * 2.6); ctx.quadraticCurveTo(-pt.r * 1.4, 0, 0, -pt.r * 2.6); ctx.fill(); ctx.restore(); }
          else if (pt.shape === 'shard') { ctx.save(); ctx.translate(px, py); ctx.rotate(pt.rot + tt * pt.vr); ctx.beginPath(); ctx.moveTo(0, -pt.r * 1.7); ctx.lineTo(pt.r, 0); ctx.lineTo(0, pt.r * 1.7); ctx.lineTo(-pt.r, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
          else if (pt.shape === 'ember') { ctx.beginPath(); ctx.arc(px, py, pt.r * 0.8, 0, 6.283); ctx.fill(); }
          else { ctx.strokeStyle = pt.col; ctx.lineWidth = Math.max(1.2, pt.r * 0.9); ctx.lineCap = 'round'; const vl = Math.hypot(pt.vx, pt.vy) || 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - pt.vx / vl * pt.r * 3.2, py - pt.vy / vl * pt.r * 3.2); ctx.stroke(); }
          ctx.shadowBlur = 0;
        }
      } });
    },
    vortex(p, o) {
      o = o || {}; const col = hexRgb(o.color || '#ffd98a'), R = o.r || 96, life = o.life || 760, n = o.n || 16, seed = o.seed != null ? o.seed : Math.random() * 6.28, dir = o.dir || 1;
      const t0 = performance.now() + (o.delay || 0), sy = o.sy || 0.86;
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const a = k < 0.2 ? k / 0.2 : (k > 0.75 ? Math.max(0, (1 - k) / 0.25) : 1);
        ctx.globalAlpha = a; ctx.translate(q.x, q.y); ctx.scale(1, sy);
        ctx.strokeStyle = 'rgba(' + col + ',.8)'; ctx.lineWidth = 3; ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + col + ',.9)';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, R * (0.42 + i * 0.2), seed + dir * (k * 5 + i * 2.1), seed + dir * (k * 5 + i * 2.1) + 1.9); ctx.stroke(); }
        for (let i = 0; i < n; i++) {
          const an = seed + i * 6.283 / n + dir * k * 9; const rr = R * (0.25 + 0.85 * ((i * 0.37 + k * 1.2) % 1));
          const px = Math.cos(an) * rr, py = Math.sin(an) * rr;
          ctx.save(); ctx.translate(px, py); ctx.rotate(an + dir * 1.57); ctx.fillStyle = 'rgb(' + col + ')';
          ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(5.5, 0, 0, 9); ctx.quadraticCurveTo(-5.5, 0, 0, -9); ctx.fill(); ctx.restore();
        }
        ctx.shadowBlur = 0;
      } });
    },
    giantHand(p, o) {
      o = o || {}; const col = hexRgb(o.color || '#b47cff'), col2 = hexRgb(o.color2 || '#ffb0e8');
      const S = o.scale || 1.35, dir = o.dir || 1, life = o.life || 980, clench = o.clench != null ? o.clench : 300;
      const t0 = performance.now(); const ck = Math.max(0.05, Math.min(0.6, clench / life));
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const open = k < ck ? 1 : Math.max(0, 1 - (k - ck) / 0.1);
        const grow = k < ck ? Math.pow(k / ck, 0.45) : 1;
        const a = k < 0.72 ? 1 : Math.max(0, (1 - k) / 0.28);
        ctx.globalAlpha = a; ctx.translate(q.x, q.y + 10); ctx.rotate(-0.14 * dir); ctx.scale(S * grow * dir, S * grow);
        /* 손등/손바닥 뒤 어두운 테두리 */
        softG(ctx, 0, -30, 150, col, 0.42);
        const finger = (ang, len, w) => {
          ctx.save(); ctx.rotate(ang * (0.35 + 0.75 * open));
          const g2 = ctx.createLinearGradient(0, 0, 0, -len);
          g2.addColorStop(0, 'rgba(' + col + ',.98)'); g2.addColorStop(0.55, 'rgba(' + col + ',.9)'); g2.addColorStop(1, 'rgba(' + col2 + ',.75)');
          ctx.fillStyle = g2; ctx.strokeStyle = 'rgba(255,225,255,.92)'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
          ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(' + col + ',.95)';
          ctx.beginPath(); ctx.moveTo(-w * 0.5, 0); ctx.quadraticCurveTo(-w * 0.58, -len * 0.62, 0, -len); ctx.quadraticCurveTo(w * 0.58, -len * 0.62, w * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          /* 마디 선 */
          ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(40,10,70,.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-w * 0.36, -len * 0.36); ctx.quadraticCurveTo(0, -len * 0.42, w * 0.36, -len * 0.36); ctx.stroke();
          ctx.restore();
        };
        finger(-1.05, 118, 17); finger(-0.5, 162, 18); finger(0, 186, 19); finger(0.5, 162, 18); finger(1.05, 118, 17);
        const g3 = ctx.createLinearGradient(0, 26, 0, -84); g3.addColorStop(0, 'rgba(' + col + ',.12)'); g3.addColorStop(0.45, 'rgba(' + col + ',.9)'); g3.addColorStop(1, 'rgba(' + col2 + ',.86)');
        ctx.fillStyle = g3; ctx.strokeStyle = 'rgba(255,225,255,.92)'; ctx.lineWidth = 2.6;
        ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(' + col + ',.95)';
        ctx.beginPath(); ctx.ellipse(0, -30, 46, 46, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(' + col + ',.68)'; ctx.beginPath(); ctx.ellipse(0, 14, 30, 50, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        /* 손금 */
        ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(40,10,70,.5)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-26, -34); ctx.quadraticCurveTo(0, -52, 26, -34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-20, -10); ctx.quadraticCurveTo(0, -22, 20, -10); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,236,255,.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-14, -64); ctx.quadraticCurveTo(0, -74, 14, -64); ctx.stroke();
        ctx.shadowBlur = 0;
      } });
    },
    sealStamp(p, glyph, color, size, delay) {
      const col = hexRgb(color || '#ff4a3a'); const t0 = performance.now() + (delay || 0), life = 980, S = size || 74;
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const drop = k < 0.18 ? (1 - k / 0.18) * -80 : 0;
        const a = k < 0.62 ? 1 : Math.max(0, (1 - k) / 0.38);
        const sc = k < 0.18 ? 1.5 - (k / 0.18) * 0.5 : 1;
        ctx.translate(q.x, q.y - 8 + drop); ctx.rotate(-0.12); ctx.scale(sc, sc); ctx.globalAlpha = a;
        ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 5; ctx.shadowBlur = 16; ctx.shadowColor = 'rgba(' + col + ',.9)';
        ctx.strokeRect(-S / 2, -S / 2, S, S);
        ctx.lineWidth = 2; ctx.strokeRect(-S / 2 + 7, -S / 2 + 7, S - 14, S - 14);
        ctx.fillStyle = 'rgb(' + col + ')'; ctx.font = '700 ' + Math.round(S * 0.56) + 'px "Gowun Batang", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(glyph || '挑', 0, 2);
        ctx.shadowBlur = 0;
      } });
    },
    rays(p, o) {
      o = o || {}; const col = hexRgb(o.color || '#ffd98a'), life = o.life || 880, H = o.h || 120;
      const t0 = performance.now() + (o.delay || 0);
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const a = k < 0.22 ? k / 0.22 : Math.max(0, (1 - k) / 0.78);
        ctx.globalAlpha = a; ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(' + col + ',.95)'; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const dx = (i - 3) * 15 + Math.sin(i * 2.1) * 4; const rise = (k * 1.5 + i * 0.13) % 1;
          const y0 = q.y + 22 - rise * H, y1 = y0 - 26 - (i % 3) * 8;
          ctx.strokeStyle = 'rgba(' + col + ',' + (0.85 - rise * 0.5).toFixed(2) + ')'; ctx.lineWidth = 3.4 - (i % 2);
          ctx.beginPath(); ctx.moveTo(q.x + dx, y0); ctx.lineTo(q.x + dx, y1); ctx.stroke();
        }
        softG(ctx, q.x, q.y - 10, 46, col, 0.34);
        ctx.shadowBlur = 0;
      } });
    },
    chevrons(p, o) {
      o = o || {}; const col = hexRgb(o.color || '#ffd98a'), life = o.life || 760, n = o.n || 4;
      const t0 = performance.now() + (o.delay || 0);
      V22FX.add({ t0: t0, life: life, draw(ctx, k) {
        const q = PP(p); if (!q) return;
        const a = k < 0.2 ? k / 0.2 : Math.max(0, (1 - k) / 0.8);
        ctx.globalAlpha = a; ctx.strokeStyle = 'rgb(' + col + ')'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowBlur = 12; ctx.shadowColor = 'rgba(' + col + ',.95)';
        for (let i = 0; i < n; i++) {
          const rise = ((k * 1.6 + i / n) % 1); const yy = q.y + 20 - rise * 96;
          const w = 16;
          ctx.globalAlpha = a * (1 - rise * 0.7);
          ctx.beginPath(); ctx.moveTo(q.x - w, yy + 9); ctx.lineTo(q.x, yy - 4); ctx.lineTo(q.x + w, yy + 9); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } });
    },
    butterflies(from, to, o) {
      o = o || {}; const col = hexRgb(o.color || '#c988ff'), col2 = hexRgb(o.color2 || '#ff9ae0'), dur = o.dur || 320, n = o.n || 6, life = dur + 240;
      const seeds = []; for (let i = 0; i < n; i++) seeds.push({ off: (Math.random() - 0.5) * 120, wob: 18 + Math.random() * 34, ph: Math.random() * 6.28, sp: 0.75 + Math.random() * 0.45, sz: 0.7 + Math.random() * 0.6 });
      const t0 = performance.now();
      V22FX.add({ t0: t0, life: life, draw(ctx, k, t) {
        const f = PP(from), g = PP(to); if (!f || !g) return;
        const el = k * life;
        for (const s of seeds) {
          const u = Math.min(1, Math.max(0, (el - s.ph * 12) / dur) * s.sp);
          const dx = g.x - f.x, dy = g.y - f.y; const L = Math.hypot(dx, dy) || 1; const nx = -dy / L, ny = dx / L;
          const wob = Math.sin(u * 9 + s.ph) * s.wob * (1 - u * 0.5);
          const x = f.x + dx * u + nx * (s.off + wob), y = f.y + dy * u + ny * (s.off + wob) - Math.sin(u * 3.14) * 26;
          const fade = el > dur ? Math.max(0, 1 - (el - dur) / 240) : Math.min(1, el / 80);
          if (u >= 1 && el > dur) continue;
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx) + Math.sin(t * 0.02 + s.ph) * 0.6); ctx.scale(s.sz, s.sz); ctx.globalAlpha = fade;
          const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.025 + s.ph));
          ctx.shadowBlur = 12; ctx.shadowColor = 'rgba(' + col + ',.95)'; ctx.fillStyle = 'rgb(' + col2 + ')';
          ctx.beginPath(); ctx.ellipse(0, -6 * flap, 9, 12 * flap + 2, -0.5, 0, 6.283); ctx.fill();
          ctx.beginPath(); ctx.ellipse(0, 6 * flap, 8, 10 * flap + 2, 0.5, 0, 6.283); ctx.fill();
          ctx.fillStyle = 'rgb(' + col + ')'; ctx.beginPath(); ctx.ellipse(-4, -5 * flap, 6, 8 * flap + 1, -0.5, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(-4, 5 * flap, 5, 7 * flap + 1, 0.5, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#fff3ff'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 6.283); ctx.fill();
          ctx.restore();
        }
      } });
    },
    iceSpears(from, to, dur, o) {
      o = o || {}; const n = o.n || 3;
      for (let i = 0; i < n; i++) {
        const dy = (i - (n - 1) / 2) * 22;
        V22FX.add({ t0: performance.now() + i * 46 + (o.delay || 0), life: dur + 120, draw(ctx, k) {
          const f = PP(from), g = PP(to); if (!f || !g) return;
          const u = Math.min(1, k * (dur + 120) / dur);
          const x = f.x + (g.x - f.x) * u, y = f.y + (g.y - f.y) * u + dy * (1 - u * 0.6);
          const ang = Math.atan2(g.y - f.y, g.x - f.x);
          ctx.globalAlpha = u < 1 ? 1 : Math.max(0, 1 - (u - 1) * 0);
          ctx.translate(x, y); ctx.rotate(ang);
          ctx.shadowBlur = 14; ctx.shadowColor = 'rgba(160,220,255,.95)';
          const gg = ctx.createLinearGradient(-24, 0, 30, 0); gg.addColorStop(0, 'rgba(214,240,255,.1)'); gg.addColorStop(.45, 'rgba(214,242,255,.85)'); gg.addColorStop(1, '#ffffff');
          ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(8, 5.4); ctx.lineTo(-24, 2.4); ctx.lineTo(-24, -2.4); ctx.lineTo(8, -5.4); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.shadowBlur = 0;
        } });
      }
    }
  };

  /* ---- 캐릭터별 투사체/비행 (VFX.shot 훅에서 호출) ---- */
  function charShot(u, sk, key, from, to, style, dur) {
    try {
      const id = u.charId, sp = SPD();
      const F = () => from, T = () => to;
      if (id === 'sira') {
        if (key === 'basic') {
          const d = 200 / sp;
          V22FX.flight(F, T, d, { shape: 'card', color: '#ffd77a', tail: 15 });
          return { style: 'v22', dur: d, opts: {} };
        }
        /* 부적·멸 — 주홍 인장 부적이 직선으로 쫙 */
        const d2 = 300 / sp;
        V22FX.flight(F, T, d2, { shape: 'card', color: '#ffb060', scale: 1.25, tail: 19 });
        V22FX.later(d2 + 8, () => {
          V22FX.ring(T, { color: '#ff7a4a', color2: '#ffe6a8', r0: 20, r1: 156, life: 580, lw: 6, rings: 3 });
          V22FX.sparks(T, { colors: ['#ffe07a', '#ff7a4a', '#ff3d2a'], n: 22, sp: 5.8 });
          V22FX.flash(T, '#ff9a5c', 90, 360);
        });
        return { style: 'v22', dur: d2, opts: {} };
      }
      if (id === 'hiromasa') {
        const d = (key === 'skill2' ? 190 : 185) / sp;
        V22FX.flight(F, T, d, { shape: 'arrow', color: key === 'skill2' ? '#ffb86a' : '#ffd98a', tail: 15 });
        return { style: 'v22', dur: d, opts: {} };
      }
      if (id === 'tenmaru') {
        const d = 230 / sp;
        V22FX.flight(F, T, d, { shape: 'feather', color: '#ffd27a', tail: 14 });
        return { style: 'v22', dur: d, opts: {} };
      }
      if (id === 'akatsuki') {
        if (key === 'skill') {
          const d = 330 / sp;
          V22FX.flight(F, T, d, { shape: 'bolt', color: '#b47cff', tail: 12 });
          return { style: 'v22', dur: d, opts: {} };
        }
        const d = 200 / sp;
        V22FX.flight(F, T, d, { shape: 'flame', color: key === 'ult' ? '#ff6a8a' : '#a86cff', tail: 13 });
        return { style: 'v22', dur: d, opts: {} };
      }
      if (id === 'mio') {
        const d = 210 / sp;
        V22FX.flight(F, T, d, { shape: key === 'ult' ? 'flame' : 'ghost', color: key === 'ult' ? '#ff7ab0' : '#6cf0d8', tail: 13 });
        return { style: 'v22', dur: d, opts: {} };
      }
      if (id === 'zashiki') {
        const d = 240 / sp;
        V22FX.flight(F, T, d, { shape: 'ghost', color: '#6fe0ff', tail: 14, scale: 1.12 });
        return { style: 'v22', dur: d, opts: {} };
      }
      if (id === 'yukino') {
        V22FX.iceSpears(F, T, dur, { n: 3 });
        return null;
      }
      if (id === 'kagura') {
        /* 영매-지옥나비 — 보랏빛 나비 떼가 적 전체로 */
        const d = 320 / sp;
        V22FX.butterflies(F, T, { color: '#c988ff', color2: '#ff9ae0', dur: d, n: 7 });
        V22FX.later(d + 6, () => {
          V22FX.ring(T, { color: '#b47cff', color2: '#ffb0e8', r0: 18, r1: 156, life: 640, lw: 6, rings: 3 });
          V22FX.sparks(T, { colors: ['#d4b0ff', '#ff9ae0', '#7a48e0'], n: 20, shape: 'petal', g: 0.04, sp: 5 });
          V22FX.sigil(T, { kind: 'wheel', color: '#b47cff', color2: '#ff9ae0', maxR: 100, life: 900 });
        });
        return { style: 'v22', dur: d, opts: {} };
      }
    } catch (e) { console.warn('v22 charShot', e); }
    return null;
  }

  /* ---- 스킬 발동 시각 — 기 모으기(예비 동작)와 즉발 공격의 타이밍 ---- */
  function hitTimes(hits, sp) {
    const out = []; let t = 480; for (let i = 0; i < (hits || 1); i++) { out.push(t / sp); t += 630; } return out;
  }
  function aliveFoes() { try { return aliveOf('enemy').filter(e => !e.dead); } catch (e) { return []; } }
  function aliveMates() { try { return aliveOf('ally').filter(a => !a.dead); } catch (e) { return []; } }
  function enemyCentroid() {
    try { const f = aliveFoes(); if (!f.length) return null; let x = 0; y = 0; f.forEach(e => { const p = V22FX.tpos(e); x += p.x; y += p.y; }); return { x: x / f.length, y: y / f.length }; } catch (e) { return null; }
  }
  const FX_COLOR = { sira: '#ffd77a', kagura: '#c988ff', hiromasa: '#ffd98a', tenmaru: '#ffd27a', akatsuki: '#b47cff', yukino: '#9fe0ff', ubume: '#cfeeee', mio: '#ff8ad0', zashiki: '#6fe0ff', yama: '#ffd98a', oni: '#ff6a4a' };

  function fxOnCast(u, kind) {
    try {
      if (!u || !CUR.u || CUR.u !== u) return;
      const id = u.charId || ''; const sk = CUR.sk || {}; const key = CUR.key || 'basic';
      if (u.side !== 'ally' || !id) return;
      const sp = SPD();
      const P = () => V22FX.tpos(u);
      const col = FX_COLOR[id] || '#ffe1a0';
      logEv({ ev: 'cast', char: id, key: key, kind: kind });
      window.__v22LastCast = { char: id, key: key, kind: kind, name: sk.name || '', at: Date.now() };
      const tgt = () => (CUR.target && !CUR.target.dead) ? CUR.target : (aliveFoes()[0] || u);
      /* 스킬 시전 카메라 — 시전자 → 타깃 방향 부드러운 줌인/패닝 후 복귀 */
      if (key !== 'basic' && sk.kind !== 'heal') { try { v22CamFocus(u, tgt(), { zoom: key === 'ult' ? 0.15 : 0.11, hold: key === 'ult' ? 850 : 700 }); } catch (e) { } }
      /* 공통 예비 동작 */
      if (sk.kind === 'buff') {
        aliveMates().forEach((a, i) => V22FX.later(i * 60, () => {
          V22FX.rays(() => V22FX.tpos(a), { color: col, life: 920 });
          V22FX.ring(() => V22FX.tpos(a), { color: col, color2: '#fff6d8', r0: 12, r1: 96, life: 700, lw: 5 });
        }));
        const cen = enemyCentroid(); if (cen) V22FX.sigil(cen, { kind: id === 'yama' ? 'star' : 'yin', color: col, color2: '#fff1cf', maxR: 140, life: 1100 });
        V22FX.flash(P, col, 72, 360);
        return;
      }
      if (sk.kind === 'shield') {
        const list = (sk.target === 'self') ? [u] : aliveMates();
        list.forEach((a, i) => V22FX.later(i * 55, () => {
          V22FX.sigil(() => V22FX.tpos(a), { kind: id === 'yukino' ? 'star' : 'hex', color: col, color2: '#ffffff', maxR: 106, life: 1200, spin: 0.7 });
          V22FX.ring(() => V22FX.tpos(a), { color: col, color2: '#ffffff', r0: 14, r1: 112, life: 780, lw: 5 });
        }));
        V22FX.flash(P, col, 80, 380);
        return;
      }
      if (sk.kind === 'debuff') { V22FX.charge(P, id === 'kagura' ? '#b47cff' : '#ff9a5c', 200 / sp, 30); return; }
      if (sk.kind === 'heal') { V22FX.rays(P, { color: '#a8f0c8' }); return; }
      /* 피해 스킬 — 예비 동작 */
      switch (id) {
        case 'sira': V22FX.charge(P, '#ffd77a', 150 / sp, 24); break;
        case 'kagura': V22FX.charge(P, '#c988ff', 150 / sp, 24); break;
        case 'hiromasa': {
          V22FX.charge(P, '#ffd98a', 140 / sp, 23);
          if (key === 'skill') {
            const times = hitTimes(3, sp);
            for (let h = 0; h < 3; h++) V22FX.later(Math.max(20, times[h] - 190 / sp), () => {
              const tg = tgt(); if (!tg) return;
              V22FX.flight(P, () => V22FX.tpos(tg), 190 / sp, { shape: 'arrow', color: '#ffd98a', tail: 15 });
            });
          }
          break;
        }
        case 'tenmaru': V22FX.charge(P, '#ffd27a', 150 / sp, 26); V22FX.vortex(P, { color: '#ffd27a', r: 64, life: 520, n: 8, sy: 0.9 }); break;
        case 'akatsuki': if (key === 'skill') { V22FX.charge(P, '#b47cff', 300 / sp, 22); V22FX.flash(P, '#b47cff', 44, 320); } else V22FX.charge(P, key === 'ult' ? '#ff6a8a' : '#b47cff', 180 / sp, 16); break;
        case 'yukino': {
          if (key === 'ult' || kind === 'blizzard') {
            V22FX.ring(P, { color: '#9fe0ff', color2: '#ffffff', r0: 16, r1: 210, life: 1180, lw: 6, rings: 3 });
            const cen = enemyCentroid(); if (cen) V22FX.sigil(cen, { kind: 'star', color: '#bfe8ff', color2: '#ffffff', maxR: 150, life: 1700, spin: 0.6 });
          }
          V22FX.charge(P, '#9fe0ff', 150 / sp, 24); break;
        }
        case 'ubume': {
          V22FX.charge(P, '#cfeeee', 150 / sp, 24);
          const hits = sk.hits || 1; const times = hitTimes(hits, sp);
          for (let h = 0; h < hits; h++) V22FX.later(Math.max(30, times[h] - 120 / sp), () => {
            const list = (sk.target === 'all') ? aliveFoes() : [tgt()].filter(Boolean);
            list.forEach((t, i) => V22FX.later(i * 45, () => {
              V22FX.slash(() => V22FX.tpos(t), { color: h % 2 ? '#ffd9a0' : '#eafffc', angle: (h % 2 ? -0.35 : 0.28), len: 176, w: 11, life: 430 });
              V22FX.slash(() => V22FX.tpos(t), { color: '#9fe8e0', angle: (h % 2 ? 0.22 : -0.22), len: 146, w: 7, life: 390, delay: 50 });
              V22FX.sparks(() => V22FX.tpos(t), { colors: ['#eafcff', '#9fe8e0', '#ffd9a0'], n: 7, shape: 'feather', sp: 4.2, delay: 60 });
            }));
          });
          break;
        }
        case 'mio': V22FX.charge(P, '#ff8ad0', 140 / sp, key === 'basic' ? 22 : 26); break;
        case 'zashiki': V22FX.charge(P, '#6fe0ff', 150 / sp, 24); break;
        case 'yama': V22FX.charge(P, '#ffd98a', 130 / sp, 22); break;
        case 'oni': V22FX.charge(P, '#ff6a4a', 150 / sp, 26); break;
      }
    } catch (e) { console.warn('v22 fxOnCast', e); }
  }

  /* ---- 명중 — 캐릭터별 충격/파열 (여운 포함) ---- */
  function fxOnHit(u, t, sk, style, isUlt, isAlly) {
    try {
      if (!u || !t) return;
      const id = u.charId || '';
      const key = (CUR.u === u && CUR.key) ? CUR.key : keyOf(u, sk);
      const T = () => V22FX.tpos(t);
      const sp = SPD();
      const crit = !!(window.__v19LastCalc && window.__v19LastCalc.t === t && window.__v19LastCalc.crit);
      if (u.side === 'ally' && id) {
        switch (id) {
          case 'sira': {
            if (key === 'basic') {
              V22FX.sigil(T, { kind: 'yin', color: '#ffd98a', color2: '#ff7a4a', maxR: 112, life: 820, dy: 16 });
              V22FX.ring(T, { color: '#ffd77a', color2: '#fff4cf', r0: 12, r1: 108, life: 480, lw: 5 });
              V22FX.sparks(T, { colors: ['#fff0b0', '#ffd76a', '#ffb347'], n: 16, sp: 5 });
            } else {
              V22FX.sparks(T, { colors: ['#ffe07a', '#ff7a4a', '#ff3d2a'], n: 20, sp: 5.6 });
              V22FX.flash(T, '#ff9a5c', 84, 340);
            }
            break;
          }
          case 'kagura': if (key === 'basic') { V22FX.slash(T, { color: '#c988ff', angle: 0.16, len: 152, w: 9 }); V22FX.sparks(T, { colors: ['#d4b0ff', '#ff9ae0'], n: 8, shape: 'petal', g: 0.03, sp: 3.8 }); } break;
          case 'hiromasa': {
            if (key === 'skill') { V22FX.ring(T, { color: '#ffd98a', color2: '#fff4cf', r0: 8, r1: 74, life: 350, lw: 3 }); V22FX.sparks(T, { colors: ['#ffe9a8', '#ffb347'], n: 8, sp: 4 }); }
            else { V22FX.ring(T, { color: '#ffd98a', color2: '#fff4cf', r0: 10, r1: 88, life: 400, lw: 4 }); V22FX.sparks(T, { colors: ['#ffe9a8', '#ffb347'], n: 10, sp: 4.4 }); }
            break;
          }
          case 'tenmaru': {
            V22FX.vortex(T, { color: '#ffd27a', r: 94, life: 700, n: 14 });
            V22FX.ring(T, { color: '#ffd98a', color2: '#fff6d8', r0: 14, r1: 104, life: 470, lw: 5 });
            V22FX.sparks(T, { colors: ['#ffe9a8', '#ffd27a', '#ffffff'], n: 18, shape: 'feather', sp: 5.5 });
            break;
          }
          case 'akatsuki': {
            if (key === 'skill') {
              V22FX.giantHand(T, { color: '#b47cff', color2: '#ffb0e8', scale: 1.35, clench: 300 / sp, dir: -1 });
              V22FX.ring(T, { color: '#b47cff', color2: '#ffe0ff', r0: 20, r1: 216, life: 640, lw: 7, rings: 3, delay: 300 / sp });
              V22FX.sparks(T, { colors: ['#d4b0ff', '#ff9ae0', '#7a48e0'], n: 22, shape: 'ember', sp: 6, delay: 300 / sp });
            } else if (key === 'ult') {
              V22FX.ring(T, { color: '#ff6a8a', color2: '#ffe0ff', r0: 16, r1: 150, life: 540, lw: 6 });
              V22FX.sparks(T, { colors: ['#ff8ab0', '#ff5a7a', '#3a1030'], n: 18, shape: 'ember', sp: 5.6 });
              V22FX.sigil(T, { kind: 'wheel', color: '#ff6a8a', color2: '#ffb0e8', maxR: 96, life: 820 });
            } else {
              V22FX.ring(T, { color: '#b47cff', color2: '#ffe0ff', r0: 12, r1: 96, life: 430, lw: 4 });
              V22FX.sparks(T, { colors: ['#d4b0ff', '#7a48e0'], n: 12, shape: 'ember', sp: 4.6 });
            }
            break;
          }
          case 'yukino': {
            V22FX.ring(T, { color: '#9fe0ff', color2: '#ffffff', r0: 10, r1: 92, life: 430, lw: 4 });
            V22FX.sparks(T, { colors: ['#d8f2ff', '#9fd8ff', '#ffffff'], n: 12, shape: 'shard', sp: 4.6 });
            break;
          }
          case 'ubume': V22FX.ring(T, { color: '#cfeeee', r0: 10, r1: 66, life: 340, lw: 3 }); break;
          case 'mio': {
            if (key === 'basic') { V22FX.claw(T, { color: '#ff9a5c' }); V22FX.sparks(T, { colors: ['#ffd0e8', '#ff8ab0'], n: 8, shape: 'petal', g: 0.03, sp: 3.6 }); }
            else { V22FX.claw(T, { color: key === 'ult' ? '#ff6a9a' : '#ff9a5c', angle: -0.55 }); V22FX.ring(T, { color: '#ff9ad0', color2: '#ffe0f0', r0: 12, r1: 100, life: 430, lw: 4 }); V22FX.sparks(T, { colors: ['#ffd0e8', '#ff7ab0', '#fff0c0'], n: 14, shape: 'petal', g: 0.03, sp: 4.4 }); }
            break;
          }
          case 'zashiki': {
            V22FX.ring(T, { color: '#7fe4ff', color2: '#eaffff', r0: 10, r1: 96, life: 440, lw: 5 });
            V22FX.sparks(T, { colors: ['#bff3ff', '#6fd8ff', '#eaffff'], n: 14, shape: 'ember', g: -0.02, sp: 4.4 });
            V22FX.flash(T, '#6fd8ff', 62, 320);
            if (key === 'basic' && B && Math.random() < 0.5) {
              const b0 = B.dokko; B.dokko = Math.min(8, B.dokko + 1);
              if (B.dokko > b0) {
                try { renderDokko(); } catch (e) { }
                try { popText(u, '도깨비불 +1', 'soul'); } catch (e) { }
                V22FX.ring(() => V22FX.tpos(u), { color: '#66dcff', r0: 10, r1: 64, life: 440, lw: 3 });
              }
              window.__v22ZashikiFlameProc = { at: Date.now(), dokko: B.dokko };
            }
            break;
          }
          case 'yama': if (key === 'basic') { V22FX.ring(T, { color: '#ffd98a', color2: '#ffffff', r0: 10, r1: 80, life: 380, lw: 4 }); V22FX.sparks(T, { colors: ['#ffe9a8', '#fff0c0'], n: 9, sp: 4.2 }); } break;
          case 'oni': {
            const big = key === 'ult';
            V22FX.ring(T, { color: '#ff5a3a', color2: '#ffd0a0', r0: 16, r1: big ? 190 : 108, life: big ? 640 : 470, lw: 7, rings: big ? 3 : 2 });
            V22FX.sparks(T, { colors: ['#ff7a4a', '#ffc070', '#ffe6c0'], n: big ? 20 : 12, sp: big ? 6 : 4.8 });
            V22FX.flash(T, '#ff6a4a', big ? 84 : 48, 320);
            if (big) { V22FX.sealStamp(T, '挑', '#ff4a3a', 78, 130); }
            break;
          }
        }
        if (crit) V22FX.ring(T, { color: '#ffe1a0', color2: '#ffffff', r0: 16, r1: 110, life: 440, lw: 5 });
      } else if (u.side === 'enemy') {
        V22FX.ring(T, { color: '#ff9a5a', color2: '#ffe0c0', r0: 8, r1: 62, life: 360, lw: 3 });
        V22FX.sparks(T, { colors: ['#ffd0a0', '#ff9a5a'], n: 7, sp: 4 });
      }
      window.__v22LastHit = { char: id || 'enemy', key: key, crit: crit, target: t.uid, at: Date.now() };
      logEv({ ev: 'hit', char: id || 'enemy', key: key, crit: crit });
      try { if (u.side === 'ally') v22FeelHit(u, sk, key, crit); } catch (e) { }
    } catch (e) { console.warn('v22 fxOnHit', e); }
  }

  /* ---- 자목동자 「화풀이」 — 처치 시 잉여 피해 전이(각성 100% · 기본 50%) ---- */
  async function v22Harae(u, t, overkill) {
    try {
      if (!B || B.over || B._v22InHarae) return;
      const aw = isAwakened('akatsuki'); const ratio = aw ? 1.0 : 0.5;
      let base = Math.round(Math.max(0, overkill) * ratio);
      const minBase = Math.round((u.atk || 0) * 0.4);
      if (base < minBase) base = minBase;
      const foes = aliveOf('enemy').filter(e => e !== t && !e.dead);
      if (!foes.length) return;
      B._v22InHarae = true;
      try { popText(u, '화풀이!', 'crit'); } catch (e) { }
      const hits = [];
      for (const e of foes) {
        const d = Math.max(1, Math.round(base * (1 - (e.def || 0) / ((e.def || 0) + 520))));
        const ap = applyDamage(e, d);
        hits.push({ uid: e.uid, name: e.name, dmg: ap.loss, absorbed: ap.absorbed, dead: e.hp <= 0 });
        try {
          V22FX.ring(() => V22FX.tpos(e), { color: '#b47cff', color2: '#ffb0e8', r0: 16, r1: 134, life: 580, lw: 6 });
          V22FX.sparks(() => V22FX.tpos(e), { colors: ['#d4b0ff', '#7a48e0', '#ff9ae0'], n: 14, shape: 'ember', sp: 5.4 });
          V22FX.flash(() => V22FX.tpos(e), '#8a5cff', 70, 360);
        } catch (err) { }
        try { popText(e, '화풀이 ' + ap.loss, 'crit'); } catch (err) { }
        try { refreshUnit(e); } catch (err) { }
        try { onUnitDamaged(e); } catch (err) { }
        if (e.hp <= 0 && !e.dead) { try { startKO(e); } catch (err) { } }
      }
      window.__v22LastHarae = { by: 'akatsuki', aw: aw, ratio: ratio, overkill: overkill, base: base, hits: hits, at: Date.now() };
      logEv({ ev: 'harae', aw: aw, n: foes.length, base: base });
      await sl(300);
      try { if (B && !B.over) checkEnd(); } catch (e) { }
    } catch (e) { console.warn('v22 harae', e); }
    finally { if (B) B._v22InHarae = false; }
  }

  /* ---- 고획조 「협공」 — 아군 평타 시 30% 확률(최고 공격력이면 우초: 확률 90% · 위력 2배) ---- */
  async function v22Chase(ub, target, ucho) {
    if (!B || B.over || B._v22InChase || !target || target.dead || !ub || ub.dead) return;
    B._v22InChase = true;
    try {
      const sk = SK({ name: '협공', kind: 'dmg', mult: ucho ? 1.6 : 0.8, hits: 1, target: 'one', fx: 'slash', vfx: 'slash', cost: 0, energy: 0 });
      sk.key = 'chase';
      window.__v22LastChase = { by: 'ubume', target: target.uid, ucho: !!ucho, mult: sk.mult, at: Date.now() };
      logEv({ ev: 'chase', ucho: !!ucho });
      try { popText(ub, ucho ? '협공 · 우초!' : '협공!', 'tag'); } catch (e) { }
      try { showCutin(ub, sk, false); } catch (e) { }
      await performAction(ub, sk, target);
    } catch (e) { console.warn('v22 chase', e); }
    finally { B._v22InChase = false; }
  }

  /* ---- Battle3D.cast 훅: 예비 동작 ---- */
  try {
    const _v22B3Cast = Battle3D.cast;
    Battle3D.cast = function (u, kind) {
      const r = _v22B3Cast.call(this, u, kind);
      try { fxOnCast(u, kind); } catch (e) { console.warn('v22 cast fx', e); }
      return r;
    };
  } catch (e) { console.warn('v22 cast hook', e); }

  /* ---- resolveHit 훅: 명중 이펙트 + 자목동자 화풀이 ---- */
  try {
    const _v22ResolveHit = resolveHit;
    resolveHit = async function (u, t, sk, style, isUlt, isAlly) {
      const wasAlive = !!(t && !t.dead);
      const hp0 = t ? t.hp : 0;
      const pr = _v22ResolveHit(u, t, sk, style, isUlt, isAlly);
      try { fxOnHit(u, t, sk, style, isUlt, isAlly); } catch (e) { console.warn('v22 fxOnHit call', e); }
      try {
        if (wasAlive && t && t.dead && u && u.side === 'ally' && u.charId === 'akatsuki' && sk && sk.kind === 'dmg' && !B._v22InHarae) {
          const lc = window.__v19LastCalc;
          const dealt = (lc && lc.t === t && lc.dmg) ? lc.dmg : Math.max(1, hp0);
          const over = Math.max(0, dealt - hp0);
          V22FX.later(180 / SPD(), () => { v22Harae(u, t, over); });
        }
      } catch (e) { console.warn('v22 harae check', e); }
      return pr;
    };
  } catch (e) { console.warn('v22 resolveHit hook', e); }

  /* ---- VFX.shot 훅: 모든 투사체를 직선으로(포물선 제거) + 캐릭터별 비행체 ---- */
  try {
    const _v22Shot = VFX.shot;
    VFX.shot = function (from, to, style, dur, opts) {
      let st = style, d = dur, op = Object.assign({}, opts || {});
      try {
        const u = CUR.u;
        if (!u && !VFX.shot._warn) { VFX.shot._warn = 1; console.warn('v22 shot: CUR.u empty @' + style + '/' + dur); }
        if (u && u.side === 'ally' && u.charId) {
          const r = charShot(u, CUR.sk, CUR.key, from, to, style, dur);
          if (r) { if (r.style) st = r.style; if (r.dur) d = r.dur; if (r.opts) op = Object.assign(op, r.opts); }
        }
        op.straight = true;   /* v2.2: 투사체는 전부 직선 — 포물선 호 없음 */
      } catch (e) { console.warn('v22 shot override err', e); }
      const pr = _v22Shot.call(this, from, to, st, d, op);
      try {
        const sh = this.shots && this.shots.length ? this.shots[this.shots.length - 1] : null;
        V22FX.lastShot = {
          char: (CUR.u && CUR.u.charId) || (CUR.u ? 'enemy' : ''), key: CUR.key || '', style: st, dur: Math.round(d), straight: !!op.straight,
          from: { x: Math.round(from.x), y: Math.round(from.y) }, to: { x: Math.round(to.x), y: Math.round(to.y) },
          ctrl: sh ? { x: Math.round(sh.ctrl.x), y: Math.round(sh.ctrl.y) } : null, at: Date.now()
        };
        logEv({ ev: 'shot', char: V22FX.lastShot.char, key: V22FX.lastShot.key, dur: V22FX.lastShot.dur, straight: true });
      } catch (e) { }
      return pr;
    };
  } catch (e) { console.warn('v22 shot hook', e); }

  /* ---- performAction 래퍼: 고획조 협공 트리거 (v22 performAction 훅 뒤에 체인) ---- */
  try {
    const _v22PerformAction2 = performAction;
    performAction = async function (u, sk, target) {
      const r = await _v22PerformAction2(u, sk, target);
      try {
        if (u && u.side === 'ally' && u.charId && sk && sk === u.kit.basic && u.charId !== 'ubume' && B && !B.over && !B._v22InChase && target && !target.dead) {
          const ub = B.allies.find(a => a && a.charId === 'ubume' && !a.dead);
          if (ub) {
            const alive = B.allies.filter(a => a && !a.dead);
            const top = alive.slice().sort((a, b) => (b.atk || 0) - (a.atk || 0))[0];
            const ucho = !!(top && top.charId === 'ubume');
            const chance = ucho ? 0.90 : 0.30;
            window.__v22ChaseRoll = { from: u.charId, chance: chance, ucho: ucho, at: Date.now() };
            if (Math.random() < chance) V22FX.later(140 / SPD(), () => { v22Chase(ub, target, ucho); });
          }
        }
      } catch (e) { console.warn('v22 chase trigger', e); }
      return r;
    };
  } catch (e) { console.warn('v22 performAction chase hook', e); }

  /* =================================================================
     PART 4 — 한국판 원작 표기 통일(캐릭터·스킬·맵/던전) + 한글 대사 + 언어(한국어/日本語)
     ================================================================= */
  const NAME_TABLE = {
    chars: {
      sira: { ko: '아베노 세이메이', ja: '安倍晴明' },
      kagura: { ko: '카구라', ja: '神楽' },
      hiromasa: { ko: '미나모토노 히로마사', ja: '源博雅' },
      tenmaru: { ko: '다이텐구', ja: '大天狗' },
      akatsuki: { ko: '자목동자', ja: '茨木童子' },
      yukino: { ko: '설녀', ja: '雪女' },
      ubume: { ko: '고획조', ja: '姑獲鳥' },
      mio: { ko: '삼미호', ja: '三尾の狐' },
      zashiki: { ko: '좌부동자', ja: '座敷童子' },
      yama: { ko: '산토끼', ja: '山兎' },
      oni: { ko: '적도깨비', ja: '天邪鬼赤' },
      kohaku: { ko: '코하쿠', ja: 'コハク' }
    },
    skills: {
      sira: { basic: { ko: '기본 술식', ja: '基本呪術' }, skill: { ko: '부적·멸', ja: '符呪・滅' }, skill2: { ko: '언령·성', ja: '言霊・星' }, ult: { ko: '언령·수', ja: '言霊・水' } },
      kagura: { basic: { ko: '우산 공격', ja: '傘攻撃' }, skill: { ko: '영매·질풍', ja: '霊媒・疾風' }, skill2: { ko: '소환·우산', ja: '召喚・傘' }, ult: { ko: '영매·지옥나비', ja: '霊媒・地獄蝶' } },
      hiromasa: { basic: { ko: '파마의 화살', ja: '破魔の矢' }, skill: { ko: '삼연살', ja: '三連射' }, skill2: { ko: '연속 발사', ja: '連続発射' }, ult: { ko: '비술·표안', ja: '秘術・表安' } },
      tenmaru: { basic: { ko: '바람 공격', ja: '風撃' }, skill: { ko: '날개의 칼날', ja: '羽の刃' }, ult: { ko: '칼날 폭풍', ja: '刃の嵐' } },
      akatsuki: { basic: { ko: '흑염', ja: '黒炎' }, skill: { ko: '지옥의 손', ja: '地獄の手' }, ult: { ko: '화풀이', ja: '八つ当たり' } },
      yukino: { basic: { ko: '눈덩이', ja: '雪玉' }, skill: { ko: '얼음 갑옷', ja: '氷の鎧' }, ult: { ko: '눈보라', ja: '吹雪' } },
      ubume: { basic: { ko: '우산검', ja: '傘剣' }, skill: { ko: '승천 베기', ja: '昇天斬り' }, ult: { ko: '협공', ja: '協攻' } },
      mio: { basic: { ko: '꼬리치기', ja: '尻尾打ち' }, skill: { ko: '유혹', ja: '誘惑' }, ult: { ko: '분노 폭발', ja: '怒り爆発' } },
      zashiki: { basic: { ko: '영혼의 불꽃', ja: '魂の炎' }, skill: { ko: '전화위복', ja: '転禍為福' }, ult: { ko: '복운번영', ja: '福運繁栄' } },
      yama: { basic: { ko: '훈계', ja: '訓戒' }, skill: { ko: '토끼춤', ja: '兎踊り' }, ult: { ko: '행운의 고리', ja: '幸運の環' } },
      oni: { basic: { ko: '육탄전차', ja: '肉弾戦車' }, skill: { ko: '도발', ja: '挑発' }, ult: { ko: '분노', ja: '憤怒' } }
    }
  };
  const CHAPTER_JA = { 1: '雀の怪談', 2: '幸福の彼方', 3: '鳳凰の森の占星術師', 4: '橋の上の雨女', 5: '黒夜山の髪喰い', 6: '非夢似夢', 7: '鯉の美しさ', 8: '桜と桃の花', 9: '真夜中の騒動', 10: '誰がために酔う', 11: '紅く染まる紅葉の森', 12: 'もう一人の晴明', 13: '矢と弓道', 14: '夢の中の出会い', 15: '冥界の門', 16: '冥界の審判', 17: '陰陽逆転', 18: '陰陽の理' };
  const DUNGEON_NAME = {
    soul: { ko: '어혼 던전 · 야마타노오로치', ja: '御魂ダンジョン・ヤマタノオロチ' },
    awaken: { ko: '각성의 탑', ja: '覚醒の塔' },
    breach: { ko: '결계 돌파', ja: '結界突破' },
    hyakki: { ko: '백귀야행', ja: '百鬼夜行' }
  };
  const DUNGEON_TAB_NAME = {
    story: { ko: '메인 스토리', sub_ko: '제1장 ~ 제18장', ja: 'メインストーリー', sub_ja: '第1章〜第18章' },
    awaken: { ko: '각성의 탑', sub_ko: '업화륜 · 수령리 · 풍전부 · 천뢰고', ja: '覚醒の塔', sub_ja: '業火輪・水霊璃・風旋府・天雷鼓' },
    soul: { ko: '어혼 던전', sub_ko: '야마타노오로치 1~10층', ja: '御魂ダンジョン', sub_ja: 'ヤマタノオロチ 1〜10層' },
    breach: { ko: '결계 돌파', sub_ko: '음양료 협동', ja: '結界突破', sub_ja: '陰陽寮協力' },
    hyakki: { ko: '백귀야행', sub_ko: '백귀의 행렬', ja: '百鬼夜行', sub_ja: '百鬼の行列' }
  };
  const ENTRY_LINES_JA = {
    sira: '符が一枚あれば十分だ。月の下へ参ろう。',
    kagura: '疾風よ——この袖に舞い降りよ。',
    hiromasa: '破魔の矢は闇を射抜く。',
    tenmaru: '大いなる風は、この翼の先から始まる。',
    akatsuki: 'この片腕で、天まで届いてみせよう。',
    yukino: '雪が降れば…わたくしから参ります。',
    ubume: 'この羽の下に、母の刃が宿っている。',
    mio: 'あら、わたくしを誘惑してみる?',
    zashiki: '少し運を借りますね。鬼火はわたくしが灯します!',
    yama: '餅つきで忙しいんです! 兎踊り、一丁いきますよ!',
    oni: 'へっへっ、わしの金棒を味わえー!'
  };
  const SUMMON_KO = {
    sira: '「月の光よ、我と共にあれ。」→「달빛이여, 나와 함께하라.」',
    kagura: '「이 몸을 부른 건가요? 우산 아래로 들어오세요.」',
    hiromasa: '「활시위는 이미 당겨졌다. 어디로 쏘면 되지?」',
    tenmaru: '「큰 바람이 내 이름을 불렀군.」',
    akatsuki: '「이 한 팔, 부름에 응하마.」',
    yukino: '「눈이 그치지 않는 밤이군요. 함께 가겠습니다.」',
    ubume: '「아이를 지키는 어미의 깃털, 여기 있소.」',
    mio: '「어머, 나 같은 여우를 불러? 재미있는 밤이 되겠네.」',
    zashiki: '「잠시 운 좀 빌려 드릴게요.」',
    yama: '「달방아 다 찧었어요! 이제 놀러 가요!」',
    oni: '「히힛, 나 부르셨어요?」'
  };
  const SUMMON_JA = {
    sira: '「月の光よ、我と共にあれ。」',
    kagura: '「この身を呼んだか。傘の下へお入り。」',
    hiromasa: '「弓はすでに引かれた。どこへ射ようか。」',
    tenmaru: '「大いなる風が我が名を呼んだか。」',
    akatsuki: '「この片腕、呼応せん。」',
    yukino: '「雪の止まぬ夜ですね。ご一緒に参ります。」',
    ubume: '「子を守る母の羽、ここにあり。」',
    mio: '「あら、狐なんて呼んで? 面白い夜になりそうね。」',
    zashiki: '「少し運をお借りしますね。」',
    yama: '「餅つきは終わりました! さあ遊びましょう!」',
    oni: '「へへっ、わしを呼んだか?」'
  };
  const UI_JA = {
    /* 독·메뉴 */
    '도감': '図鑑', '진법': '陣法', '음양료': '陰陽寮', '상점': '商店', '임무': '任務', '친구': '友達', '음양술': '陰陽術', '식신 목록': '式神一覧', '食神': '式神',
    /* 입장/타이틀 */
    '달빛 아래, 백귀의 기록': '月光の下、百鬼の記録', '図談録 · 달빛의 뜰': '図談録 · 月光の庭', '달빛 서원 입장': '月光書院へ入場',
    '아이디와 비밀번호로 나만의 달빛 기록을 이어가세요': 'IDとパスワードで自分だけの月光の記録を続けよう',
    '로그인': 'ログイン', '회원가입': '新規登録', '아이디': 'ID', '비밀번호': 'パスワード', '이어하기': '続ける',
    '이 기기에만 저장되는 로컬 계정 · 아이디별로 기록이 따로 보관되며 바뀔 때마다 자동 저장됩니다': 'この端末だけに保存されるローカルアカウント・IDごとに記録が保存されます',
    '예: 세이메이': '例: 晴明',
    /* 정원 */
    '탐험': '探索', '마을': '村', '소환': '召喚', '내 프로필 ▸': 'マイプロフィール ▸', '새내기 음양사': '新米陰陽師', '로그아웃': 'ログアウト',
    '← 마을로': '← 村へ', '닫기': '閉じる', '확인': '確認', '취소': 'キャンセル',
    /* 탐험 */
    '메인 스토리': 'メインストーリー', '각성의 탑': '覚醒の塔', '각성 던전': '覚醒の塔', '어혼 던전': '御魂ダンジョン', '결계 돌파': '結界突破', '백귀야행': '百鬼夜行',
    '제1장 ~ 제18장': '第1章〜第18章', '각성 재료': '覚醒素材', '음양료 협동': '陰陽寮協力', '백귀의 행렬': '百鬼の行列',
    '입장': '入場', '도전': '挑戦', '재도전': '再挑戦', '여정': '旅路', '달빛 아래 백귀의 흔적을 쫓는다': '月光の下、百鬼の痕跡を追う',
    /* 설정 */
    '설정': '設定', '도담록': '道談録', '사운드 · 음소거': 'サウンド・消音', '배경음(BGM) 음량': 'BGM音量', '효과음(SFX) 음량': '効果音音量',
    '화면 흔들림': '画面揺れ', '마을 풍경': '村の景色', '세이브 백업': 'セーブのバックアップ', '세이브 복원': 'セーブの復元', '저장': '保存',
    '계정 · 자동 로그인': 'アカウント・自動ログイン', '게임 정보': 'ゲーム情報', '처음부터': '最初から', '언어': '言語',
    '한국어': '韓国語', '소리 켜짐': '音 ON', '소리 꺼짐': '音 OFF', '변경': '変更', 'JSON 내보내기': 'JSON書き出し', 'JSON 불러오기': 'JSON読み込み',
    '지금 저장': '今すぐ保存', '초기화': '初期化', '정말 초기화?': '本当に初期化?',
    '끄면 배경음·효과음·보이스가 모두 멈춥니다': '消すとBGM・効果音・ボイスがすべて止まります',
    '마을·전투 배경음악': '村・戦闘のBGM', '타격음·보이스·종이 소리': '打撃音・ボイス・紙の音',
    '진행 상황은 이 기기의 계정에 자동 저장됩니다': '進行状況はこの端末のアカウントに自動保存されます',
    /* 전투 */
    '수동': '手動', '자동': '自動', '메뉴': 'メニュー', '월드 채팅': 'ワールドチャット', '전투 준비': '戦闘準備', '준비': '準備', '나가기': '出る',
    '승리': '勝利', '패배': '敗北', '출전 식신': '出撃式神', '관전 식신': '観戦式神', '최대 3명': '最大3体', '최대 2명 · 경험치 공유': '最大2体・経験値共有',
    '빈 자리': '空き枠', '출전': '出撃', '관전': '観戦', '다시 소환': '再召喚', '계속하기': '続ける', '다시하기': 'やり直し', '퇴장': '退出',
    '다시 도전': '再挑戦', '돌아가기': '戻る', '건너뛰기 ▸': 'スキップ ▸', '터치해서 계속하기 ▸': 'タッチして続ける ▸', '적': '敵',
    '기본 공격': '基本攻撃', '스킬': 'スキル', '보조': '補助', '필살': '必殺', '패시브': 'パッシブ', '전투 일시정지': '戦闘一時停止',
    '계속하기': '続ける', '전투로 돌아갑니다': '戦闘に戻ります', '이 무대를 처음부터': 'このステージを最初から', '마을로 돌아갑니다': '村へ戻ります',
    '전투 속도': '戦闘速度', '수동 / 자동 전환': '手動／自動切替',
    /* 도감/식신록 */
    '도감 수집': '図鑑収集', '전체': '全体', '음양사': '陰陽師', '기본': '基本', '스킬': 'スキル', '어혼': '御魂', '각성': '覚醒', '전투력': '戦闘力',
    '도담록 두루마리': '道談録の巻物', '도감': '図鑑'
  };
  const KOTXT = (typeof WeakMap === 'function') ? new WeakMap() : null;
  const LANG = { cur: 'ko', ko: { chars: {}, skills: {}, descs: {}, chapterNames: {}, stageNames: {}, dungeons: {}, tabs: {}, entryLines: ENTRY_LINES } };

  /* ---- 4-1. 이름·스킬 구성 원작 표기 패치 (한국어 = 기본) ---- */
  function v22PatchNames() {
    try {
      /* 새 일러(누끼): 자목동자 v7(빈 오른소매) · 좌부동자 v2(도깨비불 3) — 도감/소환/상세 공통 */
      try { CHARS.akatsuki.img = 'assets/ibaraki_v7.png'; CHARS.zashiki.img = 'assets/zashiki_v2.png'; } catch (e) { }
      /* 캐릭터 표시명 (내부 ID는 그대로) */
      Object.keys(NAME_TABLE.chars).forEach(id => {
        if (CHARS[id]) { LANG.ko.chars[id] = NAME_TABLE.chars[id].ko; CHARS[id].name = NAME_TABLE.chars[id].ko; }
      });
      /* 스킬명·구성 */
      const sk = (id, key) => (CHARS[id] && CHARS[id].kit && CHARS[id].kit[key]) || null;
      try {
        const s = CHARS.sira.kit;
        s.basic.name = '기본 술식'; s.basic.desc = '달빛을 새긴 한지 부적 한 장을 직선으로 날려 적 하나에게 100%의 피해를 준다.';
        s.skill.name = '부적·멸'; s.skill.desc = '주홍 인장을 두른 황금 부적을 날려 적 전체에 [부적·멸]을 새긴다 — 받는 피해 +30% · 2턴 (직접 피해 없음). 언령·성과 중첩된다. 재사용 2턴.';
        s.ult.name = '언령·수';
        if (sira_dummy_guard()) { }
      } catch (e) { }
      try { CHARS.kagura.kit.skill2.name = '소환·우산'; CHARS.kagura.kit.ult.name = '영매·지옥나비'; CHARS.kagura.kit.skill.name = '영매·질풍'; } catch (e) { }
      try { CHARS.hiromasa.kit.ult.name = '비술·표안'; } catch (e) { }
      try {
        /* 다이텐구 — 원작명: 바람 공격(평타) · 날개의 칼날 · 칼날 폭풍(3스) */
        const t = CHARS.tenmaru.kit;
        t.basic.name = '바람 공격'; t.basic.desc = '날카로운 바람의 칼날을 일으켜 적 전체에 105%의 피해를 준다.';
        t.skill.name = '날개의 칼날'; t.skill.desc = '강철 같은 깃털을 두 번 내리쳐 적 전체에 110%의 피해를 주고 45% 확률로 침묵시킨다 (도깨비불 2).';
        t.ult.name = '칼날 폭풍'; t.ult.desc = '회오리치는 칼날 폭풍으로 적 전체에 132%의 피해를 주고 60% 확률로 방어를 약화시킨다 (도깨비불 3).';
      } catch (e) { }
      try {
        /* 자목동자 — 원작: 흑염 · 지옥의 손 · 패시브 화풀이 (전가 삭제) */
        const a = CHARS.akatsuki.kit;
        a.basic.name = '흑염'; a.basic.desc = '검은 불꽃을 두른 손으로 적 하나를 친다 (공격력 100%의 피해).';
        a.skill.name = '지옥의 손'; a.skill.desc = '거대한 지옥의 손을 불러 적 하나를 움켜쥐어 220%의 피해를 준다. 재사용 2턴.';
        const pas = SK({ name: '화풀이', kind: 'passive', passive: true, cost: 0, energy: 0, fx: 'dark', vfx: 'buff', target: 'one' });
        pas.desc = '패시브 · 적을 처치하면 남은 피해(잉여 피해)의 50%가 다른 모든 적에게 검은 화염으로 번진다 (각성 시 100%).';
        pas.key = 'ult'; pas.icon = 'assets/sk_el_dark.png';
        a.ult = pas;
        delete a.kit2;
        CHARS.akatsuki.passive = { name: '화풀이', desc: pas.desc };
        CHARS.akatsuki.desc[2] = pas.desc;
      } catch (e) { }
      try {
        /* 설녀 — 원작: 눈덩이 · 얼음 갑옷 · 눈보라 */
        const y = CHARS.yukino.kit;
        y.basic.name = '눈덩이';
        y.skill.name = '얼음 갑옷';
        y.skill.desc = '몸을 감싸는 서리 갑옷 — 최대 생명 18%를 흡수하는 보호막을 두른다 (재사용 3턴). 패시브로 턴 종료 시 자신과 치명타가 가장 높은 아군 2명에게 빙갑 방패(최대 생명 6% · 각성 12%)를 1턴 둘러 준다.';
        y.ult.name = '눈보라';
        CHARS.yukino.passive = { name: '얼음 갑옷', desc: '턴 종료 시 자신 + 치명타가 가장 높은 아군 2명에게 최대 생명 6%(각성 12%)의 빙갑 방패 1턴.' };
      } catch (e) { }
      try {
        /* 고획조 — 원작: 우산검 · 협공(패시브) · 승천 베기 */
        const u = CHARS.ubume.kit;
        u.basic.name = '우산검'; u.basic.desc = '깃털 우산을 검처럼 세워 적 하나를 벤다 (공격력 100%의 피해).';
        u.skill.name = '승천 베기'; u.skill.desc = '하늘을 가르는 학의 칼날로 적 전체를 세 번 베어 120%의 피해를 주고 35% 확률로 방어를 약화한다 (도깨비불 2).';
        const pas = SK({ name: '협공', kind: 'passive', passive: true, cost: 0, energy: 0, fx: 'slash', vfx: 'buff', target: 'one' });
        pas.desc = '패시브 — 아군이 평타를 칠 때 30% 확률로 같은 대상에게 우산검을 날린다 (자신의 공격력이 아군 최고면 「우초」: 확률 90% · 위력 2배).';
        pas.key = 'ult'; pas.icon = 'assets/sk_el_slash.png';
        u.ult = pas;
        CHARS.ubume.passive = { name: '협공', desc: pas.desc };
        CHARS.ubume.desc[2] = pas.desc;
      } catch (e) { }
      try {
        /* 삼미호 — 원작: 꼬리치기 · 유혹 · 분노 폭발 */
        const m = CHARS.mio.kit;
        m.basic.name = '꼬리치기'; m.basic.desc = '세 개의 꼬리로 적 하나를 후려쳐 공격력 100%의 피해를 준다.';
        m.skill.name = '유혹'; m.skill.desc = '미혹의 기운으로 적 전체를 농락해 105%의 피해를 주고 50% 확률로 공격력을 낮춘다 (도깨비불 2).';
        m.ult.name = '분노 폭발'; m.ult.desc = '분노를 터뜨려 적 전체를 세 번 할퀴어 125%의 피해를 주고 50% 확률로 중독을 남긴다 (도깨비불 3).';
      } catch (e) { }
      try {
        /* 산토끼 — 원작: 훈계 · 토끼춤 · 행운의 고리 */
        const y2 = CHARS.yama.kit;
        y2.basic.name = '훈계'; y2.basic.desc = '종이 부채로 적 하나를 내려쳐 공격력 100%의 피해를 준다.';
        y2.skill.name = '토끼춤';
        y2.ult.name = '행운의 고리'; y2.ult.desc = '행운의 고리를 굴려 아군 전체의 사기를 끌어올린다 (공격력 증가 +32% · 3턴 · 도깨비불 3).';
      } catch (e) { }
      try {
        /* 적도깨비 — 원작: 육탄전차 · 도발 · 분노 */
        const o = CHARS.oni.kit;
        o.basic.name = '육탄전차'; o.basic.desc = '몸을 공처럼 말아 굴러 적 하나에게 100%의 피해를 준다.';
        const d = SK({ name: '도발', kind: 'taunt', cost: 2, target: 'self', energy: 0, fx: 'fire', vfx: 'buff', cd: 0 });
        d.desc = '엉덩이를 툭툭 치며 적 전체의 시선을 끈다 — 2턴간 도발 상태가 되어 적의 공격을 자기에게 끌어모으고, 분노(공격력 증가)로 주는 피해가 오른다 (도깨비불 2).';
        d.key = 'skill'; d.icon = 'assets/sk_el_fire.png';
        o.skill = d;
        const bn = SK({ name: '분노', kind: 'taunt', cost: 3, target: 'all', dmgMult: 1.10, stunChance: 0.35, energy: 0, fx: 'pillar', vfx: 'buff', cd: 0 });
        bn.desc = '폭주한 분노로 3턴간 도발 + 공격력 증가, 몸을 내던져 적 전체에 110%의 피해를 주고 35% 확률로 기절시킨다 (도깨비불 3).';
        bn.key = 'ult'; bn.icon = 'assets/sk_el_fire.png';
        o.ult = bn;
        CHARS.oni.desc[1] = d.desc; CHARS.oni.desc[2] = bn.desc;
      } catch (e) { }
      /* 원본 한국어 값 보관 */
      (window.V14_ROSTER || []).forEach(id => {
        const def = CHARS[id]; if (!def || !def.kit) return;
        LANG.ko.chars[id] = LANG.ko.chars[id] || def.name;
        LANG.ko.skills[id] = {}; LANG.ko.descs[id] = {};
        Object.keys(def.kit).forEach(k => {
          const s = def.kit[k]; if (!s) return;
          LANG.ko.skills[id][k] = s.name; LANG.ko.descs[id][k] = s.desc || '';
          s.key = k;
          if (!s.icon) s.icon = skillIconFor(id, k, s);
        });
      });
      /* 맵·던전·챕터 이름 (원작 표기) */
      try {
        CHAPTERS.forEach((c, i) => {
          LANG.ko.chapterNames[c.id] = c.name;
          LANG.ko.stageNames[c.id] = (c.stages || []).map(s => s.name);
          if (typeof CHAPTER_JA[c.num] === 'string') {
            c.v22ja = '第' + c.num + '章 ' + CHAPTER_JA[c.num];
            c.v22jaTitle = CHAPTER_JA[c.num];
          }
        });
      } catch (e) { }
      try {
        if (window.V14_DUNGEONS) {
          Object.keys(DUNGEON_NAME).forEach(k => {
            const dg = V14_DUNGEONS[k]; if (!dg) return;
            LANG.ko.dungeons[k] = dg.name;
            dg.name = DUNGEON_NAME[k].ko;
          });
        }
      } catch (e) { }
      try {
        if (typeof DUNGEON_TABS !== 'undefined') {
          DUNGEON_TABS.forEach(t => {
            const m = DUNGEON_TAB_NAME[t.id]; if (!m) return;
            LANG.ko.tabs[t.id] = { name: t.name, sub: t.sub };
            t.name = m.ko; t.sub = m.sub_ko;
          });
          /* 이미 렌더된 버튼이 있으면 반영 */
          if (window.V14UI && V14UI.V14_EX) { }
        }
      } catch (e) { }
      /* 기존 일본어 소환 대사 → 한국어 오리지널 대사로 전면 교체 */
      try {
        Object.keys(SUMMON_KO).forEach(id => {
          if (SUMMON_KO[id].indexOf('→') >= 0) SUMMON_JP[id] = SUMMON_KO[id].split('→')[1];
          else SUMMON_JP[id] = SUMMON_KO[id];
        });
        if (!SUMMON_JP.sira || SUMMON_JP.sira.indexOf('→') >= 0) SUMMON_JP.sira = SUMMON_KO.sira.split('→')[1];
      } catch (e) { }
      P0.applied.push('원작표기:캐릭터·스킬·맵');
    } catch (e) { console.warn('v22 patch names', e); }
  }
  function sira_dummy_guard() { return false; }

  /* ---- 4-2. 언어 적용 ---- */
  function jaSkillDesc(sk) {
    try {
      const t = sk.target === 'all' ? '敵全体' : (sk.target === 'ally' || sk.target === 'self' ? '味方' : '敵1体');
      if (sk.kind === 'dmg') { const per = Math.round((sk.mult || 1) / (sk.hits || 1) * 100); return (sk.hits > 1 ? t + 'に' + sk.hits + '回・各' + per + '%' : t + 'に' + per + '%') + 'のダメージ'; }
      if (sk.kind === 'heal') return '味方のHPを回復する';
      if (sk.kind === 'buff') return '味方全体の攻撃力を上げる（' + (sk.buffTurns || 3) + 'ターン）';
      if (sk.kind === 'shield') return '最大HP' + Math.round((sk.shieldPct || 0) * 100) + '%のバリアを張る';
      if (sk.kind === 'debuff') return '敵全体に弱体（' + (sk.status || '') + '）を' + (sk.status === 'weak' ? '2' : '2') + 'ターン付与';
      if (sk.kind === 'dokko') return '自分の最大HP' + Math.round((sk.hpPct || 0.2) * 100) + '%を代償に鬼火+' + (sk.gain || 2) + '（覚醒+' + ((sk.gain || 2) + 1) + '）';
      if (sk.kind === 'gauge') return '味方全体の行動ゲージ+' + Math.round((sk.gaugePct || 0.3) * 100) + '%・攻撃力アップ（2ターン）';
      if (sk.kind === 'react') return '味方1体を即時再行動させる（攻撃力アップ）';
      if (sk.kind === 'taunt') return '自身に挑発（敵の攻撃を引き寄せる）＋攻撃力アップ';
      if (sk.kind === 'passive') return 'パッシブ（自動発動）';
      return '';
    } catch (e) { return ''; }
  }
  function v22ApplyNames(lang) {
    try {
      const ja = (lang === 'ja');
      Object.keys(NAME_TABLE.chars).forEach(id => { if (CHARS[id]) CHARS[id].name = ja ? NAME_TABLE.chars[id].ja : NAME_TABLE.chars[id].ko; });
      (window.V14_ROSTER || []).forEach(id => {
        const def = CHARS[id]; if (!def || !def.kit) return;
        LANG.ko.chars[id] = LANG.ko.chars[id] || def.name;
        Object.keys(def.kit).forEach(k => {
          const s = def.kit[k]; if (!s) return;
          if (!LANG.ko.skills[id]) LANG.ko.skills[id] = {};
          if (LANG.ko.skills[id][k] === undefined) LANG.ko.skills[id][k] = s.name;
          const nm = NAME_TABLE.skills[id] && NAME_TABLE.skills[id][k];
          s.name = nm ? (ja ? nm.ja : nm.ko) : LANG.ko.skills[id][k];
          if (ja) { if (LANG.ko.descs[id] && LANG.ko.descs[id][k] !== undefined) s.desc = jaSkillDesc(s); }
          else if (LANG.ko.descs[id] && LANG.ko.descs[id][k] !== undefined) s.desc = LANG.ko.descs[id][k];
        });
      });
      /* 챕터·층 이름 */
      try {
        CHAPTERS.forEach(c => {
          if (ja && c.v22ja) { c.name = c.v22ja; (c.stages || []).forEach((st, i) => { const sn = LANG.ko.stageNames[c.id][i] || st.name; if (i === 0) st.name = c.v22jaTitle + ' · 入口'; else if (i === 1) st.name = c.v22jaTitle + ' · 霧の道'; }); }
          else { c.name = LANG.ko.chapterNames[c.id]; (c.stages || []).forEach((st, i) => { st.name = LANG.ko.stageNames[c.id][i]; }); }
        });
      } catch (e) { }
      try { if (window.V14_DUNGEONS) Object.keys(DUNGEON_NAME).forEach(k => { const dg = V14_DUNGEONS[k]; if (dg) dg.name = DUNGEON_NAME[k][ja ? 'ja' : 'ko']; }); } catch (e) { }
      try { if (typeof DUNGEON_TABS !== 'undefined') DUNGEON_TABS.forEach(t => { const m = DUNGEON_TAB_NAME[t.id]; if (m) { t.name = m[ja ? 'ja' : 'ko']; t.sub = m[ja ? 'sub_ja' : 'sub_ko']; } }); } catch (e) { }
      /* 소환 대사 */
      try {
        const src = ja ? SUMMON_JA : null;
        Object.keys(SUMMON_KO).forEach(id => {
          if (ja) SUMMON_JP[id] = SUMMON_JA[id] || '';
          else SUMMON_JP[id] = SUMMON_KO[id].indexOf('→') >= 0 ? SUMMON_KO[id].split('→')[1] : SUMMON_KO[id];
        });
      } catch (e) { }
      /* 전투 중 유닛 이름 갱신 */
      try { if (typeof B !== 'undefined' && B) { [].concat(B.allies || [], B.enemies || []).forEach(u => { if (u && u.charId && CHARS[u.charId]) u.name = CHARS[u.charId].name; }); } } catch (e) { }
    } catch (e) { console.warn('v22 apply names', e); }
  }
  const OLD_NAME_FIX = [['오오텐구', '다이텐구']];
  function v22LocalizeTextNode(node, lang) {
    try {
      const raw = node.nodeValue; if (!raw) return;
      const txt = raw.trim(); if (!txt) return;
      if (KOTXT && !KOTXT.has(node)) KOTXT.set(node, raw);
      const ko = KOTXT.has(node) ? KOTXT.get(node) : raw;
      let next = ko;
      /* 옛 표기 교정 (오오텐구 → 다이텐구 등) */
      for (let i = 0; i < OLD_NAME_FIX.length; i++) { if (next.indexOf(OLD_NAME_FIX[i][0]) >= 0) next = next.split(OLD_NAME_FIX[i][0]).join(OLD_NAME_FIX[i][1]); }
      if (lang === 'ja') {
        const kt = ko.trim(); const key = ko.replace(/^\s+|\s+$/g, '');
        const hit = UI_JA[key];
        if (hit !== undefined) next = ko.replace(key, hit);
        if (next === ko && ko.indexOf('설녀 — 해금') >= 0) next = ko.replace('설녀 — 해금', '雪女 — 解放');
      }
      if (next !== raw) node.nodeValue = next;
    } catch (e) { }
  }
  function v22LocalizeAttrs(el, lang) {
    try {
      ['title', 'aria-label', 'placeholder'].forEach(a => {
        const v = el.getAttribute && el.getAttribute(a); if (!v) return;
        let nv = v;
        for (let i = 0; i < OLD_NAME_FIX.length; i++) if (nv.indexOf(OLD_NAME_FIX[i][0]) >= 0) nv = nv.split(OLD_NAME_FIX[i][0]).join(OLD_NAME_FIX[i][1]);
        if (lang === 'ja' && UI_JA[v.trim()] !== undefined) nv = UI_JA[v.trim()];
        if (nv !== v) el.setAttribute(a, nv);
      });
    } catch (e) { }
  }
  function v22LocalizeTree(root) {
    try {
      if (!root) return;
      const lang = LANG.cur;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let n; const seen = [];
      while ((n = walker.nextNode())) v22LocalizeTextNode(n, lang);
      const all = root.querySelectorAll ? root.querySelectorAll('*') : [];
      for (let i = 0; i < all.length; i++) v22LocalizeAttrs(all[i], lang);
    } catch (e) { }
  }
  try {
    const stageEl = document.getElementById('stage') || document.body;
    const mo = new MutationObserver(muts => {
      try {
        for (const m of muts) {
          if (m.type === 'characterData') v22LocalizeTextNode(m.target, LANG.cur);
          else if (m.type === 'childList') {
            m.addedNodes.forEach(nd => { if (nd.nodeType === 3) v22LocalizeTextNode(nd, LANG.cur); else if (nd.nodeType === 1) v22LocalizeTree(nd); });
          }
        }
      } catch (e) { }
    });
    mo.observe(stageEl, { childList: true, characterData: true, subtree: true });
  } catch (e) { console.warn('v22 i18n observer', e); }

  function v22SetLang(lang) {
    lang = (lang === 'ja') ? 'ja' : 'ko';
    LANG.cur = lang;
    try { if (state) { state.lang = lang; try { saveNow(); } catch (e) { save(); } } } catch (e) { }
    try { document.documentElement.lang = lang === 'ja' ? 'ja' : 'ko'; } catch (e) { }
    v22ApplyNames(lang);
    try {
      /* 텍스트 노드: ja면 사전 치환, ko면 보관해 둔 원문 복원 */
      const root = document.getElementById('stage') || document.body;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let n; const nodes = [];
      while ((n = walker.nextNode())) nodes.push(n);
      if (lang === 'ja') { nodes.forEach(nd => v22LocalizeTextNode(nd, 'ja')); }
      else {
        nodes.forEach(nd => { if (KOTXT && KOTXT.has(nd)) { const ko = KOTXT.get(nd); let v = ko; for (let i = 0; i < OLD_NAME_FIX.length; i++) v = v.split(OLD_NAME_FIX[i][0]).join(OLD_NAME_FIX[i][1]); nd.nodeValue = v; } });
      }
      const all = root.querySelectorAll('*');
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (lang === 'ja') { const t = el.getAttribute('data-v22ko-title'); if (t) { el.setAttribute('title', t); } v22LocalizeAttrs(el, 'ja'); }
        else { ['title', 'aria-label', 'placeholder'].forEach(a => { const v = el.getAttribute(a); if (v && UI_JA[v.trim()] !== undefined) { const ko = LANG.ko.attrs && LANG.ko.attrs[v.trim()]; el.setAttribute(a, ko || v); } }); }
      }
    } catch (e) { }
    /* 현재 화면 다시 그리기 */
    try { const p = document.getElementById('panel'); if (p && !p.classList.contains('hidden')) renderPanel(); } catch (e) { }
    try { if (curScreen === 'explore' && typeof renderExplore === 'function') renderExplore(); } catch (e) { }
    try { if (curScreen === 'courtyard') { renderCast(); renderBubbles(); updateRes(); } } catch (e) { }
    try { if (curScreen === 'battle' && B) { refreshAllUnits(); renderTurnOrder(); if (B.actionOwner) renderActionButtons(B.actionOwner, false); v22SyncReadyNames(); } } catch (e) { }
    try { const sm = document.getElementById('setModal'); if (sm && !sm.classList.contains('hidden')) { openSettings(); } } catch (e) { }
    try { if (curScreen === 'courtyard') { v22LocalizeTree(document.getElementById('stage')); } } catch (e) { }
    logEv({ ev: 'lang', lang: lang });
    return lang;
  }
  function v22SyncReadyNames() {
    try {
      const r = $('#readyUI'); if (!r || r.classList.contains('hidden')) return;
      r.querySelectorAll('.rd-card[data-rd]').forEach(c => { const id = c.dataset.rd; const b = c.querySelector('b'); if (b && CHARS[id]) b.textContent = CHARS[id].name; });
      r.querySelectorAll('.rd-slot.blue[data-rslot]').forEach(sl => { const u = (typeof B !== 'undefined' && B) ? B.allies[+sl.dataset.rslot] : null; const b = sl.querySelector('b'); if (u && b) b.textContent = u.name; });
    } catch (e) { }
  }
  function v22ApplySavedLang() {
    try {
      const lg = (state && state.lang === 'ja') ? 'ja' : 'ko';
      if (LANG.cur !== lg) { LANG.cur = lg; v22ApplyNames(lg); }
      else v22ApplyNames('ko');
      if (lg === 'ja') setTimeout(() => { try { v22SetLang('ja'); } catch (e) { } }, 30);
      else setTimeout(() => { try { v22LocalizeTree(document.getElementById('stage')); } catch (e) { } }, 30);
    } catch (e) { }
  }
  try {
    const _v22Norm = normalizeState;
    normalizeState = function (s, fb) { const r = _v22Norm(s, fb); try { v22ApplySavedLang(); } catch (e) { } return r; };
    const _v22Load = loadState;
    loadState = function (id) { const r = _v22Load(id); try { v22ApplySavedLang(); } catch (e) { } return r; };
  } catch (e) { console.warn('v22 lang state hooks', e); }

  /* ---- 4-3. 설정 언어 토글 (한국어 / 日本語) ---- */
  function v22LangRow() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v22-lang-row')) return;
      const cur = (state && state.lang === 'ja') ? 'ja' : 'ko';
      const row = document.createElement('div'); row.className = 'st-row v22-lang-row';
      row.innerHTML = '<div class="grow">언어<small>表示言語 · 言語</small></div><div class="v22-lang-opts" role="group" aria-label="언어">' +
        '<button class="v22-lang-opt' + (cur === 'ko' ? ' on' : '') + '" data-lang="ko" type="button">한국어</button>' +
        '<button class="v22-lang-opt' + (cur === 'ja' ? ' on' : '') + '" data-lang="ja" type="button">日本語</button></div>';
      const first = body.querySelector('.st-row');
      if (first && first.parentNode) first.parentNode.insertBefore(row, first.nextSibling); else body.appendChild(row);
      row.querySelectorAll('.v22-lang-opt').forEach(b => b.addEventListener('click', () => {
        try { SFX.click(); } catch (e) { }
        const lg = b.dataset.lang;
        v22SetLang(lg);
        try { openSettings(); } catch (e) { }
      }));
    } catch (e) { console.warn('v22 lang row', e); }
  }

  /* ---- 4-4. oni 도발/분노 액션 (커스텀 kind 'taunt') + allyAI 보강 ---- */
  try {
    const _v22AllyAI2 = allyAI;
    allyAI = function (u) {
      try {
        if (u && u.charId === 'oni' && u.kit) {
          const k = u.kit; const ok = s => s && !skillBlocked(u, s);
          if (hasStatus(u, 'silence')) return k.basic;
          if (ok(k.skill) && !hasStatus(u, 'taunt')) return k.skill;
          if (ok(k.ult) && B.dokko >= 6) return k.ult;
          return k.basic;
        }
      } catch (e) { }
      return _v22AllyAI2(u);
    };
  } catch (e) { console.warn('v22 allyAI2', e); }

  /* 패시브 메달은 버튼에서 제거 */
  try {
    const _v22RenderActionButtons = renderActionButtons;
    renderActionButtons = function (u, live) {
      _v22RenderActionButtons(u, live);
      try { const acts = $('#btActions'); if (acts && u && u.kit) acts.querySelectorAll('.medal').forEach(b => { const sk = u.kit[b.dataset.sk]; if (sk && sk.passive) b.remove(); }); } catch (e) { }
      try { v22DecorateBattleHud(); } catch (e) { }
    };
  } catch (e) { console.warn('v22 renderActionButtons hook', e); }


  /* =================================================================
     PART 5 — 조작감(손맛): 프레스 피드백 · 오비트 관성 · 타깃 반응 · 토글 즉시 반영 · 히트스톱/셰이크
     ================================================================= */
  const FEEL = { pressCount: 0, lastPress: null, lastHit: null, lastToggle: null, lastTarget: null, hitstopCount: 0 };

  /* ---- 5-1. 버튼/카드 즉시 눌림 피드백 ---- */
  try {
    const SEL = 'button, [role="button"], .rd-card, .rs-item, .ch-card, .hotspot, .medal, .ex-dg-row, .ex-tab, .hd-tab, .cd-sec-head, .uslot, .to-item';
    let cur = null;
    const release = () => { if (cur) { try { cur.classList.remove('v22-press'); } catch (e) { } cur = null; } };
    document.addEventListener('pointerdown', function (e) {
      try {
        const t = e.target && e.target.closest ? e.target.closest(SEL) : null;
        if (!t) return;
        if (t.disabled) return;
        release();
        cur = t; t.classList.add('v22-press');
        FEEL.pressCount++; FEEL.lastPress = { tag: t.tagName, cls: (t.className || '').toString().slice(0, 60), at: Date.now(), pointer: e.pointerType || 'mouse' };
        window.__v22Press = FEEL.lastPress;
      } catch (err) { }
    }, true);
    window.addEventListener('pointerup', () => { setTimeout(release, 40); }, true);
    window.addEventListener('pointercancel', () => { setTimeout(release, 40); }, true);
    window.addEventListener('pointerleave', (ev) => { if (cur && ev.target && (ev.target === cur || (cur.contains && cur.contains(ev.target)))) release(); }, true);
    window.addEventListener('blur', release);
  } catch (e) { console.warn('v22 press feel', e); }

  /* ---- 5-2. 전투 오비트 관성(감쇠) + 탭/드래그 임계값 정리 ---- */
  try {
    CAM.yawVel = 0; CAM._lastMoveT = 0; CAM._lastMoveX = 0;
    const origMove = null;
    window.addEventListener('pointermove', function (e) {
      try {
        const d = CAM.drag; if (!d || e.pointerId !== d.id) return;
        const now = nowMs(); const dx = e.clientX - d.x;
        const th = (e.pointerType === 'touch') ? 10 : 7;
        if (!d.moved && Math.abs(dx) > th) { d.moved = true; CAM.dragging = true; d.x0 = CAM.yawT; try { $('#scr-battle').classList.add('v22-orbiting'); } catch (er) { } }
        if (!d.moved) return;
        const span = Math.min(1280, Math.max(320, window.innerWidth || 1280));
        const ny = clampN(d.yaw0 - (dx / span) * 2.2, -CAM.yawMax, CAM.yawMax);
        const dt = Math.max(8, now - (CAM._lastMoveT || now));
        CAM.yawVel = clampN((ny - CAM.yawT) / (dt / 1000), -6, 6);
        CAM.yawT = ny; CAM._lastMoveT = now;
        window.__v22Drag = { moved: true, dx: Math.round(dx), threshold: th, yawT: +CAM.yawT.toFixed(3), vel: +CAM.yawVel.toFixed(2), at: Date.now() };
      } catch (err) { }
    });
    window.addEventListener('pointerup', function (e) {
      try {
        const d = CAM.drag; if (!d) return;
        if (d.moved) { window.__v22Drag = Object.assign({}, window.__v22Drag || {}, { moved: true, released: true, vel: +CAM.yawVel.toFixed(2), at: Date.now() }); }
        else { CAM.yawVel = 0; window.__v22Drag = { moved: false, released: true, tap: true, at: Date.now() }; }
      } catch (err) { }
    }, true);
  } catch (e) { console.warn('v22 orbit inertia', e); }
  /* 관성 감쇠는 Battle3D.loop 훅 안에서 매 프레임 적용 */
  try {
    const _v22B3Loop2 = Battle3D.loop;
    Battle3D.loop = function (t) {
      try {
        if (!CAM.drag && Math.abs(CAM.yawVel) > 0.002) {
          const dt = Math.min(48, Math.max(4, t - (CAM._inertiaT || t))); CAM._inertiaT = t;
          CAM.yawT = clampN(CAM.yawT + CAM.yawVel * (dt / 1000), -CAM.yawMax, CAM.yawMax);
          CAM.yawVel *= Math.pow(0.02, dt / 1000);
          if (Math.abs(CAM.yawT) >= CAM.yawMax - 0.001) CAM.yawVel = 0;
        } else if (!CAM.drag) CAM.yawVel = 0;
        CAM._inertiaT = t;
      } catch (e) { }
      return _v22B3Loop2.call(this, t);
    };
  } catch (e) { console.warn('v22 inertia hook', e); }

  /* ---- 5-3. 전투 타깃팅 반응: 적 탭 즉시 링 펄스 + 스킬 누를 때 대상 강조 ---- */
  function v22EnemyFromEl(el) {
    try {
      const slot = el && el.closest ? el.closest('.uslot.enemy, .unit.enemy') : null;
      if (!slot || typeof B === 'undefined' || !B) return null;
      const uid = slot.dataset.uid || (slot.closest('[data-uid]') && slot.closest('[data-uid]').dataset.uid);
      if (!uid) return null;
      return (B.enemies || []).find(x => x.uid === uid) || null;
    } catch (e) { return null; }
  }
  try {
    const scr = $('#scr-battle');
    if (scr) {
      scr.addEventListener('click', function (e) {
        try {
          if (curScreen !== 'battle' || !V22._battleActive()) return;
          if (nowMs() < CAM.suppressUntil) return;
          let u = v22EnemyFromEl(e.target);
          if (!u) {
            try {
              const cv = document.getElementById('v22VfxCanvas'); const r = cv ? cv.getBoundingClientRect() : null;
              if (r && r.width > 0) {
                const px = (e.clientX - r.left) * (1280 / r.width), py = (e.clientY - r.top) * (720 / r.height);
                let best = null, bd = 130;
                (B.enemies || []).forEach(en => { if (en.dead) return; const q = V22FX.tpos(en); const d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = en; } });
                u = best;
              }
            } catch (er) { }
          }
          if (!u || u.dead) return;
          /* 선택 링 펄스 + 작은 충격 링 */
          const slot = (e.target && e.target.closest) ? e.target.closest('.uslot, .unit, [data-uid]') : null;
          const tgt = slot || u.slotEl || u.el;
          if (tgt && tgt.classList) { tgt.classList.remove('v22-tap'); void tgt.offsetWidth; tgt.classList.add('v22-tap'); setTimeout(() => { try { tgt.classList.remove('v22-tap'); } catch (er) { } }, 420); }
          V22FX.ring(() => V22FX.tpos(u), { color: '#ffb066', color2: '#fff0c8', r0: 12, r1: 92, life: 420, lw: 4, sy: 0.42 });
          V22FX.sparks(() => V22FX.tpos(u), { colors: ['#ffd9a0', '#ffb066'], n: 6, sp: 3.4 });
          FEEL.lastTarget = { uid: u.uid, name: u.name, via: 'tap', at: Date.now() };
          window.__v22TargetTap = FEEL.lastTarget;
        } catch (err) { }
      }, true);
      /* 스킬 메달을 누르는 동안 대상 후보 강조 */
      scr.addEventListener('pointerdown', function (e) {
        try {
          if (curScreen !== 'battle' || !V22._battleActive()) return;
          const m = e.target.closest ? e.target.closest('.medal') : null;
          if (m && B && B.actionOwner) {
            const sk = B.actionOwner.kit[m.dataset.sk];
            if (sk && sk.kind === 'dmg' && sk.target === 'one') {
              scr.classList.add('v22-aiming');
              $$('#btEnemies .unit').forEach(el => { if (!el.classList.contains('dead')) el.classList.add('v22-tgt-hint'); });
              clearTimeout(v22AimTimer); v22AimTimer = setTimeout(() => { try { scr.classList.remove('v22-aiming'); $$('#btEnemies .unit').forEach(el => el.classList.remove('v22-tgt-hint')); } catch (er) { } }, 2600);
            }
          }
        } catch (err) { }
      }, true);
    }
  } catch (e) { console.warn('v22 target feel', e); }
  let v22AimTimer = 0;

  /* ---- 5-4. 자동 / 배속 토글 즉시 반영 ---- */
  try {
    ['#tgSpeed', '#tgAuto'].forEach(sel => {
      const b = $(sel); if (!b) return;
      b.addEventListener('click', function () {
        try {
          if (curScreen !== 'battle' || !B) return;
          /* 앱의 토글 핸들러(같은 이벤트)가 끝난 직후 상태를 읽어 즉시 반영 */
          setTimeout(() => {
            try {
              if (!B) return;
              const sp = (B.speed || (B.fast ? 2 : 1));
              FEEL.lastToggle = { btn: sel, speed: sp, auto: !!B.auto, at: Date.now() };
              window.__v22Toggle = FEEL.lastToggle;
              try { if (window.Battle3D && Battle3D.actors) Battle3D.actors.forEach(a => { if (a.mixer) a.mixer.timeScale = sp; }); } catch (e3) { }
              document.documentElement.style.setProperty('--v22-speed', String(sp));
              b.classList.remove('v22-pulse'); void b.offsetWidth; b.classList.add('v22-pulse');
              setTimeout(() => { try { b.classList.remove('v22-pulse'); } catch (e3) { } }, 320);
            } catch (e3) { }
          }, 0);
        } catch (e2) { }
      }, true);
    });
  } catch (e) { console.warn('v22 toggle feel', e); }

  /* ---- 5-5. 타격 손맛 — 강한 스킬/치명타 시 짧은 히트스톱 + 미세 셰이크 (+ 카메라 복귀는 camFocus 타이머가 부드럽게) ---- */
  function v22FeelHit(u, sk, key, crit) {
    try {
      if (!B || B.over) return;
      const strong = crit || key === 'ult' || (sk && sk.kind === 'dmg' && ((sk.mult || 1) * (sk.hits || 1)) >= 1.9) || (sk && sk.hits >= 2) || (sk && sk.kind === 'debuff');
      if (!strong) return;
      const ms = crit ? 72 : (key === 'ult' ? 66 : 46);
      const scr = $('#scr-battle');
      if (scr) { scr.classList.remove('v22-hitstop'); void scr.offsetWidth; scr.classList.add('v22-hitstop'); clearTimeout(v22FeelHit._t); v22FeelHit._t = setTimeout(() => { try { scr.classList.remove('v22-hitstop'); } catch (e) { } }, ms); }
      FEEL.hitstopCount++;
      FEEL.lastHit = { char: (u && (u.charId || u.side)) || '', key: key || '', crit: !!crit, ms: ms, at: Date.now() };
      window.__v22FeelHit = FEEL.lastHit;
      try { if (typeof shakeStage === 'function') shakeStage(); } catch (e) { }
    } catch (e) { }
  }


  /* =================================================================
     PART 6 — 자연스러운 캐릭터 모션: 종이 인형식 통짜 흔들림 제거 → 부위별 다층 레이어(머리·몸통·하의·오라·그림자)
       · 기존 v21 키프레임(v21Idle/v21HeroIdle/v21HeroWalk/ckSit)은 v22.css에서 '정지 자세'로 재정의(이름 유지)
       · 실제 움직임: 레이어별 다른 위상/주기(머리 → 몸통 → 하의 지연), 오라 호흡, 접지 그림자 스케일, 걷기 보폭 리듬
     ================================================================= */
  const MOTION = { built: 0, layers: 0, observed: false };

  function v22BuildMotion() {
    try {
      const box = document.getElementById('cyCast'); if (!box) return;
      let n = 0;
      box.querySelectorAll('.cast-inner, .ck-inner').forEach(inner => {
        const img = inner.querySelector('img'); if (!img) return;
        const src = img.getAttribute('src'); if (!src) return;
        let layers = inner.querySelector('.v22-layers');
        if (layers) {
          if (layers.dataset.src !== src) { layers.dataset.src = src; layers.querySelectorAll('.v22-part').forEach(p => { p.style.backgroundImage = 'url("' + src + '")'; }); }
          return;
        }
        layers = document.createElement('div'); layers.className = 'v22-layers'; layers.dataset.src = src;
        ['pt-head', 'pt-torso', 'pt-low'].forEach(cl => { const d = document.createElement('i'); d.className = 'v22-part ' + cl; d.style.backgroundImage = 'url("' + src + '")'; layers.appendChild(d); });
        inner.appendChild(layers);
        img.classList.add('v22-base-img');
        const aura = document.createElement('i'); aura.className = 'v22-aura'; inner.insertBefore(aura, layers);
      });
      box.querySelectorAll('.cast-fig, .cy-kohaku').forEach(el => {
        el.style.setProperty('--v22d', (4.8 + (n % 5) * 0.5).toFixed(2) + 's');
        el.style.setProperty('--v22dl', (-(0.4 + n * 0.63)).toFixed(2) + 's');
        const cid = el.dataset.cid || '';
        const aw = cid && isAwakened(cid); const hero = el.classList.contains('hero');
        el.classList.toggle('v22-aw-fig', !!(aw || hero));
        n++;
      });
      MOTION.built = n; MOTION.layers = box.querySelectorAll('.v22-part').length;
      window.__v22Motion = { built: n, layers: MOTION.layers, at: Date.now() };
    } catch (e) { console.warn('v22 motion build', e); }
  }
  try {
    const mo2 = new MutationObserver(() => { if (curScreen === 'courtyard') v22BuildMotion(); });
    const cast = document.getElementById('cyCast'); if (cast) { mo2.observe(cast, { childList: true }); MOTION.observed = true; }
  } catch (e) { console.warn('v22 motion observer', e); }
  try {
    const _v22ShowScreen2 = showScreen;
    /* showScreen 은 이미 위에서 한 번 감쌌다 — 원본 체인은 그대로 두고 별도 rAF 트리거 */
  } catch (e) { }
  /* 화면 전환/리사이즈/로그인 직후에도 레이어 보장 */
  try {
    setInterval(() => {
      try {
        if (curScreen === 'courtyard') {
          const box = document.getElementById('cyCast');
          if (box && box.querySelector('.cast-inner') && box.querySelectorAll('.v22-layers').length === 0) v22BuildMotion();
          else if (box && box.querySelector('.cast-inner') && box.querySelectorAll('.cast-fig').length !== (window.__v22Motion || {}).built) v22BuildMotion();
        }
      } catch (e) { }
    }, 900);
  } catch (e) { }


  /* =================================================================
     10. 초기화 · 공개 API
     ================================================================= */
  try { v22PatchData(); } catch (e) { console.warn('v22 init data', e); }
  try { v22PatchNames(); } catch (e) { console.warn('v22 init names', e); }
  try { if (typeof state !== 'undefined' && state) v22ApplySavedLang(); } catch (e) { }
  try { v22BindOrbit(); } catch (e) { console.warn('v22 init orbit', e); }
  try { V22FX.ensure(); } catch (e) { }
  try { if (typeof state !== 'undefined' && state && state.v22 !== 22) { state.v22 = 22; } } catch (e) { }

  window.V22 = {
    version: '2.2',
    _battleActive: function () {
      try {
        const scr = $('#scr-battle'); if (!scr || !scr.classList.contains('active')) return false;
        if (scr.classList.contains('ready-mode')) return false;
        const ld = document.getElementById('v22Loading');
        if (ld && !ld.classList.contains('hidden') && ld.classList.contains('show') && !ld.classList.contains('done')) return false;
        return !!(typeof B !== 'undefined' && B && !B.over);
      } catch (e) { return false; }
    },
    loading: {
      info: function () { const el = document.getElementById('v22Loading'); return { active: LOADING.active, count: LOADING.count, tip: LOADING.tip, startedAt: LOADING.startedAt, dur: LOADING.dur, label: el ? (el.dataset.label || '') : '', shown: !!(el && !el.classList.contains('hidden') && el.classList.contains('show') && !el.classList.contains('done')) }; },
      tips: LOADING.tips, show: v22ShowLoading
    },
    cam: { state: v22CamState, focus: v22CamFocus, reset: v22CamReset, orbitTo: function (v) { CAM.yawT = clampN(+v || 0, -CAM.yawMax, CAM.yawMax); } },
    fx: {
      count: function () { return V22FX.count; }, items: function () { return V22FX.items.length; }, max: function () { return V22FX.maxItems; },
      lastShot: function () { return V22FX.lastShot; }, lastCast: function () { return window.__v22LastCast || null; }, lastHit: function () { return window.__v22LastHit || null; },
      clear: function () { V22FX.clear(); }
    },
    entryLines: ENTRY_LINES,
    magatama: magatamaHtml,
    p0: {
      applied: P0.applied,
      zashikiPassive: function () { return window.__v22ZashikiPassive || null; },
      dokkoSkill: function () { return window.__v22LastDokkoSkill || null; },
      gaugeSkill: function () { return window.__v22LastGaugeSkill || null; },
      react: function () { return window.__v22LastReact || null; },
      iceArmor: function () { return window.__v22LastIceArmor || null; },
      harae: function () { return window.__v22LastHarae || null; },
      chase: function () { return window.__v22LastChase || null; },
      chaseRoll: function () { return window.__v22ChaseRoll || null; },
      breachRefund: function () { return window.__v22BreachRefund || null; },
      stageInfo: function () { return window.__v22StageInfo || null; }
    },
    lang: { get: function () { return LANG.cur; }, set: v22SetLang, dict: UI_JA, names: NAME_TABLE, ja: { chapters: CHAPTER_JA, lines: ENTRY_LINES_JA, dungeons: DUNGEON_NAME, tabs: DUNGEON_TAB_NAME }, koOriginal: LANG.ko },
    taunt: function () { return window.__v22LastTaunt || null; },
    motion: { info: function () { return window.__v22Motion || null; }, build: v22BuildMotion, layers: function () { try { return document.querySelectorAll('#cyCast .v22-part').length; } catch (e) { return 0; } } },
    feel: { press: function () { return window.__v22Press || null; }, pressCount: function () { return FEEL.pressCount; }, drag: function () { return window.__v22Drag || null; }, target: function () { return window.__v22TargetTap || null; }, toggle: function () { return window.__v22Toggle || null; }, hit: function () { return window.__v22FeelHit || null; }, hitstopCount: function () { return FEEL.hitstopCount; }, yawVel: function () { return +CAM.yawVel.toFixed(3); } },
    auras: function () { return window.__v22Auras || []; },
    bgm: BGM_INFO,
    events: function (n) { return EVENTS.slice(-(n || 40)); },
    skills: function (id) { const c = CHARS[id]; if (!c) return null; return Object.keys(c.kit).map(k => ({ key: k, name: c.kit[k].name, kind: c.kit[k].kind, cost: c.kit[k].cost || 0, cd: c.kit[k].cd || 0, passive: !!c.kit[k].passive, desc: c.kit[k].desc || '' })); },
    debug: { CAM: CAM, CUR: CUR, LOADING: LOADING, V22FX: V22FX }
  };
})();
