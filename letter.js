/**
 * PAGE 1 · The letter
 * A 3D envelope floats among hearts/stars and lights. Once opened, the letter
 * rises and unfolds into a readable, scrollable HTML sheet of paper.
 * Every text comes from the settings (js/config.js, custom.js or the editor).
 * Without WebGL the letter still opens (no-3D mode).
 */
(function () {
  var B = window.Bday;
  var S = B.settings;

  var intro = document.getElementById('intro');
  var stage = document.getElementById('letterStage');
  var paper = document.getElementById('paper');
  var body = document.getElementById('letterBody');
  var cue = document.getElementById('scrollCue');
  var opened = false;
  var reading = false;
  var openLetter = showPaper; // replaced by the 3D version when WebGL is available

  /* ---------- Content from the settings ---------- */
  function buildLetter() {
    B.applyText();
    document.title = B.format('A birthday letter for {name}');
    document.querySelectorAll('[data-ornament]').forEach(function (el) {
      el.outerHTML = B.ornamentSvg(el.className);
    });

    var decorIcon = B.decorKinds()[0] === 'star' ? 'sparkles' : 'heart';
    var frag = document.createDocumentFragment();
    var i = 0;
    function para(text, cls) {
      var p = document.createElement('p');
      if (cls) p.className = cls;
      p.style.setProperty('--i', i++);
      p.textContent = text;
      frag.appendChild(p);
      return p;
    }

    var greeting = B.format(S.letter.greeting);
    if (greeting) {
      var lead = para(greeting, 'lead');
      var icons = document.createElement('span');
      icons.className = 'ink-icons';
      icons.setAttribute('role', 'img');
      icons.setAttribute('aria-label', decorIcon === 'heart' ? 'with love' : 'with sparkle');
      icons.innerHTML = B.icon(decorIcon, 'ic-decor');
      lead.appendChild(document.createTextNode(' '));
      lead.appendChild(icons);
    }

    var paragraphs = (S.letter.paragraphs || []).map(function (t) { return B.format(t); }).filter(Boolean);
    var middle = paragraphs.length >= 4 ? Math.ceil(paragraphs.length / 2) : -1;
    paragraphs.forEach(function (text, k) {
      if (k === middle) {
        var holder = document.createElement('div');
        holder.innerHTML = B.ornamentSvg('ornament ornament-mid');
        frag.appendChild(holder.firstChild);
      }
      para(text, k === 0 ? 'first' : '');
    });

    var signoff = B.format(S.letter.signoff);
    var signature = B.format(S.letter.signature);
    if (signoff || signature) {
      var sign = para('', 'signoff');
      if (signoff) sign.appendChild(document.createTextNode(signoff));
      if (signature) {
        var name = document.createElement('span');
        name.className = 'signature';
        name.textContent = signature;
        sign.appendChild(name);
      }
    }
    body.innerHTML = '';
    body.appendChild(frag);
  }
  buildLetter();
  B.renderIcons();
  B.mountEditButton();

  /* ---------- HTML letter ---------- */
  function showPaper() {
    if (reading) return;
    opened = true;
    reading = true;
    intro.classList.add('is-hidden');
    document.body.classList.add('is-reading');
    stage.classList.add('is-open');
    stage.setAttribute('aria-hidden', 'false');
    paper.scrollTop = 0;
    setTimeout(function () { paper.focus({ preventScroll: true }); }, 600);
    setTimeout(updateCue, 1600);
  }

  function updateCue() {
    var remaining = paper.scrollHeight - paper.clientHeight - paper.scrollTop;
    cue.classList.toggle('is-visible', reading && remaining > 40);
  }
  paper.addEventListener('scroll', updateCue, { passive: true });
  window.addEventListener('resize', updateCue);

  document.getElementById('openBtn').addEventListener('click', function () { openLetter(); });
  document.getElementById('toSurprise').addEventListener('click', function (e) {
    B.leaveTo('celebration.html', e.clientX, e.clientY, 'Preparing your surprise');
  });

  var autoOpen = /[?&]letter=open/.test(location.search);

  /* ---------- 3D scene ---------- */
  function start3D(THREE) {
    var T = B.theme.three;
    var canvas = document.getElementById('scene');
    var renderer = B.createRenderer(canvas);
    var scene = new THREE.Scene();
    var BG = new THREE.Color(B.theme.css.night);
    scene.background = BG;
    scene.fog = new THREE.Fog(BG, 12, 30);
    B.applyRoomEnvironment(renderer, scene);

    var camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 80);

    scene.add(new THREE.HemisphereLight(T.sky, T.ground, 0.55));
    var key = new THREE.DirectionalLight('#ffd7b0', 1.6);
    key.position.set(3, 5, 6);
    var rim = new THREE.PointLight(T.rim, 40, 0, 2);
    rim.position.set(-4, 2.5, -2.5);
    var warm = new THREE.PointLight('#ffb070', 16, 0, 2);
    warm.position.set(2.5, -1.6, 3);
    scene.add(key, rim, warm);

    var env = B.buildEnvelope();
    scene.add(env.group);

    var decor = B.createFloatingDecor({
      count: B.isMobile ? 16 : 22,
      bounds: { min: new THREE.Vector3(-9, -5, -9), max: new THREE.Vector3(9, 5, 1.5) },
      avoid: function (p) { return Math.abs(p.x) < 2.8 && Math.abs(p.y) < 2.2 && p.z > -3.5; },
    });
    var sparkles = B.createSparkles({
      count: B.isMobile ? 120 : 170,
      bounds: { min: new THREE.Vector3(-10, -6, -12), max: new THREE.Vector3(10, 6, 3) },
    });
    scene.add(decor.mesh, sparkles.points);

    /* Responsive framing */
    var rig = { y: 0, lookY: 0, dist: 1, idle: 1 };
    var baseDist = 8;
    function frame() {
      B.fitToWindow(renderer, camera);
      var t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var portrait = camera.aspect < 1;
      var byHeight = env.H / (portrait ? 0.3 : 0.4) / (2 * t);
      var byWidth = env.W / (portrait ? 0.8 : 0.42) / (2 * t * camera.aspect);
      baseDist = Math.max(byHeight, byWidth);
    }
    frame();
    window.addEventListener('resize', frame);

    /* Interaction (at most one hover raycast per frame) */
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var hovered = false;
    var pendingHover = null;
    function hitsEnvelope(x, y) {
      ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObject(env.group, true).length > 0;
    }
    canvas.addEventListener('pointermove', function (e) {
      if (!opened && e.pointerType === 'mouse') pendingHover = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    canvas.addEventListener('click', function (e) {
      if (!opened && hitsEnvelope(e.clientX, e.clientY)) openLetter();
    });

    /* Opening sequence */
    openLetter = function (speed) {
      if (opened) return;
      opened = true;
      hovered = false;
      canvas.style.cursor = '';
      intro.classList.add('is-hidden');
      var k = speed || (B.reduceMotion ? 0.35 : 1);
      function d(s) { return s * k; }

      B.tween(rig, { idle: 0 }, { duration: d(0.9) });
      B.tween(env.seal.scale, { x: 1.18, y: 1.18, z: 1.18 }, { duration: d(0.22), delay: d(0.1), ease: 'outCubic' })
        .then(function () {
          B.tween(env.seal.rotation, { z: 1.4 }, { duration: d(0.42) });
          return B.tween(env.seal.scale, { x: 0.001, y: 0.001, z: 0.001 }, { duration: d(0.42), ease: 'inBack' });
        })
        .then(function () {
          env.seal.visible = false;
          B.tween(env.flapPivot.rotation, { x: -Math.PI * 0.97 }, { duration: d(1.25) });
          // Once past vertical, the flap goes behind the letter
          return B.wait(d(0.65));
        })
        .then(function () {
          env.flapPivot.position.z = -0.075;
          return B.wait(d(0.4));
        })
        .then(function () { return B.tween(env.letter.position, { y: env.H * 0.98 }, { duration: d(1.15) }); })
        .then(function () {
          B.tween(env.letter.rotation, { x: -0.06 }, { duration: d(0.6) });
          return B.tween(env.letter.position, { z: 0.6 }, { duration: d(0.6) });
        })
        .then(function () {
          B.tween(rig, { y: env.H * 0.98, lookY: env.H * 0.98, dist: 0.62 }, { duration: d(1.3) });
          return B.wait(d(0.75));
        })
        .then(function () {
          showPaper();
          return B.wait(1.3);
        })
        .then(function () {
          // The sheet now covers the scene: the camera drifts back to the open envelope
          env.letter.visible = false;
          B.tween(rig, { y: 0, lookY: 0, dist: 1.15, idle: 0.6 }, { duration: 2.4, ease: 'inOutSine' });
        });
    };

    /* Render loop */
    var clock = new THREE.Clock();
    var pointer = B.createPointer();
    var frameCount = 0;
    renderer.setAnimationLoop(function () {
      B.updateTweens(performance.now());
      var dt = Math.min(clock.getDelta(), 0.05);
      var t = clock.elapsedTime;
      frameCount++;
      // While the letter is open the scene is only a backdrop: 30 fps is enough.
      if (reading && frameCount % 2) return;
      renderer.adapt(dt);
      pointer.smooth(0.05);

      if (pendingHover) {
        hovered = hitsEnvelope(pendingHover.x, pendingHover.y);
        canvas.style.cursor = hovered ? 'pointer' : '';
        pendingHover = null;
      }

      var k = rig.idle;
      env.group.position.y = Math.sin(t * 1.1) * 0.09 * k;
      env.group.rotation.y = (Math.sin(t * 0.5) * 0.14 + pointer.sx * 0.3) * k;
      env.group.rotation.x = (-pointer.sy * 0.16 + Math.sin(t * 0.7) * 0.04) * k;
      env.group.scale.setScalar(THREE.MathUtils.lerp(env.group.scale.x, hovered ? 1.04 : 1, 0.08));

      camera.position.set(pointer.sx * 0.35, rig.y + pointer.sy * 0.25, baseDist * rig.dist);
      camera.lookAt(0, rig.lookY, 0);

      decor.update(t, reading ? dt * 2 : dt);
      sparkles.update(t);
      renderer.render(scene, camera);
    });

    B.revealPage(200);
    if (autoOpen) setTimeout(function () { openLetter(0.45); }, 700);
  }

  function startWithout3D() {
    document.body.classList.add('no-3d');
    B.revealPage(100);
    if (autoOpen) setTimeout(showPaper, 500);
  }

  // Wait for the script font (used on the 3D letter texture), never more than 0.8 s
  var fontReady = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('96px "Pinyon Script"'), B.wait(0.8)]).catch(function () {})
    : Promise.resolve();

  fontReady.then(function () { B.whenThree(start3D, startWithout3D); });

  window.__birthday = { openLetter: function () { openLetter(); } };
})();
