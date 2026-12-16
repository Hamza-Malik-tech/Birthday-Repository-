/**
 * Tiny animation engine (no external library).
 * Runs on real time: animations finish on time even if the frame rate drops.
 *   Bday.tween(obj, { x: 1 }, { duration: 1, delay: 0, ease: 'inOutCubic' }) -> Promise
 *   Bday.updateTweens(now)   (called once per frame)
 */
(function () {
  var B = (window.Bday = window.Bday || {});

  var EASES = {
    linear: function (t) { return t; },
    inCubic: function (t) { return t * t * t; },
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inOutCubic: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    inOutSine: function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; },
    outExpo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    outBack: function (t) { var c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    inBack: function (t) { var c = 2.2; return (c + 1) * t * t * t - c * t * t; },
    outBounce: function (t) {
      var n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    },
  };

  var active = [];

  B.tween = function (target, to, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      active.push({
        target: target,
        to: to,
        from: null,
        start: performance.now() + (opts.delay || 0) * 1000,
        dur: Math.max(1, (opts.duration == null ? 1 : opts.duration) * 1000),
        ease: EASES[opts.ease || 'inOutCubic'] || EASES.inOutCubic,
        onComplete: opts.onComplete,
        resolve: resolve,
      });
    });
  };

  B.killTweensOf = function (target) {
    active = active.filter(function (tw) { return tw.target !== target; });
  };

  B.updateTweens = function (now) {
    if (!active.length) return;
    var finished = [];
    for (var i = 0; i < active.length; i++) {
      var tw = active[i];
      if (now < tw.start) continue;
      if (!tw.from) {
        tw.from = {};
        for (var k in tw.to) tw.from[k] = tw.target[k];
      }
      var p = Math.min(1, (now - tw.start) / tw.dur);
      var e = tw.ease(p);
      for (var key in tw.to) tw.target[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * e;
      if (p >= 1) finished.push(tw);
    }
    if (finished.length) {
      active = active.filter(function (tw) { return finished.indexOf(tw) < 0; });
      finished.forEach(function (tw) {
        if (tw.onComplete) tw.onComplete();
        tw.resolve();
      });
    }
  };

  B.wait = function (s) {
    return new Promise(function (r) { setTimeout(r, s * 1000); });
  };
})();
