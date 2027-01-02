'use strict';
/* =====================================================================
   도담록 v1.7 — 성장/파밍/미니게임 핵심 루프 완성
   ① 달마 3종(붉은 초대 · 하얀 봉황 승급 · 검은 어행 스킬업) & ★ 승급
   ② 어혼 던전 요일 4종 드랍 + 어혼 등급(3~6★) & 부옵션(+3/+6/+9/+12/+15)
   ③ 결계 돌파 — 상대 음양사 9인 · 훈장(破) · 전체 돌파 리프레시
   ④ 백귀야행 — 달빛 골목 복콩 던지기 미니게임(20초 · 복콩 50 · 조각 20 소환)
   ⑤ 모바일 세로 정원 — 우편 인형 ↔ 印 두루마리 손잡이 비겹침
   ===================================================================== */
(function v17Boot() {
  if (window.V17) return;

  const SHIKI_IDS = ['yukino', 'ubume', 'mio', 'zashiki', 'yama', 'akatsuki', 'tenmaru', 'oni'];
  const SKILL_KEYS = ['basic', 'skill', 'skill2', 'ult'];
  const STAR_BASE = { N: 2, R: 2, SR: 3, SSR: 4 };
  const STAR_CAP = [0, 10, 10, 15, 20, 25, 30];      /* 성급별 레벨 상한: 2★ 10 → 3★ 15 → 4★ 20 → 5★ 25 → 6★ 30 */
  const PROMOTE_COST = { 2: 1, 3: 2, 4: 3, 5: 4 };    /* 성급 승급에 필요한 하얀 달마 */
  const STAR_STAT = 0.12;                            /* 승급 1성당 생명·공격·방어 +12% */
  const STAR_SPD = 2;                                /* 승급 1성당 속도 +2 */
  const RED_MULT = 4;                                /* 붉은 달마 경험치 = 현재 레벨 필요량 × 4 */
  const SKILL_STEP = 0.08;                           /* 스킬 1레벨당 피해·회복·보호막 계수 +8% */
  const SKILL_CHANCE_STEP = 0.04;                    /* 스킬 1레벨당 상태이상 확률 +4%p */
  const BREACH_COST = 5;                             /* 결계 돌파 도전 초밥 */
  const SHARD_GOAL = 20;                             /* 백귀야행 식신 소환 조각 수 */
  const HK_ROUND = 20;                               /* 백귀야행 라운드(초) */
  const HK_BEANS = 50;                               /* 백귀야행 복콩 */

  function v17Ex() { try { return V14_EX; } catch (e) { return window.__V14EX; } }

  /* ---------------------------------------------------------------
     0. 상태 보장 (구세이브 자동 호환)
     --------------------------------------------------------------- */
  function v17EnsureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!state.daruma || typeof state.daruma !== 'object') state.daruma = { red: 0, white: 0, black: 0 };
    ['red', 'white', 'black'].forEach(k => {
      const v = state.daruma[k];
      state.daruma[k] = (Number.isFinite(v) && v > 0) ? Math.floor(v) : 0;
    });
    if (!Number.isFinite(state.medals) || state.medals < 0) state.medals = 0;
    if (!Number.isFinite(state.darumaShards) || state.darumaShards < 0) state.darumaShards = 0;
    if (!state.shards || typeof state.shards !== 'object') state.shards = {};
    SHIKI_IDS.forEach(id => {
      const v = state.shards[id];
      if (v != null) state.shards[id] = (Number.isFinite(v) && v > 0) ? Math.floor(v) : 0;
    });
    if (!state.breach || typeof state.breach !== 'object') state.breach = { gen: 1, cleared: {} };
    if (!Number.isFinite(state.breach.gen) || state.breach.gen < 1) state.breach.gen = 1;
    if (!state.breach.cleared || typeof state.breach.cleared !== 'object') state.breach.cleared = {};
    if (!state.chars || typeof state.chars !== 'object') state.chars = {};
    Object.keys(state.chars).forEach(id => {
      const cs = state.chars[id], def = CHARS[id]; if (!cs || !def) return;
      if (!cs.skills || typeof cs.skills !== 'object') cs.skills = {};
      SKILL_KEYS.forEach(k => {
        if (!def.kit || !def.kit[k]) return;
        const v = cs.skills[k];
        cs.skills[k] = Number.isFinite(v) ? clamp(Math.round(v), 1, 5) : 1;
      });
      if (def.role === '백귀술사') return;
      const base = v17BaseStar(id);
      const st = Number.isFinite(cs.star) ? Math.round(cs.star) : base;
      cs.star = clamp(st, base, 6);
    });
    if (Array.isArray(state.souls)) state.souls.forEach(inst => { if (inst && !Array.isArray(inst.substats)) inst.substats = []; });
  }
  const _v17EnsureV14 = ensureV14State;
  ensureV14State = function () {
    const r = _v17EnsureV14();
    try { v17EnsureState(); } catch (e) { console.warn('v17 ensure', e); }
    return r;
  };

  /* ---------------------------------------------------------------
     1. 달마 성장 · ★ 승급 · 스킬 레벨
     --------------------------------------------------------------- */
  function v17BaseStar(id) { const def = CHARS[id]; return (def && STAR_BASE[def.rarity]) || 2; }
  function v17Star(id) {
    const def = CHARS[id]; if (!def || def.role === '백귀술사') return 4;
    const cs = state && state.chars && state.chars[id];
    const base = v17BaseStar(id);
    const s = cs && Number.isFinite(cs.star) ? Math.round(cs.star) : base;
    return clamp(s, base, 6);
  }
  function v17StarCap(star) { return STAR_CAP[clamp(Math.round(star || 1), 1, 6)] || 10; }
  function v17SkillLv(id, key) {
    const cs = state && state.chars && state.chars[id];
    const v = cs && cs.skills ? cs.skills[key] : 1;
    return clamp(Number.isFinite(v) ? Math.round(v) : 1, 1, 5);
  }
  function v17BoostSkill(def, key, lv) {
    const base = def && def.kit ? def.kit[key] : null; if (!base) return null;
    const sk = Object.assign({}, base);
    if (!sk.key) sk.key = key;
    lv = clamp(lv || 1, 1, 5);
    if (lv > 1) {
      const m = 1 + SKILL_STEP * (lv - 1);
      if (sk.kind === 'dmg') sk.mult = +(sk.mult * m).toFixed(4);
      if (sk.healPct) sk.healPct = +(sk.healPct * m).toFixed(4);
      if (sk.shieldPct) sk.shieldPct = +(sk.shieldPct * m).toFixed(4);
      if (sk.statusChance) sk.statusChance = Math.min(1, +(sk.statusChance + SKILL_CHANCE_STEP * (lv - 1)).toFixed(4));
    }
    sk.skillLv = lv;
    return sk;
  }
  function v17BoostKit(charId) {
    const def = CHARS[charId]; const out = {};
    if (!def || !def.kit) return out;
    SKILL_KEYS.forEach(k => { if (def.kit[k]) out[k] = v17BoostSkill(def, k, v17SkillLv(charId, k)); });
    return out;
  }
  /* 전투 유닛은 강화된 스킬 계수를 쓴다 */
  const _v17MakeAllyUnit = makeAllyUnit;
  makeAllyUnit = function (charId, slot) {
    const u = _v17MakeAllyUnit(charId, slot);
    try { const kit = v17BoostKit(charId); if (kit && kit.basic) u.kit = kit; } catch (e) { console.warn('v17 kit', e); }
    return u;
  };
  /* 레벨은 성급 상한까지 (경험치·금화 레벨업 공통) */
  const _v17GainCharExp = gainCharExp;
  gainCharExp = function (charId, n) {
    try {
      const def = CHARS[charId], cs = state && state.chars ? state.chars[charId] : null;
      if (!cs || !def || def.fixed) return _v17GainCharExp(charId, n);
      const cap = v17StarCap(v17Star(charId));
      if (cs.lv >= cap) { return; }
      const r = _v17GainCharExp(charId, n);
      if (cs.lv > cap) { cs.lv = cap; cs.exp = 0; }
      return r;
    } catch (e) { return _v17GainCharExp(charId, n); }
  };
  /* 스탯: ★ 승급 보너스 + 어혼 등급 보정 + 어혼 부옵션 합산 */
  function v17SoulGrade(inst) {
    const g = inst && Number.isFinite(inst.grade) ? Math.round(inst.grade) : 3;
    return clamp(g, 3, 6);
  }
  const _v17StatWithSouls = statWithSouls;
  statWithSouls = function (charId, lv) {
    const s = _v17StatWithSouls(charId, lv);
    try {
      const def = CHARS[charId]; const cs = state && state.chars ? state.chars[charId] : null;
      if (!def || !s) return s;
      if (cs && def.role !== '백귀술사') {
        const d = v17Star(charId) - v17BaseStar(charId);
        if (d > 0) {
          const m = 1 + STAR_STAT * d;
          s.hp = Math.round(s.hp * m); s.atk = Math.round(s.atk * m); s.def = Math.round(s.def * m);
          s.spd = Math.round(s.spd + STAR_SPD * d);
        }
      }
      if (cs && Array.isArray(cs.souls) && Array.isArray(state.souls)) {
        let hpFlat = 0, atkFlat = 0, defFlat = 0, hpPct = 0, atkPct = 0, defPct = 0, critAdd = 0, spdAdd = 0;
        cs.souls.forEach((uid, slot) => {
          if (!uid) return;
          const inst = state.souls.find(x => x.uid === uid); if (!inst) return;
          const g = v17SoulGrade(inst);
          if (g > 3) {
            const m = soulSlotMain(slot, soulLv(inst)); const gf = 0.05 * (g - 3);
            if (m.atkFlat) atkFlat += m.atkFlat * gf;
            if (m.atkPct) atkPct += m.atkPct * gf;
            if (m.defFlat) defFlat += m.defFlat * gf;
            if (m.hpFlat) hpFlat += m.hpFlat * gf;
            if (m.crit) critAdd += m.crit * gf;
          }
          (inst.substats || []).forEach(sb => {
            if (sb.k === 'atkPct') atkPct += sb.v; else if (sb.k === 'hpPct') hpPct += sb.v; else if (sb.k === 'defPct') defPct += sb.v;
            else if (sb.k === 'crit') critAdd += sb.v; else if (sb.k === 'spd') spdAdd += sb.v;
            else if (sb.k === 'atkFlat') atkFlat += sb.v; else if (sb.k === 'hpFlat') hpFlat += sb.v; else if (sb.k === 'defFlat') defFlat += sb.v;
          });
        });
        if (hpFlat || atkFlat || defFlat || hpPct || atkPct || defPct || critAdd || spdAdd) {
          s.hp = Math.round((s.hp + hpFlat) * (1 + hpPct));
          s.atk = Math.round((s.atk + atkFlat) * (1 + atkPct));
          s.def = Math.round((s.def + defFlat) * (1 + defPct));
          s.crit = +(s.crit + critAdd).toFixed(3);
          s.spd = Math.round(s.spd + spdAdd);
        }
      }
    } catch (e) { console.warn('v17 stat', e); }
    return s;
  };

  /* 별 표시: 6성 만점 */
  v14StarsOf = function (id) { return v17Star(id); };
  starIcons = function (n) {
    n = clamp(Math.round(n || 0), 0, 6);
    return '<span class="rs-stars v17">' + '★'.repeat(n) + '<i>' + '★'.repeat(6 - n) + '</i></span>';
  };

  function v17RedGain(lv) { return Math.max(10, Math.round(charExpNeed(lv || 1) * RED_MULT)); }
  function v17SimRed(id) {
    const cs = state.chars[id]; const cap = v17StarCap(v17Star(id));
    const gain = v17RedGain(cs.lv);
    let lv = cs.lv, exp = cs.exp + gain, guard = 0;
    while (exp >= charExpNeed(lv) && lv < cap && guard++ < 50) { exp -= charExpNeed(lv); lv++; }
    return { gain, fromLv: cs.lv, toLv: lv, exp };
  }
  function v17UseRed(id) {
    v17EnsureState();
    const def = CHARS[id], cs = state && state.chars ? state.chars[id] : null;
    if (!def || !cs || def.role === '백귀술사') { try { SFX.err(); toast('음양사는 달마 대신 수행으로 성장해요.'); } catch (e) { } return { ok: false }; }
    if (state.daruma.red < 1) { try { SFX.err(); toast('붉은 달마가 없어요!'); } catch (e) { } return { ok: false, reason: 'none' }; }
    if (cs.lv >= v17StarCap(v17Star(id))) { try { SFX.err(); toast(`성급 한계 레벨(Lv.${v17StarCap(v17Star(id))})에 도달했어요. 하얀 달마로 승급하세요.`); } catch (e) { } return { ok: false, reason: 'cap' }; }
    state.daruma.red--;
    const before = { lv: cs.lv, exp: cs.exp, stat: statWithSouls(id, cs.lv) };
    const gain = v17RedGain(cs.lv);
    const cap = v17StarCap(v17Star(id));
    cs.exp += gain; let up = 0, guard = 0;
    while (cs.exp >= charExpNeed(cs.lv) && cs.lv < cap && guard++ < 60) { cs.exp -= charExpNeed(cs.lv); cs.lv++; up++; }
    const after = { lv: cs.lv, exp: cs.exp, stat: statWithSouls(id, cs.lv) };
    const info = { ok: true, type: 'red', char: id, gain, levels: up, before, after };
    window.__v17LastChange = info;
    try {
      SFX.buff();
      bigToast('초대 달마!', `${def.name} Lv.${before.lv} → Lv.${after.lv} · 경험 +${fmt(gain)}`, 1500);
      if (up) toast(`${def.name} 레벨 업! Lv.${after.lv} (${up}단계 상승)`, 2000);
      updateRes(); save();
      if (typeof renderPanel === 'function') renderPanel();
    } catch (e) { }
    return info;
  }
  function v17UseWhite(id) {
    v17EnsureState();
    const def = CHARS[id], cs = state && state.chars ? state.chars[id] : null;
    if (!def || !cs || def.role === '백귀술사') { try { SFX.err(); } catch (e) { } return { ok: false }; }
    const star = v17Star(id), cap = v17StarCap(star);
    if (star >= 6) { try { SFX.err(); toast('이미 최대 6성에 도달했어요.'); } catch (e) { } return { ok: false, reason: 'maxStar' }; }
    if (cs.lv < cap) { try { SFX.err(); toast(`승급하려면 만렙(Lv.${cap})에 도달해야 해요. (현재 Lv.${cs.lv})`); } catch (e) { } return { ok: false, reason: 'level' }; }
    const cost = PROMOTE_COST[star] || 1;
    if (state.daruma.white < cost) { try { SFX.err(); toast(`하얀 달마가 부족해요! (필요 ${cost}개 · 보유 ${state.daruma.white})`); } catch (e) { } return { ok: false, reason: 'material' }; }
    const beforeStat = statWithSouls(id, cs.lv);
    state.daruma.white -= cost;
    cs.star = star + 1;
    const afterStat = statWithSouls(id, cs.lv);
    const info = { ok: true, type: 'white', char: id, fromStar: star, toStar: star + 1, spent: cost, before: beforeStat, after: afterStat };
    window.__v17LastChange = info;
    try {
      SFX.buff();
      bigToast('승급!', `${def.name} ${star}★ → ${star + 1}★ · 생명·공격·방어 +${Math.round(STAR_STAT * 100)}%`, 1700);
      toast(`${def.name} 승급 완료! 하얀 달마 ${cost}개 소모 · 레벨 상한 Lv.${v17StarCap(star + 1)}`, 2300);
      updateRes(); save();
      if (typeof renderPanel === 'function') renderPanel();
    } catch (e) { }
    return info;
  }
  function v17UseBlack(id) {
    v17EnsureState();
    const def = CHARS[id], cs = state && state.chars ? state.chars[id] : null;
    if (!def || !cs || def.role === '백귀술사') { try { SFX.err(); } catch (e) { } return { ok: false }; }
    const keys = SKILL_KEYS.filter(k => def.kit && def.kit[k]);
    const avail = keys.filter(k => v17SkillLv(id, k) < 5);
    if (state.daruma.black < 1) { try { SFX.err(); toast('검은 달마가 없어요!'); } catch (e) { } return { ok: false, reason: 'none' }; }
    if (!avail.length) { try { SFX.err(); toast('모든 스킬이 최대 Lv.5에 도달했어요.'); } catch (e) { } return { ok: false, reason: 'max' }; }
    const key = avail[Math.floor(Math.random() * avail.length)];
    const from = v17SkillLv(id, key), to = from + 1;
    const beforeSk = v17BoostSkill(def, key, from), afterSk = v17BoostSkill(def, key, to);
    state.daruma.black--;
    if (!cs.skills) cs.skills = {};
    cs.skills[key] = to;
    const info = { ok: true, type: 'black', char: id, key, skillName: def.kit[key].name, from, to, before: beforeSk, after: afterSk };
    window.__v17LastChange = info;
    try {
      SFX.buff();
      bigToast('어행 달마!', `${def.name} 「${def.kit[key].name}」 Lv.${from} → Lv.${to}`, 1500);
      toast(`「${def.kit[key].name}」 스킬 Lv.${from} → Lv.${to} · 효과 계수가 강화되었다.`, 2200);
      updateRes(); save();
      if (typeof renderPanel === 'function') renderPanel();
    } catch (e) { }
    return info;
  }

  /* ---------- 달마 아이콘 ---------- */
  function v17DarumaSvg(kind) {
    const pal = {
      red: ['#ff8f7a', '#d6333f', '#7a1524', '#3c0d14', '#ffd98a', '招'],
      white: ['#ffffff', '#efe6d4', '#b9a684', '#5a4a30', '#b4272c', '鳳'],
      black: ['#7b7398', '#332c4e', '#120e22', '#000000', '#ffd98a', '行']
    }[kind] || ['#ff8f7a', '#d6333f', '#7a1524', '#3c0d14', '#ffd98a', '招'];
    const eye = kind === 'black' ? '#ffd98a' : '#1c1114';
    return `<svg viewBox="0 0 140 150" aria-hidden="true">
      <defs><radialGradient id="v17dr_${kind}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${pal[0]}"/><stop offset=".55" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[2]}"/></radialGradient></defs>
      <ellipse cx="70" cy="139" rx="48" ry="8" fill="rgba(0,0,0,.5)"/>
      <path d="M70 8C108 8 128 48 128 86C128 122 104 140 70 140C36 140 12 122 12 86C12 48 32 8 70 8Z" fill="url(#v17dr_${kind})" stroke="${pal[3]}" stroke-width="3"/>
      <path d="M34 66C40 44 54 26 70 22C58 38 52 52 50 68C44 68 38 68 34 66Z" fill="rgba(255,255,255,${kind === 'white' ? '.7' : '.25'})"/>
      <ellipse cx="70" cy="74" rx="38" ry="30" fill="${kind === 'black' ? '#d9cbb0' : '#fff3e4'}"/>
      <path d="M40 66C46 54 58 50 70 50C82 50 94 54 100 66" fill="none" stroke="${kind === 'white' ? '#b4272c' : '#2a1616'}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="54" cy="78" r="6.5" fill="${eye}"/><circle cx="86" cy="78" r="6.5" fill="${eye}"/>
      <circle cx="56" cy="76" r="2" fill="#fff"/><circle cx="88" cy="76" r="2" fill="#fff"/>
      <text x="70" y="119" text-anchor="middle" font-size="24" font-weight="700" font-family="'Gowun Batang',serif" fill="${pal[4]}">${pal[5]}</text>
    </svg>`;
  }

  /* ---------- 성장 패널 (식신록 → 성장) ---------- */
  function v17GrowHtml(id) {
    v17EnsureState();
    const def = CHARS[id], cs = state.chars[id]; if (!def || !cs) return '';
    if (def.role === '백귀술사') {
      return `<div class="v17-grow onm" data-gchar="${id}"><div class="vg-onm">
        <span class="vg-onm-seal">陰</span>
        <div><h4>음양사 수행</h4><p>음양사는 달마 대신 전투 수행으로 성장한다. 식신을 골라 달마로 키워 보자.</p></div></div></div>`;
    }
    const star = v17Star(id), base = v17BaseStar(id), cap = v17StarCap(star), lv = cs.lv;
    const st = statWithSouls(id, lv);
    const d = state.daruma;
    const need = charExpNeed(lv), pct = clamp(cs.exp / need * 100, 0, 100);
    const redSim = v17SimRed(id);
    const canRed = d.red > 0 && lv < cap;
    const wCost = PROMOTE_COST[star] || 0;
    const canWhite = star < 6 && lv >= cap && d.white >= wCost;
    const keys = SKILL_KEYS.filter(k => def.kit[k]);
    const allMax = keys.every(k => v17SkillLv(id, k) >= 5);
    const canBlack = d.black > 0 && !allMax;

    const redPrev = lv >= cap
      ? `성급 한계 Lv.${cap} 도달 — 하얀 달마로 승급하면 다시 성장한다`
      : `사용 후 Lv.${lv} → <b>Lv.${redSim.toLv}</b> · 경험 +${fmt(redSim.gain)}`;
    let whitePrev;
    if (star >= 6) whitePrev = '최대 6성에 도달했다';
    else if (lv < cap) whitePrev = `승급 조건: 만렙 <b>Lv.${cap}</b>(현재 Lv.${lv}) · 하얀 달마 <b>${wCost}</b>개(보유 ${d.white})`;
    else if (d.white < wCost) whitePrev = `하얀 달마 <b>${wCost}</b>개 필요 (보유 ${d.white})`;
    else whitePrev = `<b>${star}★ → ${star + 1}★</b> · 생명·공격·방어 +${Math.round(STAR_STAT * 100)}% · 속도 +${STAR_SPD} · 상한 Lv.${v17StarCap(star + 1)}`;
    const blackPrev = allMax ? '모든 스킬이 최대 Lv.5에 도달했다'
      : `무작위 스킬 1개 <b>Lv. +1</b> (최대 Lv.5) · 피해·회복·보호막 +${Math.round(SKILL_STEP * 100)}%/Lv`;

    const skillRows = keys.map(k => {
      const lv2 = v17SkillLv(id, k), sk = v17BoostSkill(def, k, lv2), baseSk = def.kit[k];
      const det = skillDetailLines(sk).join(' · ');
      return `<div class="vg-srow"><b>${esc(baseSk.name)}</b><span class="vg-slv ${lv2 >= 5 ? 'max' : ''}">Lv.${lv2}<i>/5</i></span><small>${esc(det)}</small></div>`;
    }).join('');

    return `<div class="v17-grow" data-gchar="${id}">
      <div class="vg-top">
        <div class="vg-star">${starIcons(star)}<b>${star}성</b><small>${star < 6 ? '다음 승급 ' + (star + 1) + '성' : '최대 6성'}</small></div>
        <div class="vg-lv"><div class="vg-lvt"><span>Lv.<b>${lv}</b> <em>/ ${cap}</em></span><small>경험 ${fmt(cs.exp)} / ${fmt(need)}</small></div><div class="vg-expbar"><i style="width:${pct}%"></i></div></div>
      </div>
      <div class="vg-stats">
        <span><small>생명</small><b>${fmt(st.hp)}</b></span><span><small>공격</small><b>${fmt(st.atk)}</b></span><span><small>방어</small><b>${fmt(st.def)}</b></span><span><small>속도</small><b>${st.spd}</b></span><span><small>치명타</small><b>${(st.crit * 100).toFixed(1)}%</b></span>
      </div>
      <div class="vg-darumas">
        <div class="vg-dcard red ${d.red ? '' : 'off'}" data-daruma="red">
          <div class="vg-dfig">${v17DarumaSvg('red')}<em class="vg-count" id="v17RedCount">${d.red}</em></div>
          <div class="vg-dinfo">
            <h4>붉은 달마 <small>초대 · 招福</small></h4>
            <p>먹이면 경험치가 대량으로 오른다. 레벨업이 즉시 반영된다.</p>
            <div class="vg-prev" id="v17RedPrev">${redPrev}</div>
            <button class="btn-main v17-gbtn red" id="btnDarumaRed" ${canRed ? '' : 'disabled'}><b>빨간 달마</b><small>${canRed ? `경험 +${fmt(redSim.gain)}` : (d.red < 1 ? '보유 없음' : (lv >= cap ? '승급 필요' : '사용 불가'))}</small></button>
          </div>
        </div>
        <div class="vg-dcard white ${d.white ? '' : 'off'}" data-daruma="white">
          <div class="vg-dfig">${v17DarumaSvg('white')}<em class="vg-count" id="v17WhiteCount">${d.white}</em></div>
          <div class="vg-dinfo">
            <h4>하얀 달마 <small>봉황 · 奉為</small></h4>
            <p>만렙에 도달한 식신의 ★을 승급시킨다 (2 → 3 → 4 → 5 → 6성).</p>
            <div class="vg-prev" id="v17WhitePrev">${whitePrev}</div>
            <button class="btn-main v17-gbtn white" id="btnDarumaWhite" ${canWhite ? '' : 'disabled'}><b>하얀 달마 승급</b><small>${star >= 6 ? '최대 6성' : `${star}★ → ${star + 1}★ · 하얀 달마 ${wCost}개`}</small></button>
          </div>
        </div>
        <div class="vg-dcard black ${d.black ? '' : 'off'}" data-daruma="black">
          <div class="vg-dfig">${v17DarumaSvg('black')}<em class="vg-count" id="v17BlackCount">${d.black}</em></div>
          <div class="vg-dinfo">
            <h4>검은 달마 <small>어행 · 御行</small></h4>
            <p>임의의 스킬 1개 레벨을 +1 올린다 (최대 Lv.5).</p>
            <div class="vg-prev" id="v17BlackPrev">${blackPrev}</div>
            <button class="btn-main v17-gbtn black" id="btnDarumaBlack" ${canBlack ? '' : 'disabled'}><b>검은 달마 스킬업</b><small>${allMax ? '스킬 최대 레벨' : (d.black < 1 ? '보유 없음' : '스킬 Lv. +1')}</small></button>
          </div>
        </div>
      </div>
      <div class="vg-skills">
        <div class="vg-sk-head"><b>스킬 레벨</b><small>검은 달마로 +1 · 최대 Lv.5 · 레벨당 피해·회복·보호막 +${Math.round(SKILL_STEP * 100)}%</small></div>
        <div class="vg-slist">${skillRows}</div>
      </div>
    </div>`;
  }
  function v17BindGrow(id) {
    const r = document.getElementById('btnDarumaRed'); if (r) r.addEventListener('click', () => { if (!r.disabled) v17UseRed(id); });
    const w = document.getElementById('btnDarumaWhite'); if (w) w.addEventListener('click', () => { if (!w.disabled) v17UseWhite(id); });
    const b = document.getElementById('btnDarumaBlack'); if (b) b.addEventListener('click', () => { if (!b.disabled) v17UseBlack(id); });
  }
  function v17DarumaBarHtml(id) {
    const d = state.daruma;
    return `<div class="rs-daruma-bar"><span class="rdb-t">달마</span><span class="rdb-c red">붉은 <b>${d.red}</b></span><span class="rdb-c white">하얀 <b>${d.white}</b></span><span class="rdb-c black">검은 <b>${d.black}</b></span><button class="q-btn claim" id="v17GrowGo"><b>성장 →</b><small>달마로 성장·승급</small></button></div>`;
  }
  function v17SkillTabHtml(id) {
    const def = CHARS[id];
    return SKILL_KEYS.filter(k => def.kit[k]).map(k => {
      const baseSk = def.kit[k]; const lv = v17SkillLv(id, k); const sk = v17BoostSkill(def, k, lv);
      const tag = k === 'basic' ? '기본 공격' : k === 'skill' ? (baseSk.cd ? `스킬 · 재사용 ${baseSk.cd}턴` : '스킬') : k === 'skill2' ? (baseSk.cd ? `보조 · 재사용 ${baseSk.cd}턴` : '보조') : '필살';
      const cost = sk.cost === 0 ? '도깨비불 0' : `도깨비불 ${sk.cost}`;
      const det = skillDetailLines(sk).join(' · ');
      return `<div class="rs-skill v17"><div class="rsk-ic"><img src="${baseSk.icon || skillIconFor(id, k, baseSk)}" alt=""></div>
        <div class="rsk-tx"><div class="rsk-top"><b>${esc(baseSk.name)}</b><span>${tag}</span><em>${cost}</em><i class="rsk-lv ${lv >= 5 ? 'max' : ''}">Lv.${lv}/5</i></div><p>${esc(baseSk.desc || det)}</p><small>${esc(det)}</small></div></div>`;
    }).join('');
  }

  /* ---------- 식신록 탭 구성 ---------- */
  try { if (!ROSTER_TABS.some(t => t.id === 'grow')) ROSTER_TABS.splice(1, 0, { id: 'grow', name: '성장' }); } catch (e) { console.warn('v17 tabs', e); }

  /* ---------------------------------------------------------------
     2. 어혼 — 요일 4종 드랍 · 등급(3~6★) · 부옵션(+3/+6/+9/+12/+15)
     --------------------------------------------------------------- */
  const WEEK_SOUL_IDS = {
    0: ['s_jijang', 's_bokgoyangi', 's_eummara', 's_pibok'],
    1: ['s_seoryuhon', 's_amikiri', 's_jijang', 's_jogae'],
    2: ['s_jaeng', 's_parse', 's_bokgoyangi', 's_hwaryeong'],
    3: ['s_eummara', 's_pibok', 's_namuyo', 's_jongnyeong'],
    4: ['s_chinnyeo', 's_siman', 's_namuyo', 's_parse'],
    5: ['s_parse', 's_jongnyeong', 's_jogae', 's_hwaryeong'],
    6: ['s_chinnyeo', 's_parse', 's_siman', 's_jongnyeong']
  };
  function v17WeekPool(dayIdx) {
    const d = (dayIdx == null ? new Date().getDay() : dayIdx);
    return (WEEK_SOUL_IDS[d] || WEEK_SOUL_IDS[6]).slice();
  }
  todaySoulIds = function () { return v17WeekPool(new Date().getDay()); };
  function v17SoulGradeBase(f) {
    f = Math.max(1, Math.round(f || 1));
    return f <= 3 ? 3 : f <= 6 ? 4 : f <= 8 ? 5 : 6;
  }
  function v17SoulGradeForFloor(f) {
    const base = v17SoulGradeBase(f);
    if (base < 6 && Math.random() < 0.12) return base + 1;
    return base;
  }
  const SUB_KEYS = ['atkPct', 'crit', 'hpPct', 'defPct', 'spd', 'atkFlat', 'hpFlat', 'defFlat'];
  const SUB_META = {
    atkPct: { label: '공격', pct: true }, hpPct: { label: '생명', pct: true }, defPct: { label: '방어', pct: true }, crit: { label: '치명타', pct: true },
    spd: { label: '속도' }, atkFlat: { label: '공격' }, hpFlat: { label: '생명' }, defFlat: { label: '방어' }
  };
  function v17RollSubVal(k) {
    switch (k) {
      case 'atkPct': return +(0.015 + Math.random() * 0.017).toFixed(3);
      case 'hpPct': return +(0.015 + Math.random() * 0.017).toFixed(3);
      case 'defPct': return +(0.020 + Math.random() * 0.025).toFixed(3);
      case 'crit': return +(0.012 + Math.random() * 0.015).toFixed(3);
      case 'spd': return 1 + Math.floor(Math.random() * 3);
      case 'atkFlat': return 14 + Math.round(Math.random() * 22);
      case 'hpFlat': return 60 + Math.round(Math.random() * 100);
      case 'defFlat': return 4 + Math.round(Math.random() * 8);
    }
    return 0;
  }
  function v17SubLabel(sb) {
    if (!sb) return '';
    const m = SUB_META[sb.k] || { label: sb.k };
    return m.pct ? `${m.label} +${(sb.v * 100).toFixed(1)}%` : `${m.label} +${sb.v}`;
  }
  function v17SubsHtml(inst) {
    const subs = (inst && inst.substats) || [];
    if (!subs.length) return '<span class="sl-sub-empty">보조 옵션 없음 <i>+3 강화 시 획득</i></span>';
    return subs.map(sb => `<span class="sl-sub">${v17SubLabel(sb)}</span>`).join('');
  }
  function v17AddSub(inst) {
    if (!Array.isArray(inst.substats)) inst.substats = [];
    const subs = inst.substats;
    if (subs.length < 4) {
      const avail = SUB_KEYS.filter(k => !subs.some(s => s.k === k));
      if (avail.length) {
        const k = avail[Math.floor(Math.random() * avail.length)];
        const sub = { k, v: v17RollSubVal(k) };
        subs.push(sub);
        return { type: 'new', sub, idx: subs.length - 1 };
      }
    }
    const idx = Math.floor(Math.random() * subs.length);
    const delta = v17RollSubVal(subs[idx].k);
    subs[idx].v = +(subs[idx].v + delta).toFixed(3);
    return { type: 'up', idx, k: subs[idx].k, delta, sub: subs[idx] };
  }
  function v17MakeSoul(id, grade) {
    const g = clamp(Math.round(grade || 3), 3, 6);
    const inst = { uid: 's' + (state.soulUid++), id, lv: 0, grade: g, substats: [] };
    const initN = g <= 4 ? 1 : 2;
    for (let i = 0; i < initN; i++) v17AddSub(inst);
    return inst;
  }

  /* ---------- 어혼 피커 재구성 (등급·부옵션 표시 + +3/+6/+9/+12/+15 보조 옵션) ---------- */
  openSoulPicker = function (charId, slot) {
    try { SFX.click(); } catch (e) { }
    v17EnsureState();
    const cs = state.chars[charId]; const def = CHARS[charId];
    const eqUid = cs.souls[slot];
    const list = state.souls.filter(inst => {
      const owner = Object.keys(state.chars).find(cid => (state.chars[cid].souls || []).includes(inst.uid));
      return !owner || owner === charId;
    });
    const rows = list.map(inst => {
      const sd = soulById(SOUL_LEGACY_MAP[inst.id] || inst.id); const lv = soulLv(inst); const isEq = inst.uid === eqUid;
      const cost = soulEnhanceCost(lv); const g = v17SoulGrade(inst);
      return `<div class="soul-row r-${sd.rarity} ${isEq ? 'eq' : ''}" data-uid="${inst.uid}" style="--rc:${rarColor(sd.rarity)}">
        <div class="sl-main"><b>${esc(sd.name)} <small>${sd.hanja}</small> <em class="sl-grade g${g}">${g}★</em></b>
        <span>+${lv} · ${soulSlotMainTxt(slot, lv)}</span>
        <div class="sl-subs">${v17SubsHtml(inst)}</div>
        <small class="sl-set">${escapeHtml(sd.two)} · 4세트: ${escapeHtml(sd.four)}</small></div>
        <div class="sl-btns">
          <button class="q-btn claim" data-pick="${inst.uid}" ${isEq ? 'disabled' : ''}>${isEq ? '장착 중' : '장착'}</button>
          <button class="q-btn" data-enh="${inst.uid}" ${lv >= 15 || state.gold < cost ? 'disabled' : ''}>강화 +1 <small>◈${fmt(cost)}</small></button>
        </div>
      </div>`;
    }).join('');
    const html = `<div class="soul-pick-head">${slot + 1}번 슬롯 · ${SOUL_SLOT_NAMES[slot]} 주옵션 고정<small>+3/+6/+9/+12/+15마다 보조 옵션 등장·강화</small></div>
      <div class="soul-pick v17">${rows || '<div class="empty-note">보유한 어혼이 없어요. 어혼 던전에서 어혼을 얻어 보세요!</div>'}</div>
      <div class="soul-pick-foot">
        <span class="spf-gold">보유 금화 ◈ ${fmt(state.gold)}</span>
        ${eqUid ? '<button class="q-btn" id="soulUnequip">장착 해제</button>' : ''}
      </div>`;
    const modal = showModal('어혼 · ' + def.name, '어혼 장착 · 강화 (+15) · 보조 옵션', html, 'soul-modal v17-soul');
    const rerender = () => { closeModal(modal); renderPanel(); openSoulPicker(charId, slot); };
    $$('[data-pick]', modal).forEach(b => b.addEventListener('click', () => {
      const uid = b.dataset.pick;
      cs.souls = cs.souls.map(x => x === uid ? null : x);
      Object.keys(state.chars).forEach(cid => { if (cid !== charId) state.chars[cid].souls = state.chars[cid].souls.map(x => x === uid ? null : x); });
      cs.souls[slot] = uid;
      SFX.buff(); missionAdd('soul', 1); save(); closeModal(modal); renderPanel(); updateRes(); toast('어혼을 장착했습니다!');
    }));
    $$('[data-enh]', modal).forEach(b => b.addEventListener('click', () => {
      const inst = state.souls.find(s => s.uid === b.dataset.enh); if (!inst) return;
      const lv = soulLv(inst); if (lv >= 15) return;
      const cost = soulEnhanceCost(lv);
      if (state.gold < cost) { SFX.err(); toast('금화가 부족해요!'); return; }
      state.gold -= cost; inst.lv = lv + 1; SFX.coin();
      let ev = null;
      if (inst.lv % 3 === 0 && inst.lv <= 15) {
        ev = v17AddSub(inst);
        window.__v17LastEnhance = { uid: inst.uid, lv: inst.lv, ev: ev, substats: inst.substats.map(x => Object.assign({}, x)) };
        if (ev.type === 'new') { SFX.buff(); bigToast('보조 옵션 등장!', `+${inst.lv} — ${v17SubLabel(ev.sub)}`, 1100); }
        else { SFX.buff(); bigToast('보조 옵션 강화!', `+${inst.lv} — ${v17SubLabel({ k: ev.k, v: ev.delta })}`, 1100); }
      }
      save(); updateRes(); rerender();
      if (!ev) toast('어혼 강화 +' + inst.lv);
    }));
    const un = $('#soulUnequip', modal);
    if (un) un.addEventListener('click', () => { cs.souls[slot] = null; SFX.click(); save(); closeModal(modal); renderPanel(); toast('어혼을 해제했습니다.'); });
  };

  /* ---------- 어혼 던전 탭 보강 ---------- */
  function v17DecorateSoulTab() {
    try {
      const dg = V14_DUNGEONS && V14_DUNGEONS.soul;
      if (dg) dg.sub = '요일마다 어혼 4종이 다르게 드랍 · 층이 오를수록 3~6성';
      const det = document.getElementById('exDetail'); if (!det) return;
      const h3 = det.querySelector('h3');
      const m = (h3 ? h3.textContent : '').match(/(\d+)층/);
      const f = m ? +m[1] : 1;
      const rw = det.querySelector('.d-rw');
      if (rw && !rw.querySelector('.v17-soul-info')) {
        [...rw.querySelectorAll('div')].forEach(d => { const t = d.textContent || ''; if (t.startsWith('드롭:') || t.includes('드랍 요일')) d.remove(); });
        const pool = todaySoulIds();
        const div = document.createElement('div'); div.className = 'v17-soul-info';
        const gb = v17SoulGradeBase(f);
        div.innerHTML = `오늘(${WD_KR[new Date().getDay()]}요일) 어혼 <b>${pool.map(id => SOULS[id].name).join(' · ')}</b> 중 <b>1~2개</b> 랜덤 드랍<br>등급 <b>${gb}★</b>${gb < 6 ? ' <small>(12% 확률로 한 등급 위)</small>' : ''} · +3/+6/+9/+12/+15 강화 시 보조 옵션 등장·강화`;
        rw.appendChild(div);
      }
      const todayBox = document.querySelector('.ex-soul-today');
      if (todayBox) {
        const sm = todayBox.querySelector('small');
        if (sm) sm.textContent = '요일마다 4종 · 어혼 던전 클리어 시 오늘의 4종 중 1~2개가 3~6성으로 드랍됩니다';
      }
    } catch (e) { console.warn('v17 soul tab', e); }
  }

  /* ---------------------------------------------------------------
     3. 결계 돌파 — 상대 음양사 9인 · 훈장(破) · 전체 돌파 리프레시
     --------------------------------------------------------------- */
  const BREACH_NAMES = [
    { name: '달빛서생', title: '음양료 수석 제자' }, { name: '홍련무녀', title: '불꽃의 기도자' }, { name: '구름걷는자', title: '바람을 읽는 자' },
    { name: '바람의서생', title: '폭풍의 부적술사' }, { name: '하늘소녀', title: '별을 노래하는 무녀' }, { name: '한밤의객', title: '그림자 결계의 주인' },
    { name: '청람도사', title: '물결을 다스리는 도사' }, { name: '설화검객', title: '서리 칼날의 검사' }, { name: '월하선인', title: '달 아래 선인' }
  ];
  const FOE_POOL = ['e_kijo', 'e_karasu', 'e_oni', 'e_hone', 'e_ubume', 'e_aoandon', 'e_yasha'];
  const BREACH_LV = [6, 9, 12, 15, 18, 21, 24, 27, 30];
  function v17Mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function v17Shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function v17BreachCards(gen) {
    gen = gen || (state && state.breach && state.breach.gen) || 1;
    const rng = v17Mulberry32(gen * 7919 + 31337);
    const names = v17Shuffle(BREACH_NAMES, rng);
    const cards = [];
    for (let i = 0; i < 9; i++) {
      const shiki = v17Shuffle(SHIKI_IDS.concat(Array.isArray(window.V25_EXTRA_SHIKI) ? window.V25_EXTRA_SHIKI : []), rng).slice(0, 3);
      const foes = v17Shuffle(FOE_POOL, rng).slice(0, 3);
      const nm = names[i];
      cards.push({
        idx: i + 1, name: nm.name, title: nm.title, lv: BREACH_LV[i], shiki, foes,
        medal: i < 3 ? 1 : i < 6 ? 2 : 3, jade: 20 + i * 6, gold: 1400 + i * 450, shards: 1 + (i % 3), exp: 160 + i * 45
      });
    }
    return cards;
  }
  function v17BreachStage(card) {
    const gen = state.breach.gen;
    return {
      id: 'brg-' + gen + '-' + card.idx, name: card.name + '의 결계', boss: true, lv: card.lv,
      desc: `${card.name}(${card.title})의 방어 결계 — ${card.shiki.map(id => CHARS[id].name).join(' · ')}`,
      cost: BREACH_COST, enemies: card.foes.map(r => ({ ref: r, lv: card.lv })),
      rw: { gold: card.gold, exp: card.exp, jade: card.jade },
      breachGen: gen, breachIdx: card.idx, _breach: true
    };
  }
  function v17BreachStart(idx) {
    v17EnsureState();
    const gen = state.breach.gen;
    const card = v17BreachCards(gen).find(c => c.idx === idx); if (!card) return false;
    if (state.sushi < BREACH_COST) { try { SFX.err(); toast('초밥이 부족해요!'); } catch (e) { } return false; }
    const ch = { id: 'dgn-breach', name: '결계 돌파', num: 91 };
    tryEnterStage(ch, v17BreachStage(card));
    return true;
  }
  let breachSel = 0;
  function v17BreachRender() {
    v17EnsureState();
    const ex = v17Ex(); if (!ex) return;
    const chs = document.getElementById('exChapters'), map = document.getElementById('exMap'), det = document.getElementById('exDetail');
    if (!chs || !map || !det) return;
    const gen = state.breach.gen;
    const cards = v17BreachCards(gen);
    const keyOf = c => gen + '-' + c.idx;
    const isDone = c => !!state.breach.cleared[keyOf(c)];
    const doneN = cards.filter(isDone).length;
    if (!cards.some(c => c.idx === breachSel) || breachSel < 1) {
      const firstOpen = cards.find(c => !isDone(c)); breachSel = firstOpen ? firstOpen.idx : 1;
    }
    const sel = cards.find(c => c.idx === breachSel) || cards[0];

    chs.innerHTML = `<div class="br-side">
      <div class="br-side-h"><span class="br-seal">結</span><div><b>결계 돌파</b><small>상대 음양사 9인의 방어 결계</small></div></div>
      <div class="br-res"><div><small>보유 훈장</small><b>破 ${fmt(state.medals)}</b></div><div><small>달마 조각</small><b>${fmt(state.darumaShards)}</b></div></div>
      <button class="v18-br-shop" id="btnBreachShop" type="button"><span class="v18-br-ic">店</span><span class="v18-br-tx"><b>달빛 상점</b><small>破 훈장 · 달마 조각 · 곡옥 교환</small></span><i class="v18-br-arrow">▸</i></button>
      <div class="br-prog"><div class="br-prog-t"><span>이번 주기 돌파</span><b>${doneN} / 9</b></div><div class="bar"><i style="width:${(doneN / 9 * 100).toFixed(1)}%"></i></div></div>
      <button class="v17-refresh" id="btnBreachRefresh"><b>전체 돌파 리프레시</b><small>새로운 상대 9인 소환</small></button>
      <div class="br-note">카드를 고르고 <b>도전</b>을 누르면 3D 전투로 진입한다.<br>승리하면 <b>破</b> 도장과 함께 <b>훈장 · 곡옥 · 금화 · 달마 조각</b>을 받는다.</div>
    </div>`;

    map.innerHTML = cards.map(c => {
      const done = isDone(c);
      const figs = c.shiki.map(id => `<span class="br-fig"><img src="${CHARS[id].img}" alt="${esc(CHARS[id].name)}" draggable="false"><small>${esc(CHARS[id].name)}</small></span>`).join('');
      return `<div class="br-card ${done ? 'done' : ''} ${sel.idx === c.idx ? 'sel' : ''}" data-brc="${c.idx}">
        ${done ? '<span class="br-stamp">破</span>' : ''}
        <div class="br-ctop"><b>${esc(c.name)}</b><span>Lv.${c.lv}</span></div>
        <small class="br-ctitle">${esc(c.title)}</small>
        <div class="br-figs">${figs}</div>
        <div class="br-crw"><span class="bm">破 ${c.medal}</span><span>◆ ${c.jade}</span><span>◈ ${fmt(c.gold)}</span><span>❖ ${c.shards}</span></div>
        <button class="br-go ${done ? 'alt' : ''}" data-brc-go="${c.idx}"><b>${done ? '재도전' : '도전'}</b><small>초밥 ${BREACH_COST}</small></button>
      </div>`;
    }).join('');

    const sDone = isDone(sel);
    det.innerHTML = `<div class="br-det">
      <div class="d-ch">결계 돌파 <span>${sDone ? '돌파 완료 破' : '미돌파'}</span></div>
      <h3>${esc(sel.name)}의 결계</h3>
      <div class="br-det-title">${esc(sel.title)} · Lv.${sel.lv}</div>
      <div class="d-enemies br-dfigs">${sel.shiki.map(id => `<img src="${CHARS[id].img}" alt="${esc(CHARS[id].name)}" title="${esc(CHARS[id].name)}">`).join('')}</div>
      <div class="br-det-names">${sel.shiki.map(id => esc(CHARS[id].name)).join(' · ')}</div>
      <div class="d-desc">${esc(sel.name)}이(가) 지키는 결계진. 대표 식신 3인을 꺾고 결계를 무너뜨리면 훈장 <b>破</b>를 얻는다.</div>
      <div class="d-rw">
        <div>적: <b>${sel.foes.map(r => esc(ENEMIES[r].name)).join(', ')}</b> (Lv.${sel.lv})</div>
        <div>보상: <b>훈장 破 +${sel.medal} · 곡옥 +${sel.jade} · 금화 ${fmt(sel.gold)} · 달마 조각 +${sel.shards}</b></div>
      </div>
      <button class="btn-main" id="btnBreachGo" data-brc-go="${sel.idx}"><b>${sDone ? '재도전' : '도전'}</b><small>초밥 ${BREACH_COST} 소모 · 3D 전투</small></button>
    </div>`;

    map.querySelectorAll('.br-card').forEach(el => el.addEventListener('click', () => { try { SFX.click(); } catch (e) { } breachSel = +el.dataset.brc; v17BreachRender(); }));
    $$('[data-brc-go]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); try { SFX.click(); } catch (err) { } v17BreachStart(+b.dataset.brcGo); }));
    const rf = document.getElementById('btnBreachRefresh');
    const bs = document.getElementById('btnBreachShop');
    if (bs) bs.addEventListener('click', () => { if (window.V18 && V18.shop) V18.shop.open('medal'); });
    if (rf) rf.addEventListener('click', () => {
      try { SFX.coin(); } catch (e) { }
      state.breach.gen++; state.breach.cleared = {}; breachSel = 0; saveNow();
      try { bigToast('전체 돌파 리프레시', '새로운 결계 9인이 깔렸다', 1300); } catch (e) { }
      v17BreachRender();
    });
  }
  function v17BreachOnWin(st) {
    const gen = st.breachGen || state.breach.gen;
    const idx = st.breachIdx;
    const card = v17BreachCards(gen).find(c => c.idx === idx); if (!card) return;
    const key = gen + '-' + idx;
    const first = !state.breach.cleared[key];
    state.breach.cleared[key] = true;
    state.medals += card.medal; state.darumaShards += card.shards;
    window.__v17LastBreach = { gen, idx, key, card, first };
    const box = document.querySelector('#result .vic-rewards');
    if (box) {
      const add = (t, cls) => { const d = document.createElement('div'); d.className = 'rs-drop v17-breach-chip ' + cls; d.innerHTML = t; box.appendChild(d); };
      add(`훈장 <b>破</b> +${card.medal}`, 'br-medal');
      add(`달마 조각 +${card.shards}`, 'br-shard');
    }
    try { bigToast('결계 돌파!', `${card.name}의 결계 — 破 · 훈장 +${card.medal} · 달마 조각 +${card.shards}`, 1700); } catch (e) { }
  }

  /* ---------------------------------------------------------------
     4. 백귀야행 — 복콩 던지기 미니게임
     --------------------------------------------------------------- */
  const HK = { on: false, raf: 0, t0: 0, last: 0, left: HK_ROUND, beans: HK_BEANS, gained: 0, list: [], spawnIn: 0, seq: 0, endAt: 0, token: 0 };
  function v17ShardCount(id) { v17EnsureState(); return (state.shards && state.shards[id]) || 0; }
  function v17ShardCardHtml(id) {
    const def = CHARS[id]; const n = Math.min(SHARD_GOAL, (state.shards && state.shards[id]) || 0);
    const owned = !!(state.chars && state.chars[id]);
    const pct = n / SHARD_GOAL * 100; const ready = n >= SHARD_GOAL;
    return `<div class="hk-sh ${ready ? 'ready' : ''} ${owned ? 'own' : ''}" data-hk-sh="${id}" style="--rc:${rarColor(def.rarity)}">
      <div class="hk-sh-art"><img src="${def.img}" alt="${esc(def.name)}" draggable="false"><span class="hk-sh-r">${def.rarity}</span></div>
      <div class="hk-sh-tx"><b>${esc(def.name)}${owned ? ' <i class="hk-own">보유</i>' : ''}</b>
        <div class="hk-sh-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
        <small class="hk-sh-n">${n} / ${SHARD_GOAL}</small></div>
      ${ready ? `<button class="q-btn claim hk-summon" data-hk-summon="${id}"><b>소환</b><small>조각 ${SHARD_GOAL}</small></button>` : `<span class="hk-sh-lock">${SHARD_GOAL - n}개 남음</span>`}
    </div>`;
  }
  function v17ShardListHtml() { return SHIKI_IDS.map(v17ShardCardHtml).join(''); }
  function v17UpdateShardCard(id) {
    const el = document.querySelector('#hkShList [data-hk-sh="' + id + '"]');
    if (el) el.outerHTML = v17ShardCardHtml(id);
  }
  function v17HyakkiSummon(id) {
    v17EnsureState();
    const def = CHARS[id]; if (!def) return { ok: false };
    const n = state.shards[id] || 0;
    if (n < SHARD_GOAL) { try { SFX.err(); toast('조각이 부족해요! (' + n + '/' + SHARD_GOAL + ')'); } catch (e) { } return { ok: false }; }
    state.shards[id] = n - SHARD_GOAL;
    const res = grantChar(id);
    v17EnsureState();
    const info = { ok: true, id, isNew: res.isNew, dupJade: res.dupJade || 0, left: state.shards[id] };
    window.__v17LastShardSummon = info;
    try {
      if (res.isNew) { SFX.buff(); bigToast('조각 소환!', def.name + ' — 20개의 조각이 깨어났다', 1700); toast(def.name + ' 소환 완료! 식신록에 추가되었다.', 2200); }
      else { SFX.coin(); toast(def.name + ' 중복 소환 — 곡옥 +' + (res.dupJade || 0), 2200); }
      updateRes(); saveNow();
    } catch (e) { }
    const list = document.getElementById('hkShList'); if (list) list.innerHTML = v17ShardListHtml();
    return info;
  }
  function hkUpdateHud() {
    const b = document.getElementById('hkBeans'), t = document.getElementById('hkTime'), g = document.getElementById('hkGained');
    if (b) b.textContent = HK.beans;
    if (t) t.textContent = HK.left.toFixed(1);
    if (g) g.textContent = HK.gained;
  }
  function hkSpawn() {
    const alley = document.getElementById('hkAlley'), box = document.getElementById('hkCuts'); if (!alley || !box) return;
    const isYokai = Math.random() < 0.25;
    let img, tag, charId;
    if (isYokai) {
      const ref = FOE_POOL[Math.floor(Math.random() * 3)];
      img = ENEMIES[ref].img; tag = ENEMIES[ref].name; charId = SHIKI_IDS[Math.floor(Math.random() * SHIKI_IDS.length)];
    } else {
      charId = SHIKI_IDS[Math.floor(Math.random() * SHIKI_IDS.length)];
      img = CHARS[charId].img; tag = CHARS[charId].name;
    }
    const size = 108 + Math.round(Math.random() * 34);
    const speed = 118 + Math.random() * 72;
    const lane = [7, 22, 37, 52][Math.floor(Math.random() * 4)];
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'hk-cut' + (isYokai ? ' yokai' : '');
    el.dataset.hkId = charId; el.dataset.hkYokai = isYokai ? '1' : '0';
    el.style.height = size + 'px'; el.style.bottom = lane + '%';
    el.innerHTML = `<img src="${img}" alt="${esc(tag)}" draggable="false"><span class="hk-cut-tag">${esc(tag)}${isYokai ? ' · 요괴' : ''}</span>`;
    const cut = { el, charId, isYokai, x: -(size + 24), speed, size, dead: false, id: ++HK.seq };
    el.style.transform = `translate3d(${cut.x}px,0,0)`;
    box.appendChild(el);
    HK.list.push(cut);
  }
  function hkBeanFly(sx, sy) {
    if (window.V18 && V18.hyFx) return V18.hyFx.beanFly(sx, sy);   /* v1.8: 포물선 궤적 */
    const alley = document.getElementById('hkAlley'), fx = document.getElementById('hkFx'); if (!alley || !fx) return;
    const cx = (alley.clientWidth || 1200) / 2, cy = (alley.clientHeight || 360) - 14;
    const b = document.createElement('i'); b.className = 'hk-bean'; fx.appendChild(b);
    try {
      const anim = b.animate([
        { transform: `translate(${cx - 9}px, ${cy - 9}px) scale(1) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${sx - 9}px, ${sy - 9}px) scale(.72) rotate(220deg)`, opacity: .55 }
      ], { duration: 210, easing: 'cubic-bezier(.2,.7,.3,1)' });
      anim.onfinish = () => { try { b.remove(); } catch (e) { } };
    } catch (e) { setTimeout(() => { try { b.remove(); } catch (err) { } }, 210); }
  }
  function hkHitFx(sx, sy, cid, isYokai) {
    if (window.V18 && V18.hyFx) return V18.hyFx.hit(sx, sy, cid, isYokai);   /* v1.8: 명중 스파크 */
    const fx = document.getElementById('hkFx'); if (!fx) return;
    const def = CHARS[cid]; const nm = def ? def.name : '';
    const pop = document.createElement('div'); pop.className = 'hk-pop';
    pop.style.left = sx + 'px'; pop.style.top = sy + 'px';
    pop.innerHTML = `+1 조각 <small>${esc(nm)}${isYokai ? ' · 요괴' : ''}</small>`;
    fx.appendChild(pop); setTimeout(() => { try { pop.remove(); } catch (e) { } }, 900);
    for (let i = 0; i < 7; i++) {
      const sp = document.createElement('i'); sp.className = 'hk-spark'; fx.appendChild(sp);
      const ang = Math.random() * Math.PI * 2, dist = 34 + Math.random() * 46;
      sp.style.left = sx + 'px'; sp.style.top = sy + 'px';
      try {
        const a = sp.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * dist - 2}px, ${Math.sin(ang) * dist - 2}px) scale(.2)`, opacity: 0 }], { duration: 420 + Math.random() * 180, easing: 'cubic-bezier(.2,.8,.4,1)' });
        a.onfinish = () => { try { sp.remove(); } catch (e) { } };
      } catch (e) { setTimeout(() => { try { sp.remove(); } catch (err) { } }, 450); }
    }
  }
  function hkMissFx(sx, sy) {
    const fx = document.getElementById('hkFx'); if (!fx) return;
    const m = document.createElement('div'); m.className = 'hk-miss'; m.style.left = sx + 'px'; m.style.top = sy + 'px'; m.textContent = '빗나감';
    fx.appendChild(m); setTimeout(() => { try { m.remove(); } catch (e) { } }, 620);
  }
  function hkOnAlleyClick(e) {
    if (!HK.on || HK.beans <= 0) return;
    const alley = document.getElementById('hkAlley'); if (!alley) return;
    const cutEl = e.target && e.target.closest ? e.target.closest('.hk-cut') : null;
    const r = alley.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    HK.beans--;
    hkBeanFly(sx, sy);
    if (cutEl && cutEl.dataset.hkDead !== '1') {
      const cut = HK.list.find(c => c.el === cutEl && !c.dead);
      if (cut) {
        cut.dead = true; cutEl.dataset.hkDead = '1'; cutEl.classList.add('hit');
        const cid = cut.charId;
        v17EnsureState();
        state.shards[cid] = (state.shards[cid] || 0) + 1;
        HK.gained++;
        window.__v17LastHyakkiHit = { char: cid, shard: state.shards[cid], yokai: cut.isYokai, at: Date.now() };
        hkHitFx(sx, sy, cid, cut.isYokai);
        v17UpdateShardCard(cid);
        try { SFX.coin(); } catch (err) { }
        save();
        const k = HK.list.indexOf(cut); if (k >= 0) HK.list.splice(k, 1);
        setTimeout(() => { try { cutEl.remove(); } catch (err) { } }, 330);
      }
    } else {
      hkMissFx(sx, sy);
    }
    hkUpdateHud();
    if (HK.beans <= 0) HK.endAt = performance.now() + 520;
  }
  function hkTick(now) {
    if (!HK.on) return;
    const alley = document.getElementById('hkAlley');
    if (!alley) { v17HyakkiAbort(); return; }
    const dt = Math.min(0.06, Math.max(0.001, (now - HK.last) / 1000)); HK.last = now;
    const W = alley.clientWidth || 1200;
    HK.left = Math.max(0, HK_ROUND - (now - HK.t0) / 1000);
    for (let i = HK.list.length - 1; i >= 0; i--) {
      const c = HK.list[i]; if (c.dead) continue;
      c.x += c.speed * dt;
      c.el.style.transform = `translate3d(${c.x.toFixed(1)}px,0,0)`;
      if (c.x > W + 30) { try { c.el.remove(); } catch (e) { } HK.list.splice(i, 1); }
    }
    HK.spawnIn -= dt;
    if (HK.spawnIn <= 0) { hkSpawn(); HK.spawnIn = 0.70 + Math.random() * 0.5; }
    hkUpdateHud();
    if (HK.left <= 0) { hkEnd('시간 종료'); return; }
    if (HK.beans <= 0) {
      if (!HK.endAt) HK.endAt = now + 520;
      if (now >= HK.endAt) { hkEnd('복콩을 모두 던졌다'); return; }
    }
    HK.raf = requestAnimationFrame(hkTick);
  }
  function hkEnd(reason) {
    HK.on = false; if (HK.raf) cancelAnimationFrame(HK.raf); HK.raf = 0;
    const tok = HK.token;
    HK.list.forEach(c => { c.dead = true; if (c.el) c.el.style.pointerEvents = 'none'; });
    HK.list = [];
    setTimeout(() => { if (!HK.on && HK.token === tok) { const c = document.getElementById('hkCuts'); if (c) c.innerHTML = ''; } }, 430);
    const msg = document.getElementById('hkMsg');
    if (msg) {
      msg.classList.remove('hide');
      msg.innerHTML = `<b>라운드 종료</b><span>${esc(reason)} · 이번 라운드 획득 조각 <b>${HK.gained}</b>개</span><small>시작 버튼을 눌러 다시 도전할 수 있다</small>`;
    }
    const st = document.getElementById('hkStart');
    if (st) {
      st.disabled = false;
      const b = st.querySelector('b'), sm = st.querySelector('small');
      if (b) b.textContent = '다시 던지기'; if (sm) sm.textContent = `${HK_ROUND}초 · 복콩 ${HK_BEANS}개`;
    }
    window.__v17LastHyakkiRound = { gained: HK.gained, reason, beans: HK.beans, shards: Object.assign({}, state.shards) };
    try { hkUpdateHud(); saveNow(); } catch (e) { }
  }
  function v17HyakkiAbort() {
    HK.token++;
    if (HK.on) { HK.on = false; if (HK.raf) cancelAnimationFrame(HK.raf); HK.raf = 0; }
    HK.list = []; HK.endAt = 0;
    const c = document.getElementById('hkCuts'); if (c) c.innerHTML = '';
    const fx = document.getElementById('hkFx'); if (fx) fx.innerHTML = '';
    const msg = document.getElementById('hkMsg');
    if (msg && document.getElementById('hkStart')) {
      msg.classList.remove('hide');
      msg.innerHTML = `<b>백귀야행 · 콩 던지기</b><span>시작을 누르면 ${HK_ROUND}초 동안 달빛 골목에 요괴와 식신이 지나간다.<br>지나가는 컷아웃을 <b>탭</b>해 복콩을 맞히면 <b>식신 조각 +1</b>!</span><small>남은 복콩 ${HK_BEANS}개 · 컷아웃이 아니면 빗나간다</small>`;
    }
    const st = document.getElementById('hkStart');
    if (st) {
      st.disabled = false;
      const b = st.querySelector('b'), sm = st.querySelector('small');
      if (b) b.textContent = '복콩 던지기 시작'; if (sm) sm.textContent = `${HK_ROUND}초 · 복콩 ${HK_BEANS}개`;
    }
  }
  function hkStart() {
    v17EnsureState();
    const alley = document.getElementById('hkAlley'), box = document.getElementById('hkCuts'); if (!alley || !box) return false;
    HK.token++;
    HK.on = true; HK.beans = HK_BEANS; HK.gained = 0; HK.left = HK_ROUND; HK.list = []; HK.spawnIn = 0.8; HK.endAt = 0;
    HK.t0 = performance.now(); HK.last = HK.t0;
    box.innerHTML = ''; const fx = document.getElementById('hkFx'); if (fx) fx.innerHTML = '';
    const msg = document.getElementById('hkMsg'); if (msg) msg.classList.add('hide');
    const st = document.getElementById('hkStart');
    if (st) {
      st.disabled = true;
      const b = st.querySelector('b'), sm = st.querySelector('small');
      if (b) b.textContent = '백귀야행 진행 중…'; if (sm) sm.textContent = '컷아웃을 탭해 복콩을 던져라';
    }
    hkUpdateHud(); hkSpawn();
    HK.raf = requestAnimationFrame(hkTick);
    window.__v17HyakkiRound = { started: Date.now(), round: HK_ROUND, beans: HK_BEANS };
    return true;
  }
  function v17RenderHyakki() {
    v17EnsureState();
    const map = document.getElementById('exMap'); if (!map) return;
    v17HyakkiAbort();
    map.innerHTML = `<div class="hk-wrap">
      <div class="hk-hud">
        <div class="hk-title"><span class="hk-seal">豆</span><div><b>백귀야행</b><small>달빛 골목을 지나는 요괴·식신에게 복콩을 던져 조각을 모은다</small></div></div>
        <div class="hk-stat"><small>남은 복콩</small><b id="hkBeans">${HK_BEANS}</b></div>
        <div class="hk-stat"><small>남은 시간</small><b id="hkTime">${HK_ROUND.toFixed(1)}</b></div>
        <div class="hk-stat"><small>획득 조각</small><b id="hkGained">0</b></div>
        <button class="btn-main hk-start" id="hkStart"><b>복콩 던지기 시작</b><small>${HK_ROUND}초 · 복콩 ${HK_BEANS}개</small></button>
      </div>
      <div class="hk-alley" id="hkAlley">
        <div class="hk-sky"><i class="hk-moon"></i><i class="hk-cloud c1"></i><i class="hk-cloud c2"></i><i class="hk-hill"></i><i class="hk-eave l"></i><i class="hk-eave r"></i><span class="hk-lan l1"></span><span class="hk-lan l2"></span><span class="hk-lan l3"></span></div>
        <div class="hk-cuts" id="hkCuts"></div>
        <div class="hk-fx" id="hkFx"></div>
        <div class="hk-msg" id="hkMsg"><b>백귀야행 · 콩 던지기</b><span>시작을 누르면 ${HK_ROUND}초 동안 달빛 골목에 요괴와 식신이 지나간다.<br>지나가는 컷아웃을 <b>탭</b>해 복콩을 맞히면 <b>식신 조각 +1</b>!</span><small>남은 복콩 ${HK_BEANS}개 · 컷아웃이 아니면 빗나간다</small></div>
      </div>
      <div class="hk-shards">
        <div class="hk-sh-head"><b>식신 조각 현황</b><small>조각 ${SHARD_GOAL}개를 모으면 해당 식신을 소환할 수 있다</small></div>
        <div class="hk-sh-list" id="hkShList">${v17ShardListHtml()}</div>
      </div>
    </div>`;
    const stBtn = document.getElementById('hkStart');
    if (stBtn) stBtn.addEventListener('click', () => { try { SFX.click(); } catch (e) { } if (!HK.on) hkStart(); });
    const alley = document.getElementById('hkAlley');
    if (alley) alley.addEventListener('click', hkOnAlleyClick);
    const list = document.getElementById('hkShList');
    if (list) list.addEventListener('click', (e) => { const b = e.target.closest('[data-hk-summon]'); if (b) { e.stopPropagation(); v17HyakkiSummon(b.dataset.hkSummon); } });
  }

  /* ---------------------------------------------------------------
     5. 탐험 허브 래퍼 (결계 돌파 · 백귀야행 · 어혼 던전 탭)
     --------------------------------------------------------------- */
  const _v17RenderExplore = renderExplore;
  renderExplore = function () {
    try { const ex = v17Ex(); if (ex && ex.tab !== 'hyakki') v17HyakkiAbort(); } catch (e) { }
    _v17RenderExplore();
    try {
      const ex = v17Ex(); if (!ex) return;
      if (ex.tab === 'breach') v17BreachRender();
      else if (ex.tab === 'hyakki') v17RenderHyakki();
      else if (ex.tab === 'soul') v17DecorateSoulTab();
    } catch (e) { console.warn('v17 explore', e); }
  };
  const _v17ShowScreen = showScreen;
  showScreen = function (name) {
    _v17ShowScreen(name);
    try { if (name !== 'explore') v17HyakkiAbort(); } catch (e) { }
    try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }
  };
  try { if (window.MG) MG.showScreen = showScreen; } catch (e) { }

  /* ---------------------------------------------------------------
     6. 식신록 패널 후처리 (성장 탭 · 달마 바 · 스킬 레벨 · 어혼 부옵션)
     --------------------------------------------------------------- */
  const _v17RenderPanel = renderPanel;
  renderPanel = function () {
    _v17RenderPanel();
    try { v17AfterRenderPanel(); } catch (e) { console.warn('v17 panel', e); }
  };
  function v17SoulSubSummary(cs) {
    const acc = {};
    const order = [];
    (cs.souls || []).forEach(uid => {
      if (!uid) return;
      const inst = state.souls.find(x => x.uid === uid); if (!inst) return;
      (inst.substats || []).forEach(sb => { if (!(sb.k in acc)) { acc[sb.k] = 0; order.push(sb.k); } acc[sb.k] += sb.v; });
    });
    if (!order.length) return '<div class="ss-subsum empty">보조 옵션 없음 — 어혼을 <b>+3</b> 강화하면 보조 옵션이 붙는다</div>';
    const chips = order.map(k => `<span>${v17SubLabel({ k, v: +acc[k].toFixed(3) })}</span>`).join('');
    return `<div class="ss-subsum"><b>보조 옵션 합계</b><div class="ss-subsum-list">${chips}</div></div>`;
  }
  function v17AfterRenderPanel() {
    if (typeof panelTab === 'undefined' || panelTab !== 'roster') return;
    const body = document.getElementById('panelBody'); if (!body) return;
    const id = rosterSel; const def = CHARS[id], cs = state.chars[id];
    if (!def || !cs) return;
    if (rosterTab === 'grow') {
      const panel = body.querySelector('.rs-panel');
      if (panel) {
        panel.innerHTML = v17GrowHtml(id);
        body.querySelectorAll('[data-rstab]').forEach(b => b.classList.toggle('on', b.dataset.rstab === 'grow'));
        v17BindGrow(id);
      }
      return;
    }
    if (rosterTab === 'base') {
      const panel = body.querySelector('.rs-panel');
      if (panel && def.role !== '백귀술사' && !panel.querySelector('.rs-daruma-bar')) {
        const wrap = document.createElement('div'); wrap.innerHTML = v17DarumaBarHtml(id);
        const el = wrap.firstElementChild; panel.appendChild(el);
        const go = el.querySelector('#v17GrowGo');
        if (go) go.addEventListener('click', () => { try { SFX.click(); } catch (e) { } rosterTab = 'grow'; renderPanel(); });
      }
      const up = body.querySelector('#btnLvUp');
      const cap = v17StarCap(v17Star(id));
      if (up && def.role !== '백귀술사' && cs.lv >= cap) {
        up.disabled = true;
        const b = up.querySelector('b'), sm = up.querySelector('small');
        if (b) b.textContent = cap >= 30 ? '최대 레벨' : '승급 필요';
        if (sm) sm.textContent = cap >= 30 ? ' · 최대 레벨' : `성급 한계 Lv.${cap}`;
      }
      return;
    }
    if (rosterTab === 'skill') {
      const box = body.querySelector('.rs-skills');
      if (box && def.role !== '백귀술사') box.innerHTML = v17SkillTabHtml(id);
      return;
    }
    if (rosterTab === 'soul') {
      const panel = body.querySelector('.rs-panel');
      if (panel) {
        panel.querySelectorAll('.ss-slot.filled').forEach(el => {
          const slot = +el.dataset.soulslot; const uid = cs.souls[slot];
          const inst = uid ? state.souls.find(x => x.uid === uid) : null; if (!inst) return;
          const g = v17SoulGrade(inst); const lv = soulLv(inst);
          const sm = el.querySelector('small');
          if (sm) sm.textContent = `+${lv} · ${g}★ · ${soulSlotMainTxt(slot, lv)}`;
          el.classList.add('v17-slot-g' + g);
          el.title = `${g}★ +${lv} · ${(inst.substats || []).map(v17SubLabel).join(' · ') || '보조 옵션 없음'}`;
        });
        const side = panel.querySelector('.ss-side');
        if (side && !side.querySelector('.ss-subsum')) {
          const tip = side.querySelector('.ss-tip');
          const wrap = document.createElement('div'); wrap.innerHTML = v17SoulSubSummary(cs);
          const el = wrap.firstElementChild;
          if (tip) side.insertBefore(el, tip); else side.appendChild(el);
        }
      }
      return;
    }
  }

  /* ---------------------------------------------------------------
     7. 전투 승리 보상 — 어혼 던전 드랍 · 결계 돌파 · 달마 드랍
     --------------------------------------------------------------- */
  function v17StageKind(st) {
    if (!st || !st.id) return 'story';
    if (/^soul-\d+$/.test(st.id)) return 'soul';
    if (st._breach || /^brg-/.test(st.id)) return 'breach';
    if (/^aw-/.test(st.id)) return 'awaken';
    return 'story';
  }
  function v17GrantSoulDrops(st) {
    v17EnsureState();
    const f = parseInt(String(st.id).split('-')[1], 10) || 1;
    const pool = todaySoulIds();
    const n = 1 + (Math.random() < 0.5 ? 1 : 0);
    const got = [];
    for (let i = 0; i < n; i++) {
      let id = pool[Math.floor(Math.random() * pool.length)];
      if (i === 1 && got[0] && got[0].id === id && pool.length > 1) id = pool[(pool.indexOf(id) + 1) % pool.length];
      const grade = v17SoulGradeForFloor(f);
      const inst = v17MakeSoul(id, grade);
      state.souls.push(inst);
      got.push({ id, grade, uid: inst.uid, substats: inst.substats.map(x => Object.assign({}, x)) });
    }
    const box = document.querySelector('#result .vic-rewards');
    if (box) got.forEach(g => {
      const sd = SOULS[g.id]; const d = document.createElement('div');
      d.className = 'rs-drop v17-soul-chip r-' + sd.rarity; d.style.setProperty('--rc', rarColor(sd.rarity));
      d.innerHTML = `어혼 <b>${g.grade}★</b> ${esc(sd.name)} <small>${g.substats.map(v17SubLabel).join(' · ')}</small>`;
      box.appendChild(d);
    });
    window.__v17LastDrops = { kind: 'soul', floor: f, souls: got, daruma: { red: 0, white: 0, black: 0 } };
    try { toast(`어혼 획득! ${got.map(g => SOULS[g.id].name + ' ' + g.grade + '★').join(' · ')}`, 2300); } catch (e) { }
    return got;
  }
  function v17GrantDarumaDrops(kind) {
    const o = { red: 0, white: 0, black: 0 };
    if (kind === 'soul') { o.red = 1; if (Math.random() < 0.30) o.white = 1; if (Math.random() < 0.15) o.black = 1; }
    else if (kind === 'breach') { if (Math.random() < 0.55) o.red = 1; if (Math.random() < 0.35) o.white = 1; if (Math.random() < 0.22) o.black = 1; }
    else if (kind === 'awaken') { o.red = 1; if (Math.random() < 0.18) o.white = 1; if (Math.random() < 0.10) o.black = 1; }
    else { if (Math.random() < 0.40) o.red = 1; if (Math.random() < 0.14) o.white = 1; if (Math.random() < 0.08) o.black = 1; }
    state.daruma.red += o.red; state.daruma.white += o.white; state.daruma.black += o.black;
    if (!window.__v17LastDrops) window.__v17LastDrops = { kind, souls: [], daruma: o };
    window.__v17LastDrops.daruma = o;
    window.__v17LastDrops.darumaTotal = Object.assign({}, state.daruma);
    const box = document.querySelector('#result .vic-rewards');
    if (box) {
      const add = (t, cls) => { const d = document.createElement('div'); d.className = 'rs-drop v17-daruma-chip ' + cls; d.innerHTML = t; box.appendChild(d); };
      if (o.red) add(`붉은 달마 <small>초대 +${o.red}</small>`, 'dr-red');
      if (o.white) add(`하얀 달마 <small>봉황 +${o.white}</small>`, 'dr-white');
      if (o.black) add(`검은 달마 <small>어행 +${o.black}</small>`, 'dr-black');
    }
    return o;
  }
  const _v17EndBattle = endBattle;
  endBattle = function (outcome) {
    const st = B && B.st;
    const kind = v17StageKind(st);
    if (kind === 'soul' && st && outcome === 'win') { st.drop = null; st.soul2 = null; }   /* v1.7: 요일 4종 랜덤 1~2개 드랍으로 대체 */
    const r = _v17EndBattle(outcome);
    if (outcome !== 'win' || !st) return r;
    try {
      window.__v17LastDrops = { kind: kind, souls: [], daruma: { red: 0, white: 0, black: 0 } };
      if (kind === 'soul') v17GrantSoulDrops(st);
      else if (kind === 'breach') v17BreachOnWin(st);
      v17GrantDarumaDrops(kind);
      try { updateRes(); saveNow(); } catch (e) { }
    } catch (e) { console.warn('v17 endBattle', e); }
    return r;
  };

  /* ---------------------------------------------------------------
     8. 초기화 · 공개 API
     --------------------------------------------------------------- */
  try { v17EnsureState(); } catch (e) { }
  try {
    if (typeof V14_DUNGEONS !== 'undefined' && V14_DUNGEONS.soul) V14_DUNGEONS.soul.sub = '요일마다 어혼 4종이 다르게 드랍 · 층이 오를수록 3~6성';
  } catch (e) { }

  window.V17 = {
    ensure: v17EnsureState,
    baseStar: v17BaseStar, starOf: v17Star, starCap: v17StarCap, promoteCost: PROMOTE_COST,
    skillLv: v17SkillLv,
    boostedSkill: function (id, key) { return v17BoostSkill(CHARS[id], key, v17SkillLv(id, key)); },
    boostKit: v17BoostKit,
    useRed: v17UseRed, useWhite: v17UseWhite, useBlack: v17UseBlack,
    grantDaruma: function (red, white, black) { v17EnsureState(); state.daruma.red += red || 0; state.daruma.white += white || 0; state.daruma.black += black || 0; save(); return Object.assign({}, state.daruma); },
    grantSoul: function (id, grade) { v17EnsureState(); const inst = v17MakeSoul(id, grade || 5); state.souls.push(inst); save(); return inst; },
    growHtml: v17GrowHtml, skillTabHtml: v17SkillTabHtml,
    weekPool: v17WeekPool, todayPool: function () { return todaySoulIds(); },
    soulGrade: v17SoulGrade, soulGradeBase: v17SoulGradeBase, soulGradeForFloor: v17SoulGradeForFloor, makeSoul: v17MakeSoul, addSub: v17AddSub, subLabel: v17SubLabel,
    grantSoulDrops: v17GrantSoulDrops,
    breach: { cards: function (gen) { return v17BreachCards(gen); }, start: v17BreachStart, render: v17BreachRender },
    hyakki: {
      start: hkStart, abort: v17HyakkiAbort, spawn: hkSpawn, summon: v17HyakkiSummon,
      state: function () { return { on: HK.on, beans: HK.beans, left: HK.left, gained: HK.gained, cuts: HK.list.length, endAt: HK.endAt }; },
      shardList: v17ShardListHtml, round: HK_ROUND, beanMax: HK_BEANS, goal: SHARD_GOAL
    },
    soulPicker: function (cid, slot) { openSoulPicker(cid, slot); },
    stageKind: v17StageKind,
    _hk: HK
  };
})();
