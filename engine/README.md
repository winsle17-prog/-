# 도담록 전투 엔진 v2.4 — M1 (1단계 MVP)

데이터(JSON) 기반 턴제 수집형 RPG 전투 코어. 기존 도담록 v2.2(`index.html`)는 건드리지 않고
별도 진입점 **`engine.html`** 로 얹었다. (v2.2 본게임 연동은 M4 — 설계서 `work/docs/dodamrok_rpg_design.md`)

## 진입점 · 파일
| 경로 | 내용 |
|---|---|
| `engine.html` | MVP 최소 실행 화면 (원작 음양사 전투 UI 구성 · 디버그 바) |
| `data/*.json` | `rules · statuses · shikigami · skills · passives · souls · vfx · dungeons · enemies · gacha_pools · manifest` |
| `data/schema/*.schema.json` | JSON Schema(2020-12) 9종 — 필드·enum·참조 계약 |
| `data.bundle.js` | 빌드 산출물(`window.DODAM_DATA`) — `fetch`가 막히는 file:// 등에서만 폴백 |
| `tools/validate_data.py` | 데이터 검증 (필수 필드·enum·참조 무결성·카운트) → JSON 출력, 오류 시 exit 1 |
| `tools/build_data.py` | `data/*.json` → `data.bundle.js` 인라인 번들(해시·카운트 출력) |
| `engine/core/*.js` | 순수 시뮬레이터 (DOM·시간·`Math.random` 없음 · 캐릭터 ID 분기 0건) |
| `engine/pres/*.js` | 프레젠테이션 (타임라인 시계·카메라·컷인·무대 DOM·화면 컨트롤러) |
| `engine/mvp.css` | 화면 스타일 (먹빛·한지·금빛 · 데스크톱 1280×720 / 모바일 390×844) |

```bash
python3 tools/validate_data.py   # exit 0 확인
python3 tools/build_data.py      # 데이터 수정 후 번들 갱신
```

## 코어 API 진입점 (다음 루프 작업: 편성·던전·가챠/육성·로컬 세이브가 붙을 곳)
전역 네임스페이스 `window.DODAM` (`DODAM.core`, `DODAM.pres`, `DODAM.version = '2.4-mvp'`).

- **데이터**: `DODAM.core.battle.prepare(rawBundle)` → `prep` / `validatePrep(prep)` → `{ok, errors, dataVersion}`.
  화면의 현재 번들: `DODAM.pres.mvp.state().prepared` (또는 `window.DODAM_DATA`).
- **시뮬레이터 생성**: `DODAM.core.battle.createSim(prep, { dungeonId, party:[defId…], seed, awaken:{id:true}, wave })`.
  `sim = { units{uid}, order[], events[], tick, seq, round, onibi, onibiCharge, queue[], active, over, winner, rng, commandLog[] }`
  유닛 uid 규칙 `u_a<slot>`(아군) / `u_e<slot>`(적), `sim.emit(type, fields)` → `{seq, tick, type, …}`.
- **한 턴 흐름(화면이 사용하는 순서 그대로)**:
  `battle.tick(sim)` (1 논리 프레임 16.67ms → 준비 유닛 `{uid}` 또는 null)
  → `battle.beginTurn(sim, uid)` (`{uid, skipped, reason}` — 중독·빙결/기절 스킵)
  → `battle.availableSkills(sim, uid)` → `battle.chooseCommand(sim, uid)` (데이터 범용 AI)
  → `battle.performAction(sim, uid, skillId, targetUid)` (`{actor, skillId, kind, vfxId, targets, events}`)
  → `battle.endTurn(sim, uid)` (지속 턴·쿨다운·게이지 초과분 보존·도깨비불 충전·라운드).
  일괄 진행: `battle.runAuto(sim, {maxTicks, maxActions, onAction})` → `{winner, over, round, ticks, actions}`.
- **결과·리플레이**: `battle.snapshot(sim, 'ko'|'ja')` / `battle.resultHash(sim)` (시드+커맨드 로그 동일 → 같은 해시)
  / `battle.eventsSince(sim, seq)` / `battle.timelineFor(sim, vfxId)`.
