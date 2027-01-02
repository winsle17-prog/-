'use strict';
/* =====================================================================
   도담록 v2.4 M1 · engine/pres/mvp.js — 최소 실행 화면 컨트롤러
   · 데이터 로드(data/*.json → 실패 시 data.bundle.js) → BattleSim(core)
     → DOM 프레젠테이션(stage/timeline/camera/cutin)
   · 결과 선확정(core.performAction) → 타임라인 재생(프레젠테이션)
   · 전투 입력 2단계(원작 음양사 방식):
       ① 스킬 메달 탭 → 선택 상태(메달 발광·스킬 정보 판·시전자 머리 위 표시·대상 조준 마커)
       ② 적(또는 아군) 탭 → 발동. 아무것도 선택 안 한 채 적 탭 = 기본 공격.
          같은 메달 다시 탭 / 빈 곳 탭 = 선택 취소.
   · 디버그 바: 0.25x / 1x / 2x · 일시정지 · 1프레임 이동(16.67ms)
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.pres = D.pres || {};
  const DATA_FILES = ['rules', 'statuses', 'shikigami', 'skills', 'passives', 'souls', 'dungeons', 'enemies', 'vfx', 'gacha_pools', 'manifest'];
  const DEFAULT_TL = { id: 'vfx_fallback', durationMs: 800, steps: [{ at: 0, type: 'dim', alpha: 0.25, duration: 100 }, { at: 60, type: 'camera.zoom', zoom: 0.04, duration: 240 }, { at: 150, type: 'spawn', fx: 'ring', color: '#ffe0a0', leaves: 500 }, { at: 300, type: 'damagePopup' }, { at: 520, type: 'camera.reset', duration: 240 }, { at: 700, type: 'restore', duration: 100 }] };
  const RESULT_EV = { damage: 1, heal: 1, shield: 1, statusAdd: 1, stackChange: 1, onibiChange: 1, hpLoss: 1, extraDamage: 1, death: 1, kill: 1 };

  const S = {
    dataSource: null, dataVersion: null, prepared: null, sim: null, clock: null, stage: null, cam: null, cutin: null,
    lang: 'ko', auto: false, dungeonId: null, seed: 'dodamrok-v24', running: false, done: false, runId: 0,
    selectedTarget: null, awaiting: null, logSeq: 0, sel: { skillId: null }, lockMsg: null,
    timeline: { active: null, info: { active: false } },
    counters: { skillsCast: 0, timelinesPlayed: 0, actions: 0, started: 0, selections: 0, cancels: 0 },
  };
  let lastTs = 0, rafStarted = false;

  function nameOf(u, lg) { lg = lg || S.lang; return (u.name && typeof u.name === 'object') ? (u.name[lg] || u.name.ko) : (u.name || ''); }
  function $(id) { return document.getElementById(id); }
  function T(ko, ja) { return S.lang === 'ja' ? ja : ko; }

  /* ---------------- 데이터 로드 ---------------- */
  async function loadData() {
    try {
      const out = {};
      for (let i = 0; i < DATA_FILES.length; i++) {
        const f = DATA_FILES[i];
        const r = await fetch('data/' + f + '.json', { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status + ' data/' + f + '.json');
        out[f] = await r.json();
      }
      S.dataSource = 'json';
      return out;
    } catch (e) {
      if (window.DODAM_DATA) { S.dataSource = 'bundle'; return window.DODAM_DATA; }
      throw e;
    }
  }

  /* ---------------- 공용 렌더 ---------------- */
  function snapshot() { return D.core.battle.snapshot(S.sim, S.lang); }

  function selectionTargets(skillId, actorUid) {
    if (!skillId || !S.sim) return null;
    const sk = S.sim.data.skills[skillId]; const u = S.sim.units[actorUid];
    if (!sk || !u) return null;
    const t = sk.target || {};
    if (t.side === 'enemy') return { uids: D.core.battle.aliveOfSide(S.sim, 'enemy').map(x => x.uid), side: 'enemy' };
    if (t.side === 'ally') return { uids: D.core.battle.aliveOfSide(S.sim, 'ally').map(x => x.uid), side: 'ally' };
    return { uids: [actorUid], side: 'ally' };
  }
  function selectionHint(sk) {
    if (sk.target.side === 'enemy') return T('적을 탭하면 발동 · 같은 메달 다시 탭/빈 곳 탭 = 취소', '敵をタップで発動・同じボタン/空白タップで解除');
    return T('아군을 탭하면 발동 · 같은 메달 다시 탭/빈 곳 탭 = 취소', '味方をタップで発動・同じボタン/空白タップで解除');
  }

  /* 선택 상태 UI 반영 (메달·스킬 정보 판·시전자 표시·조준 마커·안내문) */
  function applySelectionUI() {
    if (!S.sim) return;
    const sim = S.sim;
    const uid = S.awaiting ? S.awaiting.uid : null;
    const selId = (S.awaiting && S.sel.skillId) ? S.sel.skillId : null;
    const selSk = selId ? sim.data.skills[selId] : null;
    if (S.stage) {
      S.stage.setArmed(selId ? uid : null);
      const tg = selectionTargets(selId, uid);
      S.stage.setTargetable(tg ? tg.uids : [], tg ? tg.side : null);
      if (selSk) S.stage.renderSkillInfo(selSk, { hint: selectionHint(selSk) });
      else S.stage.renderSkillInfo(null, { hint: S.awaiting ? T('스킬을 선택하거나, 적을 탭하면 기본 공격', 'スキルを選択、または敵をタップで通常攻撃') : '' });
    }
    const hintEl = $('mvpTurnHint');
    if (hintEl) {
      if (!S.awaiting) { const a = sim.active ? sim.units[sim.active] : null; hintEl.textContent = a ? (nameOf(a) + T(' 행동 중…', ' 行動中…')) : ''; }
      else if (selSk) hintEl.textContent = '「' + ((selSk.name && selSk.name[S.lang]) || selSk.name) + '」 ' + T('선택됨 — ', '選択中 — ') + selectionHint(selSk).split(' · ')[0];
      else hintEl.textContent = T('스킬을 선택하거나 적을 탭해 기본 공격', 'スキル選択、または敵タップで通常攻撃');
    }
    const hintStage = $('mvpStageHint');
    if (hintStage) { hintStage.textContent = selSk ? T('빈 곳을 탭하면 선택 취소', '空白タップで選択解除') : T('스킬 선택 → 대상 탭 발동', 'スキル選択 → 対象タップで発動'); }
    const boards = $('mvpSkills'); if (boards) boards.dataset.selected = selId || '';
  }

  function renderSkillsPanel(snap) {
    snap = snap || snapshot();
    const sim = S.sim;
    const u = snap.active ? sim.units[snap.active] : null;
    const isPlayerTurn = !!(S.awaiting && S.awaiting.uid === snap.active);
    if (!u) {
      S.stage.renderSkills([], { active: false, hintText: T('다음 행동을 기다리는 중…', '次の行動待ち…'), lang: S.lang });
      if (!S.awaiting) S.stage.renderSkillInfo(null, { hint: '' });
      applySelectionUI();
      return;
    }
    const avail = D.core.battle.availableSkills(sim, u.uid);
    const availIds = avail.map(s => s.id);
    const silenced = D.core.status.isSilenced(sim, u);
    const items = (u.skillIds || []).map(id => {
      const sk = sim.data.skills[id];
      const usable = availIds.indexOf(id) >= 0;
      const cd = (u.cds && u.cds[id]) || 0;
      let lockReason = '';
      if (isPlayerTurn && !usable) {
        if (sk.slot !== 'basic' && silenced) lockReason = T('침묵', '沈黙');
        else if (cd > 0) lockReason = '';
        else if (((sk.cost && sk.cost.onibi) || 0) > sim.onibi) lockReason = T('불 부족', '鬼火不足');
      }
      return { skill: sk, usable: usable, cd: cd, lockReason: lockReason };
    });
    const selId = isPlayerTurn ? S.sel.skillId : null;
    const hint = isPlayerTurn
      ? (selId ? '' : T('스킬을 선택하거나 적을 탭하면 기본 공격', 'スキルを選択、または敵をタップで通常攻撃'))
      : (nameOf(u) + T(' 행동 중…', ' 行動中…'));
    S.stage.renderSkills(items, { active: isPlayerTurn, selectedId: selId, lang: S.lang, onPick: isPlayerTurn ? onSkillPick : null, hintText: hint });
    if (!isPlayerTurn) S.stage.renderSkillInfo(null, { hint: nameOf(u) + T(' 행동 중…', ' 行動中…') });
    applySelectionUI();
  }

  function renderAll(opts) {
    if (!S.sim) return;
    opts = opts || {};
    const snap = snapshot();
    S.stage.renderUnits(snap, S.lang);
    S.stage.renderTurnbar(snap);
    S.stage.renderOnibi(snap, S.prepared.rules, S.lang);
    const stageEl = $('mvpStageName');
    if (stageEl) { const d = S.prepared.dungeons[S.dungeonId]; stageEl.textContent = (d ? (d.name[S.lang] || d.name.ko) : '') + ' · ' + S.sim.round + T('라운드', 'ラウンド'); }
    if (!opts.skipSkills) renderSkillsPanel(snap);
    updateDebug();
  }

  function renderGaugesFast() {
    if (!S.sim) return;
    const snap = snapshot();
    S.stage.renderTurnbar(snap);
    snap.units.forEach(u => {
      const d = S.stage.unitEl(u.uid); if (!d) return;
      const g = Math.max(0, Math.min(100, u.gauge));
      d.querySelector('.mu-gauge i').style.width = g.toFixed(1) + '%';
      d.querySelector('.mu-gauge em').textContent = Math.round(g) + '%';
      const sp = d.querySelector('.mu-spd'); if (sp) sp.textContent = '速 ' + Math.round(u.effectiveSpd || 0) + ' · ' + Math.round(g) + '%';
    });
  }

  function flushLog() {
    if (!S.sim) return;
    const evs = S.sim.events;
    while (S.logSeq < evs.length) {
      const ev = evs[S.logSeq++];
      try { S.stage.logLine(S.sim, ev, S.lang); } catch (e) { }
    }
  }

  function updateDebug() {
    const info = $('dbInfo'), tlEl = $('dbTl'), pauseBtn = $('dbPause');
    const c = S.clock;
    if (info && c) {
      const frame = Math.floor(c.time / c.frameMs + 1e-6);
      info.textContent = 'T ' + Math.round(c.time) + 'ms · F ' + frame + ' · ×' + c.scale + (c.paused ? ' ⏸' : ' ▶') + ' · step ' + c.stats.frameSteps;
    }
    if (pauseBtn) { pauseBtn.textContent = (c && c.paused) ? '▶ 계속' : '⏸ 일시정지'; pauseBtn.classList.toggle('on', !!(c && c.paused)); }
    if (tlEl) {
      const t = S.timeline.info;
      if (t && t.active) tlEl.textContent = '타임라인 ' + t.timelineId + ' · ' + Math.round(t.elapsed) + 'ms · F' + t.frame + ' · 단계 ' + (t.stepType || '—') + (t.nextStepType ? ' → ' + t.nextStepType : ' · 끝');
      else tlEl.textContent = '타임라인 대기 — 스킬 시전 시 data/vfx.json 타임라인 재생';
    }
    Array.from(document.querySelectorAll('.db-speed .db-btn')).forEach(b => b.classList.toggle('on', c && Math.abs(parseFloat(b.dataset.speed) - c.scale) < 1e-6));
  }

  /* ---------------- 결과 이벤트 공개(타임라인 damagePopup 스텝) ---------------- */
  function revealEvents(res, maxHitIndex) {
    if (!S._revealIdx) S._revealIdx = 0;
    const evs = res.events || [];
    while (S._revealIdx < evs.length) {
      const ev = evs[S._revealIdx];
      if (!RESULT_EV[ev.type]) { S._revealIdx++; continue; }
      const hi = ev.hitIndex != null ? ev.hitIndex : 0;
      if (maxHitIndex != null && hi > maxHitIndex) break;
      S._revealIdx++;
      if (ev.type === 'damage') {
        const crit = !!ev.crit;
        const nm = ev.meta && ev.meta.source === 'dot' ? '독 ' + ev.amount : (ev.meta && ev.meta.source === 'spreadOverkill' ? '화풀이 ' + ev.amount : (crit ? '✦ ' + ev.amount : String(ev.amount)));
        S.stage.pop(ev.target, nm, crit ? 'crit' : ((ev.meta && ev.meta.source && ev.meta.source !== 'skill') ? 'extra' : 'dmg'));
        const d = S.stage.unitEl(ev.target);
        if (d) {
          const u = S.sim.units[ev.target];
          const pct = Math.max(0, Math.min(100, ev.hpAfter / u.maxHp * 100));
          d.querySelector('.mu-hp i').style.width = pct + '%';
          d.querySelector('.mu-hptxt').textContent = Math.round(ev.hpAfter) + ' / ' + u.maxHp + (u.shield > 0 ? ' · 盾' + Math.round(u.shield) : '');
          if (ev.meta && ev.meta.absorbed) S.stage.pop(ev.target, '盾 -' + Math.round(ev.meta.absorbed), 'extra');
        }
      } else if (ev.type === 'heal') { S.stage.pop(ev.target, '+' + ev.amount, 'heal'); }
      else if (ev.type === 'shield') { S.stage.pop(ev.target, '盾 +' + ev.amount, 'shield'); }
      else if (ev.type === 'hpLoss') { S.stage.pop(ev.target, '-' + ev.amount, 'extra'); }
      else if (ev.type === 'statusAdd') {
        const d = S.sim.data.statusDefs[ev.statusId];
        const txt = d ? ((d.name && d.name[S.lang]) || ev.statusId) : ev.statusId;
        S.stage.pop(ev.target, txt + (ev.turns ? ' ' + ev.turns : ''), (d && (d.kind === 'bad' || d.kind === 'cc')) ? 'debuff' : 'buff');
      } else if (ev.type === 'onibiChange') {
        if (ev.reason !== 'start') S.stage.pop(ev.actor || (S.sim.active || ''), '도깨비불 ' + (ev.delta > 0 ? '+' : '') + ev.delta, 'onibi');
      } else if (ev.type === 'extraDamage') { }
    }
    const snap = snapshot();
    S.stage.renderOnibi(snap, S.prepared.rules, S.lang);
    S.stage.renderTurnbar(snap);
  }

  /* ---------------- 타임라인 재생 ---------------- */
  function playAction(sim, uid, cmd, runId) {
    return new Promise(resolve => {
      const res = D.core.battle.performAction(sim, uid, cmd.skillId, cmd.targetUid);
      if (!res) { resolve(null); return; }
      S.counters.skillsCast++;
      S._revealIdx = 0;
      const tl = D.core.battle.timelineFor(sim, res.vfxId) || DEFAULT_TL;
      // 스킬명 판 (발동 시): 스킬명 + 시전자
      const skObj = sim.data.skills[res.skillId];
      if (skObj) S.stage.showNamePlate((skObj.name && skObj.name[S.lang]) || skObj.name || res.skillId, nameOf(sim.units[uid]));
      const preSnap = snapshot();
      const preHp = {};
      preSnap.units.forEach(u => { preHp[u.uid] = { hp: u.hp, shield: u.shield }; });
      (res.events || []).forEach(ev => {
        if (ev.type === 'damage' && preHp[ev.target]) { preHp[ev.target].hp = ev.hpAfter + ev.amount + ((ev.meta && ev.meta.absorbed) || 0); if (ev.hpAfter <= 0) preHp[ev.target].hp = Math.max(preHp[ev.target].hp, 1); }
        if (ev.type === 'heal' && preHp[ev.target]) preHp[ev.target].hp = Math.max(1, ev.hpAfter - ev.amount);
        if (ev.type === 'hpLoss' && preHp[ev.target]) preHp[ev.target].hp = ev.hpAfter + ev.amount;
      });
      const preView = JSON.parse(JSON.stringify(preSnap));
      preView.units.forEach(u => {
        const p = preHp[u.uid];
        if (p) u.hp = p.hp;
        u.alive = true;
        (res.events || []).forEach(ev => { if (ev.type === 'statusAdd' && ev.target === u.uid && !ev.refresh) { const idx = u.statuses.findIndex(s => s.statusId === ev.statusId); if (idx >= 0) u.statuses.splice(idx, 1); } if (ev.type === 'shield' && ev.target === u.uid) u.shield = Math.max(0, (u.shield || 0) - ev.amount); });
      });
      preView.onibi = (function () { let o = sim.onibi; (res.events || []).forEach(ev => { if (ev.type === 'onibiChange' && ev.reason !== 'start') o -= ev.delta; }); return Math.max(0, Math.min(S.prepared.rules.onibi.max, o)); })();
      S.stage.renderUnits(preView, S.lang);
      S.stage.renderOnibi(preView, S.prepared.rules, S.lang);
      S.stage.selectTarget(S.selectedTarget);

      const tinfo = S.timeline.info = { active: true, timelineId: tl.id, vfxId: res.vfxId, skillId: res.skillId, elapsed: 0, frame: 0, stepType: tl.steps[0] ? tl.steps[0].type : null, nextStepType: tl.steps[1] ? tl.steps[1].type : null, firedCount: 0 };
      const touch = (state) => { tinfo.elapsed = state.elapsed; tinfo.frame = state.frame; tinfo.stepType = state.currentStep ? state.currentStep.type : tinfo.stepType; tinfo.nextStepType = state.nextStep ? state.nextStep.type : null; tinfo.firedCount = state.firedCount; };
      const focusUid = (res.targets && res.targets[0]) || uid;
      const ctrl = D.pres.timeline.playTimeline(S.clock, tl, {
        onStep: (step) => {
          if (S.runId !== runId) return;
          switch (step.type) {
            case 'dim': S.stage.setDim(step.alpha || 0.3); break;
            case 'cutin': S.stage.showCutin((S.lang === 'ja' && step.textJa) ? step.textJa : (step.text || ''), '技'); break;
            case 'camera.zoom': { const pos = S.stage.unitPos(focusUid); S.cam.zoomTo(step.focus === 'target' ? pos : { x: 640, y: 360 }, step.zoom || 0.06); break; }
            case 'spawn': S.stage.spawnFx(step.fx, step.color, focusUid, step.leaves); break;
            case 'shake': S.cam.shake(step.intensity || 6); break;
            case 'hitstop': S.stage.hitstop(step.frames || 3); break;
            case 'damagePopup': revealEvents(res, step.hitIndex != null ? step.hitIndex : 0); break;
            case 'camera.reset': S.cam.reset(); break;
            case 'restore': S.stage.setDim(0); S.stage.hideCutin(); S.stage.clearFx(); break;
            case 'flash': S.cam.flash(step.color, step.duration); break;
          }
        },
        onTick: touch,
        onDone: () => {
          touch({ elapsed: tl.durationMs, frame: Math.floor(tl.durationMs / S.clock.frameMs), currentStep: null, nextStep: null, firedCount: tinfo.firedCount });
          S.stage.setDim(0); S.stage.hideCutin(); S.stage.clearFx(); S.cam.reset();
          tinfo.active = false;
          S.timeline.active = null;
          S.counters.timelinesPlayed++;
          revealEvents(res, null);
          if (S.runId === runId) { flushLog(); renderAll(); }
          resolve(res);
        },
      });
      S.timeline.ctrl = ctrl;
    });
  }

  /* ---------------- 2단계 입력: 스킬 선택 → 대상 탭 발동 ---------------- */
  function basicSkillOf(actorUid) {
    const u = S.sim.units[actorUid]; if (!u) return null;
    return (u.skillIds || []).map(id => S.sim.data.skills[id]).find(s => s && s.slot === 'basic') || null;
  }
  function cancelSelection(silent) {
    if (!S.sel.skillId) return false;
    S.sel.skillId = null;
    if (!silent) S.counters.cancels++;
    applySelectionUI();
    renderSkillsPanel();
    return true;
  }
  function fireCommand(cmd) {
    if (!S.awaiting || !cmd) return;
    const r = S.awaiting.resolve;
    S.awaiting = null; S.sel.skillId = null;
    if (S.stage) { S.stage.setArmed(null); S.stage.setTargetable([]); }
    try { renderSkillsPanel(); } catch (e) { }
    r(cmd);
  }
  function onSkillPick(skillId) {
    if (!S.sim || !S.awaiting) return;
    const sim = S.sim, uid = S.awaiting.uid;
    const sk = sim.data.skills[skillId]; if (!sk) return;
    const avail = D.core.battle.availableSkills(sim, uid);
    if (!avail.some(s => s.id === skillId)) {
      // 사용 불가(도깨비불 부족·쿨다운·침묵) — 선택 불가
      S.lockMsg = skillId;
      return;
    }
    if (S.sel.skillId === skillId) { cancelSelection(); return; }   // 같은 메달 다시 탭 = 취소
    S.sel.skillId = skillId; S.counters.selections++;
    renderSkillsPanel();
  }
  function onUnitClick(uid) {
    if (!S.sim || S.done) return;
    const u = S.sim.units[uid]; if (!u || !u.alive) return;
    if (!S.awaiting) { if (u.side === 'enemy') { S.selectedTarget = uid; S.stage.selectTarget(uid); } return; }
    const actorUid = S.awaiting.uid;
    if (!S.sel.skillId) {
      // 아무것도 선택하지 않은 채 적 탭 → 기본 공격
      if (u.side === 'enemy') {
        const basic = basicSkillOf(actorUid);
        if (basic) fireCommand({ skillId: basic.id, targetUid: uid });
      } else if (uid === actorUid) {
        // 시전자 자신 탭 → 기본 공격 (대상은 엔진이 선택)
        const basic = basicSkillOf(actorUid);
        if (basic) fireCommand({ skillId: basic.id, targetUid: null });
      }
      return;
    }
    const sk = S.sim.data.skills[S.sel.skillId];
    const tside = sk.target.side;
    if (tside === 'enemy') { if (u.side !== 'enemy') return; fireCommand({ skillId: sk.id, targetUid: uid }); return; }
    if (tside === 'ally') { if (u.side !== 'ally') return; fireCommand({ skillId: sk.id, targetUid: uid }); return; }
    if (tside === 'self') { if (uid === actorUid) fireCommand({ skillId: sk.id, targetUid: actorUid }); return; }
  }
  function onStageClick() { if (S.awaiting && S.sel.skillId) cancelSelection(); }
  function waitPlayerCommand(sim, uid, runId) {
    return new Promise(resolve => {
      S.awaiting = { uid: uid, resolve: (cmd) => { if (S.runId === runId) resolve(cmd); } };
      S.sel.skillId = null;
      renderSkillsPanel();
      applySelectionUI();
    });
  }

  /* ---------------- 전투 코루틴 ---------------- */
  async function runBattle(runId) {
    const sim = S.sim, clock = S.clock, B = D.core.battle;
    S.running = true; S.done = false;
    flushLog();
    let frameToggle = 0;
    while (S.runId === runId && !sim.over) {
      let ready = null;
      while (!ready && S.runId === runId && !sim.over) {
        await clock.wait(clock.frameMs);
        if (S.runId !== runId) return;
        ready = B.tick(sim);
        frameToggle++;
        if (frameToggle % 2 === 0) renderGaugesFast(); else S.stage.renderTurnbar(snapshot());
        if (clock.paused) updateDebug();
      }
      if (S.runId !== runId || sim.over) break;
      if (!ready) continue;
      const uid = ready.uid;
      const tr = B.beginTurn(sim, uid);
      S.sel.skillId = null; S.awaiting = null;
      S.selectedTarget = S.selectedTarget && sim.units[S.selectedTarget] && sim.units[S.selectedTarget].alive ? S.selectedTarget : (B.aliveOfSide(sim, 'enemy')[0] || {}).uid || null;
      renderAll();
      flushLog();
      if (!tr || tr.skipped) {
        await clock.wait(360);
        if (S.runId !== runId) return;
        if (sim.over) break;
        if (sim.units[uid] && sim.units[uid].alive) B.endTurn(sim, uid);
        else { sim.active = null; B.checkEnd(sim); }
        renderAll(); flushLog();
        await clock.wait(120);
        continue;
      }
      let cmd = null;
      if (S.auto || sim.units[uid].side === 'enemy') {
        cmd = B.chooseCommand(sim, uid);
      } else {
        cmd = await waitPlayerCommand(sim, uid, runId);
        if (S.runId !== runId) return;
      }
      if (!cmd || !cmd.skillId || sim.over) {
        if (sim.units[uid] && sim.units[uid].alive) B.endTurn(sim, uid);
        renderAll(); continue;
      }
      S.stage.setArmed(null); S.stage.setTargetable([]);
      await playAction(sim, uid, cmd, runId);
      if (S.runId !== runId) return;
      S.counters.actions++;
      if (!sim.over) { B.endTurn(sim, uid); renderAll(); flushLog(); }
      await clock.wait(140);
    }
    if (S.runId !== runId) return;
    S.running = false; S.done = true;
    renderAll(); flushLog();
    if (sim.over) S.stage.showResult(sim.winner, sim, S.lang);
  }

  /* ---------------- 시작/재시작 ---------------- */
  function start(opts) {
    opts = opts || {};
    if (!S.prepared) return;
    S.runId++;
    const runId = S.runId;
    S.awaiting = null; S.sel.skillId = null; S.timeline.active = null; S.timeline.info = { active: false }; S.timeline.ctrl = null;
    S.dungeonId = opts.dungeonId || S.dungeonId || Object.keys(S.prepared.dungeons)[0];
    if (opts.seed != null) S.seed = opts.seed;
    if (opts.auto != null) S.auto = !!opts.auto;
    if (opts.lang) S.lang = opts.lang;
    S.clock = D.pres.timeline.createClock({ scale: 1, paused: false, frameMs: (window.DODAM_DATA && DODAM_DATA.vfx && DODAM_DATA.vfx.frameMs) || D.pres.timeline.FRAME_MS });
    if (opts.speed) S.clock.setSpeed(opts.speed);
    const setup = { dungeonId: S.dungeonId, seed: S.seed, party: opts.party, awaken: opts.awaken || {}, wave: opts.wave || 0 };
    S.sim = D.core.battle.createSim(S.prepared, setup);
    S.counters = { skillsCast: 0, timelinesPlayed: 0, actions: 0, started: (S.counters.started || 0) + 1, selections: 0, cancels: 0 };
    S.logSeq = 0;
    S.stage.counters.popups = 0; S.stage.counters.fxs = 0; S.stage.counters.hitstops = 0; S.stage.counters.dims = 0; S.stage.counters.cutins = 0; S.stage.counters.nameplates = 0;
    S.stage.hideResult(); S.stage.clearFx(); S.stage.setDim(0); S.stage.hideCutin(); S.stage.setArmed(null); S.stage.setTargetable([]); S.cam.reset();
    if ($('mvpLog')) $('mvpLog').innerHTML = '';
    S.selectedTarget = (D.core.battle.aliveOfSide(S.sim, 'enemy')[0] || {}).uid || null;
    S.stage.buildUnits(S.sim, S.lang);
    S.stage.selectTarget(S.selectedTarget);
    const d = S.prepared.dungeons[S.dungeonId];
    S.stage.banner(d ? (d.name[S.lang] || d.name.ko) : '');
    renderAll();
    updateControls();
    runBattle(runId);
    return { runId: runId, dungeonId: S.dungeonId, seed: S.seed };
  }

  function updateControls() {
    const autoBtn = $('mvpAuto');
    if (autoBtn) { autoBtn.classList.toggle('on', S.auto); autoBtn.textContent = T('자동', '自動') + (S.auto ? ' ▸' : ' ✕'); }
    const langBtn = $('mvpLang');
    if (langBtn) langBtn.textContent = S.lang === 'ko' ? '日本語' : '한국어';
    const pauseBtn = $('dbPause'); if (pauseBtn && S.clock) { pauseBtn.textContent = S.clock.paused ? '▶ 계속' : '⏸ 일시정지'; pauseBtn.classList.toggle('on', S.clock.paused); }
    updateDebug();
  }

  /* ---------------- 디버그 바 조작 ---------------- */
  function setSpeed(v) { if (S.clock) S.clock.setSpeed(v); updateDebug(); return S.clock ? S.clock.scale : 1; }
  function togglePause(force) {
    if (!S.clock) return false;
    if (force === true) S.clock.pause(); else if (force === false) S.clock.resume(); else S.clock.togglePause();
    updateDebug(); return S.clock.paused;
  }
  function stepFrame() {
    if (!S.clock) return 0;
    if (!S.clock.paused) S.clock.pause();
    const dt = S.clock.stepFrame();
    updateDebug();
    return dt;
  }
  function setLang(lg) {
    S.lang = lg === 'ja' ? 'ja' : 'ko';
    try { document.documentElement.lang = S.lang; } catch (e) { }
    S.stage.renderStageSelect(Object.values(S.prepared.dungeons), S.lang, S.dungeonId);
    if (S.sim) {
      S.stage.setLang(S.lang);
      S.stage.buildUnits(S.sim, S.lang);
      S.stage.selectTarget(S.selectedTarget);
      renderAll();
      applySelectionUI();
    }
    updateControls();
  }

  /* ---------------- 무대 스케일 맞춤(1280×720 → 가용 영역) ---------------- */
  function fitStage() {
    const outer = document.getElementById('mvpStageOuter');
    const stageEl = document.getElementById('mvpStage');
    if (!outer || !stageEl) return 0;
    const vw = window.innerWidth || 1280, vh = window.innerHeight || 720;
    const w = outer.clientWidth || (vw - 20);
    const maxH = vw < 760 ? Math.round(Math.min(w * 720 / 1280, vh * 0.27)) : Math.max(260, Math.min(760, vh - 196));
    const scale = Math.min(w / 1280, maxH / 720);
    stageEl.style.transform = 'scale(' + scale.toFixed(4) + ')';
    stageEl.style.left = Math.max(0, Math.round((w - 1280 * scale) / 2)) + 'px';
    outer.style.height = Math.round(720 * scale) + 'px';
    return scale;
  }

  /* ---------------- 초기화 ---------------- */
  async function init() {
    const raw = await loadData();
    S.prepared = D.core.battle.prepare(raw);
    S.dataVersion = S.prepared.dataVersion;
    const v = D.core.battle.validatePrep(S.prepared);
    S.validation = v;
    const dv = $('mvpDataVer'); if (dv) dv.textContent = 'data v' + S.dataVersion + ' · ' + S.dataSource + ' · ' + (v.ok ? '검증 통과' : '검증 오류 ' + v.errors.length);
    S.clock = D.pres.timeline.createClock({});
    S.cam = D.pres.camera.createCamera({ camEl: $('mvpCam'), stageEl: $('mvpStage'), flashEl: $('mvpFlash') });
    S.cutin = D.pres.cutin.createCutin($('mvpCutin'));
    D.pres._camera = S.cam; D.pres._cutin = S.cutin;
    S.stage = D.pres.stage.createStage(document, { onUnitClick: onUnitClick, onRestart: () => start({ dungeonId: S.dungeonId }), onStageClick: onStageClick });
    S.auto = (window.DODAM_MVP_AUTO === true);
    S.dungeonId = Object.keys(S.prepared.dungeons)[0];
    S.stage.renderStageSelect(Object.values(S.prepared.dungeons), S.lang, S.dungeonId);
    bindControls();
    fitStage();
    window.addEventListener('resize', () => { try { fitStage(); } catch (e) { } });
    window.addEventListener('orientationchange', () => setTimeout(() => { try { fitStage(); } catch (e) { } }, 200));
    if (!rafStarted) { rafStarted = true; lastTs = 0; requestAnimationFrame(frame); }
    start({ dungeonId: S.dungeonId });
    return true;
  }

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    const dt = ts - lastTs; lastTs = ts;
    if (S.clock) S.clock.advance(dt);
    updateDebug();
    requestAnimationFrame(frame);
  }

  function bindControls() {
    const sel = $('mvpStageSel'); if (sel) sel.addEventListener('change', () => { start({ dungeonId: sel.value }); });
    const langBtn = $('mvpLang'); if (langBtn) langBtn.addEventListener('click', () => setLang(S.lang === 'ko' ? 'ja' : 'ko'));
    const autoBtn = $('mvpAuto'); if (autoBtn) autoBtn.addEventListener('click', () => {
      S.auto = !S.auto; updateControls();
      if (S.auto && S.awaiting) { const cmd = D.core.battle.chooseCommand(S.sim, S.awaiting.uid); fireCommand(cmd); }
      renderSkillsPanel();
    });
    const rs = $('mvpRestart'); if (rs) rs.addEventListener('click', () => start({ dungeonId: S.dungeonId }));
    Array.from(document.querySelectorAll('.db-speed .db-btn')).forEach(b => b.addEventListener('click', () => setSpeed(parseFloat(b.dataset.speed))));
    const pb = $('dbPause'); if (pb) pb.addEventListener('click', () => togglePause());
    const sb = $('dbStep'); if (sb) sb.addEventListener('click', () => stepFrame());
  }

  /* ---------------- 헤드리스 빠른 검증(테스트용): core만으로 전투 1판 ---------------- */
  function runHeadless(opts) {
    opts = opts || {};
    const sim = D.core.battle.createSim(S.prepared, { dungeonId: opts.dungeonId || S.dungeonId || Object.keys(S.prepared.dungeons)[0], seed: opts.seed != null ? opts.seed : S.seed, party: opts.party, awaken: opts.awaken || {}, wave: opts.wave || 0 });
    const r = D.core.battle.runAuto(sim, { maxTicks: opts.maxTicks || 90000, maxActions: opts.maxActions });
    return { winner: sim.winner, over: sim.over, round: sim.round, ticks: sim.tick, actions: r.actions, hash: D.core.battle.resultHash(sim), events: sim.events.length, snapshot: D.core.battle.snapshot(sim, S.lang) };
  }

  D.pres.mvp = {
    state: () => S, init: init, start: start, setSpeed: setSpeed, togglePause: togglePause, pause: () => togglePause(true), resume: () => togglePause(false), stepFrame: stepFrame,
    setLang: setLang, pickSkill: onSkillPick, onUnitClick: onUnitClick, cancelSelection: cancelSelection, onStageClick: onStageClick,
    refresh: () => { renderAll(); },
    selection: () => ({ skillId: S.sel.skillId, awaiting: S.awaiting ? S.awaiting.uid : null }),
    snap: () => S.sim ? D.core.battle.snapshot(S.sim, S.lang) : null,
    sim: () => S.sim, clock: () => S.clock, stage: () => S.stage, cam: () => S.cam,
    timelineInfo: () => S.timeline.info, counters: () => Object.assign({}, S.counters, S.stage ? S.stage.counters : {}),
    awaiting: () => !!(S.awaiting && S.awaiting.uid != null), awaitingUid: () => (S.awaiting ? S.awaiting.uid : null),
    events: () => S.sim ? S.sim.events.slice() : [],
    runHeadless: runHeadless, validate: () => D.core.battle.validatePrep(S.prepared), fitStage: fitStage,
    dataSource: () => S.dataSource, dataVersion: () => S.dataVersion, lang: () => S.lang,
    setAuto: (v) => { S.auto = !!v; updateControls(); if (S.auto && S.awaiting) { const cmd = D.core.battle.chooseCommand(S.sim, S.awaiting.uid); fireCommand(cmd); } renderSkillsPanel(); return S.auto; },
    setTarget: (uid) => { S.selectedTarget = uid; if (S.stage) S.stage.selectTarget(uid); return uid; },
  };
  D.version = '2.4-mvp';

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { init().catch(e => { console.error('MVP init failed', e); const dv = $('mvpDataVer'); if (dv) dv.textContent = '초기화 실패: ' + (e && e.message); }); });
  else init().catch(e => { console.error('MVP init failed', e); });
})();
