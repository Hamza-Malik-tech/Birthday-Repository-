/**
 * 3D birthday cake: metallic stand, three fondant tiers, pearls, swags,
 * sugar roses and candles with animated flames. Colors follow the theme
 * and the number of candles follows the settings (1 to 12).
 */
(function () {
  var B = (window.Bday = window.Bday || {});


const TIER_SHAPES = [
  { r: 1.55, h: 0.95, swags: 10 },
  { r: 1.12, h: 0.8, swags: 8 },
  { r: 0.74, h: 0.68, swags: 6 },
];
const PLATE_Y = 0.67;

/** Candle positions on the top tier: centered, one ring, or two rings. */
function candleSpots(n) {
  if (n === 1) return [{ x: 0, z: 0 }];
  const ring = (count, r, offset) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + offset;
      return { x: Math.sin(a) * r, z: Math.cos(a) * r };
    });
  if (n <= 7) return ring(n, n <= 3 ? 0.3 : 0.42, Math.PI / 2);
  const inner = Math.round(n / 4);
  return ring(n - inner, 0.53, Math.PI / 2).concat(ring(inner, 0.2, Math.PI / 2 + 0.6));
}

function flameTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const drop = (cx, cy, rx, ry, tip) => {
    ctx.beginPath();
    ctx.moveTo(cx, tip);
    ctx.bezierCurveTo(cx + rx * 0.9, cy - ry * 0.6, cx + rx, cy + ry * 0.2, cx, cy + ry);
    ctx.bezierCurveTo(cx - rx, cy + ry * 0.2, cx - rx * 0.9, cy - ry * 0.6, cx, tip);
    ctx.fill();
  };
  ctx.filter = 'blur(5px)';
  ctx.fillStyle = '#ff8a2a';
  drop(32, 86, 20, 28, 10);
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = '#ffc15e';
  drop(32, 90, 13, 22, 30);
  ctx.filter = 'blur(2px)';
  ctx.fillStyle = '#fff6d8';
  drop(32, 96, 7, 14, 58);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Instanced roses: every petal in a single draw call. */
function buildRoses(placements, leafColor) {
  const petalGeo = new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI, 0, Math.PI / 2);
  petalGeo.rotateX(-Math.PI / 2); // cup opening towards +Z
  const rings = [
    { n: 3, r: 0.012, tilt: 0.15, s: 0.5 },
    { n: 5, r: 0.04, tilt: 0.45, s: 0.75 },
    { n: 6, r: 0.07, tilt: 0.85, s: 0.95 },
    { n: 8, r: 0.095, tilt: 1.2, s: 1.05 },
  ];
  const perRose = rings.reduce((a, r) => a + r.n, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  const mesh = new THREE.InstancedMesh(petalGeo, mat, perRose * placements.length);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.08, 0.06, 0.1, 0.16, 0, 0.26);
  leafShape.bezierCurveTo(-0.1, 0.16, -0.08, 0.06, 0, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.6, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(leafShape, 8), leafMat, placements.length * 2);

  const roseM = new THREE.Matrix4();
  const petal = new THREE.Object3D();
  const color = new THREE.Color();
  let i = 0;
  placements.forEach((p, ri) => {
    const pos = new THREE.Vector3(Math.sin(p.a) * p.r, p.y + 0.05 * p.s, Math.cos(p.a) * p.r);
    roseM.compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, p.a, 0)), new THREE.Vector3(p.s * 1.5, p.s * 1.5, p.s * 1.5));
    const base = new THREE.Color(p.color);
    rings.forEach((ring, k) => {
      for (let j = 0; j < ring.n; j++) {
        const ang = (j / ring.n) * Math.PI * 2 + k * 0.7;
        petal.position.set(Math.sin(ang) * ring.r, 0.02 * (3 - k), Math.cos(ang) * ring.r);
        petal.rotation.set(0, 0, 0);
        petal.rotateY(ang);
        petal.rotateX(-Math.PI / 2 + ring.tilt);
        petal.scale.set(ring.s, ring.s * 1.15, ring.s * 0.75);
        petal.updateMatrix();
        mesh.setMatrixAt(i, roseM.clone().multiply(petal.matrix));
        mesh.setColorAt(i, color.copy(base).multiplyScalar(0.78 + k * 0.08));
        i++;
      }
    });
    for (let l = 0; l < 2; l++) {
      petal.position.set(0, -0.02, 0);
      petal.rotation.set(0, 0, 0);
      petal.rotateY((l ? 1 : -1) * 1.9 + 0.3);
      petal.rotateX(-1.25);
      petal.scale.setScalar(1);
      petal.updateMatrix();
      leaves.setMatrixAt(ri * 2 + l, roseM.clone().multiply(petal.matrix));
    }
  });
  return [mesh, leaves];
}

