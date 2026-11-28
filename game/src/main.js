// Gobble Run 3D v3 — boot and the main loop.
// Creates the game, wires input and the HUD, stages screenshots or the
// autopilot when the URL asks for them, and runs the frame loop. When a
// shot is staged the world is frozen in its moment; the turkey still runs
// in place so the frame reads alive.
// v3: the loop dilates time. Each frame measures real time, multiplies
// it by the camera's time scale (1.0 normally, 0.25 on the catch), and
// hands the game the dilated step — so slow motion slows the world, not
// the clock. Page errors are caught into #testout so a headless
// play-test can prove the page ran clean.

const GobbleMain = (function () {
  let state = null;
  let last = 0;

  function resize() {
    if (!state) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    state.renderer.setSize(w, h, false);
    state.camera.aspect = w / h;
    state.camera.updateProjectionMatrix();
  }

  function noteError(message) {
    const out = document.getElementById('testout');
    if (out) out.textContent = 'PAGE-ERROR ' + message;
    document.title = 'PAGE-ERROR';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // A frame delta is never negative: the first callback's timestamp
    // can predate boot's performance.now(), and a negative step would
    // drive the game clock below zero (which once read as Turkey Fury).
    const rawDt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016));
    last = now;
    state.rawDt = rawDt;
    // Time dilation: the catch slows the world to a quarter speed.
    // ?fast=N (test hook) multiplies the step for headless play-tests,
    // where software rendering runs far below real time.
    const dt = rawDt * state.cam.timeScale * (state.fast || 1);
    if (state.frozen) {
      // A staged screenshot: idle animation only, no gameplay.
      state.now += dt;
      state.wallNow += rawDt;
      const player = state.player;
      player.runPhase += dt * 11;
      const wings = player.model.userData.wings;
      wings[0].rotation.z = 0.5 + Math.sin(player.runPhase) * 0.35;
      wings[1].rotation.z = -0.5 - Math.sin(player.runPhase) * 0.35;
      const legs = player.model.userData.legs;
      legs[0].rotation.x = Math.sin(player.runPhase) * 0.7;
      legs[1].rotation.x = -Math.sin(player.runPhase) * 0.7;
      if (state.mode === 'title') {
        GobbleGame.update(state, dt, GobbleInput);
      } else {
        // The model is posed from the staged logical state: the game
        // loop does not run in a frozen shot, so nothing else moves it.
        player.model.position.set(player.x, player.y, player.z);
        player.model.rotation.y = 0;
        if (player.ducking) player.model.scale.set(1, 0.85, 1);
        else player.model.scale.set(1, 1, 1);
        // The dog keeps its staged pose for the play and kitchen shots
        // (a lunge in the cornfield, a patrol ahead in the final chase);
        // other shots park it ahead of the player as a witness.
        if (state.shotName !== 'cornfield' && state.shotName !== 'play' && state.shotName !== 'kitchen') {
          state.chaser.dog.position.set(player.x + 2.2, 0, player.z - 18);
          state.chaser.dog.rotation.y = -0.4;
        }
        state.camera.position.set(player.x * 0.55, 5.2 + player.y * 0.35, player.z + 8.5);
        state.camera.lookAt(player.x * 0.7, 0.8, player.z - 14);
        state.chaser.farmer.position.set(player.x * 0.55 + 1.7, 0, player.z + state.chaser.gap);
        state.chaser.lanternLight.position.set(player.x * 0.55 + 1.1, 1.8, player.z + state.chaser.gap - 0.2);
        if (state.stage && state.stage.moon) state.stage.moon.position.set(player.x - 26, 14, player.z - 120);
        if (state.stage && state.stage.stars) state.stage.stars.position.set(0, 0, player.z - 60);
        GobbleHud.render(state);
      }
      state.renderer.render(state.scene, state.camera);
      return;
    }
    if (state.auto) {
      GobbleShots.autopilot(state, dt);
      GobbleGame.update(state, dt, GobbleInput);
      state.renderer.render(state.scene, state.camera);
      if (!state.autoDone) {
        if (state.mode === 'escaped' && state.endless === false) {
          GobbleShots.finishAuto(state, 'escaped stage 3');
        } else if (state.mode === 'caught') {
          GobbleShots.finishAuto(state, 'caught: ' + state.overReason);
        } else if (state.totalDistance > 1350) {
          GobbleShots.finishAuto(state, 'endless past 1350m');
        } else if (state.now > 300) {
          GobbleShots.finishAuto(state, 'timeout at 300s, mode=' + state.mode);
        }
      }
      return;
    }
    GobbleGame.update(state, dt, GobbleInput);
    state.renderer.render(state.scene, state.camera);
  }

  function boot() {
    window.addEventListener('error', function (event) {
      noteError(event.message + ' @ ' + (event.filename || '') + ':' + (event.lineno || ''));
    });
    const canvas = document.getElementById('game-canvas');
    state = GobbleGame.create(canvas);
    window.__gobble = state;
    GobbleInput.arm();
    const staged = GobbleShots.apply(state);
    resize();
    window.addEventListener('resize', resize);
    if (!staged.shot || staged.shot === 'title') {
      document.getElementById('title-screen').style.display = 'block';
    }
    last = performance.now();
    requestAnimationFrame(frame);
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { boot: boot };
})();

window.GobbleMain = GobbleMain;
