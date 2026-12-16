/**
 * Customize page (customize.html)
 * Edits every part of the celebration and saves it in this browser:
 *   - text settings -> localStorage (Bday.saveLocal)
 *   - photos and an uploaded song -> IndexedDB (Bday.store)
 * "Download custom.js" packs everything into one file so the celebration
 * can be shared as a folder or hosted online.
 */
(function () {
  var B = window.Bday;
  var PRESETS = window.BIRTHDAY_PRESETS || {};
  var MAX_PHOTOS = 12;
  var PHOTO_MAX_SIDE = 1400;

  var form = document.getElementById('editor');
  var state = B.computeSettings();
  var photos = [];       // [{ src, data, caption, width, height }]
  var photosCustom = false; // true when the list comes from this editor (IndexedDB)
  var music = null;      // { blob, name } uploaded in this editor
  var undoState = null;

  function $(id) { return document.getElementById(id); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function setPath(obj, path, value) {
    var keys = path.split('.');
    var last = keys.pop();
    var target = keys.reduce(function (o, k) { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; return o[k]; }, obj);
    target[last] = value;
  }

  /* ---------- Toast with optional action ---------- */
  var toastEl = $('toast');
  var toastTimer;
  function toast(text, actionLabel, action) {
    toastEl.innerHTML = '<span>' + esc(text) + '</span>' + (actionLabel ? '<button type="button">' + esc(actionLabel) + '</button>' : '');
    if (actionLabel) {
      toastEl.querySelector('button').addEventListener('click', function () {
        toastEl.classList.remove('is-visible');
        action();
      });
    }
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, actionLabel ? 7000 : 3200);
  }

  /* ---------- Saving ---------- */
  var saveTimer, previewTimer;
  var saveState = $('saveState');
  function changed(opts) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var ok = B.saveLocal(state);
      saveState.lastElementChild.textContent = ok ? 'Saved in this browser' : 'Could not save (storage is blocked)';
      saveState.classList.add('is-fresh');
      setTimeout(function () { saveState.classList.remove('is-fresh'); }, 900);
    }, 250);
    if (!opts || opts.preview !== false) schedulePreview();
    markActivePreset();
  }

  /* ---------- Form <-> state ---------- */
  function fillForm() {
    form.querySelectorAll('[name]').forEach(function (el) {
      var name = el.name;
      if (name === 'previewSize') return;
      var value = getPath(state, name);
      if (name === 'letter.paragraphs') {
        el.value = (value || []).join('\n\n');
      } else if (el.type === 'checkbox') {
        el.checked = value !== false;
      } else if (el.type === 'radio') {
        el.checked = String(value || 'auto') === el.value;
      } else if (name === 'candles') {
        el.value = String(value || 'auto');
      } else {
        el.value = value == null ? '' : value;
      }
    });
    renderCandleOptions();
    markActivePreset();
  }

  form.addEventListener('input', onField);
  form.addEventListener('change', onField);
  function onField(e) {
    var el = e.target;
    if (!el.name || el.name === 'previewSize' || el.type === 'file') return;
    var value;
    if (el.name === 'letter.paragraphs') {
      value = el.value.split(/\n\s*\n/).map(function (p) { return p.replace(/\s*\n\s*/g, ' ').trim(); }).filter(Boolean);
    } else if (el.type === 'checkbox') {
      value = el.checked;
    } else if (el.type === 'range') {
      value = parseFloat(el.value);
      $('trackAudio').volume = value;
    } else if (el.name === 'age') {
      value = el.value === '' ? '' : Math.max(1, Math.min(120, parseInt(el.value, 10) || 1));
    } else if (el.name === 'candles') {
      value = el.value === 'auto' ? 'auto' : parseInt(el.value, 10);
    } else {
      value = el.value;
    }
    if (el.type === 'radio' && !el.checked) return;
    setPath(state, el.name, value);
    if (el.name === 'age') renderCandleOptions();
    if (el.name === 'theme' || el.name === 'decor') applyTheme();
    if (el.name === 'music.enabled') renderMusic();
    changed();
  }

  /* ---------- Presets ---------- */
  function renderPresets() {
    var wrap = $('presets');
    wrap.innerHTML = Object.keys(PRESETS).map(function (key) {
      var p = PRESETS[key];
      return '<button type="button" class="preset" role="listitem" data-preset="' + key + '">' +
        B.icon(p.icon) + '<strong>' + esc(p.label) + '</strong><span>' + esc(p.note) + '</span></button>';
    }).join('');
    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-preset]');
      if (!btn) return;
      var key = btn.getAttribute('data-preset');
      var p = PRESETS[key];
      undoState = clone(state);
      state.letter = clone(p.letter);
      state.celebration = clone(p.celebration);
      state.theme = p.theme;
      state.decor = p.decor;
      fillForm();
      applyTheme();
      changed();
      toast('"' + p.label + '" messages and look applied.', 'Undo', function () {
        state = undoState;
        fillForm();
        applyTheme();
        changed();
      });
    });
  }
  function markActivePreset() {
    var sig = JSON.stringify([state.letter, state.celebration]);
    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      var p = PRESETS[btn.getAttribute('data-preset')];
      btn.classList.toggle('is-active', JSON.stringify([p.letter, p.celebration]) === sig);
    });
  }

  /* ---------- Themes ---------- */
  function renderThemes() {
    var bundled = B.bundledPhotos();
    $('themes').innerHTML = Object.keys(B.THEMES).map(function (key) {
      var t = B.THEMES[key];
      var cover = bundled[t.cover] ? bundled[t.cover].data : '';
      var dots = [t.css.night, t.css.wine, t.css.rose, t.css.gold, t.css.cream].map(function (c) {
        return '<i style="background:' + c + '"></i>';
      }).join('');
      return '<label class="theme-card" style="--tc-night:' + t.css['night-2'] + '">' +
        '<input type="radio" name="theme" value="' + key + '" />' +
        '<span class="theme-cover" style="background-color:' + t.css.night + (cover ? ';background-image:url(' + cover + ')' : '') + '"></span>' +
        '<span class="theme-body"><span class="theme-name">' + esc(t.label) + '</span>' +
        '<span class="theme-note">' + esc(t.note) + '</span><span class="swatches">' + dots + '</span></span>' +
        '<span class="theme-check">' + B.icon('check') + '</span></label>';
    }).join('');
  }
  function applyTheme() {
    B.settings = state;
    B.theme = B.THEMES[state.theme] || B.THEMES.rose;
    B.decor = B.resolveDecor(state);
    B.applyThemeCss(B.theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', B.theme.css.night);
  }

  /* ---------- Candles ---------- */
  function renderCandleOptions() {
    var sel = $('candles');
    var current = String(state.candles || 'auto');
    var auto = B.candleCount(Object.assign({}, state, { candles: 'auto' }));
    var html = '<option value="auto">Automatic (' + auto + (auto === 1 ? ' candle' : ' candles') + ')</option>';
    for (var i = 1; i <= 12; i++) html += '<option value="' + i + '">' + i + (i === 1 ? ' candle' : ' candles') + '</option>';
    sel.innerHTML = html;
    sel.value = current;
  }

  /* ---------- Photos ---------- */
  function loadPhotos() {
    return B.store.get('photos').then(function (saved) {
      if (Array.isArray(saved)) {
        photos = saved;
        photosCustom = true;
      } else if (B.customFile && Array.isArray(B.customFile.photos)) {
        photos = B.customFile.photos.slice();
      } else {
        photos = clone(B.bundledPhotos());
      }
      renderPhotos();
    });
  }
  function savePhotos(message) {
    photosCustom = true;
    renderPhotos();
    return B.store.set('photos', photos).then(function (ok) {
      if (!ok) toast('These photos could not be saved in this browser.');
      else if (message) toast(message);
      schedulePreview();
    });
  }
  function renderPhotos() {
    var grid = $('photoGrid');
    grid.innerHTML = photos.map(function (p, i) {
      return '<div class="photo-tile" data-index="' + i + '">' +
        '<span class="photo-num">' + (i + 1) + '</span>' +
        '<div class="photo-thumb"><img src="' + (p.data || p.src) + '" alt="' + esc(p.caption || 'Photo ' + (i + 1)) + '" loading="lazy" /></div>' +
        '<input type="text" data-caption maxlength="40" placeholder="Caption (optional)" value="' + esc(p.caption || '') + '" aria-label="Caption for photo ' + (i + 1) + '" />' +
        '<div class="photo-tools">' +
        '<button type="button" data-move="-1" aria-label="Move photo ' + (i + 1) + ' earlier"' + (i === 0 ? ' disabled' : '') + '>' + B.icon('chevron-left') + '</button>' +
        '<button type="button" data-move="1" aria-label="Move photo ' + (i + 1) + ' later"' + (i === photos.length - 1 ? ' disabled' : '') + '>' + B.icon('chevron-right') + '</button>' +
        '<button type="button" class="is-danger" data-remove aria-label="Remove photo ' + (i + 1) + '">' + B.icon('trash-2') + '</button>' +
        '</div></div>';
    }).join('');
    $('photoGrid').setAttribute('aria-label', photos.length + ' photos');
    $('dropzone').classList.toggle('is-disabled', photos.length >= MAX_PHOTOS);
  }
  $('photoGrid').addEventListener('click', function (e) {
    var tile = e.target.closest('.photo-tile');
    if (!tile) return;
    var i = parseInt(tile.getAttribute('data-index'), 10);
    var move = e.target.closest('[data-move]');
    if (move && !move.disabled) {
      var j = i + parseInt(move.getAttribute('data-move'), 10);
      var tmp = photos[i];
      photos[i] = photos[j];
      photos[j] = tmp;
      savePhotos();
    } else if (e.target.closest('[data-remove]')) {
      var removed = photos.splice(i, 1)[0];
      savePhotos().then(function () {
        toast('Photo removed.', 'Undo', function () {
          photos.splice(i, 0, removed);
          savePhotos();
        });
      });
    }
  });
  var captionTimer;
  $('photoGrid').addEventListener('input', function (e) {
    if (!e.target.hasAttribute('data-caption')) return;
    var i = parseInt(e.target.closest('.photo-tile').getAttribute('data-index'), 10);
    photos[i].caption = e.target.value;
    clearTimeout(captionTimer);
    captionTimer = setTimeout(function () {
      photosCustom = true;
      B.store.set('photos', photos);
      schedulePreview();
    }, 400);
  });

  /** Resizes an image file to a light, high-quality JPEG data URI (never cropped). */
  function processImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var k = Math.min(1, PHOTO_MAX_SIDE / Math.max(w, h));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * k);
        cv.height = Math.round(h * k);
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        var data = cv.toDataURL('image/jpeg', 0.86);
        resolve({ src: data, data: data, caption: '', width: w, height: h });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
      img.src = url;
    });
  }
  function addFiles(list) {
    var files = Array.prototype.filter.call(list || [], function (f) { return /^image\//.test(f.type); });
    if (!files.length) return;
    var room = MAX_PHOTOS - photos.length;
    if (room <= 0) { toast('You already have ' + MAX_PHOTOS + ' photos. Remove one to add another.'); return; }
    var skipped = Math.max(0, files.length - room);
    toast('Adding ' + Math.min(room, files.length) + ' photo' + (Math.min(room, files.length) === 1 ? '' : 's') + '…');
    Promise.all(files.slice(0, room).map(function (f) { return processImage(f).catch(function () { return null; }); }))
      .then(function (results) {
        var ok = results.filter(Boolean);
        photos = photos.concat(ok);
        var msg = ok.length + ' photo' + (ok.length === 1 ? '' : 's') + ' added.';
        if (results.length - ok.length) msg += ' ' + (results.length - ok.length) + ' could not be read.';
        if (skipped) msg += ' ' + skipped + ' skipped (maximum ' + MAX_PHOTOS + ').';
        savePhotos(msg);
      });
  }
  $('photoInput').addEventListener('change', function (e) { addFiles(e.target.files); e.target.value = ''; });
  var dz = $('dropzone');
  ['dragenter', 'dragover'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('is-over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('is-over'); });
  });
  dz.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });
  // Dropping files anywhere else on the page must not navigate away
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  $('photosDefault').addEventListener('click', function () {
    var before = photos.slice();
    photos = clone(B.bundledPhotos());
    var done = B.customFile && Array.isArray(B.customFile.photos)
      ? B.store.set('photos', photos)
      : B.store.remove('photos').then(function () { photosCustom = false; });
    done.then(function () {
      renderPhotos();
      schedulePreview();
      toast('The ' + photos.length + ' included illustrations are back.', 'Undo', function () {
        photos = before;
        savePhotos();
      });
    });
  });
  $('photosClear').addEventListener('click', function () {
    if (!photos.length) return;
    var before = photos.slice();
    photos = [];
    savePhotos().then(function () {
      toast('All photos removed. The cake will celebrate on its own.', 'Undo', function () {
        photos = before;
        savePhotos();
      });
    });
  });

  /* ---------- Music ---------- */
  var trackAudio = $('trackAudio');
  var trackUrl = null;
  function musicSource() {
    if (music && music.blob) {
      if (!trackUrl) trackUrl = URL.createObjectURL(music.blob);
      return trackUrl;
    }
    if (B.customFile && B.customFile.music && B.customFile.music.data) return B.customFile.music.data;
    return (state.music && state.music.src) || 'assets/music/happy-birthday.mp3';
  }
  function renderMusic() {
    var own = music && music.blob;
    var fromFile = !own && B.customFile && B.customFile.music && B.customFile.music.data;
    $('trackName').textContent = own ? music.name : fromFile ? (B.customFile.music.name || 'Song from custom.js') : 'Happy Birthday (music box)';
    $('trackNote').textContent = own ? 'Your song, saved in this browser' : fromFile ? 'Included in custom.js' : 'Included instrumental, loops seamlessly';
    $('musicDefault').hidden = !own;
    document.querySelector('.track').classList.toggle('is-disabled', state.music && state.music.enabled === false);
  }
  function stopListening() {
    trackAudio.pause();
    $('trackPlay').classList.remove('is-playing');
    $('trackPlay').innerHTML = B.icon('volume-2');
  }
  $('trackPlay').addEventListener('click', function () {
    if (!trackAudio.paused) { stopListening(); return; }
    var src = musicSource();
    if (trackAudio.getAttribute('data-src') !== src) {
      trackAudio.src = src;
      trackAudio.setAttribute('data-src', src);
    }
    trackAudio.volume = (state.music && state.music.volume) || 0.45;
    trackAudio.play().then(function () {
      $('trackPlay').classList.add('is-playing');
      $('trackPlay').innerHTML = B.icon('volume-x');
    }).catch(function () { toast('This song cannot be played.'); });
  });
  trackAudio.addEventListener('ended', stopListening);
  $('musicInput').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast('That file is over 25 MB. Please choose a smaller song.'); return; }
    var test = new Audio();
    if (file.type && !test.canPlayType(file.type)) { toast('This browser cannot play that type of file. Try an MP3.'); return; }
    stopListening();
    music = { blob: file, name: file.name.replace(/\.[^.]+$/, '') };
    if (trackUrl) { URL.revokeObjectURL(trackUrl); trackUrl = null; }
    B.store.set('music', music).then(function (ok) {
      toast(ok ? '"' + music.name + '" will play during the celebration.' : 'The song could not be saved in this browser.');
      renderMusic();
      schedulePreview();
    });
  });
  $('musicDefault').addEventListener('click', function () {
    stopListening();
    music = null;
    if (trackUrl) { URL.revokeObjectURL(trackUrl); trackUrl = null; }
    B.store.remove('music').then(function () {
      renderMusic();
      schedulePreview();
      toast('Back to the included song.');
    });
  });

  /* ---------- Export / import ---------- */
  function blobToDataUrl(blob) {
    return new Promise(function (resolve) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { resolve(null); };
      r.readAsDataURL(blob);
    });
  }
  function bundle() {
    var out = clone(state);
    if (photosCustom || (B.customFile && Array.isArray(B.customFile.photos))) {
      out.photos = photos.map(function (p) {
        var isFile = p.src && !/^data:/.test(p.src);
        return { src: isFile ? p.src : undefined, data: p.data, caption: p.caption || '', width: p.width, height: p.height };
      });
    }
    var musicData = music && music.blob
      ? blobToDataUrl(music.blob).then(function (d) { return d && { data: d, name: music.name }; })
      : Promise.resolve(B.customFile && B.customFile.music && B.customFile.music.data ? { data: B.customFile.music.data, name: B.customFile.music.name } : null);
    return musicData.then(function (m) {
      if (m) {
        out.music = Object.assign({}, out.music, { data: m.data, name: m.name });
      }
      return out;
    });
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  $('exportJs').addEventListener('click', function () {
    bundle().then(function (data) {
      var stamp = new Date().toISOString().slice(0, 10);
      var text = '/*\n * Birthday celebration for ' + (state.name || 'someone special').replace(/\*\//g, '') +
        ' - exported from customize.html on ' + stamp + '.\n' +
        ' * Put this file in the js folder (replacing custom.js) and share the whole folder.\n */\n' +
        'window.BIRTHDAY_CUSTOM = ' + JSON.stringify(data, null, 2) + ';\n';
      download('custom.js', text, 'text/javascript');
      toast('custom.js downloaded. Place it in the js folder, replacing the old one.');
    });
  });
  $('exportJson').addEventListener('click', function () {
    bundle().then(function (data) {
      var slug = String(state.name || 'birthday').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'birthday';
      download(slug + '-birthday-settings.json', JSON.stringify(data, null, 2), 'application/json');
      toast('Settings exported.');
    });
  });
  $('importInput').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    file.text().then(function (text) {
      var start = text.indexOf('{'), end = text.lastIndexOf('}');
      var data = JSON.parse(text.slice(start, end + 1));
      var incomingPhotos = Array.isArray(data.photos) ? data.photos : null;
      var incomingMusic = data.music && data.music.data ? data.music : null;
      delete data.photos;
      if (data.music) delete data.music.data;
      state = B.merge(B.baseSettings(), data);
      var jobs = [];
      if (incomingPhotos) {
        photos = incomingPhotos.map(function (p) { return { src: p.src || p.data, data: p.data || p.src, caption: p.caption || '', width: p.width, height: p.height }; });
        jobs.push(B.store.set('photos', photos).then(function () { photosCustom = true; }));
      }
      if (incomingMusic) {
        jobs.push(fetch(incomingMusic.data).then(function (r) { return r.blob(); }).then(function (blob) {
          music = { blob: blob, name: incomingMusic.name || 'Imported song' };
          if (trackUrl) { URL.revokeObjectURL(trackUrl); trackUrl = null; }
          return B.store.set('music', music);
        }).catch(function () {}));
      }
      return Promise.all(jobs).then(function () {
        fillForm();
        applyTheme();
        renderPhotos();
        renderMusic();
        changed();
        toast('Settings imported for ' + (state.name || 'the celebration') + '.');
      });
    }).catch(function () {
      toast('That file could not be read. Choose a settings .json or custom.js file.');
    });
  });
  $('resetAll').addEventListener('click', function () {
    if (!window.confirm('Start over? This clears every change saved in this browser (texts, photos and song). Files such as custom.js are not touched.')) return;
    B.clearLocal();
    stopListening();
    Promise.all([B.store.remove('photos'), B.store.remove('music')]).then(function () {
      state = B.computeSettings(null);
      music = null;
      photosCustom = false;
      fillForm();
      applyTheme();
      renderMusic();
      loadPhotos();
      schedulePreview();
      toast('Everything is back to the starting settings.');
    });
  });

  /* ---------- Live preview ---------- */
  var frame = $('previewFrame');
  var device = $('device');
  var page = 'celebration.html?preview=1';
  var version = 0;
  function loadPreview() {
    version++;
    frame.src = page + '&v=' + version;
  }
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(loadPreview, 1100);
  }
  function fitPreview() {
    var phone = device.classList.contains('is-phone');
    var w = phone ? 390 : 1280;
    var h = phone ? 844 : 800;
    var k = device.clientWidth / w;
    frame.style.width = w + 'px';
    frame.style.height = (phone ? device.clientHeight / k : h) + 'px';
    frame.style.transform = 'scale(' + k + ')';
  }
  document.querySelectorAll('.preview-tabs [data-page]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.preview-tabs [data-page]').forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
      page = tab.getAttribute('data-page');
      loadPreview();
    });
  });
  $('previewReload').addEventListener('click', loadPreview);
  document.querySelectorAll('input[name="previewSize"]').forEach(function (r) {
    r.addEventListener('change', function () {
      device.classList.toggle('is-phone', r.value === 'phone' && r.checked);
      setTimeout(fitPreview, 420);
      fitPreview();
    });
  });
  if (window.ResizeObserver) new ResizeObserver(fitPreview).observe(device);
  window.addEventListener('resize', fitPreview);

  /* ---------- Start ---------- */
  B.renderIcons();
  renderPresets();
  renderThemes();
  fillForm();
  applyTheme();
  if (window.matchMedia('(max-width: 760px)').matches) {
    device.classList.add('is-phone');
    document.querySelector('input[name="previewSize"][value="phone"]').checked = true;
  }
  fitPreview();
  Promise.all([loadPhotos(), B.store.get('music').then(function (m) { music = m && m.blob ? m : null; })]).then(function () {
    renderMusic();
    loadPreview();
  });

  // Test hook
  window.__studio = { state: function () { return state; }, photos: function () { return photos; } };
})();
