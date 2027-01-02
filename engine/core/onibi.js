'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/onibi.js — 공유 도깨비불(최대 8)
   · 시작 rules.onibi.start(3) · 최대 max(8)
   · 아군 행동이 끝날 때마다 charge += chargePerAllyAction(1);
     charge == chargeMax(5) → charge = 0, 도깨비불 +gainOnFull(3)
   · 스킬 cost.onibi 만큼 소모(부족하면 사용 불가)
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};

  function start(sim) {
    const r = sim.rules.onibi;
    sim.onibi = Math.min(r.max, r.start);
    sim.onibiCharge = 0;
    sim.emit('onibiChange', { delta: sim.onibi, onibi: sim.onibi, reason: 'start' });
  }
  function gain(sim, amount, reason, sourceUid) {
    const r = sim.rules.onibi;
    const before = sim.onibi;
    sim.onibi = Math.max(0, Math.min(r.max, sim.onibi + (amount || 0)));
    const delta = sim.onibi - before;
    if (delta !== 0) sim.emit('onibiChange', { delta: delta, onibi: sim.onibi, reason: reason || 'effect', actor: sourceUid || null });
    return delta;
  }
  function canAfford(sim, cost) { return sim.onibi >= (cost || 0); }
  function spend(sim, cost, reason, actorUid) {
    if ((cost || 0) <= 0) return true;
    if (sim.onibi < cost) return false;
    sim.onibi -= cost;
    sim.emit('onibiChange', { delta: -cost, onibi: sim.onibi, reason: reason || 'skill', actor: actorUid || null });
    return true;
  }
  /* 아군 턴 종료 시 호출 — charge 게이지가 차면 도깨비불 획득 */
  function onAllyActionEnd(sim, actorUid) {
    const r = sim.rules.onibi;
    sim.onibiCharge += (r.chargePerAllyAction != null ? r.chargePerAllyAction : 1);
    if (sim.onibiCharge >= (r.chargeMax || 5)) {
      sim.onibiCharge = 0;
      gain(sim, r.gainOnFull != null ? r.gainOnFull : 3, 'charge', actorUid);
      return true;
    }
    return false;
  }
  /* UI 용 진행률 0..1 */
  function progress(sim) {
    const r = sim.rules.onibi;
    return Math.max(0, Math.min(1, sim.onibiCharge / (r.chargeMax || 5)));
  }
  D.core.onibi = { start: start, gain: gain, spend: spend, canAfford: canAfford, onAllyActionEnd: onAllyActionEnd, progress: progress };
})();
