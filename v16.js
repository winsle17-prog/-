'use strict';
/* =====================================================================
   도담록 v1.6 — 어혼 14종 4세트 완성(신규 6종) · 각성 던전 재료/각성 실행 ·
                     정원 종이 인형 재배치 · 3D GLB 프리로드 진행 배지
   ===================================================================== */
(function v16Boot() {

  /* ---------------------------------------------------------------
     1. 어혼 14종 — 신규 6종 실전투 효과
        음마라 · 나무요괴 · 종령 · 조개정령 · 아미키리 · 피복
     --------------------------------------------------------------- */
  const V16_SOUL_NAME = {
    s_eummara: '음마라', s_namuyo: '나무요괴', s_jongnyeong: '종령',
    s_jogae: '조개정령', s_amikiri: '아미키리', s_pibok: '피복'
  };
  function v16Has4(u, id) { try { return !!(window.V15 && V15.has4(u, id)); } catch (e) { return false; } }
  function v16SoulLog(setName, unit, target, extra) {
    try {
      const log = window.__v15SoulLog || (window.__v15SoulLog = []);
      log.push(Object.assign({
        set: setName, unit: unit ? (unit.name || unit.charId || unit.ref) : '', side: unit ? unit.side : '',
        target: target ? (target.name || target.ref || '') : '', at: Date.now()
      }, extra || {}));
      if (log.length > 300) log.shift();
    } catch (e) { }
  }
  function v16Pop(u, txt, cls) {
    try { if (u && u.el && typeof popText === 'function') popText(u, txt, cls || 'soul'); } catch (e) { }
  }

  /* 아미키리: 치명타 발생 시 대상 방어력 20% 무시 — app.js calcDamage가 치명타 판정 직후 호출 */
  window.v16DefIgnore = function (u, t) {
    try { if (u && u.side === 'ally' && v16Has4(u, 's_amikiri')) return 0.20; } catch (e) { }
    return 0;
  };
  /* 나무요괴: 시전자의 모든 회복(치유·보호막) 효과 +20% (대상 HP 20% 이하이면 +50%) — app.js heal/shield 계산에서 호출 */
  window.v16HealAmp = function (u, t, amt) {
    try {
      if (u && u.side === 'ally' && amt > 0 && v16Has4(u, 's_namuyo')) {
        const low = !!(t && t.maxHp && (t.hp / t.maxHp) <= 0.20);
        const mult = low ? 1.5 : 1.2;
        const out = Math.round(amt * mult);
        v16SoulLog('나무요괴', u, t, { heal: out, base: amt, mult: mult });
        if (t && t.el) setTimeout(() => { if (typeof B !== 'undefined' && B && !t.dead) v16Pop(t, '어혼 · 나무요괴'); }, 60);
        return out;
      }
    } catch (e) { console.warn('v16 healAmp', e); }
    return amt;
  };

  let _v16LastHit = null;
  const _v16CalcDamage = calcDamage;
  calcDamage = function (u, t, sk) {
    const wasAlive = !!(t && !t.dead && t.hp > 0);
    const res = _v16CalcDamage(u, t, sk);
    const procs = [];
    try {
      if (sk && sk.kind === 'dmg' && u && t && t.maxHp) {
        /* 피복: 받는 피해 30% 감소 (아군 수호자) */
        if (t.side === 'ally' && res.dmg > 1 && v16Has4(t, 's_pibok')) {
          res.dmg = Math.max(1, Math.round(res.dmg * 0.70));
          procs.push('s_pibok');
        }
        /* 아미키리: 치명타 시 방어 20% 무시 적용됨 → 발동 팝업·로그 */
        if (res.crit && v16Has4(u, 's_amikiri')) procs.push('s_amikiri');
      }
    } catch (e) { console.warn('v16 calc', e); }
    _v16LastHit = { u: u, t: t, sk: sk, res: res, procs: procs, wasAlive: wasAlive };
    return res;
  };

  const _v16ResolveHit = resolveHit;
  resolveHit = async function (u, t, sk, style, isUlt, isAlly) {
    await _v16ResolveHit(u, t, sk, style, isUlt, isAlly);
    if (!B || !t || !u) return;
    const lh = _v16LastHit; _v16LastHit = null;
    if (!lh || lh.u !== u || lh.t !== t) return;
    const res = lh.res || {};
    try {
      (lh.procs || []).forEach((id, i) => {
        const nm = V16_SOUL_NAME[id] || id;
        const wearer = (id === 's_pibok') ? t : u;      /* 피복은 맞는 쪽이 장착자 */
        const foe = (id === 's_pibok') ? u : t;
        v16SoulLog(nm, wearer, foe, { dmg: res.dmg, crit: !!res.crit });
        setTimeout(() => { if (B && ((id === 's_pibok') ? wearer.el : t.el) && !t.dead) v16Pop(wearer, '어혼 · ' + nm); }, 80 + i * 70);
      });
      if (!sk || sk.kind !== 'dmg') return;
      /* 종령: 피해를 줄 때 8% 확률로 대상 기절 (1턴) */
      if (!t.dead && u.side === 'ally' && t.side === 'enemy' && v16Has4(u, 's_jongnyeong') && Math.random() < 0.08) {
        v16SoulLog('종령', u, t, {});
        tryStatus(u, t, 'stun', 1, 1);
        v16Pop(u, '어혼 · 종령');
        refreshUnit(t);
      }
      /* 음마라: 적 처치 시 도깨비불 +3 */
      if (lh.wasAlive && t.dead && u.side === 'ally' && t.side === 'enemy' && v16Has4(u, 's_eummara')) {
        B.dokko = Math.min(8, B.dokko + 3);
        renderDokko();
        v16SoulLog('음마라', u, t, { dokko: B.dokko });
        v16Pop(u, '어혼 · 음마라 +3');
      }
    } catch (e) { console.warn('v16 resolveHit', e); }
  };

  /* 조개정령: 전투 시작 시 아군 전체에 시전자 최대 HP 10% 보호막 (1턴) */
  const _v16StartBattle = startBattle;
  startBattle = function (ch, st, opts) {
    const r = _v16StartBattle(ch, st, opts);
    try {
      if (B && B.ready) {
        const carriers = (B.allies || []).filter(a => v16Has4(a, 's_jogae'));
        if (carriers.length) {
          const c = carriers.reduce((a, b) => (b.maxHp > a.maxHp ? b : a), carriers[0]);
          const amt = Math.max(1, Math.round(c.maxHp * 0.10));
          B.allies.forEach(a => { if (!a.dead) addStatus(a, 'shield', 1, amt); });
          v16SoulLog('조개정령', c, null, { shield: amt, targets: B.allies.length });
          v16Pop(c, '어혼 · 조개정령');
          refreshAllUnits();
        }
      }
    } catch (e) { console.warn('v16 jogae', e); }
    return r;
  };

  /* ---------------------------------------------------------------
     2. 각성(覺醒) — 각성 던전 재료 드랍 · 재료 저장 · 실제 각성 강화
     --------------------------------------------------------------- */
  const AW_ELEMS = {
    fire: { id: 'fire', name: '화', hanja: '火', mat: '업화륜', color: '#ff9a66', floor: 'aw-fire' },
    water: { id: 'water', name: '수', hanja: '水', mat: '수령리', color: '#7cc4ff', floor: 'aw-water' },
    wind: { id: 'wind', name: '풍', hanja: '風', mat: '풍전부', color: '#86e6b0', floor: 'aw-wind' },
    thunder: { id: 'thunder', name: '뇌', hanja: '雷', mat: '천뢰고', color: '#ffd76a', floor: 'aw-thunder' }
  };
  const AW_GRADES = { low: '하급', mid: '중급', high: '고급' };
  /* 식신별 각성 속성 (원작 각성 재료: 업화륜·수령리·풍전부·천뢰고) */
  const AW_CHAR_ELEM = {
    yukino: 'water', ubume: 'water',
    mio: 'wind', yama: 'wind', zashiki: 'wind',
    tenmaru: 'thunder',
    akatsuki: 'fire', oni: 'fire', kohaku: 'wind'
  };
  /* 등급별 필요 재료 — 각성 던전 1회 클리어(하급 3·중급 1)로 N/R/SR 1명 각성 가능, SSR은 2회 */
  const AW_REQ = { N: { low: 2, mid: 1 }, R: { low: 2, mid: 1 }, SR: { low: 3, mid: 1 }, SSR: { low: 4, mid: 2 } };
  const AW_DROP = { low: 3, mid: 1, highChance: 0.12 };
  const AW_STAT = { hp: 1.12, atk: 1.12, def: 1.12, spd: 6 };

  function v16BlankMats() { return { fire: { low: 0, mid: 0, high: 0 }, water: { low: 0, mid: 0, high: 0 }, wind: { low: 0, mid: 0, high: 0 }, thunder: { low: 0, mid: 0, high: 0 } }; }
  function v16EnsureMaterials() {
    if (typeof state === 'undefined' || !state) return;
    if (!state.materials || typeof state.materials !== 'object') state.materials = v16BlankMats();
    const m = state.materials;
    Object.keys(AW_ELEMS).forEach(k => {
      if (!m[k] || typeof m[k] !== 'object') m[k] = { low: 0, mid: 0, high: 0 };
      ['low', 'mid', 'high'].forEach(g => { if (typeof m[k][g] !== 'number' || !isFinite(m[k][g]) || m[k][g] < 0) m[k][g] = 0; });
    });
    if (!state.awakened || typeof state.awakened !== 'object') state.awakened = {};
  }
  const _v16EnsureV14 = ensureV14State;
  ensureV14State = function () { const r = _v16EnsureV14(); v16EnsureMaterials(); return r; };

  function v16ElemOf(id) { return AW_CHAR_ELEM[id] || 'fire'; }
  function v16ReqOf(id) { const d = CHARS[id]; return AW_REQ[(d && d.rarity) || 'R'] || AW_REQ.R; }
  function v16CanAwaken(id) {
    v16EnsureMaterials();
    const def = CHARS[id]; if (!def || def.role === '백귀술사') return false;
    if (state.awakened[id]) return false;
    const m = state.materials[v16ElemOf(id)], req = v16ReqOf(id);
    return !!(m && m.low >= req.low && m.mid >= req.mid);
  }
  function v16MatsOk(id) {
    v16EnsureMaterials();
    const m = state.materials[v16ElemOf(id)], req = v16ReqOf(id);
    return !!(m && m.low >= req.low && m.mid >= req.mid);
  }
  /* v1.4-ui.js 각성 탭 패널 대체 */
  function v16AwakenPanel(id) {
    v16EnsureMaterials();
    const def = CHARS[id], isOnmyoji = def.role === '백귀술사';
    const aw = !!state.awakened[id];
    if (isOnmyoji) {
      return `<div class="aw-wrap">
        <div class="aw-art"><img src="${def.img}" alt=""></div>
        <div class="aw-info">
          <h4>${v15RoleBadge(def)} 음양사 수행</h4>
          <p>음양사는 각성 대신 업적으로 스킬을 익힌다. 식신을 선택해 각성 재료를 모아 보자.</p>
          <div class="aw-mats"><span>각성은 식신 전용</span></div>
          <small class="rs-note">식신록에서 식신을 고르면 각성 던전 재료와 각성하기 버튼이 보인다.</small>
        </div>
      </div>`;
    }
    const elem = v16ElemOf(id), E = AW_ELEMS[elem], req = v16ReqOf(id);
    const have = state.materials[elem];
    const rows = ['low', 'mid'].map(g => {
      const need = req[g], cur = have[g] || 0, ok = cur >= need;
      return `<span class="aw-mat ${ok ? 'ok' : 'lack'} r-${g}" data-awmat="${g}" data-elem="${elem}"><b>${AW_GRADES[g]} ${E.mat}</b><em>${cur} / ${need}</em></span>`;
    }).join('');
    const can = !aw && v16MatsOk(id);
    const bonus = `생명·공격·방어 +${Math.round((AW_STAT.hp - 1) * 100)}% · 속도 +${AW_STAT.spd}`;
    return `<div class="aw-wrap" data-awchar="${id}" data-awelem="${elem}">
      <div class="aw-art ${aw ? 'on' : ''}" style="--ec:${E.color}"><img src="${def.img}" alt="">
        ${aw ? '<span class="aw-seal">覺</span>' : ''}
        <span class="aw-elem-tag" style="--ec:${E.color}">${E.hanja} ${E.name} 속성</span></div>
      <div class="aw-info">
        <h4>${v15RoleBadge(def)} ${aw ? '각성 완료' : '각성 전'}</h4>
        <p>${aw
        ? `${esc(def.name)}의 잠재력이 눈을 떴다. <b>${bonus}</b> 상승 · 각성 보라빛 오라와 覺 인장이 초상화·전투 카드·식신 목록에 표시된다.`
        : `각성 던전에서 <b>${E.name}(${E.hanja}) 속성 각성 재료</b>를 모아 ${esc(def.name)}의 잠재력을 깨운다. 각성 시 <b>${bonus}</b> 상승.`}</p>
        <div class="aw-mats">${aw ? `<span class="ok done">각성 완료 · ${esc(def.name)}</span>` : rows}</div>
        <div class="aw-actions">
          ${isOnmyoji ? '' : `<button class="btn-main" id="btnAwaken" ${can ? '' : 'disabled'}><b>${aw ? '각성 완료' : '각성하기'}</b><small>${aw ? '각성된 식신' : `하급 ${req.low} · 중급 ${req.mid} 소모`}</small></button>`}
          ${aw ? '' : `<button class="btn-main alt" id="btnAwGo"><b>각성 던전 가기</b><small>${E.name}(${E.hanja}) 각성 · 1층</small></button>`}
        </div>
        <small class="rs-note">${aw ? '각성된 힘은 전투 능력치와 전투 카드에 바로 반영된다.' : `보유 재료 — 하급 ${E.mat} ${have.low} · 중급 ${E.mat} ${have.mid}${have.high ? ' · 고급 ' + have.high : ''} · 각성 던전 승리 시 하급 ×${AW_DROP.low} · 중급 ×${AW_DROP.mid} 지급`}</small>
      </div>
    </div>`;
  }
  function v16AwakenDo(id) {
    v16EnsureMaterials();
    const def = CHARS[id]; if (!def || def.role === '백귀술사') return false;
    if (state.awakened[id]) { try { SFX.click(); toast('이미 각성한 식신이에요.'); } catch (e) { } return false; }
    const elem = v16ElemOf(id), req = v16ReqOf(id), m = state.materials[elem];
    if (!m || m.low < req.low || m.mid < req.mid) {
      try { SFX.err(); toast('각성 재료가 부족해요! 각성 던전에서 모아 오세요.'); } catch (e) { }
      return false;
    }
    m.low -= req.low; m.mid -= req.mid;
    state.awakened[id] = true;
    try {
      SFX.buff(); bigToast('각성!', def.name + ' — 잠재력이 눈뜬다', 1500);
      updateRes(); save();
    } catch (e) { }
    try { if (typeof renderPanel === 'function') renderPanel(); } catch (e) { }
    return true;
  }
  /* 각성 던전 바로가기 — 탐험 허브 각성 탭 + 해당 속성 1층 선택 */
  function v16AwakenGo(id) {
    const elem = v16ElemOf(id), E = AW_ELEMS[elem];
    try { SFX.click(); } catch (e) { }
    try { if (typeof closePanel === 'function') closePanel(); } catch (e) { }
    try {
      if (typeof V14_EX !== 'undefined') { V14_EX.tab = 'awaken'; V14_EX.dfloor = E.floor; V14_EX.stage = null; }
      if (typeof openExplore === 'function') openExplore();
    } catch (e) { console.warn('v16 awakenGo', e); }
  }
  /* 탐험 허브 각성 던전 상세 — 드랍 재료 안내 */
  function v16AwakenDropText(tab, floor) {
    try {
      if (tab !== 'awaken' || !floor) return '';
      const E = AW_ELEMS[floor.mat] || Object.values(AW_ELEMS).find(x => x.floor === floor.id);
      if (!E) return '';
      return `<div class="ex-awdrop">각성 재료: <b>하급 ${E.mat} ${AW_DROP.low}개 · 중급 ${E.mat} ${AW_DROP.mid}개</b><small>(고급 ${E.mat} ${Math.round(AW_DROP.highChance * 100)}% 추가)</small></div>`;
    } catch (e) { return ''; }
  }
  /* 각성 던전 승리 → 재료 지급 + 승리 화면에 재료 칩 추가 */
  function v16GrantAwakenDrop(st, drops) {
    v16EnsureMaterials();
    const E = AW_ELEMS[st.mat] || Object.values(AW_ELEMS).find(x => x.floor === st.id);
    if (!E) return null;
    const m = state.materials[E.id];
    const got = { elem: E.id, low: AW_DROP.low, mid: AW_DROP.mid, high: (Math.random() < AW_DROP.highChance ? 1 : 0) };
    m.low += got.low; m.mid += got.mid; m.high += got.high;
    got.total = { low: m.low, mid: m.mid, high: m.high };
    window.__v16LastAwakenDrop = got;
    if (drops) drops.push(got);
    return got;
  }
  const _v16EndBattle = endBattle;
  endBattle = function (outcome) {
    const st = B && B.st;
    const isAwaken = !!(outcome === 'win' && st && /^aw-/.test(st.id || ''));
    const r = _v16EndBattle(outcome);
    if (isAwaken) {
      try {
        const got = v16GrantAwakenDrop(st, null);
        if (got) {
          /* 승리 화면(vic-rewards)에 각성 재료 칩 추가 */
          const E = AW_ELEMS[got.elem];
          const box = document.querySelector('#result .vic-rewards');
          if (box) {
            const add = (txt, cls) => { const d = document.createElement('div'); d.className = 'rs-drop aw-drop ' + cls; d.innerHTML = txt; box.appendChild(d); };
            add(`각성 재료 <small>하급 ${E.mat} +${got.low}</small>`, 'aw-low');
            add(`각성 재료 <small>중급 ${E.mat} +${got.mid}</small>`, 'aw-mid');
            if (got.high) add(`각성 재료 <small>고급 ${E.mat} +${got.high}</small>`, 'aw-high');
          }
          try { toast(`각성 재료 획득! 하급 ${E.mat} +${got.low} · 중급 ${E.mat} +${got.mid}`); } catch (e) { }
          try { updateRes(); save(); saveNow(); } catch (e) { }
        }
      } catch (e) { console.warn('v16 awaken drop', e); }
    }
    return r;
  };

  /* 각성 능력치 보정 — 생명·공격·방어 +12% · 속도 +6 */
  const _v16StatWithSouls = statWithSouls;
  statWithSouls = function (charId, lv) {
    const s = _v16StatWithSouls(charId, lv);
    try {
      if (state && state.awakened && state.awakened[charId]) {
        s.hp = Math.round(s.hp * AW_STAT.hp);
        s.atk = Math.round(s.atk * AW_STAT.atk);
        s.def = Math.round(s.def * AW_STAT.def);
        s.spd = Math.round(s.spd + AW_STAT.spd);
      }
    } catch (e) { }
    return s;
  };

  /* ---------------------------------------------------------------
     3. 각성 覺 인장 · 보라/금빛 오라 (초상화 · 전투 카드 · 식신 목록)
     --------------------------------------------------------------- */
  function v16AddMark(el, cls) {
    if (!el || el.querySelector('.aw-mark')) return;
    const i = document.createElement('i'); i.className = 'aw-mark ' + (cls || ''); i.textContent = '覺';
    el.appendChild(i);
  }
  function v16Decorate() {
    try {
      if (typeof state === 'undefined' || !state || !state.awakened) return;
      const aw = state.awakened;
      /* 식신 목록 */
      document.querySelectorAll('#panelBody .rs-item[data-rs]').forEach(el => {
        if (aw[el.dataset.rs]) { el.classList.add('aw'); v16AddMark(el); }
      });
      /* 초상화(중앙 전신 · 어혼 원형 · 도감 상세) */
      const sel = (window.__getRoster && window.__getRoster().sel) || null;
      document.querySelectorAll('#panelBody .rs-art, #panelBody .ss-portrait').forEach(el => {
        if (sel && aw[sel]) { el.classList.add('aw'); v16AddMark(el); }
      });
      document.querySelectorAll('#panelBody .cd-d-art').forEach(el => {
        const b = document.querySelector('#panelBody .cd-d-top b');
        const cid = b ? Object.keys(CHARS).find(k => CHARS[k] && CHARS[k].name === b.textContent.trim()) : null;
        if (cid && aw[cid]) { el.classList.add('aw'); v16AddMark(el); }
      });
      /* 도감 카드 */
      document.querySelectorAll('#panelBody .ch-card[data-cid]').forEach(el => {
        if (aw[el.dataset.cid]) { el.classList.add('aw'); v16AddMark(el.querySelector('.cc-art') || el, 'sm'); }
      });
      /* 전투 준비 식신 카드 */
      document.querySelectorAll('#readyUI .rd-card[data-rd]').forEach(el => {
        if (aw[el.dataset.rd]) { el.classList.add('aw'); v16AddMark(el, 'sm'); }
      });
    } catch (e) { console.warn('v16 decorate', e); }
  }
  const _v16RenderPanel = renderPanel;
  renderPanel = function () { _v16RenderPanel(); v16Decorate(); };
  const _v16RenderReadyUI = renderReadyUI;
  renderReadyUI = function (ch, st, begin) { _v16RenderReadyUI(ch, st, begin); v16Decorate(); };
  const _v16BuildUnitEl = buildUnitEl;
  buildUnitEl = function (u) {
    const el = _v16BuildUnitEl(u);
    try {
      if (u && u.side === 'ally' && u.charId && state && state.awakened && state.awakened[u.charId]) {
        el.classList.add('aw');
        const unit = el.querySelector('.unit') || el;
        const i = document.createElement('span'); i.className = 'aw-mark u-aw'; i.textContent = '覺';
        unit.appendChild(i);
      }
    } catch (e) { }
    return el;
  };

  /* ---------------------------------------------------------------
     4. 3D GLB 프리로드 진행 배지 (정원 · 전투 진입 시)
     --------------------------------------------------------------- */
  const V16_PRELOAD = { show: false, n: 0, total: 12, done: false, fadeTimer: 0 };
  function v16PreloadEl() {
    let el = document.getElementById('preloadBadge');
    if (!el) {
      const host = document.getElementById('stage') || document.body;
      el = document.createElement('div'); el.id = 'preloadBadge'; el.className = 'preload-badge hidden';
      el.innerHTML = '<i class="pb-dot"></i><span class="pb-txt"></span>';
      host.appendChild(el);
    }
    return el;
  }
  function v16PreloadRender(text, done) {
    const el = v16PreloadEl();
    clearTimeout(V16_PRELOAD.fadeTimer);
    el.querySelector('.pb-txt').textContent = text;
    el.classList.remove('hidden', 'fade');
    el.classList.toggle('done', !!done);
    requestAnimationFrame(() => { if (el) el.classList.add('show'); });
  }
  function v16PreloadFade(delay) {
    clearTimeout(V16_PRELOAD.fadeTimer);
    V16_PRELOAD.fadeTimer = setTimeout(() => {
      const el = document.getElementById('preloadBadge'); if (!el) return;
      el.classList.remove('show'); el.classList.add('fade');
      setTimeout(() => { if (el && el.classList.contains('fade')) el.classList.add('hidden'); }, 760);
    }, delay || 0);
  }
  function v16PollPreload() {
    try {
      const B3 = window.Battle3D;
      const models = (typeof B3D_MODELS !== 'undefined') ? B3D_MODELS : null;
      if (B3 && models) {
        const total = Object.keys(models).length;
        const n = Object.keys(B3.tpl || {}).length;
        V16_PRELOAD.total = total; V16_PRELOAD.n = Math.min(n, total);
        const onScreen = (typeof curScreen === 'string') && (curScreen === 'courtyard' || curScreen === 'battle');
        if (B3.loading) {
          if (onScreen) { V16_PRELOAD.show = true; V16_PRELOAD.done = false; v16PreloadRender(`3D 준비 중 ${V16_PRELOAD.n}/${total}`, false); }
        } else if (V16_PRELOAD.show && !V16_PRELOAD.done) {
          V16_PRELOAD.done = true;
          if (B3.ready) { v16PreloadRender('3D 준비 완료', true); v16PreloadFade(900); }
          else { v16PreloadFade(0); }
        }
      }
    } catch (e) { }
    setTimeout(v16PollPreload, 110);
  }
  setTimeout(v16PollPreload, 110);

  /* ---------------------------------------------------------------
     5. 초기화 · 공개 API
     --------------------------------------------------------------- */
  try { if (typeof state !== 'undefined' && state) v16EnsureMaterials(); } catch (e) { }

  window.v16AwakenPanel = v16AwakenPanel;
  window.v16AwakenDo = v16AwakenDo;
  window.v16AwakenGo = v16AwakenGo;
  window.v16AwakenDropText = v16AwakenDropText;
  window.V16 = {
    soulName: V16_SOUL_NAME,
    awElems: AW_ELEMS, awGrades: AW_GRADES, awCharElem: AW_CHAR_ELEM, awReq: AW_REQ, awDrop: AW_DROP, awStat: AW_STAT,
    elemOf: v16ElemOf, reqOf: v16ReqOf, canAwaken: v16CanAwaken,
    ensureMaterials: v16EnsureMaterials,
    mats: function () { return state && state.materials; },
    grantMats: function (elem, low, mid, high) { v16EnsureMaterials(); const m = state.materials[elem]; if (!m) return null; m.low += (low || 0); m.mid += (mid || 0); m.high += (high || 0); return m; },
    awaken: v16AwakenDo, awakenGo: v16AwakenGo, decorate: v16Decorate,
    preload: function () { return Object.assign({}, V16_PRELOAD); },
    soulLog: function () { return window.__v15SoulLog || []; },
    healAmp: window.v16HealAmp, defIgnore: window.v16DefIgnore
  };
})();
