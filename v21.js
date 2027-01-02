'use strict';
/* =====================================================================
   도담록 v2.1 — 달빛 벚꽃 정원(courtyard_sakura_v2.png)
   · 바닥 터치 → 세이메이(선택된 음양사) 걷기 이동 + 카메라(배경)가 함께
     부드럽게 추종 패닝 (데스크톱 1280×720 · 모바일 390×844 모두)
   · 달빛 파문 링 + 걷는 발자국 · 떨어지는 벚꽃잎(reduced-motion 존중)
   · 캐릭터 접지 그림자/비율/살짝 돌아선 자세/서로 다른 위상의 호흡
   · 토리이(탐험) · 등불(소환) · 나무 팻말(마을) 재배치
   ===================================================================== */
(function v21Boot() {
  if (window.V21) return;

  const W = 3840, H = 720;            /* 2배 광폭 벚꽃 정원 파노라마 폭/높이(월드 px) — 중앙 1920(960~2880)이 기존 정원 */
  const CX0 = 960;                     /* 기존 1920 월드 → 새 3840 월드 오프셋(기존 랜드마크는 +960) */
  const WALK_MIN = 110, WALK_MAX = 3730;
  const SPEED = 235;                   /* world px / s */
  const REDUCE = (() => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } })();

  /* ---- 월드 좌표 배치 (3840×720) — 기존 1920 정원 랜드마크는 전부 +960(CX0) 재정렬 ---- */
  const LS = {
    hero: { x: 936 + CX0, y: 660, h: 212 },
    kohaku: { x: 392 + CX0, y: 606, h: 104 },
    sides: {
      sira: { x: 616 + CX0, y: 638, h: 168 },
      kagura: { x: 1516 + CX0, y: 527, h: 172, seat: true },   /* 오른쪽 툇마루에 걸터앉음(무릎 아래는 마루 앞단에 가려짐) */
      hiromasa: { x: 1236 + CX0, y: 640, h: 184 }
    },
    feat: [{ x: 1350 + CX0, y: 622, h: 152 }, { x: 1500 + CX0, y: 634, h: 148 }, { x: 1700 + CX0, y: 486, h: 150 }],
    rest: [{ x: 226 + CX0, y: 650, h: 142 }, { x: 506 + CX0, y: 628, h: 136 }, { x: 1840 + CX0, y: 488, h: 142 }, { x: 1640 + CX0, y: 640, h: 138 }],
    dolls: { mail: { x: 1024 + CX0, y: 678 }, sushi: { x: 1074 + CX0, y: 678 }, gift: { x: 810 + CX0, y: 678 } },
    sign: { x: 1130 + CX0, y: 612 },
    hot: { journey: { x: 826 + CX0, y: 338 }, summon: { x: 1256 + CX0, y: 232 }, village: { x: 1130 + CX0, y: 548 } }
  };

  const S = { walking: false, raf: 0, last: 0, camFollow: false, stepT: 0, stepSide: 1, userPanned: false, panRaf: 0, panLast: 0, settleT: [], dbgCam: 0, dbgErr: '', dbgTick: 0, walkV: 0 };

  function heroObj() { try { return (window.V14World && V14World.cyHero) ? V14World.cyHero : null; } catch (e) { return null; } }
  function isPortrait() { try { return !!(window.V15 && V15.cyPortrait); } catch (e) { return false; } }
  function viewW() {
    if (isPortrait()) return Math.max(1, (window.innerWidth || 390) / ((window.innerHeight || 844) / 720));
    return 1280;
  }
  /* CSS px per world px (클라이언트 좌표 ↔ 월드 좌표) */
  function worldScale() {
    if (isPortrait()) return (window.innerHeight || 720) / 720;
    const el = $('#cyPan'); if (el) { const r = el.getBoundingClientRect(); if (r.width > 0) return r.width / 1280; }
    return 1;
  }
  function camMin() { return Math.min(0, -(W - viewW())); }          /* -2560 (1280) · -3507 (390×844) */
  function anchorFrac() { return isPortrait() ? 0.51 : 0.49; }      /* 주인공을 화면 중앙(세로는 살짝 오른쪽)에 */
  function camTargetFor(x) { return clamp(-(x - viewW() * anchorFrac()), camMin(), 0); }

  /* -----------------------------------------------------------------
     월드 구성물: 바닥 터치 레이어 · 마을 팻말 · 파문/발자국 레이어
     ----------------------------------------------------------------- */
  function ensureWorldBits() {
    const world = $('#cyWorld'); if (!world) return;
    const before = world.querySelector('#cyCast');
    if (!$('#v21Ground')) {
      const g = document.createElement('button');
      g.id = 'v21Ground'; g.type = 'button'; g.className = 'v21-ground'; g.tabIndex = -1;
      g.setAttribute('aria-label', '정원 바닥 — 터치한 곳으로 걸어갑니다');
      world.insertBefore(g, before);
    }
    if (!$('#v21Fx')) {
      const fx = document.createElement('div'); fx.id = 'v21Fx'; fx.className = 'v21-fx'; fx.setAttribute('aria-hidden', 'true');
      world.insertBefore(fx, before);
    }
    const loc = $('#cyLoc'), scr = $('#scr-courtyard');
    if (loc && scr && loc.parentNode !== scr) { scr.appendChild(loc); loc.classList.add('v21-loc'); }
    if (!$('#v21Sign')) {
      const s = document.createElement('div'); s.id = 'v21Sign'; s.className = 'v21-sign'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<i class="sg-post"></i><i class="sg-plank"></i><i class="sg-rope"></i>';
      world.insertBefore(s, before);
    }
  }

  /* -----------------------------------------------------------------
     캐릭터/말풍선 배치 (v14 렌더 DOM을 새 정원 좌표로 재배치)
     ----------------------------------------------------------------- */
  function figStyle(el, p) { if (!el || !p) return; el.style.left = p.x + 'px'; el.style.bottom = (H - p.y) + 'px'; el.style.height = p.h + 'px'; }
  function v21LayoutBubbles() {
    const box = $('#bubbles'); if (!box) return;
    box.querySelectorAll('.bubble').forEach(b => {
      if (b.dataset.b === 'kohaku') { const k = LS.kohaku; b.style.left = (k.x + 28) + 'px'; b.style.top = (k.y - k.h - 12) + 'px'; }
      else { const p = LS.sides[b.dataset.cid]; if (p) { b.style.left = (p.x + 40) + 'px'; b.style.top = (p.y - p.h - 12) + 'px'; } }
    });
  }
  function v21LayoutCast() {
    const box = $('#cyCast'); if (!box) return;
    const k = box.querySelector('.cy-kohaku');
    if (k) { figStyle(k, LS.kohaku); k.classList.add('v21-fig'); }
    ['sira', 'kagura', 'hiromasa'].forEach(id => {
      const el = box.querySelector('.cast-fig.side-' + id); if (!el) return;
      const p = LS.sides[id]; figStyle(el, p); el.classList.add('v21-fig'); el.classList.toggle('v21-seat', !!p.seat);
    });
    const hero = box.querySelector('.cast-fig.hero');
    if (hero) { const h = heroObj(); hero.style.bottom = (H - LS.hero.y) + 'px'; hero.style.height = LS.hero.h + 'px'; hero.style.left = (h ? h.x : LS.hero.x) + 'px'; hero.classList.add('v21-fig', 'v21-hero'); }
    box.querySelectorAll('.cast-fig.feat').forEach((el, i) => {
      const p = LS.feat[Math.min(i, LS.feat.length - 1)]; figStyle(el, p); el.classList.add('v21-fig'); el.classList.toggle('v21-deck', p.y < 540);
    });
    box.querySelectorAll('.cast-fig.rest').forEach((el, i) => {
      const p = LS.rest[Math.min(i, LS.rest.length - 1)]; figStyle(el, p); el.classList.add('v21-fig'); el.classList.toggle('v21-deck', p.y < 540);
    });
    box.querySelectorAll('.cy-doll').forEach(el => {
      const p = LS.dolls[el.dataset.doll]; if (!p) return;
      el.style.left = p.x + 'px'; el.style.bottom = (H - p.y) + 'px'; el.classList.add('v21-doll');
    });
    /* 서로 다른 방향/위상의 자연스러운 대기 자세 */
    let n = 0;
    const turns = [-13, 11, -9, 12, -11, 9, -8, 12, -10, 8, -12, 10];
    box.querySelectorAll('.cast-fig').forEach(el => {
      if (el.classList.contains('hero')) { el.style.setProperty('--v21-turn', '-30deg'); return; }
      el.style.setProperty('--v21-turn', turns[n % turns.length] + 'deg');
      el.style.setProperty('--v21-dur', (4.6 + (n % 5) * 0.55).toFixed(2) + 's');
      el.style.setProperty('--v21-delay', (-(0.3 + n * 0.77) % 6).toFixed(2) + 's');
      n++;
    });
    updateHeroDom();
  }
  function updateHeroDom() {
    const el = document.querySelector('#cyCast .cast-fig.hero'); const h = heroObj(); if (!el || !h) return;
    el.style.left = h.x.toFixed(1) + 'px';
    el.classList.toggle('walking', !!h.walk);
    el.classList.toggle('flipped', h.facing < 0);
  }

  /* v14가 다시 그릴 때마다(입장·스킨·대표 식신 변경·가져오기) 새 좌표로 재배치 */
  try {
    const mo = new MutationObserver(muts => {
      for (const m of muts) {
        if (!m.target) continue;
        if (m.target.id === 'cyCast') { v21LayoutCast(); }
        else if (m.target.id === 'bubbles') { v21LayoutBubbles(); }
      }
    });
    const cbox = $('#cyCast'), bbox = $('#bubbles');
    if (cbox) mo.observe(cbox, { childList: true });
    if (bbox) mo.observe(bbox, { childList: true });
  } catch (e) { console.warn('v21 observer', e); }

  /* -----------------------------------------------------------------
     파문 링 · 발자국
     ----------------------------------------------------------------- */
  function spawnRipple(x, y) {
    const fx = $('#v21Fx'); if (!fx) return;
    const el = document.createElement('i'); el.className = 'v21-ripple';
    el.style.left = clamp(x, 20, W - 20).toFixed(1) + 'px'; el.style.top = clamp(y, 540, 706).toFixed(1) + 'px';
    fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) { } }, 1300);
  }
  function spawnStep(x, y) {
    if (REDUCE) return;
    const fx = $('#v21Fx'); if (!fx) return;
    const el = document.createElement('i'); el.className = 'v21-step';
    el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
    fx.appendChild(el); setTimeout(() => { try { el.remove(); } catch (e) { } }, 1100);
  }

  /* -----------------------------------------------------------------
     걷기 + 카메라 추종 엔진
     ----------------------------------------------------------------- */
  function cancelCameraAnim() { if (S.panRaf) { cancelAnimationFrame(S.panRaf); S.panRaf = 0; } pan.vel = 0; }

  function walkTo(wx, wy, opts) {
    const h = heroObj(); if (!h) return { ok: false };
    cancelCameraAnim();
    const tx = clamp(wx, WALK_MIN, WALK_MAX);
    const ty = (typeof wy === 'number' && isFinite(wy)) ? wy : LS.hero.y + 4;
    spawnRipple(tx, ty);
    const dx = tx - h.x;
    if (Math.abs(dx) < 4) { h.tx = tx; return { ok: true, tx: tx, moved: 0 }; }
    h.facing = dx < 0 ? -1 : 1;
    h.tx = tx; h.walk = true;
    S.camFollow = true; S.userPanned = false;
    startEngine();
    return { ok: true, tx: tx, moved: tx - h.x };
  }

  function startEngine() { if (S.raf) return; S.last = performance.now(); S.raf = requestAnimationFrame(tick); }

  function tick(t) {
    const h = heroObj(); if (!h) { S.raf = 0; return; }
    const dt = Math.min(48, Math.max(1, t - S.last)); S.last = t; S.dbgTick++;
    if (h.walk) {
      const d = h.tx - h.x; const remain = Math.abs(d);
      /* v2.6: 출발 가속(ease-in) + 도착 직전 감속(ease-out) — 뚝 멈추거나 툭 튀지 않는다 */
      S.walkV += (1 - S.walkV) * Math.min(1, dt / 120);
      const easeOut = remain < 84 ? Math.max(0.22, remain / 84) : 1;
      const sp = SPEED * dt / 1000 * Math.max(0.001, S.walkV) * easeOut;
      if (remain <= sp) { h.x = h.tx; h.walk = false; }
      else { h.x += Math.sign(d) * sp; }
      if (remain > 6) h.facing = d < 0 ? -1 : 1;
      updateHeroDom();
      S.stepT -= dt * Math.max(0.3, S.walkV);
      if (S.stepT <= 0) { S.stepT = 195; spawnStep(h.x + (S.stepSide > 0 ? 15 : -15), LS.hero.y - 3); S.stepSide = -S.stepSide; }
    } else {
      S.walkV += (0 - S.walkV) * Math.min(1, dt / 70);
    }
    if (S.camFollow && !pan.dragging) {
      try {
        const tgt = camTargetFor(h.x);
        const diff = tgt - pan.x;
        const k = 1 - Math.pow(0.938, dt / 16.667);      /* v2.6: 더 부드러운 lerp 댐핑(시상수 ~260ms) — 끊김 없는 카메라 추종 */
        S.dbgCam++;
        /* 걷는 중에는 절대 추종을 끝내지 않는다(첫 프레임 dt가 작아 diff≈0 이 되는 경우 방지) */
        if (!h.walk && Math.abs(diff) < 0.35) { pan.x = tgt; S.camFollow = false; updatePan(); }
        else { pan.x = clamp(pan.x + diff * k, camMin(), 0); updatePan(); }
      } catch (err) { S.dbgErr = String(err && err.stack || err); S.camFollow = false; }
    }
    if (h.walk || S.camFollow) S.raf = requestAnimationFrame(tick);
    else S.raf = 0;
  }

  /* -----------------------------------------------------------------
     updatePan — 새 월드 폭(3840) 기준으로 클램프, 세로(portrait) 커버 스케일 유지
     ----------------------------------------------------------------- */
  const _v21PrevUpdatePan = updatePan;
  updatePan = function () {
    pan.x = clamp(pan.x, camMin(), 0);
    _v21PrevUpdatePan();
    const world = $('#cyWorld'); const panEl = $('#cyPan');
    if (world) {
      if (isPortrait()) {
        const k = (window.innerHeight || 720) / 720;
        world.style.transformOrigin = '0 0';
        world.style.transform = `translate3d(${(pan.x * k).toFixed(2)}px,0,0) scale(${k})`;
      }
    }
    const cast = $('#cyCast'); if (cast) cast.style.transform = 'translateZ(0)';
    /* 위치 표시(현재 구역) · 도트 */
    const vw = viewW();
    const prog = clamp(-pan.x / Math.max(1, (W - vw)), 0, 1);
    const active = Math.round(prog * 2);
    document.querySelectorAll('#cyDots button').forEach((b, i) => b.classList.toggle('on', i === active));
    const loc = $('#cyLoc'); if (loc) loc.textContent = '現 · ' + (prog < 0.34 ? '왼쪽 · 벚꽃 산책길' : prog < 0.67 ? '가운데 · 달빛 토리이' : '오른쪽 · 붉은 등불 회랑');
    const hint = $('#cySwipeHint'); if (hint) hint.classList.toggle('hide', Math.abs(pan.x - camTargetFor(heroObj() ? heroObj().x : LS.hero.x)) > 110);
    const px = pan.x / Math.max(1, (W - vw));
    stage.style.setProperty('--px2', (px * 7) + 'px');
    return pan.x;
  };
  try { panMinX = function () { return camMin(); }; } catch (e) { }

  /* -----------------------------------------------------------------
     바닥 터치(탭=걷기 / 드래그=둘러보기) — v21 전용 입력
     ----------------------------------------------------------------- */
  function bindGround() {
    const g = $('#v21Ground'); if (!g) return;
    let st = null;
    g.addEventListener('pointerdown', e => {
      if (curScreen !== 'courtyard') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelCameraAnim();
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), pan0: pan.x, moved: false, lastX: e.clientX, lastT: performance.now(), vel: 0 };
      try { g.setPointerCapture(e.pointerId); } catch (err) { }
      try { e.preventDefault(); } catch (err) { }
    });
    g.addEventListener('pointermove', e => {
      if (!st || e.pointerId !== st.id) return;
      const dxp = e.clientX - st.x, dyp = e.clientY - st.y;
      if (!st.moved && Math.hypot(dxp, dyp) > 7) { st.moved = true; S.camFollow = false; S.userPanned = true; pan.dragging = true; $('#cyPan').classList.add('dragging'); }
      if (!st.moved) return;
      const sc = worldScale(); const now = performance.now();
      pan.x = clamp(st.pan0 + dxp / sc, camMin(), 0);
      const dt = Math.max(1, now - st.lastT); const inst = ((e.clientX - st.lastX) / sc) / dt;
      st.vel = st.vel * 0.6 + inst * 0.4; st.lastX = e.clientX; st.lastT = now;
      updatePan();
    });
    const end = (e, canceled) => {
      if (!st || e.pointerId !== st.id) return;
      const s = st; st = null; pan.dragging = false; try { $('#cyPan').classList.remove('dragging'); } catch (err) { }
      if (canceled) return;
      if (s.moved) {
        const v = clamp(s.vel * 0.85, -0.55, 0.55);
        if (Math.abs(v) > 0.03) { pan.vel = v; S.panLast = performance.now(); S.panRaf = requestAnimationFrame(inertiaFrame); }
        else { pan.vel = 0; updatePan(); }
        return;
      }
      const dt = performance.now() - s.t;
      if (dt > 640) return;
      const r = $('#cyPan').getBoundingClientRect(); const sc = worldScale();
      const wx = (e.clientX - r.left) / sc - pan.x;
      const wy = (e.clientY - r.top) / sc;
      walkTo(wx, wy);
    };
    g.addEventListener('pointerup', e => end(e, false));
    g.addEventListener('pointercancel', e => end(e, true));
    g.addEventListener('dragstart', e => e.preventDefault());
    g.addEventListener('contextmenu', e => e.preventDefault());
  }
  function inertiaFrame(t) {
    const dt = Math.min(34, Math.max(1, t - S.panLast)); S.panLast = t;
    pan.x = clamp(pan.x + pan.vel * dt, camMin(), 0); pan.vel *= Math.pow(0.88, dt / 16.667);
    updatePan();
    if (Math.abs(pan.vel) > 0.02 && pan.x > camMin() && pan.x < 0) S.panRaf = requestAnimationFrame(inertiaFrame);
    else { pan.vel = 0; S.panRaf = 0; }
  }

  /* 도트(구역 이동) — 3840 월드 기준으로 재연결 */
  function animatePan(tgt, dur) {
    cancelCameraAnim(); S.camFollow = false; S.userPanned = true;
    const from = pan.x, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / (dur || 520)), e2 = 1 - Math.pow(1 - k, 3);
      pan.x = from + (tgt - from) * e2; updatePan();
      if (k < 1) S.panRaf = requestAnimationFrame(step); else S.panRaf = 0;
    };
    S.panRaf = requestAnimationFrame(step);
  }
  function rebindDots() {
    const box = $('#cyDots'); if (!box) return;
    const titles = ['왼쪽 · 벚꽃 산책길과 정자', '가운데 · 달빛 토리이와 돌길', '오른쪽 · 회랑과 등불·오마모리 길'];
    Array.from(box.children).forEach((b, i) => {
      const nb = b.cloneNode(true); const old = b; old.parentNode.replaceChild(nb, old);
      nb.title = titles[i] || nb.title;
      nb.addEventListener('click', ev => {
        ev.stopPropagation(); try { SFX.click(); } catch (e) { }
        const vw = viewW();
        const tgt = i === 0 ? 0 : i === 1 ? clamp(-(W / 2 - vw * anchorFrac()), camMin(), 0) : camMin();
        animatePan(tgt, 520);
      });
    });
  }

  /* 키보드 좌우 이동(데스크톱): v14 내부 워커를 멈추고 v21 엔진으로 */
  window.addEventListener('keydown', e => {
    try {
      if (curScreen !== 'courtyard' || !state) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      const h = heroObj(); if (!h) return;
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      h.walk = false; h.facing = dir;               /* v14 walkTick 정지 */
      const tx = clamp(h.x + dir * 230, WALK_MIN, WALK_MAX);
      requestAnimationFrame(() => { walkTo(tx, LS.hero.y); });
    } catch (err) { }
  });

  /* -----------------------------------------------------------------
     벚꽃잎 파티클 (fxSkin='petal') · reduced-motion 이면 띄우지 않음
     ----------------------------------------------------------------- */
  function applyPetals(reset) {
    try {
      fxSkin = 'petal';
      if (reset || !parts.length) resetParts();
      if (REDUCE) { parts.length = 0; return; }
      while (parts.length < 46) parts.push(spawnPart(true));
    } catch (e) { console.warn('v21 petals', e); }
  }

  /* -----------------------------------------------------------------
     입장/화면 전환 · 스킨 · 설정 버전 패치
     ----------------------------------------------------------------- */
  function v21OnEnter() {
    ensureWorldBits();
    bindGround(); rebindDots();
    const h = heroObj();
    if (h) { h.x = h.tx = LS.hero.x; h.walk = false; h.facing = 1; }
    S.camFollow = false; S.userPanned = false; S.walking = false;
    cancelCameraAnim();
    pan.x = camTargetFor(LS.hero.x);
    updatePan();
    v21LayoutCast(); v21LayoutBubbles();
    applyPetals(true);
    v21Settle();
  }
  /* v15 세로 전환이 pan.x를 되돌린 직후에도 주인공 중심 카메라를 다시 맞춘다 */
  function v21Settle() {
    const fix = () => {
      try {
        if (curScreen !== 'courtyard' || S.userPanned) return;
        const h = heroObj(); if (!h) return;
        if (h.walk || S.raf) return;                  /* 걷는 중에는 엔진이 따라간다 */
        const tgt = camTargetFor(h.x);
        if (Math.abs(tgt - pan.x) > 0.5) { pan.x = tgt; }
        pan.x = clamp(pan.x, camMin(), 0);
        updatePan(); v21LayoutCast(); v21LayoutBubbles();
      } catch (e) { }
    };
    requestAnimationFrame(fix); setTimeout(fix, 80); setTimeout(fix, 320);
  }

  try {
    const _v21Enter = enterCourtyard;
    enterCourtyard = function () { _v21Enter(); try { v21OnEnter(); } catch (e) { console.warn('v21 enter', e); } };
  } catch (e) { console.warn('v21 enter hook', e); }

  try {
    const _v21Show = showScreen;
    showScreen = function (name) {
      _v21Show(name);
      try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }
      if (name === 'courtyard') { try { v21OnEnter(); } catch (e) { console.warn('v21 show', e); } }
    };
    if (window.MG) MG.showScreen = showScreen;
  } catch (e) { console.warn('v21 show hook', e); }

  try {
    const _v21ApplySkin = applySkin;
    applySkin = function (id) {
      _v21ApplySkin(id);
      try { if (window.V14World) { V14World.renderCast(); V14World.renderBubbles(); } } catch (e) { }
      try { applyPetals(true); pan.x = clamp(pan.x, camMin(), 0); updatePan(); v21LayoutCast(); v21LayoutBubbles(); } catch (e) { }
    };
    if (window.MG) MG.applySkin = applySkin;
  } catch (e) { console.warn('v21 skin hook', e); }

  /* 전역 renderCast/renderBubbles → v14 렌더러(코하쿠·인형 포함)로 일원화 */
  try { renderCast = function () { if (window.V14World) V14World.renderCast(); }; } catch (e) { }
  try { renderBubbles = function () { if (window.V14World) V14World.renderBubbles(); }; } catch (e) { }
  try { if (window.MG) { MG.renderCast = renderCast; MG.renderBubbles = renderBubbles; } } catch (e) { }

  /* 창 크기/회전: 클램프 + 세로 커버 스케일 재적용 */
  function onResize() {
    setTimeout(() => { try { if (curScreen !== 'courtyard') return; pan.x = clamp(pan.x, camMin(), 0); updatePan(); v21LayoutCast(); v21LayoutBubbles(); if (!S.userPanned && !S.raf) v21Settle(); } catch (e) { } }, 40);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => { setTimeout(onResize, 180); setTimeout(onResize, 480); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

  function v21PatchSettings() {
    try {
      const body = document.getElementById('setBody'); if (!body || body.querySelector('.v21-gver')) return;
      const v20 = body.querySelector('.v20-gver');
      const el = document.createElement('span'); el.className = 'v21-gver';
      el.innerHTML = '<b>v2.1</b><small>이전 v2.0 → v2.1 · 달빛 벚꽃 정원 · 바닥 터치 이동 카메라 추종</small>';
      if (v20 && v20.parentNode) v20.parentNode.insertBefore(el, v20.nextSibling); else body.appendChild(el);
    } catch (e) { }
  }
  try {
    const _v21OpenSettings = openSettings;
    openSettings = function () { _v21OpenSettings(); try { v21PatchSettings(); } catch (e) { } };
  } catch (e) { console.warn('v21 settings hook', e); }

  /* -----------------------------------------------------------------
     초기화 · 공개 API
     ----------------------------------------------------------------- */
  try { ensureWorldBits(); bindGround(); rebindDots(); applyPetals(true); } catch (e) { console.warn('v21 init', e); }
  try { if (typeof state !== 'undefined' && state && curScreen === 'courtyard') v21OnEnter(); } catch (e) { }

  window.V21 = {
    version: '2.1',
    worldW: W, worldH: H,
    layout: LS,
    reduceMotion: REDUCE,
    viewW: viewW, camMin: camMin, camTargetFor: camTargetFor, worldScale: worldScale, anchor: anchorFrac,
    walkTo: function (wx, wy) { return walkTo(wx, wy); },
    hero: function () { const h = heroObj() || {}; return { x: h.x, tx: h.tx, walk: !!h.walk, facing: h.facing }; },
    cam: function () {
      const world = $('#cyWorld'); let tx = 0;
      try { const tr = getComputedStyle(world).transform; const m = /matrix\(([^)]+)\)/.exec(tr); if (m) tx = parseFloat(m[1].split(',')[4]); } catch (e) { }
      return { panX: pan.x, tx: tx, viewW: viewW(), camMin: camMin(), portrait: isPortrait() };
    },
    refresh: v21OnEnter, debug: function () { return { camFollow: S.camFollow, dragging: !!pan.dragging, raf: S.raf, dbgCam: S.dbgCam, dbgTick: S.dbgTick, dbgErr: S.dbgErr, userPanned: S.userPanned }; },
    layoutCast: v21LayoutCast, layoutBubbles: v21LayoutBubbles,
    petals: function () { try { return { skin: fxSkin, n: parts.length }; } catch (e) { return null; } }
  };
})();
