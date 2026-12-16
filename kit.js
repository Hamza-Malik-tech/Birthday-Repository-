/**
 * 3D helpers shared by both pages (classic script, no modules):
 * Three.js start-up, adaptive renderer, environment lighting,
 * instanced hearts and stars, and glowing particles.
 */
(function () {
  var B = (window.Bday = window.Bday || {});

  B.isMobile = Math.min(window.innerWidth, window.innerHeight) < 600 || /Android|iPhone|iPad/i.test(navigator.userAgent);
  B.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  B.rand = function (a, b) { return a + Math.random() * (b - a); };

  /* ---------- Start-up: waits for Three.js (loaded from the CDN in the HTML) ---------- */
  function webglAvailable() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      return false;
    }
  }

  /**
   * Calls onReady(THREE) as soon as Three.js is ready, or onFail() when
   * WebGL is missing or the library cannot load (offline). It never hangs.
   */
  B.whenThree = function (onReady, onFail, timeoutMs) {
    var done = false;
    function ready() {
      if (done) return;
      done = true;
      try {
        onReady(window.THREE);
      } catch (err) {
        console.error(err);
        onFail(err);
      }
    }
    function fail(reason) {
      if (done) return;
      done = true;
      console.warn('Running without 3D:', reason);
      onFail(reason);
    }
    if (!webglAvailable()) return fail('WebGL is not available');
    if (window.THREE && window.THREE.WebGLRenderer) return ready();
    if (window.THREE_FAILED) return fail('Three.js could not be loaded');
    window.addEventListener('three-ready', ready, { once: true });
    window.addEventListener('three-error', function () { fail('Three.js could not be loaded'); }, { once: true });
    setTimeout(function () { fail('Three.js took too long to load'); }, timeoutMs || 9000);
  };

  /* ---------- Renderer with adaptive quality ---------- */
  B.createRenderer = function (canvas) {
    var THREE = window.THREE;
    var dpr = window.devicePixelRatio || 1;
    var renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: dpr < 1.5,
      powerPreference: 'high-performance',
      stencil: false,
    });
    var maxRatio = B.isMobile ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(dpr, maxRatio));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // On a slow device the resolution is lowered once (and once more if needed).
    var samples = 0, total = 0;
    renderer.adapt = function (dt) {
      if (renderer.getPixelRatio() <= 1) return;
      samples++;
      total += dt;
      if (samples >= 90) {
        if (total / samples > 0.026) {
          renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.5));
          renderer.setSize(window.innerWidth, window.innerHeight, false);
        }
        samples = 0;
        total = 0;
      }
    };
    return renderer;
  };

  /** Soft reflections for gold, wax and pearls (generated once). */
  B.applyRoomEnvironment = function (renderer, scene) {
    var THREE = window.THREE;
    if (!THREE.RoomEnvironment) return;
    var pmrem = new THREE.PMREMGenerator(renderer);
    var room = new THREE.RoomEnvironment(renderer);
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose();
    if (room.dispose) room.dispose();
  };

  B.fitToWindow = function (renderer, camera) {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  /* ---------- Decoration shapes: heart and star ---------- */
  B.heartShape = function () {
    var s = new window.THREE.Shape();
    s.moveTo(0, -1);
    s.bezierCurveTo(-0.6, -0.55, -1.1, -0.1, -1.0, 0.35);
    s.bezierCurveTo(-0.9, 0.85, -0.25, 0.95, 0, 0.55);
    s.bezierCurveTo(0.25, 0.95, 0.9, 0.85, 1.0, 0.35);
    s.bezierCurveTo(1.1, -0.1, 0.6, -0.55, 0, -1);
    return s;
  };

  B.starShape = function () {
    var s = new window.THREE.Shape();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? 0.46 : 1.05;
      var a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) s.lineTo(x, y); else s.moveTo(x, y);
    }
    s.closePath();
    return s;
  };

  /** 3D heart or star about 1 unit wide, centered on the origin. */
  B.shapeGeometry = function (kind, o) {
    o = o || {};
    var bevel = o.bevel == null ? 0.16 : o.bevel;
    var g = new window.THREE.ExtrudeGeometry(kind === 'star' ? B.starShape() : B.heartShape(), {
      depth: o.depth == null ? 0.35 : o.depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 3,
      curveSegments: o.curveSegments || 12,
    });
    g.center();
    g.scale(0.5, 0.5, 0.5);
    g.computeVertexNormals();
    return g;
  };
  B.heartGeometry = function (o) { return B.shapeGeometry('heart', o); };

  /** Shapes used by a decor setting: hearts | stars | mixed. */
  B.decorKinds = function (decor) {
    decor = decor || B.decor;
    return decor === 'stars' ? ['star'] : decor === 'mixed' ? ['heart', 'star'] : ['heart'];
  };

  /* ---------- Floating decorations (one draw call per shape) ---------- */
  function randomPoint(bounds, avoid) {
    var p = new window.THREE.Vector3();
    for (var i = 0; i < 40; i++) {
      p.set(B.rand(bounds.min.x, bounds.max.x), B.rand(bounds.min.y, bounds.max.y), B.rand(bounds.min.z, bounds.max.z));
      if (!avoid || !avoid(p)) break;
    }
    return p;
  }

  function floatingShapes(kind, o, count) {
    var THREE = window.THREE;
    var bounds = o.bounds;
    var palette = o.palette || B.theme.three.decor;
    var size = o.size || [0.14, 0.34];
    var mesh = new THREE.InstancedMesh(
      B.shapeGeometry(kind),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.12, envMapIntensity: 0.7 }),
      count
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;

    var items = [];
    var color = new THREE.Color();
    for (var i = 0; i < count; i++) {
      var base = randomPoint(bounds, o.avoid);
      items.push({
        base: base, y: base.y, phase: Math.random() * Math.PI * 2,
        rise: B.rand(0.12, 0.32), spin: B.rand(-0.7, 0.7), tilt: B.rand(-0.4, 0.4),
        size: B.rand(size[0], size[1]) * (kind === 'star' ? 0.9 : 1),
      });
      mesh.setColorAt(i, color.set(palette[(i + (kind === 'star' ? 1 : 0)) % palette.length]));
    }
    var dummy = new THREE.Object3D();
    var span = bounds.max.y - bounds.min.y;

    function update(t, dt) {
      for (var i = 0; i < count; i++) {
        var it = items[i];
        it.y += it.rise * dt;
        if (it.y > bounds.max.y) it.y -= span;
        var edge = Math.min(it.y - bounds.min.y, bounds.max.y - it.y);
        var fade = Math.min(1, Math.max(0, edge / 1.2));
        dummy.position.set(it.base.x + Math.sin(t * 0.6 + it.phase) * 0.35, it.y, it.base.z);
        dummy.rotation.set(it.tilt, t * it.spin + it.phase, Math.sin(t + it.phase) * 0.2);
        dummy.scale.setScalar(it.size * fade);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    update(0, 0);
    return { mesh: mesh, update: update };
  }

  /** Hearts and/or stars rising slowly through the scene. */
  B.createFloatingDecor = function (o) {
    var kinds = B.decorKinds(o.decor);
    var group = new window.THREE.Group();
    var total = o.count || 20;
    var parts = kinds.map(function (kind, i) {
      var n = Math.round(total / kinds.length) + (i === 0 ? total % kinds.length : 0);
      var part = floatingShapes(kind, o, n);
      group.add(part.mesh);
      return part;
    });
    return {
      mesh: group,
      update: function (t, dt) { parts.forEach(function (p) { p.update(t, dt); }); },
    };
  };

  /* ---------- Glowing particles (shader: the motion runs on the GPU) ---------- */
  B.createSparkles = function (o) {
    var THREE = window.THREE;
    var count = o.count || 160;
    var bounds = o.bounds;
    var colors = o.colors || B.theme.three.sparkles;
    var positions = new Float32Array(count * 3);
    var scales = new Float32Array(count);
    var phases = new Float32Array(count);
    var tints = new Float32Array(count * 3);
    var c = new THREE.Color();
    for (var i = 0; i < count; i++) {
      positions[i * 3] = B.rand(bounds.min.x, bounds.max.x);
      positions[i * 3 + 1] = B.rand(bounds.min.y, bounds.max.y);
      positions[i * 3 + 2] = B.rand(bounds.min.z, bounds.max.z);
      scales[i] = B.rand(0.35, 1.25);
      phases[i] = Math.random() * 10;
      c.set(colors[i % colors.length]);
      tints[i * 3] = c.r; tints[i * 3 + 1] = c.g; tints[i * 3 + 2] = c.b;
    }
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));

    var material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: o.size || 36 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uBoost: { value: 1 },
      },
      vertexShader: [
        'uniform float uTime; uniform float uSize; uniform float uPixelRatio;',
        'attribute float aScale; attribute float aPhase; attribute vec3 aTint;',
        'varying float vAlpha; varying vec3 vTint;',
        'void main() {',
        '  vec3 p = position;',
        '  p.y += sin(uTime * 0.35 + aPhase) * 0.3;',
        '  p.x += cos(uTime * 0.27 + aPhase * 1.3) * 0.22;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = uSize * aScale * uPixelRatio / -mv.z;',
        '  vAlpha = 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * 1.8 + aPhase * 6.0));',
        '  vTint = aTint;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uBoost; varying float vAlpha; varying vec3 vTint;',
        'void main() {',
        '  float d = length(gl_PointCoord - 0.5);',
        '  float a = smoothstep(0.5, 0.0, d);',
        '  gl_FragColor = vec4(vTint, a * a * vAlpha * uBoost);',
        '}',
      ].join('\n'),
    });
    var points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    return {
      points: points,
      material: material,
      update: function (t) { material.uniforms.uTime.value = t; },
    };
  };

  /** Soft halo for flames, smoke and glints. */
  B.glowTexture = function (size) {
    size = size || 128;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var ctx = cv.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new window.THREE.CanvasTexture(cv);
    tex.colorSpace = window.THREE.SRGBColorSpace;
    return tex;
  };

  /** Normalized (-1..1), smoothed pointer. */
  B.createPointer = function () {
    var state = { x: 0, y: 0, sx: 0, sy: 0, moved: false };
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      state.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.y = -(e.clientY / window.innerHeight) * 2 + 1;
      state.moved = true;
    }, { passive: true });
    state.smooth = function (k) {
      state.sx += (state.x - state.sx) * k;
      state.sy += (state.y - state.sy) * k;
    };
    return state;
  };
})();
