'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/damage.js — 데미지 파이프라인 (설계서 §1.4)
   한 타격 = 1 파이프라인:
     ① 스탯 스냅샷(기본 + 상태 버프/디버프 + statBonus)
     ② 기초 피해: atk × scale × mult × (1 − def/(def+K)) × 변동(0.93~1.07)
     ③ 배율 버킷(곱): 받는 피해(weak 등) × 주는 피해(분노의 불꽃 등)
        × 조건부 배율(OnBeforeAttack/OnDamageCalc 훅) × 치명(×critDmg)
     ④ 방어 관통(ignoreDefPct) ⑤ 피해 유형 ⑥ 흡수(보호막) → HP → 초과 피해 기록
     ⑦ OnHit / OnCrit / OnDamaged / OnKill / OnDeath 훅
   난수 호출 순서: 변동 → 치명 → (훅 내부 rng) — 시드 시 결정론.
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};
  const C = D.core;

  function bonus(sim, unit, stat) {
    return (sim.statBonus && sim.statBonus[unit.uid] && sim.statBonus[unit.uid][stat]) || 0;
  }
  function effStat(sim, unit, stat) {
    if (!unit) return 0;
    const base = unit[stat] != null ? unit[stat] : 0;
    const m = C.status.statMods(sim, unit, stat);
    let v = base * m.factor + m.flat + bonus(sim, unit, stat);
    if (stat === 'spd') v = Math.max((sim.rules.gauge && sim.rules.gauge.speedFloor) || 1, v);
    return v;
  }

  function emitDamageEvent(sim, e) {
    return sim.emit('damage', e);
  }

  /* 유닛 사망 처리 + OnKill/OnDeath 훅 */
  function killUnit(sim, unit, killer, meta) {
    if (!unit || !unit.alive) return;
    meta = meta || {};
    unit.alive = false; unit.hp = 0; unit.deathTick = sim.tick;
    sim.emit('death', { actor: killer ? killer.uid : null, target: unit.uid, skillId: meta.skillId || null, hitIndex: meta.hitIndex || 0, meta: { overkill: meta.overkill || 0 } });
    if (killer) sim.emit('kill', { actor: killer.uid, target: unit.uid, skillId: meta.skillId || null, amount: unit.maxHp, meta: { overkill: meta.overkill || 0 } });
    const hctx = { actor: killer || null, target: unit, skill: null, hitIndex: meta.hitIndex || 0, damage: { amount: meta.raw || 0, overkill: meta.overkill || 0, absorbed: 0, damageType: meta.damageType || 'direct' }, event: { targetDied: true, overkill: meta.overkill || 0 } };
    C.hooks.dispatch(sim, 'OnKill', hctx);
    C.hooks.dispatch(sim, 'OnDeath', hctx);
  }

  /* 메인 파이프라인. opts:
     { actor, target, skill, hitIndex, multOverride, ignoreDefPct, damageType, canCrit,
       fixedAmount, extraMul, source, skillId } */
  function calcAndApply(sim, opts) {
    const o = opts || {};
    const actor = o.actor || null, target = o.target || null, skill = o.skill || null;
    const rules = sim.rules;
    if (!target || !target.alive) return { amount: 0, crit: false, absorbed: 0, overkill: 0, hpAfter: target ? target.hp : 0, died: false };
    const hitIndex = o.hitIndex || 0;
    const dmgDef = (skill && skill.damage) || {};
    const damageType = o.damageType || dmgDef.damageType || 'direct';
    const scale = o.scale || dmgDef.scale || 'atk';
    const mult = o.multOverride != null ? o.multOverride : (dmgDef.mult != null ? dmgDef.mult : 1);
    const skillId = o.skillId || (skill ? skill.id : null);

    // ① 스탯 스냅샷
    const atk = actor ? effStat(sim, actor, scale) : 0;
    const defRaw = effStat(sim, target, 'def');

    // rng 1: 변동(0.93~1.07)
    const variance = rules.damage.varianceMin + sim.rng() * (rules.damage.varianceMax - rules.damage.varianceMin);
    // rng 2: 치명 (실제·고정 피해는 치명 불가)
    const canCrit = o.canCrit !== false && damageType !== 'true' && damageType !== 'fixed';
    const critChance = canCrit && actor ? Math.max(0, Math.min(1, (actor.crit || 0))) : 0;
    const crit = canCrit && !!actor && sim.rng() < critChance;

    // 훅: OnBeforeAttack → OnDamageCalc (조건부 배율·관통)
    const calc = { mul: 1, ignoreDefPct: o.ignoreDefPct || 0, crit: crit, damageType: damageType, atk: atk, def: defRaw, actor: actor, target: target, skill: skill };
    const hctx = { actor: actor, target: target, skill: skill, hitIndex: hitIndex, crit: crit, calc: calc, event: {}, damage: null };
    if (actor) C.hooks.dispatch(sim, 'OnBeforeAttack', hctx);
    C.hooks.dispatch(sim, 'OnDamageCalc', hctx);

    // ② 기초 피해 (④ 방어 관통 반영)
    const defEff = Math.max(0, defRaw * (1 - calc.ignoreDefPct));
    const defConst = rules.damage.defConst;
    let base = atk * mult * (1 - defEff / (defEff + defConst)) * variance;

    // ③ 배율 버킷(곱연산)
    const takenPct = C.status.bucketPct(sim, target, 'damageTaken');
    const dealtPct = actor ? C.status.bucketPct(sim, actor, 'damageDealt') : 0;
    const critMul = crit ? (actor && actor.critDmg != null ? actor.critDmg : rules.damage.critDmg) : 1;
    let bucket = 1;
    bucket *= (1 + takenPct);
    bucket *= (1 + dealtPct);
    bucket *= calc.mul;
    bucket *= critMul;
    if (o.extraMul) bucket *= o.extraMul;
    let dmg = Math.max(rules.damage.minDamage, Math.round(base * bucket));
    if (o.fixedAmount != null) dmg = Math.max(rules.damage.minDamage, Math.round(o.fixedAmount));

    // ⑥ 흡수 → HP → 초과 피해
    let rest = dmg, absorbed = 0;
    if (target.shield > 0) {
      absorbed = Math.min(target.shield, rest);
      target.shield -= absorbed; rest -= absorbed;
      const shInst = C.status.find(target, 'shield');
      if (shInst) { shInst.value = Math.max(0, shInst.value - absorbed); if (shInst.value <= 0) C.status.remove(sim, target, 'shield'); }
      if (target.shield <= 0) target.shield = 0;
    }
    const hpBefore = target.hp;
    const overkill = rest > hpBefore ? rest - hpBefore : 0;
    const loss = Math.min(hpBefore, rest);
    target.hp = Math.max(0, hpBefore - rest);
    target.dmgTaken = (target.dmgTaken || 0) + loss;
    if (actor && actor.alive) actor.dmgDealt = (actor.dmgDealt || 0) + loss;

    emitDamageEvent(sim, {
      actor: actor ? actor.uid : null, target: target.uid, skillId: skillId, hitIndex: hitIndex,
      amount: loss, raw: dmg, crit: crit, damageType: damageType, hpAfter: target.hp,
      meta: { overkill: overkill, absorbed: absorbed, source: o.source || 'skill' },
    });

    let died = false;
    if (target.hp <= 0 && target.alive) {
      died = true;
      killUnit(sim, target, actor, { overkill: overkill, damageType: damageType, skillId: skillId, hitIndex: hitIndex, raw: dmg });
    }

    // ⑦ OnHit / OnCrit / OnDamaged
    const post = { actor: actor, target: target, skill: skill, hitIndex: hitIndex, crit: crit, calc: calc, event: { targetDied: died, overkill: overkill }, damage: { amount: loss, raw: dmg, absorbed: absorbed, overkill: overkill, damageType: damageType } };
    C.hooks.dispatch(sim, 'OnHit', post);
    if (crit) C.hooks.dispatch(sim, 'OnCrit', post);
    if (target.alive) C.hooks.dispatch(sim, 'OnDamaged', post);

    return { amount: loss, raw: dmg, crit: crit, absorbed: absorbed, overkill: overkill, hpAfter: target.hp, died: died };
  }

  /* 방어 감쇄만 적용한 고정 피해(전이·추가 피해). 치명·OnBeforeAttack 없음. */
  function spreadDamage(sim, opts) {
    const o = opts || {};
    const actor = o.actor || null;
    let total = 0;
    for (let i = 0; i < o.targets.length; i++) {
      const t = o.targets[i];
      if (!t.alive) continue;
      const def = effStat(sim, t, 'def');
      const mitigated = Math.max(1, Math.round(o.amountEach * (1 - def / (def + sim.rules.damage.defConst))));
      total += applyDirect(sim, { actor: actor, target: t, amount: mitigated, damageType: o.damageType || 'indirect', skillId: o.skillId || 'spread:overkill', source: 'spreadOverkill', rawOverride: mitigated });
    }
    return total;
  }

  /* 직접 피해 적용(보호막→HP→초과→죽음). 치명 없음. 훅은 OnDamaged 만(eventTarget 생존 시). */
  function applyDirect(sim, opts) {
    const o = opts || {};
    const actor = o.actor || null, target = o.target;
    if (!target || !target.alive) return 0;
    let dmg = Math.max(sim.rules.damage.minDamage, Math.round(o.amount || 1));
    let rest = dmg, absorbed = 0;
    if (target.shield > 0) {
      absorbed = Math.min(target.shield, rest); target.shield -= absorbed; rest -= absorbed;
      const shInst = C.status.find(target, 'shield');
      if (shInst) { shInst.value = Math.max(0, shInst.value - absorbed); if (shInst.value <= 0) C.status.remove(sim, target, 'shield'); }
      if (target.shield <= 0) target.shield = 0;
    }
    const hpBefore = target.hp;
    const overkill = rest > hpBefore ? rest - hpBefore : 0;
    const loss = Math.min(hpBefore, rest);
    target.hp = Math.max(0, hpBefore - rest);
    target.dmgTaken = (target.dmgTaken || 0) + loss;
    if (actor && actor.alive) actor.dmgDealt = (actor.dmgDealt || 0) + loss;
    emitDamageEvent(sim, {
      actor: actor ? actor.uid : null, target: target.uid, skillId: o.skillId || null, hitIndex: o.hitIndex || 0,
      amount: loss, raw: o.rawOverride != null ? o.rawOverride : dmg, crit: false, damageType: o.damageType || 'indirect', hpAfter: target.hp,
      meta: { overkill: overkill, absorbed: absorbed, source: o.source || 'direct' },
    });
    let died = false;
    if (target.hp <= 0 && target.alive) {
      died = true;
      killUnit(sim, target, actor, { overkill: overkill, damageType: o.damageType || 'indirect', skillId: o.skillId, raw: dmg });
    }
    return loss;
  }

  /* 지속 피해(중독 등): 매 턴 시작 시 최대 생명 × perTurnPct. 보호막 무시. */
  function dotDamage(sim, unit, statusId, perTurnPct) {
    if (!unit.alive) return 0;
    const dmg = Math.max(1, Math.round(unit.maxHp * perTurnPct));
    const hpBefore = unit.hp;
    const loss = Math.min(hpBefore, dmg);
    unit.hp = Math.max(0, hpBefore - dmg);
    sim.emit('damage', { actor: null, target: unit.uid, skillId: 'dot:' + statusId, hitIndex: 0, amount: loss, raw: dmg, crit: false, damageType: 'indirect', hpAfter: unit.hp, meta: { overkill: Math.max(0, dmg - hpBefore), absorbed: 0, source: 'dot' } });
    if (unit.hp <= 0 && unit.alive) killUnit(sim, unit, null, { overkill: Math.max(0, dmg - hpBefore), damageType: 'indirect', skillId: 'dot:' + statusId });
    return loss;
  }

  D.core.damage = { effStat: effStat, calcAndApply: calcAndApply, spreadDamage: spreadDamage, applyDirect: applyDirect, dotDamage: dotDamage, killUnit: killUnit };
})();
