'use strict';
/* =====================================================================
   도담록 v2.4 · engine/pres/stage.js — 최소 실행 화면 DOM 렌더러
   원작 음양사 전투 UI 구성:
     우측 세로 턴 오더(게이지) · 하단 도깨비불 8칸 · 우하단 원형 스킬 메달 ·
     적 HP 숫자 · 스킬명 판 · 조준 마커(선택한 스킬의 대상 표시)
   결과 계산은 하지 않는다(core 이벤트·스냅샷만 소비).
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.pres = D.pres || {};

  const STATUS_GLYPH = { atkUp: '攻▲', defUp: '守▲', spdUp: '速▲', shield: '盾', taunt: '挑', atkDown: '攻▼', defDown: '守▼', weak: '弱', poison: '毒', freeze: '氷', stun: '眩', silence: '黙', angerFlame: '炎' };
  const STATUS_CLASS = { atkUp: 'good', defUp: 'good', spdUp: 'good', shield: 'good', taunt: 'good', atkDown: 'bad', defDown: 'bad', weak: 'bad', poison: 'bad', freeze: 'cc', stun: 'cc', silence: 'cc', angerFlame: 'mark' };
  const RARITY_CLASS = { N: 'r-n', R: 'r-r', SR: 'r-sr', SSR: 'r-ssr', SP: 'r-sp' };

  function emblemFor(sk) {
    if (!sk) return '符';
    if (sk.slot === 'basic') return '符';
    const ops = (sk.effects || []).map(e => e.op);
    if (ops.indexOf('gainOnibi') >= 0 && sk.kind === 'special') return '焰';
    if (ops.indexOf('pushGauge') >= 0) return '舞';
    if (sk.kind === 'debuff') return '封';
    if (sk.kind === 'buff') return '祝';
    if (sk.kind === 'shield') return '盾';
    if (sk.kind === 'heal') return '癒';
    if (sk.kind === 'damage') return (sk.hits || 1) > 1 ? '嵐' : ((sk.tags || []).indexOf('nuke') >= 0 ? '獄' : '斬');
    return '技';
  }

  function createStage(refs, hooks) {
    hooks = hooks || {};
    const $ = id => document.getElementById(id);
    const el = {
      stage: $('mvpStage'), units: $('mvpUnits'), fx: $('mvpFx'), dim: $('mvpDim'), flash: $('mvpFlash'),
      cutin: $('mvpCutin'), banner: $('mvpBanner'), tbRail: $('mvpTbRail'), tbFoot: $('mvpTbFoot'), onibi: $('mvpOnibiSlots'),
      onibiCount: $('mvpOnibiCount'), onibiCharge: $('mvpOnibiCharge'), onibiNote: $('mvpOnibiNote'),
      skills: $('mvpSkills'), skillInfo: $('mvpSkillInfo'), log: $('mvpLog'), stageName: $('mvpStageName'),
      turnHint: $('mvpTurnHint'), stageHint: $('mvpStageHint'), namePlate: $('mvpNamePlate'),
      result: $('mvpResult'), resultCard: $('mvpResultCard'),
    };
    const counters = { popups: 0, fxs: 0, hitstops: 0, dims: 0, cutins: 0, banners: 0, nameplates: 0 };
    const unitEls = {};
    let lang = 'ko';

    /* 무대 위 좌표(1280×720) — 아군 좌측 5열(x 46..) · 적군 우측(x 600.., 우측 턴바 90px 비켜) · 하단 HUD 122px 위 */
    function slotPos(u) {
      if (u.side === 'ally') return { x: 28 + u.slot * 98, bottom: 148 + (u.slot % 2) * 22, h: 222 };
      return { x: 574 + u.slot * 128, bottom: 150 + (u.slot % 2) * 20, h: u.boss ? 258 : 206 };
    }

    function nameOf(u, lg) { lg = lg || lang; return (u.name && typeof u.name === 'object') ? (u.name[lg] || u.name.ko) : (u.name || ''); }

    function buildUnits(sim, lg) {
      lang = lg || lang;
      el.units.innerHTML = '';
      Object.keys(unitEls).forEach(k => delete unitEls[k]);
      sim.order.forEach(uid => {
        const u = sim.units[uid];
        const p = slotPos(u);
        const d = document.createElement('div');
        d.className = 'mu ' + u.side + (u.boss ? ' boss' : '') + ' ' + (RARITY_CLASS[u.rarity] || '');
        d.dataset.uid = uid; d.dataset.side = u.side;
        d.style.left = p.x + 'px'; d.style.bottom = p.bottom + 'px'; d.style.width = '140px'; d.style.height = p.h + 'px';
        if (u.side === 'ally' && p.x < 140) d.classList.add('edge-left');
        if (u.side === 'enemy' && p.x > 900) d.classList.add('edge-right');
        d.innerHTML =
          '<span class="mu-armedbadge">✦ 스킬 선택</span>' +
          '<div class="mu-plate"><span class="mu-rar">' + (u.side === 'ally' ? (u.rarity || '') : (u.boss ? '魁' : '妖')) + '</span><b class="mu-nm">' + nameOf(u, lang) + '</b>' + (u.awakened ? '<i class="mu-aw">覺</i>' : '') + '</div>' +
          '<div class="mu-artwrap"><img class="mu-art" src="' + (u.art || '') + '" alt="" draggable="false"><span class="mu-aura"></span><span class="mu-actring"></span></div>' +
          '<div class="mu-bars">' +
          '  <div class="mu-hp"><i></i><span class="mu-shieldbar"></span></div>' +
          '  <div class="mu-hptxt">0 / 0</div>' +
          '  <div class="mu-gauge"><i></i><em>0%</em></div>' +
          '  <div class="mu-spd">速 ' + Math.round(u.spd) + '</div>' +
          '</div>' +
          '<div class="mu-status"></div>' +
          '<div class="mu-pops"></div>' +
          '<div class="mu-targetring"></div>';
        d.addEventListener('click', (e) => { e.stopPropagation(); if (hooks.onUnitClick) hooks.onUnitClick(uid); });
        el.units.appendChild(d);
        unitEls[uid] = d;
      });
    }

    function renderUnits(snap, lg) {
      if (lg) lang = lg;
      (snap.units || []).forEach(u => {
        const d = unitEls[u.uid]; if (!d) return;
        d.querySelector('.mu-nm').textContent = nameOf(u, lang);
        const pct = Math.max(0, Math.min(100, u.hp / u.maxHp * 100));
        d.querySelector('.mu-hp i').style.width = pct + '%';
        const sb = d.querySelector('.mu-shieldbar');
        sb.style.width = (u.shield > 0 ? Math.min(100, u.shield / u.maxHp * 100) : 0) + '%';
        d.querySelector('.mu-hptxt').textContent = Math.round(u.hp) + ' / ' + u.maxHp + (u.shield > 0 ? ' · 盾' + Math.round(u.shield) : '');
        const g = Math.max(0, Math.min(100, u.gauge));
        d.querySelector('.mu-gauge i').style.width = g.toFixed(1) + '%';
        d.querySelector('.mu-gauge em').textContent = Math.round(g) + '%';
        const spdEl = d.querySelector('.mu-spd'); if (spdEl) spdEl.textContent = '速 ' + Math.round(u.effectiveSpd || 0) + ' · ' + Math.round(g) + '%';
        const stBox = d.querySelector('.mu-status');
        const chips = (u.statuses || []).filter(s => s.statusId !== 'shield').map(s => {
          const g2 = STATUS_GLYPH[s.statusId] || s.statusId.slice(0, 1);
          const t = s.turns > 0 ? '<i>' + s.turns + '</i>' : (s.stacks > 1 ? '<i>×' + s.stacks + '</i>' : '');
          return '<span class="st ' + (STATUS_CLASS[s.statusId] || '') + '" data-st="' + s.statusId + '">' + g2 + t + '</span>';
        });
        if (u.shield > 0) chips.push('<span class="st good" data-st="shield">盾</span>');
        stBox.innerHTML = chips.join('');
        d.classList.toggle('dead', !u.alive);
        d.classList.toggle('acting', snap.active === u.uid);
        d.classList.toggle('shielded', (u.shield || 0) > 0);
        d.classList.toggle('low', u.alive && pct < 30);
      });
      Object.keys(unitEls).forEach(uid => unitEls[uid].classList.toggle('acting', snap.active === uid));
    }

    /* 우측 세로 턴 오더: 게이지 0%(위) → 100%(아래, 행동 지점) */
    function renderTurnbar(snap) {
      if (!el.tbRail) return;
      const seen = {};
      (snap.units || []).filter(u => u.alive).forEach(u => {
        seen[u.uid] = 1;
        let t = el.tbRail.querySelector('.tb-token[data-uid="' + u.uid + '"]');
        if (!t) {
          t = document.createElement('div');
          t.className = 'tb-token ' + u.side; t.dataset.uid = u.uid;
          t.innerHTML = '<img src="' + (u.art || '') + '" alt=""><b></b><small></small>';
          el.tbRail.appendChild(t);
        }
        t.querySelector('img').src = u.art || '';
        t.querySelector('b').textContent = nameOf(u, lang).slice(0, 4);
        t.querySelector('small').textContent = '速' + Math.round(u.effectiveSpd || 0);
        const g = Math.max(0, Math.min(100, u.gauge || 0));
        t.style.top = g.toFixed(1) + '%';
        t.classList.toggle('ready', g >= 99.5);
        t.classList.toggle('active', snap.active === u.uid);
        t.classList.toggle('boss', !!u.boss);
        t.dataset.gauge = g.toFixed(1);
        t.title = nameOf(u, lang) + ' · 게이지 ' + g.toFixed(1) + '% · 속도 ' + Math.round(u.effectiveSpd || 0);
      });
      Array.from(el.tbRail.querySelectorAll('.tb-token')).forEach(t => { if (!seen[t.dataset.uid]) t.remove(); });
      if (el.tbFoot) {
        const act = snap.units.filter(u => u.alive).sort((a, b) => (b.gauge || 0) - (a.gauge || 0))[0];
        el.tbFoot.textContent = act ? ('다음 ' + nameOf(act, lang).slice(0, 4)) : '—';
      }
    }

    function renderOnibi(simOrSnap, rules, lg) {
      const snap = simOrSnap.units ? simOrSnap : { onibi: simOrSnap.onibi, onibiCharge: simOrSnap.onibiCharge, onibiProgress: simOrSnap.onibiProgress };
      const max = (rules && rules.onibi && rules.onibi.max) || 8;
      const n = snap.onibi != null ? snap.onibi : 0;
      let html = '';
      for (let i = 0; i < max; i++) html += '<span class="ob-slot' + (i < n ? ' on' : '') + '" data-i="' + i + '"></span>';
      el.onibi.innerHTML = html;
      el.onibiCount.textContent = n + ' / ' + max;
      const prog = snap.onibiProgress != null ? snap.onibiProgress : ((snap.onibiCharge || 0) / ((rules && rules.onibi && rules.onibi.chargeMax) || 5));
      el.onibiCharge.style.width = Math.max(0, Math.min(100, prog * 100)).toFixed(1) + '%';
      if (rules && rules.onibi) el.onibiNote.textContent = (lg === 'ja' ? '味方 ' + rules.onibi.chargeMax + '行動ごとに +' + rules.onibi.gainOnFull : '아군 ' + rules.onibi.chargeMax + '행동마다 +' + rules.onibi.gainOnFull) + ' · ' + (snap.onibiCharge != null ? snap.onibiCharge + '/' + rules.onibi.chargeMax : '');
    }

    /* 원형 스킬 메달 (우하단)
       items: [{skill, usable, cd, lockReason}] · opts: {active, selectedId, onPick, hintText} */
    function renderSkills(items, opts) {
      opts = opts || {};
      lang = opts.lang || lang;
      if (!el.skills) return;
      if (!items || !items.length) {
        el.skills.innerHTML = '<div class="sk-hint">' + (opts.hintText || '') + '</div>';
        el.skills.dataset.selected = '';
        return;
      }
      el.skills.innerHTML = items.map(s => {
        const sk = s.skill;
        const nm = (sk.name && sk.name[lang]) || sk.name || sk.id;
        const cost = (sk.cost && sk.cost.onibi) || 0;
        const dis = !opts.active || s.usable === false;
        const sel = opts.selectedId === sk.id;
        return '<button type="button" class="sk-medal' + (dis ? ' off' : '') + (sel ? ' selected' : '') + '" data-sk="' + sk.id + '"' + (dis ? ' disabled' : '') + ' aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + ((sk.desc && sk.desc[lang]) || '') + '">' +
          '<span class="sk-cost' + (cost ? '' : ' free') + '">' + cost + '</span>' +
          '<span class="sk-emb">' + emblemFor(sk) + '</span>' +
          (s.cd > 0 ? '<em class="sk-cd">CD ' + s.cd + '</em>' : '') +
          '<span class="sk-name">' + nm + '</span>' +
          (s.lockReason && opts.active ? '<span class="sk-lock">' + s.lockReason + '</span>' : '') +
          '</button>';
      }).join('');
      el.skills.dataset.selected = opts.selectedId || '';
      Array.from(el.skills.querySelectorAll('.sk-medal')).forEach(btn => {
        btn.addEventListener('click', (e) => { e.stopPropagation(); if (opts.onPick) opts.onPick(btn.dataset.sk); });
      });
    }

    /* 스킬 정보 판 (중앙 하단): 선택한 스킬 이름·설명·힌트 또는 기본 안내 */
    function renderSkillInfo(sk, info) {
      info = info || {};
      if (!el.skillInfo) return;
      if (!sk) {
        el.skillInfo.innerHTML = '<div class="si-plain">' + (info.hint || '') + '</div>';
        return;
      }
      const nm = (sk.name && sk.name[lang]) || sk.name || sk.id;
      const desc = (sk.desc && sk.desc[lang]) || '';
      const cost = (sk.cost && sk.cost.onibi) || 0;
      const sideTxt = sk.target.side === 'enemy' ? (sk.target.mode === 'all' ? '적 전체' : '적 1명') : (sk.target.side === 'self' ? '자신' : (sk.target.mode === 'all' ? '아군 전체' : '아군 1명'));
      el.skillInfo.innerHTML = '<div class="si-name"><b>' + nm + '</b><em>도깨비불 ' + cost + ' · ' + sideTxt + '</em></div><div class="si-desc">' + desc + '</div>' + (info.hint ? '<div class="si-hint">' + info.hint + '</div>' : '');
    }

    function renderStageSelect(stages, lg, cur) {
      const sel = document.getElementById('mvpStageSel'); if (!sel) return;
      sel.innerHTML = stages.map(s => '<option value="' + s.id + '">' + (s.name[lg] || s.name.ko) + '</option>').join('');
      sel.value = cur;
    }

    /* 선택한 스킬의 대상 표시(조준 마커) — targetable: {uids:[..], side:'enemy'|'ally'} / null 해제 */
    function setTargetable(uids, side) {
      const set = {}; (uids || []).forEach(u => { set[u] = 1; });
      Object.keys(unitEls).forEach(uid => {
        const d = unitEls[uid];
        d.classList.toggle('targetable', !!set[uid]);
      });
    }
    function setArmed(uid) {
      Object.keys(unitEls).forEach(k => unitEls[k].classList.toggle('armed', k === uid && !!uid));
    }
    function selectTarget(uid) {
      Object.keys(unitEls).forEach(k => unitEls[k].classList.toggle('selected', k === uid));
    }

    function logLine(sim, ev, lg) {
      if (!el.log) return;
      lang = lg || lang;
      const uname = uid => { const u = sim.units[uid]; return u ? nameOf(u, lang) : '—'; };
      let txt = '';
      if (ev.type === 'skillCast') { const sk = sim.data.skills[ev.skillId]; txt = '<b>' + uname(ev.actor) + '</b> · <em>' + ((sk && sk.name && sk.name[lang]) || ev.skillId) + '</em>'; }
      else if (ev.type === 'damage') { if (ev.meta && ev.meta.source === 'dot') txt = uname(ev.target) + ' · 독 ' + ev.amount; else if (ev.actor) txt = uname(ev.actor) + ' → ' + uname(ev.target) + ' <b class="lg-num' + (ev.crit ? ' crit' : '') + '">' + ev.amount + '</b>' + (ev.crit ? ' ✦' : ''); else txt = uname(ev.target) + ' -' + ev.amount; }
      else if (ev.type === 'kill') txt = '☠ ' + uname(ev.target) + ' 처치!';
      else if (ev.type === 'onibiChange') txt = '도깨비불 ' + (ev.delta > 0 ? '+' : '') + ev.delta + ' (' + ev.onibi + ')';
      else if (ev.type === 'turnStart') txt = '— ' + uname(ev.actor) + ' 턴 —';
      else if (ev.type === 'roundStart') txt = '═ ' + ev.round + '라운드 ═';
      else if (ev.type === 'battleEnd') txt = ev.winner === 'ally' ? '★ 승리' : '✖ 패배';
      else if (ev.type === 'extraDamage') txt = '전이 피해 ' + ev.amount;
      else if (ev.type === 'counter') txt = '반격! ' + uname(ev.actor);
      else return;
      const d = document.createElement('div'); d.className = 'lg-line lg-' + ev.type; d.innerHTML = txt;
      el.log.appendChild(d);
      while (el.log.children.length > 40) el.log.removeChild(el.log.firstChild);
      el.log.scrollTop = el.log.scrollHeight;
    }

    function unitEl(uid) { return unitEls[uid] || null; }
    function unitPos(uid) {
      const d = unitEls[uid]; if (!d) return { x: 640, y: 360 };
      return { x: d.offsetLeft + d.offsetWidth / 2, y: d.offsetTop + d.offsetHeight * 0.46 };
    }
    function pop(uid, text, cls) {
      const d = unitEls[uid]; if (!d) return;
      const box = d.querySelector('.mu-pops');
      const p = document.createElement('div'); p.className = 'mu-pop ' + (cls || '');
      p.textContent = String(text);
      box.appendChild(p);
      counters.popups++;
      setTimeout(() => { try { p.remove(); } catch (e) { } }, 1300);
    }
    function spawnFx(fx, color, targetUid, leavesMs) {
      const pos = targetUid ? unitPos(targetUid) : { x: 640, y: 380 };
      const e = document.createElement('div');
      e.className = 'fx fx-' + (fx || 'ring');
      e.style.left = pos.x + 'px'; e.style.top = pos.y + 'px';
      e.style.setProperty('--c', color || '#ffe0a0');
      e.style.setProperty('--leaves', (leavesMs || 800) + 'ms');
      el.fx.appendChild(e);
      counters.fxs++;
      setTimeout(() => { try { e.remove(); } catch (er) { } }, Math.max(900, (leavesMs || 800) * 2.2));
    }
    function clearFx() { if (el.fx) el.fx.innerHTML = ''; }
    function setDim(alpha) {
      if (!el.dim) return;
      el.dim.style.opacity = String(alpha || 0);
      el.dim.classList.toggle('on', alpha > 0);
      if (alpha > 0) counters.dims++;
    }
    function flash(color, ms) { D.pres._camera && D.pres._camera.flash(color, ms); }
    function hitstop(frames) {
      counters.hitstops++;
      if (!el.stage) return;
      el.stage.classList.remove('hitstop'); void el.stage.offsetWidth; el.stage.classList.add('hitstop');
      setTimeout(() => { try { el.stage.classList.remove('hitstop'); } catch (e) { } }, 90 + (frames || 3) * 16);
    }
    function showCutin(text, tag) { counters.cutins++; if (D.pres._cutin) D.pres._cutin.show(text, { tag: tag || '技' }); }
    function hideCutin() { if (D.pres._cutin) D.pres._cutin.hide(); }
    function showNamePlate(text, caster) {
      if (!el.namePlate) return;
      counters.nameplates++;
      el.namePlate.querySelector('.np-name').textContent = text || '';
      el.namePlate.querySelector('.np-caster').textContent = caster || '';
      el.namePlate.classList.remove('show'); void el.namePlate.offsetWidth; el.namePlate.classList.add('show');
    }
    function banner(text) {
      if (!el.banner) return;
      counters.banners++;
      el.banner.textContent = text || '';
      el.banner.classList.remove('show'); void el.banner.offsetWidth; el.banner.classList.add('show');
    }
    function showResult(winner, sim, lg) {
      lang = lg || lang;
      const win = winner === 'ally';
      const allies = sim.order.map(u => sim.units[u]).filter(u => u.side === 'ally');
      el.resultCard.innerHTML =
        '<div class="res-seal ' + (win ? 'win' : 'lose') + '">' + (win ? '勝' : '敗') + '</div>' +
        '<h2>' + (win ? '승리' : '패배') + '</h2>' +
        '<p>' + (win ? '달빛 고개의 시련을 넘어섰다.' : '달빛 아래로 물러났다 — 진형을 정비해 다시 도전하자.') + '</p>' +
        '<div class="res-stats"><span>라운드 <b>' + sim.round + '</b></span><span>틱 <b>' + sim.tick + '</b></span><span>이벤트 <b>' + sim.events.length + '</b></span></div>' +
        '<div class="res-units">' + allies.map(u => '<div class="res-u"><b>' + nameOf(u, lang) + '</b><small>' + Math.round(u.dmgDealt || 0) + ' 피해</small></div>').join('') + '</div>' +
        '<button class="mvp-btn primary" id="mvpResAgain">다시 도전</button>';
      el.result.classList.remove('hidden');
      const b = document.getElementById('mvpResAgain');
      if (b) b.addEventListener('click', () => { if (hooks.onRestart) hooks.onRestart(); });
    }
    function hideResult() { if (el.result) el.result.classList.add('hidden'); }

    /* 무대 빈 곳 탭 → 선택 취소 */
    if (el.stage) {
      el.stage.addEventListener('click', (e) => {
        if (e.target.closest('.mu')) return;                 // 유닛 탭은 유닛 핸들러
        if (e.target.closest('.sk-medal')) return;
        if (e.target.closest('.mvp-turnbar, .mvp-bottombar, .mvp-debug')) return;
        if (hooks.onStageClick) hooks.onStageClick(e);
      });
    }

    return {
      el: el, counters: counters, nameOf: nameOf, emblemFor: emblemFor,
      buildUnits: buildUnits, renderUnits: renderUnits, renderTurnbar: renderTurnbar, renderOnibi: renderOnibi, renderSkills: renderSkills,
      renderSkillInfo: renderSkillInfo, renderStageSelect: renderStageSelect, logLine: logLine, unitEl: unitEl, unitPos: unitPos,
      setTargetable: setTargetable, setArmed: setArmed, selectTarget: selectTarget,
      pop: pop, spawnFx: spawnFx, clearFx: clearFx, setDim: setDim, flash: flash, hitstop: hitstop,
      showCutin: showCutin, hideCutin: hideCutin, showNamePlate: showNamePlate, banner: banner, showResult: showResult, hideResult: hideResult,
      setLang: lg => { lang = lg; },
    };
  }

  D.pres.stage = { createStage: createStage, STATUS_GLYPH: STATUS_GLYPH, emblemFor: emblemFor };
})();
