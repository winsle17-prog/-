'use strict';
/* =====================================================================
   도담록 v2.0 — 보스 전용 대형 HP 바 & 패턴 연출(50% 광폭화) ·
                 도감 전기(傳記) 3장 × 11인 해금/보상 ·
                 타이틀/오프닝(안개 · 벚꽃잎 · 달빛 호흡 · 図談録 인장 · v2.0)
   ===================================================================== */
(function v20Boot() {
  if (window.V20) return;

  /* ---------------------------------------------------------------
     0. 상태 보장 · 구세이브 호환 (state.bioClaimed)
     --------------------------------------------------------------- */
  const BIO_CHARS = ['sira', 'kagura', 'hiromasa', 'tenmaru', 'akatsuki', 'yukino', 'ubume', 'mio', 'zashiki', 'yama', 'oni'];
  const BIO_RW = [{ jade: 10 }, { gold: 2000 }, { jade: 20 }];

  /* 오리지널 전기 3장 — 동양 설화 톤 (원작 대사·문장 인용 없음) */
  const BIO_DATA = {
    sira: {
      name: '세이메이',
      chapters: [
        { title: '달 아래 첫 부적', text: '헤이안의 밤, 스물두 살의 세이메이는 처음으로 스스로 그린 부적으로 길 잃은 넋을 달빛으로 돌려보냈다. 그날 밤 서원의 등불이 하나 더 켜졌다.' },
        { title: '잊힌 이름의 서원', text: '어느새 백귀가 그의 뒤를 따랐다. 그는 잃어버린 기억의 조각을 쫓아, 폐허가 된 달빛 서원에 다시 문을 세웠다.' },
        { title: '백귀의 길을 여는 자', text: '서원의 종이 울리면 백귀가 길을 열고, 그는 부적 한 장으로 하늘의 달을 부른다. 도담록의 모든 기록은 그의 붓끝에서 시작되었다.' }
      ]
    },
    kagura: {
      name: '카구라',
      chapters: [
        { title: '우산 아래 나비', text: '비 오는 다리 위에서 카구라는 우산을 펼쳐 명계의 나비를 불렀다. 나비는 길 잃은 넋을 하나씩 이끌어 제자리로 돌려보냈다.' },
        { title: '오라버니를 찾아서', text: '히로마사의 소식이 끊긴 뒤, 그녀는 질풍처럼 도성을 떠돌았다. 우산 끝에 걸린 소매 자락이 그녀가 지나간 길을 알려 주었다.' },
        { title: '질풍과 지옥나비', text: '어둠이 깔린 밤이면 그녀는 이름 없는 무덤 앞에 서서 지옥나비를 풀어 놓는다. 나비가 머문 자리마다 두려움은 한 겹씩 벗겨진다.' }
      ]
    },
    hiromasa: {
      name: '히로마사',
      chapters: [
        { title: '파마의 첫 화살', text: '지방의 궁수였던 소년은 어둠에 물든 숲에서 화살 한 발을 쏘았다. 파마가 깃든 화살은 요기의 심장을 정확히 꿰뚫었다.' },
        { title: '흑표의 그림자', text: '밤마다 그를 따라오던 검은 표범은 처음엔 적인 줄 알았으나, 나중에 보니 같은 어둠을 쫓는 길동무였다.' },
        { title: '어둠을 꿰뚫는 궁도', text: '활시위가 울릴 때마다 도성의 등불이 함께 밝아진다. 히로마사의 화살은 어디로 향하든 반드시 어둠의 한가운데를 맞힌다.' }
      ]
    },
    tenmaru: {
      name: '오오텐구',
      chapters: [
        { title: '검은 날개 아래', text: '산 정상의 폭풍 속에서 검은 날개를 펼친 오오텐구가 깨어났다. 깃털 한 장이 떨어질 때마다 산길의 안개가 갈라졌다.' },
        { title: '바람이 머무는 자리', text: '그는 힘센 요괴들을 눌러 앉히며 산의 질서를 세웠다. 그러나 진정한 주인을 만난 것은, 그가 날개를 접고 고개를 숙인 날이었다.' },
        { title: '진혼의 바람', text: '거대한 날개가 부채질을 하면 잃어버린 넋들이 바람을 타고 제자리로 돌아온다. 폭풍은 그에게 길을 알려 주는 지도다.' }
      ]
    },
    akatsuki: {
      name: '자목동자',
      chapters: [
        { title: '불타는 손', text: '검은 불꽃을 두른 한 팔로, 그는 마을에 들이닥친 요귀들을 혼자서 몰아냈다. 사람들은 그를 불의 귀신이라 불렀다.' },
        { title: '지옥의 손을 얻은 날', text: '잃어버린 팔 대신 지옥에서 끌어올린 거대한 손이 그의 어깨에 자리 잡았다. 그날부터 불꽃은 그의 뜻을 따랐다.' },
        { title: '하늘까지 닿는 불', text: '그는 분노를 불꽃으로 바꿔 적뿐 아니라 자신의 나약함까지 태워 버린다. 재가 된 자리에는 언제나 새싹이 돋는다.' }
      ]
    },
    yukino: {
      name: '설녀',
      chapters: [
        { title: '첫눈이 내리던 밤', text: '눈보라 속에서 태어난 설녀는 처음 눈을 떴을 때, 눈 위에 남은 발자국 하나를 따라 걸었다. 그 발자국의 주인이 서원의 음양사였다.' },
        { title: '얼음 아래의 온기', text: '얼음은 차갑지만, 그녀의 숨결은 얼어붙은 강가의 아이를 살려 냈다. 사람들은 그날, 눈의 정령이 우는 것을 보았다고 한다.' },
        { title: '빙결의 설화', text: '눈덩이가 하늘에서 부서지며 온 세상을 하얗게 덮는다. 봄이 오기 전, 그녀는 겨울의 끝을 지키는 마지막 파수꾼이다.' }
      ]
    },
    ubume: {
      name: '고획조',
      chapters: [
        { title: '깃털 우산', text: '비 오는 산길에서 아이를 잃은 어미 새는 자기 깃털로 우산을 만들어 아이 위에 세웠다. 젖은 날개를 접은 채로 밤새 바람을 막았다.' },
        { title: '천상학참', text: '하늘을 가르는 학의 칼날은 아이를 노리는 요귀에게 자비를 베풀지 않았다. 고획조의 깃털은 그렇게 칼보다 날카로운 모정이 되었다.' },
        { title: '협전', text: '아이를 지키는 어미의 앞에서는 어떤 어둠도 통하지 않는다. 깃털 폭풍이 멎고 나면, 그 자리에는 아이의 웃음소리만 남는다.' }
      ]
    },
    mio: {
      name: '삼미호',
      chapters: [
        { title: '세 꼬리의 여우', text: '붉은 꽃잎이 흩날리는 밤, 세 꼬리를 가진 여우가 성문 앞에 나타났다. 지나가는 이마다 한 번씩 뒤돌아보게 만들었다.' },
        { title: '유혹', text: '그녀는 달콤한 말로 요기를 쫓아내고, 그 대가로 사람들의 작은 욕심을 하나씩 거두어 갔다. 잃은 이들은 하나같이 웃고 있었다.' },
        { title: '홍안', text: '화려한 꼬리가 부채처럼 펼쳐지면 세상의 모든 시선이 그녀에게로 쏠린다. 그 중 누구도 그녀의 진짜 꿈이 무엇인지는 알지 못한다.' }
      ]
    },
    zashiki: {
      name: '좌부동자',
      chapters: [
        { title: '방 안의 작은 손님', text: '낡은 방에 들어온 동자 요괴는 아무도 모르게 불을 밝히고 물을 떠 두었다. 그 집은 그날부터 조금씩 넉넉해졌다.' },
        { title: '행운의 값', text: '행운을 나눠 주는 만큼 그는 여러 번 사람에게 배신당했다. 그러나 잃어버린 방에 다시 돌아가 그 불씨를 지켜 주는 것이 그의 고집이었다.' },
        { title: '전화위복', text: '위기가 닥치면 그는 자신의 영혼 불꽃을 대가로 모두의 운을 크게 끌어올린다. 행운은 나눌수록 커진다는 것을 그는 안다.' }
      ]
    },
    yama: {
      name: '산토끼',
      chapters: [
        { title: '달을 찧는 토끼', text: '달방아를 찧던 작은 토끼가 전쟁터에 굴러떨어졌다. 토끼는 떨지 않고, 귀를 쫑긋 세운 채 북을 두드리듯 땅을 울렸다.' },
        { title: '신나는 토끼춤', text: '지친 병사들이 토끼의 춤을 따라 추기 시작하자, 무거웠던 마음에 한 줄기 바람이 스며들었다.' },
        { title: '행운의 주사위', text: '주사위를 굴리는 순간, 달 아래 모두의 발걸음이 한 박자 빨라진다. 산토끼가 뛰는 곳이라면 어디든 축제가 된다.' }
      ]
    },
    oni: {
      name: '도깨비',
      chapters: [
        { title: '몽둥이 소동', text: '붉은 도깨비가 시끄러운 소리를 내며 장터를 휘저었다. 그러나 동네 사람들은 하나도 다치지 않았고, 사라진 것은 나쁜 요기뿐이었다.' },
        { title: '여린 소심쟁이', text: '도깨비는 무서운 얼굴과 달리 밤에는 혼자 겁을 먹고 불을 켜 두었다. 서원의 등불을 보고 나서야 겨우 어깨를 펴고 잠들었다.' },
        { title: '도깨비 방망이', text: '양손으로 커다란 방망이를 들어 올리면, 그 앞에서는 어떤 어깨도 다시 어둠에 기대지 못한다. "힝, 내가 지켜 줄게!"' }
      ]
    }
  };
  const BIO_KEYS = [];
  BIO_CHARS.forEach(id => { for (let n = 1; n <= 3; n++) BIO_KEYS.push(id + ':' + n); });

  function v20EnsureState() {
    if (typeof state === 'undefined' || !state) return;
    try { if (window.V19 && V19.ensure) V19.ensure(); } catch (e) { }
    if (!state.bioClaimed || typeof state.bioClaimed !== 'object' || Array.isArray(state.bioClaimed)) state.bioClaimed = {};
    BIO_KEYS.forEach(k => { state.bioClaimed[k] = state.bioClaimed[k] === true; });
  }

  /* ---------------------------------------------------------------
     1. 타이틀 오프닝 — 떠다니는 벚꽃잎 (안개·달빛은 v20.css 애니메이션)
     --------------------------------------------------------------- */
  function v20DecorateTitle() {
    try {
      const host = document.getElementById('v20Petals');
      if (!host || host.dataset.built === '1') return;
      host.dataset.built = '1';
      let seed = 20270102;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
      const N = 26;
      for (let i = 0; i < N; i++) {
        const p = document.createElement('i');
        const x = rnd() * 106 - 3;
        const dur = 9.5 + rnd() * 9.5;
        const delay = -rnd() * dur;
        const sz = 9 + rnd() * 9;
        const sway = 36 + rnd() * 90;
        const rot = 200 + rnd() * 560;
        const drift = (rnd() * 2 - 1) * 170;
        p.className = 'v20-petal' + (i % 6 === 0 ? ' big' : '') + (i % 5 === 0 ? ' pale' : '');
        p.style.cssText = '--x:' + x.toFixed(2) + '%;--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--sz:' + sz.toFixed(1) + 'px;--sway:' + sway.toFixed(0) + 'px;--rot:' + rot.toFixed(0) + 'deg;--drift:' + drift.toFixed(0) + 'px;';
        host.appendChild(p);
      }
      const scr = document.getElementById('scr-title');
      if (scr) scr.classList.add('v20-title-ready');
    } catch (e) { console.warn('v20 title', e); }
  }

  /* ---------------------------------------------------------------
     2. 보스 전용 대형 HP 바 — 어혼 · 각성 · 스토리 보스
     --------------------------------------------------------------- */
  const V20_BOSS = { active: false, kind: '', label: '', name: '', trait: '', hp: 0, maxHp: 0, pct: 100, enraged: false, defeated: false, cleared: false, bannerShown: 0, startedAt: 0 };
  const KIND_LABEL = { soul: '어혼 던전', awaken: '각성 던전', breach: '결계 돌파', story: '메인 스토리' };

  function v20BossDom() {
    const scr = document.getElementById('scr-battle');
    if (!scr) return null;
    if (!document.getElementById('v20BossBar')) {
      const bar = document.createElement('div');
      bar.id = 'v20BossBar';
      bar.className = 'v20-bossbar hidden';
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-label', '보스 체력');
      bar.innerHTML = '<div class="v20-bb-seal"><b>BOSS</b><i>魁</i></div>' +
        '<div class="v20-bb-main">' +
        '<div class="v20-bb-head"><b class="v20-bb-name" id="v20BossName"></b><span class="v20-bb-kind" id="v20BossKind"></span>' +
        '<span class="v20-bb-hp"><b id="v20BossHpNow">0</b><i> / </i><span id="v20BossHpMax">0</span></span></div>' +
        '<div class="v20-bb-gauge"><i id="v20BossFill"></i><span class="v20-bb-half"></span><em class="v20-bb-pct" id="v20BossPct">100%</em></div>' +
        '<div class="v20-bb-sub"><span id="v20BossPhase">정상</span><span id="v20BossTrait"></span></div>' +
        '</div>';
      scr.appendChild(bar);
      const bn = document.createElement('div');
      bn.id = 'v20BossBanner';
      bn.className = 'v20-bossbanner';
      bn.setAttribute('aria-hidden', 'true');
      bn.innerHTML = '<span class="v20-bb2-seal">狂</span><div class="v20-bb2-tx"><b>광폭화</b><small id="v20BossBannerSub"></small></div>';
      scr.appendChild(bn);
    }
    return document.getElementById('v20BossBar');
  }

  function v20Fmt(n) {
    try { return fmt(Math.round(n)); } catch (e) { return String(Math.round(n)); }
  }

  function v20ResetBossBar() {
    V20_BOSS.active = false; V20_BOSS.kind = ''; V20_BOSS.label = ''; V20_BOSS.name = ''; V20_BOSS.trait = '';
    V20_BOSS.hp = 0; V20_BOSS.maxHp = 0; V20_BOSS.pct = 100; V20_BOSS.enraged = false; V20_BOSS.defeated = false;
    V20_BOSS.cleared = false; V20_BOSS.bannerShown = 0;
    const bar = document.getElementById('v20BossBar');
    if (bar) { bar.classList.add('hidden'); bar.classList.remove('enraged', 'defeated'); }
    const bn = document.getElementById('v20BossBanner');
    if (bn) bn.classList.remove('show');
    const b = (typeof B !== 'undefined') ? B : null;
    const old = b && b._v20Boss;
    if (old && old.slotEl) old.slotEl.classList.remove('v20-boss-unit', 'v20-enraged');
  }

  /* 전투 시작 시 보스 지목 — boss:true 적 우선, 각성 던전은 선두(최대 HP) 적을 보스로 */
  function v20PickBoss(b) {
    if (!b || !Array.isArray(b.enemies)) return null;
    const flagged = b.enemies.find(e => e && e.boss);
    if (flagged) return flagged;
    let kind = 'story';
    try { kind = (window.V17 && V17.stageKind) ? V17.stageKind(b.st) : 'story'; } catch (e) { }
    if (kind === 'awaken') {
      const list = b.enemies.filter(e => e && !e.dead);
      if (!list.length) return null;
      return list.slice().sort((x, y) => (y.maxHp || 0) - (x.maxHp || 0))[0] || list[0];
    }
    return null;
  }

  function v20OnBattleStart() {
    v20ResetBossBar();
    try {
      const b = (typeof B !== 'undefined') ? B : null;
      if (!b || !b.enemies) return;
      let kind = 'story';
      try { kind = (window.V17 && V17.stageKind) ? V17.stageKind(b.st) : 'story'; } catch (e) { }
      const boss = v20PickBoss(b);
      if (!boss) return;
      b._v20Boss = boss;
      V20_BOSS.active = true; V20_BOSS.kind = kind; V20_BOSS.label = KIND_LABEL[kind] || '보스';
      V20_BOSS.name = boss.name || '보스'; V20_BOSS.trait = boss.trait || '';
      V20_BOSS.maxHp = boss.maxHp || 1; V20_BOSS.hp = boss.hp || 0; V20_BOSS.pct = 100; V20_BOSS.startedAt = Date.now();
      const bar = v20BossDom(); if (!bar) return;
      bar.classList.remove('hidden', 'enraged', 'defeated');
      const nm = document.getElementById('v20BossName'); if (nm) nm.textContent = V20_BOSS.name;
      const kd = document.getElementById('v20BossKind'); if (kd) kd.textContent = V20_BOSS.label;
      const tr = document.getElementById('v20BossTrait'); if (tr) tr.textContent = V20_BOSS.trait || '';
      const ph = document.getElementById('v20BossPhase'); if (ph) ph.textContent = '정상';
      if (boss.slotEl) boss.slotEl.classList.add('v20-boss-unit');
      v20UpdateBossBar();
    } catch (e) { console.warn('v20 boss start', e); }
  }

  function v20BossBannerShow() {
    const bn = document.getElementById('v20BossBanner'); if (!bn) return;
    const sub = document.getElementById('v20BossBannerSub');
    if (sub) sub.textContent = V20_BOSS.name + ' — 분노에 휩싸였다 (HP 50% 이하)';
    bn.classList.remove('show'); void bn.offsetWidth; bn.classList.add('show');
    V20_BOSS.bannerShown++;
    try { noiseBurst(0.3, { vol: 0.085, type: 'lowpass', freq: 260, q: 0.7, freqTo: 60 }); } catch (e) { }
    try { if (window.shakeStage && state && state.shake) shakeStage(); } catch (e) { }
  }

  function v20TriggerEnrage(boss) {
    if (V20_BOSS.enraged) return;
    V20_BOSS.enraged = true;
    const bar = document.getElementById('v20BossBar'); if (bar) bar.classList.add('enraged');
    const ph = document.getElementById('v20BossPhase'); if (ph) ph.textContent = '광폭화';
    if (boss && boss.slotEl) boss.slotEl.classList.add('v20-enraged');
    v20BossBannerShow();
    try { toast(V20_BOSS.name + ' 광폭화! — HP 50% 이하, 격한 기세가 감도는다', 2200); } catch (e) { }
  }

  function v20UpdateBossBar() {
    if (!V20_BOSS.active) return;
    const b = (typeof B !== 'undefined') ? B : null;
    const boss = b && b._v20Boss;
    if (!boss) return;
    const max = Math.max(1, boss.maxHp || 1);
    const hp = Math.max(0, boss.hp || 0);
    const pct = Math.max(0, Math.min(100, hp / max * 100));
    V20_BOSS.hp = hp; V20_BOSS.maxHp = max; V20_BOSS.pct = Math.round(pct * 10) / 10;
    const fill = document.getElementById('v20BossFill'); if (fill) fill.style.width = pct.toFixed(1) + '%';
    const now = document.getElementById('v20BossHpNow'); if (now) now.textContent = v20Fmt(hp);
    const mx = document.getElementById('v20BossHpMax'); if (mx) mx.textContent = v20Fmt(max);
    const pc = document.getElementById('v20BossPct'); if (pc) pc.textContent = Math.round(pct) + '%';
    if (hp > 0 && pct <= 50 && !V20_BOSS.enraged) v20TriggerEnrage(boss);
    if (hp <= 0 && !V20_BOSS.defeated) {
      V20_BOSS.defeated = true;
      const bar = document.getElementById('v20BossBar'); if (bar) bar.classList.add('defeated');
      const ph = document.getElementById('v20BossPhase'); if (ph) ph.textContent = '격파';
    }
  }

  function v20BossClearFx(info) {
    const ov = document.getElementById('result');
    if (ov) ov.classList.add('v20-boss-clear');
    if (ov && !document.getElementById('v20BossClear')) {
      const el = document.createElement('div');
      el.id = 'v20BossClear'; el.className = 'v20-clear-banner';
      el.innerHTML = '<span class="v20-cb-seal">討</span><div><b>BOSS 격파</b><small>' + esc(info.name) + ' · ' + esc(info.label) + '</small></div>';
      ov.appendChild(el);
    }
    window.__v20LastBossClear = { name: info.name, kind: info.kind, label: info.label, at: Date.now() };
    try { SFX.buff(); } catch (e) { }
  }

  /* ---------------------------------------------------------------
     3. 도감 전기(傳記) — 11인 × 3장 해금 조건 · 보상 수령
     --------------------------------------------------------------- */
  function v20BioOwned(id) { return !!(state && state.chars && state.chars[id]); }
  function v20BioIsOnmyoji(id) { const d = CHARS[id]; return !!(d && d.role === '백귀술사'); }
  function v20BioCondText(id, no) {
    if (no === 1) return '보유 시 자동 개방';
    if (no === 2) return v20BioIsOnmyoji(id) ? 'Lv.10 달성' : 'Lv.10 달성 또는 각성';
    if (no === 3) return v20BioIsOnmyoji(id) ? '전투 10승 달성' : '4성 승급 또는 전투 10승';
    return '';
  }
  function v20BioUnlocked(id, no) {
    if (!v20BioOwned(id)) return false;
    const cs = state.chars[id];
    if (no === 1) return true;
    if (no === 2) return (cs.lv || 1) >= 10 || !!(state.awakened && state.awakened[id]);
    if (no === 3) {
      const wins = (state.stats && state.stats.wins) || 0;
      if (wins >= 10) return true;
      if (v20BioIsOnmyoji(id)) return false;
      const star = (window.V17 && V17.starOf) ? V17.starOf(id) : 0;
      return star >= 4;
    }
    return false;
  }
  function v20BioRwText(rw) {
    const a = [];
    if (rw.gold) a.push('금화 +' + (rw.gold >= 1000 ? Number(rw.gold).toLocaleString('en-US') : rw.gold));
    if (rw.jade) a.push('곡옥 +' + rw.jade);
    return a.join(' · ');
  }
  function v20BioState(id, no) {
    const key = id + ':' + no;
    const claimed = !!(state && state.bioClaimed && state.bioClaimed[key]);
    const unlocked = v20BioUnlocked(id, no);
    return { key: key, claimed: claimed, unlocked: unlocked, claimable: unlocked && !claimed };
  }
  function v20ClaimBio(key) {
    v20EnsureState();
    const parts = String(key || '').split(':');
    const id = parts[0], no = parseInt(parts[1], 10) || 0;
    const data = BIO_DATA[id], dataCh = data && data.chapters[no - 1];
    if (!dataCh) return { ok: false, reason: 'notfound' };
    if (!v20BioOwned(id)) { try { SFX.err(); toast('아직 인연을 맺지 못한 존재다 — 소환 또는 여정에서 만나면 전기가 열린다.'); } catch (e) { } return { ok: false, reason: 'locked' }; }
    if (!v20BioUnlocked(id, no)) { try { SFX.err(); toast('전기 ' + no + '은 아직 잠겨 있다 — ' + v20BioCondText(id, no)); } catch (e) { } return { ok: false, reason: 'locked' }; }
    if (state.bioClaimed[key]) return { ok: false, reason: 'already' };
    state.bioClaimed[key] = true;
    const rw = Object.assign({}, BIO_RW[no - 1]);
    if (rw.jade) state.jade += rw.jade;
    if (rw.gold) state.gold += rw.gold;
    const info = { ok: true, key: key, id: id, chapter: no, name: data.name, title: dataCh.title, rw: rw, at: Date.now() };
    window.__v20LastBio = info;
    try { SFX.coin(); toast('전기 보상 — ' + data.name + ' · 전기 ' + no + ' 「' + dataCh.title + '」 · ' + v20BioRwText(rw), 2500); } catch (e) { }
    try { updateRes(); saveNow(); } catch (e) { }
    v20RefreshCodex();
    return info;
  }
  function v20RefreshCodex() {
    try {
      if (typeof panelTab === 'undefined' || panelTab !== 'codex') return;
      const panel = document.getElementById('panel');
      if (!panel || panel.classList.contains('hidden')) return;
      const pb = document.getElementById('panelBody');
      const top = pb ? pb.scrollTop : 0;
      renderPanel();
      if (pb) pb.scrollTop = top;
    } catch (e) { console.warn('v20 codex refresh', e); }
  }

  function v20BioHtml(id) {
    const data = BIO_DATA[id];
    if (!data) return '';
    const owned = v20BioOwned(id);
    const unlockedN = [1, 2, 3].filter(n => v20BioUnlocked(id, n)).length;
    const claimedN = [1, 2, 3].filter(n => state.bioClaimed && state.bioClaimed[id + ':' + n]).length;
    const cards = data.chapters.map((ch, i) => {
      const no = i + 1;
      const stt = v20BioState(id, no);
      const cls = !stt.unlocked ? 'locked' : stt.claimed ? 'claimed' : 'claimable';
      const stateTxt = !stt.unlocked ? '잠김' : stt.claimed ? '수령 완료' : '수령 가능';
      const bodyTxt = stt.unlocked ? ch.text : (owned ? '조건을 채우면 전기가 열린다 — ' + v20BioCondText(id, no) : '아직 도담록에 기록되지 않은 존재다. 소환 또는 여정에서 인연을 맺으면 전기가 열린다.');
      const btnTxt = stt.claimed ? '수령 완료' : stt.claimable ? '보상 수령' : '잠김';
      return '<div class="v20-bio-card ' + cls + '" data-v20biocard="' + id + ':' + no + '">' +
        '<div class="v20-bio-top"><span class="v20-bio-no">傳 ' + no + '</span><b class="v20-bio-title">' + (stt.unlocked ? esc('전기 ' + no + ' · ' + ch.title) : esc('전기 ' + no + ' · ???')) + '</b><span class="v20-bio-st">' + stateTxt + '</span></div>' +
        '<p class="v20-bio-text">' + esc(bodyTxt) + '</p>' +
        '<div class="v20-bio-foot"><span class="v20-bio-rw">' + esc(v20BioRwText(BIO_RW[i])) + '</span>' +
        '<button class="v20-bio-btn ' + (stt.claimable ? 'claim' : '') + '" data-v20bio="' + id + ':' + no + '" ' + (stt.claimable ? '' : 'disabled') + '>' + btnTxt + '</button></div>' +
        '<small class="v20-bio-cond">조건 · ' + esc(v20BioCondText(id, no)) + '</small>' +
        '</div>';
    }).join('');
    return '<div class="v20-bio" data-v20bio-char="' + id + '">' +
      '<div class="v20-bio-head"><span class="v20-bio-seal">傳</span><b>전기 · 傳記</b><small>' + esc(data.name) + ' — 해금 ' + unlockedN + '/3 · 보상 수령 ' + claimedN + '/3</small></div>' +
      '<div class="v20-bio-list">' + cards + '</div></div>';
  }

  function v20InjectBio() {
    try {
      if (typeof panelTab === 'undefined' || panelTab !== 'codex') return;
      const host0 = document.getElementById('codexDetail');
      if (!host0) return;
      const old = host0.querySelector('.v20-bio'); if (old) old.remove();
      const id = (typeof codexSel !== 'undefined' && CHARS[codexSel]) ? codexSel : 'sira';
      host0.insertAdjacentHTML('beforeend', v20BioHtml(id));
    } catch (e) { console.warn('v20 bio inject', e); }
  }

  /* ---------------------------------------------------------------
     4. 설정 하단 버전 표기 v2.0 (이전 v1.9 → v2.0)
     --------------------------------------------------------------- */
  function v20PatchSettings() {
    try {
      const body = document.getElementById('setBody'); if (!body) return;
      const spans = body.querySelectorAll('span');
      for (const sp of spans) {
        if (sp.dataset && sp.dataset.v20ver === '1') continue;
        if ((sp.textContent || '').trim() === 'v1.9') {
          sp.dataset.v20ver = '1';
          sp.className = 'v20-gver';
          sp.innerHTML = '<b>v2.0</b><small>이전 v1.9 → v2.0</small>';
          break;
        }
      }
    } catch (e) { console.warn('v20 settings', e); }
  }

  /* ---------------------------------------------------------------
     5. 훅 설치 — 전투 · 패널 · 설정 · 상태
     --------------------------------------------------------------- */
  try {
    const _v20StartBattle = startBattle;
    startBattle = function (ch, st, opts) {
      const r = _v20StartBattle(ch, st, opts);
      try { v20OnBattleStart(); } catch (e) { console.warn('v20 startBattle', e); }
      return r;
    };
  } catch (e) { console.warn('v20 startBattle hook', e); }

  try {
    const _v20RefreshUnit = refreshUnit;
    refreshUnit = function (u) {
      const r = _v20RefreshUnit(u);
      try { if (V20_BOSS.active && u && typeof B !== 'undefined' && B && B._v20Boss === u) v20UpdateBossBar(); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v20 refreshUnit hook', e); }

  try {
    const _v20EndBattle = endBattle;
    endBattle = function (outcome) {
      let info = null;
      try {
        const b = (typeof B !== 'undefined') ? B : null;
        if (b && b._v20Boss && outcome === 'win') info = { name: b._v20Boss.name || V20_BOSS.name, kind: V20_BOSS.kind, label: V20_BOSS.label };
        if (b && b._v20Boss) V20_BOSS.cleared = (outcome === 'win');
      } catch (e) { }
      const r = _v20EndBattle(outcome);
      try {
        const ov = document.getElementById('result');
        if (ov) ov.classList.remove('v20-boss-clear');
        const old = document.getElementById('v20BossClear'); if (old) old.remove();
        if (info) {
          if (outcome === 'win') { V20_BOSS.defeated = true; v20BossClearFx(info); }
          else {
            const bar = document.getElementById('v20BossBar'); if (bar) bar.classList.add('hidden');
          }
        }
      } catch (e) { console.warn('v20 endBattle', e); }
      return r;
    };
  } catch (e) { console.warn('v20 endBattle hook', e); }

  let v20ScrollDetail = false;
  try {
    const _v20RenderPanel = renderPanel;
    renderPanel = function () {
      _v20RenderPanel();
      try {
        if (typeof panelTab !== 'undefined' && panelTab === 'codex') {
          v20EnsureState(); v20InjectBio();
          if (v20ScrollDetail) {
            v20ScrollDetail = false;
            const pb = document.getElementById('panelBody'), d = document.getElementById('codexDetail');
            if (pb && d) pb.scrollTop = Math.max(0, (d.offsetTop || 0) - 12);
          }
        }
      } catch (e) { console.warn('v20 panel', e); }
    };
  } catch (e) { console.warn('v20 renderPanel hook', e); }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      try { if (e.target && e.target.closest && e.target.closest('#panelBody .ch-card')) v20ScrollDetail = true; } catch (err) { }
    }, true);
  }

  try {
    const _v20OpenSettings = openSettings;
    openSettings = function () {
      _v20OpenSettings();
      try { v20EnsureState(); v20PatchSettings(); } catch (e) { console.warn('v20 openSettings', e); }
    };
  } catch (e) { console.warn('v20 openSettings hook', e); }

  try {
    const _v20NormalizeState = normalizeState;
    normalizeState = function (s, fallbackName) {
      const r = _v20NormalizeState(s, fallbackName);
      try { v20EnsureState(); } catch (e) { }
      return r;
    };
    const _v20LoadState = loadState;
    loadState = function (id) {
      const r = _v20LoadState(id);
      try { v20EnsureState(); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v20 state hook', e); }

  /* 도감 전기 보상 수령 — 위임 클릭 */
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      try {
        const btn = e.target && e.target.closest ? e.target.closest('[data-v20bio]') : null;
        if (!btn || btn.disabled) return;
        v20ClaimBio(btn.dataset.v20bio);
      } catch (err) { console.warn('v20 bio click', err); }
    });
  }

  /* 보스 바 주기 동기화 (지속 피해 등 refreshUnit을 거치지 않는 감소 대비) */
  setInterval(() => {
    try { if (V20_BOSS.active) v20UpdateBossBar(); } catch (e) { }
  }, 120);

  /* ---------------------------------------------------------------
     6. 초기화 · 공개 API
     --------------------------------------------------------------- */
  try { v20EnsureState(); } catch (e) { }
  try { v20DecorateTitle(); } catch (e) { }
  try { v20BossDom(); } catch (e) { }

  window.V20 = {
    version: '2.0',
    ensure: v20EnsureState,
    boss: {
      state: function () { return Object.assign({}, V20_BOSS); },
      of: function (b) { return b && b._v20Boss ? b._v20Boss : null; },
      pick: v20PickBoss,
      update: v20UpdateBossBar,
      kindLabel: KIND_LABEL
    },
    bio: {
      chars: BIO_CHARS.slice(),
      data: BIO_DATA,
      rewards: BIO_RW.map(o => Object.assign({}, o)),
      keys: BIO_KEYS.slice(),
      unlocked: v20BioUnlocked,
      cond: v20BioCondText,
      state: v20BioState,
      claim: v20ClaimBio,
      html: v20BioHtml,
      claimed: function () { v20EnsureState(); return JSON.parse(JSON.stringify(state.bioClaimed)); }
    },
    title: { decorate: v20DecorateTitle, petals: function () { return document.querySelectorAll('#v20Petals .v20-petal').length; } },
    settingsPatch: v20PatchSettings
  };
})();
