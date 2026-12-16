/**
 * Background music for the celebration.
 * - Uses the track chosen in the settings (default: assets/music/happy-birthday.mp3,
 *   or a song uploaded in the editor).
 * - Tries to start on its own; if the browser blocks autoplay, it starts on the
 *   first interaction (click, tap or key) without errors or pop-ups.
 * - Loops continuously: no other interaction restarts it.
 * - A discreet button pauses and resumes it.
 */
(function () {
  var B = (window.Bday = window.Bday || {});
  var cfg = B.settings.music || {};
  var VOLUME = Math.max(0.05, Math.min(1, parseFloat(cfg.volume) || 0.45));

  var audio = document.getElementById('bgMusic');
  var btn = document.getElementById('musicBtn');
  if (!audio || !btn) return;
  if (cfg.enabled === false) {
    btn.hidden = true;
    return;
  }

  audio.loop = true;
  audio.volume = 0;
  var userPaused = false; // a pause chosen by the listener is respected
  var fadeTimer = null;

  function render() {
    var playing = !audio.paused;
    btn.innerHTML = B.icon(playing ? 'volume-2' : 'volume-x');
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Pause the music' : 'Play the music');
    btn.title = playing ? 'Pause the music' : 'Play the music';
  }

  function fadeTo(target, ms, done) {
    clearInterval(fadeTimer);
    var start = audio.volume, t0 = performance.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = start + (target - start) * k;
      if (k >= 1) {
        clearInterval(fadeTimer);
        if (done) done();
      }
    }, 30);
  }

  function play() {
    var p = audio.play();
    if (p && p.then) {
      return p.then(function () { fadeTo(VOLUME, 1800); render(); return true; })
        .catch(function () { render(); return false; });
    }
    fadeTo(VOLUME, 1800);
    render();
    return Promise.resolve(true);
  }

  function pause() {
    fadeTo(0, 400, function () { audio.pause(); render(); });
  }

  /* Autoplay blocked: start on the first interaction */
  var unlockEvents = ['pointerdown', 'keydown', 'touchstart'];
  function onFirstInteraction(e) {
    if (btn.contains(e.target)) return; // the button handles its own click
    removeUnlock();
    if (!userPaused && audio.paused) play();
  }
  function addUnlock() {
    unlockEvents.forEach(function (ev) { window.addEventListener(ev, onFirstInteraction, { capture: true, passive: true }); });
  }
  function removeUnlock() {
    unlockEvents.forEach(function (ev) { window.removeEventListener(ev, onFirstInteraction, { capture: true }); });
  }

  btn.addEventListener('click', function () {
    removeUnlock();
    if (audio.paused) {
      userPaused = false;
      play();
    } else {
      userPaused = true;
      pause();
    }
  });

  // Missing or unreadable file: the button hides itself and nothing breaks.
  audio.addEventListener('error', function () {
    removeUnlock();
    btn.hidden = true;
  });
  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);
  render();

  (B.mediaPromise || B.loadMedia()).then(function (media) {
    if (!media.musicSrc) {
      btn.hidden = true;
      return;
    }
    audio.src = media.musicSrc;
    if (B.isPreview) return; // the editor's preview stays silent until asked
    play().then(function (ok) { if (!ok) addUnlock(); });
  });

  B.music = { audio: audio, play: play, pause: pause };
})();