- **하위 모듈**: `DODAM.core.turnbar` (`effSpd · tick · pushGauge · pullGauge · consumeTurn · dequeue`),
  `onibi` (`start · gain · spend · onAllyActionEnd · progress`), `status` (`apply · remove · has · statMods · bucketPct · tickTurnEnd`),
  `hooks` (`dispatch · buildModules · runAction · evalCond · getOp`), `ops` (op 레지스트리),
  `damage` (`calcAndApply · spreadDamage · applyDirect · dotDamage · killUnit`), `rng` (`make · hashSeed`).
- **프레젠테이션**: `DODAM.pres.timeline` (`createClock({scale, paused})` — `advance(realDt) · stepFrame() · pause/resume · setSpeed · wait(ms) · onTick`;
  `playTimeline(clock, timeline, {onStep, onTick, onDone})` → `{state, promise, cancel, skip}`),
  `DODAM.pres.camera`, `DODAM.pres.cutin`, `DODAM.pres.stage`, `DODAM.pres.mvp`
  (`start({dungeonId, party, seed, awaken, auto, speed}) · setSpeed · pause/resume · stepFrame · setLang · pickSkill · onUnitClick · cancelSelection · snap() · sim() · clock() · counters() · runHeadless({dungeonId, seed, party}) · refresh()`).

## 새 캐릭터를 데이터만으로 추가하기 (코드 수정 0)
1. `data/shikigami.json` → `shikigami[]` 에 항목 추가:
   `{ id, codexNo, name:{ko,ja}, rarity(N|R|SR|SSR|SP), role, element, maxLevel, stats:{hp,atk,def,spd,crit,critDmg,hit,res}, growth:{…}, skillIds:[…], passiveIds:[…], soulSlots, awaken:{available, statMods[]}, art:{portrait,…}, voice:{ja}, lore:{ko,ja}, flags:{…}, tags:[…] }`
2. `data/skills.json` → 스킬 추가: `{ id:'sk_<charId>_<key>', owner:'<charId>', name:{ko,ja}, slot:'basic'|'active'|'onmyoji', kind:'damage'|'buff'|'debuff'|'shield'|'heal'|'special', cost:{onibi}, target:{side:'enemy'|'ally'|'self', mode:'single'|'all'|'lowestHp'}, hits, damage:{scale,mult,ignoreDefPct,damageType}, effects:[{op, …}], cooldown, vfxId, voiceKey, tags[], desc:{ko,ja} }`
   · 사용 가능한 `op`: `gainOnibi · consumeOnibi · consumeHp · applyStatus · removeStatus · addStack · consumeStack · taunt · addShield · heal · mulHeal · addStat · mulDamage · ignoreDef · pushGauge · pullGauge · extraTurn · spreadOverkill · extraDamage · dealDamage · counter · cooperate · log`
3. (선택) `data/passives.json` → 패시브 추가: `{ id:'p_<charId>_<key>', owner:'<charId>', hook:'OnBattleStart'|'OnTurnStart'|'OnBeforeAttack'|'OnDamageCalc'|'OnHit'|'OnCrit'|'OnDamaged'|'OnKill'|'OnDeath'|'OnTurnEnd'|'OnRoundStart'|'OnAfterAction'|'OnCast', priority, scope:'owner'|'team'|'battle', unique, when:{조건}, actions:[…ops], elseActions:[…] }`
4. `data/vfx.json` 의 타임라인(`vfxId`)을 새로 만들거나 기존 것을 재사용.
5. `python3 tools/validate_data.py && python3 tools/build_data.py` → 끝. (테스트로 6번째 캐릭터 추가 검증됨)

