'use strict';
/* =====================================================================
   도담록 v1.4 — 전투 준비(READY) · 승리(Victory) · 소환 연출/결과 화면
   ===================================================================== */

/* ---------- 1. 전투 준비(READY) 화면 ---------- */
const RD_SLOTS = [{ x: 112, y: 548 }, { x: 252, y: 604 }, { x: 394, y: 660 }];
const RD_SPEC_SLOTS = [{ x: 954, y: 520 }, { x: 1056, y: 586 }];
function v14ChapterOf(st) {
  return (B && B.ch) || CHAPTERS.find(c => c.stages.includes(st)) || { id: 'dgn-soul', name: '어혼 던전', num: 90 };
}
startBattle = function (ch, st, opts) {
  opts = opts || {};
  ensureV14State();
  /* 편성 보정: 음양사 1명 + 식신 */
  state.party = state.party.filter(id => v14Playable(id) && state.chars[id]);
  if (!state.party.some(id => CHARS[id].role === '백귀술사')) {
    const av = (state.avatar && v14Playable(state.avatar) && CHARS[state.avatar].role === '백귀술사') ? state.avatar : 'sira';
    state.party.unshift(av);
  }
  state.party = state.party.slice(0, 3);
  state.spectators = (state.spectators || []).filter(id => v14Playable(id) && state.chars[id] && !state.party.includes(id)).slice(0, 2);

  const allies = state.party.map((id, i) => makeAllyUnit(id, i));
  const enemies = st.enemies.map((e, i) => makeEnemyUnit(e.ref, e.lv, i));
  $('#btBg').style.backgroundImage = `url("${battleBgFor(ch, st)}")`;
  $('#btStageName').textContent = `${String(ch.name || '').split(' · ')[0]} · ${st.name}`;
  B = {
    ch, st, allies, enemies, round: 1, dokko: 3, auto: false, fast: false, over: false, running: false,
    awaiting: false, awaitTarget: null, resolveAction: null, actor: null, actionOwner: null, lastTick: performance.now(), lastOrder: 0,
    turnCount: 0, started: false, allyTurns: 0, regenStep: 0, selectedTarget: null, ready: true
  };
  if (partyFieldBuff) { allies.forEach(a => addStatus(a, 'defUp', 99)); partyFieldBuff = 0; }
  $('#btAllies').innerHTML = ''; $('#btEnemies').innerHTML = ''; $('#btFx').innerHTML = ''; $('#btActions').innerHTML = ''; $('#btTurnOrder').innerHTML = '';
  hideActor(); hideSkillTip(); VFX.stop();
  if (Battle3D) { Battle3D.detach(true); Battle3D.load(); }
  const aps = allySlotsFor(allies.length);
  allies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btAllies').appendChild(el); placeUnit(u, aps[i] || aps[aps.length - 1]); });
  const eps = enemySlots(enemies);
  enemies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btEnemies').appendChild(el); placeUnit(u, eps[i]); });
  B.selectedTarget = enemies.find(e => !e.dead) || null;
  if (Battle3D && Battle3D.ready) Battle3D.attach();
  if (opts.auto != null) B.auto = !!opts.auto;
  if (opts.fast != null) B.fast = !!opts.fast;
  if (opts.speed != null) B.speed = clamp(opts.speed, 1, 3);
  refreshAllUnits(); renderDokko(); renderRound(); renderTg(); renderTurnOrder();
  setActionOwner(allies.find(a => !a.dead) || allies[0], false);
  showScreen('battle');
  BGM.play((st.boss || /^dgn-/.test(ch.id || '')) ? 'boss' : 'battle');

  const begin = () => {
    if (!B) return;
    hideReady();
    B.ready = false;
    banner(st.boss ? '보스전 · ' + st.name : st.name);
    SFX.buff();
    if (!B.running) { B.running = true; B.lastTick = performance.now(); battleLoop(); }
  };
  const toReady = () => showReady(ch, st, begin);
  if (STORY[st.id] && !opts.skipStory) runStory(st.id, toReady); else toReady();
};

