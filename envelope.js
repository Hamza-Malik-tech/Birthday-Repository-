/**
 * 3D envelope with a hinged flap, a wax seal and a letter inside.
 * Layers (front to back): flap -> pocket -> letter -> liner -> back.
 * Colors come from the active theme; the seal is embossed with the decor shape.
 */
(function () {
  var B = (window.Bday = window.Bday || {});

  function letterTexture(THREE, title, ink) {
    var cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 640;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fbf6ee';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(184,146,90,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, cv.width - 56, cv.height - 56);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    var size = 96;
    ctx.font = size + 'px "Pinyon Script", cursive';
    while (ctx.measureText(title).width > cv.width - 160 && size > 40) {
      size -= 4;
      ctx.font = size + 'px "Pinyon Script", cursive';
    }
    ctx.fillText(title, cv.width / 2, 170);
    ctx.strokeStyle = 'rgba(58,29,37,0.16)';
    ctx.lineWidth = 4;
    for (var i = 0; i < 7; i++) {
      var y = 250 + i * 48;
      var inset = i === 6 ? 380 : 110 + (i % 2) * 30;
      ctx.beginPath();
      ctx.moveTo(110, y);
      ctx.lineTo(cv.width - inset, y);
      ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  B.buildEnvelope = function () {
    var THREE = window.THREE;
    var T = B.theme.three;
    var W = 3.2, H = 2.1;
    var group = new THREE.Group();

    var paper = new THREE.MeshStandardMaterial({ color: '#f1e3cf', roughness: 0.82, envMapIntensity: 0.35 });
    var paperShade = new THREE.MeshStandardMaterial({ color: '#e8d6bd', roughness: 0.86, envMapIntensity: 0.35 });
    var liner = new THREE.MeshStandardMaterial({ color: T.liner, roughness: 0.55, envMapIntensity: 0.4 });
    var linerBack = liner.clone();
    linerBack.side = THREE.BackSide;

    // Back and inner liner
    var back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.03), paper);
    back.position.z = -0.05;
    var inside = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, H - 0.04), liner);
    inside.position.z = -0.033;
    group.add(back, inside);

    // Letter
    var title = B.format(B.settings.letter.to);
    var face = new THREE.MeshStandardMaterial({ map: letterTexture(THREE, title, B.theme.css.wine), roughness: 0.9, envMapIntensity: 0.3 });
    var edge = new THREE.MeshStandardMaterial({ color: '#f3ebdf', roughness: 0.9 });
    var letter = new THREE.Mesh(new THREE.BoxGeometry(W - 0.32, H - 0.22, 0.012), [edge, edge, edge, edge, face, edge]);
    group.add(letter);

    // Front pocket with a V notch
    var pocketShape = new THREE.Shape();
    pocketShape.moveTo(-W / 2, -H / 2);
    pocketShape.lineTo(W / 2, -H / 2);
    pocketShape.lineTo(W / 2, H / 2);
    pocketShape.lineTo(0, -0.08);
    pocketShape.lineTo(-W / 2, H / 2);
    pocketShape.closePath();
    var pocket = new THREE.Mesh(new THREE.ExtrudeGeometry(pocketShape, { depth: 0.012, bevelEnabled: false }), paperShade);
    pocket.position.z = 0.03;
    group.add(pocket);

    group.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-W / 2 + 0.02, -H / 2 + 0.02, 0.044),
        new THREE.Vector3(0, -0.34, 0.044),
        new THREE.Vector3(W / 2 - 0.02, -H / 2 + 0.02, 0.044),
      ]),
      new THREE.LineBasicMaterial({ color: '#cbb293' })
    ));

    // Flap hinged on the top edge
    var FH = H / 2 + 0.28;
    var flapShape = new THREE.Shape();
    flapShape.moveTo(-W / 2, 0);
    flapShape.lineTo(W / 2, 0);
    flapShape.lineTo(0.17, -FH + 0.1);
    flapShape.quadraticCurveTo(0, -FH - 0.03, -0.17, -FH + 0.1);
    flapShape.closePath();
    var flapGeo = new THREE.ShapeGeometry(flapShape, 16);

    var flapPivot = new THREE.Group();
    flapPivot.position.set(0, H / 2, 0.05);
    flapPivot.add(new THREE.Mesh(flapGeo, paper), new THREE.Mesh(flapGeo, linerBack));
    var inset = flapShape.getPoints(16).map(function (p) { return new THREE.Vector3(p.x * 0.9, p.y * 0.9 - 0.05, 0.004); });
    flapPivot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(inset), new THREE.LineBasicMaterial({ color: T.metal })));
    group.add(flapPivot);

    // Wax seal with an embossed heart or star
    var wax = new THREE.MeshStandardMaterial({ color: T.wax, roughness: 0.36, metalness: 0.05, envMapIntensity: 0.9 });
    var waxLight = new THREE.MeshStandardMaterial({ color: T.waxLight, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.9 });
    var seal = new THREE.Group();
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.07, 40), wax);
    disc.rotation.x = Math.PI / 2;
    var lip = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.045, 10, 40), wax);
    lip.position.z = 0.02;
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.012, 6, 40), waxLight);
    ring.position.z = 0.045;
    var emboss = new THREE.Mesh(B.shapeGeometry(B.decorKinds()[0], { depth: 0.12, bevel: 0.06 }), waxLight);
    emboss.scale.setScalar(0.27);
    emboss.position.z = 0.05;
    seal.add(disc, lip, ring, emboss);
    seal.position.set(0, -FH + 0.38, 0.03);
    flapPivot.add(seal);

    return { group: group, flapPivot: flapPivot, seal: seal, letter: letter, W: W, H: H };
  };
})();
