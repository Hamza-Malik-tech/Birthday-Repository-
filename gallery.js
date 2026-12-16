/**
 * Cinematic gallery: every photo is a 3D polaroid placed in "slots" defined
 * in screen coordinates, so all of them are always visible, uncropped, and
 * never cover the cake or the title (desktop and mobile).
 */
(function () {
  var B = (window.Bday = window.Bday || {});


// x, y: screen position (-1..1) · z: depth · h: height relative to the screen
const LANDSCAPE = [
  { x: -0.74, y: 0.4, z: -4, h: 0.34 },
  { x: 0.74, y: 0.38, z: -5, h: 0.34 },
  { x: -0.55, y: 0.02, z: -7, h: 0.31 },
  { x: 0.56, y: -0.02, z: -2.5, h: 0.31 },
  { x: -0.8, y: -0.36, z: -1.5, h: 0.32 },
  { x: 0.8, y: -0.4, z: -0.5, h: 0.3 },
  { x: -0.55, y: -0.66, z: 0.4, h: 0.26 },
  { x: 0.57, y: -0.68, z: -6, h: 0.26 },
];
const PORTRAIT = [
  { x: -0.6, y: 0.32, z: -5, h: 0.15 },
  { x: 0.6, y: 0.3, z: -6, h: 0.15 },
  { x: -0.68, y: -0.12, z: -3, h: 0.14 },
  { x: 0.68, y: -0.1, z: -2.5, h: 0.14 },
  { x: -0.62, y: -0.56, z: 0.6, h: 0.1 },
  { x: 0.62, y: -0.57, z: 0.2, h: 0.1 },
  { x: 0, y: 0.36, z: -10, h: 0.14 },
  { x: 0, y: -0.6, z: -3, h: 0.09 },
];

function extraSlot(i) {
  // Extra photos are spread over a deeper ring.
  const side = i % 2 ? 1 : -1;
  const row = Math.floor(i / 2) % 4;
  return { x: side * (0.62 + (row % 2) * 0.22), y: 0.5 - row * 0.36, z: -9 - (i % 3) * 2, h: 0.2 };
}

const FRAME = { side: 0.045, bottom: 0.17 };

function buildPolaroid(texture, aspect, frameMat) {
  // Normalized: total frame height = 1
  const imgH = 1 / (1 + FRAME.side + FRAME.bottom);
  const imgW = imgH * aspect;
  const m = imgH * FRAME.side;
  const totalW = imgW + m * 2;
  const pivot = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(totalW, 1), frameMat);
  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(imgW, imgH),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false })
  );
  photo.position.set(0, 0.5 - m - imgH / 2, 0.004);
  pivot.add(frame, photo);
  return { pivot, photo, frame, width: totalW };
}

B.createGallery = function createGallery({ scene, renderer, photos, onProgress }) {
  const group = new THREE.Group();
  scene.add(group);
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f5ede2', roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3, fog: false });
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const items = [];
  let loaded = 0;

  const ready = Promise.all(
    photos.map((photo, index) =>
      new Promise((resolve) => {
        // photo.data: embedded data URI (usable as a WebGL texture on file://)
        const src = photo.src;
        loader.load(
          photo.data || photo.src,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(4, maxAniso);
            const aspect = tex.image.width / tex.image.height;
            const p = buildPolaroid(tex, aspect, frameMat);
            p.pivot.visible = false;
            group.add(p.pivot);
            items[index] = {
              ...p, src, index, aspect,
              base: new THREE.Vector3(), scale: 1, phase: Math.random() * Math.PI * 2,
              tiltY: 0, tiltZ: (Math.random() - 0.5) * 0.14, hover: 0, appear: 0,
            };
            if (onProgress) onProgress(++loaded, photos.length);
            resolve();
          },
          undefined,
          () => {
            console.warn('Could not load photo', src);
            if (onProgress) onProgress(++loaded, photos.length);
            resolve();
          }
        );
      })
    )
  ).then(() => items.filter(Boolean));

  const v = new THREE.Vector3();
  const fwd = new THREE.Vector3();

  /** Recomputes positions from the base camera (without parallax). */
  function layout(cam) {
    cam.updateMatrixWorld();
    const slots = cam.aspect < 0.9 ? PORTRAIT : LANDSCAPE;
    cam.getWorldDirection(fwd);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    items.filter(Boolean).forEach((it, i) => {
      const s = slots[i] || extraSlot(i - slots.length);
      v.set(s.x, s.y, 0.5).unproject(cam).sub(cam.position).normalize();
      const t = (s.z - cam.position.z) / v.z;
      it.base.copy(cam.position).addScaledVector(v, t);
      const depth = it.base.clone().sub(cam.position).dot(fwd);
      it.scale = s.h * 2 * depth * tanHalf;
      it.tiltY = -s.x * 0.28;
      it.pivot.position.copy(it.base);
      it.pivot.lookAt(cam.position);
    });
  }

  /** Elegant staggered entrance. */
  function intro() {
    items.filter(Boolean).forEach((it, i) => {
      it.pivot.visible = true;
      B.tween(it, { appear: 1 }, { duration: 1.6, delay: 0.5 + i * 0.16, ease: 'outExpo' });
    });
  }

  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  function update(t, cam) {
    items.forEach((it) => {
      if (!it || !it.pivot.visible) return;
      const a = it.appear;
      const s = it.scale;
      it.pivot.position.set(
        it.base.x + Math.sin(t * 0.45 + it.phase) * 0.06 * s,
        it.base.y + Math.sin(t * 0.62 + it.phase) * 0.08 * s - (1 - a) * 0.6 * s,
        it.base.z - (1 - a) * 3
      );
      it.pivot.lookAt(cam.position);
      e.set(
        Math.sin(t * 0.5 + it.phase) * 0.04,
        it.tiltY + Math.sin(t * 0.35 + it.phase) * 0.08 + (1 - a) * 0.9,
        it.tiltZ + Math.sin(t * 0.4 + it.phase) * 0.03
      );
      it.pivot.quaternion.multiply(q.setFromEuler(e));
      it.pivot.scale.setScalar(s * Math.max(0.001, a) * (1 + it.hover * 0.06));
    });
  }

  const hitList = () => items.filter(Boolean).map((it) => it.photo).concat(items.filter(Boolean).map((it) => it.frame));
  const itemFor = (mesh) => items.find((it) => it && (it.photo === mesh || it.frame === mesh));

  return { group, ready, layout, intro, update, hitList, itemFor, items };
}
})();
