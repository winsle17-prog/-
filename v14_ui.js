'use strict';
/* =====================================================================
   도담록 v1.4 — 허브 UI (탐험 18장+던전 · 식신록 · 도감 · 어혼 6슬롯)
   ===================================================================== */

/* ---------- 1. 탐험 / 던전 허브 ---------- */
const V14_EX = { tab: 'story', chapter: 'ch1', stage: null, dungeon: 'soul', dfloor: null };
window.__V14EX = V14_EX;
const DUNGEON_TABS = [
  { id: 'story', name: '메인 스토리', sub: '제1장 ~ 제18장' },
  { id: 'awaken', name: '각성 던전', sub: '각성 재료' },
  { id: 'soul', name: '어혼 던전', sub: '오로치 1~10층' },
  { id: 'breach', name: '결계 돌파', sub: '음양료 협동' },
  { id: 'hyakki', name: '백귀야행', sub: '백귀의 행렬' }
];
function v14ChapterById(id) { return CHAPTERS.find(c => c.id === id) || CHAPTERS[0]; }
chapterUnlocked = function (chId) {
  const ch = CHAPTERS.find(c => c.id === chId); if (!ch) return false;
  const n = ch.num || 1;
  if (n <= 1) return true;
  return !!state.cleared[`${n - 1}-3`];
};
stageUnlocked = function (chId, idx) {
  if (!chapterUnlocked(chId)) return false;
  if (idx === 0) return true;
  const ch = v14ChapterById(chId);
  return !!state.cleared[ch.stages[idx - 1].id];
};
function todaySoulIds() {
  const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date().getDay()];
  const all = V14_SOUL_DEFS.map(s => s.id);
  if (wd === '토' || wd === '일') return all;
  return V14_SOUL_DEFS.filter(s => s.days.split('·').includes(wd)).map(s => s.id);
}
const WD_KR = ['일', '월', '화', '수', '목', '금', '토'];
function dungeonStage(tabId, floor) {
  const st = Object.assign({}, floor, { id: floor.id, x: floor.x, y: floor.y, boss: !!floor.boss, enemies: floor.enemies.map(e => Object.assign({}, e)) });
  if (tabId === 'soul') {
    const pool = todaySoulIds();
    st.drop = { id: pool[(floor.soulDrop + 1) % pool.length], chance: 1.0 };
    st.soul2 = { id: pool[(floor.soulDrop * 3 + 2) % pool.length], chance: 0.55 };
  }
  return st;
}
function v14OpenExplore() {
  if (V14_EX.tab === 'story' && (!state.cleared['1-1'] || chapterUnlocked(V14_EX.chapter))) V14_EX.chapter = V14_EX.chapter || 'ch1';
  if (!v14ChapterById(V14_EX.chapter)) V14_EX.chapter = 'ch1';
  showScreen('explore'); renderExplore(); updateRes();
}
openExplore = v14OpenExplore;
function renderExplore() {
  ensureV14State();
  /* 구버전 'dungeon' 진입 호환 */
  if (exploreState && exploreState.chapter === 'dungeon') { V14_EX.tab = 'soul'; V14_EX.chapter = 'ch1'; exploreState.chapter = 'ch1'; }
  if (V14_EX.tab === 'story') V14_EX.chapter = V14_EX.chapter || 'ch1';
  /* 탭 바 */
  let tabs = $('#exTabs');
  if (!tabs) {
    tabs = document.createElement('div'); tabs.id = 'exTabs'; tabs.className = 'ex-tabs';
    const scr = $('#scr-explore'); scr.insertBefore(tabs, scr.querySelector('#exChapters'));
  }
  tabs.innerHTML = DUNGEON_TABS.map(t => `<button class="ex-tab ${V14_EX.tab === t.id ? 'on' : ''}" data-ext="${t.id}"><b>${t.name}</b><small>${t.sub}</small></button>`).join('');
  $$('.ex-tab', tabs).forEach(b => b.addEventListener('click', () => { SFX.click(); V14_EX.tab = b.dataset.ext; V14_EX.stage = null; V14_EX.dfloor = null; renderExplore(); }));

  const chs = $('#exChapters'), map = $('#exMap'), det = $('#exDetail');
  const scr = $('#scr-explore');
  scr.dataset.ex = V14_EX.tab;

  if (V14_EX.tab === 'story') {
    /* 좌측 18장 목록 (스크롤) */
    chs.innerHTML = CHAPTERS.map(c => {
      const unlocked = chapterUnlocked(c.id);
      const done = c.stages.every(s => state.cleared[s.id]);
      const bossName = ENEMIES[c.stages[2].enemies[0].ref].name;
      return `<button class="ex-ch v14 ${V14_EX.chapter === c.id ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-ch="${c.id}">
        <span class="ex-ch-n">${String(c.num).padStart(2, '0')}</span>
        <span class="ex-ch-t"><b>${c.name.replace(/^제\d+장\s*/, '')}</b><small>${unlocked ? '보스 · ' + bossName + (done ? ' · 완료' : '') : '이전 장 클리어 후 개방'}</small></span>
        ${unlocked ? '' : '<i class="ex-ch-lock">封</i>'}
      </button>`;
    }).join('');
    $$('#exChapters .ex-ch').forEach(b => b.addEventListener('click', () => {
      const c = v14ChapterById(b.dataset.ch);
      if (!chapterUnlocked(c.id)) { SFX.err(); toast('앞선 장을 클리어해야 길이 열려요.'); return; }
      SFX.click(); V14_EX.chapter = c.id; V14_EX.stage = null; renderExplore();
    }));
    const ch = v14ChapterById(V14_EX.chapter);
    map.innerHTML = `<div class="ex-ch-head"><span>${ch.name}</span><small>${esc(ch.sub)}</small></div>` + ch.stages.map((s, i) => {
      const un = stageUnlocked(ch.id, i), cl = !!state.cleared[s.id];
      return `<button class="ex-node ${s.boss ? 'boss' : ''} ${un ? '' : 'locked'} ${V14_EX.stage === s.id ? 'sel' : ''}" data-st="${s.id}" style="left:${s.x}%;top:${s.y}%">
        <span class="nd-dot">${cl ? '✦' : s.boss ? '魁' : (i + 1)}</span>
        <span class="nd-name">${un ? esc(s.name.split(' · ').pop()) : '봉인됨'}</span>
        <span class="nd-star">${cl ? '★'.repeat(state.stars[s.id] || 1) : ''}</span>
      </button>`;
    }).join('');
    $$('#exMap .ex-node').forEach(b => b.addEventListener('click', () => {
      const s = ch.stages.find(x => x.id === b.dataset.st); const idx = ch.stages.indexOf(s);
      if (!stageUnlocked(ch.id, idx)) { SFX.err(); toast('앞선 거점을 먼저 클리어해야 해요.'); return; }
      SFX.click(); V14_EX.stage = s.id; renderExplore();
    }));
    const sel = ch.stages.find(s => s.id === V14_EX.stage) || ch.stages.find((s, i) => stageUnlocked(ch.id, i)) || ch.stages[0];
    const un = stageUnlocked(ch.id, ch.stages.indexOf(sel));
    const en = sel.enemies.map(e => ENEMIES[e.ref]);
    const drop = sel.drop ? SOULS[sel.drop.id] : null;
    const traits = en.filter(e => e.trait).map(e => `<div class="d-trait"><b>${esc(e.name)}</b> — ${esc(e.trait)}</div>`).join('');
    det.innerHTML = `
      <div class="d-ch">${ch.name} <span>${ch.stages.indexOf(sel) + 1} / ${ch.stages.length}</span></div>
      <h3>${un ? esc(sel.name) : '봉인된 거점'}</h3>
      <div class="d-desc">${un ? esc(sel.desc) : '앞선 거점을 클리어해야 길이 열립니다.'}</div>
      <div class="d-enemies">${en.map(e => `<img src="${e.img}" alt="${esc(e.name)}" title="${esc(e.name)}">`).join('')}</div>
      ${traits}
      <div class="d-rw">
        <div>적: <b>${en.map(e => esc(e.name)).join(', ')}</b></div>
        <div>보상: <b>금화 ${fmt(sel.rw.gold)} · 경험 ${fmt(sel.rw.exp)} · 곡옥 ${sel.rw.jade}${sel.rw.ticket ? ' · 부적 ' + sel.rw.ticket : ''}</b></div>
        ${drop ? `<div>드롭: <b>${drop.name} (${drop.two})</b></div>` : ''}
      </div>
      <button class="btn-main" id="btnEnter" ${un ? '' : 'disabled'}><b>입장</b><small>초밥 ${sel.cost} 소모</small></button>`;
    const enter = $('#btnEnter'); if (enter) enter.addEventListener('click', () => { if (!un) return; SFX.click(); tryEnterStage(ch, sel); });
    return;
  }

  /* 던전 탭 */
  const dg = V14_DUNGEONS[V14_EX.tab];
  if (!dg) { V14_EX.tab = 'story'; return renderExplore(); }
  const isSoul = V14_EX.tab === 'soul';
  chs.innerHTML = `<div class="ex-dg-info"><b>${dg.name}</b><small>${esc(dg.sub)}</small></div>
    <div class="ex-dg-list">${dg.floors.map(f => {
      const cl = !!state.cleared[f.id];
      return `<button class="ex-dg-row ${V14_EX.dfloor === f.id ? 'on' : ''}" data-df="${f.id}"><span>${esc(f.name)}</span><small>${cl ? '✦ 클리어' : 'Lv.' + f.lv}</small></button>`;
    }).join('')}</div>
    ${isSoul ? `<div class="ex-soul-today"><b>오늘(${WD_KR[new Date().getDay()]}요일) 드랍 어혼</b><div>${todaySoulIds().map(id => `<span class="ex-st-ch">${SOULS[id].name}</span>`).join('')}</div><small>토·일요일은 모든 어혼이 드랍됩니다</small></div>` : ''}`;
  $$('#exChapters [data-df]').forEach(b => b.addEventListener('click', () => { SFX.click(); V14_EX.dfloor = b.dataset.df; renderExplore(); }));
  const floor = dg.floors.find(f => f.id === V14_EX.dfloor) || dg.floors[0];
  V14_EX.dfloor = floor.id;
  const st = dungeonStage(V14_EX.tab, floor);
  map.innerHTML = `<div class="ex-ch-head"><span>${esc(dg.name)}</span><small>${esc(floor.name)}</small></div>` +
    dg.floors.map(f => {
      const cl = !!state.cleared[f.id];
      return `<button class="ex-node ${f.boss || V14_EX.tab === 'soul' ? 'boss' : ''} ${V14_EX.dfloor === f.id ? 'sel' : ''}" data-df2="${f.id}" style="left:${f.x}%;top:${f.y}%">
        <span class="nd-dot">${cl ? '✦' : V14_EX.tab === 'soul' ? (dg.floors.indexOf(f) + 1) : '魁'}</span>
        <span class="nd-name">${esc(f.name.split(' · ').pop())}</span>
        <span class="nd-star">Lv.${f.lv}</span>
      </button>`;
    }).join('');
  $$('#exMap [data-df2]').forEach(b => b.addEventListener('click', () => { SFX.click(); V14_EX.dfloor = b.dataset.df2; renderExplore(); }));
  const en = st.enemies.map(e => ENEMIES[e.ref]);
  const drop = st.drop ? SOULS[st.drop.id] : null;
  det.innerHTML = `
    <div class="d-ch">${esc(dg.name)} <span>${esc(floor.name)}</span></div>
    <h3>${esc(floor.name)}</h3>
    <div class="d-desc">${esc(floor.desc)}</div>
    <div class="d-enemies">${en.map(e => `<img src="${e.img}" alt="${esc(e.name)}" title="${esc(e.name)}">`).join('')}</div>
    ${en.filter(e => e.trait).map(e => `<div class="d-trait"><b>${esc(e.name)}</b> — ${esc(e.trait)}</div>`).join('')}
    <div class="d-rw">
      <div>적: <b>${en.map(e => esc(e.name)).join(', ')}</b></div>
      <div>보상: <b>금화 ${fmt(st.rw.gold)} · 경험 ${fmt(st.rw.exp)} · 곡옥 ${st.rw.jade}</b></div>
      ${drop ? `<div>드롭: <b>${drop.name} (${drop.two})</b>${st.soul2 ? ' · ' + SOULS[st.soul2.id].name : ''}</div>` : ''}
      ${isSoul ? `<div style="color:var(--muted);font-size:13px">드랍 요일: ${drop ? drop.days : ''}요일</div>` : ''}
    </div>
    <button class="btn-main" id="btnEnter"><b>입장</b><small>초밥 ${st.cost} 소모</small></button>`;
  $('#btnEnter').addEventListener('click', () => {
    SFX.click();
    const pseudoCh = { id: 'dgn-' + V14_EX.tab, name: dg.name, num: 90 };
    tryEnterStage(pseudoCh, st);
  });
}
tryEnterStage = function (ch, st) {
  if (state.sushi < st.cost) { SFX.err(); toast('초밥이 부족해요! 상점에서 구매하거나 친구에게 선물받으세요.'); return; }
  state.sushi -= st.cost; state.lastSushiTs = Date.now(); updateRes(); save();
  startBattle(ch, st);
};
/* endBattle 이 pseudo chapter(stages.includes)로 다시 도전할 때 필요 */
window.V14_findChapterForStage = function (st) { return CHAPTERS.find(c => c.stages.includes(st)) || null; };

