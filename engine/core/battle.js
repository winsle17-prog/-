'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/battle.js — BattleSim (순수 시뮬레이터)
   · DOM·Three·Math.random·Date.now·setTimeout 없음. 시간=sim.tick(1틱=1/60초),
     난수=시드 RNG(sim.rng), 입력=커맨드, 출력=BattleEvent[].
   · 같은 dataVersion + 시드 + 커맨드 로그 → resultHash 항상 동일.
   · 캐릭터 ID 분기 없음: AI·스킬·패시브는 전부 데이터(종류·op·when)로 판단.
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};
  const C = D.core;

  function prepare(raw) {
    if (!raw) throw new Error('DODAM_DATA missing');
    const prep = {
      dataVersion: (raw.manifest && raw.manifest.dataVersion) || (raw.rules && raw.rules.dataVersion) || '0',
      manifest: raw.manifest || {},
      rules: raw.rules,
      statusDefs: {}, skills: {}, shiki: {}, enemies: {}, passives: [], timelines: {},
      dungeons: {}, gachaPools: [], raw: raw,
    };
    (raw.statuses && raw.statuses.statuses || []).forEach(s => { prep.statusDefs[s.id] = s; });
    (raw.skills && raw.skills.skills || []).forEach(s => { prep.skills[s.id] = s; });
    (raw.shikigami && raw.shikigami.shikigami || []).forEach(s => { prep.shiki[s.id] = s; });
    (raw.enemies && raw.enemies.enemies || []).forEach(s => { prep.enemies[s.id] = s; });
    prep.passives = (raw.passives && raw.passives.passives) || [];
    (raw.vfx && raw.vfx.timelines || []).forEach(t => { prep.timelines[t.id] = t; });
    (raw.dungeons && raw.dungeons.dungeons || []).forEach(d => { prep.dungeons[d.id] = d; });
    prep.gachaPools = (raw.gacha_pools && raw.gacha_pools.pools) || [];
    return prep;
  }

  function validatePrep(prep) {
    const errors = [];
    if (!prep.rules) errors.push('rules missing');
    Object.keys(prep.shiki).forEach(id => {
      const c = prep.shiki[id];
      (c.skillIds || []).forEach(sid => { if (!prep.skills[sid]) errors.push('shikigami ' + id + ' unknown skill ' + sid); });
      (c.passiveIds || []).forEach(pid => { if (!prep.passives.some(p => p.id === pid)) errors.push('shikigami ' + id + ' unknown passive ' + pid); });
    });
    Object.keys(prep.skills).forEach(sid => {
      const s = prep.skills[sid];
      if (s.slot !== 'basic' && (!s.vfxId || !prep.timelines[s.vfxId])) errors.push('skill ' + sid + ' missing vfxId timeline');
      (s.effects || []).forEach(e => { if (e.op === 'applyStatus' && !prep.statusDefs[e.statusId]) errors.push('skill ' + sid + ' unknown status ' + e.statusId); });
    });
    (prep.passives || []).forEach(p => {
      if (!C.hooks.getOp && false) return;
      (p.actions || []).concat(p.elseActions || [], (p.awaken && p.awaken.actions) || []).forEach(a => { if (!C.hooks.getOp(a.op)) errors.push('passive ' + p.id + ' unknown op ' + a.op); });
    });
    Object.keys(prep.dungeons).forEach(did => {
      const d = prep.dungeons[did];
      (d.rounds || []).forEach(r => (r.waves || []).forEach(w => (w.enemies || []).forEach(e => { if (!prep.enemies[e.ref]) errors.push('dungeon ' + did + ' unknown enemy ' + e.ref); })));
    });
    return { ok: errors.length === 0, errors: errors, dataVersion: prep.dataVersion };
  }

  function statWithAwaken(def, awakened) {
    const st = Object.assign({}, def.stats);
    if (awakened && def.awaken && Array.isArray(def.awaken.statMods)) {
      def.awaken.statMods.forEach(m => {
        if (m.pct != null) st[m.stat] = Math.round((st[m.stat] || 0) * (1 + m.pct) * 100) / 100;
        if (m.flat != null) st[m.stat] = (st[m.stat] || 0) + m.flat;
      });
    }
    return st;
  }

  function makeAllyUnit(prep, defId, slot, setup) {
    const def = prep.shiki[defId];
    if (!def) throw new Error('unknown shikigami ' + defId);
    const awakened = !!(setup.awaken && setup.awaken[defId]);
    const st = statWithAwaken(def, awakened);
    return {
      uid: 'u_a' + slot, side: 'ally', slot: slot, defId: defId, kind: 'shikigami',
      name: def.name, role: def.role, rarity: def.rarity, element: def.element,
      art: def.art && def.art.portrait || null, lv: 1, awakened: awakened,
      maxHp: Math.round(st.hp), hp: Math.round(st.hp), atk: st.atk, def: st.def, spd: st.spd, crit: st.crit, critDmg: st.critDmg != null ? st.critDmg : 1.65, hit: st.hit || 0, res: st.res || 0,
      shield: 0, gauge: 0, statuses: [], cds: {}, cdFresh: null,
      skillIds: (def.skillIds || []).slice(), passiveIds: (def.passiveIds || []).slice(), immune: [], ai: null,
      alive: true, actedThisRound: false, dmgDealt: 0, dmgTaken: 0, deathTick: null,
    };
  }
  function makeEnemyUnit(prep, e, slot) {
    const def = prep.enemies[e.ref];
    if (!def) throw new Error('unknown enemy ' + e.ref);
    const rules = prep.rules;
    const lv = e.lv != null ? e.lv : 1;
    const sc = 1 + ((rules.enemyLevelScale && rules.enemyLevelScale.hp) || 0.16) * (lv - 1);
    const userScale = e.scale != null ? e.scale : 1;
    const st = def.stats;
    return {
      uid: 'u_e' + slot, side: 'enemy', slot: slot, defId: e.ref, kind: 'enemy',
      name: def.name, role: def.tier || (def.boss ? 'boss' : 'enemy'), rarity: null, element: null,
      art: def.art || null, lv: lv, boss: !!def.boss, awakened: false,
      maxHp: Math.round(st.hp * sc * userScale), hp: Math.round(st.hp * sc * userScale),
      atk: Math.round(st.atk * sc * userScale), def: Math.round(st.def * sc * userScale), spd: st.spd, crit: st.crit != null ? st.crit : 0.05, critDmg: st.critDmg != null ? st.critDmg : 1.65, hit: st.hit || 0, res: st.res || 0,
      shield: 0, gauge: 0, statuses: [], cds: {}, cdFresh: null,
      skillIds: (def.skillIds || []).slice(), passiveIds: def.passiveIds || [], immune: (def.immune || []).slice(),
      ai: Object.assign({ skillChance: 0.28 }, def.ai || {}),
      alive: true, actedThisRound: false, dmgDealt: 0, dmgTaken: 0, deathTick: null,
    };
  }

  function resolveDungeonWave(prep, dungeonId, waveIdx) {
    const d = prep.dungeons[dungeonId];
    if (!d) throw new Error('unknown dungeon ' + dungeonId);
    const rounds = d.rounds || [];
    const r0 = rounds[0] || { waves: [] };
    const waves = r0.waves || [];
    const w = waves[waveIdx != null ? waveIdx : 0] || waves[0] || { enemies: [] };
    return { dungeon: d, round: r0, wave: w, enemies: w.enemies || [] };
  }

  function createSim(prep, setup) {
    setup = setup || {};
    const dungeonId = setup.dungeonId || Object.keys(prep.dungeons)[0];
    const waveInfo = resolveDungeonWave(prep, dungeonId, setup.wave);
    let party = (setup.party && setup.party.length ? setup.party : Object.keys(prep.shiki)).slice();
    const maxParty = (prep.rules.limits && prep.rules.limits.partySizeMax) || 5;
    party = party.slice(0, maxParty);
    const sim = {
      data: prep, rules: prep.rules, seed: setup.seed != null ? setup.seed : 'dodamrok-v24',
      tick: 0, seq: 0, round: 1, onibi: 0, onibiCharge: 0,
      queue: [], events: [], units: {}, order: [], active: null, over: false, winner: null,
      rng: C.rng.make(setup.seed != null ? setup.seed : 'dodamrok-v24'),
      activeModules: new Set(), hookDepth: 0, pendingCounters: [], statBonus: {},
      commandLog: [], dungeonId: dungeonId, wave: setup.wave != null ? setup.wave : 0,
      setup: { dungeonId: dungeonId, party: party.slice(), seed: setup.seed != null ? setup.seed : 'dodamrok-v24', awaken: setup.awaken || {} },
    };
    sim.emit = function (type, fields) {
      const ev = Object.assign({ seq: ++sim.seq, tick: sim.tick, type: type }, fields || {});
      sim.events.push(ev);
      return ev;
    };
    party.forEach((id, i) => { const u = makeAllyUnit(prep, id, i, setup); sim.units[u.uid] = u; sim.order.push(u.uid); sim.statBonus[u.uid] = {}; });
    waveInfo.enemies.forEach((e, i) => { const u = makeEnemyUnit(prep, e, i); sim.units[u.uid] = u; sim.order.push(u.uid); sim.statBonus[u.uid] = {}; });
    sim.emit('battleStart', { round: 1, allies: sim.order.filter(uid => sim.units[uid].side === 'ally'), enemies: sim.order.filter(uid => sim.units[uid].side === 'enemy'), dataVersion: prep.dataVersion, dungeonId: dungeonId });
    C.onibi.start(sim);
    sim.emit('roundStart', { round: 1 });
    C.hooks.buildModules(sim);
    C.hooks.dispatch(sim, 'OnBattleStart', { event: { battleStart: true } });
    return sim;
  }

  function aliveOfSide(sim, side) {
    return sim.order.map(uid => sim.units[uid]).filter(u => u.alive && u.side === side);
  }
  function otherSide(side) { return side === 'ally' ? 'enemy' : 'ally'; }

  /* ---- 1 논리 틱 ---- */
  function tick(sim, dtMs) {
    sim.tick++;
    if (sim.over || sim.active) return null;
    return C.turnbar.tick(sim, dtMs);
  }

  /* ---- 턴 시작: 중독 지속 피해 → 제어(빙결/기절) 스킵 판정 ---- */
  function beginTurn(sim, uid) {
    const u = sim.units[uid];
    if (!u || !u.alive || sim.over) return null;
    sim.active = uid; C.turnbar.dequeue(sim, uid);
    sim.emit('turnStart', { actor: uid, gauge: Math.round(u.gauge * 100) / 100 });
    C.hooks.dispatch(sim, 'OnTurnStart', { actor: u, event: {} });
    // 중독 등 지속 피해
    const dots = u.statuses.filter(s => { const d = C.status.defOf(sim, s.statusId); return d && d.dot && d.dot.perTurnPct; });
    for (let i = 0; i < dots.length; i++) {
      const dd = C.status.defOf(sim, dots[i].statusId);
      C.damage.dotDamage(sim, u, dots[i].statusId, dd.dot.perTurnPct);
      if (!u.alive) break;
    }
    if (!u.alive) { sim.emit('actionEnd', { actor: uid, skipped: true, reason: 'dot' }); checkEnd(sim); return { uid: uid, skipped: true, dead: true }; }
    if (C.status.isSkipTurn(sim, u)) { sim.emit('actionEnd', { actor: uid, skipped: true, reason: 'cc' }); return { uid: uid, skipped: true, reason: 'cc' }; }
    return { uid: uid, skipped: false };
  }

  /* ---- 사용 가능 스킬 ---- */
  function availableSkills(sim, uid) {
    const u = sim.units[uid]; const out = [];
    if (!u || !u.alive) return out;
    const silenced = C.status.isSilenced(sim, u);
    for (let i = 0; i < u.skillIds.length; i++) {
      const sk = sim.data.skills[u.skillIds[i]]; if (!sk) continue;
      if (sk.slot !== 'basic') {
        if (silenced) continue;
        if ((u.cds[sk.id] || 0) > 0) continue;
        const cost = (sk.cost && sk.cost.onibi) || 0;
        if (cost > sim.onibi) continue;
      }
      out.push(sk);
    }
    return out;
  }

  /* ---- 데이터 기반 범용 스킬 점수 (캐릭터 ID 분기 없음) ---- */
  function hasOp(sk, op) { return (sk.effects || []).some(e => e.op === op); }
  function scoreSkill(sim, u, sk) {
    const allies = aliveOfSide(sim, u.side);
    const foes = aliveOfSide(sim, otherSide(u.side));
    let s = 0;
    const tags = sk.tags || [];
    if (sk.kind === 'damage') {
      const cnt = sk.target.mode === 'all' ? foes.length : 1;
      s = 20 + ((sk.damage && sk.damage.mult) || 0) * (sk.hits || 1) * cnt * 10;
      if (sk.target.mode === 'all' && foes.length <= 1) s *= 0.65;
      if (tags.indexOf('nuke') >= 0) s += 12;
      if (tags.indexOf('multi_hit') >= 0) s += 4;
      if (tags.indexOf('execute') >= 0) {
        const low = foes.slice().sort((a, b) => a.hp - b.hp)[0];
        s += 8 + (low && low.hp / low.maxHp < 0.5 ? 18 : 0);
      }
    }
    if (hasOp(sk, 'gainOnibi')) {
      const hpSafe = (u.hp / u.maxHp) > 0.45;
      s = (sim.onibi <= 4 && hpSafe) ? 90 + (8 - sim.onibi) : 0;
    }
    if (hasOp(sk, 'pushGauge')) {
      const low = allies.filter(a => a.gauge < (sim.rules.gauge.max || 100) * 0.72).length;
      s += low >= 2 ? 85 : (low >= 1 ? 30 : 0);
    }
    if (hasOp(sk, 'heal')) {
      const hurt = allies.filter(a => a.hp / a.maxHp < 0.62).length;
      s += hurt >= 2 ? 88 : (hurt >= 1 ? 55 : 0);
    }
    if (sk.kind === 'heal') s += 2;
    let statusS = 0;
    (sk.effects || []).forEach(ef => {
      if (ef.op !== 'applyStatus') return;
      const onAllies = ef.target === 'allyAll' || (ef.target == null && sk.target.side !== 'enemy');
      if (onAllies) {
        const miss = allies.filter(a => !C.status.has(a, ef.statusId)).length;
        statusS += miss >= 2 ? 70 : (miss >= 1 ? 25 : 0);
      } else {
        const miss = foes.filter(f => !C.status.has(f, ef.statusId) && !(f.immune || []).indexOf(ef.statusId) >= 0).length;
        statusS += miss >= 1 ? 80 : 0;
      }
    });
    s += statusS;
    if (sk.shield) {
      const miss = allies.filter(a => !(a.shield > 0)).length;
      s += miss >= 2 ? 65 : (miss >= 1 ? 20 : 0);
    }
    return s;
  }

  function pickTarget(sim, u, sk) {
    const t = sk.target || {};
    if (t.mode === 'all') return null;
    if (t.side === 'enemy') {
      const foes = aliveOfSide(sim, otherSide(u.side));
      if (!foes.length) return null;
      if (u.side === 'enemy') {
        const taunt = aliveOfSide(sim, 'ally').find(a => C.status.has(a, 'taunt'));
        if (taunt) return taunt.uid;
        return foes.slice().sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0].uid;
      }
      return foes.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp) || a.slot - b.slot)[0].uid;
    }
    if (t.side === 'self') return u.uid;
    const mates = aliveOfSide(sim, u.side);
    return mates.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp) || a.slot - b.slot)[0].uid;
  }

  /* ---- AI 커맨드 (결정론적·데이터 범용) ---- */
  function chooseCommand(sim, uid) {
    const u = sim.units[uid];
    if (!u || !u.alive) return { skillId: null, targetUid: null };
    const avail = availableSkills(sim, uid);
    if (!avail.length) return { skillId: null, targetUid: null };
    const basic = avail.find(s => s.slot === 'basic') || avail[0];
    if (u.side === 'enemy') {
      const specials = avail.filter(s => s.slot !== 'basic');
      const chance = (u.ai && u.ai.skillChance) || 0.25;
      const pick = (specials.length && sim.rng() < chance) ? specials[0] : basic;
      return { skillId: pick.id, targetUid: pickTarget(sim, u, pick), reason: pick === basic ? 'basic' : 'skill' };
    }
    let best = basic, bestScore = 1;
    for (let i = 0; i < avail.length; i++) {
      const sk = avail[i]; if (sk.slot === 'basic') continue;
      const sc = scoreSkill(sim, u, sk);
      if (sc > bestScore) { bestScore = sc; best = sk; }
    }
    return { skillId: best.id, targetUid: pickTarget(sim, u, best), reason: best === basic ? 'basic' : 'skill', score: bestScore };
  }

  function resolveSkillTargets(sim, u, sk, targetUid) {
    const t = sk.target || { side: 'enemy', mode: 'single' };
    const foesSide = otherSide(u.side);
    if (t.side === 'self') return [u];
    if (t.side === 'enemy') {
      if (t.mode === 'all') return aliveOfSide(sim, foesSide);
      const picked = targetUid && sim.units[targetUid];
      if (picked && picked.alive && picked.side === foesSide) return [picked];
      const fb = pickTarget(sim, u, sk);
      return fb ? [sim.units[fb]] : [];
    }
    // ally side
    if (t.mode === 'all') return aliveOfSide(sim, u.side);
    const picked = targetUid && sim.units[targetUid];
    if (picked && picked.alive && picked.side === u.side) return [picked];
    if (t.mode === 'lowestHp') return [aliveOfSide(sim, u.side).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]].filter(Boolean);
    return [u];
  }

  /* ---- 스킬 수행. 반환: {actor, skillId, kind, vfxId, targets, events(이번 행동 구간 이벤트)} ---- */
  function performAction(sim, uid, skillId, targetUid) {
    if (sim.over) return null;
    const u = sim.units[uid];
    if (!u || !u.alive) return null;
    if (sim.active !== uid) { sim.active = uid; C.turnbar.dequeue(sim, uid); }
    let sk = sim.data.skills[skillId];
    const avail = availableSkills(sim, uid);
    if (!sk || !avail.some(s => s.id === skillId)) { sk = avail.find(s => s.slot === 'basic') || avail[0]; }
    if (!sk) return null;
    const startEvent = sim.events.length;
    sim.commandLog.push({ tick: sim.tick, actor: uid, skillId: sk.id, targetUid: targetUid || null });
    // 비용·쿨다운
    const cost = (sk.cost && sk.cost.onibi) || 0;
    if (cost > 0) C.onibi.spend(sim, cost, 'skill', uid);
    if (sk.slot !== 'basic' && sk.cooldown > 0) { u.cds[sk.id] = sk.cooldown; u.cdFresh = sk.id; }
    sim.emit('actionStart', { actor: uid, skillId: sk.id });
    const targets = resolveSkillTargets(sim, u, sk, targetUid);
    const vfxId = sk.vfxId || null;
    sim.emit('skillCast', { actor: uid, skillId: sk.id, vfxId: vfxId, targets: targets.map(t => t.uid), hitCount: Math.max(1, sk.hits || 1), onibi: sim.onibi });
    C.hooks.dispatch(sim, 'OnCast', { actor: u, skill: sk, target: targets[0] || null, event: {} });

    // 피해(타수 루프)
    if (sk.kind === 'damage' && sk.damage && sk.damage.mult > 0) {
      const hits = Math.max(1, sk.hits || 1);
      for (let h = 0; h < hits; h++) {
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          if (!t.alive) continue;
          C.damage.calcAndApply(sim, { actor: u, target: t, skill: sk, hitIndex: h });
        }
      }
    }
    // 보호막
    if (sk.shield) {
      const sh = sk.shield;
      const list = sh.target === 'allyAll' ? aliveOfSide(sim, u.side) : (sh.target === 'self' ? [u] : targets);
      for (let i = 0; i < list.length; i++) {
        const t = list[i]; if (!t.alive) continue;
        const pct = sh.pctSelfMaxHp != null ? sh.pctSelfMaxHp : (sh.pct != null ? sh.pct : 0.18);
        const amt = Math.max(1, Math.round(t.maxHp * pct));
        C.status.apply(sim, t, 'shield', { turns: sh.turns || 3, value: amt, sourceUid: uid });
        sim.emit('shield', { actor: uid, target: t.uid, amount: amt, hpAfter: t.hp });
      }
    }
    // 회복
    if (sk.heal) {
      const list = targets.length ? targets : [u];
      for (let i = 0; i < list.length; i++) {
        const t = list[i]; if (!t.alive) continue;
        let amt = Math.round(t.maxHp * (sk.heal.pctTargetMaxHp || 0.2) + u.atk * (sk.heal.multAtk || 0));
        const hctx = { actor: u, target: t, skill: sk, healAmount: amt };
        C.hooks.dispatch(sim, 'OnHeal', hctx);
        amt = Math.max(1, Math.round(hctx.healAmount));
        const before = t.hp; t.hp = Math.min(t.maxHp, t.hp + amt); amt = t.hp - before;
        sim.emit('heal', { actor: uid, target: t.uid, amount: amt, skillId: sk.id, hpAfter: t.hp });
      }
    }
    // 추가 효과(applyStatus·consumeHp·gainOnibi·pushGauge 등)
    const effects = sk.effects || [];
    for (let i = 0; i < effects.length; i++) {
      const ef = effects[i];
      const baseCtx = { actor: u, owner: u, skill: sk, hitIndex: 0, event: {}, target: targets.length === 1 ? targets[0] : null };
      if (ef.op === 'applyStatus' && (ef.target == null || ef.target === 'eventTarget')) {
        for (let k = 0; k < targets.length; k++) {
          const t = targets[k]; if (!t.alive) continue;
          C.hooks.runAction(sim, Object.assign({}, baseCtx, { target: t }), ef, null);
        }
      } else {
        C.hooks.runAction(sim, baseCtx, ef, null);
      }
    }
    // 반격 대기 처리
    let guard = 0;
    while (!sim.over && sim.pendingCounters && sim.pendingCounters.length && guard++ < 4) {
      const c = sim.pendingCounters.shift();
      const cu = sim.units[c.unitUid], ct = sim.units[c.targetUid];
      if (!cu || !ct || !cu.alive || !ct.alive) continue;
      const cid = (cu.skillIds || []).find(id => (sim.data.skills[id] || {}).slot === (c.skillSlot || 'basic')) || (cu.skillIds || [])[0];
      const csk = sim.data.skills[cid]; if (!csk) continue;
      sim.emit('counter', { actor: cu.uid, target: ct.uid, skillId: csk.id });
      C.damage.calcAndApply(sim, { actor: cu, target: ct, skill: csk, hitIndex: 0, source: 'counter' });
    }
    sim.emit('actionEnd', { actor: uid, skillId: sk.id });
    C.hooks.dispatch(sim, 'OnAfterAction', { actor: u, skill: sk, target: targets[0] || null, event: {} });
    checkEnd(sim);
    return { actor: uid, skillId: sk.id, kind: sk.kind, vfxId: vfxId, targets: targets.map(t => t.uid), events: sim.events.slice(startEvent) };
  }

  function checkRound(sim, u) {
    if (!u || u.side !== 'ally') return false;
    u.actedThisRound = true;
    const allies = aliveOfSide(sim, 'ally');
    if (allies.length && allies.every(a => a.actedThisRound)) {
      sim.emit('roundEnd', { round: sim.round });
      sim.round += 1;
      sim.order.forEach(uid => { sim.units[uid].actedThisRound = false; });
      sim.emit('roundStart', { round: sim.round });
      C.hooks.dispatch(sim, 'OnRoundStart', { event: { round: sim.round } });
      return true;
    }
    return false;
  }

  /* ---- 턴 종료: 지속 턴 감소 · 쿨다운 · 게이지 초과분 보존 · 도깨비불 충전 ---- */
  function endTurn(sim, uid) {
    const u = sim.units[uid];
    if (!u) return;
    if (sim.active === uid) sim.active = null;
    if (!u.alive) {
      sim.emit('turnEnd', { actor: uid, dead: true });
      checkRound(sim, u);
      checkEnd(sim);
      return;
    }
    sim.emit('turnEnd', { actor: uid, gauge: Math.round(u.gauge * 100) / 100 });
    C.hooks.dispatch(sim, 'OnTurnEnd', { actor: u, event: {} });
    C.status.tickTurnEnd(sim, u);
    for (const k in u.cds) {
      if (k === u.cdFresh) continue;
      if (u.cds[k] > 0) u.cds[k] -= 1;
    }
    u.cdFresh = null;
    C.turnbar.consumeTurn(sim, u);
    if (u.side === 'ally') C.onibi.onAllyActionEnd(sim, uid);
    checkRound(sim, u);
    checkEnd(sim);
  }

  function finish(sim, winner) {
    if (sim.over) return;
    sim.over = true; sim.winner = winner; sim.active = null;
    sim.emit('battleEnd', { winner: winner, round: sim.round, ticks: sim.tick });
  }
  function checkEnd(sim) {
    if (sim.over) return true;
    if (!aliveOfSide(sim, 'enemy').length) { finish(sim, 'ally'); return true; }
    if (!aliveOfSide(sim, 'ally').length) { finish(sim, 'enemy'); return true; }
    return false;
  }

  /* ---- 전체 자동 진행 (테스트·검증용) ---- */
  function runAuto(sim, opts) {
    opts = opts || {};
    const maxTicks = opts.maxTicks || 60000;
    let actions = 0;
    while (!sim.over && sim.tick < maxTicks) {
      if (sim.active) { endTurn(sim, sim.active); }
      const ready = tick(sim);
      if (!ready) continue;
      const uid = ready.uid;
      const tr = beginTurn(sim, uid);
      if (!tr || tr.skipped) {
        if (sim.units[uid] && sim.units[uid].alive) endTurn(sim, uid);
        else { sim.active = null; checkEnd(sim); }
        continue;
      }
      const cmd = chooseCommand(sim, uid);
      if (!cmd.skillId) { endTurn(sim, uid); continue; }
      performAction(sim, uid, cmd.skillId, cmd.targetUid);
      if (!sim.over) endTurn(sim, uid);
      actions++;
      if (opts.onAction) opts.onAction(sim, { uid: uid, cmd: cmd, action: actions });
      if (opts.maxActions && actions >= opts.maxActions) break;
    }
    return { winner: sim.winner, over: sim.over, round: sim.round, ticks: sim.tick, actions: actions };
  }

  function resultHash(sim) {
    const keep = ['damage', 'heal', 'shield', 'kill', 'death', 'statusAdd', 'onibiChange', 'gaugeChange', 'turnStart', 'skillCast', 'battleEnd', 'hpLoss', 'counter', 'cooperate', 'extraTurn'];
    const rows = [];
    for (let i = 0; i < sim.events.length; i++) {
      const e = sim.events[i];
      if (keep.indexOf(e.type) < 0) continue;
      rows.push([e.type, e.actor || null, e.target || null, e.amount != null ? e.amount : null, e.crit === true ? 1 : 0, e.hpAfter != null ? e.hpAfter : null, e.statusId || null, e.skillId || null, e.reason || null]);
    }
    const fin = sim.order.map(uid => { const u = sim.units[uid]; return [uid, u.hp, u.alive ? 1 : 0]; });
    const str = JSON.stringify({ winner: sim.winner, round: sim.round, ticks: sim.tick, rows: rows, fin: fin });
    return C.rng.hashSeed(str).toString(16).padStart(8, '0');
  }

  function snapshot(sim, lang) {
    lang = lang || 'ko';
    const nameOf = u => (u.name && typeof u.name === 'object') ? (u.name[lang] || u.name.ko) : (u.name || '');
    return {
      tick: sim.tick, round: sim.round, onibi: sim.onibi, onibiCharge: sim.onibiCharge,
      onibiProgress: C.onibi.progress(sim), over: sim.over, winner: sim.winner, active: sim.active, queue: sim.queue.slice(),
      over: sim.over, winner: sim.winner,
      units: sim.order.map(uid => {
        const u = sim.units[uid];
        return {
          uid: u.uid, slot: u.slot, side: u.side, defId: u.defId, name: nameOf(u), nameObj: u.name, lv: u.lv, boss: !!u.boss, awakened: !!u.awakened,
          art: u.art, role: u.role, rarity: u.rarity,
          hp: Math.max(0, Math.round(u.hp)), maxHp: u.maxHp, shield: u.shield || 0, gauge: Math.round(u.gauge * 100) / 100,
          alive: u.alive, crit: u.crit, critDmg: u.critDmg,
          statuses: u.statuses.map(s => ({ statusId: s.statusId, turns: s.turns, stacks: s.stacks, value: s.value })),
          cds: Object.assign({}, u.cds), effectiveSpd: C.turnbar.effSpd(sim, u),
          skillIds: u.skillIds.slice(), dmgDealt: u.dmgDealt || 0,
        };
      }),
      eventCount: sim.events.length,
      dataVersion: sim.data.dataVersion,
    };
  }

  function skillById(sim, skillId) { return sim.data.skills[skillId] || null; }
  function timelineFor(sim, vfxId) { return sim.data.timelines[vfxId] || null; }
  function eventsSince(sim, seqExclusive) { return sim.events.filter(e => e.seq > (seqExclusive || 0)); }

  D.core.battle = {
    prepare: prepare, validatePrep: validatePrep, createSim: createSim,
    tick: tick, beginTurn: beginTurn, availableSkills: availableSkills, chooseCommand: chooseCommand,
    scoreSkill: scoreSkill, pickTarget: pickTarget, resolveSkillTargets: resolveSkillTargets,
    performAction: performAction, endTurn: endTurn, checkEnd: checkEnd, runAuto: runAuto,
    resultHash: resultHash, snapshot: snapshot, skillById: skillById, timelineFor: timelineFor, eventsSince: eventsSince,
    aliveOfSide: aliveOfSide, otherSide: otherSide,
  };
})();
