/**
 * Celebration effects: falling petals, confetti, bursts of hearts or stars
 * and candle smoke. Everything is instanced for good performance; colors
 * follow the active theme.
 */
(function () {
  var B = (window.Bday = window.Bday || {});


const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Petals ---------- */
B.createPetals = function createPetals({ count = 60, bounds }) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(0.45, -0.35, 0.42, 0.3, 0, 0.5);
  shape.bezierCurveTo(-0.42, 0.3, -0.45, -0.35, 0, -0.5);
  const geo = new THREE.ShapeGeometry(shape, 10);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.3 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const palette = B.theme.three.petals;
  const c = new THREE.Color();
  const items = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, c.set(palette[i % palette.length]));
    return {
      x: rand(bounds.min.x, bounds.max.x), y: rand(bounds.min.y, bounds.max.y), z: rand(bounds.min.z, bounds.max.z),
      fall: rand(0.25, 0.6), sway: rand(0.3, 0.9), phase: rand(0, 10), spin: rand(0.5, 1.8), size: rand(0.08, 0.16),
    };
  });
  const d = new THREE.Object3D();
  const span = bounds.max.y - bounds.min.y;
  return {
    mesh,
    boost: 1,
    update(t, dt) {
      items.forEach((p, i) => {
        p.y -= p.fall * dt * this.boost;
        if (p.y < bounds.min.y) p.y += span;
        d.position.set(p.x + Math.sin(t * p.sway + p.phase) * 0.5, p.y, p.z + Math.cos(t * p.sway * 0.7 + p.phase) * 0.3);
        d.rotation.set(t * p.spin + p.phase, t * p.spin * 0.6, Math.sin(t + p.phase));
        d.scale.setScalar(p.size);
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- Physics particles (confetti / hearts / stars) ---------- */
function createBurstSystem({ geometry, material, count, palette, gravity, drag, sizeRange, life }) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const c = new THREE.Color();
  const parts = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, c.set(palette[i % palette.length]));
    return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), age: 1, life: 1, size: 0 };
  });
  const d = new THREE.Object3D();
  let cursor = 0;
  let active = false;

  function burst(origin, n = count, power = 1, spread = 1) {
    for (let k = 0; k < n; k++) {
      const q = parts[cursor];
      cursor = (cursor + 1) % count;
      const a = Math.random() * Math.PI * 2;
      const up = rand(0.6, 1);
      q.p.copy(origin);
      q.v.set(Math.cos(a) * rand(0.6, 2.4) * spread, up * rand(3, 6.5), Math.sin(a) * rand(0.6, 2.4) * spread).multiplyScalar(power);
      q.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
      q.w.set(rand(-6, 6), rand(-6, 6), rand(-6, 6));
      q.age = 0;
      q.life = rand(life[0], life[1]);
      q.size = rand(sizeRange[0], sizeRange[1]);
    }
    active = true;
  }

  function update(dt) {
    if (!active) return;
    let alive = 0;
    parts.forEach((q, i) => {
      if (q.age < q.life) {
        q.age += dt;
        q.v.y -= gravity * dt;
        q.v.multiplyScalar(1 - drag * dt);
        q.p.addScaledVector(q.v, dt);
        q.r.x += q.w.x * dt;
        q.r.y += q.w.y * dt;
        q.r.z += q.w.z * dt;
        alive++;
      }
      const k = Math.max(0, 1 - q.age / q.life);
      d.position.copy(q.p);
      d.rotation.copy(q.r);
      d.scale.setScalar(q.size * Math.min(1, k * 3));
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (!alive) active = false;
  }
  update(0.0001);
  active = false;
  parts.forEach((q, i) => {
    d.scale.setScalar(0);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  return { mesh, burst, update };
}

B.createConfetti = function createConfetti(count = 260) {
  return createBurstSystem({
    geometry: new THREE.PlaneGeometry(1, 1.6),
    material: new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.4, metalness: 0.3, envMapIntensity: 0.8 }),
    count,
    palette: B.theme.three.confetti,
    gravity: 4.2,
    drag: 1.1,
    sizeRange: [0.05, 0.09],
    life: [2.6, 4.2],
  });
}

/** Burst of the decor shapes (hearts, stars or both). */
B.createDecorBurst = function createDecorBurst(count = 60) {
  const kinds = B.decorKinds();
  const systems = kinds.map((kind) =>
    createBurstSystem({
      geometry: B.shapeGeometry(kind, { depth: 0.25, bevel: 0.12, curveSegments: 12 }),
      material: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.15, envMapIntensity: 0.8 }),
      count: Math.ceil(count / kinds.length),
      palette: B.theme.three.decor,
      gravity: 1.6,
      drag: 1.4,
      sizeRange: kind === 'star' ? [0.11, 0.21] : [0.12, 0.24],
      life: [2.2, 3.4],
    })
  );
  const group = new THREE.Group();
  systems.forEach((sys) => group.add(sys.mesh));
  return {
    mesh: group,
    burst(origin, n = count, power, spread) {
      systems.forEach((sys) => sys.burst(origin, Math.ceil(n / systems.length), power, spread));
    },
    update(dt) { systems.forEach((sys) => sys.update(dt)); },
  };
}

/* ---------- Smoke when the candles are blown out ---------- */
B.createSmoke = function createSmoke(count = 24) {
  const tex = B.glowTexture(64);
  const pool = Array.from({ length: count }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#b9aaa8', transparent: true, opacity: 0, depthWrite: false }));
    s.visible = false;
    return { s, age: 1, life: 1, vx: 0 };
  });
  const group = new THREE.Group();
  pool.forEach((p) => group.add(p.s));
  let cursor = 0;
  return {
    group,
    puff(pos) {
      for (let k = 0; k < 4; k++) {
        const p = pool[cursor];
        cursor = (cursor + 1) % count;
        p.s.position.copy(pos);
        p.age = -k * 0.15;
        p.life = rand(1.6, 2.4);
        p.vx = rand(-0.08, 0.08);
        p.s.visible = true;
      }
    },
    update(dt) {
      pool.forEach((p) => {
        if (!p.s.visible) return;
        p.age += dt;
        if (p.age < 0) return;
        const k = p.age / p.life;
        if (k >= 1) {
          p.s.visible = false;
          return;
        }
        p.s.position.y += dt * 0.35;
        p.s.position.x += p.vx * dt + Math.sin(p.age * 3) * 0.002;
        p.s.scale.setScalar(0.08 + k * 0.45);
        p.s.material.opacity = Math.sin(Math.PI * k) * 0.35;
      });
    },
  };
}
})();