/* ---------- 2. 식신록 (좌측 등급별 세로 목록 · 중앙 전신 · 우측 탭 5종) ---------- */
/* v1.5: 음양사(세이메이·카구라·히로마사)는 등급 배지 대신 '陰 음양사' 배지를 단다 (SSR 표기 금지) */
function v15RoleBadge(def) {
  return def.role === '백귀술사'
    ? `<span class="rch r-onm">陰 음양사</span>`
    : `<span class="rch r-${def.rarity}">${def.rarity}</span>`;
}
let rosterTab = 'base';
window.__setRosterTab = (t) => { rosterTab = t; };
window.__setRosterSel = (id) => { rosterSel = id; };
window.__getRoster = () => ({ sel: rosterSel, tab: rosterTab });
const ROSTER_TABS = [
  { id: 'base', name: '기본' }, { id: 'skill', name: '스킬' }, { id: 'soul', name: '어혼' }, { id: 'awaken', name: '각성' }, { id: 'power', name: '전투력' }
];
function v14Power(id) {
  const cs = state.chars[id]; const st = statWithSouls(id, cs.lv);
  return Math.round(st.hp * 0.18 + st.atk * 2.4 + st.def * 1.6 + st.spd * 2.2 + st.crit * 100 * 9);
}
function v14StarsOf(id) {
  const r = CHARS[id].rarity; return { SSR: 4, SR: 3, R: 2, N: 1 }[r] || 1;
}
function starIcons(n) { return '<span class="rs-stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(4 - n) + '</i></span>'; }
function renderRoster() {
  ensureV14State();
  const owned = V14_ROSTER.filter(id => state.chars[id]);
  if (!state.chars[rosterSel] || !owned.includes(rosterSel)) rosterSel = owned[0];
  const rarOrder = ['SSR', 'SR', 'R', 'N'];
  let list = '';
  const onmIds = owned.filter(id => CHARS[id].role === '백귀술사');
  if (onmIds.length) {
    list += `<div class="rs-group onm"><b>음양사</b><i>${onmIds.length}</i></div>`;
    list += onmIds.map(id => {
      const def = CHARS[id], cs = state.chars[id];
      return `<button class="rs-item r-onm ${id === rosterSel ? 'on' : ''}" data-rs="${id}" style="--rc:#ffd98a">
        <img src="${def.img}" alt=""><span class="ri-t"><b>${esc(def.name)}</b><small>Lv.${cs.lv} · 음양사</small></span>${state.newFlags && state.newFlags[id] ? '<i class="ri-new">NEW</i>' : ''}</button>`;
    }).join('');
  }
  rarOrder.forEach(r => {
    const ids = owned.filter(id => CHARS[id].rarity === r && CHARS[id].role !== '백귀술사');
    if (!ids.length) return;
    list += `<div class="rs-group r-${r}" style="--rc:${rarColor(r)}"><b>${r}</b><i>${ids.length}</i></div>`;
    list += ids.map(id => {
      const def = CHARS[id], cs = state.chars[id];
      return `<button class="rs-item r-${def.rarity} ${id === rosterSel ? 'on' : ''}" data-rs="${id}" style="--rc:${rarColor(def.rarity)}">
        <img src="${def.img}" alt=""><span class="ri-t"><b>${esc(def.name)}</b><small>Lv.${cs.lv} · ${def.role === '백귀술사' ? '음양사' : def.role}</small></span>${state.newFlags && state.newFlags[id] ? '<i class="ri-new">NEW</i>' : ''}</button>`;
    }).join('');
  });
  const id = rosterSel, def = CHARS[id], cs = state.chars[id];
  const st = statWithSouls(id, cs.lv);
  const isOnmyoji = def.role === '백귀술사';
  const tabs = `<div class="rs-tabs">${ROSTER_TABS.map(t => `<button class="rs-tab ${rosterTab === t.id ? 'on' : ''}" data-rstab="${t.id}">${t.name}</button>`).join('')}</div>`;

  let panel = '';
  if (rosterTab === 'base') {
    const isFeat = (state.featured || []).includes(id);
    const cost = Math.round(180 * Math.pow(cs.lv, 1.35));
    panel = `<div class="rs-quote">“${esc(def.quote)}”</div>
      <div class="rs-stats v14">
        <div class="rs-stat"><small>생명</small><b>${fmt(st.hp)}</b></div>
        <div class="rs-stat"><small>공격</small><b>${fmt(st.atk)}</b></div>
        <div class="rs-stat"><small>방어</small><b>${fmt(st.def)}</b></div>
        <div class="rs-stat"><small>속도</small><b>${st.spd}</b></div>
        <div class="rs-stat"><small>치명타</small><b>${(st.crit * 100).toFixed(1)}%</b></div>
      </div>
      <div class="rs-pow"><span>전투력</span><b>${fmt(v14Power(id))}</b></div>
      <div class="rs-actions">
        ${isOnmyoji ? `<span class="rs-note">음양사는 전투 경험으로 성장합니다 · 프로필에서 대표 음양사로 선택</span>` :
        `<button class="btn-main" id="btnLvUp" ${cs.lv >= 30 ? 'disabled' : ''}><b>레벨업 +1</b><small>◈ ${fmt(cost)}${cs.lv >= 30 ? ' · 최대 레벨' : ''}</small></button>
         <span class="rs-note">경험 ${fmt(cs.exp)} / ${fmt(charExpNeed(cs.lv))}</span>
         <button class="btn-main ${isFeat ? 'jade' : 'alt'}" id="btnFeat"><b>${isFeat ? '대표 해제' : '대표로 세우기'}</b><small>정원에 세우기</small></button>`}
      </div>`;
  } else if (rosterTab === 'skill') {
    const keys = ['basic', 'skill', 'skill2', 'ult'].filter(k => def.kit[k]);
    panel = `<div class="rs-skills">${keys.map(k => {
      const sk = def.kit[k];
      const tag = k === 'basic' ? '기본 공격' : k === 'skill' ? (sk.cd ? `스킬 · 재사용 ${sk.cd}턴` : '스킬') : k === 'skill2' ? (sk.cd ? `보조 · 재사용 ${sk.cd}턴` : '보조') : '필살';
      const cost = isOnmyoji || sk.cost === 0 ? '도깨비불 0' : `도깨비불 ${sk.cost}`;
      const det = skillDetailLines(sk).join(' · ');
      return `<div class="rs-skill"><div class="rsk-ic"><img src="${sk.icon || skillIconFor(id, k, sk)}" alt=""></div>
        <div class="rsk-tx"><div class="rsk-top"><b>${esc(sk.name)}</b><span>${tag}</span><em>${cost}</em></div><p>${esc(sk.desc || det)}</p><small>${esc(det)}</small></div></div>`;
    }).join('')}</div>`;
  } else if (rosterTab === 'soul') {
    /* 6슬롯 원형 어혼 배치 */
    const cx = 196, cy = 196, R = 148, S = 76;
    const slots = [0, 1, 2, 3, 4, 5].map(i => {
      const ang = (-90 + i * 60) * Math.PI / 180;
      const x = cx + Math.cos(ang) * R - S / 2, y = cy + Math.sin(ang) * R - S / 2;
      const uid = cs.souls[i]; const inst = uid ? state.souls.find(s => s.uid === uid) : null;
      const sd = inst ? soulById(SOUL_LEGACY_MAP[inst.id] || inst.id) : null;
      if (!sd) return `<button class="ss-slot empty" data-soulslot="${i}" style="left:${x}px;top:${y}px"><i>${SOUL_SLOT_GLYPH[i]}</i><small>${i + 1}번</small><em>빈 슬롯</em></button>`;
      const lv = soulLv(inst);
      return `<button class="ss-slot filled r-${sd.rarity}" data-soulslot="${i}" style="left:${x}px;top:${y}px;--rc:${rarColor(sd.rarity)}">
        <i>${SOUL_SLOT_GLYPH[i]}</i><b>${esc(sd.name)}</b><small>+${lv} · ${soulSlotMainTxt(i, lv)}</small></button>`;
    }).join('');
    const sets = soulSetSummary(id).filter(s => s.count >= 2);
    panel = `<div class="ss-wrap">
      <div class="ss-circle-box">
        <div class="ss-circle-lines"></div>
        <div class="ss-portrait"><img src="${def.img}" alt="${esc(def.name)}"></div>
        ${slots}
      </div>
      <div class="ss-side">
        <div class="ss-set-list">${sets.length ? sets.map(s => `<div class="ss-set"><b class="r-${s.def.rarity}" style="--rc:${rarColor(s.def.rarity)}">${s.def.name} ×${s.count}</b>
          ${s.twoOn ? `<span class="ss-b two">2세트 · ${esc(s.def.two)}</span>` : ''}
          ${s.fourOn ? `<span class="ss-b four">4세트 · ${esc(s.def.four)}</span>` : ''}</div>`).join('') : '<div class="ss-empty-note">같은 어혼을 2개 모으면 2세트, 4개 모으면 4세트 효과가 발동한다.<br>빈 슬롯을 눌러 어혼을 장착해 보자.</div>'}</div>
        <div class="ss-tip">어혼 ${state.souls.length}개 보유 · 슬롯을 누르면 장착/교체/강화(+15)</div>
        <div class="ss-legend">${SOUL_SLOT_NAMES.map((n, i) => `<span><i>${SOUL_SLOT_GLYPH[i]}</i>${n}</span>`).join('')}</div>
      </div>
    </div>`;
  } else if (rosterTab === 'awaken') {
    const aw = !!state.awakened[id];
    panel = `<div class="aw-wrap">
      <div class="aw-art ${aw ? 'on' : ''}"><img src="${def.img}" alt=""></div>
      <div class="aw-info">
        <h4>${v15RoleBadge(def)} ${isOnmyoji ? '음양사 수행' : '각성 ' + (aw ? '완료' : '전')}</h4>
        <p>${isOnmyoji ? '음양사는 각성 대신 업적으로 스킬을 익힌다.' : '각성 재료를 모아 식신을 각성시키면 능력치가 크게 상승한다.'}</p>
        <div class="aw-mats"><span>각성 재료 · 화 8</span><span>수 8</span><span>풍 8</span><span>뇌 8</span></div>
        <button class="btn-main" id="btnAwaken" ${aw || isOnmyoji ? 'disabled' : ''}><b>${aw ? '각성 완료' : '각성하기'}</b><small>각성 던전 재료 · 곡옥 80</small></button>
        <small class="rs-note">${aw ? '각성된 모습은 각성 던전 · v1.5 외형 변화에서 확장됩니다.' : '각성 시 전투력이 소폭 상승합니다 (각성 던전 개방).'}</small>
      </div>
    </div>`;
  } else {
    const st2 = statWithSouls(id, cs.lv);
    const parts = [
      { n: '생명', v: st2.hp, s: st2.hp * 0.18 }, { n: '공격', v: st2.atk, s: st2.atk * 2.4 },
      { n: '방어', v: st2.def, s: st2.def * 1.6 }, { n: '속도', v: st2.spd, s: st2.spd * 2.2 }, { n: '치명타', v: (st2.crit * 100).toFixed(1) + '%', s: st2.crit * 100 * 9 }
    ];
    const max = Math.max(...parts.map(p => p.s));
    panel = `<div class="pw-wrap"><div class="rs-pow big"><span>전투력</span><b>${fmt(v14Power(id))}</b></div>
      <div class="pw-bars">${parts.map(p => `<div class="pw-row"><small>${p.n}</small><div class="pw-bar"><i style="width:${(p.s / max * 100).toFixed(1)}%"></i></div><b>${fmt(p.v)} <em>+${fmt(p.s)}</em></b></div>`).join('')}</div>
      <div class="pw-note">전투력 = 생명·공격·방어·속도·치명타에 스킬과 어혼을 합산한 값</div></div>`;
  }

  const soulMode = rosterTab === 'soul';
  return `<div class="rs-wrap v14 ${soulMode ? 'soul-mode' : ''}">
    <div class="rs-list">${list}</div>
    ${soulMode ? '' : `<div class="rs-art r-${def.rarity}" style="--rc:${rarColor(def.rarity)}">
      <img src="${def.img}" alt="${esc(def.name)}">
      <div class="rs-art-tag">${v15RoleBadge(def)}<b>${esc(def.name)}</b><small>Lv.${cs.lv}${isOnmyoji ? '' : ' · ' + def.role}</small></div>
    </div>`}
    <div class="rs-info">
      <div class="rs-head"><h3>${v15RoleBadge(def)}${esc(def.name)} ${starIcons(v14StarsOf(id))}<span class="rs-role">${isOnmyoji ? '' : ROLE_BADGE[def.role] + ' ' + def.role + ' · '}Lv.${cs.lv}</span></h3></div>
      ${tabs}
      <div class="rs-panel">${panel}</div>
    </div>
  </div>`;
}
function bindRoster() {
  $$('#panelBody [data-rs]').forEach(b => b.addEventListener('click', () => { SFX.click(); rosterSel = b.dataset.rs; renderPanel(); }));
  $$('#panelBody [data-rstab]').forEach(b => b.addEventListener('click', () => { SFX.click(); rosterTab = b.dataset.rstab; renderPanel(); }));
  const up = $('#btnLvUp');
  if (up) up.addEventListener('click', () => {
    const id = rosterSel, def = CHARS[id], cs = state.chars[id];
    const cost = Math.round(180 * Math.pow(cs.lv, 1.35));
    if (cs.lv >= 30) return;
    if (state.gold < cost) { SFX.err(); toast('금화가 부족해요! (필요 ' + fmt(cost) + ')'); return; }
    SFX.buff(); state.gold -= cost; cs.lv++;
    bigToast('레벨 업!', `${def.name} Lv.${cs.lv}`, 1200);
    updateRes(); save(); renderPanel();
  });
  const ft = $('#btnFeat');
  if (ft) ft.addEventListener('click', () => {
    SFX.click(); const id = rosterSel;
    if (!CHARS[id] || CHARS[id].role === '백귀술사') return;
    const i = state.featured.indexOf(id);
    if (i >= 0) { state.featured.splice(i, 1); toast(CHARS[id].name + ' — 대표 식신에서 내렸어요.'); }
    else {
      if (state.featured.length >= MAX_FEATURED) { SFX.err(); toast('대표 식신은 최대 ' + MAX_FEATURED + '명까지 세울 수 있어요.'); return; }
      state.featured.push(id); toast(CHARS[id].name + ' — 정원에 대표로 세웠어요!');
    }
    renderCast(); renderBubbles(); save(); renderPanel(); updateRes();
  });
  const aw = $('#btnAwaken');
  if (aw) aw.addEventListener('click', () => {
    const id = rosterSel;
    if (state.jade < 80) { SFX.err(); toast('곡옥이 부족해요! (각성 곡옥 80)'); return; }
    state.jade -= 80; state.awakened[id] = true; SFX.buff(); bigToast('각성!', CHARS[id].name + ' — 힘이 눈뜬다', 1400);
    updateRes(); save(); renderPanel();
  });
  $$('#panelBody [data-soulslot]').forEach(s => s.addEventListener('click', () => openSoulPicker(rosterSel, +s.dataset.soulslot)));
}

/* ---------- 어혼 장착/강화 모달 (6슬롯 + 강화 +15) ---------- */
function soulEnhanceCost(lv) { return Math.round(260 * Math.pow(lv + 1, 1.32)); }
openSoulPicker = function (charId, slot) {
  SFX.click();
  const cs = state.chars[charId]; const def = CHARS[charId];
  const eqUid = cs.souls[slot];
  const list = state.souls.filter(inst => {
    const owner = Object.keys(state.chars).find(cid => (state.chars[cid].souls || []).includes(inst.uid));
    return !owner || owner === charId;
  });
  const rows = list.map(inst => {
    const sd = soulById(inst.id); const lv = soulLv(inst); const isEq = inst.uid === eqUid;
    const cost = soulEnhanceCost(lv);
    return `<div class="soul-row r-${sd.rarity} ${isEq ? 'eq' : ''}" style="--rc:${rarColor(sd.rarity)}">
      <div class="sl-main"><b>${esc(sd.name)} <small>${sd.hanja}</small></b><span>+${lv} · ${soulSlotMainTxt(slot, lv)}</span>
      <small>${escapeHtml(sd.two)} · 4세트: ${escapeHtml(sd.four)}</small></div>
      <div class="sl-btns">
        <button class="q-btn claim" data-pick="${inst.uid}" ${isEq ? 'disabled' : ''}>${isEq ? '장착 중' : '장착'}</button>
        <button class="q-btn" data-enh="${inst.uid}" ${lv >= 15 || state.gold < cost ? 'disabled' : ''}>강화 +1 <small>◈${fmt(cost)}</small></button>
      </div>
    </div>`;
  }).join('');
  const html = `<div class="soul-pick-head">${slot + 1}번 슬롯 · ${SOUL_SLOT_NAMES[slot]} 주옵션 고정</div>
    <div class="soul-pick">${rows || '<div class="empty-note">보유한 어혼이 없어요. 어혼 던전에서 어혼을 얻어 보세요!</div>'}</div>
    <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;align-items:center">
      <span style="font-size:14px;color:var(--muted)">보유 금화 ◈ ${fmt(state.gold)}</span>
      ${eqUid ? '<button class="q-btn" id="soulUnequip">장착 해제</button>' : ''}
    </div>`;
  const modal = showModal('어혼 · ' + def.name, '어혼 장착 · 강화 (+15)', html, 'soul-modal');
  const rerender = () => { closeModal(modal); renderPanel(); openSoulPicker(charId, slot); };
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
    state.gold -= cost; inst.lv = lv + 1; SFX.coin(); save(); updateRes(); rerender(); toast('어혼 강화 +' + inst.lv);
  }));
  const un = $('#soulUnequip', modal);
  if (un) un.addEventListener('click', () => { cs.souls[slot] = null; SFX.click(); save(); closeModal(modal); renderPanel(); toast('어혼을 해제했습니다.'); });
};
function escapeHtml(s) { return esc(s); }

