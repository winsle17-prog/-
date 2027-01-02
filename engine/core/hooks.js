'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/hooks.js — 이벤트 훅 버스 · op 레지스트리
   · 훅 이름: OnBattleStart/OnRoundStart/OnTurnStart/OnBeforeAction/OnCast/
     OnBeforeAttack/OnDamageCalc/OnHit/OnCrit/OnDamaged/OnKill/OnDeath/
     OnAfterAction/OnTurnEnd/OnGaugeChange/OnOnibiChange/OnStatusApplied/
     OnStatusRemoved/OnBattleEnd/OnHeal/OnStatCalc
   · 패시브(data/passives.json) → hook/priority/scope/unique/when/actions
   · when 조건 트리: {all:[...]} · {any:[...]} · {lhs,op,rhs} · {경로:{gte:..}}
     op: eq·ne·gt·gte·lt·lte·in·isSelf·chance
   · 처리(actions)는 ops/ 레지스트리(registerOp) — 데이터에는 op 이름·파라미터만
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};

  const OPS = {};
  function registerOp(name, fn) { OPS[name] = fn; }
  function getOp(name) { return OPS[name] || null; }
  function listOps() { return Object.keys(OPS); }

  /* ---------- 경로 해석 (ctx 기준) ---------- */
  function resolvePath(sim, ctx, path) {
    if (path === 'rng') return null;
    const parts = String(path).split('.');
    let cur = ctx;
    for (let i = 0; i < parts.length; i++) {
      const k = parts[i];
      if (cur == null) return undefined;
      if (k === 'hpPct' && cur && typeof cur === 'object' && cur.maxHp != null) { cur = cur.hp / cur.maxHp; continue; }
      if (k === 'hpRatio' && cur && typeof cur === 'object' && cur.maxHp != null) { cur = cur.hp / cur.maxHp; continue; }
      if (k === 'alive' && cur && typeof cur === 'object' && cur.hp != null) { cur = cur.alive; continue; }
      cur = cur[k];
    }
    return cur;
  }
  function cmp(op, a, b) {
    switch (op) {
      case 'eq': return a === b;
      case 'ne': return a !== b;
      case 'gt': return a > b;
      case 'gte': return a >= b;
      case 'lt': return a < b;
      case 'lte': return a <= b;
      case 'in': return Array.isArray(b) ? b.indexOf(a) >= 0 : false;
      default: return false;
    }
  }
  function evalCond(sim, ctx, cond) {
    if (cond == null) return true;
    if (typeof cond === 'boolean') return cond;
    if (Array.isArray(cond)) return cond.every(c => evalCond(sim, ctx, c));
    if (typeof cond !== 'object') return true;
    if (Array.isArray(cond.all)) return cond.all.every(c => evalCond(sim, ctx, c));
    if (Array.isArray(cond.any)) return cond.any.some(c => evalCond(sim, ctx, c));
    if (cond.lhs != null && cond.op) {
      const op = cond.op;
      if (op === 'isSelf') { const l = resolvePath(sim, ctx, cond.lhs); return !!l && l === ctx.owner; }
      if (op === 'chance') { const r = cond.rhs != null ? cond.rhs : 1; return sim.rng() < r; }
      const a = resolvePath(sim, ctx, cond.lhs), b = cond.rhs;
      return cmp(op, a, b);
    }
    // 객체형: { 'target.hpPct': {gte:0.7}, crit: true, defenderIsOwner: true }
    let ok = true;
    Object.keys(cond).forEach(k => {
      if (!ok) return;
      const v = cond[k];
      let lhs;
      if (k === 'crit') lhs = ctx.calc ? ctx.calc.crit : ctx.crit;
      else if (k === 'defenderIsOwner') { lhs = !!(ctx.owner && ctx.target === ctx.owner); }
      else if (k === 'actorIsOwner') { lhs = !!(ctx.owner && ctx.actor === ctx.owner); }
      else if (k === 'targetDied') { lhs = !!(ctx.event && ctx.event.targetDied); }
      else lhs = resolvePath(sim, ctx, k);
      if (v !== null && typeof v === 'object') {
        Object.keys(v).forEach(op => { if (!cmp(op, lhs, v[op])) ok = false; });
      } else if (typeof v === 'boolean') {
        if (!!lhs !== v) ok = false;
      } else if (lhs !== v) ok = false;
    });
    return ok;
  }

  /* ---------- 패시브 → 훅 모듈 빌드 ---------- */
  function buildModules(sim) {
    const mods = [];
    const data = sim.data;
    const seenUnique = {};
    let instSeq = 0;
    const allPassives = data.passives || [];
    for (let i = 0; i < allPassives.length; i++) {
      const p = allPassives[i];
      // 소유 유닛: 같은 defId 유닛(아군 다수 편성 가능). scope owner/team/battle 모두 소유 유닛 기준.
      const owners = sim.order.map(uid => sim.units[uid]).filter(u => u.defId === p.owner && u.alive);
      if (!owners.length) continue;
      for (let k = 0; k < owners.length; k++) {
        const u = owners[k];
        if (p.unique) { if (seenUnique[p.id]) continue; seenUnique[p.id] = 1; }
        mods.push({
          instId: 'm' + (++instSeq), def: p, owner: u, ownerUid: u.uid, ownerSlot: u.slot || 0,
          hook: p.hook, priority: p.priority || 0, scope: p.scope || 'owner', unique: !!p.unique,
          when: p.when || null, actions: p.actions || [], elseActions: p.elseActions || [],
          awaken: p.awaken || null,
        });
      }
    }
    sim.modules = mods;
    return mods;
  }

  /* ---------- 디스패치 ---------- */
  function dispatch(sim, hookName, ctx) {
    if (!sim.modules || !sim.modules.length) return 0;
    ctx = ctx || {};
    ctx.sim = sim; ctx.hook = hookName;
    if (!ctx.rng) ctx.rng = sim.rng;
    let fired = 0;
    const list = sim.modules.filter(m => m.hook === hookName);
    list.sort((a, b) => (b.priority - a.priority) || (a.ownerSlot - b.ownerSlot));
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const owner = m.owner;
      if (!owner) continue;
      if (!owner.alive && hookName !== 'OnDeath') continue;
      if (sim.activeModules.has(m.instId)) continue;   // 재진입 방지(무한 반복 금지)
      ctx.owner = owner;
      let when = m.when, actions = m.actions;
      if (owner.awakened && m.awaken) {
        if (m.awaken.when) when = m.awaken.when;
        if (m.awaken.actions) actions = m.awaken.actions;
      }
      let pass = false;
      try { pass = evalCond(sim, ctx, when); } catch (e) { pass = false; }
      const runList = pass ? actions : (m.elseActions || []);
      if (!runList || !runList.length) continue;
      sim.activeModules.add(m.instId); sim.hookDepth = (sim.hookDepth || 0) + 1;
      fired++;
      try {
        for (let j = 0; j < runList.length; j++) runAction(sim, ctx, runList[j], m);
      } finally {
        sim.activeModules.delete(m.instId); sim.hookDepth--;
      }
    }
    return fired;
  }

  function runAction(sim, ctx, action, module) {
    const fn = OPS[action.op];
    if (!fn) { sim.emit('log', { msg: 'unknown op ' + action.op, level: 'warn' }); return; }
    const prevOwner = ctx.owner;
    if (module && module.owner) ctx.owner = module.owner;
    try { return fn(sim, ctx, action, module); }
    catch (e) { sim.emit('log', { msg: 'op error ' + action.op + ': ' + (e && e.message), level: 'warn' }); return undefined; }
    finally { if (module && module.owner) ctx.owner = prevOwner; }
  }

  D.core.hooks = { registerOp: registerOp, getOp: getOp, listOps: listOps, resolvePath: resolvePath, evalCond: evalCond, buildModules: buildModules, dispatch: dispatch, runAction: runAction };
})();
