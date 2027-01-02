'use strict';
/* =====================================================================
   도담록 v2.4 · engine/pres/cutin.js — 스킬 컷인(스킬 이름 배지)
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.pres = D.pres || {};

  function createCutin(el) {
    let count = 0, last = null;
    function show(text, opts) {
      if (!el) return;
      opts = opts || {};
      count++; last = { text: text, tag: opts.tag || '技', at: Date.now() };
      el.innerHTML = '<span class="ci-tag">' + (opts.tag || '技') + '</span><b class="ci-name">' + String(text || '').replace(/[<>&]/g, '') + '</b>';
      el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    }
    function hide() { if (el) el.classList.remove('show'); }
    return { show: show, hide: hide, count: () => count, last: () => last };
  }
  D.pres.cutin = { createCutin: createCutin };
})();
