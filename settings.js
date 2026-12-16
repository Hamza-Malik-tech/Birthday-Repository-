/**
 * Settings engine shared by every page.
 * Merges (last wins): js/config.js -> js/custom.js -> this browser's saved edits,
 * applies the theme immediately (no flash of the wrong colors) and fills
 * every element marked with data-text="letter.to", data-text="celebration.title", etc.
 *
 * Photos and custom music are stored in IndexedDB (they are too large for
 * localStorage); B.loadMedia() resolves them asynchronously.
 */
(function () {
  var B = (window.Bday = window.Bday || {});
  var KEY = 'birthday-platform:settings';

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function merge(base, over) {
    var out = isObj(base) ? Object.assign({}, base) : {};
    if (!isObj(over)) return out;
    Object.keys(over).forEach(function (k) {
      if (over[k] === undefined || over[k] === null) return;
      out[k] = isObj(out[k]) && isObj(over[k]) ? merge(out[k], over[k]) : over[k];
    });
    return out;
  }
  B.merge = merge;

  /* ---------- Saved edits (text settings) ---------- */
  B.loadLocal = function () {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  };
  B.saveLocal = function (obj) {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); return true; } catch (e) { return false; }
  };
  B.clearLocal = function () {
    try { localStorage.removeItem(KEY); } catch (e) { /* storage unavailable */ }
  };

  var custom = window.BIRTHDAY_CUSTOM || null;
  function withoutMedia(c) {
    if (!c) return null;
    var copy = Object.assign({}, c);
    delete copy.photos;
    if (copy.music) { copy.music = Object.assign({}, copy.music); delete copy.music.data; }
    return copy;
  }

  /** Settings without this browser's edits (what a shared folder shows). */
  B.baseSettings = function () {
    return merge(clone(window.BIRTHDAY_CONFIG || {}), withoutMedia(custom));
  };
  B.computeSettings = function (local) {
    return merge(B.baseSettings(), local === undefined ? B.loadLocal() : local);
  };

  /* ---------- Placeholders ---------- */
  function ordinal(n) {
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  B.ordinal = ordinal;

  B.format = function (text, s) {
    s = s || B.settings;
    if (text == null) return '';
    var age = parseInt(s.age, 10);
    var hasAge = age > 0;
    var ownName = String(s.name || '').trim();
    var name = ownName || 'friend';   // generic fallback when no name is set
    var from = String(s.from || '').trim();
    var out = String(text);
    // No sender: "Happy birthday, from {from}" -> "Happy birthday"
    if (!from) out = out.replace(/[\s,]*(?:from|by|love|xoxo)?[\s,]*\{from\}/gi, '');
    out = out
      .replace(/\{ordinal\}\s?/g, hasAge ? ordinal(age) + ' ' : '')
      .replace(/\{age\}\s?/g, hasAge ? age + ' ' : '')
      .replace(/\{name\}/g, name)
      .replace(/\{from\}/g, from)
      .replace(/[ \t]+([,.!?…])/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    // Fallback at the start of a line ("{name}!") reads "Friend!"
    return ownName ? out : out.replace(/^friend\b/, 'Friend');
  };

  B.get = function (path, s) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, s || B.settings);
  };

  B.candleCount = function (s) {
    s = s || B.settings;
    var n = parseInt(s.candles, 10);
    if (n > 0) return Math.min(12, n);
    var age = parseInt(s.age, 10);
    return age >= 1 && age <= 12 ? age : 5;
  };

  B.resolveDecor = function (s) {
    s = s || B.settings;
    var theme = B.THEMES[s.theme] || B.THEMES.rose;
    return s.decor && s.decor !== 'auto' ? s.decor : theme.decor;
  };

  // Inside the editor's live preview: no Customize button, no autoplaying music.
  B.isPreview = /[?&]preview=1/.test(location.search);

  /* ---------- Apply now (before the page paints) ---------- */
  B.settings = B.computeSettings();
  B.theme = B.THEMES[B.settings.theme] || B.THEMES.rose;
  B.decor = B.resolveDecor();
  B.applyThemeCss(B.theme);
  document.documentElement.setAttribute('data-decor', B.decor);

  /** Fills [data-text] elements; empty values hide elements marked data-optional. */
  B.applyText = function (root) {
    (root || document).querySelectorAll('[data-text]').forEach(function (el) {
      var value = B.format(B.get(el.getAttribute('data-text')));
      el.textContent = value;
      if (el.hasAttribute('data-optional')) el.hidden = !value;
    });
    (root || document).querySelectorAll('[data-text-label]').forEach(function (el) {
      el.setAttribute('aria-label', B.format(B.get(el.getAttribute('data-text-label'))));
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', B.theme.css.night);
  };

  /* ---------- Small shared UI pieces ---------- */
  var HEART_PATH = 'M110 19c-6-4.5-11-8-11-12.2 0-2.6 2-4.3 4.4-4.3 2.4 0 4.2 1.4 6.6 4 2.4-2.6 4.2-4 6.6-4 2.4 0 4.4 1.7 4.4 4.3 0 4.2-5 7.7-11 12.2z';
  function starPath(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var rr = i % 2 ? r * 0.44 : r;
      var a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2);
    }
    return d + 'z';
  }

  /** Divider ornament for the letter: a line with a heart or a star in the middle. */
  B.ornamentSvg = function (cls) {
    var mid = /ornament-mid/.test(cls || '');
    var lines = mid
      ? '<line x1="40" y1="12" x2="94" y2="12"/><line x1="126" y1="12" x2="180" y2="12"/>'
      : '<line x1="0" y1="12" x2="88" y2="12"/><line x1="132" y1="12" x2="220" y2="12"/>';
    var shape = B.decor === 'stars' ? starPath(110, 12.5, 9) : HEART_PATH;
    return '<svg class="' + (cls || 'ornament') + '" viewBox="0 0 220 24" aria-hidden="true">' + lines + '<path d="' + shape + '"/></svg>';
  };

  /** Discreet "Customize" shortcut (can be turned off in the editor before sharing). */
  B.mountEditButton = function () {
    if (!B.settings.showEditButton || B.isPreview || document.querySelector('.edit-btn')) return;
    var a = document.createElement('a');
    a.className = 'edit-btn';
    a.href = 'customize.html';
    a.title = 'Customize this celebration';
    a.setAttribute('aria-label', 'Customize this celebration');
    a.innerHTML = (B.icon ? B.icon('sliders-horizontal') : '') + '<span>Customize</span>';
    document.body.appendChild(a);
  };

  /* ---------- IndexedDB (photos and music chosen in the editor) ---------- */
  var dbPromise = null;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open('birthday-platform', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('media'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }
  function tx(mode, fn) {
    return openDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var t = db.transaction('media', mode);
          var req = fn(t.objectStore('media'));
          t.oncomplete = function () { resolve(req && req.result !== undefined ? req.result : true); };
          t.onerror = t.onabort = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }
  B.store = {
    get: function (k) { return tx('readonly', function (s) { return s.get(k); }); },
    set: function (k, v) { return tx('readwrite', function (s) { return s.put(v, k); }); },
    remove: function (k) { return tx('readwrite', function (s) { return s.delete(k); }); },
  };

  /** Bundled photos (from assets/photos) - always available. */
  B.bundledPhotos = function () { return window.BIRTHDAY_PHOTOS || []; };

  /**
   * Resolves { photos, musicSrc, musicCustom } for the current settings.
   * Photos: editor -> custom.js -> bundled. Music: editor upload -> custom.js -> config path.
   */
  B.loadMedia = function () {
    var timeout = new Promise(function (r) { setTimeout(function () { r(null); }, 1500); });
    return Promise.all([
      Promise.race([B.store.get('photos'), timeout]),
      Promise.race([B.store.get('music'), timeout]),
    ]).then(function (res) {
      // An empty list saved by the editor means "no photos" on purpose.
      var photos = Array.isArray(res[0]) ? res[0] : custom && Array.isArray(custom.photos) ? custom.photos : B.bundledPhotos();
      var musicSrc = B.settings.music && B.settings.music.src;
      var musicCustom = false;
      if (res[1] && res[1].blob) {
        musicSrc = URL.createObjectURL(res[1].blob);
        musicCustom = true;
      } else if (custom && custom.music && custom.music.data) {
        musicSrc = custom.music.data;
        musicCustom = true;
      }
      return { photos: photos, musicSrc: musicSrc, musicCustom: musicCustom };
    });
  };

  B.hasCustomFile = !!custom;
  B.customFile = custom;
})();
