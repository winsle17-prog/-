#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""도담록 v2.4 데이터 검증 — `python3 tools/validate_data.py`
설계서(work/docs/dodamrok_rpg_design.md) §2 스키마 필수 필드·enum·참조 무결성 검사. exit 0=통과."""
import json, os, sys, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
ERRORS = []; WARN = []; COUNTS = {}
def E(msg): ERRORS.append(msg)
def load(name):
    p = os.path.join(DATA, name)
    if not os.path.exists(p): E('missing file: data/' + name); return None
    try: return json.load(open(p))
    except Exception as ex: E('invalid json %s: %s' % (name, ex)); return None

RAR = ['N', 'R', 'SR', 'SSR', 'SP']
ROLES = ['nuker', 'aoe', 'supporter', 'speed', 'control', 'tank', 'healer', 'onmyoji']
ELEM = ['fire', 'water', 'wind', 'thunder', 'dark', 'light']
SLOTS = ['basic', 'active', 'onmyoji']
KINDS = ['damage', 'heal', 'buff', 'debuff', 'shield', 'special']
SIDES = ['enemy', 'ally', 'self']; MODES = ['single', 'all', 'lowestHp']
HOOKS = ['OnBattleStart', 'OnRoundStart', 'OnTurnStart', 'OnBeforeAction', 'OnCast', 'OnBeforeAttack', 'OnDamageCalc', 'OnHit', 'OnCrit', 'OnDamaged', 'OnKill', 'OnDeath', 'OnAfterAction', 'OnTurnEnd', 'OnGaugeChange', 'OnOnibiChange', 'OnStatusApplied', 'OnStatusRemoved', 'OnBattleEnd', 'OnHeal', 'OnStatCalc']
OPS = ['dealDamage', 'spreadOverkill', 'extraDamage', 'heal', 'mulHeal', 'addShield', 'applyStatus', 'removeStatus', 'addStack', 'consumeStack', 'addStat', 'mulDamage', 'gainOnibi', 'consumeOnibi', 'pushGauge', 'pullGauge', 'extraTurn', 'cooperate', 'counter', 'taunt', 'ignoreDef', 'consumeHp', 'log']
STEP_TYPES = ['dim', 'cutin', 'camera.zoom', 'spawn', 'shake', 'hitstop', 'damagePopup', 'camera.reset', 'restore', 'flash']
STAT_KEYS = ['hp', 'atk', 'def', 'spd', 'crit', 'critDmg']

rules = load('rules.json'); shiki = load('shikigami.json'); skillsJ = load('skills.json'); pasJ = load('passives.json')
statJ = load('statuses.json'); soulJ = load('souls.json'); vfxJ = load('vfx.json'); dgnJ = load('dungeons.json'); enJ = load('enemies.json'); manJ = load('manifest.json'); gpJ = load('gacha_pools.json')
def check_head(obj, nm):
    if not isinstance(obj, dict): E(nm + ': not object'); return
    if obj.get('schemaVersion') != 1: E(nm + ': schemaVersion must be 1')
    if not isinstance(obj.get('dataVersion'), str) or not obj.get('dataVersion'): E(nm + ': dataVersion missing')
for o, n in [(rules, 'rules'), (shiki, 'shikigami'), (skillsJ, 'skills'), (pasJ, 'passives'), (statJ, 'statuses'), (soulJ, 'souls'), (vfxJ, 'vfx'), (dgnJ, 'dungeons'), (enJ, 'enemies')]:
    if o: check_head(o, n)
if rules:
    for k in ['gauge', 'onibi', 'damage', 'effect', 'limits']:
        if not isinstance(rules.get(k), dict): E('rules.json missing ' + k)
    if rules.get('onibi', {}).get('max') != 8: E('rules.onibi.max must be 8')
    if rules.get('onibi', {}).get('start') != 3: E('rules.onibi.start must be 3')
    if rules.get('gauge', {}).get('max') != 100: E('rules.gauge.max must be 100')
    if rules.get('damage', {}).get('defConst') != 520: E('rules.damage.defConst must be 520')
def loc(v, where):
    if not isinstance(v, dict) or not v.get('ko') or not v.get('ja'): E(where + ': name must have ko/ja')

# statuses
statuses = {}
for s in (statJ or {}).get('statuses', []):
    if not s.get('id'): E('status missing id'); continue
    statuses[s['id']] = s
    loc(s.get('name'), 'status ' + s['id'])
    if s.get('kind') not in ['good', 'bad', 'cc', 'mark']: E('status %s bad kind %s' % (s['id'], s.get('kind')))
    if not isinstance(s.get('mods'), list): E('status %s mods must be array' % s['id'])

# skills
skills = {}
for s in (skillsJ or {}).get('skills', []):
    sid = s.get('id') or ''
    if not sid.startswith('sk_'): E('skill id must start sk_: ' + sid)
    if sid in skills: E('duplicate skill id ' + sid)
    skills[sid] = s
    loc(s.get('name'), 'skill ' + sid); loc(s.get('desc'), 'skill ' + sid)
    if s.get('slot') not in SLOTS: E('skill %s bad slot %s' % (sid, s.get('slot')))
    if s.get('kind') not in KINDS: E('skill %s bad kind %s' % (sid, s.get('kind')))
    if not isinstance(s.get('cost', {}).get('onibi'), int): E('skill %s cost.onibi missing' % sid)
    t = s.get('target') or {}
    if t.get('side') not in SIDES or t.get('mode') not in MODES: E('skill %s bad target %s' % (sid, t))
    if not isinstance(s.get('hits'), int): E('skill %s hits must be int' % sid)
    dmg = s.get('damage') or {}
    if dmg.get('scale') not in ['atk', 'hp', 'def'] or not isinstance(dmg.get('mult'), (int, float)): E('skill %s bad damage %s' % (sid, dmg))
    if s.get('kind') == 'damage' and s.get('hits', 0) < 1: E('skill %s kind=damage needs hits>=1' % sid)
    if not isinstance(s.get('effects'), list): E('skill %s effects must be array' % sid)
    for ef in s.get('effects', []):
        if ef.get('op') not in OPS: E('skill %s unknown op %s' % (sid, ef.get('op')))
        if ef.get('op') == 'applyStatus' and ef.get('statusId') not in statuses: E('skill %s applyStatus unknown status %s' % (sid, ef.get('statusId')))
    if not isinstance(s.get('cooldown'), int): E('skill %s cooldown must be int' % sid)
    if not (s.get('vfxId') or '').startswith('vfx_'): E('skill %s vfxId missing/bad' % sid)

# vfx
timelines = {}
for t in (vfxJ or {}).get('timelines', []):
    tid = t.get('id') or ''
    if not tid.startswith('vfx_'): E('timeline id must start vfx_: ' + tid)
    if tid in timelines: E('duplicate timeline ' + tid)
    timelines[tid] = t
    loc(t.get('name'), 'timeline ' + tid)
    steps = t.get('steps') or []
    if not steps: E('timeline %s has no steps' % tid); continue
    ats = [st.get('at') for st in steps]
    if ats != sorted(ats): E('timeline %s steps not sorted by at' % tid)
    if max(ats) > t.get('durationMs', 0): E('timeline %s step beyond durationMs' % tid)
    for st in steps:
        if st.get('type') not in STEP_TYPES: E('timeline %s unknown step type %s' % (tid, st.get('type')))
    types = {st.get('type') for st in steps}
    for need in ['dim', 'camera.zoom', 'spawn', 'damagePopup', 'camera.reset']:
        if need not in types: E('timeline %s missing required stage %s' % (tid, need))

# shikigami
shikiIds = {}
for c in (shiki or {}).get('shikigami', []):
    cid = c.get('id') or ''
    if cid in shikiIds: E('duplicate shikigami id ' + cid)
    shikiIds[cid] = c
    loc(c.get('name'), 'shikigami ' + cid)
    if c.get('rarity') not in RAR: E('shikigami %s bad rarity' % cid)
    if c.get('role') not in ROLES: E('shikigami %s bad role %s' % (cid, c.get('role')))
    if c.get('element') not in ELEM: E('shikigami %s bad element' % cid)
    st = c.get('stats') or {}
    for k in STAT_KEYS:
        if not isinstance(st.get(k), (int, float)): E('shikigami %s stats.%s missing' % (cid, k))
    if not isinstance(c.get('skillIds'), list) or not c.get('skillIds'): E('shikigami %s skillIds empty' % cid)
    for sid in c.get('skillIds', []):
        if sid not in skills: E('shikigami %s references unknown skill %s' % (cid, sid))
        elif skills[sid].get('owner') != cid: E('skill %s owner %s != %s' % (sid, skills[sid].get('owner'), cid))
    if not isinstance(c.get('passiveIds'), list): E('shikigami %s passiveIds must be array' % cid)
    if not (c.get('art') or {}).get('portrait'): E('shikigami %s art.portrait missing' % cid)
    elif not os.path.exists(os.path.join(ROOT, c['art']['portrait'])): WARN.append('shikigami %s art not found: %s' % (cid, c['art']['portrait']))

# passives
passives = {}
for p in (pasJ or {}).get('passives', []):
    pid = p.get('id') or ''
    if not pid.startswith('p_'): E('passive id must start p_: ' + pid)
    if pid in passives: E('duplicate passive ' + pid)
    passives[pid] = p
    loc(p.get('name'), 'passive ' + pid); loc(p.get('desc'), 'passive ' + pid)
    if p.get('hook') not in HOOKS: E('passive %s bad hook %s' % (pid, p.get('hook')))
    if not isinstance(p.get('priority'), int): E('passive %s priority must be int' % pid)
    if p.get('scope') not in ['owner', 'team', 'battle']: E('passive %s bad scope' % pid)
    if not isinstance(p.get('unique'), bool): E('passive %s unique must be bool' % pid)
    def chk_actions(arr, tag):
        for a in arr or []:
            if a.get('op') not in OPS: E('passive %s %s unknown op %s' % (pid, tag, a.get('op')))
            if a.get('op') == 'applyStatus' and a.get('statusId') not in statuses: E('passive %s %s unknown status %s' % (pid, tag, a.get('statusId')))
            if a.get('op') == 'addStack' and a.get('statusId') not in statuses: E('passive %s %s unknown status %s' % (pid, tag, a.get('statusId')))
    chk_actions(p.get('actions'), 'actions'); chk_actions(p.get('elseActions'), 'elseActions')
    if isinstance(p.get('awaken'), dict): chk_actions(p['awaken'].get('actions'), 'awaken.actions')
    if p.get('owner') and p['owner'] not in shikiIds: E('passive %s owner unknown %s' % (pid, p.get('owner')))
for cid, c in shikiIds.items():
    for pid in c.get('passiveIds', []):
        if pid not in passives: E('shikigami %s references unknown passive %s' % (cid, pid))
        elif passives[pid].get('owner') not in (None, cid): E('passive %s owner %s != %s' % (pid, passives[pid].get('owner'), cid))

# enemies
enemies = {}
for e in (enJ or {}).get('enemies', []):
    eid = e.get('id') or ''
    if not eid.startswith('e_'): E('enemy id must start e_: ' + eid)
    if eid in enemies: E('duplicate enemy ' + eid)
    enemies[eid] = e
    loc(e.get('name'), 'enemy ' + eid)
    for k in STAT_KEYS:
        if not isinstance((e.get('stats') or {}).get(k), (int, float)): E('enemy %s stats.%s missing' % (eid, k))
    for sid in e.get('skillIds', []):
        if sid not in skills: E('enemy %s references unknown skill %s' % (eid, sid))
        elif skills[sid].get('owner') != eid: E('skill %s owner %s != %s' % (sid, skills[sid].get('owner'), eid))
for sid, s in skills.items():
    ow = s.get('owner')
    if ow not in shikiIds and ow not in enemies: E('skill %s owner %s does not exist' % (sid, ow))
    if s.get('vfxId') and s['vfxId'] not in timelines: E('skill %s vfxId %s not in vfx.json' % (sid, s.get('vfxId')))

# souls
soulIds = {}
for s in (soulJ or {}).get('souls', []):
    sid = s.get('id') or ''
    if not sid.startswith('s_'): E('soul id must start s_: ' + sid)
    soulIds[sid] = s
    loc(s.get('name'), 'soul ' + sid)
    for k in ['rarity', 'maxLv', 'slotMains', 'statsPerLv', 'subStats', 'setEffects', 'drop']:
        if s.get(k) in (None, '', [], {}): E('soul %s missing %s' % (sid, k))
    pieces = set()
    for se in s.get('setEffects', []):
        pieces.add(se.get('pieces'))
        if se.get('hook') not in HOOKS: E('soul %s bad hook %s' % (sid, se.get('hook')))
        for a in se.get('actions', []):
            if a.get('op') not in OPS: E('soul %s unknown op %s' % (sid, a.get('op')))
    if 2 not in pieces or 4 not in pieces: E('soul %s must have 2-set and 4-set effects' % sid)

# dungeons
dgn = {}
for d in (dgnJ or {}).get('dungeons', []):
    did = d.get('id') or ''
    dgn[did] = d
    loc(d.get('name'), 'dungeon ' + did)
    if d.get('type') not in ['story', 'soul_dungeon', 'awaken', 'breach']: E('dungeon %s bad type' % did)
    if not d.get('rounds'): E('dungeon %s has no rounds' % did)
    for r in d.get('rounds', []):
        for wv in r.get('waves', []):
            for en in wv.get('enemies', []):
                if en.get('ref') not in enemies: E('dungeon %s references unknown enemy %s' % (did, en.get('ref')))
    if not isinstance(d.get('rewards'), dict): E('dungeon %s rewards missing' % did)

# gacha pools (원작 기준 + 상위 등급 상대 +20%)
if gpJ:
    for p in gpJ.get('pools', []):
        tot = round(sum(p.get('rates', {}).values()), 6)
        if abs(tot - 1.0) > 1e-4: E('gacha pool %s rates sum=%s != 1' % (p.get('id'), tot))
        if p.get('tenPullMin') or (p.get('guarantee') not in (None, {})): E('gacha pool %s must not have non-original guarantee' % p.get('id'))
    jadePools = [p for p in gpJ['pools'] if p.get('id') == 'banner_jade_standard']
    if jadePools:
        r = jadePools[0]['rates']
        for k, v2 in [('SR', 0.24), ('SSR', 0.012), ('SP', 0.003), ('UR', 0.0012), ('R', 0.7438)]:
            if abs(r.get(k, 0) - v2) > 1e-6: E('jade pool rate %s=%s expected %s' % (k, r.get(k), v2))
    old = [p for p in gpJ['pools'] if p.get('id') == 'banner_old_ticket']
    if old:
        r = old[0]['rates']
        if abs(r.get('R', 0) - 0.156) > 1e-6 or abs(r.get('N', 0) - 0.844) > 1e-6: E('old ticket rates expected N 0.844 / R 0.156')
        if any(k in r for k in ['SR', 'SSR', 'SP', 'UR']): E('old ticket pool must not contain SR+')
# manifest consistency
COUNTS = {'gachaPools': len((gpJ or {}).get('pools', [])), 'shikigami': len(shikiIds), 'skills': len(skills), 'passives': len(passives), 'statuses': len(statuses), 'souls': len(soulIds), 'timelines': len(timelines), 'dungeons': len(dgn), 'enemies': len(enemies)}
if manJ:
    for k, v in (manJ.get('counts') or {}).items():
        if COUNTS.get(k) != v: E('manifest count %s=%s but actual %s' % (k, v, COUNTS.get(k)))
    if (manJ.get('dataVersion') != (rules or {}).get('dataVersion')): E('manifest dataVersion mismatch')

# sample role coverage (M1 DoD)
roles = {c.get('role') for c in shikiIds.values()}
for need in ['nuker', 'aoe', 'supporter', 'speed', 'control']:
    if need not in roles: E('sample role missing from shikigami.json: ' + need)
if len(shikiIds) < 5: E('MVP needs at least 5 sample shikigami')

out = collections.OrderedDict([('ok', len(ERRORS) == 0), ('errors', ERRORS), ('warnings', WARN), ('counts', COUNTS), ('dataVersion', (rules or {}).get('dataVersion'))])
print(json.dumps(out, ensure_ascii=False, indent=2))
sys.exit(0 if not ERRORS else 1)
