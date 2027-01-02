'use strict';
/* =====================================================================
   도담록 v2.4 · engine/pres/camera.js — 전투 무대 카메라(줌·복귀·셰이크·플래시)
   결과에 영향 없음(프레젠테이션 전용).
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.pres = D.pres || {};

  function createCamera(opts) {
    const camEl = opts.camEl;          // 1280×720 무대 내부 레이어
    const stageEl = opts.stageEl;
    const DESIGN = { w: opts.w || 1280, h: opts.h || 720 };
    const st = { zoom: 0, x: 0, y: 0, focusCount: 0, resetCount: 0, shakeCount: 0, target: null };

    function apply() {
      if (!camEl) return;
      const s = 1 + st.zoom;
      camEl.style.transformOrigin = '0 0';
      camEl.style.transform = 'translate(' + st.x.toFixed(2) + 'px,' + st.y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
    }
    /* focus: {x,y} 무대 좌표(1280×720) 기준. zoom: 추가 배율(0.08 = 1.08배) */
    function zoomTo(focus, zoom) {
      st.zoom = Math.max(0, zoom || 0);
      st.focusCount++;
      st.target = focus ? { x: focus.x, y: focus.y } : null;
      const s = 1 + st.zoom;
      if (focus) {
        st.x = DESIGN.w / 2 - focus.x * s;
        st.y = DESIGN.h / 2 - focus.y * s;
        // 너무 크게 벗어나지 않게 제한
        st.x = Math.max(DESIGN.w - DESIGN.w * s, Math.min(0, st.x));
        st.y = Math.max(DESIGN.h - DESIGN.h * s, Math.min(0, st.y));
      } else { st.x = 0; st.y = 0; }
      if (camEl) camEl.classList.add('cam-anim');
      apply();
      return state();
    }
    function reset() {
      st.zoom = 0; st.x = 0; st.y = 0; st.resetCount++; st.target = null;
      if (camEl) camEl.classList.add('cam-anim');
      apply();
      return state();
    }
    function shake(intensity) {
      st.shakeCount++;
      if (!stageEl) return;
      const amp = Math.max(2, Math.min(16, intensity || 6));
      stageEl.style.setProperty('--shake-amp', amp + 'px');
      stageEl.classList.remove('cam-shake'); void stageEl.offsetWidth; stageEl.classList.add('cam-shake');
      setTimeout(() => { try { stageEl.classList.remove('cam-shake'); } catch (e) { } }, 260);
    }
    function flash(color, ms) {
      const f = opts.flashEl; if (!f) return;
      f.style.background = color || 'rgba(255,244,220,.85)';
      f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
      setTimeout(() => { try { f.classList.remove('on'); } catch (e) { } }, ms || 280);
    }
    function state() { return { zoom: +st.zoom.toFixed(3), x: +st.x.toFixed(1), y: +st.y.toFixed(1), focusCount: st.focusCount, resetCount: st.resetCount, shakeCount: st.shakeCount, target: st.target }; }
    apply();
    return { zoomTo: zoomTo, reset: reset, shake: shake, flash: flash, state: state };
  }

  D.pres.camera = { createCamera: createCamera };
})();
