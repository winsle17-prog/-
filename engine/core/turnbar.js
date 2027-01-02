'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/turnbar.js — 속도 기반 행동 게이지(턴 바)
   · gauge ∈ [0, 100) 정상, 매 틱 gauge += effSpd × tickScale
   · gauge ≥ 100 → 행동 가능 큐. 행동 후 gauge -= 100 (초과분 보존)
   · 동시 도달 정렬: ① 실효 속도 높은 쪽 → ② 아군 우선 → ③ 슬롯 번호 순
   · 게이지 조작은 % 가감만(pushGauge / pullGauge). 행동 불가(제어)는 무시.
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};

  function effSpd(sim, unit) {
    const st = D.core.status;
    const m = st.statMods(sim, unit, 'spd');
    let v = (unit.spd || 1) * m.factor + m.flat;
    const bonus = sim.statBonus && sim.statBonus[unit.uid] && sim.statBonus[unit.uid].spd || 0;
    v += bonus;
    const floor = (sim.rules.gauge && sim.rules.gauge.speedFloor) || 1;
    return Math.max(floor, v);
  }

  function tieRank(a, b, sim) {
    const sa = effSpd(sim, a), sb = effSpd(sim, b);
    if (sb !== sa) return sb - sa;                        // ① 실효 속도 높은 쪽
    if (a.side !== b.side) return a.side === 'ally' ? -1 : 1; // ② 아군 우선
    return (a.slot || 0) - (b.slot || 0);                 // ③ 슬롯 번호
  }
  function sortReady(sim, list) { return list.slice().sort((a, b) => tieRank(a, b, sim)); }

  /* 1 논리 틱 진행. dtMs 기본 1000/60. 새로 100 에 닿은 유닛을 큐에 넣는다. */
  function tick(sim, dtMs) {
    const rules = sim.rules;
    const dt = dtMs == null ? 1000 / 60 : dtMs;
    const scale = (rules.gauge.tickScale != null ? rules.gauge.tickScale : 1 / 60) * (dt / (1000 / 60));
    const max = rules.gauge.max || 100;
    const fresh = [];
    const units = sim.order;
    for (let i = 0; i < units.length; i++) {
      const u = sim.units[units[i]];
      if (!u.alive) continue;
      if (sim.queue.indexOf(u.uid) >= 0 || u.uid === sim.active) continue;
      u.gauge += effSpd(sim, u) * scale;
      if (u.gauge >= max) fresh.push(u);
    }
    if (fresh.length) {
      const sorted = sortReady(sim, fresh);
      for (let i = 0; i < sorted.length; i++) {
        if (sim.queue.indexOf(sorted[i].uid) < 0) {
          sim.queue.push(sorted[i].uid);
          emitGauge(sim, sorted[i], 0, 'ready');
        }
      }
    }
    return sim.queue.length ? sim.units[sim.queue[0]] : null;
  }

  function emitGauge(sim, unit, delta, reason) {
    sim.emit('gaugeChange', { target: unit.uid, gauge: Math.round(unit.gauge * 100) / 100, delta: delta || 0, reason: reason || 'tick' });
  }

  /* +pct%p (게이지 최대치 기준. 30 → +30). 최대 100 으로 자른다. 제어 상태는 무시. */
  function pushGauge(sim, unit, pct, reason) {
    if (!unit || !unit.alive) return 0;
    const st = D.core.status;
    if (st.isSkipTurn(sim, unit)) { sim.emit('gaugeChange', { target: unit.uid, gauge: Math.round(unit.gauge * 100) / 100, delta: 0, reason: 'blocked_cc' }); return 0; }
    const max = sim.rules.gauge.max || 100;
    const before = unit.gauge;
    unit.gauge = Math.min(max, unit.gauge + (max * (pct || 0)) / 100);
    const delta = unit.gauge - before;
    emitGauge(sim, unit, delta, reason || 'push');
    if (unit.gauge >= max && sim.queue.indexOf(unit.uid) < 0 && unit.uid !== sim.active) {
      // 100 도달 → 큐 정렬(동시 도달 tie-break)
      sim.queue.push(unit.uid);
      const newly = [unit];
      const ready = sim.queue.map(uid => sim.units[uid]);
      const sorted = sortReady(sim, ready.filter(u => u.gauge >= max));
      const rest = sim.queue.filter(uid => sim.units[uid].gauge < max);
      sim.queue = rest.concat(sorted.map(u => u.uid));
    }
    return delta;
  }
  /* -pct%p (0 미만은 0) */
  function pullGauge(sim, unit, pct, reason) {
    if (!unit || !unit.alive) return 0;
    const st = D.core.status;
    if (st.isSkipTurn(sim, unit)) { sim.emit('gaugeChange', { target: unit.uid, gauge: Math.round(unit.gauge * 100) / 100, delta: 0, reason: 'blocked_cc' }); return 0; }
    const max = sim.rules.gauge.max || 100;
    const before = unit.gauge;
    unit.gauge = Math.max(0, unit.gauge - (max * (pct || 0)) / 100);
    const delta = unit.gauge - before;
    emitGauge(sim, unit, delta, reason || 'pull');
    if (unit.gauge < max) {
      const i = sim.queue.indexOf(unit.uid);
      if (i >= 0) sim.queue.splice(i, 1);
    }
    return delta;
  }

  /* 행동 완료: 초과분 보존 */
  function consumeTurn(sim, unit) {
    const max = sim.rules.gauge.max || 100;
    unit.gauge = Math.max(0, unit.gauge - max);
    if (unit.gauge <= 0.0001) unit.gauge = 0;
  }
  function dequeue(sim, uid) {
    const i = sim.queue.indexOf(uid);
    if (i >= 0) sim.queue.splice(i, 1);
  }

  D.core.turnbar = { effSpd: effSpd, tieRank: tieRank, sortReady: sortReady, tick: tick, pushGauge: pushGauge, pullGauge: pullGauge, consumeTurn: consumeTurn, dequeue: dequeue };
})();
