// Gobble Run 3D v3 — the chasers: Farmer Bramwell and Biscuit the dog.
// The farmer runs behind Pip with a lantern and a net. Every stumble lets
// him gain ground; clean running and corn push him back. When the dinner
// bell rings he hunts harder, and in the final chase he sprints — and
// throws his net.
// v3: the two hunt TOGETHER. Biscuit has three moods: patrol (weaving
// across the lanes ahead), herd (when the farmer is close, the dog cuts
// off the open lane so Pip has nowhere clean to run — the pincer), and
// lunge (a crouched, barked warning, then a snap at Pip's lane). The
// farmer's net throw is telegraphed — his lantern flashes and his net
// arm winds up — so a fair dodge is always possible.

const GobbleChaser = (function () {
  function create(scene) {
    const farmer = GobbleArt.farmer();
    scene.add(farmer);
    const dog = GobbleArt.dog();
    scene.add(dog);
    // One warm light follows the farmer's lantern through the night.
    const lanternLight = new THREE.PointLight(0xffb45a, 1.4, 14, 1.6);
    scene.add(lanternLight);
    return {
      farmer: farmer,
      dog: dog,
      lanternLight: lanternLight,
      gap: GobbleConfig.farmerStartGap,
      dogLane: 1,
      dogTargetLane: 1,
      dogZ: -30,
      dogPhase: 0,
      dogMood: 'patrol', // patrol | herd | lunge
      dogLungeAt: 0,
      dogLungeLane: 1,
      barked: false,
      runPhase: 0,
      netTimer: 0,
      netTelegraph: 0,
      netLane: 1,
      pincerActive: false,
      pincerEscaped: false,
    };
  }

  function reset(chaser, upgrades) {
    chaser.gap = GobbleConfig.farmerStartGap + 2 * (upgrades.repellent || 0);
    chaser.dogLane = 1;
    chaser.dogTargetLane = 1;
    chaser.dogZ = -30;
    chaser.dogMood = 'patrol';
    chaser.dogPhase = 0;
    chaser.barked = false;
    chaser.netTimer = GobbleConfig.netThrowEvery;
    chaser.netTelegraph = 0;
    chaser.pincerActive = false;
    chaser.pincerEscaped = false;
  }

  // Returns 'caught' when the farmer reaches Pip, else null.
  function update(chaser, player, dt, now, state) {
    const cfg = GobbleConfig;
    // The farmer gains ground on his own, faster after the bell, and much
    // faster in the final chase; sprinting is loud and helps him hear Pip.
    // Clean running and hiding push him back. The gap is the distance
    // between them: it shrinks as he gains, grows as Pip pulls away.
    let gain = cfg.farmerBaseGain;
    if (state.bellRang) gain += cfg.bellRageGain;
    if (state.finalChase) gain += cfg.farmerSprintGain;
    if (player.sprinting) gain *= 1.15;
    if (player.hidden) gain *= 0.25;
    if (GobblePlayer.inFury(player, now)) gain *= 0.2;
    chaser.gap -= gain * dt;
    chaser.gap += cfg.cleanPushback * dt * (player.sprinting ? 0.4 : 1);
    chaser.gap = Math.max(0, Math.min(26, chaser.gap));

    // Pose the farmer: behind Pip by the gap, running a step to the side
    // so the camera can see both the hunter and the hunted.
    const f = chaser.farmer;
    f.position.set(player.x * 0.55 + 1.7, 0, player.z + chaser.gap);
    f.rotation.y = 0;
    chaser.runPhase += dt * (state.finalChase ? 12 : 9);
    f.position.y = Math.abs(Math.sin(chaser.runPhase)) * 0.12;
    f.userData.lantern.rotation.z = Math.sin(now * 3) * 0.3;
    // The net arm winds up while a throw is telegraphed, then snaps.
    if (chaser.netTelegraph > 0) {
      f.userData.netArm.rotation.x = -1.2 * (1 - chaser.netTelegraph / cfg.netTelegraph);
      chaser.lanternLight.intensity = 2.6; // the lantern flashes: fair warning
    } else {
      f.userData.netArm.rotation.x = Math.sin(now * 3) * 0.15;
      chaser.lanternLight.intensity = 1.4;
    }
    const fLegs = f.userData.legs;
    fLegs[0].rotation.x = Math.sin(chaser.runPhase) * 0.6;
    fLegs[1].rotation.x = -Math.sin(chaser.runPhase) * 0.6;
    chaser.lanternLight.position.set(f.position.x - 0.6, 1.8, f.position.z - 0.2);

    // --- Biscuit: patrol, herd, lunge. -----------------------------------
    const dogSpeed = state.speed * 0.7;
    chaser.dogZ -= dogSpeed * dt;
    if (chaser.dogZ > player.z + 3) {
      chaser.dogZ = player.z - 35;
      chaser.dogTargetLane = state.rng.int(0, 2);
      chaser.dogMood = 'patrol';
      chaser.barked = false;
    }

    // The pincer: when the farmer is close, Biscuit herds. He runs to the
    // lane Pip would escape into and holds it, while the farmer closes
    // from behind. The bark and the lantern tell you it is happening.
    const pincer = chaser.gap < cfg.pincerGap && !player.hidden;
    if (pincer && !chaser.pincerActive) {
      chaser.pincerActive = true;
      chaser.dogMood = 'herd';
      if (!chaser.barked) { GobbleAudio.bark(); chaser.barked = true; }
    } else if (!pincer && chaser.pincerActive) {
      // The pincer broke: Pip slipped out of it.
      chaser.pincerActive = false;
      chaser.pincerEscaped = true;
      chaser.dogMood = 'patrol';
    }

    chaser.dogPhase += dt;
    if (chaser.dogMood === 'herd') {
      // Hold the lane Pip is steering toward: the escape route.
      chaser.dogTargetLane = player.lane;
      // A lunge every few seconds while herding: crouch, bark, snap.
      if (chaser.dogPhase > 2.4) {
        chaser.dogPhase = 0;
        chaser.dogMood = 'lunge';
        chaser.dogLungeAt = now + 0.45;
        chaser.dogLungeLane = player.lane;
        if (!chaser.barked) { GobbleAudio.bark(); chaser.barked = true; }
      }
    } else if (chaser.dogMood === 'lunge') {
      if (now >= chaser.dogLungeAt) {
        chaser.dogMood = 'herd';
        chaser.dogPhase = 0;
      }
    } else if (chaser.dogPhase > 2.2) {
      chaser.dogPhase = 0;
      chaser.dogTargetLane = state.rng.int(0, 2);
      chaser.barked = false;
    }

    const targetX = GobbleConfig.laneX[chaser.dogTargetLane];
    const dogX = chaser.dog.position.x;
    const dogSteer = chaser.dogMood === 'lunge' ? 7 : 4;
    chaser.dog.position.x = dogX + Math.max(-dogSteer * dt, Math.min(dogSteer * dt, targetX - dogX));
    chaser.dog.position.z = chaser.dogZ;
    chaser.dog.rotation.y = Math.max(-0.5, Math.min(0.5, (targetX - dogX) * 0.3));
    // Crouch while winding up a lunge; bounce while running.
    if (chaser.dogMood === 'lunge' && now < chaser.dogLungeAt) {
      chaser.dog.position.y = -0.08;
      chaser.dog.scale.set(1.15, 0.8, 1.15);
    } else {
      chaser.dog.position.y = Math.abs(Math.sin(now * 10)) * 0.1;
      chaser.dog.scale.set(1, 1, 1);
    }
    const dLegs = chaser.dog.userData.legs;
    for (let i = 0; i < dLegs.length; i++) dLegs[i].rotation.x = Math.sin(now * 10 + i * Math.PI) * 0.5;
    chaser.dog.userData.tail.rotation.x = -0.9 + Math.sin(now * 6) * 0.3;

    // --- The net throw, final chase only. ---------------------------------
    if (state.finalChase) {
      if (chaser.netTelegraph > 0) {
        chaser.netTelegraph -= dt;
        if (chaser.netTelegraph <= 0) {
          GobbleAudio.netWhoosh();
          GobbleWorld.spawnNet(state.stage, player.z - 12, chaser.netLane);
          chaser.netTimer = cfg.netThrowEvery;
        }
      } else {
        chaser.netTimer -= dt;
        if (chaser.netTimer <= 0) {
          chaser.netTelegraph = cfg.netTelegraph;
          chaser.netLane = player.lane;
        }
      }
    }

    if (chaser.gap < cfg.farmerCatchGap) return 'caught';
    return null;
  }

  return { create: create, reset: reset, update: update };
})();

window.GobbleChaser = GobbleChaser;
