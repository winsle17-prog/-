'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/status.js — 상태이상(버프·디버프·제어·인장)
   정의는 data/statuses.json. 런타임 인스턴스:
     { statusId, stacks, turns, sourceUid, value }
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};

  function defOf(sim, statusId) {
    return (sim.data.statusDefs && sim.data.statusDefs[statusId]) || null;
  }
  function find(unit, statusId) {
    for (let i = 0; i < unit.statuses.length; i++) if (unit.statuses[i].statusId === statusId) return unit.statuses[i];
    return null;
  }
  function has(unit, statusId) { return !!find(unit, statusId); }
  function hasCC(unit) {
    // 행동 불가(기절·빙결 등 skipTurn) — 게이지 변화 무시·턴 스킵 판정
    for (let i = 0; i < unit.statuses.length; i++) {
      const d = defOfFromUnit(unit, unit.statuses[i].statusId);
      if (d && d.skipTurn) return true;
    }
    return false;
  }
  // unit 에는 sim 참조를 붙이지 않는다(core 순수성) — sim 이 있으면 sim.data.statusDefs, 없으면 unit._statusDefs(빌드 시 미부착)
  function defOfFromUnit(unit, statusId) {
    const map = unit._statusDefs || (unit.sim && unit.sim.data && unit.sim.data.statusDefs);
    return map ? map[statusId] : null;
  }
  function isSkipTurn(sim, unit) {
    for (let i = 0; i < unit.statuses.length; i++) {
      const d = defOf(sim, unit.statuses[i].statusId);
      if (d && d.skipTurn) return true;
    }
    return false;
  }
  function isSilenced(sim, unit) {
    for (let i = 0; i < unit.statuses.length; i++) {
      const d = defOf(sim, unit.statuses[i].statusId);
      if (d && d.blockSkills) return true;
    }
    return false;
  }

  /* 상태 부여. opts: { turns, stacks, sourceUid, value, silent } */
  function apply(sim, unit, statusId, opts) {
    opts = opts || {};
    const d = defOf(sim, statusId);
    if (!d || !unit || !unit.alive) return null;
    if (Array.isArray(unit.immune) && unit.immune.indexOf(statusId) >= 0) {
      sim.emit('statusResist', { target: unit.uid, statusId: statusId, reason: 'immune' });
      return null;
    }
    let turns = opts.turns != null ? opts.turns : (sim.rules.status && sim.rules.status.defaultTurns) || 3;
    if (d.stackable) turns = opts.turns != null ? opts.turns : 0;   // 인장은 턴 감소 없음(0 = 영구)
    const ex = find(unit, statusId);
    if (ex) {
      if (d.stackable) {
        const max = opts.maxStacks != null ? opts.maxStacks : (d.maxStacks || 1);
        const before = ex.stacks;
        ex.stacks = Math.min(max, ex.stacks + (opts.stacks || 1));
        ex.turns = Math.max(ex.turns, turns);
        if (opts.value != null) ex.value = Math.max(ex.value || 0, opts.value);
        sim.emit('stackChange', { target: unit.uid, statusId: statusId, before: before, after: ex.stacks, stacks: ex.stacks });
      } else {
        ex.turns = Math.max(ex.turns, turns);
        if (opts.value != null) ex.value = Math.max(ex.value || 0, opts.value);
        sim.emit('statusAdd', { target: unit.uid, statusId: statusId, turns: ex.turns, stacks: ex.stacks, refresh: true });
      }
    } else {
      const inst = { statusId: statusId, stacks: opts.stacks || 1, turns: turns, sourceUid: opts.sourceUid || null, value: opts.value != null ? opts.value : null };
      unit.statuses.push(inst);
      sim.emit('statusAdd', { target: unit.uid, statusId: statusId, turns: inst.turns, stacks: inst.stacks });
    }
    if (statusId === 'shield') {
      const cur = find(unit, 'shield');
      unit.shield = cur && cur.value ? cur.value : 0;
    }
    return find(unit, statusId);
  }

  function remove(sim, unit, statusId) {
    const i = unit.statuses.findIndex(s => s.statusId === statusId);
    if (i < 0) return false;
    unit.statuses.splice(i, 1);
    if (statusId === 'shield') unit.shield = 0;
    sim.emit('statusRemove', { target: unit.uid, statusId: statusId, reason: 'removed' });
    return true;
  }

  /* 자기 턴 종료 시: 지속 턴 감소(생성자 기준 근사 = 자기 턴 종료마다 1) */
  function tickTurnEnd(sim, unit) {
    const removed = [];
    for (let i = unit.statuses.length - 1; i >= 0; i--) {
      const s = unit.statuses[i];
      if (s.statusId === 'shield' && s.value && unit.shield > 0) { /* shield 도 턴 감소 */ }
      if (s.turns > 0) {
        s.turns -= 1;
        if (s.turns <= 0) { removed.push(s.statusId); unit.statuses.splice(i, 1); if (s.statusId === 'shield') unit.shield = 0; sim.emit('statusRemove', { target: unit.uid, statusId: s.statusId, reason: 'expired' }); }
      }
    }
    return removed;
  }

  /* mods 합산 — stat 별 배율(factor)과 평탄값(flat) */
  function statMods(sim, unit, stat) {
    let pct = 0, flat = 0;
    if (!unit || !unit.statuses.length) return { factor: 1, flat: 0 };
    for (let i = 0; i < unit.statuses.length; i++) {
      const s = unit.statuses[i]; const d = defOf(sim, s.statusId); if (!d || !d.mods) continue;
      for (let j = 0; j < d.mods.length; j++) {
        const m = d.mods[j]; if (m.stat !== stat) continue;
        const mult = m.perStack ? (s.stacks || 1) : 1;
        if (m.pct != null) pct += m.pct * mult;
        if (m.flat != null) flat += m.flat * mult;
      }
    }
    return { factor: 1 + pct, flat: flat };
  }
  /* 특수 버킷(damageTaken / damageDealt) pct 합 */
  function bucketPct(sim, unit, stat) {
    let pct = 0;
    if (!unit || !unit.statuses.length) return 0;
    for (let i = 0; i < unit.statuses.length; i++) {
      const s = unit.statuses[i]; const d = defOf(sim, s.statusId); if (!d || !d.mods) continue;
      for (let j = 0; j < d.mods.length; j++) {
        const m = d.mods[j]; if (m.stat !== stat) continue;
        const mult = m.perStack ? (s.stacks || 1) : 1;
        if (m.pct != null) pct += m.pct * mult;
      }
    }
    return pct;
  }

  D.core.status = {
    defOf: defOf, find: find, has: has, hasCC: hasCC, isSkipTurn: isSkipTurn, isSilenced: isSilenced,
    apply: apply, remove: remove, tickTurnEnd: tickTurnEnd, statMods: statMods, bucketPct: bucketPct,
  };
})();
