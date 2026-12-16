/**
 * PAGE 2 · The celebration
 * A 3D cake takes center stage, photos float around it like memories,
 * hearts/stars, petals, candles that can be blown out and a final surprise.
 * Texts, theme, candles, photos and music all come from the settings.
 * Without WebGL an HTML gallery with every photo is shown instead.
 */
(function () {
  var B = window.Bday;
  var S = B.settings;
  var PHOTOS = [];

  // Photos and music may live in IndexedDB (editor uploads): load them once.
  B.mediaPromise = B.loadMedia();

  function $(id) { return document.getElementById(id); }
  var ui = {
    blow: $('blowBtn'),
    surprise: $('surpriseBtn'),
    letter: $('letterBtn'),
    toast: $('toast'),
    card: $('surpriseCard'),
    cardClose: $('cardClose'),
    lightbox: $('lightbox'),
    lbImg: $('lbImg'),
    lbCaption: $('lbCaption'),
    title: $('heroTitle'),
  };

  /* ---------- Texts ---------- */
  B.applyText();
  document.title = B.format('Happy birthday, {name}!');
  ui.title.setAttribute('aria-label', B.format(S.celebration.kicker) + ' ' + B.format(S.celebration.title));
  $('cardIcon').innerHTML = B.icon(B.decorKinds()[0] === 'star' ? 'star' : 'heart');
  $('veilIcon').outerHTML = B.icon(B.decorKinds()[0] === 'star' ? 'star' : 'heart');
  B.renderIcons();
  B.mountEditButton();
  var wishText = B.format(S.celebration.wish) || 'Make a wish…';
  ui.blow.innerHTML = B.icon('wind') + '<span>' + (B.candleCount() === 1 ? 'Blow out the candle' : 'Blow out the candles') + '</span>';

  /* ---------- Title, letter by letter ---------- */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var text = el.textContent;
    el.textContent = '';
    Array.from(text).forEach(function (ch, i) {
      var s = document.createElement('span');
      s.className = /\d/.test(ch) ? 'ch is-digit' : 'ch'; // digits get lining numerals
      s.style.setProperty('--d', i * 0.06 + 's');
      s.textContent = ch === ' ' ? ' ' : ch;
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    });
  });

  function setButton(btn, icon, label) {
    btn.innerHTML = B.icon(icon) + '<span>' + label + '</span>';
  }

  var toastTimer;
  function toast(text, ms) {
    ui.toast.textContent = text;
    ui.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ui.toast.classList.remove('is-visible'); }, ms || 3200);
  }

  /* ---------- Surprise card ---------- */
  function openCard() {
    ui.card.classList.add('is-open');
    ui.card.setAttribute('aria-hidden', 'false');
    setTimeout(function () { ui.cardClose.focus(); }, 500);
  }
  function closeCard() {
    ui.card.classList.remove('is-open');
    ui.card.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Lightbox (shows the full-quality files) ---------- */
  var lbIndex = 0;
  function openPhoto(index) {
    if (!PHOTOS.length) return;
    lbIndex = (index + PHOTOS.length) % PHOTOS.length;
    var photo = PHOTOS[lbIndex];
    ui.lbImg.src = photo.src || photo.data;
    ui.lbImg.alt = photo.caption || 'Photo ' + (lbIndex + 1);
    ui.lbCaption.textContent = (photo.caption ? photo.caption + '  ·  ' : '') + (lbIndex + 1) + ' of ' + PHOTOS.length;
    ui.lightbox.classList.add('is-open');
    ui.lightbox.setAttribute('aria-hidden', 'false');
  }
  function closePhoto() {
    ui.lightbox.classList.remove('is-open');
    ui.lightbox.setAttribute('aria-hidden', 'true');
  }
  var isOpen = function (el) { return el.classList.contains('is-open'); };

  $('lbClose').addEventListener('click', closePhoto);
  $('lbPrev').addEventListener('click', function () { openPhoto(lbIndex - 1); });
  $('lbNext').addEventListener('click', function () { openPhoto(lbIndex + 1); });
  ui.lightbox.addEventListener('click', function (e) { if (e.target === ui.lightbox) closePhoto(); });
  ui.cardClose.addEventListener('click', closeCard);
  ui.card.addEventListener('click', function (e) { if (e.target === ui.card) closeCard(); });
  ui.letter.addEventListener('click', function (e) {
    B.leaveTo('index.html?letter=open', e.clientX, e.clientY, 'Back to your letter');
  });
  window.addEventListener('keydown', function (e) {
    if (isOpen(ui.lightbox)) {
      if (e.key === 'Escape') closePhoto();
      if (e.key === 'ArrowRight') openPhoto(lbIndex + 1);
      if (e.key === 'ArrowLeft') openPhoto(lbIndex - 1);
    } else if (e.key === 'Escape') closeCard();
  });

  // Default actions (no-3D mode); the 3D scene replaces them.
  var actions = {
    toggleCandles: function () { toast(wishText, 3800); },
    celebrate: function () {
      ui.title.classList.remove('is-celebrating');
      void ui.title.offsetWidth;
      ui.title.classList.add('is-celebrating');
      setTimeout(openCard, 900);
    },
  };
  ui.blow.addEventListener('click', function () { actions.toggleCandles(); });
  ui.surprise.addEventListener('click', function () { actions.celebrate(); });

  function goLive() {
    B.revealPage(250);
    setTimeout(function () { document.body.classList.add('is-live'); }, 400);
  }

  /* ================================================================
     3D scene
     ================================================================ */
  function start3D(THREE) {
    var T = B.theme.three;
    var mobile = B.isMobile;
    var canvas = $('scene');
    var renderer = B.createRenderer(canvas);
    var scene = new THREE.Scene();
    var BG = new THREE.Color(B.theme.css.night);
    scene.background = BG;
    scene.fog = new THREE.Fog(BG, 14, 40);
    B.applyRoomEnvironment(renderer, scene);

    var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 120);
    var baseCam = camera.clone(); // camera without parallax, used for framing

    scene.add(new THREE.HemisphereLight(T.sky, T.ground, 0.5));
    var key = new THREE.SpotLight('#ffe0c0', 160, 30, 0.55, 0.6, 2);
    key.position.set(3, 9, 7);
    key.target.position.set(0, 1.6, 0);
    var rim = new THREE.PointLight(T.rim, 60, 0, 2);
    rim.position.set(-5, 4, -4);
    var rim2 = new THREE.PointLight(T.rim2, 40, 0, 2);
    rim2.position.set(5, 2, -3);
    scene.add(key, key.target, rim, rim2);

    /* Cake */
    var cake = B.buildCake();
    scene.add(cake.group);

    /* Atmosphere */
    var decor = B.createFloatingDecor({
      count: mobile ? 14 : 22,
      bounds: { min: new THREE.Vector3(-12, -3, -14), max: new THREE.Vector3(12, 10, 2) },
      avoid: function (p) { return Math.abs(p.x) < 3 && p.z > -4; },
    });
    var sparkles = B.createSparkles({
      count: mobile ? 140 : 220,
      bounds: { min: new THREE.Vector3(-14, -3, -16), max: new THREE.Vector3(14, 11, 4) },
      size: 42,
    });
    var petals = B.createPetals({
      count: mobile ? 32 : 50,
      bounds: { min: new THREE.Vector3(-11, -2, -10), max: new THREE.Vector3(11, 11, 4) },
    });
    var confetti = B.createConfetti(mobile ? 160 : 240);
    var decorBurst = B.createDecorBurst(50);
    var smoke = B.createSmoke(Math.max(20, cake.candles.length * 4));
    scene.add(decor.mesh, sparkles.points, petals.mesh, confetti.mesh, decorBurst.mesh, smoke.group);

    /* Gallery */
    var gallery = B.createGallery({
      scene: scene,
      renderer: renderer,
      photos: PHOTOS,
      onProgress: function (n, total) { B.setVeilText('Loading photos ' + n + ' of ' + total); },
    });

    /* Responsive framing */
    var rig = { dist: 1, lift: 0 };
    var target = new THREE.Vector3();
    var baseDist = 10;
    function frame() {
      B.fitToWindow(renderer, camera);
      baseCam.aspect = camera.aspect;
      baseCam.updateProjectionMatrix();
      var tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var portrait = camera.aspect < 0.9;
      var heightFrac = portrait ? 0.32 : 0.47;
      var widthFrac = portrait ? 0.78 : 0.42;
      var visH = Math.max(cake.height / heightFrac, cake.width / widthFrac / camera.aspect);
      baseDist = visH / (2 * tanHalf);
      var cakeScreenY = portrait ? -0.16 : -0.13; // cake center on screen
      target.set(0, cake.height / 2 - (cakeScreenY * visH) / 2, 0);
      baseCam.position.set(0, target.y + baseDist * 0.12, baseDist);
      baseCam.lookAt(target);
      gallery.layout(baseCam);
      scene.fog.near = baseDist + 4;
      scene.fog.far = baseDist + 30;
    }
    window.addEventListener('resize', frame);

    var tmp = new THREE.Vector3();
    function cakeTop() { return cake.group.localToWorld(tmp.set(0, cake.topY, 0)).clone(); }
    var boost = sparkles.material.uniforms.uBoost;
    function pulseSparkles(peak, hold) {
      B.tween(boost, { value: peak }, { duration: 0.6 })
        .then(function () { return B.wait(hold); })
        .then(function () { return B.tween(boost, { value: 1 }, { duration: 1 }); });
    }

    /* Candles */
    var single = cake.candles.length === 1;
    function candlesLit() { return cake.candles[0].on > 0.5; }
    function blowOut() {
      cake.candles.forEach(function (c, i) {
        B.tween(c, { on: 0 }, {
          duration: 0.35, delay: i * 0.08, ease: 'inCubic',
          onComplete: function () { smoke.puff(c.flame.getWorldPosition(new THREE.Vector3())); },
        });
      });
      B.tween(cake.state, { lit: 0.08 }, { duration: 0.8 });
      pulseSparkles(1.6, 0.4);
      setButton(ui.blow, 'flame', single ? 'Light the candle' : 'Light the candles');
      setTimeout(function () {
        toast(wishText, 3800);
        decorBurst.burst(cakeTop(), 26, 0.8, 0.8);
      }, 900);
    }
    function relight() {
      cake.candles.forEach(function (c, i) {
        B.tween(c, { on: 1 }, { duration: 0.5, delay: i * 0.1, ease: 'outBack' });
      });
      B.tween(cake.state, { lit: 1 }, { duration: 0.8 });
      setButton(ui.blow, 'wind', single ? 'Blow out the candle' : 'Blow out the candles');
    }
    actions.toggleCandles = function () { return candlesLit() ? blowOut() : relight(); };

    /* Cake dance */
    var spin = { extra: 0 };
    var cakeBusy = false;
    function cakeDance() {
      if (cakeBusy) return;
      cakeBusy = true;
      B.tween(spin, { extra: spin.extra + Math.PI * 2 }, { duration: 1.2 });
      B.tween(cake.group.position, { y: 0.35 }, { duration: 0.35, ease: 'outCubic' })
        .then(function () { return B.tween(cake.group.position, { y: 0 }, { duration: 0.6, ease: 'outBounce' }); })
        .then(function () { cakeBusy = false; });
      decorBurst.burst(cakeTop(), 18, 0.7, 0.9);
      confetti.burst(cakeTop(), 60, 0.7);
    }

    /* Surprise */
    actions.celebrate = function () {
      var o = cakeTop();
      confetti.burst(o, mobile ? 160 : 240, 1.15, 1.4);
      decorBurst.burst(o, 40, 1.1, 1.3);
      setTimeout(function () { confetti.burst(o.clone().add(new THREE.Vector3(-2.5, -1, 0)), 90, 0.9); }, 450);
      setTimeout(function () { confetti.burst(o.clone().add(new THREE.Vector3(2.5, -1, 0)), 90, 0.9); }, 700);
      B.tween(rig, { dist: 0.9, lift: 0.4 }, { duration: 1.2 })
        .then(function () { return B.wait(1.4); })
        .then(function () { return B.tween(rig, { dist: 1, lift: 0 }, { duration: 1.8 }); });
      B.tween(petals, { boost: 3 }, { duration: 0.6 })
        .then(function () { return B.wait(2.5); })
        .then(function () { return B.tween(petals, { boost: 1 }, { duration: 0.8 }); });
      pulseSparkles(2.2, 2);
      if (!candlesLit()) relight();
      ui.title.classList.remove('is-celebrating');
      void ui.title.offsetWidth;
      ui.title.classList.add('is-celebrating');
      setTimeout(openCard, 1700);
    };

    /* 3D picking (at most one hover raycast per frame) */
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var hoverItem = null;
    var pendingHover = null;
    function pick(x, y) {
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var hits = [];
      var candle = raycaster.intersectObject(cake.candleGroup, true)[0];
      if (candle) hits.push({ type: 'candle', d: candle.distance - 0.3 });
      var body = raycaster.intersectObject(cake.group, true)[0];
      if (body) hits.push({ type: 'cake', d: body.distance });
      var photo = raycaster.intersectObjects(gallery.hitList(), false)[0];
      if (photo) hits.push({ type: 'photo', d: photo.distance, item: gallery.itemFor(photo.object) });
      hits.sort(function (a, b) { return a.d - b.d; });
      return hits[0] || null;
    }
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') pendingHover = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    canvas.addEventListener('click', function (e) {
      var hit = pick(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.type === 'candle') actions.toggleCandles();
      else if (hit.type === 'cake') cakeDance();
      else if (hit.type === 'photo') openPhoto(hit.item.index);
    });

    /* Loop */
    var pointer = B.createPointer();
    var clock = new THREE.Clock();
    var frameCount = 0;
    function tick() {
      B.updateTweens(performance.now());
      var dt = Math.min(clock.getDelta(), 0.05);
      var t = clock.elapsedTime;
      frameCount++;
      // The lightbox covers the scene: skip drawing. With the card open, 30 fps.
      if (isOpen(ui.lightbox)) return;
      if (isOpen(ui.card) && frameCount % 2) return;
      renderer.adapt(dt);
      pointer.smooth(0.04);

      if (pendingHover) {
        var hit = pick(pendingHover.x, pendingHover.y);
        hoverItem = hit && hit.type === 'photo' ? hit.item : null;
        canvas.style.cursor = hit ? 'pointer' : '';
        pendingHover = null;
      }

      // Without a mouse (phones): gentle automatic drift
      var px = pointer.moved ? pointer.sx : Math.sin(t * 0.25) * 0.5;
      var py = pointer.moved ? pointer.sy : Math.sin(t * 0.18) * 0.3;
      camera.position.set(px * baseDist * 0.07, baseCam.position.y + py * baseDist * 0.035 + rig.lift, baseDist * rig.dist);
      camera.lookAt(target.x, target.y + rig.lift * 0.5, target.z);

      cake.group.rotation.y = t * 0.12 + spin.extra;
      cake.update(t);
      gallery.items.forEach(function (it) {
        if (it) it.hover += ((it === hoverItem ? 1 : 0) - it.hover) * 0.12;
      });
      gallery.update(t, camera);
      decor.update(t, dt);
      sparkles.update(t);
      petals.update(t, dt);
      confetti.update(dt);
      decorBurst.update(dt);
      smoke.update(dt);
      renderer.render(scene, camera);
    }

    gallery.ready.then(function () {
      frame();
      renderer.compile(scene, camera);
      renderer.setAnimationLoop(tick);
      goLive();
      setTimeout(function () { gallery.intro(); }, 500);
    });

    // Test hook
    window.__birthday = { actions: actions, cakeDance: cakeDance, openPhoto: openPhoto, candles: cake.candles.length, photos: PHOTOS.length };
  }

  /* ================================================================
     No-3D mode: HTML gallery with every photo
     ================================================================ */
  function startWithout3D() {
    document.body.classList.add('no-3d');
    var grid = document.createElement('div');
    grid.className = 'fallback-gallery';
    PHOTOS.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fallback-photo';
      b.style.setProperty('--r', ((i % 2 ? 1 : -1) * (1 + (i % 3))) + 'deg');
      b.setAttribute('aria-label', 'View photo ' + (i + 1));
      var img = document.createElement('img');
      img.src = p.data || p.src;
      img.alt = p.caption || 'Photo ' + (i + 1);
      img.loading = 'lazy';
      b.appendChild(img);
      b.addEventListener('click', function () { openPhoto(i); });
      grid.appendChild(b);
    });
    document.body.insertBefore(grid, document.querySelector('.hero'));
    goLive();
    window.__birthday = { actions: actions, openPhoto: openPhoto, photos: PHOTOS.length };
  }

  B.mediaPromise.then(function (media) {
    PHOTOS = media.photos || [];
    B.whenThree(start3D, startWithout3D);
  });
})();
