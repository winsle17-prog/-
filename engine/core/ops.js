'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/ops.js — op 레지스트리 (데이터는 이름·파라미터만)
   dealDamage · spreadOverkill · extraDamage · heal · mulHeal · addShield ·
   applyStatus · removeStatus · addStack · consumeStack · addStat · mulDamage ·
   gainOnibi · consumeOnibi · pushGauge · pullGauge · extraTurn · cooperate ·
   counter · taunt · ignoreDef · consumeHp · log
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};
  const H = D.core.hooks;
  const C = D.core;

  function otherSide(side) { return side === 'ally' ? 'enemy' : 'ally'; }
  function aliveOfSide(sim, side) {
    return sim.order.map(uid => sim.units[uid]).filter(u => u.alive && u.side === side);
  }
  function ownerOf(ctx, sim) { return ctx.owner || ctx.actor || (ctx.skill && ctx.actor) || null; }

  /* op 대상 해석: target 문자열/유닛/미지정 */
  function resolveTargets(sim, ctx, spec) {
    const actor = ctx.actor || ctx.owner || null;
    const owner = ctx.owner || actor;
    if (spec == null) return ctx.target ? [ctx.target] : [];
    if (typeof spec === 'object' && spec.uid) return spec.alive === false ? [] : [spec];
    if (sim.units[spec]) { const u = sim.units[spec]; return u.alive ? [u] : []; }
    const baseSide = actor ? actor.side : (owner ? owner.side : 'ally');
    switch (spec) {
      case 'eventTarget': case 'target': return ctx.target && ctx.target.alive ? [ctx.target] : [];
      case 'eventActor': case 'attacker': return ctx.actor && ctx.actor.alive ? [ctx.actor] : [];
      case 'self': return owner && owner.alive ? [owner] : [];
      case 'actor': return actor && actor.alive ? [actor] : [];
      case 'enemyAll': return aliveOfSide(sim, otherSide(baseSide));
      case 'enemyOther': { const t = ctx.target; return aliveOfSide(sim, otherSide(baseSide)).filter(u => u !== t); }
      case 'allyAll': return aliveOfSide(sim, baseSide);
      case 'allyOther': return aliveOfSide(sim, baseSide).filter(u => u !== owner);
      case 'enemySingle': {
        const foes = aliveOfSide(sim, otherSide(baseSide));
        if (!foes.length) return [];
        if (baseSide === 'enemy') {
          const taunt = aliveOfSide(sim, 'ally').find(a => C.status.has(a, 'taunt'));
          if (taunt) return [taunt];
          return [foes.slice().sort((a, b) => a.hp - b.hp)[0]];
        }
        return [foes.slice().sort((a, b) => a.hp - b.hp)[0]];
      }
      default: return ctx.target && ctx.target.alive ? [ctx.target] : [];
    }
  }

  /* ---- 도깨비불 ---- */
  H.registerOp('gainOnibi', function (sim, ctx, p) {
    let amount = p.amount != null ? p.amount : 1;
    if (ctx.owner && ctx.owner.awakened && p.awakenAmount != null) amount = p.awakenAmount;
    if (p.chance != null && sim.rng() >= p.chance) return 0;
    return C.onibi.gain(sim, amount, p.reason || 'effect', ctx.owner ? ctx.owner.uid : null);
  });
  H.registerOp('consumeOnibi', function (sim, ctx, p) {
    return C.onibi.spend(sim, p.amount || 0, 'effect', ctx.actor ? ctx.actor.uid : null);
  });

  /* ---- 생명 소모(보호막 무시) ---- */
  H.registerOp('consumeHp', function (sim, ctx, p) {
    const u = ctx.actor || ctx.owner; if (!u || !u.alive) return 0;
    const loss0 = Math.max(1, Math.round(u.maxHp * (p.pct || 0.1)));
    const nh = Math.max(1, u.hp - loss0);
    const loss = u.hp - nh; u.hp = nh;
    sim.emit('hpLoss', { actor: u.uid, target: u.uid, amount: loss, hpAfter: u.hp, reason: 'cost' });
    return loss;
  });

  /* ---- 상태이상 ---- */
  H.registerOp('applyStatus', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'eventTarget');
    const src = ctx.actor || ctx.owner || null;
    let applied = 0;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]; if (!t.alive) continue;
      const minC = (sim.rules.effect && sim.rules.effect.minChance) || 0.05;
      let chance = p.chance != null ? p.chance : 1;
      if (chance < 1) {
        chance = Math.max(minC, Math.min(1, chance * (1 + ((src && src.hit) || 0)) * (1 - ((t.res) || 0))));
        if (sim.rng() >= chance) continue;
      }
      const inst = C.status.apply(sim, t, p.statusId, { turns: p.turns, stacks: p.stacks || 1, sourceUid: src ? src.uid : null });
      if (inst) applied++;
    }
    return applied;
  });
  H.registerOp('removeStatus', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'eventTarget');
    targets.forEach(t => C.status.remove(sim, t, p.statusId));
  });
  H.registerOp('addStack', function (sim, ctx, p) {
    const u = ctx.owner || ctx.actor; if (!u || !u.alive) return;
    C.status.apply(sim, u, p.statusId, { stacks: p.stacks || 1, maxStacks: p.maxStacks, turns: 0, sourceUid: u.uid });
  });
  H.registerOp('consumeStack', function (sim, ctx, p) {
    const u = ctx.owner || ctx.actor; if (!u) return;
    const inst = C.status.find(u, p.statusId); if (!inst) return;
    inst.stacks = Math.max(0, inst.stacks - (p.stacks || 1));
    if (inst.stacks <= 0) C.status.remove(sim, u, p.statusId);
    else sim.emit('stackChange', { target: u.uid, statusId: p.statusId, after: inst.stacks, stacks: inst.stacks });
  });
  H.registerOp('taunt', function (sim, ctx, p) {
    const u = ctx.owner || ctx.actor; if (u) C.status.apply(sim, u, 'taunt', { turns: p.turns || 2, sourceUid: u.uid });
  });

  /* ---- 보호막 ---- */
  H.registerOp('addShield', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'self');
    const src = ctx.owner || ctx.actor || null;
    let total = 0;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]; if (!t.alive) continue;
      const pct = p.pctTargetMaxHp != null ? p.pctTargetMaxHp : (p.pctSelfMaxHp != null ? p.pctSelfMaxHp : (p.pct != null ? p.pct : 0.1));
      const amt = Math.max(1, Math.round(t.maxHp * pct));
      C.status.apply(sim, t, 'shield', { turns: p.turns || 3, value: amt, sourceUid: src ? src.uid : null });
      sim.emit('shield', { actor: src ? src.uid : null, target: t.uid, amount: amt, hpAfter: t.hp });
      total += amt;
    }
    return total;
  });

  /* ---- 회복 ---- */
  H.registerOp('heal', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'self');
    const src = ctx.owner || ctx.actor || null;
    let total = 0;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]; if (!t.alive) continue;
      let amt = Math.max(1, Math.round(t.maxHp * (p.pctTargetMaxHp || p.pct || 0.2) + (src ? (src.atk || 0) * (p.atkRatio || 0) : 0)));
      if (p.mult) amt = Math.round(amt * p.mult);
      const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + amt); amt = t.hp - before;
      sim.emit('heal', { actor: src ? src.uid : null, target: t.uid, amount: amt, hpAfter: t.hp });
      total += amt;
    }
    return total;
  });
  H.registerOp('mulHeal', function (sim, ctx, p) {
    // OnHeal 훅에서 ctx.healAmount 배율 (M2 어혼 나무요괴)
    if (ctx.healAmount != null) { const low = ctx.target && (ctx.target.hp / ctx.target.maxHp) <= (p.lowHpThreshold || 0.2); ctx.healAmount = Math.round(ctx.healAmount * (low ? (p.lowHpValue || 1.5) : (p.value || 1.2))); }
  });

  /* ---- 스탯·배율 보정 (OnStatCalc / OnDamageCalc) ---- */
  H.registerOp('addStat', function (sim, ctx, p) {
    const u = ctx.owner; if (!u) return;
    if (sim.statBonus && sim.statBonus[u.uid]) sim.statBonus[u.uid][p.stat] = (sim.statBonus[u.uid][p.stat] || 0) + (p.value || 0);
  });
  H.registerOp('mulDamage', function (sim, ctx, p) {
    if (ctx.calc) ctx.calc.mul *= (p.value != null ? p.value : 1);
  });
  H.registerOp('ignoreDef', function (sim, ctx, p) {
    if (ctx.calc) ctx.calc.ignoreDefPct = Math.max(ctx.calc.ignoreDefPct || 0, p.pct || 0);
  });

  /* ---- 게이지 조작 ---- */
  H.registerOp('pushGauge', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'allyAll');
    const out = [];
    targets.forEach(t => { const d = C.turnbar.pushGauge(sim, t, p.pct != null ? p.pct : 30, 'effect'); out.push({ uid: t.uid, delta: d, gauge: t.gauge }); });
    return out;
  });
  H.registerOp('pullGauge', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'enemyAll');
    const out = [];
    targets.forEach(t => { const d = C.turnbar.pullGauge(sim, t, p.pct != null ? p.pct : 30, 'effect'); out.push({ uid: t.uid, delta: d, gauge: t.gauge }); });
    return out;
  });
  H.registerOp('extraTurn', function (sim, ctx, p) {
    const targets = resolveTargets(sim, ctx, p.target || 'self');
    targets.forEach(t => {
      if (!t.alive) return;
      t.gauge = sim.rules.gauge.max;
      if (sim.queue.indexOf(t.uid) < 0) sim.queue.unshift(t.uid);
      sim.emit('extraTurn', { target: t.uid, gauge: t.gauge });
      sim.emit('gaugeChange', { target: t.uid, gauge: t.gauge, delta: 0, reason: 'extraTurn' });
    });
  });

  /* ---- 초과 피해 전이 (화풀이) ---- */
  H.registerOp('spreadOverkill', function (sim, ctx, p) {
    const dmgMod = D.core.damage;
    const actor = ctx.actor || ctx.owner;
    const overkill = (ctx.event && ctx.event.overkill) || (ctx.damage && ctx.damage.overkill) || 0;
    if (!actor || overkill <= 0) return 0;
    let base = Math.round(overkill * (p.rate != null ? p.rate : 0.5));
    if (base < 1) base = 1;
    let targets = resolveTargets(sim, ctx, p.target || 'enemyAll');
    if (p.excludeTarget && ctx.target) targets = targets.filter(t => t !== ctx.target);
    targets = targets.filter(t => t.alive);
    if (!targets.length) return 0;
    const skillId = p.skillId || 'spread:overkill';
    sim.emit('extraDamage', { actor: actor.uid, skillId: skillId, target: null, amount: base, damageType: p.damageType || 'indirect', meta: { overkill: overkill, rate: p.rate, targets: targets.map(t => t.uid) } });
    return dmgMod.spreadDamage(sim, { actor: actor, targets: targets, amountEach: base, damageType: p.damageType || 'indirect', skillId: skillId });
  });

  /* ---- 추가 피해 (예: 침녀) ---- */
  H.registerOp('extraDamage', function (sim, ctx, p) {
    const dmgMod = D.core.damage;
    const owner = ctx.owner || ctx.actor; const t = ctx.target;
    if (!owner || !t || !t.alive) return 0;
    if (p.chance != null && sim.rng() >= p.chance) return 0;
    let dmg = Math.round(t.maxHp * (p.pctTargetMaxHp || 0));
    if (p.capAtkRatio) dmg = Math.min(dmg, Math.round((owner.atk || 0) * p.capAtkRatio));
    return dmgMod.applyDirect(sim, { actor: owner, target: t, amount: Math.max(1, dmg), damageType: 'indirect', skillId: 'extra:damage', source: 'extraDamage' });
  });
  H.registerOp('dealDamage', function (sim, ctx, p) {
    const dmgMod = D.core.damage;
    const targets = resolveTargets(sim, ctx, p.target || 'eventTarget');
    let total = 0;
    targets.forEach(t => { total += dmgMod.applyDirect(sim, { actor: ctx.actor || ctx.owner, target: t, amount: Math.max(1, Math.round(p.amount || 1)), damageType: p.damageType || 'direct', skillId: p.skillId || 'effect:damage', source: 'op' }); });
    return total;
  });

  /* ---- 반격 대기(쟁) ---- */
  H.registerOp('counter', function (sim, ctx, p) {
    const owner = ctx.owner; const attacker = ctx.actor;
    if (!owner || !attacker || !owner.alive || !attacker.alive) return;
    if (p.chance != null && sim.rng() >= p.chance) return;
    (sim.pendingCounters = sim.pendingCounters || []).push({ unitUid: owner.uid, targetUid: attacker.uid, skillSlot: p.skillSlot || 'basic' });
  });

  /* ---- 협공 (고획조 수사 등) ---- */
  H.registerOp('cooperate', function (sim, ctx, p) {
    const dmgMod = D.core.damage;
    const owner = ctx.owner; const target = ctx.target;
    if (!owner || !target || !owner.alive || !target.alive) return 0;
    if (p.chance != null && sim.rng() >= p.chance) return 0;
    const basicId = owner.skillIds && owner.skillIds[0];
    const sk = basicId ? sim.data.skills[basicId] : null;
    const mult = ((sk && sk.damage && sk.damage.mult) || 1) * (p.mult || 1);
    sim.emit('cooperate', { actor: owner.uid, target: target.uid, skillId: basicId || null });
    return dmgMod.calcAndApply(sim, { actor: owner, target: target, skill: sk, hitIndex: 0, multOverride: mult, canCrit: true, source: 'cooperate' }).amount;
  });

  H.registerOp('log', function (sim, ctx, p) {
    sim.emit('log', { msg: p.msg || '', level: p.level || 'info', actor: ctx.actor ? ctx.actor.uid : null });
  });

  D.core.ops = { resolveTargets: resolveTargets, aliveOfSide: aliveOfSide, otherSide: otherSide };
})();
