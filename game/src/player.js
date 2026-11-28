// Gobble Run 3D v3 — Pip the turkey: steering, jumping, flapping, ducking.
// Pip runs down three lanes. He can jump the low hazards, flap once more
// in the air, duck under branches and hide in the bushes, and sprint when
// his stamina allows. Every move is animated on the model: the run cycle,
// the wing flap, the squash of a landing, the tail fan spreading when he
// flaps, and the snood bobbing as he runs.
// v3 feel: the track fights back now. Drizzle slicks the steering, gusts
// shove Pip sideways, and Turkey Fury turns him into a golden blur.

const GobblePlayer = (function () {
  function create(scene) {
    const model = GobbleArt.turkey();
    scene.add(model);
    return {
      model: model,
      lane: 1,
      x: 0,
      y: 0,
      vy: 0,
      z: 0,
      grounded: true,
      flapsLeft: 1,
      ducking: false,
      hidden: false,
      sprinting: false,
      stamina: GobbleConfig.staminaMax,
      sprintTime: 0,
      runPhase: 0,
      invulnerableUntil: 0,
      furyUntil: 0,
      squash: 0,
      gustPush: 0, // lateral velocity from the wind, decays fast
      stepTimer: 0,
      tilt: 0, // lean into a lane switch, for the camera and the model
    };
  }

  function reset(player, upgrades) {
    player.lane = 1;
    player.x = 0;
    player.y = 0;
    player.vy = 0;
    player.z = 0;
    player.grounded = true;
    player.flapsLeft = 1 + (upgrades.wax || 0);
    player.ducking = false;
    player.hidden = false;
    player.sprinting = false;
    player.stamina = GobbleConfig.staminaMax;
    player.sprintTime = 0;
    player.invulnerableUntil = 0;
    player.furyUntil = 0;
    player.squash = 0;
    player.gustPush = 0;
    player.tilt = 0;
  }

  function inFury(player, now) { return now < player.furyUntil; }

  // Returns the events of this frame: jumped, flapped, landed, sprinting.
  function update(player, input, dt, now, upgrades, speed, weather) {
    const events = { jumped: false, flapped: false, landed: false };
    // Steering: drizzle slicks it, Storm Feathers buy it back.
    let steer = GobbleConfig.laneSwitchSpeed * (1 + 0.10 * (upgrades.boots || 0));
    if (weather === 'drizzle') {
      const slick = GobbleConfig.slickSteer + 0.075 * (upgrades.storm || 0);
      steer *= Math.min(1, slick);
    }

    // Steering: keys, or a click on the left or right of the screen.
    let dir = 0;
    if (input.left()) dir -= 1;
    if (input.right()) dir += 1;
    dir += input.takeSteerClick();
    if (dir < 0 && player.lane > 0) { player.lane -= 1; }
    if (dir > 0 && player.lane < 2) { player.lane += 1; }

    const targetX = GobbleConfig.laneX[player.lane];
    const dx = targetX - player.x;
    player.x += Math.max(-steer * dt, Math.min(steer * dt, dx));

    // The wind shoves Pip sideways; it decays in a blink, so a quick
    // counter-steer is all it takes — if you saw the leaves coming.
    if (player.gustPush !== 0) {
      player.x += player.gustPush * dt;
      player.gustPush *= Math.pow(0.02, dt);
      if (Math.abs(player.gustPush) < 0.05) player.gustPush = 0;
      player.x = Math.max(-3.4, Math.min(3.4, player.x));
    }
    // Lean into the switch: the model and the camera both read it.
    const targetTilt = Math.max(-1, Math.min(1, dx * 0.5));
    player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 10);

    // Sprint: faster, but it drinks stamina and the farmer hears it.
    player.sprinting = input.sprintHeld() && player.stamina > 1 && player.grounded;
    if (player.sprinting) {
      player.stamina = Math.max(0, player.stamina - GobbleConfig.staminaDrain * dt);
      player.sprintTime += dt;
    } else {
      player.stamina = Math.min(GobbleConfig.staminaMax, player.stamina + GobbleConfig.staminaRegen * dt);
      player.sprintTime = 0;
    }

    // Jump, and one flap in the air for a second chance.
    if (input.jumpPressed()) {
      if (player.grounded) {
        player.vy = GobbleConfig.jumpVelocity;
        player.grounded = false;
        player.y = 0.02;
        events.jumped = true;
      } else if (player.flapsLeft > 0) {
        player.flapsLeft -= 1;
        player.vy = GobbleConfig.flapVelocity;
        events.flapped = true;
      }
    }

    if (!player.grounded) {
      player.vy -= GobbleConfig.gravity * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        player.grounded = true;
        player.flapsLeft = 1 + (upgrades.wax || 0);
        player.squash = 1;
        events.landed = true;
      }
    }

    player.ducking = input.duckHeld() && player.grounded;

    // Forward motion and the run cycle.
    const moving = speed * dt;
    player.z -= moving;
    player.runPhase += dt * (player.sprinting ? 16 : 11);
    if (player.squash > 0) player.squash = Math.max(0, player.squash - dt * 5);

    // A dust puff every other step while running on the ground.
    player.stepTimer += dt;
    const stepEvery = player.sprinting ? 0.16 : 0.24;
    if (player.grounded && player.stepTimer >= stepEvery) {
      player.stepTimer = 0;
      events.stepped = true;
    }

    // Pose the model.
    const m = player.model;
    m.position.set(player.x, player.y, player.z);
    m.rotation.y = Math.max(-0.4, Math.min(0.4, -dx * 0.25));
    m.rotation.z = -player.tilt * 0.12;
    const squish = 1 - player.squash * 0.12;
    m.scale.set(2 - squish, squish, 1);
    const wings = m.userData.wings;
    const airFlap = !player.grounded ? Math.sin(now * 22) * 0.9 : 0;
    const runFlap = Math.sin(player.runPhase) * 0.35;
    wings[0].rotation.z = 0.5 + runFlap + airFlap;
    wings[1].rotation.z = -0.5 - runFlap - airFlap;
    const legs = m.userData.legs;
    legs[0].rotation.x = Math.sin(player.runPhase) * 0.7;
    legs[1].rotation.x = -Math.sin(player.runPhase) * 0.7;
    // The tail fan spreads when Pip is in the air, and the snood bobs.
    const tail = m.userData.tail;
    const spread = player.grounded ? 1 : 1.6;
    tail.scale.set(spread, 1, 1);
    m.userData.tail.rotation.x = player.ducking ? 0.5 : 0;
    m.userData.snood.position.y = 1.3 + Math.sin(player.runPhase * 2) * 0.03;
    if (player.ducking) {
      m.scale.y *= GobbleConfig.duckHeight + 0.3;
    }
    // Blink while invulnerable after a hit; glow gold while furious.
    if (inFury(player, now)) {
      m.visible = true;
      m.userData.body.material.emissive = new THREE.Color(0x664400);
    } else {
      m.userData.body.material.emissive = new THREE.Color(0x000000);
      m.visible = now < player.invulnerableUntil ? Math.floor(now * 12) % 2 === 0 : true;
    }
    return events;
  }

  return { create: create, reset: reset, update: update, inFury: inFury };
})();

window.GobblePlayer = GobblePlayer;