/* ---------- 3. 도감 (등급별 수집 · 완성 보상 · 전기 미리보기) ---------- */
let codexFilter = 'ALL', codexSel = 'sira';
window.__setCodex = (f, sel) => { if (f) codexFilter = f; if (sel) codexSel = sel; };
const CODEX_BIO = {
  sira: '달빛 아래 백귀를 거느리는 헤이안의 대음양사. 잃어버린 기억을 쫓아 달빛 서원을 다시 세웠다.',
  kagura: '우산과 명계의 나비를 부리는 소녀 음양사. 오라버니 히로마사를 찾아 이 마을에 머문다.',
  hiromasa: '파마의 화살로 어둠을 꿰뚫는 궁도 명수. 흑표와 함께 싸운다.',
  yukino: '눈보라를 부르는 눈의 정령. 차가운 얼음 아래 누구보다 따뜻한 마음을 품었다.',
  mio: '세 개의 꼬리로 사람을 홀리는 여우 요괴. 흩날리는 꽃잎처럼 아름답지만 위험하다.',
  zashiki: '사람들에게 행운을 가져다주는 동자 요괴. 그 행운 때문에 많은 고초를 겪었으나, 마침내 자신을 사랑해 주는 이를 만났다.',
  yama: '달의 토끼가 변한 명랑한 요괴. 신나는 토끼춤으로 아군의 사기를 북돋운다.',
  ubume: '아이를 지키는 어미 새 요괴. 깃털 우산 아래 세상에서 가장 날카로운 모정의 칼날을 숨겼다.',
  abaraki: '', akatsuki: '하늘을 향해 손을 뻗는 귀의 일족. 잃어버린 팔 대신 지옥의 손을 얻었다.',
  tenmaru: '거대한 검은 날개를 펼친 대천구. 폭풍을 부르는 깃털 한 장에 도성이 흔들린다.',
  oni: '장난을 좋아하는 붉은 도깨비. 몽둥이를 휘두르지만 마음 한구석은 여린 소심쟁이다.'
};
function renderCodex() {
  ensureV14State();
  const all = V14_ROSTER;
  const owned = all.filter(id => state.chars[id]).length;
  const pct = all.length ? owned / all.length * 100 : 0;
  const filters = ['ALL', 'SSR', 'SR', 'R', 'N'];
  let grid = '';
  /* v1.5: 음양사 3인은 등급 그룹과 분리해 '음양사' 섹션으로 (SSR 배지 금지) */
  const onmAll = all.filter(id => CHARS[id].role === '백귀술사');
  if (onmAll.length && codexFilter === 'ALL') {
    const haveO = onmAll.filter(id => state.chars[id]).length;
    grid += `<div class="cd-sec onm" style="--rc:#ffd98a">
      <div class="cd-sec-head"><b>음양사</b><i>${haveO} / ${onmAll.length}</i><div class="cd-reward"><span class="cd-lock">달빛 서원의 세 음양사</span></div></div>
      <div class="grid-chars v14">${onmAll.map(id => chCardHtml(id)).join('')}</div>
    </div>`;
  }
  const rarOrder = ['SSR', 'SR', 'R', 'N'].filter(r => codexFilter === 'ALL' || codexFilter === r);
  rarOrder.forEach(r => {
    const ids = all.filter(id => CHARS[id].rarity === r && CHARS[id].role !== '백귀술사');
    const have = ids.filter(id => state.chars[id]).length;
    const done = have === ids.length;
    const claimed = state.codexClaim[r];
    const rwJade = { SSR: 300, SR: 160, R: 80, N: 40 }[r];
    grid += `<div class="cd-sec r-${r}" style="--rc:${rarColor(r)}">
      <div class="cd-sec-head"><b>${r}</b><i>${have} / ${ids.length}</i><div class="cd-reward">완성 보상 ◆ ${rwJade}
        ${done ? (claimed ? '<span class="cd-claimed">수령 완료</span>' : `<button class="q-btn claim" data-cdclaim="${r}">수령</button>`) : `<span class="cd-lock">${ids.length - have}종 남음</span>`}</div></div>
      <div class="grid-chars v14">${ids.map(id => chCardHtml(id)).join('')}</div>
    </div>`;
  });
  const sd = CHARS[codexSel] ? codexSel : 'sira';
  const def = CHARS[sd], isOwned = !!state.chars[sd];
  const detail = `<div class="cd-detail v14" style="--rc:${rarColor(def.rarity)}">
    <div class="cd-d-art"><img src="${def.img}" alt=""></div>
    <div class="cd-d-tx">
      <div class="cd-d-top">${v15RoleBadge(def)}<b>${isOwned ? esc(def.name) : '???'}</b><span>${def.role === '백귀술사' ? '' : ROLE_BADGE[def.role] + ' ' + def.role}</span></div>
      <p class="cd-d-quote">${esc(isOwned ? '“' + def.quote + '”' : '아직 도담록에 기록되지 않은 존재다.')}</p>
      <p class="cd-d-bio">${esc(isOwned ? (CODEX_BIO[sd] || def.desc && def.desc[0] || '') : '소환 또는 여정에서 인연을 맺으면 전기가 기록된다.')}</p>
      <div class="cd-d-skills">${['basic', 'skill', 'skill2', 'ult'].filter(k => def.kit[k]).map(k => `<span>${esc(def.kit[k].name)}</span>`).join('')}</div>
    </div>
  </div>`;
  return `<div class="cd-top"><div class="cd-prog"><b>도감 수집 ${owned} / ${all.length}</b><div class="bar"><i style="width:${pct}%"></i></div><b>${Math.round(pct)}%</b></div>
    <div class="cd-filters">${filters.map(f => `<button class="cd-f ${codexFilter === f ? 'on' : ''}" data-cdf="${f}">${f === 'ALL' ? '전체' : f}</button>`).join('')}</div></div>
    <div class="cd-grid-wrap">${grid}</div>
    <div id="codexDetail" class="cd-detail-wrap">${detail}</div>`;
}
function bindCodex() {
  $$('#panelBody .ch-card').forEach(c => c.addEventListener('click', () => {
    SFX.click(); codexSel = c.dataset.cid; renderPanel();
  }));
  $$('#panelBody [data-cdf]').forEach(b => b.addEventListener('click', () => { SFX.click(); codexFilter = b.dataset.cdf; renderPanel(); }));
  $$('#panelBody [data-cdclaim]').forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.cdclaim; if (state.codexClaim[r]) return;
    const jade = { SSR: 300, SR: 160, R: 80, N: 40 }[r];
    state.codexClaim[r] = true; state.jade += jade; SFX.coin(); updateRes(); save();
    toast(`${r} 등급 도감 완성! 곡옥 +${jade}`); renderPanel();
  }));
}

/* 코드북 로드 시(초기 진입) 패널 다시 그리기 대비 */
window.V14UI = { V14_EX, renderExplore, renderRoster, bindRoster, renderCodex, bindCodex, openSoulPicker, v14Power, todaySoulIds };
