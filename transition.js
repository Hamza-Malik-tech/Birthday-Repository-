/**
 * Cinematic page transition: a colored veil that closes and opens in a
 * circle from the point that was clicked. Includes a safety net: the veil
 * can never stay closed.
 */
(function () {
  var B = (window.Bday = window.Bday || {});
  var revealed = false;

  function veil() { return document.getElementById('veil'); }

  B.setVeilText = function (text) {
    var el = document.getElementById('veilText');
    if (el) el.textContent = text;
  };

  B.revealPage = function (delay) {
    if (revealed) return;
    revealed = true;
    setTimeout(function () {
      var v = veil();
      if (v) v.classList.add('is-open');
      document.body.classList.add('is-ready');
    }, delay == null ? 120 : delay);
  };

  B.leaveTo = function (url, x, y, text) {
    var v = veil();
    if (!v) { location.href = url; return; }
    if (text) B.setVeilText(text);
    v.style.setProperty('--vx', (x == null ? window.innerWidth / 2 : x) + 'px');
    v.style.setProperty('--vy', (y == null ? window.innerHeight / 2 : y) + 'px');
    v.classList.remove('is-open');
    setTimeout(function () { location.href = url; }, 1100);
  };

  // Safety net: whatever happens, the content is shown after 12 seconds.
  setTimeout(function () { B.revealPage(0); }, 12000);

  // Coming back with the browser's back button (bfcache): never leave the veil closed.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      var v = veil();
      if (v) v.classList.add('is-open');
    }
  });
})();