B.buildCake = function buildCake() {
  const T = B.theme.three;
  const TIERS = TIER_SHAPES.map((t, i) => Object.assign({ color: T.tiers[i % T.tiers.length] }, t));
  const CANDLE_COUNT = B.candleCount();
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: T.metal, metalness: 1, roughness: 0.26, envMapIntensity: 1.1 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: T.pearl, roughness: 0.22, metalness: 0.1, envMapIntensity: 0.9 });

  // Stand
  const profile = [[0, 0], [0.95, 0], [0.95, 0.06], [0.55, 0.12], [0.28, 0.22], [0.22, 0.48], [0.42, 0.6], [0, 0.6]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const stand = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), gold);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.98, 0.07, 64), gold);
  plate.position.y = PLATE_Y - 0.035;
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.035, 8, 72), gold);
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.y = PLATE_Y;
  group.add(stand, plate, plateRim);

  // Tiers
  const pearls = [];
  const ring = (r, y, size) => {
    const n = Math.floor((Math.PI * 2 * r) / (size * 2.15));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      pearls.push({ x: Math.sin(a) * r, y, z: Math.cos(a) * r, s: size });
    }
  };
  let y = PLATE_Y;
  const tierTops = [];
  TIERS.forEach((t, idx) => {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(t.r, t.r, t.h, 64),
      new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.6, envMapIntensity: 0.45 })
    );
    body.position.y = y + t.h / 2;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(t.r + 0.006, t.r + 0.006, 0.05, 64, 1, true), gold);
    band.position.y = y + 0.15;
    group.add(body, band);

    ring(t.r + 0.01, y + 0.045, 0.045);
    ring(t.r - 0.02, y + t.h + 0.01, 0.038);
    // hanging pearl swags
    const swagY = y + t.h * 0.78;
    const droop = t.h * 0.24;
    for (let s = 0; s < t.swags; s++) {
      for (let m = 0; m <= 10; m++) {
        const u = m / 10;
        const a = ((s + u) / t.swags) * Math.PI * 2 + idx * 0.3;
        const rr = t.r + 0.02;
        pearls.push({ x: Math.sin(a) * rr, y: swagY - Math.sin(Math.PI * u) * droop, z: Math.cos(a) * rr, s: m % 10 === 0 ? 0.04 : 0.024 });
      }
    }
    y += t.h;
    tierTops.push(y);
  });

  const pearlMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), pearlMat, pearls.length);
  const m4 = new THREE.Matrix4();
  pearls.forEach((p, i) => {
    m4.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z);
    pearlMesh.setMatrixAt(i, m4);
  });
  group.add(pearlMesh);

  // Cascading roses
  const [R, P, I] = T.roses;
  group.add(...buildRoses([
    { a: 0.32, r: 1.33, y: tierTops[0], s: 1.5, color: R },
    { a: 0.62, r: 1.3, y: tierTops[0], s: 1.15, color: P },
    { a: 0.08, r: 1.36, y: tierTops[0], s: 1.0, color: I },
    { a: -0.42, r: 0.92, y: tierTops[1], s: 1.25, color: R },
    { a: -0.7, r: 0.92, y: tierTops[1], s: 0.95, color: P },
    { a: 0.9, r: 1.8, y: PLATE_Y, s: 1.4, color: R },
    { a: 1.18, r: 1.8, y: PLATE_Y, s: 1.0, color: I },
    { a: -1.05, r: 1.8, y: PLATE_Y, s: 1.2, color: P },
    { a: 3.0, r: 1.32, y: tierTops[0], s: 1.3, color: R },
  ], T.leaf));

  // Candles
  const top = tierTops[2];
  const candles = [];
  const flameTex = flameTexture();
  const glowTex = B.glowTexture();
  const candleGroup = new THREE.Group();
  candleSpots(CANDLE_COUNT).forEach(({ x, z }, c) => {
    const h = (CANDLE_COUNT === 1 ? 0.5 : 0.44) + (c % 2) * 0.06;
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, h, 18),
      new THREE.MeshStandardMaterial({ color: T.candles[c % T.candles.length], roughness: 0.5, envMapIntensity: 0.5 })
    );
    wax.position.set(x, top + h / 2, z);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 24), gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(x, top + 0.02, z);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), new THREE.MeshBasicMaterial({ color: '#2a1a14' }));
    wick.position.set(x, top + h + 0.025, z);

    const flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    flame.position.set(x, top + h + 0.11, z);
    flame.scale.set(0.11, 0.22, 1);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: '#ffb35c', transparent: true, opacity: 0.55, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    glow.position.copy(flame.position);
    glow.scale.setScalar(0.65);

    candleGroup.add(wax, collar, wick, flame, glow);
    candles.push({ flame, glow, tip: flame.position, phase: Math.random() * 10, on: 1 });
  });
  group.add(candleGroup);

  const candleLight = new THREE.PointLight('#ffad5a', 6, 9, 2);
  candleLight.position.set(0, top + 0.9, 0.2);
  group.add(candleLight);

  const state = { lit: 1 };
  function update(t) {
    candles.forEach((c) => {
      const n = Math.sin(t * 13 + c.phase) * 0.5 + Math.sin(t * 7.3 + c.phase * 2) * 0.5;
      const k = c.on;
      c.flame.scale.set(0.11 * (1 + n * 0.06) * k, 0.22 * (1 + n * 0.12) * k, 1);
      c.flame.material.rotation = Math.sin(t * 3 + c.phase) * 0.06;
      c.glow.material.opacity = (0.45 + n * 0.08) * k;
    });
    candleLight.intensity = (5.5 + Math.sin(t * 11) * 0.6 + Math.sin(t * 17.3) * 0.4) * state.lit;
  }

  return {
    group,
    candleGroup,
    candles,
    candleLight,
    state,
    topY: top + 0.55,
    height: top + 0.75,
    width: 4.2,
    update,
  };
}
})();
