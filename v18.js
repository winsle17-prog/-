'use strict';
/* =====================================================================
   도담록 v1.8 — 결계 돌파 상세 수정 · 달빛 상점(훈장/달마조각/곡옥)
                 · 백귀야행 달빛 골목 업그레이드 · 어혼 피커 필터/정렬
   ===================================================================== */
(function v18Boot() {
  if (window.V18) return;

  /* ---------------------------------------------------------------
     0. 상태 보장
     --------------------------------------------------------------- */
  function v18WeekKey(d) {
    d = d || new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear();
    const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
    return y + '-W' + String(w).padStart(2, '0');
  }
  function v18EnsureState() {
    if (typeof state === 'undefined' || !state) return;
    try { if (window.V17 && V17.ensure) V17.ensure(); } catch (e) { }
    if (!Number.isFinite(state.medals) || state.medals < 0) state.medals = 0;
    if (!Number.isFinite(state.darumaShards) || state.darumaShards < 0) state.darumaShards = 0;
    if (!state.daruma || typeof state.daruma !== 'object') state.daruma = { red: 0, white: 0, black: 0 };
    const k = v18WeekKey();
    if (!state.shopWeek || typeof state.shopWeek !== 'object' || state.shopWeek.key !== k) {
      state.shopWeek = { key: k, black: !!(state.shopWeek && state.shopWeek.key === k && state.shopWeek.black) };
    }
    if (state.shopWeek.black !== true) state.shopWeek.black = false;
  }

  /* ---------------------------------------------------------------
     1. 달빛 상점 — 훈장(破) · 달마 조각 · 곡옥
     --------------------------------------------------------------- */
  let v18ShopTab = 'medal';
  const SHOP_MEDAL = [
    { id: 'm_red', tab: 'medal', ic: 'daruma:red', name: '붉은 달마', tag: '초대', cost: { medals: 20 }, rw: { daruma: { red: 1 } }, desc: '먹이면 경험치가 대량으로 오른다.' },
    { id: 'm_white', tab: 'medal', ic: 'daruma:white', name: '하얀 달마', tag: '봉황', cost: { medals: 45 }, rw: { daruma: { white: 1 } }, desc: '만렙 식신의 ★을 한 단계 승급한다.' },
    { id: 'm_black', tab: 'medal', ic: 'daruma:black', name: '검은 달마', tag: '어행', cost: { medals: 120 }, rw: { daruma: { black: 1 } }, desc: '무작위 스킬 1개의 레벨을 +1 한다.', weekly: true },
    { id: 'm_amulet', tab: 'medal', ic: '符', name: '신비한 부적', tag: '×1', cost: { medals: 35 }, rw: { tickets: 1 }, desc: '식신 소환 1회에 쓰는 부적.' },
    { id: 'm_sushi', tab: 'medal', ic: '力', name: '초밥', tag: '+50', cost: { medals: 15 }, rw: { sushi: 50 }, desc: '여정·결계 돌파 기력을 50 채운다.' },
    { id: 'm_gold', tab: 'medal', ic: '◈', name: '금화', tag: '10,000', cost: { medals: 10 }, rw: { gold: 10000 }, desc: '어혼 강화에 쓰는 금화 10,000.' },
    { id: 'm_soulbox', tab: 'medal', ic: '魂', name: '랜덤 5~6성 어혼 상자', tag: '', cost: { medals: 60 }, rw: { soulBox: 1 }, desc: '오늘의 어혼 중 하나를 5★(70%)·6★(30%)로 얻는다.' }
  ];
  const SHOP_SHARD = [
    { id: 'f_red', tab: 'shard', ic: 'daruma:red', name: '붉은 달마', tag: '합체', cost: { darumaShards: 10 }, rw: { daruma: { red: 1 } }, desc: '달마 조각 10개를 붉은 달마 1개로 합체한다.' },
    { id: 'f_white', tab: 'shard', ic: 'daruma:white', name: '하얀 달마', tag: '합체', cost: { darumaShards: 15 }, rw: { daruma: { white: 1 } }, desc: '달마 조각 15개를 하얀 달마 1개로 합체한다.' },
    { id: 'f_black', tab: 'shard', ic: 'daruma:black', name: '검은 달마', tag: '합체', cost: { darumaShards: 25 }, rw: { daruma: { black: 1 } }, desc: '달마 조각 25개를 검은 달마 1개로 합체한다.' }
  ];
  const SHOP_JADE = [
    { id: 'j_amulet10', tab: 'jade', ic: '符', name: '신비한 부적 ×10', tag: '10연 묶음', cost: { jade: 1000 }, rw: { tickets: 10 }, desc: '부적 10장 묶음 — 10연차 소환에 딱 맞다.' },
    { id: 'j_sushi60', tab: 'jade', ic: '力', name: '초밥 충전', tag: '+60', cost: { jade: 60 }, rw: { sushi: 60 }, desc: '기력을 즉시 60 채운다.' },
    { id: 'j_sushi120', tab: 'jade', ic: '力', name: '초밥 충전', tag: '+120', cost: { jade: 110 }, rw: { sushi: 120 }, desc: '기력을 즉시 120 채운다 (묶음 할인).' },
    { id: 'j_gold', tab: 'jade', ic: '◈', name: '금화', tag: '30,000', cost: { jade: 80 }, rw: { gold: 30000 }, desc: '어혼 강화 자금을 한 번에 채운다.' }
  ];
  const V18_SHOP_ALL = SHOP_MEDAL.concat(SHOP_SHARD, SHOP_JADE);
  function v18FindItem(id) { return V18_SHOP_ALL.find(x => x.id === id) || null; }

  function v18WalletHtml() {
    v18EnsureState();
    const w = (cls, ic, label, id, val) => `<span class="v18-w ${cls}"><i>${ic}</i><small>${label}</small><b id="${id}">${val}</b></span>`;
    return `<div class="v18-shop-wallet">
      ${w('w-medal', '破', '훈장', 'v18WMedal', fmt(state.medals))}
      ${w('w-shard', '❖', '달마 조각', 'v18WShard', fmt(state.darumaShards))}
      ${w('w-jade', '◆', '곡옥', 'v18WJade', fmt(state.jade))}
      ${w('w-gold', '◈', '금화', 'v18WGold', fmt(state.gold))}
      ${w('w-ticket', '符', '부적', 'v18WTicket', String(state.tickets))}
      ${w('w-sushi', '力', '초밥', 'v18WSushi', state.sushi + '/' + state.sushiMax)}
    </div>`;
  }
  function v18CostTxt(cost) {
    return Object.entries(cost).map(([k, v]) => {
      if (k === 'medals') return `破 ${fmt(v)}`;
      if (k === 'darumaShards') return `❖ ${fmt(v)}`;
      if (k === 'jade') return `◆ ${fmt(v)}`;
      if (k === 'gold') return `◈ ${fmt(v)}`;
      return fmt(v);
    }).join(' ');
  }
  function v18RwChips(rw) {
    const out = [];
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => out.push(`<span class="v18-rw dr-${k}">${k === 'red' ? '붉은' : k === 'white' ? '하얀' : '검은'} 달마 +${rw.daruma[k]}</span>`));
    if (rw.tickets) out.push(`<span class="v18-rw">부적 +${rw.tickets}</span>`);
    if (rw.sushi) out.push(`<span class="v18-rw">초밥 +${rw.sushi}</span>`);
    if (rw.gold) out.push(`<span class="v18-rw">금화 +${fmt(rw.gold)}</span>`);
    if (rw.jade) out.push(`<span class="v18-rw">곡옥 +${fmt(rw.jade)}</span>`);
    if (rw.soulBox) out.push('<span class="v18-rw soul">5~6★ 어혼 상자</span>');
    return out.join('');
  }
  function v18DarumaSvg(kind) {
    const pal = kind === 'white' ? ['#fbf5e6', '#e9dfc8', '#b7a888', '#5e4a2c', '#7a2a20', '福']
      : kind === 'black' ? ['#6a6088', '#3a3258', '#1c1730', '#0d0a18', '#d9cbb0', '行']
        : ['#ff7a6e', '#c9353d', '#6e141c', '#3a0b10', '#ffe6c8', '招'];
    const eye = kind === 'black' ? '#ffe6ae' : '#2a1616';
    return `<svg viewBox="0 0 140 150" aria-hidden="true">
      <defs><radialGradient id="v18dr_${kind}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${pal[0]}"/><stop offset=".55" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[2]}"/></radialGradient></defs>
      <ellipse cx="70" cy="139" rx="48" ry="8" fill="rgba(0,0,0,.45)"/>
      <path d="M70 8C108 8 128 48 128 86C128 122 104 140 70 140C36 140 12 122 12 86C12 48 32 8 70 8Z" fill="url(#v18dr_${kind})" stroke="${pal[3]}" stroke-width="3"/>
      <path d="M34 66C40 44 54 26 70 22C58 38 52 52 50 68C44 68 38 68 34 66Z" fill="rgba(255,255,255,${kind === 'white' ? '.7' : '.25'})"/>
      <ellipse cx="70" cy="74" rx="38" ry="30" fill="${kind === 'black' ? '#d9cbb0' : '#fff3e4'}"/>
      <path d="M40 66C46 54 58 50 70 50C82 50 94 54 100 66" fill="none" stroke="${kind === 'white' ? '#b4272c' : '#2a1616'}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="54" cy="78" r="6.5" fill="${eye}"/><circle cx="86" cy="78" r="6.5" fill="${eye}"/>
      <circle cx="56" cy="76" r="2" fill="#fff"/><circle cx="88" cy="76" r="2" fill="#fff"/>
      <text x="70" y="119" text-anchor="middle" font-size="24" font-weight="700" font-family="'Gowun Batang',serif" fill="${pal[4]}">${pal[5]}</text>
    </svg>`;
  }
  function v18CanAfford(it) {
    v18EnsureState();
    if (it.weekly && state.shopWeek && state.shopWeek.black) return false;
    return Object.entries(it.cost).every(([k, v]) => (state[k] || 0) >= v);
  }
  function v18ShopCard(it) {
    v18EnsureState();
    const soldout = !!(it.weekly && state.shopWeek && state.shopWeek.black);
    const ok = v18CanAfford(it);
    const ic = it.ic.startsWith('daruma:') ? `<div class="v18-card-fig">${v18DarumaSvg(it.ic.split(':')[1])}</div>` : `<div class="v18-card-gly">${it.ic}</div>`;
    const btn = soldout ? '<b>이번 주 교환 완료</b><small>다음 주에 다시 열립니다</small>'
      : `<b>${it.tab === 'shard' ? '합체' : '교환'}</b><small>${v18CostTxt(it.cost)}</small>`;
    return `<div class="v18-card tab-${it.tab} ${ok ? '' : 'no'} ${soldout ? 'sold' : ''}" data-v18card="${it.id}">
      <div class="v18-card-top">${ic}<div class="v18-card-tx"><b>${esc(it.name)} <em>${esc(it.tag || '')}</em></b>${it.weekly ? '<span class="v18-weekly">주간 한정 · 1회</span>' : ''}<small>${esc(it.desc)}</small></div></div>
      <div class="v18-card-rw">${v18RwChips(it.rw)}</div>
      <button class="v18-buy ${ok ? '' : 'off'}" data-v18buy="${it.id}" ${ok ? '' : 'disabled'}>${btn}</button>
    </div>`;
  }
  function v18ShopBody() {
    v18EnsureState();
    if (v18ShopTab === 'skins') {
      return `<div class="sh-skins">${SKIN_ORDER.map(skinCardHtml).join('')}</div>
        <div class="v18-shop-note">※ 마을 풍경(계절 스킨)은 왼쪽 위 <b>내 프로필</b>에서도 바꿀 수 있어요. 여름·겨울은 기본 해금, 벚꽃·단풍은 플레이·곡옥으로 해금됩니다.</div>`;
    }
    if (v18ShopTab === 'items') {
      return `<div class="sh-grid">${SHOP_ITEMS.map(it => {
        const ok = canAfford(it.cost);
        return `<div class="sh-card"><span class="sh-ic">${it.ic}</span><b>${it.name}</b><small>${it.desc}</small>
          <button class="btn-buy" data-buyitem="${it.id}" ${ok ? '' : 'disabled'}>${costTxt(it.cost)}</button></div>`;
      }).join('')}</div>
      <div class="v18-shop-note">금화 물품 · 보유 금화 ◈ ${fmt(state.gold)} · 곡옥 ◆ ${fmt(state.jade)} · 부적 符 ${state.tickets} · 초밥 力 ${state.sushi}/${state.sushiMax}</div>`;
    }
    if (v18ShopTab === 'shard') {
      return `<div class="v18-shop-lead"><b>달마 조각 합체</b><span>결계 돌파에서 모은 <b>달마 조각(❖)</b>을 달마로 합체합니다. · 보유 <b>❖ ${fmt(state.darumaShards)}</b></span></div>
        <div class="v18-cards cols3">${SHOP_SHARD.map(v18ShopCard).join('')}</div>`;
    }
    if (v18ShopTab === 'jade') {
      return `<div class="v18-shop-lead"><b>곡옥 패키지</b><span>중복 소환 등으로 모은 <b>곡옥(◆)</b>으로 부적·초밥을 한 묶음씩 교환합니다. · 보유 <b>◆ ${fmt(state.jade)}</b></span></div>
        <div class="v18-cards cols4">${SHOP_JADE.map(v18ShopCard).join('')}</div>`;
    }
    return `<div class="v18-shop-lead"><b>훈장(破) 교환</b><span>결계 돌파에서 얻은 <b>훈장 破</b>로 달마·부적·초밥·금화·어혼 상자를 교환합니다. · 보유 <b>破 ${fmt(state.medals)}</b></span></div>
      <div class="v18-cards cols4">${SHOP_MEDAL.map(v18ShopCard).join('')}</div>`;
  }
  function v18ShopHtml() {
    v18EnsureState();
    const tabs = [['medal', '破 훈장 교환'], ['shard', '❖ 달마 조각'], ['jade', '◆ 곡옥 패키지'], ['items', '금화 물품'], ['skins', '마을 스킨']];
    return `<div class="v18-shop">
      <div class="v18-shop-top">
        <div class="v18-shop-brand"><span class="v18-shop-seal">店</span><div><b>달빛 상점</b><small>달빛 서원 교환소 · 破 훈장 · 달마 조각 · 곡옥</small></div></div>
        ${v18WalletHtml()}
      </div>
      <div class="v18-shop-tabs">${tabs.map(([id, lb]) => `<button class="v18-stab ${v18ShopTab === id ? 'on' : ''}" data-v18t="${id}">${lb}</button>`).join('')}</div>
      <div class="v18-shop-body" id="v18ShopBody">${v18ShopBody()}</div>
    </div>`;
  }
  function v18RefreshShop() {
    try {
      const panel = document.getElementById('panel');
      if (panel && !panel.classList.contains('hidden') && typeof panelTab !== 'undefined' && panelTab === 'shop') { renderPanel(); return; }
    } catch (e) { }
    try { updateRes(); } catch (e) { }
  }
  function v18ToastTxt(it, info) {
    const parts = [];
    if (info.got.daruma) Object.keys(info.got.daruma).forEach(k => parts.push((k === 'red' ? '붉은' : k === 'white' ? '하얀' : '검은') + ' 달마 +' + info.got.daruma[k]));
    if (info.got.tickets) parts.push('부적 +' + info.got.tickets);
    if (info.got.sushi) parts.push('초밥 +' + info.got.sushi);
    if (info.got.gold) parts.push('금화 +' + fmt(info.got.gold));
    if (info.got.jade) parts.push('곡옥 +' + fmt(info.got.jade));
    if (info.got.soul) parts.push(`${info.got.soul.grade}★ ${info.got.soul.name}`);
    return (it.tab === 'shard' ? '달마 조각 합체 — ' : '달빛 상점 — ') + it.name + (parts.length ? ' · ' + parts.join(' · ') : '');
  }
  function v18ShopTx(id) {
    v18EnsureState();
    const it = v18FindItem(id);
    if (!it) return { ok: false, reason: 'notfound' };
    if (it.weekly && state.shopWeek && state.shopWeek.black) {
      try { SFX.err(); toast('이번 주 한정 상품은 이미 교환했어요. 다음 주에 다시 열립니다.'); } catch (e) { }
      return { ok: false, reason: 'weekly' };
    }
    for (const k of Object.keys(it.cost)) {
      if ((state[k] || 0) < it.cost[k]) { try { SFX.err(); toast('재화가 부족해요!'); } catch (e) { } return { ok: false, reason: 'poor', key: k }; }
    }
    for (const k of Object.keys(it.cost)) state[k] -= it.cost[k];
    const got = { daruma: {}, tickets: 0, sushi: 0, gold: 0, jade: 0, soul: null };
    const rw = it.rw;
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => { state.daruma[k] = (state.daruma[k] || 0) + rw.daruma[k]; got.daruma[k] = rw.daruma[k]; });
    if (rw.tickets) { state.tickets += rw.tickets; got.tickets = rw.tickets; }
    if (rw.sushi) { const before = state.sushi; state.sushi = Math.min(state.sushiMax + 20, state.sushi + rw.sushi); got.sushi = Math.max(0, state.sushi - before); }
    if (rw.gold) { state.gold += rw.gold; got.gold = rw.gold; }
    if (rw.jade) { state.jade += rw.jade; got.jade = rw.jade; }
    if (rw.soulBox) {
      const pool = (typeof todaySoulIds === 'function' ? todaySoulIds() : V14_SOUL_DEFS.map(s => s.id));
      const sid = pool[Math.floor(Math.random() * pool.length)];
      const grade = Math.random() < 0.30 ? 6 : 5;
      const inst = V17.makeSoul(sid, grade);
      state.souls.push(inst);
      got.soul = { id: sid, name: SOULS[sid].name, grade: grade, uid: inst.uid, substats: (inst.substats || []).map(x => Object.assign({}, x)) };
    }
    if (it.weekly) state.shopWeek.black = true;
    const info = {
      ok: true, tab: it.tab, id: it.id, name: it.name, cost: Object.assign({}, it.cost), got: got, at: Date.now(),
      medals: state.medals, darumaShards: state.darumaShards, daruma: Object.assign({}, state.daruma), jade: state.jade, gold: state.gold, tickets: state.tickets, sushi: state.sushi, souls: state.souls.length
    };
    window.__v18LastShop = info;
    try { SFX.coin(); } catch (e) { }
    try { save(); } catch (e) { }
    try { updateRes(); } catch (e) { }
    try { toast(v18ToastTxt(it, info), 2400); } catch (e) { }
    try { v18RefreshShop(); } catch (e) { }
    try { if (typeof V14_EX !== 'undefined' && V14_EX.tab === 'breach' && typeof renderExplore === 'function') renderExplore(); } catch (e) { }
    return info;
  }

  /* ---- 상점 패널 훅 (renderShop / bindShop) ---- */
  const _v18RenderShop = renderShop;
  renderShop = function () {
    try {
      if (typeof shopTab !== 'undefined' && shopTab === 'skins') { v18ShopTab = 'skins'; shopTab = 'items'; }
      const sub = document.getElementById('panelSub'); if (sub) sub.textContent = '달빛 상점 · 훈장(破) · 달마 조각 · 곡옥';
      return v18ShopHtml();
    } catch (e) { console.warn('v18 shop', e); return _v18RenderShop(); }
  };
  bindShop = function () {
    try {
      const body = document.getElementById('panelBody'); if (!body) return;
      $$('[data-v18t]', body).forEach(b => b.addEventListener('click', () => { try { SFX.click(); } catch (e) { } v18ShopTab = b.dataset.v18t; renderPanel(); }));
      $$('[data-v18buy]', body).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; v18ShopTx(b.dataset.v18buy); }));
      $$('[data-buyitem]', body).forEach(b => b.addEventListener('click', () => {
        const it = SHOP_ITEMS.find(x => x.id === b.dataset.buyitem); if (!it) return;
        if (!canAfford(it.cost)) { try { SFX.err(); toast('재화가 부족해요!'); } catch (e) { } return; }
        try { SFX.coin(); } catch (e) { }
        payCost(it.cost); addRes(it.rw); toast('구매 완료! ' + fmtRw(it.rw)); renderPanel();
      }));
      if (v18ShopTab === 'skins' && typeof bindSkinCards === 'function') bindSkinCards(body, () => renderPanel());
    } catch (e) { console.warn('v18 bindShop', e); }
  };
  function v18OpenShop(tab) {
    try { v18EnsureState(); } catch (e) { }
    v18ShopTab = tab || 'medal';
    try { if (typeof shopTab !== 'undefined') shopTab = 'items'; } catch (e) { }
    try { SFX.click(); } catch (e) { }
    openPanel('shop');
  }

  /* ---------------------------------------------------------------
     2. 탐험 화면 후처리 — 결계 돌파 상점 버튼 · 백귀야행 골목 연출
     --------------------------------------------------------------- */
  function v18DecorateBreach() {
    const side = document.querySelector('#exChapters .br-side'); if (!side) return;
    if (side.querySelector('#btnBreachShop')) return;
    const res = side.querySelector('.br-res');
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'btnBreachShop'; b.className = 'v18-br-shop';
    b.innerHTML = `<span class="v18-br-ic">店</span><span class="v18-br-tx"><b>달빛 상점</b><small>破 훈장 · 달마 조각 · 곡옥 교환</small></span><i class="v18-br-arrow">▸</i>`;
    if (res && res.nextSibling) side.insertBefore(b, res.nextSibling); else side.appendChild(b);
    b.addEventListener('click', () => v18OpenShop('medal'));
  }
  function v18DecorateHyakki() {
    const alley = document.getElementById('hkAlley'); if (!alley || alley.dataset.v18 === '1') return;
    alley.dataset.v18 = '1'; alley.classList.add('v18-alley');
    const doc = alley.ownerDocument;
    const bg = doc.createElement('div'); bg.className = 'hk-bgimg'; bg.setAttribute('aria-hidden', 'true');
    alley.insertBefore(bg, alley.firstChild);
    const atmo = doc.createElement('div'); atmo.className = 'hk-atmo'; atmo.setAttribute('aria-hidden', 'true');
    let inner = '<i class="hk-fog f1"></i><i class="hk-fog f2"></i><i class="hk-fog f3"></i>';
    const lamps = [[5, 30, 26, 0, 6.4], [15, 20, 16, -1.2, 7.6], [27, 34, 20, -2.6, 8.8], [41, 16, 15, -0.6, 7.1], [57, 33, 22, -1.9, 9.2], [71, 19, 17, -3.4, 7.9], [84, 31, 24, -0.9, 6.8], [93, 18, 14, -2.1, 8.3]];
    lamps.forEach((l, i) => { inner += `<i class="hk-lamp ${i % 2 ? 'alt' : ''}" style="left:${l[0]}%;top:${l[1]}%;--sz:${l[2]}px;--del:${l[3]}s;--dur:${l[4]}s"></i>`; });
    let seed = 20270102;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < 26; i++) {
      const left = 1 + rnd() * 97, dur = 5.5 + rnd() * 5.5, del = -rnd() * dur, drift = (rnd() * 2 - 1) * 110, sz = 6 + rnd() * 6, rot = Math.round(rnd() * 360);
      inner += `<i class="hk-petal" style="left:${left.toFixed(1)}%;--dur:${dur.toFixed(2)}s;--del:${del.toFixed(2)}s;--drift:${drift.toFixed(0)}px;--sz:${sz.toFixed(1)}px;--rot:${rot}deg"></i>`;
    }
    inner += '<span class="hk-basket" aria-hidden="true">豆</span>';
    atmo.innerHTML = inner;
    const cuts = alley.querySelector('#hkCuts');
    if (cuts) alley.insertBefore(atmo, cuts); else alley.appendChild(atmo);
  }

  const _v18RenderExplore = renderExplore;
  renderExplore = function () {
    _v18RenderExplore();
    try {
      if (typeof V14_EX === 'undefined') return;
      if (V14_EX.tab === 'breach') v18DecorateBreach();
      else if (V14_EX.tab === 'hyakki') v18DecorateHyakki();
    } catch (e) { console.warn('v18 explore', e); }
  };

  /* ---------------------------------------------------------------
     3. 백귀야행 — 복콩 포물선 궤적 · 명중 스파크
     --------------------------------------------------------------- */
  function v18BeanFly(sx, sy) {
    const alley = document.getElementById('hkAlley'), fx = document.getElementById('hkFx'); if (!alley || !fx) return;
    const W = alley.clientWidth || 1200, H = alley.clientHeight || 360;
    const cx = W / 2, cy = H - 24;
    const dist = Math.hypot(sx - cx, sy - cy);
    const arc = Math.max(70, Math.min(190, 46 + dist * 0.34));
    const p1x = (cx + sx) / 2 + (sx - cx) * 0.08, p1y = Math.min(cy, sy) - arc;
    const N = 12; const frames = [];
    const dir = sx >= cx ? 1 : -1;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * cx + 2 * u * t * p1x + t * t * sx;
      const y = u * u * cy + 2 * u * t * p1y + t * t * sy;
      const sc = 1.06 - 0.30 * t;
      frames.push({ offset: t, transform: `translate(${(x - 11).toFixed(1)}px, ${(y - 11).toFixed(1)}px) scale(${sc.toFixed(3)}) rotate(${(dir * t * 540).toFixed(0)}deg)`, opacity: 1 });
    }
    const mk = (cls, delay) => {
      const b = document.createElement('i'); b.className = 'hk-bean v18-bean ' + cls; fx.appendChild(b);
      try {
        const anim = b.animate(frames, { duration: 250, delay: delay, easing: 'linear', fill: 'both' });
        anim.onfinish = () => { try { b.remove(); } catch (e) { } };
      } catch (e) { setTimeout(() => { try { b.remove(); } catch (err) { } }, 250 + delay); }
    };
    mk('main', 0);
    mk('trail t1', 28);
    mk('trail t2', 56);
  }
  function v18HitFx(sx, sy, cid, isYokai) {
    const fx = document.getElementById('hkFx'); if (!fx) return;
    const def = CHARS[cid]; const nm = def ? def.name : '';
    const pop = document.createElement('div'); pop.className = 'hk-pop v18-pop';
    pop.style.left = sx + 'px'; pop.style.top = sy + 'px';
    pop.innerHTML = `+1 조각 <small>${esc(nm)}${isYokai ? ' · 요괴' : ''}</small>`;
    fx.appendChild(pop); setTimeout(() => { try { pop.remove(); } catch (e) { } }, 950);
    const ring = document.createElement('i'); ring.className = 'hk-ring';
    ring.style.left = sx + 'px'; ring.style.top = sy + 'px'; fx.appendChild(ring);
    setTimeout(() => { try { ring.remove(); } catch (e) { } }, 520);
    const star = document.createElement('i'); star.className = 'hk-star';
    star.style.left = sx + 'px'; star.style.top = sy + 'px'; fx.appendChild(star);
    setTimeout(() => { try { star.remove(); } catch (e) { } }, 480);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('i'); sp.className = 'hk-spark' + (i % 4 === 3 ? ' petal' : ''); fx.appendChild(sp);
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4, dist = 40 + Math.random() * 62;
      sp.style.left = sx + 'px'; sp.style.top = sy + 'px';
      sp.style.width = sp.style.height = (i % 4 === 3 ? 9 : 6 + Math.random() * 3).toFixed(1) + 'px';
      try {
        const a = sp.animate([
          { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${(Math.cos(ang) * dist).toFixed(1)}px), calc(-50% + ${(Math.sin(ang) * dist + 18).toFixed(1)}px)) scale(.15)`, opacity: 0 }
        ], { duration: 440 + Math.random() * 220, easing: 'cubic-bezier(.16,.8,.35,1)' });
        a.onfinish = () => { try { sp.remove(); } catch (e) { } };
      } catch (e) { setTimeout(() => { try { sp.remove(); } catch (err) { } }, 480); }
    }
  }

  /* ---------------------------------------------------------------
     4. 어혼 피커 — 세트 필터 · 정렬 · 전체 해제
     --------------------------------------------------------------- */
  let v18SoulFilter = 'all';
  let v18SoulSort = 'grade';
  function v18SoulSetId(inst) { return SOUL_LEGACY_MAP[inst.id] || inst.id; }
  function v18SoulAtkScore(inst, slot) {
    const m = soulSlotMain(slot, soulLv(inst));
    let sc = (m.atkFlat || 0) + (m.atkPct || 0) * 1000 + (m.defFlat || 0) * 3 + (m.hpFlat || 0) * 0.3 + (m.crit || 0) * 400;
    (inst.substats || []).forEach(sb => {
      if (sb.k === 'atkFlat') sc += sb.v; else if (sb.k === 'atkPct') sc += sb.v * 1000; else if (sb.k === 'crit') sc += sb.v * 400; else if (sb.k === 'spd') sc += sb.v * 2;
    });
    return Math.round(sc);
  }
  function v18SortSouls(list, slot) {
    const g = inst => V17.soulGrade(inst);
    const lv = inst => soulLv(inst);
    const arr = list.slice();
    arr.sort((a, b) => {
      if (v18SoulSort === 'lv') return lv(b) - lv(a) || g(b) - g(a) || (a.uid < b.uid ? -1 : 1);
      if (v18SoulSort === 'atk') return v18SoulAtkScore(b, slot) - v18SoulAtkScore(a, slot) || g(b) - g(a) || lv(b) - lv(a);
      return g(b) - g(a) || lv(b) - lv(a) || (a.uid < b.uid ? -1 : 1);
    });
    return arr;
  }
  function v18SubsHtml(inst) {
    const subs = (inst && inst.substats) || [];
    if (!subs.length) return '<span class="sl-sub-empty">보조 옵션 없음 <i>+3 강화 시 획득</i></span>';
    return subs.map(sb => `<span class="sl-sub">${V17.subLabel(sb)}</span>`).join('');
  }
  function v18OpenSoulPicker(charId, slot) {
    try { SFX.click(); } catch (e) { }
    try { v18EnsureState(); } catch (e) { }
    try { if (V17 && V17.ensure) V17.ensure(); } catch (e) { }
    const cs = state.chars[charId]; const def = CHARS[charId]; if (!cs || !def) return;
    const eqUid = cs.souls[slot];
    const eqCount = cs.souls.filter(Boolean).length;
    const avail = state.souls.filter(inst => {
      const owner = Object.keys(state.chars).find(cid => (state.chars[cid].souls || []).includes(inst.uid));
      return !owner || owner === charId;
    });
    /* 세트별 보유 수 (보유 세트만 칩으로) */
    const setCount = {}; const setOrder = [];
    avail.forEach(inst => { const sid = v18SoulSetId(inst); if (!(sid in setCount)) { setCount[sid] = 0; setOrder.push(sid); } setCount[sid]++; });
    setOrder.sort((a, b) => (V14_SOUL_DEFS.findIndex(s => s.id === a) - V14_SOUL_DEFS.findIndex(s => s.id === b)));
    if (v18SoulFilter !== 'all' && !setCount[v18SoulFilter]) v18SoulFilter = 'all';
    const shown = avail.filter(inst => v18SoulFilter === 'all' || v18SoulSetId(inst) === v18SoulFilter);
    const list = v18SortSouls(shown, slot);
    const rows = list.map(inst => {
      const sd = soulById(v18SoulSetId(inst)); const lv = soulLv(inst); const isEq = inst.uid === eqUid;
      const cost = soulEnhanceCost(lv); const g = V17.soulGrade(inst);
      return `<div class="soul-row r-${sd.rarity} ${isEq ? 'eq' : ''}" data-uid="${inst.uid}" data-soulset="${v18SoulSetId(inst)}" style="--rc:${rarColor(sd.rarity)}">
        <div class="sl-main"><b>${esc(sd.name)} <small>${sd.hanja}</small> <em class="sl-grade g${g}">${g}★</em></b>
        <span>+${lv} · ${soulSlotMainTxt(slot, lv)}</span>
        <div class="sl-subs">${v18SubsHtml(inst)}</div>
        <small class="sl-set">${escapeHtml(sd.two)} · 4세트: ${escapeHtml(sd.four)}</small></div>
        <div class="sl-btns">
          <button class="q-btn claim" data-pick="${inst.uid}" ${isEq ? 'disabled' : ''}>${isEq ? '장착 중' : '장착'}</button>
          <button class="q-btn" data-enh="${inst.uid}" ${lv >= 15 || state.gold < cost ? 'disabled' : ''}>강화 +1 <small>◈${fmt(cost)}</small></button>
        </div>
      </div>`;
    }).join('');
    const chips = `<button class="v18-chip ${v18SoulFilter === 'all' ? 'on' : ''}" data-sf="all">전체 <i>${avail.length}</i></button>` +
      setOrder.map(sid => { const sd = soulById(sid); return `<button class="v18-chip ${v18SoulFilter === sid ? 'on' : ''}" data-sf="${sid}" style="--rc:${rarColor(sd.rarity)}">${esc(sd.name)} <i>${setCount[sid]}</i></button>`; }).join('');
    const sortBtn = (id, lb) => `<button class="v18-sortb ${v18SoulSort === id ? 'on' : ''}" data-ssort="${id}">${lb}</button>`;
    const emptyNote = avail.length ? '이 세트의 어혼이 없어요. 다른 세트를 골라 보세요.' : '보유한 어혼이 없어요. 어혼 던전에서 어혼을 얻어 보세요!';
    const html = `<div class="soul-pick-head">${slot + 1}번 슬롯 · ${SOUL_SLOT_NAMES[slot]} 주옵션 고정<small>+3/+6/+9/+12/+15마다 보조 옵션 등장·강화</small></div>
      <div class="v18-soul-tools">
        <div class="v18-soul-filter" id="v18SoulFilter">${chips}</div>
        <div class="v18-soul-ctrl">
          <div class="v18-sort" id="v18SoulSort">${sortBtn('grade', '등급순')}${sortBtn('lv', '강화순')}${sortBtn('atk', '공격순')}</div>
          <button class="v18-unequip-all" id="soulUnequipAll" ${eqCount ? '' : 'disabled'} title="이 식신의 어혼 6슬롯을 모두 해제">전체 해제 <i>${eqCount}/6</i></button>
        </div>
      </div>
      <div class="soul-pick v17 v18-pick" id="v18SoulPick">${rows || `<div class="empty-note">${emptyNote}</div>`}</div>
      <div class="soul-pick-foot">
        <span class="spf-gold">보유 금화 ◈ ${fmt(state.gold)}</span>
        ${eqUid ? '<button class="q-btn" id="soulUnequip">장착 해제</button>' : ''}
      </div>`;
    const modal = showModal('어혼 · ' + def.name, '어혼 장착 · 강화 (+15) · 세트 필터·정렬', html, 'soul-modal v17-soul v18-soul');
    const rerender = () => { closeModal(modal); renderPanel(); openSoulPicker(charId, slot); };
    $$('[data-sf]', modal).forEach(b => b.addEventListener('click', () => { try { SFX.click(); } catch (e) { } v18SoulFilter = b.dataset.sf; rerender(); }));
    $$('[data-ssort]', modal).forEach(b => b.addEventListener('click', () => { try { SFX.click(); } catch (e) { } v18SoulSort = b.dataset.ssort; rerender(); }));
    const unAll = $('#soulUnequipAll', modal);
    if (unAll) unAll.addEventListener('click', () => {
      const n = cs.souls.filter(Boolean).length; if (!n) return;
      cs.souls = cs.souls.map(() => null);
      window.__v18LastUnequipAll = { charId: charId, count: n, at: Date.now() };
      try { SFX.click(); } catch (e) { }
      save(); rerender(); toast('장착된 어혼 ' + n + '개를 모두 해제했습니다.');
    });
    $$('[data-pick]', modal).forEach(b => b.addEventListener('click', () => {
      const uid = b.dataset.pick;
      cs.souls = cs.souls.map(x => x === uid ? null : x);
      Object.keys(state.chars).forEach(cid => { if (cid !== charId) state.chars[cid].souls = state.chars[cid].souls.map(x => x === uid ? null : x); });
      cs.souls[slot] = uid;
      SFX.buff(); missionAdd('soul', 1); save(); closeModal(modal); renderPanel(); updateRes(); toast('어혼을 장착했습니다!');
    }));
    $$('[data-enh]', modal).forEach(b => b.addEventListener('click', () => {
      const inst = state.souls.find(s => s.uid === b.dataset.enh); if (!inst) return;
      const lv = soulLv(inst); if (lv >= 15) return;
      const cost = soulEnhanceCost(lv);
      if (state.gold < cost) { SFX.err(); toast('금화가 부족해요!'); return; }
      state.gold -= cost; inst.lv = lv + 1; SFX.coin();
      let ev = null;
      if (inst.lv % 3 === 0 && inst.lv <= 15) {
        ev = V17.addSub(inst);
        window.__v17LastEnhance = { uid: inst.uid, lv: inst.lv, ev: ev, substats: inst.substats.map(x => Object.assign({}, x)) };
        if (ev.type === 'new') { SFX.buff(); bigToast('보조 옵션 등장!', `+${inst.lv} — ${V17.subLabel(ev.sub)}`, 1100); }
        else { SFX.buff(); bigToast('보조 옵션 강화!', `+${inst.lv} — ${V17.subLabel({ k: ev.k, v: ev.delta })}`, 1100); }
      }
      save(); updateRes(); rerender();
      if (!ev) toast('어혼 강화 +' + inst.lv);
    }));
    const un = $('#soulUnequip', modal);
    if (un) un.addEventListener('click', () => { cs.souls[slot] = null; SFX.click(); save(); closeModal(modal); renderPanel(); toast('어혼을 해제했습니다.'); });
  }
  openSoulPicker = v18OpenSoulPicker;

  /* ---------------------------------------------------------------
     5. 초기화 · 공개 API
     --------------------------------------------------------------- */
  try {
    const _v18NormalizeState = normalizeState;
    normalizeState = function (s, fallbackName) {
      const r = _v18NormalizeState(s, fallbackName);
      try { v18EnsureState(); } catch (e) { }
      return r;
    };
    const _v18LoadState = loadState;
    loadState = function (id) {
      const r = _v18LoadState(id);
      try { v18EnsureState(); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v18 state hook', e); }
  try { v18EnsureState(); } catch (e) { }
  window.V18 = {
    ensure: v18EnsureState,
    weekKey: v18WeekKey,
    shop: {
      open: v18OpenShop,
      buy: v18ShopTx,
      fuse: v18ShopTx,
      items: function () { return V18_SHOP_ALL.map(x => Object.assign({}, x)); },
      medal: SHOP_MEDAL, shard: SHOP_SHARD, jade: SHOP_JADE,
      getTab: function () { return v18ShopTab; },
      setTab: function (t) { v18ShopTab = t; },
      canAfford: function (id) { const it = v18FindItem(id); return it ? v18CanAfford(it) : false; },
      html: v18ShopHtml
    },
    soul: {
      open: v18OpenSoulPicker,
      getFilter: function () { return v18SoulFilter; },
      getSort: function () { return v18SoulSort; },
      setFilter: function (f) { v18SoulFilter = f || 'all'; },
      setSort: function (s) { v18SoulSort = s || 'grade'; },
      atkScore: v18SoulAtkScore
    },
    hyFx: { beanFly: v18BeanFly, hit: v18HitFx }
  };
})();
