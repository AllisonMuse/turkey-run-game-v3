// Gobble Run 3D v3 — screenshot staging and the autopilot play-test.
// ?shot=title|play|cornfield|kitchen|end stages one frozen, framed moment
// for the screenshots. ?auto=1 plays the game with synthetic key presses
// and writes the result as JSON into #testout and document.title, so a
// headless browser can prove the campaign is completable.
// v3 shots: the title over the dusk farmyard, the cornfield in the
// drizzle with Biscuit lunging, the final chase in the kitchen yard with
// the oven glowing and a net in the air, and the WHAT HAPPENED report.
// The autopilot reads the same world the player sees: it steers around
// hazards, jumps the low ones, dodges the dog and the nets, counter-
// steers the gusts, gobbles when the farmer closes in, fires Turkey
// Fury when the meter is full, and spends its corn in the shop.

const GobbleShots = (function () {
  function params() { return new URLSearchParams(window.location.search); }

  function stage(state, shot) {
    state.frozen = true;
    if (shot === 'title') return; // the title screen is the default state
    GobbleGame.startGame(state);
    if (shot === 'play') {
      GobbleGame.startStage(state, 1);
      state.mode = 'play';
      GobbleHud.hideIntro();
      state.player.z = -140;
      state.stageDistance = 140;
      state.totalDistance = 540;
      state.chaser.gap = 5;
      state.chaser.dogMood = 'lunge';
      state.chaser.dogZ = -152;
      state.chaser.dog.position.set(GobbleConfig.laneX[2], 0, -152);
      state.player.y = 1.1;
      state.player.vy = 0;
      state.player.grounded = false;
      state.score = 1240;
      state.corn = 23;
      state.feathers = 2;
      state.fury = 62;
    } else if (shot === 'cornfield') {
      GobbleGame.startStage(state, 1);
      state.mode = 'play';
      GobbleHud.hideIntro();
      const bush = state.stage.bushes[0];
      state.player.z = bush.z;
      state.player.lane = bush.lane;
      state.player.x = GobbleConfig.laneX[bush.lane];
      state.player.ducking = true;
      state.player.hidden = true;
      state.stageDistance = -bush.z;
      state.totalDistance = 400 - bush.z;
      state.chaser.gap = 9;
      state.chaser.dog.position.set(GobbleConfig.laneX[(bush.lane + 1) % 3], 0, bush.z - 8);
      state.chaser.dogZ = bush.z - 8;
      state.score = 860;
      state.corn = 14;
      state.fury = 40;
    } else if (shot === 'kitchen') {
      GobbleGame.startStage(state, 2);
      state.mode = 'play';
      GobbleHud.hideIntro();
      state.player.z = -330;
      state.stageDistance = 330;
      state.totalDistance = 1130;
      state.finalChase = true;
      state.chaser.gap = 4;
      state.chaser.netTelegraph = 0.4;
      state.chaser.netLane = 1;
      state.bellRang = true;
      state.score = 3120;
      state.corn = 41;
      state.feathers = 5;
      state.fury = 100;
      state.player.sprinting = true;
      // Knives frozen mid-fall ahead of Pip, so the chase reads at once.
      const k1 = GobbleWorld.spawnKnifeRain(state.stage, -342, 0);
      k1.mesh.position.y = 3.4;
      const k2 = GobbleWorld.spawnKnifeRain(state.stage, -338, 2);
      k2.mesh.position.y = 4.6;
    } else if (shot === 'end') {
      state.score = 4860;
      state.corn = 57;
      state.feathers = 8;
      state.nearMiss = 7;
      state.totalDistance = 1240;
      state.gobbles = 6;
      state.furies = 2;
      state.pincersEscaped = 1;
      state.stagesBeatBell = 2;
      state.bestStage = 1;
      state.stageReports = [
        { index: 0, metres: 400, feathers: 3, nearMiss: 2, hits: 0, hides: 1, beatBell: true },
        { index: 1, metres: 400, feathers: 3, nearMiss: 3, hits: 0, hides: 2, beatBell: true },
        { index: 2, metres: 400, feathers: 2, nearMiss: 2, hits: 1, hides: 0, beatBell: false },
      ];
      state.scoreParts = { distance: 1240, corn: 1420, feathers: 1200, nearMiss: 175, bell: 1000 };
      state.mode = 'escaped';
      GobbleHud.hideIntro();
      GobbleHud.showEnd(true, 'Pip slipped through the gate into the moonlit hills', state);
    }
  }

  // --- Autopilot: plays through the real input path. ----------------------
  const held = {};
  function press(code) {
    if (held[code]) return;
    held[code] = true;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code }));
  }
  function release(code) {
    if (!held[code]) return;
    held[code] = false;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: code }));
  }
  function releaseAll() {
    ['ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft'].forEach(release);
  }

  function freeLane(state, ahead) {
    const player = state.player;
    for (let l = 0; l < 3; l++) {
      if (l === player.lane) continue;
      const blocked = state.stage.hazards.some(function (h) {
        return !h.hit && !h.passed && h.lane === l && player.z - h.z < ahead && player.z - h.z > -2;
      });
      const netted = state.stage.nets.some(function (n) {
        return n.lane === l && player.z - n.z < ahead && player.z - n.z > -2;
      });
      if (!blocked && !netted) return l;
    }
    return -1;
  }

  function steerTo(state, lane) {
    if (lane < 0 || lane === state.player.lane) return;
    if (lane < state.player.lane) press('ArrowLeft'); else press('ArrowRight');
    setTimeout(function () { release('ArrowLeft'); release('ArrowRight'); }, 90);
  }

  function autopilot(state, dt) {
    const player = state.player;
    if (state.mode === 'title' || state.mode === 'intro') { press('Enter'); setTimeout(function () { release('Enter'); }, 50); return; }
    if (state.mode === 'shop') {
      // Spend the corn: repellent and boots first, then the new iron
      // wattle and storm feathers for the weather ahead. Then run on.
      const buy = [
        ['repellent', 45, 'Digit5'], ['boots', 30, 'Digit1'],
        ['wattle', 35, 'Digit6'], ['storm', 40, 'Digit7'],
        ['magnet', 35, 'Digit3'], ['shoe', 50, 'Digit8'],
        ['cushion', 25, 'Digit2'], ['wax', 40, 'Digit4'],
      ];
      for (let i = 0; i < buy.length; i++) {
        const b = buy[i];
        if (state.corn >= b[1] && state.upgrades[b[0]] === 0) {
          press(b[2]); setTimeout(function () { release(b[2]); }, 80); return;
        }
      }
      press('Enter'); setTimeout(function () { release('Enter'); }, 50); return;
    }
    if (state.mode === 'caught' || state.mode === 'escaped' || state.mode === 'caught-slow') return;
    if (state.mode !== 'play') return;

    // Fury when the meter is full and the farmer is breathing down Pip.
    if (state.fury >= 100 && state.chaser.gap < 12) {
      press('KeyG'); setTimeout(function () { release('KeyG'); }, 80);
    }

    const ahead = 16;
    const hazards = state.stage.hazards.filter(function (h) {
      return !h.hit && !h.passed && h.z < player.z + 1 && h.z > player.z - ahead;
    });
    // Biscuit counts as a hazard too when he is ahead in Pip's lane.
    const dog = state.chaser.dog;
    const dogLane = dog.position.x < -1.2 ? 0 : dog.position.x > 1.2 ? 2 : 1;
    const dogDist = player.z - dog.position.z;
    const dogThreat = dogDist > 0 && dogDist < 14 && dogLane === player.lane;
    // A net on the track in Pip's lane is a hazard too.
    const netThreat = state.stage.nets.some(function (n) {
      return n.lane === player.lane && player.z - n.z > 0 && player.z - n.z < 12;
    });
    const inLane = hazards.filter(function (h) { return h.lane === player.lane; });
    const nearest = inLane.length ? inLane[0] : null;

    if (state.chaser.netTelegraph > 0 && state.chaser.netLane === player.lane) {
      // The farmer is throwing at Pip's lane: get out of it now.
      steerTo(state, freeLane(state, 14));
    } else if (dogThreat || netThreat) {
      const lane = freeLane(state, 14);
      if (lane >= 0 && (dogDist < 11 || netThreat)) steerTo(state, lane);
    } else if (nearest) {
      const dist = player.z - nearest.z;
      if (nearest.def.jumpable) {
        if (dist < 7 && player.grounded) { press('Space'); setTimeout(function () { release('Space'); }, 80); }
        else if (dist < 4 && !player.grounded && player.flapsLeft > 0) { press('Space'); setTimeout(function () { release('Space'); }, 80); }
      } else {
        if (dist < 11) steerTo(state, freeLane(state, 14));
      }
    } else {
      // No danger: drift toward the nearest corn line.
      const corn = state.stage.corn.filter(function (c) {
        return !c.taken && c.z < player.z && c.z > player.z - 22;
      });
      if (corn.length) {
        const lane = corn[0].lane;
        if (lane < player.lane) press('ArrowLeft');
        else if (lane > player.lane) press('ArrowRight');
        setTimeout(function () { release('ArrowLeft'); release('ArrowRight'); }, 90);
      }
    }

    // A gust is coming: counter-steer into it before it lands.
    if (state.gustWarning > 0) {
      if (state.gustDir < 0) press('ArrowRight'); else press('ArrowLeft');
      setTimeout(function () { release('ArrowLeft'); release('ArrowRight'); }, 120);
    }

    // Sprint on open ground with stamina to spare.
    if (!nearest && player.stamina > 60) press('ShiftLeft'); else release('ShiftLeft');

    // Gobble when the farmer gets close: it buys three metres.
    if (state.chaser.gap < 8) {
      const btn = document.getElementById('gobble-btn');
      if (btn) btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    }
  }

  function finishAuto(state, reason) {
    releaseAll();
    const result = {
      ok: true,
      reason: reason,
      mode: state.mode,
      stage: state.stageIndex,
      score: Math.floor(state.score),
      distance: Math.floor(state.totalDistance),
      corn: state.corn,
      feathers: state.feathers,
      hearts: state.hearts,
      nearMiss: state.nearMiss,
      feats: Object.keys(state.feats).length,
      furies: state.furies,
      pincers: state.pincersEscaped,
      time: Math.round(state.now),
    };
    const out = document.getElementById('testout');
    if (out) out.textContent = 'AUTO-RESULT ' + JSON.stringify(result);
    document.title = 'AUTO-DONE';
    state.autoDone = true;
  }

  function apply(state) {
    const p = params();
    const shot = p.get('shot');
    const seed = parseInt(p.get('seed') || '1', 10);
    state.seed = seed;
    state.shotName = shot;
    state.fast = Math.max(1, Math.min(8, parseFloat(p.get('fast') || '1') || 1));
    if (p.get('auto') === '1') {
      state.auto = true;
      return { auto: true, shot: null };
    }
    if (shot) {
      stage(state, shot);
      return { auto: false, shot: shot };
    }
    return { auto: false, shot: null };
  }

  return {
    apply: apply,
    autopilot: autopilot,
    finishAuto: finishAuto,
    releaseAll: releaseAll,
  };
})();

window.GobbleShots = GobbleShots;
