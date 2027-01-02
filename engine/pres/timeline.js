'use strict';
/* =====================================================================
   도담록 v2.4 · engine/pres/timeline.js — 프레젠테이션 시계 · VFX 타임라인 스케줄러
   · 고정 60fps 논리 스텝(frameMs = 1000/60 ≈ 16.67ms)
   · timeScale ∈ {0.25, 1, 2} · paused · stepFrame() = 정확히 1 논리 스텝
   · 타임라인은 data/vfx.json (at ms · hitIndex 마커) — 스킵/배속/정지는
     "보여 주는 속도"만 바꾸고 core 결과를 바꾸지 않는다.
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.pres = D.pres || {};

  const FRAME_MS = 1000 / 60;

  function createClock(opts) {
    opts = opts || {};
    const frameMs = opts.frameMs || FRAME_MS;
    let time = 0, scale = opts.scale || 1, paused = !!opts.paused;
    const waiters = [];
    const listeners = [];
    const stats = { steps: 0, advances: 0, frameSteps: 0 };

    function notify() {
      for (let i = 0; i < listeners.length; i++) { try { listeners[i](); } catch (e) { } }
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (time >= waiters[i].at - 1e-9) { const w = waiters.splice(i, 1)[0]; try { w.res(); } catch (e) { } }
      }
    }
    const clock = {
      frameMs: frameMs,
      get time() { return time; },
      get timeMs() { return time; },
      get scale() { return scale; },
      get paused() { return paused; },
      get stats() { return stats; },
      setSpeed(s) { scale = +s || 1; return scale; },
      pause() { paused = true; },
      resume() { paused = false; },
      togglePause() { paused = !paused; return paused; },
      /* 실시간 rAF 루프에서 호출: 정지 상태면 0, 아니면 realDt × timeScale 만큼 진행 */
      advance(realDtMs) {
        if (paused) return 0;
        const dt = Math.min(100, Math.max(0, realDtMs || 0)) * scale;
        if (dt <= 0) return 0;
        time += dt; stats.advances++; stats.steps++;
        notify();
        return dt;
      },
      /* 1프레임 이동 — 배율·정지와 무관하게 정확히 frameMs(16.67ms) 진행 */
      stepFrame() {
        time += frameMs; stats.frameSteps++; stats.steps++;
        notify();
        return frameMs;
      },
      /* 논리 시간 ms 대기 (배속이면 실시간은 ms/scale) */
      wait(ms) {
        return new Promise(res => { waiters.push({ at: time + (ms || 0), res: res }); });
      },
      onTick(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; },
      _setTime(t) { time = t; notify(); },
      _pendingWaiters() { return waiters.length; },
    };
    return clock;
  }

  /* 타임라인 재생기: clock.time 경과에 따라 steps(at) 를 순서대로 발화 */
  function playTimeline(clock, timeline, handlers) {
    handlers = handlers || {};
    const steps = ((timeline && timeline.steps) || []).slice().sort((a, b) => a.at - b.at);
    const dur = (timeline && timeline.durationMs) || 1000;
    const start = clock.time;
    let idx = 0, done = false;
    const state = {
      timelineId: timeline ? timeline.id : null, durationMs: dur, start: start,
      elapsed: 0, frame: 0, currentStep: null, currentStepIndex: -1, nextStep: steps[0] || null, firedCount: 0, done: false,
    };
    let off = null;
    let resolveDone = null;
    const promise = new Promise(res => { resolveDone = res; });

    function process() {
      if (done) return;
      const elapsed = clock.time - start;
      state.elapsed = elapsed;
      state.frame = Math.floor(elapsed / clock.frameMs + 1e-6);
      let fired = 0;
      while (idx < steps.length && steps[idx].at <= elapsed + 1e-6) {
        const st = steps[idx];
        state.currentStep = st; state.currentStepIndex = idx; state.firedCount++;
        idx++;
        try { if (handlers.onStep) handlers.onStep(st, state.currentStepIndex, state); } catch (e) { console.warn('timeline step', e); }
        fired++;
      }
      if (fired) { try { if (handlers.onStepBatch) handlers.onStepBatch(fired, state); } catch (e) { } }
      state.nextStep = steps[idx] || null;
      try { if (handlers.onTick) handlers.onTick(state); } catch (e) { }
      if (elapsed >= dur - 1e-6) {
        done = true; state.done = true;
        if (off) { off(); off = null; }
        try { if (handlers.onDone) handlers.onDone(state); } catch (e) { }
        resolveDone(state);
      }
    }
    off = clock.onTick(process);
    // 시작 직후 at=0 스텝 즉시 발화
    process();
    const ctrl = {
      state: state, promise: promise, isDone: () => done,
      cancel() { if (done) return; done = true; state.done = true; if (off) { off(); off = null; } resolveDone(state); },
      /* 테스트용: 남은 타임라인을 즉시 완료 상태로(스킵) */
      skip() { if (done) return; const el = clock.time; while (idx < steps.length) { const st = steps[idx++]; state.currentStep = st; state.currentStepIndex = idx - 1; state.firedCount++; try { if (handlers.onStep) handlers.onStep(st, state.currentStepIndex, state); } catch (e) { } } state.elapsed = dur; state.nextStep = null; done = true; state.done = true; if (off) { off(); off = null; } try { if (handlers.onDone) handlers.onDone(state); } catch (e) { } resolveDone(state); },
    };
    return ctrl;
  }

  D.pres.timeline = { createClock: createClock, playTimeline: playTimeline, FRAME_MS: FRAME_MS };
})();
