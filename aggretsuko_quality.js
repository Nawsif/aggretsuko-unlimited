/* Aggretsuko’s display scale is independent of the browser’s CSS pixel ratio. */
(() => {
  "use strict";
  const q = new URLSearchParams(location.search);
  const real = Math.max(0.75, Math.min(3, Number(window.UB_NATIVE_DPR) || 1));
  const cap = 1800000;
  const testedCeiling = 1.75;
  const defaultScale = Math.min(testedCeiling, real);
  function clamp(v, fallback) {
    return Number.isFinite(v) && v > 0 ? Math.max(0.75, Math.min(testedCeiling, v)) : fallback;
  }
  let requested = clamp(Number(q.get("scale")), defaultScale);
  let state, locked = false, swaps = 0, hooked = false;
  function presented() {
    const gl = window.GL;
    if (!hooked && gl?.blitOffscreenFramebuffer) {
      const blit = gl.blitOffscreenFramebuffer;
      gl.blitOffscreenFramebuffer = function(ctx) {
        const r = blit.apply(this, arguments);
        if (ctx?.defaultFbo) swaps++;
        return r;
      };
      hooked = true;
    }
    return hooked ? swaps : null;
  }
  window.__ubQuality = {
    get state() { return state; },
    lock() { locked = true; },
    presented,
    dimensions(w,h) {
      if (locked) return state;
      if (w <= 0 || h <= 0) return null;
      const ratio = Math.min(requested, Math.sqrt(cap/(w*h)), 2048/Math.max(w,h));
      const width = Math.max(1,Math.floor(w*ratio+1e-6));
      const height = Math.max(1,Math.floor(h*ratio+1e-6));
      state = {requested, ratio, width, height, displayRatio:real};
      return state;
    },
    setScale(v) {
      if (locked) return false;
      const next = clamp(Number(v), requested);
      if (next === requested) return;
      requested = next;
      dispatchEvent(new Event("resize"));
    }
  };
})();