function readyTokens() {
  let html = '';
  for (let i = 0; i < RD_SPEC_SLOTS.length; i++) {
    const p = RD_SPEC_SLOTS[i]; const id = state.spectators[i];
    const d = id ? CHARS[id] : null;
    html += `<button class="rd-slot spec ${d ? 'filled' : ''}" data-rspec="${i}" style="left:${p.x}px;top:${p.y}px">
      ${d ? `<img src="${d.img}" alt=""><b>${esc(d.name)}</b><small>관전 · 경험 +</small>` : `<span class="rd-plus">＋</span><small>관전 식신</small>`}</button>`;
  }
  return html;
}
function renderReadyUI(ch, st, begin) {
  const el = $('#readyUI'); if (!el) return;
  const allies = B.allies;
  let blue = '';
  for (let i = 0; i < 3; i++) {
    const p = RD_SLOTS[i]; const u = allies[i];
    const d = u ? CHARS[u.charId] : null;
    blue += `<button class="rd-slot blue ${u ? 'filled' : ''}" data-rslot="${i}" style="left:${p.x}px;top:${p.y - 26}px">
      ${d ? `<i class="rd-tok ${u.charId === state.avatar ? 'lead' : ''}">${u.charId === state.avatar ? '陰' : '食'}</i><b>${esc(u.name)}</b><small>Lv.${u.lv}</small>` : `<span class="rd-plus">＋</span><small>출전 식신</small>`}</button>`;
  }
  const spec = readyTokens();
  const owned = V14_ROSTER.filter(id => state.chars[id]);
  const tray = owned.map(id => {
    const d = CHARS[id], cs = state.chars[id];
    const inP = state.party.includes(id), inS = (state.spectators || []).includes(id);
    const isOnm = d.role === '백귀술사';
    return `<button class="rd-card r-${d.rarity} ${inP ? 'in' : ''} ${inS ? 'spec' : ''}" data-rd="${id}" style="--rc:${rarColor(d.rarity)}">
      <span class="rd-card-r">${isOnm ? '陰' : d.rarity}</span>
      <img src="${d.img}" alt="${esc(d.name)}" draggable="false">
      <b>${esc(d.name)}</b><small>Lv.${cs.lv}${inP ? ' · 출전' : inS ? ' · 관전' : ''}</small>
      ${inP ? '<i class="rd-mark">출</i>' : inS ? '<i class="rd-mark sp">관</i>' : ''}
    </button>`;
  }).join('');
  const en = B.enemies.map(u => `<img src="${u.img}" alt="${esc(u.name)}" title="${esc(u.name)}">`).join('');
  el.innerHTML = `
    <div class="rd-top">
      <button class="rd-exit" id="rdExit">← 나가기</button>
      <div class="rd-title"><b>전투 준비</b><small>${esc(String(ch.name).split(' · ')[0])} · ${esc(st.name)}</small></div>
      <div class="rd-enemy"><span>적</span>${en}</div>
    </div>
    <div class="rd-floor">
      <div class="rd-label blue">출전 식신 <small>최대 3명</small></div>
      ${blue}
      <div class="rd-label spec">관전 식신 <small>최대 2명 · 경험치 공유</small></div>
      ${spec}
    </div>
    <div class="rd-bottom">
      <div class="rd-tray">${tray}</div>
      <div class="rd-hint"><b style="color:#8fc8ff">파란 발판 = 출전 식신 (최대 3명)</b> · <b style="color:#ffd98a">노란 발판 = 관전 식신 (최대 2명 · 경험치 공유)</b> · 카드를 눌러 편성</div>
    </div>
    <button class="rd-ready" id="rdReady"><span class="rdr-seal">印</span><b>준비</b><small>READY</small></button>`;
  $('#rdExit').addEventListener('click', () => {
    SFX.click();
    state.sushi = Math.min(state.sushiMax, state.sushi + (st.cost || 0)); updateRes(); save();
    hideReady(); B = null; if (Battle3D) Battle3D.detach(true);
    showScreen('explore'); renderExplore();
  });
  $$('[data-rd]', el).forEach(b => b.addEventListener('click', () => {
    SFX.click(); const id = b.dataset.rd; const isOnm = CHARS[id].role === '백귀술사';
    if (isOnm) {
      if (state.avatar !== id) {
        state.avatar = id;
        state.party = [id].concat(state.party.filter(x => CHARS[x].role !== '백귀술사'));
        state.spectators = state.spectators.filter(x => x !== id);
        toast('음양사: ' + CHARS[id].name);
      }
    } else {
      const pi = state.party.indexOf(id), si = state.spectators.indexOf(id);
      if (pi >= 0) {
        if (state.party.length <= 1) { toast('최소 한 명은 출전해야 해요.'); return; }
        state.party.splice(pi, 1);
      } else if (si >= 0) {
        state.spectators.splice(si, 1);
      } else if (state.party.length < 3) {
        state.party.push(id);
      } else if (state.spectators.length < 2) {
        state.spectators.push(id);
      } else { SFX.err(); toast('출전 3명 · 관전 2명이 가득 찼어요.'); return; }
    }
    save(); refreshReadyTeam(ch, st, begin);
  }));
  $$('[data-rslot]', el).forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.rslot; const u = B.allies[i]; if (!u) return;
    if (CHARS[u.charId].role === '백귀술사') { toast('음양사는 아래 음양사 카드로 바꿀 수 있어요.'); return; }
    if (state.party.length <= 1) { toast('최소 한 명은 출전해야 해요.'); return; }
    SFX.click(); state.party = state.party.filter(id => id !== u.charId); save(); refreshReadyTeam(ch, st, begin);
  }));
  $$('[data-rspec]', el).forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.rspec; if (!state.spectators[i]) return;
    SFX.click(); state.spectators.splice(i, 1); save(); refreshReadyTeam(ch, st, begin);
  }));
  $('#rdReady').addEventListener('click', () => { vib([10, 30, 16]); begin(); });
}
function refreshReadyTeam(ch, st, begin) {
  if (!B) return;
  const aps = allySlotsFor(state.party.length);
  B.allies = state.party.map((id, i) => makeAllyUnit(id, i));
  $('#btAllies').innerHTML = ''; $('#btTurnOrder').innerHTML = ''; $('#btActions').innerHTML = '';
  if (Battle3D) Battle3D.detach(true);
  B.allies.forEach((u, i) => { const el = buildUnitEl(u); u.slotEl = el; $('#btAllies').appendChild(el); placeUnit(u, aps[i] || aps[aps.length - 1]); });
  if (Battle3D && Battle3D.ready) Battle3D.attach();
  refreshAllUnits(); renderDokko(); renderRound(); renderTg(); renderTurnOrder();
  setActionOwner(B.allies.find(a => !a.dead) || B.allies[0], false);
  renderReadyUI(ch, st, begin);
}
function showReady(ch, st, begin) {
  let el = $('#readyUI');
  if (!el) { el = document.createElement('div'); el.id = 'readyUI'; el.className = 'ready-ui'; $('#scr-battle').appendChild(el); }
  el.classList.remove('hidden');
  $('#scr-battle').classList.add('ready-mode');
  renderReadyUI(ch, st, begin);
  const r = $('#scr-battle').getBoundingClientRect();
  window.__v14Ready = { ch: ch.name, st: st.name, party: state.party.slice(), spectators: state.spectators.slice() };
}
function hideReady() {
  const el = $('#readyUI'); if (el) el.classList.add('hidden');
  const scr = $('#scr-battle'); if (scr) scr.classList.remove('ready-mode');
  window.__v14Ready = null;
}