## 전투 입력 흐름 (원작 음양사 방식 · `engine.html` / 2단계)
1. 아군 차례 → 우하단 **원형 스킬 메달** 활성 (도깨비불 부족·쿨다운·침묵은 `.off` + 사유 표시, 선택 불가).
2. 메달 탭 → **선택 상태**: 메달 발광(`.selected`) · 중앙 하단 **스킬 정보 판**(이름·설명·대상) · 시전자 머리 위 「✦ 스킬 선택」 배지 · 대상 **조준 마커**(적은 붉은 링, 아군은 푸른 링).
3. 적(또는 아군) 탭 → **발동**: 스킬명 판 + 컷인 + VFX 타임라인 + 데미지 팝업.
   · 아무것도 선택하지 않은 채 적 탭 = **기본 공격**. · 같은 메달 다시 탭 / 무대 빈 곳 탭 = **선택 취소**.
4. `자동 ▸` 토글 = AI가 아군 커맨드까지 대신 선택(검증·데모용).

## VFX 타임라인 · 디버그 바
- `data/vfx.json`: 스킬별 `{ id, skillId, durationMs, steps:[{at(ms), type, …}] }`, `frameMs: 16.6667`, `debugSpeeds:[0.25,1,2]`.
  단계 `type`: `dim · cutin · camera.zoom · spawn(fx,color,leaves) · shake · hitstop(frames) · damagePopup(hitIndex) · camera.reset · restore · flash`.
- 디버그 바(화면 하단 고정): **0.25x / 1x / 2x · ⏸ 일시정지 · ▶| 1프레임(정확히 16.667ms)**,
  현재 시계 `T ms · F 프레임 · ×배율 · step` 과 현재 타임라인 `elapsed · frame · 단계 → 다음 단계` 표시.
  배속·정지·프레임 이동은 **보여 주는 속도만** 바꾸며 결과(core)에는 영향 없음(결과 선확정 → 타임라인 재생).

## M1 샘플 5인 (역할 매핑)
| 역할 | 식신 | 핵심 |
|---|---|---|
| 단일 누커·처형 | 자목동자 `akatsuki` (SSR) | 「지옥의 손」 220% + 공격력 감소 55% · 패시브 「화풀이」 OnKill 잉여 피해 전이 50%(각성 100%) · elseActions 「분노의 불꽃」 중첩 |
| 광역 다단히트 | 다이텐구 `tenmaru` (SSR) | 「날개의 칼날」 적 전체 2히트 · 「폭풍의 눈」 132% 전체 + 침묵 |
| 도깨비불 수급·서포터 | 좌부동자 `zashiki` (R) | 「전화위복」 HP 20% → 도깨비불 +2 · 패시브 「복운번영」 OnBattleStart +2(각성 +3) · 「영혼의 불꽃」 OnHit 50% +1 |
| 속도·행동게이지 조작 | 산토끼 `yama` (R) | 「토끼춤」 도깨비불 2 → 아군 게이지 +30% + 공격력 증가 · 「산토끼의 북」 |
| 디버퍼·제어 | 아베노 세이메이 `sira` (SSR) | 「멸」 받는 피해 증가(weak) · 「성(星)」 공격력 증가 · 「수(水)」 보호막 · 적은 `e_oni/e_karasu/e_hone/e_kuro` |

스테이지: `mvp_standard`(승리 · 5라운드 이상) / `mvp_boss`(패배). 어혼(2/4세트)은 데이터·스키마만 준비, 전투 적용은 M2.

## 검증
- `work/mg_v24_test.py` (Playwright): 데이터·코어·UI 99개 단언 — 데이터 검증, 캐릭터 ID 분기 0건,
  턴 바 12케이스, 도깨비불 7케이스, 훅 7케이스, 데미지 8케이스, 결정론·역할 기여·승/패·6번째 캐릭터,
  타임라인 스케줄러·배속/정지/1프레임, 라이브 2단계 입력·언어 토글·모바일 390×844.
- 라이브: `https://winsle17-prog.github.io/-/engine.html` (`work/mg_v24_live.py`).

## 설계서와의 차이(환경 제약)
- Node.js가 없는 환경이라 설계서의 `tools/*.mjs` 대신 **Python 3 도구**(`tools/*.py`)로 구현.
- `index.html`(v2.2 라이브)을 건드리지 않기 위해 `?engine=mvp` 분기 대신 **별도 `engine.html`** 로 분리.
- 훅 이름·필드명·디렉터리 구조는 설계서를 그대로 따름.
