'use strict';
/* =====================================================================
   도담록 v1.5 — 어혼 4세트 실전투 효과 · 통일 화풍 적 스프라이트 ·
                     모바일 세로 정원(풀스크린 커버 크롭) · 3D 프리로드
   ===================================================================== */
(function v15Boot() {

  /* ---------------------------------------------------------------
     1. 통일 화풍 적 스프라이트 교체 (구화풍 e_*.png → v1.5 그림자 물든 통일 아트)
     --------------------------------------------------------------- */
  const V15_ENEMY_IMG = {
    e_karasu: 'assets/e15_karasu.png', e_hone: 'assets/e15_hone.png', e_aoandon: 'assets/e15_aoandon.png',
    e_kijo: 'assets/e15_kijo.png', e_yasha: 'assets/e15_yasha.png', e_ubume: 'assets/e15_ubume.png',
    e_kuro: 'assets/e15_kuro.png', e_higan: 'assets/e15_higan.png', e_orochi: 'assets/e15_orochi.png',
    e_nekomata: 'assets/e15_nekomata.png', e_zashiki_b: 'assets/e15_zashiki_b.png', e_shotengu: 'assets/e15_shotengu.png',
    e_uwo: 'assets/e15_uwo.png', e_aodokke: 'assets/e15_aodokke.png', e_mugosa: 'assets/e15_mugosa.png',
    e_yoho: 'assets/e15_yoho.png', e_momoka: 'assets/e15_momoka.png', e_manpa: 'assets/e15_manpa.png',
    e_ibaraki_b: 'assets/e15_ibaraki_b.png', e_momiji: 'assets/e15_momiji.png', e_kuroseimei: 'assets/e15_kuroseimei.png',
    e_yumiboss: 'assets/e15_yumiboss.png', e_butterfly: 'assets/e15_butterfly.png', e_jiangshi: 'assets/e15_jiangshi.png',
    e_musou: 'assets/e15_musou.png', e_yaobikuni: 'assets/e15_yaobikuni.png', e_final: 'assets/e15_final.png'
  };
  try {
    Object.keys(V15_ENEMY_IMG).forEach(k => { if (ENEMIES[k]) ENEMIES[k].img = V15_ENEMY_IMG[k]; });
    /* 대사 컷신 초상도 통일 화풍으로 */
    if (typeof STORY !== 'undefined' && STORY) {
      Object.values(STORY).forEach(sc => (sc.lines || []).forEach(ln => {
        if (ln.img === 'assets/e_kuro.png') ln.img = 'assets/e15_kuro.png';
        else if (ln.img === 'assets/e_higan.png') ln.img = 'assets/e15_higan.png';
        else if (ln.img === 'assets/kohaku.png') ln.img = 'assets/kohaku_npc.png';
      }));
    }
  } catch (e) { console.warn('v15 enemy art patch', e); }

  /* ---------------------------------------------------------------
     2. 어혼(御魂) 4세트 실전투 효과
        침녀 · 파세 · 심안 · 복고양이 · 화령 · 지장상 · 쟁 · 설유혼
     --------------------------------------------------------------- */
  const V15_SOUL_NAME = {
    s_chinnyeo: '침녀', s_parse: '파세', s_siman: '심안', s_bokgoyangi: '복고양이',
    s_hwaryeong: '화령', s_jijang: '지장상', s_jaeng: '쟁', s_seoryuhon: '설유혼'
  };
  window.__v15SoulLog = [];
  function v15SoulLog(setName, unit, target, extra) {
    try {
      const log = window.__v15SoulLog;
      log.push(Object.assign({ set: setName, unit: unit ? (unit.name || unit.charId || unit.ref) : '', side: unit ? unit.side : '', target: target ? (target.name || target.ref || '') : '', at: Date.now() }, extra || {}));
      if (log.length > 300) log.shift();
    } catch (e) { }
  }
  function v15SetIds(u) {
    if (!u || u.side !== 'ally' || !u.charId) return [];
    if (!state || !state.chars || !state.chars[u.charId]) return [];
    try { return soulSetSummary(u.charId).filter(s => s.fourOn).map(s => s.id); } catch (e) { return []; }
  }
  function v15Has4(u, id) { return v15SetIds(u).indexOf(id) >= 0; }
  let _v15LastHit = null;

  const _v15CalcDamage = calcDamage;
  calcDamage = function (u, t, sk) {
    const res = _v15CalcDamage(u, t, sk);
    const tag = { procs: [] };
    try {
      if (sk && sk.kind === 'dmg' && u && t && t.maxHp) {
        const sets = v15SetIds(u);
        const hpR = t.hp / t.maxHp;
        if (sets.indexOf('s_parse') >= 0 && hpR > 0.70) { res.dmg = Math.round(res.dmg * 1.40); tag.procs.push('s_parse'); }
        if (sets.indexOf('s_siman') >= 0 && hpR < 0.30) { res.dmg = Math.round(res.dmg * 1.50); tag.procs.push('s_siman'); }
        if (sets.indexOf('s_chinnyeo') >= 0 && res.crit && Math.random() < 0.40) {
          const extra = Math.max(1, Math.round(Math.min(t.maxHp * 0.10, u.atk * 1.20)));
          res.dmg += extra; res.extra = extra; tag.procs.push('s_chinnyeo');
        }
        /* 지장상: 치명타를 맞으면 HP 10% 보호막 (실제 생성은 피해 적용 뒤 resolveHit에서) */
        if (res.crit && v15Has4(t, 's_jijang')) tag.jijang = true;
      }
    } catch (e) { console.warn('v15 calc', e); }
    _v15LastHit = { u: u, t: t, sk: sk, res: res, tag: tag };
    return res;
  };

  const _v15ResolveHit = resolveHit;
  resolveHit = async function (u, t, sk, style, isUlt, isAlly) {
    await _v15ResolveHit(u, t, sk, style, isUlt, isAlly);
    if (!B || !t || !u) return;
    const lh = _v15LastHit;
    if (lh && lh.u === u && lh.t === t && lh.tag) {
      _v15LastHit = null;
      const tag = lh.tag;
      if (tag.procs.length) {
        tag.procs.forEach((id, i) => {
          const nm = V15_SOUL_NAME[id] || id;
          v15SoulLog(nm, u, t, { dmg: lh.res.dmg, extra: lh.res.extra || 0, crit: !!lh.res.crit });
          setTimeout(() => { if (B && t.el && !t.dead) popText(t, '어혼 · ' + nm, 'soul'); }, 80 + i * 70);
          if (id === 's_chinnyeo' && lh.res.extra) setTimeout(() => { if (B && t.el && !t.dead) popText(t, '침녀 +' + lh.res.extra, 'soulnum'); }, 150);
        });
      }
      if (tag.jijang && !t.dead && t.hp > 0) {
        const amt = Math.round(t.maxHp * 0.10);
        addStatus(t, 'shield', 2, amt);
        v15SoulLog('지장상', t, u, { shield: amt, crit: true });
        setTimeout(() => { if (B && t.el && !t.dead) popText(t, '어혼 · 지장상', 'soul'); }, 90);
        refreshUnit(t);
      }
    }
    if (!sk || sk.kind !== 'dmg' || t.side === u.side) return;
    /* 설유혼: 피격 시 12% 확률로 공격자를 빙결 */
    if (!t.dead && !u.dead && v15Has4(t, 's_seoryuhon') && Math.random() < 0.12) {
      v15SoulLog('설유혼', t, u, {});
      tryStatus(t, u, 'freeze', 1, 2);
      if (t.el) popText(t, '어혼 · 설유혼', 'soul');
      refreshUnit(u);
    }
    /* 쟁: 피해를 받을 때 35% 확률로 일반 공격으로 반격 (performAction 끝에서 처리) */
    if (!t.dead && !u.dead && !B._v15InCounter && v15Has4(t, 's_jaeng') && Math.random() < 0.35) {
      v15SoulLog('쟁', t, u, {});
      (B._v15PendingCounter || (B._v15PendingCounter = [])).push({ unit: t, target: u });
    }
  };

  const _v15PerformAction = performAction;
  performAction = async function (u, sk, target) {
    const r = await _v15PerformAction(u, sk, target);
    if (B && !B._v15InCounter && B._v15PendingCounter && B._v15PendingCounter.length) {
      let guard = 0;
      while (B && !B.over && B._v15PendingCounter.length && guard++ < 4) {
        const c = B._v15PendingCounter.shift();
        if (!c.unit || !c.target || c.unit.dead || c.target.dead) continue;
        B._v15InCounter = true;
        try {
          if (c.unit.el) popText(c.unit, '반격!', 'tag');
          await _v15PerformAction(c.unit, c.unit.kit.basic, c.target);
        } catch (e) { console.warn('v15 counter', e); }
        B._v15InCounter = false;
      }
    }
    return r;
  };

  /* 복고양이: 턴 시작 시 50% 확률로 도깨비불 +2 */
  const _v15TakeTurn = takeTurn;
  takeTurn = async function (u) {
    try {
      if (B && !B.over && u && !u.dead && u.side === 'ally' && v15Has4(u, 's_bokgoyangi') && Math.random() < 0.5) {
        B.dokko = Math.min(8, B.dokko + 2);
        renderDokko();
        v15SoulLog('복고양이', u, null, { dokko: B.dokko });
        popText(u, '어혼 · 복고양이 +2', 'soul');
      }
    } catch (e) { }
    return _v15TakeTurn(u);
  };

  /* 화령: 전투 시작 시 도깨비불 +3 (장착자 1명당) */
  const _v15StartBattle = startBattle;
  startBattle = function (ch, st, opts) {
    const r = _v15StartBattle(ch, st, opts);
    try {
      if (B && B.ready) {
        const carriers = (B.allies || []).filter(a => v15Has4(a, 's_hwaryeong'));
        if (carriers.length) {
          B.dokko = Math.min(8, 3 + 3 * carriers.length);
          renderDokko();
          v15SoulLog('화령', carriers[0], null, { dokko: B.dokko });
        }
      }
    } catch (e) { console.warn('v15 hwaryeong', e); }
    return r;
  };

  /* ---------------------------------------------------------------
     3. 모바일 세로(portrait) 정원 — 풀스크린 커버 크롭 + 좌우 스크롤
     --------------------------------------------------------------- */
  const V15_cy = { on: false, k: 1, savedPan: null };
  function v15IsPortrait() { return (window.innerHeight || 0) > (window.innerWidth || 0) * 1.02; }
  function v15PanMin() {
    if (!V15_cy.on) return PAN_MIN;
    const k = (window.innerHeight || 720) / 720;
    const vw = (window.innerWidth || 390) / k;
    return -(WORLD_W - vw);
  }
  function v15ViewW() {
    if (!V15_cy.on) return PAN_VIEW;
    const k = (window.innerHeight || 720) / 720;
    return (window.innerWidth || 390) / k;
  }
  function v15DefaultPan() {
    const vw = v15ViewW();
    return clamp(-(1900 - vw / 2), v15PanMin(), 0);   /* 토리이 문 + 주인공(1900) 중심 */
  }
  function v15OverlayOpen() {
    if (!stage) return false;
    const kids = stage.children;
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i];
      if (el.id === 'panel' || el.id === 'rankModal' || el.id === 'mailModal' || el.id === 'setModal' || el.id === 'result' || el.id === 'story' || el.id === 'cine' || el.classList.contains('modal-gen')) {
        if (el.classList.contains('hidden')) continue;
        return true;
      }
    }
    return false;
  }
  let _v15ResizeBusy = false;
  const _v15Resize = resize;
  function v15ResizeOrig() { _v15ResizeBusy = true; try { _v15Resize(); } finally { _v15ResizeBusy = false; } }
  function v15SyncCyPortrait(enter) {
    const want = curScreen === 'courtyard' && v15IsPortrait() && !v15OverlayOpen();
    if (want === V15_cy.on) {
      if (want) {
        V15_cy.k = (window.innerHeight || 720) / 720;
        pan.x = clamp(pan.x, v15PanMin(), 0);
        v15UpdatePanCy();
        if (enter) { const el = $('#cyCast'); if (el) el.style.transform = 'translateZ(0)'; }
      }
      return;
    }
    if (want) {
      V15_cy.on = true;
      stage.classList.add('cy-portrait');
      V15_cy.k = (window.innerHeight || 720) / 720;
      if (enter || V15_cy.savedPan == null) pan.x = v15DefaultPan();
      else pan.x = clamp(V15_cy.savedPan, v15PanMin(), 0);
      V15_cy.savedPan = null;
      const sh = $('#cySwipeHint');
      if (sh) { if (!sh.dataset.v15orig) sh.dataset.v15orig = sh.textContent; sh.textContent = '← 밀어서 마을 둘러보기 →'; }
      v15UpdatePanCy();
    } else {
      if (curScreen === 'courtyard' && V15_cy.on) V15_cy.savedPan = pan.x;
      V15_cy.on = false;
      stage.classList.remove('cy-portrait');
      const sh0 = $('#cySwipeHint');
      if (sh0 && sh0.dataset.v15orig) { sh0.textContent = sh0.dataset.v15orig; delete sh0.dataset.v15orig; }
      v15ResizeOrig();
    }
  }
  function v15UpdatePanCy() {
    const k = V15_cy.k = (window.innerHeight || 720) / 720;
    const world = $('#cyWorld');
    if (world) { world.style.transformOrigin = '0 0'; world.style.transform = `translate3d(${(pan.x * k).toFixed(2)}px,0,0) scale(${k})`; }
    const cast = $('#cyCast'); if (cast) cast.style.transform = 'translateZ(0)';
    stage.style.setProperty('--px2', (pan.x / 2560 * 9) + 'px');
    stage.style.setProperty('--py2', '0px');
    const vw = v15ViewW();
    const progress = clamp(-pan.x / (WORLD_W - vw), 0, 1);
    const active = Math.round(progress * 2);
    $$('#cyDots button').forEach((b, i) => b.classList.toggle('on', i === active));
    const hint = $('#cySwipeHint'); if (hint) hint.classList.toggle('hide', Math.abs(pan.x - v15DefaultPan()) > 90);
  }

  /* updatePan 래퍼: 세로 정원일 때 커버 스케일(scale k) 적용 */
  const _v15UpdatePan = updatePan;
  updatePan = function () {
    if (V15_cy.on) { pan.x = clamp(pan.x, v15PanMin(), 0); v15UpdatePanCy(); return; }
    _v15UpdatePan();
  };
  /* panScale 래퍼: 세로 정원의 px↔세계 단위 배율 = k */
  const _v15PanScale = panScale;
  panScale = function () { return V15_cy.on ? ((window.innerHeight || 720) / 720) : _v15PanScale(); };

  /* resize 래퍼: 세로 정원 중에는 fit 스케일을 건너뛰고 커버 크롭을 유지 */
  window.addEventListener('resize', () => { if (!_v15ResizeBusy) v15SyncCyPortrait(false); });
  window.addEventListener('orientationchange', () => { setTimeout(() => v15SyncCyPortrait(false), 160); setTimeout(() => v15SyncCyPortrait(false), 460); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (!_v15ResizeBusy) v15SyncCyPortrait(false); });

  /* showScreen 래퍼 */
  const _v15ShowScreen = showScreen;
  showScreen = function (name) {
    _v15ShowScreen(name);
    try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }
    try { v15SyncCyPortrait(true); } catch (e) { console.warn('v15 portrait sync', e); }
  };
  try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }

  /* 오버레이(패널·모달·연출) 열림/닫힘 감지 → fit 스케일과 세로 정원 모드를 자동 전환 */
  let _v15ObsQueued = false;
  function _v15QueueSync() {
    if (_v15ObsQueued) return; _v15ObsQueued = true;
    requestAnimationFrame(() => { _v15ObsQueued = false; try { v15SyncCyPortrait(false); } catch (e) { } });
  }
  try {
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'attributes' && m.target && m.target.closest && (m.target.id === 'cyTicker' || m.target.id === 'cyTickerTrack')) continue;
        _v15QueueSync(); return;
      }
    });
    mo.observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  } catch (e) { console.warn('v15 observer', e); }

  /* ---------------------------------------------------------------
     4. 3D 모델 백그라운드 프리로드 — 정원 입장 후 미리 받아 두어 전투 진입이 빠르다
     --------------------------------------------------------------- */
  let _v15Preloaded = false;
  function v15Preload3D() {
    if (_v15Preloaded || !window.Battle3D) return;
    _v15Preloaded = true;
    try { Battle3D.load(); } catch (e) { }
  }
  const _v15EnterCourtyard = enterCourtyard;
  enterCourtyard = function () {
    _v15EnterCourtyard();
    setTimeout(v15Preload3D, 900);
  };

  /* ---------------------------------------------------------------
     5. 공개 API (테스트 · 디버그용)
     --------------------------------------------------------------- */
  window.V15 = {
    get soulLog() { return window.__v15SoulLog; },
    get cyPortrait() { return V15_cy.on; },
    get viewW() { return v15ViewW(); },
    panMin: v15PanMin,
    setIds: v15SetIds, has4: v15Has4,
    calcDamage: function (u, t, sk) { return calcDamage(u, t, sk); },
    resolveHit: function (u, t, sk, style, isUlt, isAlly) { return resolveHit(u, t, sk, style, isUlt, isAlly); },
    performAction: function (u, sk, t) { return performAction(u, sk, t); },
    takeTurn: function (u) { return takeTurn(u); },
    enemyImg: V15_ENEMY_IMG
  };
})();
