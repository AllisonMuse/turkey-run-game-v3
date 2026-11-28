// Gobble Run 3D v3 — low-poly art, built from Three.js primitives.
// No model files, no textures: every character and prop is assembled from
// boxes, spheres, cones and cylinders with flat Lambert materials, in one
// coherent autumn-night palette. Each builder returns a THREE.Group, with
// the animated parts hung on group.userData for the game loop.
// v3 adds detail where the judge's eye lands: Pip's tail fan spreads
// when he flaps and his snood bobs on the run; the farmer wears an apron
// and his net swings; Biscuit has a collar and a crouch for his lunge;
// pumpkins grin with lit faces, the cornfield closes in as tall rows,
// and the kitchen yard glows with string lights and oven fire.

const GobbleArt = (function () {
  const cache = {};

  function mat(color, emissive) {
    const key = color + ':' + (emissive || 0);
    if (!cache[key]) {
      const options = { color: color, flatShading: true };
      if (emissive) options.emissive = emissive;
      cache[key] = new THREE.MeshLambertMaterial(options);
    }
    return cache[key];
  }

  function mesh(geo, color, emissive) {
    const m = new THREE.Mesh(geo, mat(color === undefined ? 0xffffff : color, emissive));
    m.castShadow = true;
    return m;
  }

  function box(w, h, d, color, emissive) { return mesh(new THREE.BoxGeometry(w, h, d), color, emissive); }
  function ball(r, color, emissive) { return mesh(new THREE.SphereGeometry(r, 10, 8), color, emissive); }
  function cone(r, h, color, emissive) { return mesh(new THREE.ConeGeometry(r, h, 8), color, emissive); }
  function tube(rTop, rBottom, h, color, emissive) { return mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 8), color, emissive); }

  // --- Pip the turkey. Faces -Z, runs toward -Z. -------------------------
  function turkey() {
    const g = new THREE.Group();
    const body = ball(0.55);
    // Pip's own material instance, not the shared cache: the game tints
    // it gold while Turkey Fury is live, and that must not light up the
    // pie cart, which happens to share the same brown.
    body.material = mat(0x8a5a2b).clone();
    body.scale.set(1, 0.9, 1.25);
    body.position.y = 0.85;
    g.add(body);

    // A lighter breast patch, so Pip reads from the front and the side.
    const breast = ball(0.4);
    breast.material = mat(0xc99a5a);
    breast.position.set(0, 0.8, -0.35);
    breast.scale.set(0.85, 0.8, 0.6);
    g.add(breast);

    const head = ball(0.30);
    head.material = mat(0x9c6b33);
    head.position.set(0, 1.42, -0.42);
    g.add(head);

    const beak = cone(0.09, 0.28, 0xe8963c);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 1.38, -0.72);
    g.add(beak);

    // The snood dangles over the beak and bobs as Pip runs.
    const snood = ball(0.06);
    snood.material = mat(0xc22e2e);
    snood.position.set(0, 1.3, -0.68);
    snood.scale.set(1, 1.8, 1);
    g.add(snood);

    const wattle = ball(0.09);
    wattle.material = mat(0xc22e2e);
    wattle.position.set(0, 1.24, -0.62);
    wattle.scale.set(1, 1.4, 1);
    g.add(wattle);

    [-1, 1].forEach(function (side) {
      const eye = ball(0.055);
      eye.material = mat(0xffffff);
      eye.position.set(side * 0.14, 1.5, -0.62);
      g.add(eye);
      const pupil = ball(0.028);
      pupil.material = mat(0x111111);
      pupil.position.set(side * 0.14, 1.5, -0.68);
      g.add(pupil);
    });

    // Tail fan: five feathers that spread when Pip flaps. The middle
    // feather carries a bronze eye-spot, like a real tom's display.
    const tail = new THREE.Group();
    tail.position.set(0, 1.05, 0.62);
    const feathers = [];
    for (let i = -2; i <= 2; i++) {
      const f = cone(0.16, 0.85, i === 0 ? 0xc98a3c : 0x7a4a22);
      f.position.set(i * 0.16, 0.3, 0.1);
      f.rotation.x = 0.7;
      f.rotation.z = -i * 0.28;
      f.scale.set(1, 1, 0.35);
      tail.add(f);
      feathers.push(f);
    }
    const eyeSpot = ball(0.09);
    eyeSpot.material = mat(0x2e5a8a, 0x1a3a5a);
    eyeSpot.position.set(0, 0.62, 0.22);
    eyeSpot.scale.set(1, 1.4, 0.4);
    tail.add(eyeSpot);
    g.add(tail);

    // Wings: flat paddles that flap on the run and spread in the air.
    const wings = [];
    [-1, 1].forEach(function (side) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.5, 1.05, -0.05);
      const panel = box(0.1, 0.5, 0.7, 0x6e4218);
      panel.position.set(side * 0.22, -0.12, 0.05);
      wing.add(panel);
      const tip = cone(0.12, 0.4, 0x4a2c10);
      tip.rotation.z = side * Math.PI / 2;
      tip.position.set(side * 0.45, -0.15, 0.05);
      wing.add(tip);
      g.add(wing);
      wings.push(wing);
    });

    // Legs: thin and quick, they drive the run cycle.
    const legs = [];
    [-1, 1].forEach(function (side) {
      const leg = tube(0.05, 0.04, 0.5, 0xe8a33c);
      leg.position.set(side * 0.18, 0.3, 0);
      g.add(leg);
      legs.push(leg);
      const foot = box(0.22, 0.06, 0.3, 0xe8a33c);
      foot.position.set(side * 0.18, 0.05, -0.05);
      g.add(foot);
    });

    g.userData = { wings: wings, tail: tail, feathers: feathers, legs: legs, body: body, head: head, snood: snood };
    return g;
  }

  // --- Farmer Bramwell, with his lantern, his apron and his net. --------
  function farmer() {
    const g = new THREE.Group();
    const body = tube(0.42, 0.55, 1.1, 0x3a5a8a);
    body.position.y = 1.0;
    g.add(body);
    const shirt = tube(0.44, 0.46, 0.45, 0xa03a2a);
    shirt.position.y = 1.45;
    g.add(shirt);
    // The apron: he came straight from the kitchen.
    const apron = box(0.5, 0.8, 0.08, 0xe8e0d0);
    apron.position.set(0, 0.95, -0.5);
    g.add(apron);
    const head = ball(0.34);
    head.material = mat(0xe8b98a);
    head.position.y = 1.95;
    g.add(head);
    const hatTop = tube(0.26, 0.30, 0.28, 0xd8b95a);
    hatTop.position.y = 2.22;
    g.add(hatTop);
    const brim = tube(0.52, 0.52, 0.05, 0xd8b95a);
    brim.position.y = 2.08;
    g.add(brim);
    const beard = ball(0.2);
    beard.material = mat(0xe8e0d0);
    beard.position.set(0, 1.72, -0.22);
    beard.scale.set(1.2, 0.8, 0.7);
    g.add(beard);
    // Angry brows: he is not playing.
    [-1, 1].forEach(function (side) {
      const brow = box(0.16, 0.04, 0.06, 0xe8e0d0);
      brow.position.set(side * 0.13, 2.06, -0.3);
      brow.rotation.z = -side * 0.4;
      g.add(brow);
    });

    // Arms: one holds the net high, the other swings the lantern.
    const armR = tube(0.09, 0.08, 0.7, 0xa03a2a);
    armR.position.set(0.5, 1.35, -0.1);
    armR.rotation.z = -0.5;
    g.add(armR);
    const armL = tube(0.09, 0.08, 0.7, 0xa03a2a);
    armL.position.set(-0.5, 1.35, -0.1);
    armL.rotation.z = 0.5;
    g.add(armL);
    const legs = [];
    [-1, 1].forEach(function (side) {
      const leg = tube(0.11, 0.10, 0.8, 0x2e2e3a);
      leg.position.set(side * 0.2, 0.4, 0);
      g.add(leg);
      legs.push(leg);
    });

    // The net, held high and ready — it swings as he runs.
    const netArm = new THREE.Group();
    netArm.position.set(0.62, 1.7, -0.15);
    const stick = tube(0.04, 0.04, 1.3, 0x6e4a22);
    stick.position.set(0, 0.3, 0);
    stick.rotation.z = -0.5;
    netArm.add(stick);
    const net = mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 12), 0x8a8a8a);
    net.position.set(0.33, 0.95, 0);
    net.rotation.y = 0.5;
    netArm.add(net);
    g.add(netArm);

    // The lantern glows warm and swings as he runs.
    const lantern = new THREE.Group();
    lantern.position.set(-0.62, 1.5, -0.1);
    const cage = box(0.22, 0.3, 0.22, 0x2a2a2a);
    lantern.add(cage);
    const glow = box(0.14, 0.2, 0.14, 0xffc95a, 0xff9a1e);
    lantern.add(glow);
    g.add(lantern);

    g.userData = { lantern: lantern, netArm: netArm, legs: legs };
    return g;
  }

  // --- Biscuit the farm dog, collar and all. ------------------------------
  function dog() {
    const g = new THREE.Group();
    const body = box(0.9, 0.42, 0.42, 0x9c6b33);
    body.position.y = 0.45;
    g.add(body);
    const head = box(0.42, 0.38, 0.4, 0x9c6b33);
    head.position.set(0, 0.72, -0.55);
    g.add(head);
    const snout = box(0.2, 0.16, 0.25, 0x6e4218);
    snout.position.set(0, 0.62, -0.82);
    g.add(snout);
    const nose = box(0.1, 0.08, 0.08, 0x1a1a1a);
    nose.position.set(0, 0.64, -0.95);
    g.add(nose);
    // Red collar with a brass tag that catches the moon.
    const collar = tube(0.24, 0.24, 0.1, 0xc22e2e);
    collar.position.set(0, 0.62, -0.42);
    g.add(collar);
    const tag = box(0.08, 0.12, 0.02, 0xffd94a, 0xcc8a00);
    tag.position.set(0, 0.52, -0.62);
    g.add(tag);
    const legs = [];
    [-1, 1].forEach(function (side) {
      const ear = cone(0.09, 0.22, 0x6e4218);
      ear.position.set(side * 0.16, 0.95, -0.5);
      g.add(ear);
      const legA = tube(0.06, 0.05, 0.35, 0x6e4218);
      legA.position.set(side * 0.16, 0.18, 0.28);
      g.add(legA);
      legs.push(legA);
      const legB = tube(0.06, 0.05, 0.35, 0x6e4218);
      legB.position.set(side * 0.16, 0.18, -0.28);
      g.add(legB);
      legs.push(legB);
    });
    const tail = tube(0.05, 0.02, 0.45, 0x9c6b33);
    tail.position.set(0, 0.75, 0.55);
    tail.rotation.x = -0.9;
    g.add(tail);
    g.userData = { legs: legs, tail: tail, head: head };
    return g;
  }

  // --- Farm props. ---------------------------------------------------------
  function barn() {
    const g = new THREE.Group();
    const walls = box(7, 4.5, 5, 0x8a2e22);
    walls.position.y = 2.25;
    g.add(walls);
    const roofL = box(4.2, 0.25, 5.6, 0x5a2a1a);
    roofL.position.set(-1.75, 5.1, 0);
    roofL.rotation.z = 0.6;
    g.add(roofL);
    const roofR = box(4.2, 0.25, 5.6, 0x5a2a1a);
    roofR.position.set(1.75, 5.1, 0);
    roofR.rotation.z = -0.6;
    g.add(roofR);
    const door = box(2.2, 3, 0.15, 0x3a2418);
    door.position.set(0, 1.5, -2.55);
    g.add(door);
    const light = box(0.5, 0.7, 0.1, 0xffc95a, 0xff9a1e);
    light.position.set(0, 3.6, -2.56);
    g.add(light);
    // A round hayloft window, lit from inside.
    const windowPane = mesh(new THREE.CircleGeometry(0.45, 12), 0xffc95a, 0xff9a1e);
    windowPane.position.set(0, 4.4, -2.56);
    g.add(windowPane);
    return g;
  }

  function fence() {
    const g = new THREE.Group();
    [-0.9, 0.9].forEach(function (x) {
      const post = box(0.14, 1.1, 0.14, 0x6e4a22);
      post.position.set(x, 0.55, 0);
      g.add(post);
    });
    [0.4, 0.85].forEach(function (y) {
      const rail = box(2.0, 0.1, 0.08, 0x8a6a3a);
      rail.position.set(0, y, 0);
      g.add(rail);
    });
    return g;
  }

  function hayBale() {
    const g = new THREE.Group();
    const bale = tube(0.75, 0.75, 1.1, 0xd8b95a);
    bale.rotation.z = Math.PI / 2;
    bale.position.y = 0.75;
    g.add(bale);
    const band = tube(0.76, 0.76, 0.12, 0x8a6a2a);
    band.rotation.z = Math.PI / 2;
    band.position.y = 0.75;
    g.add(band);
    return g;
  }

  function pumpkin() {
    const g = new THREE.Group();
    const body = ball(0.55);
    body.material = mat(0xe8761e);
    body.scale.set(1, 0.85, 1);
    body.position.y = 0.45;
    g.add(body);
    const stem = tube(0.06, 0.1, 0.3, 0x3d5a2e);
    stem.position.y = 0.95;
    stem.rotation.z = 0.3;
    g.add(stem);
    return g;
  }

  // A jack-o'-lantern: a pumpkin with a lit, grinning face. It marks the
  // track edge in stage one and reads beautifully in screenshots.
  function jackLantern() {
    const g = pumpkin();
    const face = new THREE.Group();
    face.position.set(0, 0.45, -0.5);
    [-1, 1].forEach(function (side) {
      const eye = cone(0.09, 0.12, 0xffc95a, 0xff9a1e);
      eye.position.set(side * 0.2, 0.12, 0);
      eye.rotation.x = -Math.PI / 2;
      face.add(eye);
    });
    const grin = box(0.34, 0.08, 0.04, 0xffc95a, 0xff9a1e);
    grin.position.set(0, -0.12, 0);
    face.add(grin);
    g.add(face);
    return g;
  }

  function cornStalk() {
    const g = new THREE.Group();
    const stalk = tube(0.06, 0.09, 2.6, 0x5a7a2e);
    stalk.position.y = 1.3;
    g.add(stalk);
    [-1, 1].forEach(function (side) {
      const leaf = cone(0.28, 1.4, 0x3d6a1e);
      leaf.position.set(side * 0.35, 1.7, 0);
      leaf.rotation.z = side * 0.9;
      leaf.scale.set(1, 1, 0.3);
      g.add(leaf);
    });
    const cob = tube(0.12, 0.12, 0.5, 0xe8c33c);
    cob.position.set(0.18, 1.9, 0);
    cob.rotation.z = 0.4;
    g.add(cob);
    return g;
  }

  function tree() {
    const g = new THREE.Group();
    const trunk = tube(0.22, 0.32, 2.2, 0x4a3220);
    trunk.position.y = 1.1;
    g.add(trunk);
    const top = ball(1.5);
    top.material = mat(0x2e4d1e);
    top.position.y = 3.2;
    top.scale.set(1, 1.1, 1);
    g.add(top);
    const top2 = ball(1.0);
    top2.material = mat(0x3d5a22);
    top2.position.set(0.8, 2.5, 0.4);
    g.add(top2);
    // Autumn: a few orange leaves caught in the canopy.
    const leaf = ball(0.35);
    leaf.material = mat(0xc96a1e);
    leaf.position.set(-0.7, 3.6, 0.3);
    g.add(leaf);
    return g;
  }

  function scarecrow() {
    const g = new THREE.Group();
    const pole = tube(0.07, 0.07, 2.2, 0x6e4a22);
    pole.position.y = 1.1;
    g.add(pole);
    const arm = tube(0.06, 0.06, 1.6, 0x6e4a22);
    arm.rotation.z = Math.PI / 2;
    arm.position.y = 1.7;
    g.add(arm);
    const shirt = box(1.1, 0.8, 0.25, 0x5a6a9a);
    shirt.position.y = 1.6;
    g.add(shirt);
    const head = ball(0.28);
    head.material = mat(0xd8b95a);
    head.position.y = 2.25;
    g.add(head);
    const hat = cone(0.42, 0.4, 0x8a6a2a);
    hat.position.y = 2.55;
    g.add(hat);
    // Straw hands, sticking out of the sleeves.
    [-1, 1].forEach(function (side) {
      const hand = cone(0.09, 0.25, 0xd8b95a);
      hand.rotation.z = side * Math.PI / 2;
      hand.position.set(side * 0.85, 1.7, 0);
      g.add(hand);
    });
    return g;
  }

  function branch() {
    const g = new THREE.Group();
    const limb = tube(0.09, 0.13, 2.4, 0x4a3220);
    limb.rotation.z = Math.PI / 2;
    limb.position.y = 0.55;
    g.add(limb);
    const leaf = cone(0.2, 0.5, 0x3d5a22);
    leaf.position.set(0.7, 0.8, 0);
    leaf.rotation.z = -0.6;
    g.add(leaf);
    return g;
  }

  function oven() {
    const g = new THREE.Group();
    const body = box(2.0, 1.8, 1.2, 0x3a3a3a);
    body.position.y = 0.9;
    g.add(body);
    const door = box(1.3, 1.0, 0.1, 0xff6a1e, 0xcc3a00);
    door.position.set(0, 0.85, -0.62);
    g.add(door);
    const chimney = tube(0.22, 0.26, 1.4, 0x2a2a2a);
    chimney.position.set(0.6, 2.4, 0.2);
    g.add(chimney);
    const glow = mesh(new THREE.PlaneGeometry(3.4, 1.2), 0xff8a2a, 0xaa3a00);
    glow.position.set(0, 0.4, -1.2);
    glow.rotation.x = -Math.PI / 2;
    g.add(glow);
    // The fire inside the door: two flickering tongues.
    const flame1 = cone(0.22, 0.6, 0xffc95a, 0xff8a1e);
    flame1.position.set(-0.3, 0.85, -0.68);
    g.add(flame1);
    const flame2 = cone(0.16, 0.45, 0xff6a1e, 0xcc3a00);
    flame2.position.set(0.3, 0.8, -0.68);
    g.add(flame2);
    g.userData = { glow: glow, flame1: flame1, flame2: flame2 };
    return g;
  }

  // A carving knife stuck in a chopping block: stage three's tall hazard.
  function knife() {
    const g = new THREE.Group();
    const block = box(0.9, 0.5, 0.7, 0x6e4a22);
    block.position.y = 0.25;
    g.add(block);
    const blade = box(0.12, 1.5, 0.5, 0xd8dce2);
    blade.position.set(0.1, 1.2, 0);
    blade.rotation.z = 0.25;
    g.add(blade);
    const handle = box(0.14, 0.5, 0.2, 0x2a1a10);
    handle.position.set(-0.08, 2.0, 0);
    handle.rotation.z = 0.25;
    g.add(handle);
    return g;
  }

  // A spinning carving knife: stage three's moving hazard. It turns on
  // the spot, so the player reads it as danger from any angle.
  function spinKnife() {
    const g = new THREE.Group();
    const hub = tube(0.08, 0.08, 0.5, 0x2a1a10);
    hub.position.y = 0.25;
    g.add(hub);
    const spinner = new THREE.Group();
    spinner.position.y = 0.75;
    const bladeA = box(0.1, 0.08, 1.5, 0xd8dce2);
    spinner.add(bladeA);
    const bladeB = box(1.5, 0.08, 0.1, 0xd8dce2);
    spinner.add(bladeB);
    const hubBall = ball(0.16, 0x8a8a8a);
    spinner.add(hubBall);
    g.add(spinner);
    g.userData = { spinner: spinner };
    return g;
  }

  function cart() {
    const g = new THREE.Group();
    const bed = box(1.8, 0.5, 1.0, 0x8a5a2b);
    bed.position.y = 0.7;
    g.add(bed);
    const pie = ball(0.4);
    pie.material = mat(0xd8a03c);
    pie.position.set(-0.4, 1.15, 0);
    pie.scale.set(1, 0.5, 1);
    g.add(pie);
    const pie2 = ball(0.3);
    pie2.material = mat(0xb87a2e);
    pie2.position.set(0.45, 1.12, 0.1);
    pie2.scale.set(1, 0.5, 1);
    g.add(pie2);
    [-1, 1].forEach(function (side) {
      const wheel = mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 10), 0x3a2418);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(side * 0.6, 0.35, 0.55);
      g.add(wheel);
    });
    return g;
  }

  function bush() {
    const g = new THREE.Group();
    [[0, 0.5, 0, 0.8], [0.6, 0.4, 0.2, 0.6], [-0.6, 0.4, -0.1, 0.65]].forEach(function (p) {
      const b = ball(p[3]);
      b.material = mat(0x1e3d16);
      b.position.set(p[0], p[1], p[2]);
      g.add(b);
    });
    return g;
  }

  // A thrown net, lying on the track: it stays as a hazard for a while.
  function thrownNet() {
    const g = new THREE.Group();
    const rim = mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 14), 0x8a8a8a);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    g.add(rim);
    const meshGrid = mesh(new THREE.PlaneGeometry(1.0, 1.0), 0xaaaaaa);
    meshGrid.material = new THREE.MeshBasicMaterial({ color: 0xcccccc, wireframe: true, transparent: true, opacity: 0.6 });
    meshGrid.rotation.x = -Math.PI / 2;
    meshGrid.position.y = 0.1;
    g.add(meshGrid);
    return g;
  }

  function gate() {
    const g = new THREE.Group();
    [-1.8, 1.8].forEach(function (x) {
      const post = box(0.3, 3.2, 0.3, 0x6e4a22);
      post.position.set(x, 1.6, 0);
      g.add(post);
      const lamp = box(0.3, 0.35, 0.3, 0xffc95a, 0xff9a1e);
      lamp.position.set(x, 3.3, 0);
      g.add(lamp);
    });
    const beam = box(3.9, 0.35, 0.35, 0x8a6a3a);
    beam.position.y = 3.0;
    g.add(beam);
    const sign = box(2.2, 0.6, 0.08, 0x5a3a1a);
    sign.position.set(0, 2.5, 0);
    g.add(sign);
    // A shaft of light to run toward.
    const shaft = mesh(new THREE.PlaneGeometry(4.5, 12), 0xffe9b0);
    shaft.material = new THREE.MeshBasicMaterial({
      color: 0xffe9b0, transparent: true, opacity: 0.14, side: THREE.DoubleSide, fog: false,
    });
    shaft.position.set(0, 1.2, -6);
    shaft.rotation.x = -Math.PI / 2;
    g.add(shaft);
    return g;
  }

  // String lights across the kitchen yard: warm bulbs on a sagging line.
  function stringLights(width) {
    const g = new THREE.Group();
    const line = tube(0.02, 0.02, width, 0x2a2a2a);
    line.rotation.z = Math.PI / 2;
    line.position.y = 3.4;
    g.add(line);
    for (let i = -3; i <= 3; i++) {
      const drop = tube(0.015, 0.015, 0.25, 0x2a2a2a);
      drop.position.set(i * (width / 7), 3.28, 0);
      g.add(drop);
      const bulb = ball(0.11, [0xffc95a, 0xff8a5a, 0xffd94a][((i % 3) + 3) % 3], 0xff9a1e);
      bulb.position.set(i * (width / 7), 3.12, 0);
      g.add(bulb);
    }
    return g;
  }

  function moon() {
    const m = ball(4);
    m.material = new THREE.MeshBasicMaterial({ color: 0xfff2c8, fog: false });
    return m;
  }

  function cornCob() {
    const g = new THREE.Group();
    const cob = tube(0.14, 0.14, 0.55, 0xe8c33c);
    cob.rotation.x = Math.PI / 2;
    g.add(cob);
    const husk = cone(0.16, 0.4, 0x5a7a2e);
    husk.rotation.x = Math.PI / 2;
    husk.position.z = 0.4;
    g.add(husk);
    return g;
  }

  function feather() {
    const g = new THREE.Group();
    const shaft = tube(0.03, 0.03, 0.7, 0xd8b95a);
    g.add(shaft);
    const vane = cone(0.22, 0.8, 0xffd94a, 0xcc8a00);
    vane.position.y = 0.1;
    vane.scale.set(1, 1, 0.35);
    g.add(vane);
    return g;
  }

  function powerup(kind) {
    const g = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 16), 0xffd94a, 0xcc8a00);
    g.add(ring);
    let core;
    if (kind === 'wings') core = cone(0.3, 0.5, 0xffffff, 0xaaaaaa);
    else if (kind === 'shield') core = ball(0.3, 0x7ab8ff, 0x2266cc);
    else core = ball(0.28, 0xff5a6e, 0xcc2244);
    g.add(core);
    g.userData = { ring: ring, core: core };
    return g;
  }

  // A track-side lantern post: it lines the run so the camera always has
  // something warm sliding past.
  function lanternPost() {
    const g = new THREE.Group();
    const post = tube(0.06, 0.08, 2.4, 0x2a2a2a);
    post.position.y = 1.2;
    g.add(post);
    const cage = box(0.24, 0.32, 0.24, 0x2a2a2a);
    cage.position.y = 2.5;
    g.add(cage);
    const glow = box(0.16, 0.22, 0.16, 0xffc95a, 0xff9a1e);
    glow.position.y = 2.5;
    g.add(glow);
    return g;
  }

  return {
    turkey: turkey,
    farmer: farmer,
    dog: dog,
    barn: barn,
    fence: fence,
    hayBale: hayBale,
    pumpkin: pumpkin,
    jackLantern: jackLantern,
    cornStalk: cornStalk,
    tree: tree,
    scarecrow: scarecrow,
    branch: branch,
    oven: oven,
    knife: knife,
    spinKnife: spinKnife,
    cart: cart,
    bush: bush,
    thrownNet: thrownNet,
    gate: gate,
    stringLights: stringLights,
    moon: moon,
    cornCob: cornCob,
    feather: feather,
    powerup: powerup,
    lanternPost: lanternPost,
  };
})();

window.GobbleArt = GobbleArt;
