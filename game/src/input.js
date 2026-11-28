// Gobble Run 3D v3 — keyboard and mouse input.
// Arrow keys / WASD steer, Space / Up / W jumps and flaps, Down / S ducks
// and hides, Shift sprints, G unleashes Turkey Fury when the meter is
// full, P pauses, M mutes, Enter confirms, 1-8 buy in the shop. Clicking
// the left or right half of the screen steers, and clicking the big
// GOBBLE button scares the farmer back a step. Edge-triggered presses are
// consumed once per frame, so a held key never double-fires.

const GobbleInput = (function () {
  const keys = {};
  const pressed = {};
  let steerClick = 0; // -1 left, +1 right, set by a mouse click
  let gobbleClick = false;

  function isDown(code) { return !!keys[code]; }

  function wasPressed(code) {
    if (pressed[code]) { pressed[code] = false; return true; }
    return false;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys[event.code] = true;
    pressed[event.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(event.code) >= 0) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) { keys[event.code] = false; }

  function onMouseDown(event) {
    const x = event.clientX / window.innerWidth;
    if (x < 0.5) steerClick = -1; else steerClick = 1;
  }

  function takeSteerClick() {
    const value = steerClick;
    steerClick = 0;
    return value;
  }

  function takeGobbleClick() {
    const value = gobbleClick;
    gobbleClick = false;
    return value;
  }

  function arm() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    const gobble = document.getElementById('gobble-btn');
    if (gobble) {
      gobble.addEventListener('mousedown', function (event) {
        event.stopPropagation();
        gobbleClick = true;
      });
    }
  }

  function left() {
    return isDown('ArrowLeft') || isDown('KeyA');
  }

  function right() {
    return isDown('ArrowRight') || isDown('KeyD');
  }

  function jumpPressed() {
    return wasPressed('Space') || wasPressed('ArrowUp') || wasPressed('KeyW');
  }

  function duckHeld() {
    return isDown('ArrowDown') || isDown('KeyS');
  }

  function sprintHeld() {
    return isDown('ShiftLeft') || isDown('ShiftRight');
  }

  function furyPressed() {
    return wasPressed('KeyG');
  }

  function pausePressed() { return wasPressed('KeyP'); }
  function mutePressed() { return wasPressed('KeyM'); }
  function confirmPressed() { return wasPressed('Enter'); }
  function shopKey() {
    for (let i = 1; i <= 8; i++) {
      if (wasPressed('Digit' + i)) return i;
    }
    return 0;
  }

  return {
    arm: arm,
    isDown: isDown,
    wasPressed: wasPressed,
    takeSteerClick: takeSteerClick,
    takeGobbleClick: takeGobbleClick,
    left: left,
    right: right,
    jumpPressed: jumpPressed,
    duckHeld: duckHeld,
    sprintHeld: sprintHeld,
    furyPressed: furyPressed,
    pausePressed: pausePressed,
    mutePressed: mutePressed,
    confirmPressed: confirmPressed,
    shopKey: shopKey,
  };
})();

window.GobbleInput = GobbleInput;
