// Gobble Run 3D v3 — the world: three stages of farm, built from a seed.
// Each stage is a 400-metre track of lanes, hazards, corn lines, golden
// feathers, bushes to hide in and scenery that scrolls past. The world
// builds meshes once per stage and recycles nothing mid-run.
// v3 stage character: stage one lines the track with lit jack-o'-
// lanterns and the barn watches from the side; stage two closes the
// cornfield in as tall rows with a corridor of stalks, and fireflies
// mark the bushes; stage three strings warm lights over the kitchen
// yard, ovens glow at the track edge, and the gate opens on dawn.

const GobbleWorld = (function () {
  // What each hazard means in play.
  const HAZARDS = {
    fence: { tall: true, w: 2.0, h: 1.1, jumpable: false, builder: 'fence' },
    hay: { tall: true, w: 1.6, h: 1.5, jumpable: false, builder: 'hayBale' },
    pumpkin: { tall: false, w: 1.0, h: 0.9, jumpable: true, builder: 'pumpkin' },
    stalk: { tall: true, w: 1.4, h: 2.4, jumpable: false, builder: 'cornStalk' },
    scarecrow: { tall: true, w: 1.2, h: 2.4, jumpable: false, builder: 'scarecrow' },
    branch: { tall: false, w: 2.2, h: 0.7, jumpable: true, builder: 'branch' },
    knife: { tall: false, w: 0.5, h: 1.6, jumpable: true, builder: 'knife' },
    spinKnife: { tall: true, w: 1.5, h: 1.0, jumpable: false, builder: 'spinKnife', spin: true },
    oven: { tall: true, w: 2.0, h: 1.8, jumpable: false, builder: 'oven', heat: true },
    cart: { tall: true, w: 1.9, h: 1.2, jumpable: false, builder: 'cart' },
  };

  // Stage three's hazard mix: the carving knives spin, so the player
  // reads them as danger from any angle.
  const STAGE_HAZARDS = {
    0: ['fence', 'hay', 'pumpkin'],
    1: ['stalk', 'scarecrow', 'branch'],
    2: ['knife', 'spinKnife', 'oven', 'cart'],
  };

  function buildStage(scene, stageIndex, seed) {
    const cfg = GobbleConfig.stages[stageIndex % 3];
    const rng = GobbleRandom(seed + stageIndex * 7919);
    const group = new THREE.Group();
    scene.add(group);

    // Ground: one long strip of dirt track with grass on either side.
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, GobbleConfig.stageLength + 120),
      new THREE.MeshLambertMaterial({ color: cfg.ground })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -GobbleConfig.stageLength / 2);
    ground.receiveShadow = true;
    group.add(ground);

    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, GobbleConfig.stageLength + 120),
      new THREE.MeshLambertMaterial({ color: 0x6e5230 })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0.02, -GobbleConfig.stageLength / 2);
    track.receiveShadow = true;
    group.add(track);

    // The barn watches over stage one; the gate waits at the end of three.
    if (stageIndex % 3 === 0) {
      const barn = GobbleArt.barn();
      barn.position.set(-9, 0, -30);
      group.add(barn);
    }
    if (stageIndex % 3 === 2) {
      const gate = GobbleArt.gate();
      gate.position.set(0, 0, -GobbleConfig.stageLength - 4);
      group.add(gate);
      // Warm string lights over the kitchen yard, every 60 metres.
      for (let z = -40; z > -GobbleConfig.stageLength; z -= 60) {
        const lights = GobbleArt.stringLights(11);
        lights.position.set(0, 0, z);
        group.add(lights);
      }
    }

    // Track-side lantern posts every 45 metres, so the camera always has
    // something warm sliding past. Stage one uses jack-o'-lanterns
    // instead on the left side: grinning faces in the dusk.
    const scenery = [];
    for (let z = -20; z > -GobbleConfig.stageLength - 20; z -= 45) {
      const post = GobbleArt.lanternPost();
      post.position.set(5.4, 0, z);
      group.add(post);
      scenery.push(post);
      if (stageIndex % 3 === 0) {
        const jack = GobbleArt.jackLantern();
        jack.position.set(-5.4, 0, z - 22);
        group.add(jack);
        scenery.push(jack);
      }
    }

    // Scenery: trees, stalks and fences marching down both sides.
    for (let z = -10; z > -GobbleConfig.stageLength - 40; z -= rng.range(6, 12)) {
      const side = rng.chance(0.5) ? -1 : 1;
      const kind = rng.pick(['tree', 'cornStalk', 'fence', 'pumpkin', 'tree']);
      let prop;
      if (kind === 'tree') prop = GobbleArt.tree();
      else if (kind === 'cornStalk') prop = GobbleArt.cornStalk();
      else if (kind === 'fence') prop = GobbleArt.fence();
      else prop = GobbleArt.pumpkin();
      prop.position.set(side * rng.range(6, 14), 0, z);
      prop.rotation.y = rng.range(0, Math.PI * 2);
      group.add(prop);
      scenery.push(prop);
    }

    // Stage two: the cornfield closes in. Tall rows flank the track so
    // the run reads as a corridor, with gaps the player can see through.
    if (stageIndex % 3 === 1) {
      for (let z = -14; z > -GobbleConfig.stageLength; z -= 4.5) {
        [-1, 1].forEach(function (side) {
          if (rng.chance(0.18)) return; // a gap in the wall
          const row = GobbleArt.cornStalk();
          row.position.set(side * 4.6, 0, z + rng.range(-0.8, 0.8));
          row.rotation.y = rng.range(0, Math.PI);
          group.add(row);
          scenery.push(row);
        });
      }
    }

    // The moon hangs low and big, and the stars come out. Both are
    // repositioned every frame to follow the player, so the night sky
    // never runs out ahead of Pip.
    const moon = GobbleArt.moon();
    moon.position.set(-26, 14, -120);
    group.add(moon);
    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 220; i++) {
      starPos.push(rng.range(-90, 90), rng.range(18, 70), rng.range(-220, -40));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, fog: false }));
    group.add(stars);

    // --- The track itself: hazards, corn, feathers, bushes, power-ups. ---
    const hazards = [];
    let z = -26;
    const gap = cfg.hazardGap;
    const mix = STAGE_HAZARDS[stageIndex % 3];
    while (z > -GobbleConfig.stageLength + 24) {
      const type = rng.pick(mix);
      const def = HAZARDS[type];
      const lane = rng.int(0, 2);
      // Never block all three lanes at once: leave one lane open.
      const built = GobbleArt[def.builder]();
      built.position.set(GobbleConfig.laneX[lane], 0, z);
      group.add(built);
      hazards.push({ type: type, def: def, lane: lane, z: z, mesh: built, hit: false, passed: false });
      // A second hazard on another lane, sometimes, for a real choice.
      if (rng.chance(0.35)) {
        const lane2 = (lane + rng.int(1, 2)) % 3;
        const type2 = rng.pick(mix);
        const def2 = HAZARDS[type2];
        const built2 = GobbleArt[def2.builder]();
        built2.position.set(GobbleConfig.laneX[lane2], 0, z - rng.range(2, 5));
        group.add(built2);
        hazards.push({ type: type2, def: def2, lane: lane2, z: z - 3, mesh: built2, hit: false, passed: false });
      }
      z -= rng.range(gap[0], gap[1]);
    }

    const corn = [];
    for (let i = 0; i < cfg.cornLines; i++) {
      const lineZ = -40 - i * (GobbleConfig.stageLength / cfg.cornLines) - rng.range(0, 12);
      const lane = rng.int(0, 2);
      for (let j = 0; j < 4; j++) {
        const cob = GobbleArt.cornCob();
        cob.position.set(GobbleConfig.laneX[lane], 0.55, lineZ - j * 1.4);
        group.add(cob);
        corn.push({ z: lineZ - j * 1.4, lane: lane, mesh: cob, taken: false });
      }
    }

    const feathers = [];
    for (let i = 0; i < cfg.feathers; i++) {
      const fz = -90 - i * 120 - rng.range(0, 30);
      const lane = rng.int(0, 2);
      const f = GobbleArt.feather();
      f.position.set(GobbleConfig.laneX[lane], 1.1, fz);
      group.add(f);
      feathers.push({ z: fz, lane: lane, mesh: f, taken: false });
    }

    const bushes = [];
    for (let i = 0; i < cfg.bushes; i++) {
      const bz = -60 - i * (GobbleConfig.stageLength / cfg.bushes) - rng.range(0, 20);
      const lane = rng.int(0, 2);
      const b = GobbleArt.bush();
      b.position.set(GobbleConfig.laneX[lane], 0, bz);
      group.add(b);
      bushes.push({ z: bz, lane: lane, mesh: b });
    }

    const powerups = [];
    const powerKinds = ['wings', 'shield', 'heart'];
    for (let i = 0; i < 3; i++) {
      const pz = -140 - i * 120;
      const lane = rng.int(0, 2);
      const p = GobbleArt.powerup(powerKinds[i]);
      p.position.set(GobbleConfig.laneX[lane], 1.2, pz);
      group.add(p);
      powerups.push({ z: pz, lane: lane, kind: powerKinds[i], mesh: p, taken: false });
    }

    // Falling knives in the final chase: the farmer throws them ahead.
    const rain = [];
    // Thrown nets lying on the track: the farmer's missed throws.
    const nets = [];

    return {
      group: group,
      cfg: cfg,
      hazards: hazards,
      corn: corn,
      feathers: feathers,
      bushes: bushes,
      powerups: powerups,
      rain: rain,
      nets: nets,
      scenery: scenery,
      moon: moon,
      stars: stars,
      dispose: function () {
        scene.remove(group);
        group.traverse(function (child) {
          if (child.geometry) child.geometry.dispose();
        });
      },
    };
  }

  // Spawn a falling knife ahead of the player during the final chase.
  function spawnKnifeRain(stage, z, lane) {
    const knife = GobbleArt.knife();
    knife.position.set(GobbleConfig.laneX[lane], 7, z);
    knife.rotation.x = Math.PI;
    stage.group.add(knife);
    const entry = { z: z, lane: lane, mesh: knife, vy: 0, done: false };
    stage.rain.push(entry);
    return entry;
  }

  // A net the farmer threw: it lands on the track and stays as a
  // hazard for a few seconds before the farmer reels it back.
  function spawnNet(stage, z, lane) {
    const net = GobbleArt.thrownNet();
    net.position.set(GobbleConfig.laneX[lane], 0, z);
    stage.group.add(net);
    const entry = { z: z, lane: lane, mesh: net, left: GobbleConfig.netStay };
    stage.nets.push(entry);
    return entry;
  }

  return { buildStage: buildStage, spawnKnifeRain: spawnKnifeRain, spawnNet: spawnNet, HAZARDS: HAZARDS };
})();

window.GobbleWorld = GobbleWorld;
