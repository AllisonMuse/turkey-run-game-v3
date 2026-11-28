// Gobble Run 3D v3 — the game itself: states, collisions, scoring, the
// shop, the dinner bell, the final chase, feats and the endless road.
// States: title -> intro -> play -> shop -> play ... -> escaped -> endless
// (or caught at any point). The farmer, the dog and the dinner bell are
// always working against Pip; corn, feathers and clean running push back.
// v3 adds the systems that make the run feel like a hunt: weather that
// changes play (gusts, drizzle, oven heat), the Fury meter, corn combos,
// the dog-and-farmer pincer with net throws, slow-motion on the catch,
// a heartbeat that quickens as Bramwell closes in, and a WHAT HAPPENED
// report at the end of every run. The night runs dusk -> midnight ->
// dawn: stage three's sky lightens as Pip nears the gate.

const GobbleGame = (function () {
  function create(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
    const moonLight = new THREE.DirectionalLight(0xfff2c8, 1.1);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -18;
    moonLight.shadow.camera.right = 18;
    moonLight.shadow.camera.top = 18;
    moonLight.shadow.camera.bottom = -18;
    moonLight.shadow.camera.far = 120;
    scene.add(moonLight);
    scene.add(moonLight.target);
    const ambient = new THREE.AmbientLight(0x8a7bb8, 0.85);
    scene.add(ambient);

    const state = {
      renderer: renderer,
      scene: scene,
      camera: camera,
      moonLight: moonLight,
      ambient: ambient,
      cam: null, // the camera director, created after the camera exists
      particles: null,
      mode: 'title',
      paused: false,
      stageIndex: 0,
      stage: null,
      player: null,
      chaser: null,
      score: 0,
      corn: 0,
      feathers: 0,
      hearts: 3,
      maxHearts: 3,
      shield: false,
      speedBoostUntil: 0,
      upgrades: { boots: 0, cushion: 0, magnet: 0, wax: 0, repellent: 0, wattle: 0, storm: 0, shoe: 0 },
      totalDistance: 0,
      stageDistance: 0,
      bellLeft: GobbleConfig.bellSeconds,
      bellRang: false,
      finalChase: false,
      knifeTimer: 0,
      lastHitAt: -99,
      nearMiss: 0,
      cornRun: 0,
      feats: {},
      endless: false,
      endlessStage: 0,
      speed: GobbleConfig.baseSpeed,
      now: 0,
      auto: false,
      seed: 1,
      overReason: '',
      muted: false,
      // v3: fury, combo, weather, the pincer and the run's own story.
      fury: 0,
      combo: 0,
      comboLeft: 0,
      gobbles: 0,
      furies: 0,
      pincersEscaped: 0,
      stagesBeatBell: 0,
      bestStage: 0,
      bestStageScore: 0,
      stageScoreStart: 0,
      gustTimer: GobbleConfig.gustEvery,
      gustWarning: 0,
      gustDir: 1,
      gustAt: 0,
      rng: GobbleRandom(0x9a11e5),
      stageReports: [],
      stageHits: 0,
      stageHides: 0,
      stageFeathers: 0,
      stageNearMiss: 0,
      scoreParts: { distance: 0, corn: 0, feathers: 0, nearMiss: 0, bell: 0 },
      catchSlowAt: -99,
      catchSlowDone: false,
      dawnSky: null,
      wallNow: 0, // real time, never dilated: slow-mo beats count on this
      rawDt: 0.016,
      heartRate: 0,
    };

    state.player = GobblePlayer.create(scene);
    state.chaser = GobbleChaser.create(scene);
    state.cam = GobbleCamera.create(camera);
    state.particles = GobbleParticles.create(scene);
    loadFeats(state);
    applyStageLook(state, 0);
    state.stage = GobbleWorld.buildStage(scene, 0, state.seed);
    return state;
  }

  function loadFeats(state) {
    try {
      const saved = JSON.parse(localStorage.getItem('gobble-feats-v3') || '{}');
      state.feats = saved;
    } catch (error) {
      state.feats = {};
    }
  }

  function saveFeats(state) {
    try { localStorage.setItem('gobble-feats-v3', JSON.stringify(state.feats)); } catch (error) { /* private mode */ }
  }

  function unlockFeat(state, id) {
    if (state.feats[id]) return;
    state.feats[id] = true;
    saveFeats(state);
    const feat = GobbleConfig.feats.find(function (f) { return f.id === id; });
    if (feat) GobbleHud.toast('Feat unlocked: ' + feat.name + ' — ' + feat.desc);
  }

  function applyStageLook(state, stageIndex) {
    const cfg = GobbleConfig.stages[stageIndex % 3];
    state.scene.background = new THREE.Color(cfg.sky);
    state.scene.fog = new THREE.FogExp2(cfg.fog, stageIndex % 3 === 1 ? 0.02 : 0.013);
    state.moonLight.color.setHex(cfg.moon);
    state.ambient.color.setHex(cfg.ambient);
    state.dawnSky = new THREE.Color(cfg.sky);
    if (stageIndex % 3 === 2) {
      // Stage three opens on dawn: keep the target sky ready to lerp to.
      state.dawnTarget = new THREE.Color(0x7a5a6a);
    } else {
      state.dawnTarget = null;
    }
  }

  function weatherOf(state) {
    const w = GobbleConfig.stages[state.stageIndex % 3].weather;
    if (w === 'Dusk Breeze') return 'breeze';
    if (w === 'Midnight Drizzle') return 'drizzle';
    return 'ember';
  }

  function startStage(state, stageIndex) {
    if (state.stage) state.stage.dispose();
    state.stageIndex = stageIndex;
    applyStageLook(state, stageIndex);
    state.stage = GobbleWorld.buildStage(state.scene, stageIndex % 3, state.seed + stageIndex * 131);
    GobblePlayer.reset(state.player, state.upgrades);
    GobbleChaser.reset(state.chaser, state.upgrades);
    state.stageDistance = 0;
    state.bellLeft = GobbleConfig.bellSeconds;
    state.bellRang = false;
    state.finalChase = false;
    state.knifeTimer = 0;
    state.hearts = state.maxHearts;
    state.shield = state.upgrades.shoe >= 3;
    state.mode = 'intro';
    state.combo = 0;
    state.comboLeft = 0;
    state.stageHits = 0;
    state.stageHides = 0;
    state.stageFeathers = 0;
    state.stageNearMiss = 0;
    state.stageScoreStart = state.score;
    state.gustTimer = GobbleConfig.gustEvery;
    state.gustWarning = 0;
    const cfg = GobbleConfig.stages[stageIndex % 3];
    GobbleParticles.setWeather(state.particles, weatherOf(state));
    GobbleAudio.setWeather(weatherOf(state));
    GobbleHud.showIntro(cfg.name, cfg.sub, cfg.weather, cfg.weatherDesc);
  }

  function startGame(state) {
    const title = document.getElementById('title-screen');
    if (title) title.style.display = 'none';
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.cornRun = 0;
    state.nearMiss = 0;
    state.endless = false;
    state.endlessStage = 0;
    state.upgrades = { boots: 0, cushion: 0, magnet: 0, wax: 0, repellent: 0, wattle: 0, storm: 0, shoe: 0 };
    state.maxHearts = 3;
    state.speed = GobbleConfig.baseSpeed;
    state.fury = 0;
    state.gobbles = 0;
    state.furies = 0;
    state.pincersEscaped = 0;
    state.stagesBeatBell = 0;
    state.bestStage = 0;
    state.bestStageScore = 0;
    state.stageReports = [];
    state.scoreParts = { distance: 0, corn: 0, feathers: 0, nearMiss: 0, bell: 0 };
    state.catchSlowDone = false;
    state.wallNow = 0;
    state.heartRate = 0;
    // The event stream re-seeds from the run's seed, so the autopilot
    // replays byte-identical runs for a given seed.
    state.rng = GobbleRandom(state.seed * 7919 + 13);
    GobbleAudio.startPad();
    startStage(state, 0);
  }

  function currentSpeed(state) {
    let speed = GobbleConfig.baseSpeed + state.stageIndex * 0.7;
    if (state.endless) speed *= 1 + Math.min(0.6, state.endlessStage * 0.08);
    if (state.player.sprinting) speed *= GobbleConfig.sprintMultiplier;
    if (state.now < state.speedBoostUntil) speed *= 1.3;
    if (GobblePlayer.inFury(state.player, state.now)) speed *= GobbleConfig.furySpeed;
    return speed;
  }

  function addFury(state, amount) {
    if (GobblePlayer.inFury(state.player, state.now)) return;
    state.fury = Math.min(GobbleConfig.furyMax, state.fury + amount);
  }

  function triggerFury(state) {
    if (state.fury < GobbleConfig.furyMax) return;
    if (GobblePlayer.inFury(state.player, state.now)) return;
    state.fury = 0;
    state.player.furyUntil = state.now + GobbleConfig.furyDuration;
    state.furies += 1;
    state.chaser.gap = Math.min(26, state.chaser.gap + GobbleConfig.furyPushback);
    GobbleAudio.fury();
    GobbleCamera.addTrauma(state.cam, 0.25);
    GobbleParticles.burstFeathers(state.particles, state.player.x, 1.2, state.player.z, 14);
    GobbleHud.toast('TURKEY FURY! Nothing can stop Pip now!');
    unlockFeat(state, 'fury-1');
  }

  function stumble(state, why) {
    const now = state.now;
    if (now < state.player.invulnerableUntil) return;
    if (GobblePlayer.inFury(state.player, now)) return; // fury shrugs it off
    if (state.shield) {
      state.shield = false;
      state.player.invulnerableUntil = now + 1.2;
      GobbleHud.toast('Shield shattered — one hit blocked!');
      GobbleAudio.stumble();
      GobbleCamera.addTrauma(state.cam, 0.4);
      return;
    }
    const gain = GobbleConfig.stumbleGain - 2 * (state.upgrades.wattle || 0);
    state.chaser.gap = Math.max(0, state.chaser.gap - Math.max(1, gain));
    GobbleAudio.stumble();
    GobbleCamera.addTrauma(state.cam, 0.55);
    GobbleParticles.burstFeathers(state.particles, state.player.x, 1, state.player.z, 8);
    state.stageHits += 1;
    const window = GobbleConfig.stumbleWindow + (state.upgrades.cushion || 0);
    if (now - state.lastHitAt < window) {
      state.hearts -= 1;
      state.lastHitAt = -99;
      GobbleHud.flashHit();
      // A heart lost is a beat of slow motion: the accident lands.
      GobbleCamera.slowMo(state.cam, 0.45, 0.35, state.wallNow);
      if (state.hearts <= 0) {
        endRun(state, 'caught', why);
        return;
      }
    } else {
      state.lastHitAt = now;
    }
    state.player.invulnerableUntil = now + 1.2;
  }

  function endRun(state, mode, reason) {
    if (mode === 'caught') {
      // Slow motion on the catch: time dilates, feathers fly, and the
      // end screen waits for the beat to finish.
      state.catchSlowAt = state.wallNow;
      state.catchSlowDone = false;
      state.pendingEnd = { mode: mode, reason: reason };
      GobbleCamera.slowMo(state.cam, 0.25, 1.4, state.wallNow);
      GobbleCamera.addTrauma(state.cam, 1);
      GobbleParticles.burstFeathers(state.particles, state.player.x, 1.2, state.player.z, 26);
      GobbleAudio.caught();
      GobbleAudio.setHeartRate(0);
      state.mode = 'caught-slow';
      return;
    }
    state.mode = mode;
    state.overReason = reason;
    GobbleAudio.stopPad();
    GobbleAudio.setHeartRate(0);
    finishStageReport(state);
    GobbleAudio.stageClear();
    unlockFeat(state, 'freedom');
    GobbleHud.showEnd(true, reason, state);
  }

  function finishStageReport(state) {
    const gained = state.score - state.stageScoreStart;
    if (gained > state.bestStageScore) {
      state.bestStageScore = gained;
      state.bestStage = state.stageIndex;
    }
    state.stageReports.push({
      index: state.stageIndex,
      metres: Math.floor(state.stageDistance),
      feathers: state.stageFeathers,
      nearMiss: state.stageNearMiss,
      hits: state.stageHits,
      hides: state.stageHides,
      beatBell: !state.bellRang,
    });
  }

  function collectCorn(state, item) {
    item.taken = true;
    item.mesh.visible = false;
    state.corn += 1;
    state.cornRun += 1;
    // The combo: corn inside the chain window multiplies the score.
    if (state.comboLeft > 0) state.combo = Math.min(GobbleConfig.comboMax, state.combo + 1);
    else state.combo = 1;
    state.comboLeft = GobbleConfig.comboWindow;
    const gained = GobbleConfig.cornScore * state.combo;
    state.score += gained;
    state.scoreParts.corn += gained;
    state.chaser.gap = Math.min(26, state.chaser.gap + GobbleConfig.cornPushback);
    addFury(state, GobbleConfig.furyCornChain);
    GobbleAudio.pickup();
    if (state.cornRun >= 50) unlockFeat(state, 'corn-50');
  }

  function collectFeather(state, item) {
    item.taken = true;
    item.mesh.visible = false;
    state.feathers += 1;
    state.stageFeathers += 1;
    state.score += GobbleConfig.featherScore;
    state.scoreParts.feathers += GobbleConfig.featherScore;
    GobbleAudio.feather();
    GobbleHud.toast('Golden feather ' + state.feathers + ' of 9!');
    unlockFeat(state, 'feather-1');
    if (state.feathers >= 9) unlockFeat(state, 'feather-9');
  }

  function collectPowerup(state, item) {
    item.taken = true;
    item.mesh.visible = false;
    if (item.kind === 'wings') {
      state.speedBoostUntil = state.now + 5;
      GobbleHud.toast('Speed Wings — 5 seconds of flight!');
    } else if (item.kind === 'shield') {
      state.shield = true;
      GobbleHud.toast('Shield up — the next hit bounces off!');
    } else {
      state.hearts = Math.min(state.maxHearts, state.hearts + 1);
      GobbleHud.toast('A warm heart — +1 heart!');
    }
    GobbleAudio.buy();
  }

  function buyUpgrade(state, index) {
    const item = GobbleConfig.shop[index];
    if (!item) return false;
    const level = state.upgrades[item.id];
    if (level >= 3) return false;
    const cost = item.cost[level];
    if (state.corn < cost) {
      GobbleHud.toast('Not enough corn — ' + item.name + ' costs ' + cost + '.');
      return false;
    }
    state.corn -= cost;
    state.upgrades[item.id] = level + 1;
    if (item.id === 'shoe') {
      state.maxHearts = 3 + (level + 1 >= 1 ? 1 : 0) + (level + 1 >= 2 ? 1 : 0);
      state.hearts = Math.min(state.maxHearts, state.hearts + 1);
    }
    GobbleAudio.buy();
    GobbleHud.toast(item.name + ' level ' + (level + 1) + '!');
    GobbleHud.renderShop(state);
    return true;
  }

  function checkCollisions(state) {
    const player = state.player;
    const now = state.now;
    const stage = state.stage;

    // Hazards: jump the low ones, steer around the tall ones.
    stage.hazards.forEach(function (h) {
      if (h.hit || h.passed) return;
      const dz = h.z - player.z;
      if (dz > 1.2) return; // not reached yet (z decreases as we run)
      if (dz < -1.6) {
        h.passed = true;
        const lateral = Math.abs(GobbleConfig.laneX[h.lane] - player.x);
        if (lateral < 1.3 && lateral > 0.5) {
          state.nearMiss += 1;
          state.stageNearMiss += 1;
          state.score += GobbleConfig.nearMissScore;
          state.scoreParts.nearMiss += GobbleConfig.nearMissScore;
          addFury(state, GobbleConfig.furyNearMiss);
          if (state.nearMiss >= 5) unlockFeat(state, 'near-miss-5');
        }
        return;
      }
      if (Math.abs(dz) > 1.0) return;
      const lateral = Math.abs(GobbleConfig.laneX[h.lane] - player.x);
      if (lateral > h.def.w / 2 + 0.45) return;
      if (h.def.jumpable && player.y > h.def.h - 0.15) return; // cleared it in the air
      h.hit = true;
      stumble(state, 'a ' + h.type);
    });

    // The dog cuts across the lanes ahead.
    const dog = state.chaser.dog;
    if (Math.abs(dog.position.z - player.z) < 1.0 && Math.abs(dog.position.x - player.x) < 0.9 && player.y < 0.5) {
      if (!player.hidden) stumble(state, 'Biscuit the dog');
    }

    // Thrown nets lying on the track.
    stage.nets.forEach(function (n) {
      if (Math.abs(n.z - player.z) < 1.0 && Math.abs(GobbleConfig.laneX[n.lane] - player.x) < 0.9 && player.y < 0.5) {
        if (!player.hidden) stumble(state, 'the farmer’s net');
      }
    });

    // Corn, feathers and power-ups.
    const magnetReach = 0.9 + (state.upgrades.magnet || 0) * 0.9;
    stage.corn.forEach(function (c) {
      if (c.taken) return;
      if (Math.abs(c.z - player.z) < 1.1 && Math.abs(GobbleConfig.laneX[c.lane] - player.x) < magnetReach) collectCorn(state, c);
    });
    stage.feathers.forEach(function (f) {
      if (f.taken) return;
      if (Math.abs(f.z - player.z) < 1.2 && Math.abs(GobbleConfig.laneX[f.lane] - player.x) < 1.1) collectFeather(state, f);
    });
    stage.powerups.forEach(function (p) {
      if (p.taken) return;
      if (Math.abs(p.z - player.z) < 1.2 && Math.abs(GobbleConfig.laneX[p.lane] - player.x) < 1.1) collectPowerup(state, p);
    });

    // Bushes: duck inside one and the farmer loses you.
    player.hidden = false;
    stage.bushes.forEach(function (b) {
      if (Math.abs(b.z - player.z) < 2.2 && Math.abs(GobbleConfig.laneX[b.lane] - player.x) < 1.2 && player.ducking) {
        player.hidden = true;
        state.stageHides += 1;
        unlockFeat(state, 'hide-1');
      }
    });

    // Falling knives in the final chase.
    stage.rain.forEach(function (k) {
      if (k.done) return;
      k.vy += 26 * 0.016;
      k.mesh.position.y -= k.vy * 0.016;
      if (k.mesh.position.y <= 0.4) {
        k.done = true;
        k.mesh.visible = false;
        if (Math.abs(k.z - player.z) < 1.0 && Math.abs(GobbleConfig.laneX[k.lane] - player.x) < 0.8 && player.y < 1.4) {
          stumble(state, 'a falling knife');
        }
      }
    });
  }

  function updateWeather(state, dt) {
    const weather = weatherOf(state);
    if (weather === 'breeze') {
      // Gusts: a warning (leaves + HUD + sound), then the shove.
      if (state.gustWarning > 0) {
        state.gustWarning -= dt;
        if (state.gustWarning <= 0) {
          const strength = 1 - 0.25 * (state.upgrades.storm || 0);
          state.player.gustPush = state.gustDir * GobbleConfig.gustPush * Math.max(0.25, strength);
          GobbleParticles.gustLeaves(state.particles, state.player.z, state.gustDir, strength);
          GobbleAudio.gust();
          state.gustTimer = GobbleConfig.gustEvery + state.rng.range(-2, 2);
        }
      } else {
        state.gustTimer -= dt;
        if (state.gustTimer <= 0) {
          state.gustDir = state.rng.chance(0.5) ? -1 : 1;
          state.gustWarning = GobbleConfig.gustTelegraph;
          GobbleParticles.gustLeaves(state.particles, state.player.z, state.gustDir, 0.6);
        }
      }
    } else if (weather === 'ember') {
      // Oven heat: standing in an oven's lane up close drains stamina.
      const drain = GobbleConfig.heatDrain * (1 - 0.25 * (state.upgrades.storm || 0));
      let nearHeat = false;
      state.stage.hazards.forEach(function (h) {
        if (h.def.heat && !h.hit && Math.abs(h.z - state.player.z) < GobbleConfig.heatRange &&
          Math.abs(GobbleConfig.laneX[h.lane] - state.player.x) < 1.4) {
          nearHeat = true;
        }
      });
      if (nearHeat && state.player.grounded) {
        state.player.stamina = Math.max(0, state.player.stamina - drain * dt);
      }
    }
  }

  function updatePlay(state, dt) {
    const player = state.player;
    state.speed = currentSpeed(state);
    const events = GobblePlayer.update(player, GobbleInput, dt, state.now, state.upgrades, state.speed, weatherOf(state));
    if (events.jumped) GobbleAudio.jump();
    if (events.flapped) { GobbleAudio.jump(); unlockFeat(state, 'first-flight'); }
    if (events.landed) {
      GobbleAudio.land();
      GobbleCamera.addTrauma(state.cam, 0.12);
      GobbleParticles.puffDust(state.particles, player.x, 0.1, player.z, 4);
    }
    if (events.stepped) GobbleParticles.puffDust(state.particles, player.x, 0.05, player.z + 0.4, 1);
    if (player.sprintTime > 5) unlockFeat(state, 'sprint-1');

    // The GOBBLE button: one loud gobble startles the farmer back a step.
    if (GobbleInput.takeGobbleClick() && state.now >= (state.gobbleReadyAt || 0)) {
      state.gobbleReadyAt = state.now + 4;
      state.gobbles += 1;
      GobbleAudio.gobble();
      addFury(state, GobbleConfig.furyGobble);
      state.chaser.gap = Math.min(26, state.chaser.gap + 3);
      GobbleHud.toast('GOBBLE! The farmer flinches back!');
    }
    // Turkey Fury on G, when the meter is full.
    if (GobbleInput.furyPressed()) triggerFury(state);

    // Combo decay.
    if (state.comboLeft > 0) {
      state.comboLeft -= dt;
      if (state.comboLeft <= 0) state.combo = 0;
    }

    const moved = state.speed * dt;
    state.totalDistance += moved;
    state.stageDistance += moved;
    const distScore = GobbleConfig.scorePerMetre * moved;
    state.score += distScore;
    state.scoreParts.distance += distScore;

    // The dinner bell.
    if (!state.bellRang) {
      state.bellLeft -= dt;
      if (state.bellLeft <= 0) {
        state.bellRang = true;
        GobbleAudio.bell();
        GobbleHud.toast('The dinner bell rings — the farmer hunts harder!');
      }
    }

    // Weather, every frame it matters.
    updateWeather(state, dt);

    // The final chase: the last 100 metres of the kitchen yard.
    if (state.stageIndex === 2 && !state.endless && state.stageDistance > 300 && !state.finalChase) {
      state.finalChase = true;
      GobbleHud.toast('THE FINAL CHASE — the gate is ahead, the farmer is sprinting!');
      GobbleAudio.bell();
    }
    if (state.finalChase) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        state.knifeTimer = 1.1;
        GobbleWorld.spawnKnifeRain(state.stage, player.z - 14, state.rng.int(0, 2));
      }
    }

    // Dawn breaks over stage three as Pip nears the gate.
    if (state.dawnTarget) {
      const t = Math.max(0, Math.min(1, (state.stageDistance - 200) / 200));
      state.scene.background.lerp(state.dawnTarget, t * dt * 0.5);
      state.scene.fog.color.lerp(state.dawnTarget, t * dt * 0.5);
    }

    const caught = GobbleChaser.update(state.chaser, player, dt, state.now, state);
    if (caught === 'caught') {
      endRun(state, 'caught', 'Farmer Bramwell caught up with his net');
      return;
    }

    checkCollisions(state);
    if (state.mode !== 'play') return;

    // The heartbeat quickens as the farmer closes in. Only re-arm the
    // timer when the rate actually changes: it is a setInterval, and
    // re-creating it every frame would thrash.
    const closeness = 1 - Math.max(0, Math.min(1, state.chaser.gap / 20));
    const rate = closeness > 0.45 ? 0.7 + closeness * 1.1 : 0;
    if (Math.abs(rate - state.heartRate) > 0.05) {
      state.heartRate = rate;
      GobbleAudio.setHeartRate(rate);
    }

    // Pincer escaped: the dog was herding and now he is not.
    if (state.chaser.pincerEscaped) {
      state.chaser.pincerEscaped = false;
      state.pincersEscaped += 1;
      unlockFeat(state, 'pincer-1');
      GobbleHud.toast('Out of the pincer! Biscuit lost you!');
    }

    // Gate reached?
    if (state.stageDistance >= GobbleConfig.stageLength) {
      if (!state.bellRang) {
        state.score += GobbleConfig.bellBonus;
        state.scoreParts.bell += GobbleConfig.bellBonus;
        state.stagesBeatBell += 1;
      }
      if (state.stageIndex === 0) unlockFeat(state, 'stage-1');
      if (state.stageIndex === 1) {
        unlockFeat(state, 'stage-2');
        if (state.stageHits === 0) unlockFeat(state, 'storm-1');
      }
      if (state.stageIndex === 2 && !state.endless) {
        unlockFeat(state, 'stage-3');
        if (state.stageHits === 0 && state.hearts === state.maxHearts) unlockFeat(state, 'no-hit');
        endRun(state, 'escaped', 'Pip slipped through the gate into the moonlit hills');
        return;
      }
      if (state.endless) {
        state.endlessStage += 1;
        if (state.totalDistance >= 2000) unlockFeat(state, 'endless-2000');
        GobbleHud.toast('Endless — ' + Math.round(state.totalDistance) + 'm and the road goes on!');
        startStage(state, state.stageIndex + 1);
        return;
      }
      finishStageReport(state);
      state.mode = 'shop';
      GobbleAudio.stageClear();
      GobbleHud.showShop(state);
    }
  }

  function updateTitle(state, dt) {
    // Slow orbit around the farmyard while the title waits.
    GobbleCamera.titleOrbit(state.cam, state.now, state.player, state.chaser);
    state.player.model.position.set(-5.4, 0, -2);
    state.player.model.rotation.y = 0.7 + Math.sin(state.now * 0.5) * 0.3;
    const wings = state.player.model.userData.wings;
    wings[0].rotation.z = 0.5 + Math.sin(state.now * 2) * 0.15;
    wings[1].rotation.z = -0.5 - Math.sin(state.now * 2) * 0.15;
    state.chaser.farmer.position.set(-4, 0, 4);
    state.chaser.dog.position.set(3.5, 0, 2);
    state.chaser.dog.rotation.y = -0.6;
  }

  function followCamera(state, dt) {
    const player = state.player;
    GobbleCamera.update(state.cam, player, dt, state.wallNow, player.sprinting);
    state.moonLight.position.set(player.x + 8, 26, player.z - 14);
    state.moonLight.target.position.set(player.x, 0, player.z - 12);
    // The night sky follows Pip so the moon and stars never run out.
    if (state.stage && state.stage.moon) {
      state.stage.moon.position.set(player.x - 26, 14, player.z - 120);
    }
    if (state.stage && state.stage.stars) {
      state.stage.stars.position.set(0, 0, player.z - 60);
    }
    // Spinning knives turn on the spot.
    if (state.stage) {
      state.stage.hazards.forEach(function (h) {
        if (h.def.spin && h.mesh.userData.spinner) {
          h.mesh.userData.spinner.rotation.y += dt * 3;
        }
      });
      // Thrown nets fade out and get reeled back in.
      for (let i = state.stage.nets.length - 1; i >= 0; i--) {
        const n = state.stage.nets[i];
        n.left -= dt;
        if (n.left <= 0) {
          n.mesh.visible = false;
          state.stage.nets.splice(i, 1);
        }
      }
    }
  }

  function update(state, dt, input) {
    state.now += dt;
    state.wallNow += state.rawDt || dt;
    if (input.mutePressed()) {
      state.muted = GobbleAudio.toggleMute();
      GobbleHud.toast(state.muted ? 'Sound off' : 'Sound on');
    }
    if (state.mode === 'title') {
      updateTitle(state, dt);
      if (input.confirmPressed() || input.jumpPressed()) startGame(state);
      return;
    }
    if (state.mode === 'intro') {
      followCamera(state, dt);
      if (input.confirmPressed() || input.jumpPressed()) {
        state.mode = 'play';
        GobbleHud.hideIntro();
      }
      return;
    }
    if (state.mode === 'shop') {
      const key = input.shopKey();
      if (key > 0) buyUpgrade(state, key - 1);
      if (input.confirmPressed() || input.jumpPressed()) {
        GobbleHud.hideShop();
        startStage(state, state.stageIndex + 1);
      }
      return;
    }
    if (state.mode === 'caught-slow') {
      // The catch in slow motion: let the beat play, then show the end.
      // dt here is already dilated by the main loop, so the particles
      // get it as-is; the beat itself counts on undilated wall time.
      followCamera(state, dt);
      GobbleParticles.update(state.particles, dt, state.now, state.player, false);
      if (state.wallNow >= state.catchSlowAt + 1.4 && !state.catchSlowDone) {
        state.catchSlowDone = true;
        const pending = state.pendingEnd;
        state.mode = 'caught';
        state.overReason = pending.reason;
        finishStageReport(state);
        GobbleAudio.stopPad();
        GobbleHud.showEnd(false, pending.reason, state);
      }
      return;
    }
    if (state.mode === 'caught' || state.mode === 'escaped') {
      followCamera(state, dt);
      if (input.confirmPressed() || input.jumpPressed()) {
        GobbleHud.hideEnd();
        if (state.mode === 'escaped' && state.endless === false) {
          // Keep running: the road never ends.
          state.endless = true;
          state.endlessStage = 1;
          startStage(state, 3);
        } else {
          startGame(state);
        }
      }
      return;
    }
    if (state.mode === 'paused') {
      if (input.pausePressed() || input.confirmPressed()) resumeFromPause(state);
      return;
    }
    if (state.mode !== 'play') return;
    if (input.pausePressed()) {
      state.mode = 'paused';
      GobbleHud.showPause(true);
      return;
    }
    updatePlay(state, dt);
    if (state.mode === 'play') {
      followCamera(state, dt);
      GobbleParticles.update(state.particles, dt, state.now, state.player, state.player.sprinting);
    }
    GobbleHud.render(state);
  }

  function resumeFromPause(state) {
    state.mode = 'play';
    GobbleHud.showPause(false);
  }

  return {
    create: create,
    update: update,
    startGame: startGame,
    startStage: startStage,
    buyUpgrade: buyUpgrade,
    resumeFromPause: resumeFromPause,
  };
})();

window.GobbleGame = GobbleGame;