/* ---------- 2. 승리(Victory) 화면 — 원작 《음양사》 결과 화면 ---------- */
function darumaSvg() {
  return `<svg viewBox="0 0 140 150" aria-hidden="true">
    <defs><radialGradient id="drG" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ff7a6a"/><stop offset=".55" stop-color="#d32f3a"/><stop offset="1" stop-color="#7a1524"/></radialGradient></defs>
    <ellipse cx="70" cy="138" rx="50" ry="9" fill="rgba(0,0,0,.5)"/>
    <path d="M70 8C108 8 128 48 128 86C128 122 104 140 70 140C36 140 12 122 12 86C12 48 32 8 70 8Z" fill="url(#drG)" stroke="#3c0d14" stroke-width="3"/>
    <path d="M34 66C40 44 54 26 70 22C58 38 52 52 50 68C44 68 38 68 34 66Z" fill="rgba(255,255,255,.25)"/>
    <ellipse cx="70" cy="76" rx="38" ry="30" fill="#fff3e4"/>
    <path d="M40 68C46 56 58 52 70 52C82 52 94 56 100 68" fill="none" stroke="#2a1616" stroke-width="5" stroke-linecap="round"/>
    <circle cx="54" cy="80" r="6.5" fill="#1c1114"/><circle cx="86" cy="80" r="6.5" fill="#1c1114"/>
    <circle cx="56" cy="78" r="2" fill="#fff"/><circle cx="88" cy="78" r="2" fill="#fff"/>
    <path d="M56 100C62 106 78 106 84 100" fill="none" stroke="#8a1f28" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M40 116C52 126 88 126 100 116" fill="none" stroke="#ffd98a" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
}
function drumSvg() {
  return `<svg viewBox="0 0 220 130" aria-hidden="true">
    <defs><radialGradient id="tbG" cx="42%" cy="35%" r="75%"><stop offset="0" stop-color="#ff8a64"/><stop offset=".5" stop-color="#c22b2b"/><stop offset="1" stop-color="#5f1016"/></radialGradient></defs>
    <ellipse cx="110" cy="118" rx="96" ry="10" fill="rgba(0,0,0,.45)"/>
    <rect x="34" y="18" width="152" height="88" rx="42" fill="url(#tbG)" stroke="#f0d08a" stroke-width="4"/>
    <ellipse cx="110" cy="62" rx="54" ry="30" fill="#f4e2c2" stroke="#8a5a22" stroke-width="3"/>
    <g transform="translate(110 62)">
      <circle r="20" fill="#b4202a"/>
      <path d="M0 -15 A15 15 0 0 1 13 7.5 A9 9 0 0 0 0 -15Z" fill="#ffe9c4"/>
      <path d="M13 7.5 A15 15 0 0 1 -13 7.5 A9 9 0 0 0 13 7.5Z" fill="#ffe9c4" opacity=".85"/>
      <path d="M-13 7.5 A15 15 0 0 1 0 -15 A9 9 0 0 0 -13 7.5Z" fill="#ffe9c4" opacity=".7"/>
      <circle r="4.5" fill="#b4202a"/>
    </g>
    <path d="M58 18C48 8 34 8 24 16M162 18C172 8 186 8 196 16" fill="none" stroke="#ffe0a0" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
function victoryHtml(win, st, rw, drops, mvp) {
  const ch = v14ChapterOf(st);
  const bg = B ? battleBgFor(ch, st) : 'assets/bg_boss_arena.png';
  const allies = (B && B.allies) ? B.allies : state.party.map((id, i) => makeAllyUnit(id, i));
  const expGain = Math.round((rw.exp || 0) * 0.8);
  const specGain = Math.round((rw.exp || 0) * 0.4);
  const card = (id, gain, tag) => {
    const def = CHARS[id]; if (!def) return '';
    const cs = state.chars[id]; const need = charExpNeed(cs.lv);
    const pct = clamp(cs.exp / need * 100, 0, 100);
    return `<div class="vic-card" style="--rc:${rarColor(def.rarity)}"><span class="vc-ic"><img src="${def.img}" alt=""></span>
      <div class="vc-tx"><b>${esc(def.name)}</b><small>LV ${cs.lv}${tag ? ' · ' + tag : ''}</small>
      <div class="vc-exp"><i style="width:${pct}%"></i></div><em>EXP +${fmt(gain)}</em></div></div>`;
  };
  const teamCards = allies.map(u => card(u.charId, expGain, u.charId === state.avatar ? '음양사' : '')).join('');
  const specs = (state.spectators || []).filter(id => state.chars[id]);
  const specCards = specs.map(id => card(id, specGain, '관전')).join('');
  const heroes = allies.concat(specs.map(id => ({ charId: id }))).map((u, i) => {
    const def = CHARS[u.charId]; if (!def) return '';
    return `<div class="vic-hfig h${i}" style="--d:${i}"><img src="${def.img}" alt="${esc(def.name)}"></div>`;
  }).join('');
  const rwChips = [];
  if (rw.gold) rwChips.push(`<div class="rs-rw"><i>◈</i>금화 +${fmt(rw.gold)}</div>`);
  if (rw.exp) rwChips.push(`<div class="rs-rw"><i>✦</i>경험 +${fmt(rw.exp)}</div>`);
  if (rw.jade) rwChips.push(`<div class="rs-rw"><i>◆</i>곡옥 +${rw.jade}</div>`);
  if (rw.ticket) rwChips.push(`<div class="rs-rw"><i>符</i>부적 +${rw.ticket}</div>`);
  (drops || []).forEach(d => rwChips.push(`<div class="rs-drop r-${d.rarity}" style="--rc:${rarColor(d.rarity)}">${d.name} <small>${d.two || d.txt || ''}</small></div>`));
  return `<div class="vic-screen" id="vicScreen">
    <div class="vic-bg" style="background-image:url('${bg}')"></div>
    <div class="vic-veil"></div>
    <div class="vic-cloud c1"></div><div class="vic-cloud c2"></div><div class="vic-cloud c3"></div>
    <div class="vic-top">
      <div class="vic-drum">${drumSvg()}</div>
      <div class="vic-title"><span class="vt-ki">勝利</span><span class="vt-kr">승리</span></div>
    </div>
    <div class="vic-daruma">${darumaSvg()}</div>
    <div class="vic-heroes">${heroes}</div>
    <div class="vic-panel">
      <div class="vic-sec"><span>출전 식신</span><small>Battle Team</small><i>${allies.length} / 3</i></div>
      <div class="vic-cards">${teamCards}</div>
      <div class="vic-sec"><span>관전 식신</span><small>Spectators</small><i>${specs.length} / 2</i></div>
      <div class="vic-cards">${specCards || '<div class="vic-empty">관전 식신 없음 — 전투 준비에서 관전 식신을 세우면 경험치를 나눠 받아요</div>'}</div>
      <div class="vic-rewards">${rwChips.join('')}</div>
    </div>
    <div class="vic-tap" id="vicTap">터치해서 계속하기 <em>▸</em></div>
    <div class="vic-btns hidden" id="vicBtns">
      <button class="btn-main" id="rsRetry"><b>다시 도전</b><small>초밥 ${st.cost} 소모</small></button>
      <button class="btn-main alt" id="rsBack"><b>돌아가기</b><small>여정 지도로</small></button>
    </div>
  </div>`;
}
showResult = function (win, st, rw, drops, mvp) {
  const ov = $('#result'); ov.classList.remove('hidden'); ov.className = 'overlay result-v14';
  if (!win) {
    /* 패배 — 기존 간결한 패배 카드 (던전·챕터 공용) */
    const rwHtml = rw && rw.exp ? `<div class="rs-rw"><i>✦</i>경험 +${fmt(rw.exp)}</div>` : '';
    ov.innerHTML = `<div class="rs-card lose"><div class="rs-main"><h2>패배</h2>
      <div class="rs-sub">${esc(st.name)} — 달빛 아래로 물러났다… 진법을 정비해 다시 도전하자</div>
      <div class="rs-rewards">${rwHtml}</div>
      <div class="rs-btns"><button class="btn-main" id="rsRetry"><b>다시 도전</b><small>초밥 ${st.cost}</small></button>
      <button class="btn-main alt" id="rsBack"><b>돌아가기</b><small>여정 지도로</small></button></div></div></div>`;
  } else {
    /* 관전 식신 경험치 공유 */
    const specGain = Math.round((rw.exp || 0) * 0.4);
    (state.spectators || []).forEach(id => { try { gainCharExp(id, specGain); } catch (e) { } });
    saveNow();
    ov.innerHTML = victoryHtml(true, st, rw, drops, mvp);
  }
  bindResultButtons(ov, st);
};
function bindResultButtons(ov, st) {
  const back = () => { SFX.click(); ov.classList.add('hidden'); ov.innerHTML = ''; B = null; showScreen('explore'); renderExplore(); updateRes(); };
  const retry = () => {
    SFX.click();
    if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요!'); return; }
    const ch = v14ChapterOf(st);
    ov.classList.add('hidden'); ov.innerHTML = '';
    state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
    startBattle(ch, st);
  };
  const rb = ov.querySelector('#rsBack'), rt = ov.querySelector('#rsRetry');
  if (rb) rb.addEventListener('click', (e) => { e.stopPropagation(); back(); });
  if (rt) rt.addEventListener('click', (e) => { e.stopPropagation(); retry(); });
  const screen = ov.querySelector('#vicScreen');
  if (screen) {
    const reveal = () => {
      const v = ov.querySelector('#vicTap'), bt = ov.querySelector('#vicBtns');
      if (v) v.classList.add('dim'); if (bt) bt.classList.remove('hidden');
    };
    screen.addEventListener('click', (e) => { if (e.target.closest('button')) return; SFX.click(); reveal(); });
  }
}

/* ---------- 3. 소환 — 등급 영상 → 원작풍 소환 결과 화면 ---------- */
const SUMMON_CV = {
  sira: '스기야마 노리아키', kagura: '쿠기미야 리에', hiromasa: '스즈키 타츠히사', yukino: '스와 아야카',
  mio: '사와시로 미유키', zashiki: '타케우치 쥰코', yama: '토요사키 아키', ubume: '유키나리 토아',
  akatsuki: '후쿠야마 쥰', tenmaru: '마에노 토모아키', oni: '도담록 오리지널'
};
function rankStars(rar) { return { N: 2, R: 3, SR: 4, SSR: 5 }[rar] || 3; }
function playSummonVideo(cine, rar, token) {
  return new Promise(resolve => {
    const src = `assets/summon_${rar}.mp4`, poster = `assets/summon_${rar}.jpg`;
    cine.innerHTML = `<div class="sv-wrap r-${rar}">
      <video class="sv-vid" src="${src}" poster="${poster}" muted autoplay playsinline preload="auto"></video>
      <div class="sv-vignette"></div><div class="sv-rank-flash">${rar}</div>
      <div class="sv-skip">탭하여 건너뛰기 ▸</div></div>`;
    const v = cine.querySelector('.sv-vid');
    let done = false, started = false, fb = 0, hard = 0;
    const finish = () => { if (done) return; done = true; clearTimeout(fb); clearTimeout(hard); cine.removeEventListener('pointerdown', skip, true); try { v.pause(); } catch (e) { } if (token === cineToken) resolve(); else resolve(); };
    const skip = () => finish();
    cine.addEventListener('pointerdown', skip, true);
    /* 자동재생이 막히거나 파일이 안 열리면 포스터만 잠깐 보여 주고 자연스럽게 넘어간다 (멈춤 방지) */
    fb = setTimeout(() => { if (!started) { v.classList.add('poster-only'); finish(); } }, 2300);
    hard = setTimeout(finish, 16000);
    v.addEventListener('playing', () => { started = true; clearTimeout(fb); }, { once: true });
    v.addEventListener('ended', finish, { once: true });
    v.addEventListener('error', () => { v.classList.add('poster-only'); clearTimeout(fb); fb = setTimeout(finish, 700); }, { once: true });
    try { const p = v.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
  });
}
function summonResultHtml(res) {
  const def = CHARS[res.id], rar = res.rarity;
  const stars = rankStars(rar);
  const vertical = def.name.split('').map(ch => `<span>${esc(ch)}</span>`).join('');
  return `<div class="sr-res r-${rar}" style="--rc:${rarColor(rar)}">
    <div class="sr-barrier"></div>
    <div class="sr-seal-circle"></div>
    <div class="sr-beam"></div>
    <div class="sr-nameplate">
      <div class="sr-np-top"><span class="sr-np-rar">${rar}</span></div>
      <div class="sr-np-name">${vertical}</div>
    </div>
    <div class="sr-rank">${rar}</div>
    <div class="sr-pedestal"></div>
    <img class="sr-portrait" src="${def.img}" alt="${esc(def.name)}">
    <div class="sr-info">
      <div class="sr-magatama">${'<svg viewBox="0 0 26 26"><path d="M13 2c5 4 8 7 8 12a8 8 0 1 1-16 0c0-5 3-8 8-12z" fill="currentColor"/><circle cx="13" cy="16" r="3" fill="#141026"/></svg>'.repeat(stars)}</div>
      <div class="sr-cv">CV : ${esc(SUMMON_CV[res.id] || '도담록')}</div>
      <div class="sr-left">소유 부적 <b>${state.tickets}</b> · 곡옥 <b>${state.jade}</b></div>
      <div class="sr-newtag ${res.isNew ? '' : 'dim'}">${res.isNew ? 'NEW · 새로운 식신' : '중복 획득 · 곡옥 +' + res.dupJade}</div>
      <div class="sr-btns">
        <button class="sr-btn ok" id="srOk">확인</button>
        <button class="sr-btn again" id="srAgain">다시 소환</button>
      </div>
    </div>
  </div>`;
}
async function playSummonCinematicV14(results) {
  const token = ++cineToken;
  const cine = $('#cine'); cine.classList.remove('hidden'); cine.innerHTML = '';
  const best = results.slice().sort((a, b) => RAR_ORDER[b.rarity] - RAR_ORDER[a.rarity])[0];
  const rar = best.rarity, rc = RAR_COLOR[rar] || '#ffbe4d';
  const def = CHARS[best.id];
  vib(18);
  if (rar === 'SSR') { try { (window.v14AnnounceSSR || window.announceSSR || function () { })(def.name); } catch (e) { console.warn('ssr announce', e); } }
  /* 1) 등급 소환 영상 */
  await playSummonVideo(cine, rar, token);
  if (token !== cineToken) return;

  /* 2) 10연차: 결과 그리드 (v1.5 — 한지 명패 카드 5×2 · 등급 광으로 테두리) */
  if (results.length > 1) {
    const cnt = { N: 0, R: 0, SR: 0, SSR: 0 }; results.forEach(r => { cnt[r.rarity] = (cnt[r.rarity] || 0) + 1; });
    cine.innerHTML = `<div class="cine-ten sr-ten v15 r-${rar}">
      <div class="ten-head"><span class="ten-seal">十</span><h3>10연차 소환 결과</h3><div class="ten-counts">${['SSR', 'SR', 'R', 'N'].map(k => cnt[k] ? `<span class="tc-c r-${k}" style="--rc:${RAR_COLOR[k]}">${k} <b>${cnt[k]}</b></span>` : '').join('')}</div></div>
      <div class="ten-grid v15">${results.map((r, i) => {
      const d = CHARS[r.id]; const c = RAR_COLOR[r.rarity] || '#888';
      return `<div class="ten-card v15 r-${r.rarity}" style="--rc:${c};animation-delay:${(i * 0.055).toFixed(3)}s">
        <span class="tc-glow"></span>
        ${r.isNew ? '<span class="tc-new">NEW</span>' : ''}
        <span class="tc-r">${r.rarity}</span>
        <div class="tc-art"><img src="${d.img}" alt="${esc(d.name)}" draggable="false"></div>
        <span class="tc-n">${esc(d.name)}</span>
        <span class="tc-sub">${r.isNew ? '새로운 인연' : '중복 · 곡옥 +' + (r.dupJade || 0)}</span>
      </div>`;
    }).join('')}</div>
      <div class="ten-foot"><span class="ten-note">소유 부적 <b>${state.tickets}</b> · 곡옥 <b>${state.jade}</b></span><button class="sr-btn ok" id="tenOk">확인</button></div>
    </div>`;
    await new Promise(res => { cine.querySelector('#tenOk').addEventListener('click', res, { once: true }); });
    if (token !== cineToken) return;
    cine.classList.add('hidden'); cine.innerHTML = '';
    updateRes(); renderSummonTop(); saveNow();
    return;
  }
  /* 3) 단일 소환: 원작풍 소환 결과 화면 */
  cine.innerHTML = summonResultHtml(best);
  const voice = def.voice || (rar === 'SSR' ? 'assets/v_ssr.mp3' : null);
  if (rar === 'SSR' && voice) playVoice(voice, { fade: 250 });
  await new Promise(resolve => {
    const close = () => { stopVoices(); resolve(); };
    cine.querySelector('#srOk').addEventListener('click', close, { once: true });
    cine.querySelector('#srAgain').addEventListener('click', () => { stopVoices(); resolve('again'); }, { once: true });
  }).then(async (v) => {
    if (token !== cineToken) return;
    cine.classList.add('hidden'); cine.innerHTML = '';
    updateRes(); renderSummonTop(); saveNow();
    if (v === 'again') {
      if (state.tickets >= 1) { state.tickets -= 1; renderSummonTop(); updateRes(); save(); doSummon(1); }
      else if (state.jade >= 30) { state.jade -= 30; updateRes(); save(); doSummon(1); }
      else { SFX.err(); toast('부적도 곡옥도 부족해요!'); }
    }
  });
}
playSummonCinematic = playSummonCinematicV14;
/* 소환 풀: 음양사(고정) 제외 */
doSummon = function (count) {
  const results = [];
  let guarantee = count >= 10;
  for (let i = 0; i < count; i++) {
    const rar = rollRarity(guarantee);
    if (RAR_ORDER[rar] >= RAR_ORDER.SR) guarantee = false;
    const pool = ROSTER_IDS.filter(id => CHARS[id].rarity === rar && !CHARS[id].fixed);
    const res = grantChar(pick(pool.length ? pool : ROSTER_IDS.filter(id => !CHARS[id].fixed)));
    results.push(res);
  }
  state.stats.summons += count;
  missionAdd('summon', count);
  updateRes(); save();
  playSummonCinematic(results);
};

/* ---------- 4. 초기화 ---------- */
(function v14Boot() {
  try {
    ensureV14State();
    if (state && curScreen === 'courtyard') { enterCourtyard(); }
  } catch (e) { console.warn('v14 boot', e); }
  window.__v14 = { get ready() { return window.__v14Ready; }, get roster() { return window.__getRoster(); }, get state() { return state; } };
})();
