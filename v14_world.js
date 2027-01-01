'use strict';
/* =====================================================================
   도담록 v1.4 — 원작풍 정원(마을) 가로 파노라마
   · 바닥 탭 → 주인공 걸어가기(카메라 부드럽게 따라감) · 드래그 둘러보기
   · 코하쿠(네 발 아기 여우 NPC) 벚꽃나무 아래 · ?/… 황금 말풍선
   · 메인 주인공 자동 교체(나머지 음양사는 보조 자리)
   · 살랑거리는 종이 인형 도우미(우편·초밥·보상)
   · 타자기 대화창 · SSR 소환 전광판 마퀴 + 월드 채팅
   ===================================================================== */
(function courtyardV14() {
  const CAST = {
    hero: { x: 1900, y: 646, h: 226 },
    kohaku: { x: 1602, y: 626, h: 124 },
    side: { kagura: { x: 1716, y: 632, h: 190 }, hiromasa: { x: 2482, y: 624, h: 198 }, sira: { x: 1516, y: 618, h: 196 } },
    featured: [{ x: 2118, y: 642, h: 172 }, { x: 2300, y: 630, h: 164 }, { x: 2404, y: 646, h: 158 }],
    rest: [{ x: 306, y: 606, h: 164 }, { x: 472, y: 592, h: 152 }, { x: 3118, y: 606, h: 164 }, { x: 3292, y: 592, h: 152 }]
  };
  const cyHero = { x: CAST.hero.x, tx: CAST.hero.x, walk: false, raf: 0, last: 0, facing: 1 };
  let cyWalkerOn = false;

  function castListV14() {
    ensureV14State();
    const heroId = (state.avatar && CHARS[state.avatar] && CHARS[state.avatar].role === '백귀술사') ? state.avatar : 'sira';
    const onm = ['sira', 'kagura', 'hiromasa'].filter(id => state.chars[id]);
    const sides = onm.filter(id => id !== heroId);
    const feat = (state.featured || []).filter(id => v14Playable(id) && state.chars[id] && id !== heroId && CHARS[id].role !== '백귀술사');
    const owned = V14_ROSTER.filter(id => state.chars[id] && CHARS[id].role !== '백귀술사');
    const rest = owned.filter(id => !feat.includes(id));
    return { hero: heroId, sides, feat: feat.slice(0, 3), rest: rest.slice(0, 4) };
  }
  window.v14CastList = castListV14;

  function figHtml(id, p, cls) {
    const def = CHARS[id]; if (!def) return '';
    return `<div class="cast-fig ${cls}" data-cid="${id}" style="left:${p.x}px;bottom:${720 - p.y}px;height:${p.h}px">
      <div class="cast-shadow"></div>
      <div class="cast-inner"><img src="${def.img}" alt="${esc(def.name)}" draggable="false"></div>
      <span class="cast-name">${esc(def.name)}</span>
    </div>`;
  }
  /* v1.6: 종이 인형 3종을 캐릭터 실루엣과 겹치지 않는 빈 돌길·마루 가장자리로 재배치
     · 우편(2016): 세이메이(1832~1968) ↔ 대표 식신1(2065~2171) 사이 빈 돌길
     · 초밥(2212): 대표 식신1(…2171) ↔ 대표 식신2(2254~2346) 사이 빈 돌길
     · 복주머니(1466): 코하쿠(1559~1645) 왼쪽 빈 돌길 (마루 앞) */
  const DOLLS = [
    { id: 'mail', x: 2016, y: 666, ic: '封', label: '우편', cls: 'd-mail' },
    { id: 'sushi', x: 2212, y: 664, ic: '力', label: '초밥', cls: 'd-sushi' },
    { id: 'gift', x: 1466, y: 668, ic: '福', label: '복주머니', cls: 'd-gift' }
  ];
  function renderCast() {
    const box = $('#cyCast'); if (!box || !state) return;
    const c = castListV14();
    let h = '';
    h += `<div class="cy-kohaku" style="left:${CAST.kohaku.x}px;bottom:${720 - CAST.kohaku.y}px;height:${CAST.kohaku.h}px">
      <div class="ck-shadow"></div><div class="ck-inner"><img src="assets/kohaku_npc.png" alt="코하쿠" draggable="false"></div>
      <span class="cast-name ck-name">코하쿠</span></div>`;
    c.sides.forEach(id => { h += figHtml(id, CAST.side[id], 'side side-' + id); });
    h += figHtml(c.hero, Object.assign({}, CAST.hero, { x: cyHero.x }), 'hero' + (cyHero.walk ? ' walking' : '') + (cyHero.facing < 0 ? ' flipped' : ''));
    c.feat.forEach((id, i) => { h += figHtml(id, CAST.featured[i], 'feat'); });
    c.rest.forEach((id, i) => { h += figHtml(id, CAST.rest[i], 'rest'); });
    DOLLS.forEach(d => {
      h += `<button class="cy-doll ${d.cls}" data-doll="${d.id}" aria-label="${d.label}" style="left:${d.x}px;bottom:${720 - d.y}px">
        <span class="doll-halo"></span>
        <span class="doll-body"><i class="doll-head"></i><i class="doll-hat"></i><i class="doll-arm l"></i><i class="doll-arm r"></i><em class="doll-item">${d.ic}</em></span>
        <span class="doll-tag">${d.label}</span></button>`;
    });
    box.innerHTML = h;
    $$('.cy-kohaku', box).forEach(el => el.addEventListener('click', (e) => { e.stopPropagation(); SFX.click(); openKohakuDialog(); }));
    $$('.cast-fig', box).forEach(el => el.addEventListener('click', (e) => {
      e.stopPropagation(); const d = CHARS[el.dataset.cid]; if (!d) return; SFX.click();
      showCyDialog([{ who: d.name, text: `“${d.quote}”` }]);
    }));
    $$('.cy-doll', box).forEach(el => el.addEventListener('click', (e) => { e.stopPropagation(); onDollTap(el.dataset.doll, el); }));
    updateHeroEl();
  }
  function updateHeroEl() {
    const el = $('#cyCast .cast-fig.hero');
    if (el) {
      el.style.left = cyHero.x + 'px';
      el.classList.toggle('walking', cyHero.walk);
      el.classList.toggle('flipped', cyHero.facing < 0);
    }
  }

  /* ---- 말풍선: 코하쿠 '?' · 곁의 음양사 '…' · 대표 식신 '!' ---- */
  function renderBubbles() {
    const box = $('#bubbles'); if (!box || !state) return;
    const c = castListV14();
    const out = [];
    out.push(`<button class="bubble v14 gold" data-b="kohaku" style="left:${CAST.kohaku.x + 34}px;top:${CAST.kohaku.y - CAST.kohaku.h - 14}px">?</button>`);
    if (c.sides[0]) {
      const p = CAST.side[c.sides[0]];
      out.push(`<button class="bubble v14 gold" data-b="side" data-cid="${c.sides[0]}" style="left:${p.x + 42}px;top:${p.y - p.h - 14}px;animation-delay:.7s">…</button>`);
    }
    box.innerHTML = out.join('');
    $$('.bubble', box).forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation(); SFX.click();
      if (b.dataset.b === 'kohaku') openKohakuDialog();
      else {
        const d = CHARS[b.dataset.cid]; if (d) showCyDialog([{ who: d.name, text: `“${d.quote}”` }]);
      }
    }));
  }

  /* ---- 타자기 대화창 ---- */
  const DLG = { lines: [], i: 0, typing: false, full: '', timer: null, done: null };
  function cyDialogEl() {
    let el = $('#cyDialog');
    if (!el) {
      el = document.createElement('div'); el.id = 'cyDialog'; el.className = 'cy-dialog hidden';
      el.innerHTML = `<div class="cy-dlg-name"></div><div class="cy-dlg-text"></div><div class="cy-dlg-hint">탭하여 계속 ▸</div>`;
      $('#scr-courtyard').appendChild(el);
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); advanceCyDialog(); });
    }
    return el;
  }
  function typeLine() {
    const el = cyDialogEl(); const ln = DLG.lines[DLG.i]; if (!ln) return closeCyDialog();
    el.querySelector('.cy-dlg-name').textContent = ln.who || '';
    const tx = el.querySelector('.cy-dlg-text'); const hint = el.querySelector('.cy-dlg-hint');
    tx.textContent = ''; DLG.full = ln.text; DLG.typing = true;
    hint.textContent = (DLG.i < DLG.lines.length - 1) ? '탭하여 계속 ▸' : '탭하여 닫기 ▸';
    let n = 0; clearInterval(DLG.timer);
    DLG.timer = setInterval(() => {
      n++; tx.textContent = DLG.full.slice(0, n);
      if (n >= DLG.full.length) { clearInterval(DLG.timer); DLG.typing = false; }
    }, 28);
  }
  function advanceCyDialog() {
    const el = cyDialogEl();
    if (DLG.typing) { clearInterval(DLG.timer); DLG.typing = false; el.querySelector('.cy-dlg-text').textContent = DLG.full; return; }
    DLG.i++;
    if (DLG.i >= DLG.lines.length) return closeCyDialog();
    typeLine();
  }
  function closeCyDialog() {
    clearInterval(DLG.timer); DLG.typing = false;
    const el = cyDialogEl(); el.classList.add('hidden'); el.classList.remove('show');
    const cb = DLG.done; DLG.done = null; DLG.lines = [];
    if (cb) try { cb(); } catch (e) { }
  }
  function showCyDialog(lines, onDone) {
    DLG.lines = lines.slice(); DLG.i = 0; DLG.done = onDone || null;
    const el = cyDialogEl(); el.classList.remove('hidden'); void el.offsetWidth; el.classList.add('show');
    typeLine();
  }
  function openKohakuDialog() {
    const today = WD_KR[new Date().getDay()];
    showCyDialog([
      { who: '코하쿠', text: '달빛이 곱게 내렸네요! 이 정원의 안내는 코하쿠에게 맡겨 주세요.' },
      { who: '코하쿠', text: '왼쪽 붉은 토리이 문 너머 「여정」에는 제1장 참새기담부터 제18장 음양의 이치까지 — 백귀의 이야기가 이어져 있어요.' },
      { who: '코하쿠', text: `어혼 던전의 무녀 오로치는 요일마다 다른 어혼을 떨어뜨린대요. 오늘은 ${today}요일이니까… 오늘 어혼을 노려 봐요!` },
      { who: '세이메이', text: '…코하쿠는 여전히 말이 많군. 그래도 네 덕에 이 정원이 조용하지 않아.' }
    ]);
  }
  window.openKohakuDialog = openKohakuDialog;
  window.showCyDialogV14 = showCyDialog;

  /* ---- 종이 인형 도우미 ---- */
  function onDollTap(id, el) {
    SFX.click();
    el.classList.remove('tapped'); void el.offsetWidth; el.classList.add('tapped');
    if (id === 'mail') {
      const un = state.mail.filter(m => !m.claimed);
      if (un.length) {
        un.forEach(m => { try { claimMail(m.id); } catch (e) { } });
        toast(`우편 ${un.length}통을 대신 받았어요!`);
      } else { openMail(); }
      updateRes();
    } else if (id === 'sushi') {
      const now = Date.now();
      if (state.sushi >= state.sushiMax) { toast('초밥이 벌써 가득해요! 전투에서 맛있게 먹어요.'); return; }
      if (state.lastDollSushiTs && now - state.lastDollSushiTs < 45000) { toast('종이 인형이 숨을 고르는 중이에요. 잠시 뒤에 다시 눌러 주세요.'); return; }
      state.sushi = Math.min(state.sushiMax, state.sushi + 15); state.lastDollSushiTs = now;
      updateRes(); save(); toast('종이 인형이 초밥 +15를 건넸어요!');
    } else {
      const t = todayStr();
      if (state.lastDollGiftDay !== t) {
        state.lastDollGiftDay = t; state.gold += 1200; state.jade += 20;
        updateRes(); save(); toast('복주머니에서 금화 1,200 · 곡옥 20이 나왔어요!');
      } else {
        SFX.click(); openPanel('codex');
      }
    }
  }

  /* ---- 바닥 탭 → 주인공 걷기 + 카메라 부드러운 추적 ---- */
  function walkTick(t) {
    if (!cyHero.walk) { cyWalkerOn = false; updateHeroEl(); return; }
    const dt = Math.min(50, t - (cyHero.last || t)); cyHero.last = t;
    const d = cyHero.tx - cyHero.x; const sp = 200 * dt / 1000;
    if (Math.abs(d) <= sp) { cyHero.x = cyHero.tx; cyHero.walk = false; updateHeroEl(); cyWalkerOn = false; return; }
    cyHero.x += Math.sign(d) * sp;
    if (Math.sign(d) !== cyHero.facing && Math.abs(d) > 26) cyHero.facing = Math.sign(d);
    updateHeroEl();
    /* 카메라가 부드럽게 따라감 */
    const vw = (window.V15 && V15.viewW) ? V15.viewW : PAN_VIEW;
    const sx = cyHero.x + pan.x;
    let nudge = 0;
    const loX = vw < 700 ? vw * 0.22 : 360, hiX = vw < 700 ? vw * 0.78 : 940;
    if (sx < loX) nudge = (loX - sx);
    else if (sx > hiX) nudge = (hiX - sx);
    if (nudge) { pan.x = clamp(pan.x + nudge * 0.11, typeof panMinX === 'function' ? panMinX() : PAN_MIN, 0); updatePan(); }
    cyHero.raf = requestAnimationFrame(walkTick);
  }
  function startWalk() { if (!cyWalkerOn) { cyWalkerOn = true; cyHero.last = performance.now(); cyHero.raf = requestAnimationFrame(walkTick); } }
  function walkToWorld(wx) {
    const vw = (window.V15 && V15.viewW) ? V15.viewW : PAN_VIEW;
    const pad = vw < 700 ? vw * 0.07 : 90;
    const viewL = -pan.x + pad, viewR = -pan.x + vw - pad;
    const tx = clamp(wx, Math.max(160, viewL), Math.min(WORLD_W - 160, viewR));
    cyHero.tx = tx;
    if (Math.abs(tx - cyHero.x) > 6) { cyHero.walk = true; startWalk(); }
  }
  (function bindFloorTap() {
    const panEl = $('#cyPan'); if (!panEl) return;
    let down = null;
    panEl.addEventListener('pointerdown', (e) => {
      if (curScreen !== 'courtyard') { down = null; return; }
      if (e.pointerType === 'mouse' && e.button !== 0) { down = null; return; }
      if (e.target.closest && e.target.closest('button, .overlay, .scroll-dock, .cy-dots, .cy-par, .toast, .cast-fig, .cy-kohaku, .cy-doll, .bubble, .cy-dialog, .cy-ticker')) { down = null; return; }
      if (DLG.lines.length) { advanceCyDialog(); down = null; return; }
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    }, true);
    panEl.addEventListener('pointerup', (e) => {
      if (!down || e.pointerId !== down.id) { down = null; return; }
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      const moved = Math.hypot(dx, dy), dt = performance.now() - down.t;
      down = null;
      if (moved > 9 || dt > 520) return;   /* 드래그는 둘러보기 */
      const r = panEl.getBoundingClientRect(); const sc = panScale();
      const sx = (e.clientX - r.left) / sc;
      walkToWorld(sx - pan.x);
    }, true);
    panEl.addEventListener('pointercancel', () => { down = null; }, true);
    /* 키보드 좌우 이동(데스크톱) */
    window.addEventListener('keydown', (e) => {
      if (curScreen !== 'courtyard' || !state) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      cyHero.facing = e.key === 'ArrowRight' ? 1 : -1;
      walkToWorld(cyHero.x + (e.key === 'ArrowRight' ? 220 : -220));
    });
  })();

  /* 파노라마 갱신 래퍼: 캐스트 패럴랙스 제거(좌표 정확) + 현재 위치 표시 */
  const _origUpdatePan = updatePan;
  updatePan = function () {
    _origUpdatePan();
    const c = $('#cyCast'); if (c) c.style.transform = 'translateZ(0)';
    const hint = $('#cySwipeHint'); if (hint && !hint.dataset.v14) { hint.dataset.v14 = '1'; hint.textContent = '바닥을 터치하면 걸어가요 · 좌우로 밀어 마을을 둘러보세요'; }
    updateVillageLoc();
  };
  function updateVillageLoc() {
    const el = $('#cyLoc'); if (!el) return;
    const prog = clamp(-pan.x / (WORLD_W - PAN_VIEW), 0, 1);
    const zone = prog < 0.34 ? '왼쪽 · 툇마루 쉼터' : prog < 0.67 ? '가운데 · 달빛 토리이' : '오른쪽 · 소환 제단';
    el.textContent = '現 · ' + zone;
  }

  /* ---- SSR 전광판 마퀴 + 월드 채팅 ---- */
  const WC_KEY = 'dodamrok_world_chat_v14';
  const SSR_DEMO = [
    '달빛서생 님이 부적을 그려, 희귀 SSR 등급 식신 [자목동자] 소환에 성공했습니다!',
    '하늘소녀 님이 부적을 그려, 희귀 SSR 등급 식신 [오오텐구] 소환에 성공했습니다!',
    '구름걷는자 님이 부적을 그려, 희귀 SSR 등급 식신 [주천동자] 소환에 성공했습니다!',
    '바람의서생 님이 부적을 그려, 희귀 SSR 등급 식신 [아라카와] 소환에 성공했습니다!',
    '달빛전서 님이 부적을 그려, 희귀 SSR 등급 식신 [염라] 소환에 성공했습니다!',
    '한밤의객 님이 부적을 그려, 희귀 SSR 등급 식신 [요도히메] 소환에 성공했습니다!'
  ];
  let worldChat = [];
  try { worldChat = JSON.parse(localStorage.getItem(WC_KEY) || 'null') || []; } catch (e) { worldChat = []; }
  if (!worldChat.length) {
    worldChat = SSR_DEMO.map((t, i) => ({ who: t.split(' 님')[0], role: '음양사', txt: t, sys: true, at: Date.now() - (3 - i) * 42000 })).reverse();
    try { localStorage.setItem(WC_KEY, JSON.stringify(worldChat)); } catch (e) { }
  }
  function saveWorldChat() { try { localStorage.setItem(WC_KEY, JSON.stringify(worldChat.slice(0, 40))); } catch (e) { } }
  function ssrText(who, name) { return `${who} 님이 부적을 그려, 희귀 SSR 등급 식신 [${name}] 소환에 성공했습니다!`; }
  function pushWorldChat(who, txt, sys) {
    worldChat.unshift({ who, role: '음양사', txt, sys: !!sys, at: Date.now() });
    worldChat = worldChat.slice(0, 40); saveWorldChat(); renderTicker(true);
  }
  function announceSSR(name) {
    const who = state && state.name ? state.name : '음양사';
    const txt = ssrText(who, name);
    pushWorldChat(who, txt, true);
  }
  window.v14AnnounceSSR = announceSSR; window.announceSSR = announceSSR;
  function ensureTicker() {
    if ($('#cyTicker')) return;
    const scr = $('#scr-courtyard');
    const tk = document.createElement('div'); tk.id = 'cyTicker'; tk.className = 'cy-ticker';
    tk.innerHTML = `<span class="tk-badge">公告</span><div class="tk-view"><div class="tk-track" id="cyTickerTrack"></div></div>`;
    scr.appendChild(tk);
    /* 월드 채팅 버튼 (상단 자원줄) */
    const res = $('.cy-res');
    if (res && !$('#btnWorldChat')) {
      const b = document.createElement('button'); b.id = 'btnWorldChat'; b.className = 'res-btn'; b.title = '월드 채팅'; b.setAttribute('aria-label', '월드 채팅');
      b.innerHTML = '<span class="ic-glyph">聊</span>';
      res.insertBefore(b, res.querySelector('#btnSettings'));
      b.addEventListener('click', () => { SFX.click(); openWorldChat(); });
    }
    /* 위치 표시 */
    if (!$('#cyLoc')) {
      const loc = document.createElement('div'); loc.id = 'cyLoc'; loc.className = 'cy-loc'; loc.textContent = '現 · 가운데 · 달빛 토리이';
      $('#cyWorld').appendChild(loc);
    }
  }
  let tkTimer = 0;
  function renderTicker(announce) {
    ensureTicker();
    const tr = $('#cyTickerTrack'); if (!tr) return;
    const items = worldChat.slice(0, 8).map(m => m.txt);
    const line = items.join('　✦　');
    tr.textContent = line;
    tr.style.animation = 'none'; void tr.offsetWidth;
    const dur = Math.max(14, Math.round(line.length * 0.26));
    tr.style.animation = `tkScroll ${dur}s linear infinite`;
    if (announce) { const tk = $('#cyTicker'); tk.classList.remove('flash'); void tk.offsetWidth; tk.classList.add('flash'); }
  }
  function openWorldChat() {
    const rows = worldChat.map(m => `<div class="wc-row ${m.sys ? 'sys' : ''}"><i>${esc((m.who || '?')[0])}</i><div><b>${esc(m.who || '음양사')}</b><small>${m.sys ? '소환 공지' : '음양사'}</small><p>${esc(m.txt)}</p></div></div>`).join('');
    const modal = showModal('월드 채팅', '달빛 아래 소식 · SSR 소환 공지', `<div class="wc-list">${rows}</div>
      <div class="btm-chat-input"><input id="wcInput" class="tt-input" maxlength="60" placeholder="한 줄 남겨 보기 (로컬 미리보기)" /><button class="btm-send" id="wcSend">전송</button></div>
      <div class="btm-note">오프라인 미리보기 — SSR 소환 시 상단 전광판과 이곳에 내 소식이 올라갑니다.</div>`);
    const send = () => {
      const inp = $('#wcInput', modal); const t = (inp.value || '').trim(); if (!t) return;
      inp.value = ''; pushWorldChat(state.name || '나', t, false);
      closeModal(modal); openWorldChat();
    };
    $('#wcSend', modal).addEventListener('click', send);
    $('#wcInput', modal).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  }
  window.openWorldChatV14 = openWorldChat;

  /* ---- 입장 시 ---- */
  enterCourtyard = function () {
    ensureV14State();
    if (!pan.inited) { pan.x = -1280; pan.inited = true; }
    cyHero.x = cyHero.tx = CAST.hero.x; cyHero.walk = false; cyHero.facing = 1;
    ensureTicker(); renderCast(); renderBubbles(); updatePan(); renderTicker();
    const dlg = $('#cyDialog'); if (dlg && DLG.lines.length === 0) dlg.classList.add('hidden');
  };
  try { const ex = $('#hsExplore .hs-tag'); if (ex) ex.textContent = '탐험'; } catch (e) { }
  window.V14World = { CAST, cyHero, renderCast, renderBubbles, renderTicker, showCyDialog, walkToWorld, castListV14 };
  if (state) { enterCourtyard(); }
})();
