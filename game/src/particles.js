// Gobble Run 3D v3 — particles: feathers, dust, rain, fireflies,
// embers, gust leaves and sprint streaks. One pooled Points-based system
// per effect, so the game never allocates mid-frame: bursts reuse dead
// particles, and the weather emitters (rain, fireflies, embers) recycle
// a fixed ring of points around the player. All motion is driven by the
// game's clock, so a frozen screenshot still shows a living frame.

const GobbleParticles = (function () {
  const FEATHER_COUNT = 240;
  const DUST_COUNT = 120;
  const RAIN_COUNT = 420;
  const FIREFLY_COUNT = 60;
  const EMBER_COUNT = 90;
  const LEAF_COUNT = 60;
  const STREAK_COUNT = 40;

  function makePoints(scene, count, color, size, opacity) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: color, size: size, transparent: true, opacity: opacity,
      sizeAttenuation: true, depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);
    return { points: points, pos: pos, count: count };
  }

  function create(scene) {
    const feathers = makePoints(scene, FEATHER_COUNT, 0xd8a05a, 0.22, 0.95);
    const dust = makePoints(scene, DUST_COUNT, 0xcbb98a, 0.5, 0.45);
    const rain = makePoints(scene, RAIN_COUNT, 0x9ab8d8, 0.12, 0.55);
    const fireflies = makePoints(scene, FIREFLY_COUNT, 0xd8ff7a, 0.16, 0.95);
    const embers = makePoints(scene, EMBER_COUNT, 0xff8a2a, 0.18, 0.9);
    const leaves = makePoints(scene, LEAF_COUNT, 0xc96a1e, 0.2, 0.9);
    const streaks = makePoints(scene, STREAK_COUNT, 0xffffff, 0.1, 0.5);

    function hideAll(sys) {
      for (let i = 0; i < sys.count; i++) sys.pos[i * 3 + 1] = -50;
      sys.points.geometry.attributes.position.needsUpdate = true;
    }
    [feathers, dust, rain, fireflies, embers, leaves, streaks].forEach(hideAll);

    return {
      scene: scene,
      featherVel: new Float32Array(FEATHER_COUNT * 3),
      featherLife: new Float32Array(FEATHER_COUNT),
      featherCursor: 0,
      dustVel: new Float32Array(DUST_COUNT * 3),
      dustLife: new Float32Array(DUST_COUNT),
      dustCursor: 0,
      feathers: feathers,
      dust: dust,
      rain: rain,
      fireflies: fireflies,
      embers: embers,
      leaves: leaves,
      streaks: streaks,
      rainOn: false,
      firefliesOn: false,
      embersOn: false,
      streaksOn: false,
      leafTimer: 0,
      leafDir: 1,
      leafActive: 0,
      rng: GobbleRandom(0x5eed),
    };
  }

  function burstFeathers(p, x, y, z, n) {
    for (let k = 0; k < n; k++) {
      const i = p.featherCursor;
      p.featherCursor = (p.featherCursor + 1) % FEATHER_COUNT;
      p.feathers.pos[i * 3] = x;
      p.feathers.pos[i * 3 + 1] = y;
      p.feathers.pos[i * 3 + 2] = z;
      p.featherVel[i * 3] = p.rng.range(-2.4, 2.4);
      p.featherVel[i * 3 + 1] = p.rng.range(1.5, 4.5);
      p.featherVel[i * 3 + 2] = p.rng.range(-1.5, 3.5);
      p.featherLife[i] = p.rng.range(0.9, 1.6);
    }
  }

  function puffDust(p, x, y, z, n) {
    for (let k = 0; k < n; k++) {
      const i = p.dustCursor;
      p.dustCursor = (p.dustCursor + 1) % DUST_COUNT;
      p.dust.pos[i * 3] = x + p.rng.range(-0.3, 0.3);
      p.dust.pos[i * 3 + 1] = y + p.rng.range(0, 0.25);
      p.dust.pos[i * 3 + 2] = z + p.rng.range(-0.3, 0.3);
      p.dustVel[i * 3] = p.rng.range(-0.6, 0.6);
      p.dustVel[i * 3 + 1] = p.rng.range(0.3, 1.0);
      p.dustVel[i * 3 + 2] = p.rng.range(0.5, 1.6);
      p.dustLife[i] = p.rng.range(0.4, 0.8);
    }
  }

  // A gust warning: leaves stream across the track in the gust's
  // direction a beat before the wind hits, so the player can read it.
  function gustLeaves(p, playerZ, dir, strength) {
    p.leafDir = dir;
    p.leafActive = Math.min(1, strength);
    for (let i = 0; i < LEAF_COUNT; i++) {
      p.leaves.pos[i * 3] = p.rng.range(-8, 8);
      p.leaves.pos[i * 3 + 1] = p.rng.range(0.3, 3.5);
      p.leaves.pos[i * 3 + 2] = playerZ - p.rng.range(0, 30);
    }
  }

  function setWeather(p, weather) {
    p.rainOn = weather === 'drizzle';
    p.firefliesOn = weather === 'drizzle';
    p.embersOn = weather === 'ember';
    p.streaksOn = false;
    // Park every emitter below the ground first, then seed ONLY the
    // ones this weather uses: a parked emitter must stay parked, or
    // the farmyard would hang full of frozen rain that never falls.
    for (let i = 0; i < RAIN_COUNT; i++) p.rain.pos[i * 3 + 1] = -50;
    for (let i = 0; i < FIREFLY_COUNT; i++) p.fireflies.pos[i * 3 + 1] = -50;
    for (let i = 0; i < EMBER_COUNT; i++) p.embers.pos[i * 3 + 1] = -50;
    p.rain.points.geometry.attributes.position.needsUpdate = true;
    p.fireflies.points.geometry.attributes.position.needsUpdate = true;
    p.embers.points.geometry.attributes.position.needsUpdate = true;
    if (p.rainOn) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        p.rain.pos[i * 3] = p.rng.range(-12, 12);
        p.rain.pos[i * 3 + 1] = p.rng.range(0, 14);
        p.rain.pos[i * 3 + 2] = p.rng.range(-40, 6);
      }
    }
    if (p.firefliesOn) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        p.fireflies.pos[i * 3] = p.rng.range(-10, 10);
        p.fireflies.pos[i * 3 + 1] = p.rng.range(0.5, 3);
        p.fireflies.pos[i * 3 + 2] = p.rng.range(-40, 6);
      }
    }
    if (p.embersOn) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        p.embers.pos[i * 3] = p.rng.range(-10, 10);
        p.embers.pos[i * 3 + 1] = p.rng.range(0, 6);
        p.embers.pos[i * 3 + 2] = p.rng.range(-40, 6);
      }
    }
  }

  function update(p, dt, now, player, sprinting) {
    // Feathers: flutter down, slowing as they fall.
    for (let i = 0; i < FEATHER_COUNT; i++) {
      if (p.featherLife[i] <= 0) continue;
      p.featherLife[i] -= dt;
      if (p.featherLife[i] <= 0) { p.feathers.pos[i * 3 + 1] = -50; continue; }
      p.featherVel[i * 3 + 1] -= 5 * dt;
      p.featherVel[i * 3 + 1] = Math.max(p.featherVel[i * 3 + 1], -1.2);
      p.feathers.pos[i * 3] += (p.featherVel[i * 3] + Math.sin(now * 6 + i) * 0.8) * dt;
      p.feathers.pos[i * 3 + 1] += p.featherVel[i * 3 + 1] * dt;
      p.feathers.pos[i * 3 + 2] += p.featherVel[i * 3 + 2] * dt;
      if (p.feathers.pos[i * 3 + 1] < 0.05) { p.feathers.pos[i * 3 + 1] = 0.05; p.featherVel[i * 3 + 1] = 0; }
    }
    p.feathers.points.geometry.attributes.position.needsUpdate = true;

    // Dust: rises and drifts back, fading fast.
    for (let i = 0; i < DUST_COUNT; i++) {
      if (p.dustLife[i] <= 0) continue;
      p.dustLife[i] -= dt;
      if (p.dustLife[i] <= 0) { p.dust.pos[i * 3 + 1] = -50; continue; }
      p.dust.pos[i * 3] += p.dustVel[i * 3] * dt;
      p.dust.pos[i * 3 + 1] += p.dustVel[i * 3 + 1] * dt;
      p.dust.pos[i * 3 + 2] += p.dustVel[i * 3 + 2] * dt;
    }
    p.dust.points.geometry.attributes.position.needsUpdate = true;

    // Rain: falls fast, wraps around the player in a 46-metre box.
    if (p.rainOn) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        p.rain.pos[i * 3 + 1] -= 22 * dt;
        p.rain.pos[i * 3] += 2 * dt;
        if (p.rain.pos[i * 3 + 1] < 0) {
          p.rain.pos[i * 3 + 1] = 14;
          p.rain.pos[i * 3] = player.x + p.rng.range(-12, 12);
          p.rain.pos[i * 3 + 2] = player.z - p.rng.range(-40, 6);
        }
      }
      p.rain.points.geometry.attributes.position.needsUpdate = true;
    }

    // Fireflies: drift and blink, marking the bushes in the drizzle.
    if (p.firefliesOn) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        p.fireflies.pos[i * 3] += Math.sin(now * 0.7 + i * 1.7) * 0.35 * dt;
        p.fireflies.pos[i * 3 + 1] += Math.cos(now * 0.9 + i * 2.3) * 0.25 * dt;
        p.fireflies.pos[i * 3 + 2] -= 0.4 * dt;
        if (p.fireflies.pos[i * 3 + 2] > player.z + 8) p.fireflies.pos[i * 3 + 2] = player.z - 40;
      }
      p.fireflies.points.material.opacity = 0.6 + 0.35 * Math.sin(now * 2.4);
      p.fireflies.points.geometry.attributes.position.needsUpdate = true;
    }

    // Embers: rise and curl up from the ovens in the kitchen yard.
    if (p.embersOn) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        p.embers.pos[i * 3 + 1] += (1.6 + Math.sin(i) * 0.5) * dt;
        p.embers.pos[i * 3] += Math.sin(now * 1.3 + i) * 0.6 * dt;
        p.embers.pos[i * 3 + 2] += 0.8 * dt;
        if (p.embers.pos[i * 3 + 1] > 7) {
          p.embers.pos[i * 3 + 1] = 0.2;
          p.embers.pos[i * 3] = player.x + p.rng.range(-10, 10);
          p.embers.pos[i * 3 + 2] = player.z - p.rng.range(0, 40);
        }
      }
      p.embers.points.geometry.attributes.position.needsUpdate = true;
    }

    // Gust leaves: stream sideways while the gust is live, then settle.
    if (p.leafActive > 0) {
      for (let i = 0; i < LEAF_COUNT; i++) {
        p.leaves.pos[i * 3] += p.leafDir * 9 * p.leafActive * dt;
        p.leaves.pos[i * 3 + 1] += Math.sin(now * 5 + i) * 0.5 * dt;
        if (p.leaves.pos[i * 3] > 12 || p.leaves.pos[i * 3] < -12) {
          p.leaves.pos[i * 3] = -p.leafDir * 11;
          p.leaves.pos[i * 3 + 1] = p.rng.range(0.3, 3.5);
        }
      }
      p.leafActive = Math.max(0, p.leafActive - dt * 0.5);
      p.leaves.points.geometry.attributes.position.needsUpdate = true;
    }

    // Sprint streaks: white motes rush past at the screen edges.
    p.streaksOn = !!sprinting;
    if (p.streaksOn) {
      for (let i = 0; i < STREAK_COUNT; i++) {
        p.streaks.pos[i * 3 + 2] += 26 * dt;
        if (p.streaks.pos[i * 3 + 2] > player.z + 10) {
          const side = p.rng.chance(0.5) ? -1 : 1;
          p.streaks.pos[i * 3] = player.x + side * p.rng.range(3.5, 7);
          p.streaks.pos[i * 3 + 1] = p.rng.range(0.5, 6);
          p.streaks.pos[i * 3 + 2] = player.z - p.rng.range(18, 30);
        }
      }
      p.streaks.points.geometry.attributes.position.needsUpdate = true;
    } else {
      for (let i = 0; i < STREAK_COUNT; i++) p.streaks.pos[i * 3 + 1] = -50;
      p.streaks.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  return {
    create: create,
    burstFeathers: burstFeathers,
    puffDust: puffDust,
    gustLeaves: gustLeaves,
    setWeather: setWeather,
    update: update,
  };
})();

window.GobbleParticles = GobbleParticles;
