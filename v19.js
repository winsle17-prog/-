'use strict';
/* =====================================================================
   도담록 v1.9 — 일일 임무(任務) · 업적(成就) · 전투 자동/×1·×2·×3 배속 ·
                 타격감(화면 흔들림+히트스톱+금빛 파편 링) ·
                 설정(음량/음소거/화면 흔들림/세이브 JSON 백업·복원)
   ===================================================================== */
(function v19Boot() {
  if (window.V19) return;

  /* ---------------------------------------------------------------
     0. 상태 보장 · 날짜 키 · 구세이브 호환
     --------------------------------------------------------------- */
  function v19Today() {
    try { if (typeof todayStr === 'function') return todayStr(); } catch (e) { }
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  const DAILY_DEFS = [
    { id: 'explore', ic: '旅', name: '탐험 3회 승리', desc: '여정·각성 던전에서 3번 승리한다', need: 3, rw: { gold: 3000 } },
    { id: 'soul', ic: '魂', name: '어혼 던전 1회', desc: '어혼 던전을 1번 클리어한다', need: 1, rw: { sushi: 25 } },
    { id: 'breach', ic: '結', name: '결계 돌파 1회', desc: '결계 돌파에서 1번 승리한다', need: 1, rw: { darumaShards: 2 } },
    { id: 'enhance', ic: '强', name: '어혼 강화 1회', desc: '어혼을 1번 강화한다 (+1 이상)', need: 1, rw: { gold: 2500 } },
    { id: 'hyakki', ic: '豆', name: '백귀야행 1회', desc: '백귀야행 복콩 던지기를 1번 시작한다', need: 1, rw: { jade: 30 } },
    { id: 'summon', ic: '符', name: '식신 소환 1회', desc: '부적 또는 곡옥으로 식신을 1번 소환한다', need: 1, rw: { tickets: 1 } }
  ];
  const DAILY_BONUS = { jade: 100, tickets: 1 };   /* 전부 완료 시 일일 보너스 상자 */

  const ACH_DEFS = [
    { id: 'wins10', ic: '勝', name: '누적 전투 승리 10회', desc: '여정·던전을 통틀어 10번 승리한다', need: 10, rw: { jade: 100 }, title: 'ach_wins', titleName: '백귀 사냥꾼' },
    { id: 'awaken1', ic: '覺', name: '식신 각성 1회', desc: '각성 던전 재료로 식신 1명을 각성한다', need: 1, rw: { daruma: { red: 1 } } },
    { id: 'star4', ic: '★', name: '4성 승급 1회', desc: '하얀 달마로 식신을 4성으로 승급한다', need: 1, rw: { daruma: { white: 1 } } },
    { id: 'soul15', ic: '+15', name: '어혼 +15 달성', desc: '어혼 하나를 +15까지 강화한다', need: 1, rw: { daruma: { black: 1 } } },
    { id: 'codex5', ic: '録', name: '도감 5종 수집', desc: '식신 5종을 도감에 기록한다', need: 5, rw: { jade: 150 }, title: 'ach_codex', titleName: '달빛 기록자' }
  ];

  /* 업적 칭호를 프로필 칭호 목록(TITLES)에 영구 등록 */
  function v19RegisterTitles() {
    try {
      if (!Array.isArray(TITLES)) return;
      const add = (id, name, achId) => {
        if (TITLES.some(t => t.id === id)) return;
        TITLES.push({ id: id, name: name, need: function () { return !!(state && state.achievements && state.achievements.claimed && state.achievements.claimed[achId]); } });
      };
      ACH_DEFS.forEach(a => { if (a.title) add(a.title, a.titleName, a.id); });
    } catch (e) { console.warn('v19 titles', e); }
  }

  function v19EnsureState() {
    if (typeof state === 'undefined' || !state) return;
    try { if (window.V18 && V18.ensure) V18.ensure(); } catch (e) { }
    /* 설정: 음량 · 화면 흔들림 */
    if (!Number.isFinite(state.bgmVol)) state.bgmVol = 0.8; else state.bgmVol = clamp(state.bgmVol, 0, 1);
    if (!Number.isFinite(state.sfxVol)) state.sfxVol = 0.8; else state.sfxVol = clamp(state.sfxVol, 0, 1);
    state.shake = !!state.shake;
    state.sound = state.sound !== false;
    /* 일일 임무 — 날짜가 바뀌면 자정 기준으로 초기화 */
    const t = v19Today();
    let dm = state.dailyMissions;
    if (!dm || typeof dm !== 'object' || dm.day !== t) {
      dm = state.dailyMissions = { day: t, prog: {}, claimed: {}, bonus: false };
    }
    if (!dm.prog || typeof dm.prog !== 'object') dm.prog = {};
    if (!dm.claimed || typeof dm.claimed !== 'object') dm.claimed = {};
    DAILY_DEFS.forEach(d => {
      const v = dm.prog[d.id];
      dm.prog[d.id] = (Number.isFinite(v) && v > 0) ? Math.min(d.need, Math.floor(v)) : 0;
      dm.claimed[d.id] = !!dm.claimed[d.id];
    });
    dm.bonus = !!dm.bonus;
    /* 업적 */
    if (!state.achievements || typeof state.achievements !== 'object') state.achievements = { claimed: {} };
    if (!state.achievements.claimed || typeof state.achievements.claimed !== 'object') state.achievements.claimed = {};
    ACH_DEFS.forEach(a => { state.achievements.claimed[a.id] = !!state.achievements.claimed[a.id]; });
    v19RegisterTitles();
  }

  /* ---------------------------------------------------------------
     1. 오디오 — BGM / SFX 개별 음량 · 음소거(state.sound)
     --------------------------------------------------------------- */
  function v19Vol(kind) {
    if (!state || state.sound === false) return 0;
    const v = kind === 'bgm' ? state.bgmVol : state.sfxVol;
    return clamp(Number.isFinite(v) ? v : 0.8, 0, 1);
  }
  try {
    BGM.baseVol = function (name) {
      const raw = name === 'battle' ? 0.24 : name === 'boss' ? 0.26 : 0.26;
      return raw * v19Vol('bgm');
    };
    BGM.targetVol = function (name) {
      const base = this.baseVol(name);
      if (this.ducked) return Math.min(base, 0.09 * v19Vol('bgm'));
      return base;
    };
    BGM.applyVolume = function () {
      try {
        if (!this.unlocked || !state || state.sound === false || !this.cur) return;
        const a = this.tracks[this.cur]; if (a && !a.paused) this._fade(a, this.targetVol(this.cur), 160);
      } catch (e) { }
    };
  } catch (e) { console.warn('v19 bgm patch', e); }

  try {
    const _v19NoiseBurst = noiseBurst;
    noiseBurst = function (dur, o) {
      o = Object.assign({}, o || {});
      const k = v19Vol('sfx');
      o.vol = (o.vol == null ? 0.03 : o.vol) * k;
      if (!(o.vol > 0)) return;
      return _v19NoiseBurst(dur, o);
    };
    const _v19PlayVoice = playVoice;
    playVoice = function (src, o) {
      const k = v19Vol('sfx');
      if (!(k > 0)) return null;
      o = Object.assign({}, o || {});
      o.vol = (o.vol || 0.92) * k;
      return _v19PlayVoice(src, o);
    };
  } catch (e) { console.warn('v19 audio patch', e); }

  /* ---------------------------------------------------------------
     2. 일일 임무 · 업적 — 진행 · 수령 · 배지
     --------------------------------------------------------------- */
  function v19RwChips(rw) {
    const out = [];
    if (!rw) return '';
    if (rw.gold) out.push(`<span class="v19-chip gold">◈ 금화 +${fmt(rw.gold)}</span>`);
    if (rw.jade) out.push(`<span class="v19-chip jade">◆ 곡옥 +${fmt(rw.jade)}</span>`);
    if (rw.tickets) out.push(`<span class="v19-chip ticket">符 부적 +${rw.tickets}</span>`);
    if (rw.sushi) out.push(`<span class="v19-chip sushi">力 초밥 +${rw.sushi}</span>`);
    if (rw.darumaShards) out.push(`<span class="v19-chip shard">❖ 달마 조각 +${rw.darumaShards}</span>`);
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => out.push(`<span class="v19-chip dr-${k}">${k === 'red' ? '붉은' : k === 'white' ? '하얀' : '검은'} 달마 +${rw.daruma[k]}</span>`));
    return out.join('');
  }
  function v19RwText(rw) {
    const a = [];
    if (!rw) return '';
    if (rw.gold) a.push('금화 +' + fmt(rw.gold));
    if (rw.jade) a.push('곡옥 +' + fmt(rw.jade));
    if (rw.tickets) a.push('부적 +' + rw.tickets);
    if (rw.sushi) a.push('초밥 +' + rw.sushi);
    if (rw.darumaShards) a.push('달마 조각 +' + rw.darumaShards);
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => a.push((k === 'red' ? '붉은' : k === 'white' ? '하얀' : '검은') + ' 달마 +' + rw.daruma[k]));
    return a.join(' · ');
  }
  function v19Grant(rw) {
    if (!rw) return;
    if (rw.gold) state.gold += rw.gold;
    if (rw.jade) state.jade += rw.jade;
    if (rw.tickets) state.tickets += rw.tickets;
    if (rw.sushi) state.sushi = Math.min(state.sushiMax + 20, state.sushi + rw.sushi);
    if (rw.darumaShards) state.darumaShards = (state.darumaShards || 0) + rw.darumaShards;
    if (rw.daruma) Object.keys(rw.daruma).forEach(k => { state.daruma[k] = (state.daruma[k] || 0) + rw.daruma[k]; });
  }

  function v19AddDaily(id, n) {
    try {
      v19EnsureState();
      const def = DAILY_DEFS.find(d => d.id === id); if (!def) return;
      const dm = state.dailyMissions;
      const before = dm.prog[id] || 0;
      if (before >= def.need) return;
      dm.prog[id] = Math.min(def.need, before + (n || 1));
      window.__v19LastDailyAdd = { id: id, prog: dm.prog[id], need: def.need, day: dm.day, at: Date.now() };
      if (before < def.need && dm.prog[id] >= def.need) {
        try { toast('임무 완료! ' + def.name + ' — 임무 패널에서 보상을 받아요', 2200); } catch (e) { }
      }
      try { save(); } catch (e) { }
      try { updateDockBadges(); } catch (e) { }
      try { if (typeof panelTab !== 'undefined' && panelTab === 'quest' && !$('#panel').classList.contains('hidden')) renderPanel(); } catch (e) { }
    } catch (e) { console.warn('v19 daily add', e); }
  }
  function v19AllDailyDone() {
    const dm = state && state.dailyMissions; if (!dm) return false;
    return DAILY_DEFS.every(d => (dm.prog[d.id] || 0) >= d.need);
  }
  function v19ClaimDaily(id) {
    v19EnsureState();
    const def = DAILY_DEFS.find(d => d.id === id);
    if (!def) return { ok: false, reason: 'notfound' };
    const dm = state.dailyMissions;
    if (dm.claimed[id]) return { ok: false, reason: 'already' };
    if ((dm.prog[id] || 0) < def.need) { try { SFX.err(); } catch (e) { } return { ok: false, reason: 'progress' }; }
    dm.claimed[id] = true;
    v19Grant(def.rw);
    const info = { ok: true, kind: 'daily', id: id, name: def.name, rw: Object.assign({}, def.rw), day: dm.day, at: Date.now() };
    window.__v19LastMission = info;
    try { SFX.coin(); toast('일일 임무 보상 — ' + def.name + ' · ' + v19RwText(def.rw), 2300); } catch (e) { }
    try { updateRes(); saveNow(); } catch (e) { }
    v19RefreshAfterClaim();
    return info;
  }
  function v19ClaimBonus() {
    v19EnsureState();
    const dm = state.dailyMissions;
    if (dm.bonus) return { ok: false, reason: 'already' };
    if (!v19AllDailyDone()) { try { SFX.err(); toast('일일 임무 6개를 모두 완료해야 상자가 열려요.'); } catch (e) { } return { ok: false, reason: 'progress' }; }
    dm.bonus = true;
    v19Grant(DAILY_BONUS);
    const info = { ok: true, kind: 'bonus', name: '일일 보너스 상자', rw: Object.assign({}, DAILY_BONUS), day: dm.day, at: Date.now() };
    window.__v19LastMission = info;
    try { SFX.buff(); bigToast('일일 보너스 상자!', '곡옥 +100 · 신비한 부적 +1', 1700); toast('일일 보너스 상자 — 곡옥 +100 · 신비한 부적 +1', 2400); } catch (e) { }
    try { updateRes(); saveNow(); } catch (e) { }
    v19RefreshAfterClaim();
    return info;
  }

  function v19AchProg(id) {
    try {
      if (id === 'wins10') return Math.min(10, (state.stats && state.stats.wins) || 0);
      if (id === 'awaken1') return Object.keys(state.awakened || {}).some(k => !!state.awakened[k]) ? 1 : 0;
      if (id === 'star4') {
        return Object.keys(state.chars || {}).some(cid => {
          const def = CHARS[cid]; if (!def || def.role === '백귀술사') return false;
          const st = (window.V17 && V17.starOf) ? V17.starOf(cid) : 0;
          const base = (window.V17 && V17.baseStar) ? V17.baseStar(cid) : 0;
          return st >= 4 && base < 4;
        }) ? 1 : 0;
      }
      if (id === 'soul15') return (state.souls || []).some(s => { try { return soulLv(s) >= 15; } catch (e) { return (s.lv || 0) >= 15; } }) ? 1 : 0;
      if (id === 'codex5') return Object.keys(state.chars || {}).filter(cid => CHARS[cid] && CHARS[cid].role !== '백귀술사').length;
    } catch (e) { }
    return 0;
  }
  function v19ClaimAch(id) {
    v19EnsureState();
    const a = ACH_DEFS.find(x => x.id === id);
    if (!a) return { ok: false, reason: 'notfound' };
    const cl = state.achievements.claimed;
    if (cl[id]) return { ok: false, reason: 'already' };
    if (v19AchProg(id) < a.need) { try { SFX.err(); } catch (e) { } return { ok: false, reason: 'progress' }; }
    cl[id] = true;
    v19Grant(a.rw);
    const info = { ok: true, kind: 'achievement', id: id, name: a.name, rw: Object.assign({}, a.rw), title: a.title ? a.titleName : null, at: Date.now() };
    window.__v19LastMission = info;
    try {
      SFX.buff();
      bigToast('업적 달성!', a.name + ' — ' + v19RwText(a.rw) + (a.titleName ? ' · 칭호 「' + a.titleName + '」' : ''), 1900);
      toast('업적 보상 — ' + a.name + ' · ' + v19RwText(a.rw) + (a.titleName ? ' · 칭호 「' + a.titleName + '」 획득' : ''), 2600);
    } catch (e) { }
    try { updateRes(); saveNow(); } catch (e) { }
    v19RefreshAfterClaim();
    return info;
  }

  function v19Claimable() {
    v19EnsureState();
    const dm = state.dailyMissions;
    let n = 0;
    DAILY_DEFS.forEach(d => { if (!dm.claimed[d.id] && (dm.prog[d.id] || 0) >= d.need) n++; });
    if (!dm.bonus && v19AllDailyDone()) n++;
    ACH_DEFS.forEach(a => { if (!state.achievements.claimed[a.id] && v19AchProg(a.id) >= a.need) n++; });
    return n;
  }
  function v19ClaimableDaily() {
    v19EnsureState();
    const dm = state.dailyMissions;
    let n = 0;
    DAILY_DEFS.forEach(d => { if (!dm.claimed[d.id] && (dm.prog[d.id] || 0) >= d.need) n++; });
    if (!dm.bonus && v19AllDailyDone()) n++;
    return n;
  }
  function v19ClaimableAch() {
    v19EnsureState();
    return ACH_DEFS.filter(a => !state.achievements.claimed[a.id] && v19AchProg(a.id) >= a.need).length;
  }

  /* 빨간 점 배지 — 기존 의뢰(claimableMissions) + v1.9 일일 임무/업적/보너스 합산 */
  const _v19UpdateDockBadges = updateDockBadges;
  updateDockBadges = function () {
    _v19UpdateDockBadges();
    try {
      const b = $('#hdBadge'); if (!b) return;
      const tot = claimableMissions() + v19Claimable();
      b.textContent = tot;
      b.classList.toggle('on', tot > 0);
      const tab = document.querySelector('.hd-tab[data-tab="quest"]');
      if (tab) tab.classList.toggle('ready', tot > 0);
    } catch (e) { }
  };

  function v19RefreshAfterClaim() {
    try { updateDockBadges(); } catch (e) { }
    try {
      const panel = $('#panel');
      if (panel && !panel.classList.contains('hidden') && typeof panelTab !== 'undefined' && panelTab === 'quest') { renderPanel(); return; }
    } catch (e) { }
    try { updateRes(); } catch (e) { }
  }

  /* ---------------------------------------------------------------
     3. 임무 패널 (일일 임무 · 업적 · 의뢰)  — 독 탭 '임무'(data-tab=quest)
     --------------------------------------------------------------- */
  let v19MisTab = 'daily';
  function v19MissionsHtml() {
    v19EnsureState();
    const dm = state.dailyMissions;
    const total = DAILY_DEFS.length;
    const doneN = DAILY_DEFS.filter(d => (dm.prog[d.id] || 0) >= d.need).length;
    const claimDaily = v19ClaimableDaily();
    const claimAch = v19ClaimableAch();
    const achDone = ACH_DEFS.filter(a => state.achievements.claimed[a.id]).length;
    const tabs = `<div class="v19-mis-tabs">
      <button class="v19-mtab ${v19MisTab === 'daily' ? 'on' : ''}" data-v19mt="daily">일일 임무<i class="v19-tab-n">${doneN}/${total}</i>${claimDaily ? `<b class="v19-reddot">${claimDaily}</b>` : ''}</button>
      <button class="v19-mtab ${v19MisTab === 'ach' ? 'on' : ''}" data-v19mt="ach">업적<i class="v19-tab-n">${achDone}/${ACH_DEFS.length}</i>${claimAch ? `<b class="v19-reddot">${claimAch}</b>` : ''}</button>
      <button class="v19-mtab ${v19MisTab === 'quest' ? 'on' : ''}" data-v19mt="quest">의뢰</button>
    </div>`;
    let body = '';
    let note = '';
    if (v19MisTab === 'ach') {
      body = ACH_DEFS.map(a => {
        const prog = Math.min(a.need, v19AchProg(a.id));
        const claimed = !!state.achievements.claimed[a.id];
        const ready = !claimed && prog >= a.need;
        const pct = Math.round(prog / a.need * 100);
        return `<div class="v19-acard ${claimed ? 'done' : ''} ${ready ? 'ready' : ''}" data-v19arow="${a.id}">
          <div class="v19-mic ach">${a.ic}</div>
          <div class="v19-mtx">
            <b class="v19-mname">${esc(a.name)}${ready ? '<i class="v19-reddot sm"></i>' : ''}</b>
            <small class="v19-mdesc">${esc(a.desc)}</small>
            <div class="v19-mbar"><i style="width:${pct}%"></i></div>
            <span class="v19-mprog">${prog} / ${a.need}</span>
            <div class="v19-mrw">${v19RwChips(a.rw)}${a.titleName ? `<span class="v19-chip title">칭호 · ${esc(a.titleName)}</span>` : ''}</div>
          </div>
          <button class="v19-claim ${ready ? 'claim' : ''}" data-v19ach="${a.id}" ${ready ? '' : 'disabled'}>${claimed ? '수령 완료' : ready ? '수령' : '진행 중'}</button>
        </div>`;
      }).join('');
      note = '업적은 계정당 1회 영구 보상입니다 · 칭호는 내 프로필에서 바꿀 수 있어요.';
    } else if (v19MisTab === 'quest') {
      try { body = (typeof renderQuest === 'function') ? renderQuest() : ''; } catch (e) { body = ''; }
      note = '음양료·친구 의뢰는 매일 자정에 새로 시작됩니다.';
    } else {
      const rows = DAILY_DEFS.map(d => {
        const prog = Math.min(d.need, dm.prog[d.id] || 0);
        const claimed = !!dm.claimed[d.id];
        const ready = !claimed && prog >= d.need;
        const pct = Math.round(prog / d.need * 100);
        return `<div class="v19-mrow ${claimed ? 'done' : ''} ${ready ? 'ready' : ''}" data-v19row="${d.id}">
          <div class="v19-mic">${d.ic}</div>
          <div class="v19-mtx">
            <b class="v19-mname">${esc(d.name)}${ready ? '<i class="v19-reddot sm"></i>' : ''}</b>
            <small class="v19-mdesc">${esc(d.desc)}</small>
            <div class="v19-mbar"><i style="width:${pct}%"></i></div>
            <span class="v19-mprog">${prog} / ${d.need}</span>
          </div>
          <div class="v19-mrw">${v19RwChips(d.rw)}</div>
          <button class="v19-claim ${ready ? 'claim' : ''}" data-v19claim="${d.id}" ${ready ? '' : 'disabled'}>${claimed ? '수령 완료' : ready ? '수령' : '진행 중'}</button>
        </div>`;
      }).join('');
      const allDone = doneN >= total;
      const bonusReady = allDone && !dm.bonus;
      const bonus = `<div class="v19-bonus ${dm.bonus ? 'done' : ''} ${bonusReady ? 'ready' : ''}" id="v19Bonus">
        <div class="v19-bic">箱${bonusReady ? '<i class="v19-reddot sm"></i>' : ''}</div>
        <div class="v19-btx">
          <b>일일 보너스 상자 <em>${doneN} / ${total} 완료</em></b>
          <small>오늘의 일일 임무 6개를 모두 완료하면 열린다 — 곡옥 +100 · 신비한 부적 +1</small>
          <div class="v19-mrw">${v19RwChips(DAILY_BONUS)}</div>
        </div>
        <button class="v19-claim ${bonusReady ? 'claim' : ''}" id="v19BonusBtn" data-v19bonus="1" ${bonusReady ? '' : 'disabled'}>${dm.bonus ? '수령 완료' : bonusReady ? '상자 열기' : `${doneN}/${total}`}</button>
      </div>`;
      body = `<div class="v19-daily">${rows}${bonus}</div>`;
      note = `일일 임무는 매일 자정(00:00)에 초기화됩니다 · 오늘 ${esc(dm.day)} · ${doneN}/${total} 완료`;
    }
    return `<div class="v19-mis">
      <div class="v19-mis-head">
        <div class="v19-mis-seal">任</div>
        <div class="v19-mis-tt"><b>임무 · 任務</b><small>일일 임무 6종 → 일일 보너스 상자 · 업적 5종 → 영구 보상(달마·곡옥·칭호)</small></div>
        <div class="v19-mis-sum">
          <span>일일 <b>${doneN}/${total}</b></span><span>업적 <b>${achDone}/${ACH_DEFS.length}</b></span><span class="v19-mis-day">${esc(dm.day)}</span>
        </div>
      </div>
      ${tabs}
      <div class="v19-mis-body">${body}</div>
      <div class="v19-mis-note">${note}</div>
    </div>`;
  }
  function v19BindMissions() {
    const body = $('#panelBody'); if (!body) return;
    $$('[data-v19mt]', body).forEach(b => b.addEventListener('click', () => { try { SFX.click(); } catch (e) { } v19MisTab = b.dataset.v19mt; renderPanel(); }));
    $$('[data-v19claim]', body).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; v19ClaimDaily(b.dataset.v19claim); }));
    const bb = $('#v19BonusBtn', body);
    if (bb) bb.addEventListener('click', () => { if (bb.disabled) return; v19ClaimBonus(); });
    $$('[data-v19ach]', body).forEach(b => b.addEventListener('click', () => { if (b.disabled) return; v19ClaimAch(b.dataset.v19ach); }));
    if (v19MisTab === 'quest') { try { if (typeof bindQuest === 'function') bindQuest(); } catch (e) { } }
  }
  function v19OpenMissions(tab) {
    try { v19EnsureState(); } catch (e) { }
    if (tab) v19MisTab = tab;
    try { SFX.click(); } catch (e) { }
    try { if (typeof openPanel === 'function') openPanel('quest'); } catch (e) { }
  }

  const _v19RenderPanel = renderPanel;
  renderPanel = function () {
    try {
      if (typeof panelTab !== 'undefined' && panelTab === 'quest') {
        v19EnsureState();
        const body = $('#panelBody'), title = $('#panelTitle'), sub = $('#panelSub');
        if (title) title.textContent = '임무';
        if (sub) sub.textContent = '任務 · 일일 임무와 업적';
        if (body) { body.scrollTop = 0; body.innerHTML = v19MissionsHtml(); v19BindMissions(); }
        try { updateDockBadges(); } catch (e) { }
        return;
      }
    } catch (e) { console.warn('v19 panel', e); }
    _v19RenderPanel();
    try { updateDockBadges(); } catch (e) { }
  };

  /* ---------------------------------------------------------------
     4. 설정(設) — 음량 슬라이더 · 음소거 · 화면 흔들림 · JSON 백업/복원
     --------------------------------------------------------------- */
  function v19BackupJson() {
    const payload = {
      app: 'dodamrok', title: '도담록 · 달빛의 뜰', version: 19,
      exportedAt: new Date().toISOString(), user: currentUser || '',
      state: JSON.parse(JSON.stringify(state))
    };
    return JSON.stringify(payload, null, 2);
  }
  function v19Export() {
    const json = v19BackupJson();
    const uname = String(currentUser || 'user').replace(/[^\w가-힣-]/g, '_') || 'user';
    const name = 'dodamrok_save_' + uname + '_' + v19Today() + '.json';
    window.__v19LastExport = { name: name, bytes: json.length, at: Date.now(), json: json };
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); URL.revokeObjectURL(url); } catch (e) { } }, 800);
    } catch (e) { console.warn('v19 export', e); }
    try { SFX.coin(); toast('세이브 JSON을 내보냈습니다 — ' + name, 2400); } catch (e) { }
    return { ok: true, name: name, bytes: json.length };
  }
  function v19ImportJson(text) {
    try {
      const o = JSON.parse(text);
      const s = (o && typeof o === 'object' && o.state && typeof o.state === 'object') ? o.state : o;
      if (!s || typeof s !== 'object' || !s.chars || typeof s.chars !== 'object' || !s.name) {
        window.__v19LastImport = { ok: false, reason: 'invalid', at: Date.now() };
        try { SFX.err(); toast('도담록 세이브 JSON이 아니에요.'); } catch (e) { }
        return { ok: false, reason: 'invalid' };
      }
      if (typeof normalizeState === 'function') normalizeState(JSON.parse(JSON.stringify(s)), currentUser || s.name);
      v19EnsureState();
      try { saveNow(); } catch (e) { }
      try { updateRes(); } catch (e) { }
      try { renderCast(); renderBubbles(); } catch (e) { }
      try { if (typeof updatePan === 'function') updatePan(); } catch (e) { }
      const info = { ok: true, name: state.name, at: Date.now(), gold: state.gold, jade: state.jade, tickets: state.tickets, day: state.dailyMissions.day };
      window.__v19LastImport = info;
      try { SFX.buff(); toast('세이브를 복원했습니다 — ' + esc(state.name) + ' · 금화 ' + fmt(state.gold) + ' · 곡옥 ' + fmt(state.jade), 2600); } catch (e) { }
      return info;
    } catch (e) {
      window.__v19LastImport = { ok: false, reason: 'parse', err: String(e), at: Date.now() };
      try { SFX.err(); toast('JSON 파일을 읽을 수 없어요.'); } catch (_) { }
      return { ok: false, reason: 'parse' };
    }
  }
  function v19ImportFile(file) {
    if (!file) return Promise.resolve({ ok: false, reason: 'nofile' });
    return new Promise(resolve => {
      try {
        const reader = new FileReader();
        reader.onload = () => { const r = v19ImportJson(String(reader.result || '')); try { openSettings(); } catch (e) { } resolve(r); };
        reader.onerror = () => { window.__v19LastImport = { ok: false, reason: 'read', at: Date.now() }; resolve({ ok: false, reason: 'read' }); };
        reader.readAsText(file);
      } catch (e) { resolve({ ok: false, reason: 'read' }); }
    });
  }

  function v19SettingsHtml() {
    v19EnsureState();
    const bgmP = Math.round((state.bgmVol || 0) * 100);
    const sfxP = Math.round((state.sfxVol || 0) * 100);
    const skName = (typeof SKINS !== 'undefined' && SKINS[state.skin]) ? SKINS[state.skin].name : state.skin;
    const rm = v19Reduced();
    return `<div class="v19-set">
      <div class="st-row"><div class="grow">사운드 · 음소거<small>끄면 배경음·효과음·보이스가 모두 멈춥니다</small></div><button class="sw ${state.sound ? 'on' : ''}" id="swSound">${state.sound ? '소리 켜짐' : '음소거'}</button></div>
      <div class="st-row v19-volrow"><div class="grow">배경음(BGM) 음량<small>마을·전투 배경음악</small></div>
        <div class="v19-vol"><input type="range" id="v19Bgm" class="v19-range" min="0" max="100" step="5" value="${bgmP}" aria-label="배경음 음량" /><b id="v19BgmVal">${bgmP}%</b></div></div>
      <div class="st-row v19-volrow"><div class="grow">효과음(SFX) 음량<small>타격음·보이스·종이 소리</small></div>
        <div class="v19-vol"><input type="range" id="v19Sfx" class="v19-range" min="0" max="100" step="5" value="${sfxP}" aria-label="효과음 음량" /><b id="v19SfxVal">${sfxP}%</b></div></div>
      <div class="st-row"><div class="grow">화면 흔들림<small>치명타·고위력 스킬 명중 시 미세하게 흔들립니다${rm ? ' · 기기 reduced-motion 설정으로 자동 꺼짐' : ' · 기기 reduced-motion 설정 시 자동으로 꺼집니다'}</small></div><button class="sw ${state.shake ? 'on' : ''}" id="swShake">${state.shake ? 'ON' : 'OFF'}</button></div>
      <div class="st-row"><div class="grow">마을 풍경<small>현재: ${esc(skName)} · 내 프로필에서 전환</small></div><button class="sw" id="swSkin">변경</button></div>
      <div class="st-row"><div class="grow">세이브 백업<small>현재 진행도를 JSON 파일로 내보냅니다 (기기 옮기기·복구용)</small></div><button class="sw v19-exp" id="v19Export">JSON 내보내기</button></div>
      <div class="st-row"><div class="grow">세이브 복원<small>내보낸 JSON 파일을 불러와 진행도를 되돌립니다 · 지금 기록을 덮어씁니다</small></div><button class="sw" id="v19Import">JSON 불러오기</button><input type="file" id="v19ImportFile" accept=".json,application/json" hidden /></div>
      <div class="st-row"><div class="grow">저장<small>진행 상황은 이 기기의 계정(${esc(currentUser || '')})에 자동 저장됩니다</small></div><button class="sw" id="swSave">지금 저장</button></div>
      <div class="st-row"><div class="grow">계정 · 자동 로그인<small>이 기기에서는 다음 접속 때 「${esc(currentUser || '')}」(으)로 바로 입장합니다 · 로그아웃하면 자동 로그인이 풀리고 입장 화면으로 돌아갑니다</small></div><button class="st-danger" id="swLogout">로그아웃</button></div>
      <div class="st-row"><div class="grow">게임 정보<small>도담록 · 오리지널 IP · 등급 N · R · SR · SSR</small></div><span style="font-size:14px;color:var(--muted)">v1.9</span></div>
      <div class="st-row" style="border:none"><div class="grow">처음부터<small>이 계정의 진행도를 지우고 새로 시작합니다</small></div><button class="st-danger" id="swReset">초기화</button></div>
    </div>`;
  }

  openSettings = function () {
    v19EnsureState();
    const b = $('#setBody'); if (!b) return;
    b.innerHTML = v19SettingsHtml();
    openOverlay('setModal');
    $('#swSound').addEventListener('click', () => {
      state.sound = !state.sound; updateRes(); save();
      if (state.sound) { try { BGM.unlock(); BGM.resume(); SFX.click(); } catch (e) { } } else { try { BGM.pauseAll(); stopVoices(); } catch (e) { } }
      openSettings();
      try { toast(state.sound ? '소리 켜짐 — 음소거 해제' : '음소거 — 모든 소리를 끕니다', 1500); } catch (e) { }
    });
    const bgm = $('#v19Bgm'), sfx = $('#v19Sfx');
    if (bgm) {
      bgm.addEventListener('input', () => {
        state.bgmVol = clamp((+bgm.value || 0) / 100, 0, 1);
        const l = $('#v19BgmVal'); if (l) l.textContent = Math.round(state.bgmVol * 100) + '%';
        try { BGM.applyVolume(); } catch (e) { }
        save();
      });
      bgm.addEventListener('change', () => { try { BGM.applyVolume(); } catch (e) { } save(); try { SFX.click(); } catch (e) { } });
    }
    if (sfx) {
      sfx.addEventListener('input', () => {
        state.sfxVol = clamp((+sfx.value || 0) / 100, 0, 1);
        const l = $('#v19SfxVal'); if (l) l.textContent = Math.round(state.sfxVol * 100) + '%';
        save();
      });
      sfx.addEventListener('change', () => {
        save();
        try { noiseBurst(0.12, { vol: 0.06, type: 'bandpass', freq: 1400, q: 0.7, freqTo: 500 }); } catch (e) { }
        try { SFX.click(); } catch (e) { }
      });
    }
    $('#swShake').addEventListener('click', () => {
      state.shake = !state.shake; vib(10); save();
      try { toast(state.shake ? '화면 흔들림 켜짐' : '화면 흔들림 꺼짐', 1400); } catch (e) { }
      openSettings();
    });
    $('#swSkin').addEventListener('click', () => { try { SFX.click(); } catch (e) { } closeOverlay('setModal'); openProfile('scenery'); });
    $('#swSave').addEventListener('click', () => { saveNow(); try { SFX.coin(); toast('저장되었습니다.'); } catch (e) { } });
    const ex = $('#v19Export'); if (ex) ex.addEventListener('click', () => { v19Export(); });
    const im = $('#v19Import'), imf = $('#v19ImportFile');
    if (im && imf) {
      im.addEventListener('click', () => { try { SFX.click(); } catch (e) { } try { imf.value = ''; imf.click(); } catch (e) { } });
      imf.addEventListener('change', () => { const f = imf.files && imf.files[0]; if (f) v19ImportFile(f); });
    }
    const swLogout = $('#swLogout');
    if (swLogout) swLogout.addEventListener('click', () => { try { SFX.click(); } catch (e) { } closeOverlay('setModal'); logoutToTitle(); });
    let armed = false;
    const rs = $('#swReset');
    if (rs) rs.addEventListener('click', () => {
      if (!armed) { armed = true; rs.textContent = '정말 초기화?'; return; }
      try { if (currentUser) { localStorage.removeItem(acctKey(currentUser)); localStorage.removeItem(legacyAcctKey(currentUser)); } localStorage.removeItem('moon_garden_save_v2'); localStorage.removeItem('moon_garden_save_v1'); } catch (e) { }
      location.reload();
    });
  };

  /* ---------------------------------------------------------------
     5. 전투 — 자동 AI 스킬 시전 점검(도깨비불 부족 시 평타) · 타격감
     --------------------------------------------------------------- */
  const V19_AI_LOG = [];
  const _v19AllyAI = allyAI;
  allyAI = function (u) {
    let sk = null;
    try { sk = _v19AllyAI(u); } catch (e) { sk = null; }
    let fallback = false;
    try {
      if (!sk || (typeof skillBlocked === 'function' && skillBlocked(u, sk))) { sk = u.kit.basic; fallback = true; }
    } catch (e) { fallback = true; sk = u.kit.basic; }
    try {
      const key = sk === u.kit.basic ? 'basic' : sk === u.kit.skill ? 'skill' : sk === u.kit.skill2 ? 'skill2' : 'ult';
      const rec = { charId: u.charId, key: key, name: sk.name, cost: sk.cost || 0, dokko: (typeof B !== 'undefined' && B) ? B.dokko : 0, fallback: fallback, auto: !!(typeof B !== 'undefined' && B && B.auto), at: Date.now() };
      window.__v19LastAI = rec; V19_AI_LOG.push(rec); if (V19_AI_LOG.length > 80) V19_AI_LOG.shift();
    } catch (e) { }
    return sk;
  };

  const V19_HITFX = { rings: 0, crits: 0, shakes: 0, hitstops: 0, big: 0, last: null };
  function v19Reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function v19PlanHit(calc, skInfo) {
    const crit = !!(calc && calc.crit);
    const kind = skInfo ? skInfo.kind : 'dmg';
    const cost = skInfo ? (skInfo.cost || 0) : 0;
    const mult = skInfo ? (skInfo.mult || 1) : 1;
    const isUlt = !!(skInfo && skInfo.isUlt);
    const dmg = kind === 'dmg';
    const highPower = dmg && (isUlt || cost >= 3 || mult >= 1.7);
    const big = dmg && (crit || highPower);
    if (!big) return { big: false, crit: crit, highPower: highPower, ring: false, shake: false, hitstop: 0 };
    const red = v19Reduced();
    return {
      big: true, crit: crit, highPower: highPower,
      ring: !red, shake: !red && !!(state && state.shake),
      hitstop: red ? 0 : (crit ? 42 : 30)
    };
  }
  const _v19CalcDamage = calcDamage;
  calcDamage = function (u, t, sk) {
    const res = _v19CalcDamage(u, t, sk);
    try { window.__v19LastCalc = { u: u, t: t, crit: !!res.crit, dmg: res.dmg, at: Date.now() }; } catch (e) { }
    return res;
  };
  function v19SpawnHitFx(u, t, sk, plan) {
    if (!B || !t) return;
    try {
      const p = (t.el ? unitPos(t) : null) || { x: 640, y: 360 };
      const fx = $('#btFx');
      if (plan.ring && fx) {
        const ring = document.createElement('div');
        ring.className = 'v19-hitring' + (plan.crit ? ' crit' : '');
        ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px';
        const n = plan.crit ? 12 : 9;
        let inner = '<span class="v19-hring"></span><span class="v19-hflash"></span>';
        for (let i = 0; i < n; i++) inner += `<i class="v19-shard" style="--a:${(360 / n * i).toFixed(0)}deg;--d:${(i % 2 ? 0.86 : 1.14)}"></i>`;
        ring.innerHTML = inner;
        fx.appendChild(ring);
        setTimeout(() => { try { ring.remove(); } catch (e) { } }, plan.crit ? 760 : 600);
        V19_HITFX.rings++; if (plan.crit) V19_HITFX.crits++;
      }
      if (plan.shake) { try { shakeStage(); } catch (e) { } V19_HITFX.shakes++; }
      try { noiseBurst(0.09, { vol: plan.crit ? 0.085 : 0.06, type: 'bandpass', freq: plan.crit ? 2400 : 1800, q: 0.8, freqTo: 600 }); } catch (e) { }
      V19_HITFX.big++;
      V19_HITFX.last = { crit: !!plan.crit, ring: !!plan.ring, shake: !!plan.shake, hitstop: plan.hitstop, at: Date.now() };
      window.__v19LastHit = V19_HITFX.last;
    } catch (e) { console.warn('v19 hit fx', e); }
  }
  const _v19ResolveHit = resolveHit;
  resolveHit = async function (u, t, sk, style, isUlt, isAlly) {
    window.__v19LastCalc = null;
    const pr = _v19ResolveHit(u, t, sk, style, isUlt, isAlly);
    try {
      const calc = window.__v19LastCalc;
      const plan = v19PlanHit(calc, sk ? { kind: sk.kind, cost: sk.cost || 0, mult: sk.mult || 1, isUlt: !!isUlt } : null);
      if (plan.big) {
        if (plan.hitstop > 0) {
          V19_HITFX.hitstops++;
          const sp = (typeof SPEED === 'function') ? Math.max(1, SPEED()) : 1;
          await new Promise(r => setTimeout(r, plan.hitstop / sp));
        }
        v19SpawnHitFx(u, t, sk, plan);
      }
    } catch (e) { console.warn('v19 resolve wrap', e); }
    return pr;
  };

  /* ---------------------------------------------------------------
     6. 진행 훅 — 전투 승리 · 소환 · 어혼 강화 · 백귀야행
     --------------------------------------------------------------- */
  const _v19EndBattle = endBattle;
  endBattle = function (outcome) {
    let kind = 'story', st = (typeof B !== 'undefined' && B) ? B.st : null;
    try { kind = (window.V17 && V17.stageKind) ? V17.stageKind(st) : 'story'; } catch (e) { }
    const r = _v19EndBattle(outcome);
    if (outcome === 'win' && st) {
      try {
        if (kind === 'soul') v19AddDaily('soul', 1);
        else if (kind === 'breach') v19AddDaily('breach', 1);
        else v19AddDaily('explore', 1);   /* 메인 스토리 · 각성 던전 = 탐험 */
      } catch (e) { console.warn('v19 endBattle', e); }
    }
    return r;
  };

  const _v19DoSummon = doSummon;
  doSummon = function (count) {
    const r = _v19DoSummon(count);
    try { v19AddDaily('summon', 1); } catch (e) { }
    return r;
  };

  /* 어혼 강화: [data-enh] 클릭(캡처) 시 강화 전 레벨을 적어 두고, 같은 클릭의 결과를 이어서 확인 */
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      try {
        const b = e.target && e.target.closest ? e.target.closest('[data-enh]') : null;
        if (!b || b.disabled) return;
        const uid = b.dataset.enh;
        const inst = state && state.souls ? state.souls.find(s => s.uid === uid) : null;
        if (!inst) return;
        const lvOf = (s) => { try { return soulLv(s); } catch (err) { return s.lv || 0; } };
        const before = lvOf(inst);
        setTimeout(() => {
          try {
            const cur = state.souls.find(s => s.uid === uid);
            if (cur && lvOf(cur) > before) v19AddDaily('enhance', 1);
          } catch (err) { }
        }, 0);
      } catch (err) { }
    }, true);
  }

  /* 백귀야행: 라운드 시작(on 전환)을 감지해 1회로 센다 */
  let v19HkWasOn = false;
  setInterval(() => {
    try {
      if (!window.V17 || !V17.hyakki) return;
      const on = !!V17.hyakki.state().on;
      if (on && !v19HkWasOn) v19AddDaily('hyakki', 1);
      v19HkWasOn = on;
    } catch (e) { }
  }, 220);

  /* 자정이 지나면 일일 임무 자동 초기화 (1분마다 날짜 확인) */
  setInterval(() => {
    try {
      if (typeof state === 'undefined' || !state) return;
      const t = v19Today();
      if (state.dailyMissions && state.dailyMissions.day !== t) { v19EnsureState(); updateRes(); }
    } catch (e) { }
  }, 60000);

  /* ---------------------------------------------------------------
     7. 초기화 · 공개 API
     --------------------------------------------------------------- */
  try {
    const _v19NormalizeState = normalizeState;
    normalizeState = function (s, fallbackName) {
      const r = _v19NormalizeState(s, fallbackName);
      try { v19EnsureState(); } catch (e) { }
      return r;
    };
    const _v19LoadState = loadState;
    loadState = function (id) {
      const r = _v19LoadState(id);
      try { v19EnsureState(); } catch (e) { }
      return r;
    };
  } catch (e) { console.warn('v19 state hook', e); }
  try { v19EnsureState(); } catch (e) { }
  /* app.js init()이 v19.js보다 먼저 실행되므로, 업적 칭호 등록 후 프로필 칭호 표시를 한 번 새로고침 */
  try { if (typeof state !== 'undefined' && state) updateRes(); } catch (e) { }

  window.V19 = {
    ensure: v19EnsureState,
    daily: {
      defs: DAILY_DEFS, bonus: DAILY_BONUS,
      add: v19AddDaily, claim: v19ClaimDaily, claimBonus: v19ClaimBonus,
      check: v19EnsureState, allDone: v19AllDailyDone,
      claimable: v19ClaimableDaily,
      state: function () { v19EnsureState(); return JSON.parse(JSON.stringify(state.dailyMissions)); }
    },
    ach: {
      defs: ACH_DEFS, prog: v19AchProg, claim: v19ClaimAch, claimable: v19ClaimableAch,
      state: function () { v19EnsureState(); return JSON.parse(JSON.stringify(state.achievements)); }
    },
    missions: {
      open: v19OpenMissions, html: v19MissionsHtml,
      tab: function (t) { if (t) v19MisTab = t; return v19MisTab; },
      count: v19Claimable, grant: v19Grant, rwText: v19RwText
    },
    audio: {
      vol: v19Vol,
      setBgm: function (v) { state.bgmVol = clamp(+v, 0, 1); try { BGM.applyVolume(); } catch (e) { } save(); return state.bgmVol; },
      setSfx: function (v) { state.sfxVol = clamp(+v, 0, 1); save(); return state.sfxVol; },
      muted: function () { return !state.sound; }
    },
    backup: {
      exportJson: v19BackupJson, export: v19Export, importJson: v19ImportJson, importFile: v19ImportFile
    },
    hit: {
      plan: v19PlanHit, reduced: v19Reduced,
      stats: function () { return Object.assign({}, V19_HITFX); },
      reset: function () { V19_HITFX.rings = 0; V19_HITFX.crits = 0; V19_HITFX.shakes = 0; V19_HITFX.hitstops = 0; V19_HITFX.big = 0; V19_HITFX.last = null; }
    },
    ai: { log: function () { return V19_AI_LOG.slice(); }, last: function () { return window.__v19LastAI || null; } },
    settingsHtml: v19SettingsHtml
  };
})();
