'use strict';
/* =====================================================================
   도담록 v2.4 · engine/core/rng.js — 시드 RNG (mulberry32) · 해시
   core는 Math.random()/Date.now()/setTimeout/DOM을 쓰지 않는다.
   ===================================================================== */
(function () {
  const D = window.DODAM = window.DODAM || {};
  D.core = D.core || {};

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    let x = (a >>> 0) || 1;
    return function () {
      x |= 0; x = (x + 0x6D2B79F5) | 0;
      let t = Math.imul(x ^ (x >>> 15), 1 | x);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function make(seed) {
    if (typeof seed === 'function') return seed;
    if (typeof seed === 'number' && Number.isFinite(seed)) return mulberry32(seed);
    if (typeof seed === 'string') return mulberry32(hashSeed(seed));
    return mulberry32(0xD0DA24);
  }
  D.core.rng = { hashSeed: hashSeed, mulberry32: mulberry32, make: make };
})();
