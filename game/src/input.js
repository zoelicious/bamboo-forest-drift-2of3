// Bamboo Forest Drift — keyboard input.
// Arrows or WASD to drive, Space to drift, Enter to start, R to
// restart, P to pause, M to mute. Edge presses are consumed once so a
// held key never double-triggers a menu action.

export function createInput() {
  const input = {
    up: false, down: false, left: false, right: false, drift: false,
    _pressed: new Set(),
    _anyKey: false,
  };
  const downMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
  };
  const actionMap = {
    Enter: 'enter', NumpadEnter: 'enter',
    KeyR: 'restart', KeyP: 'pause', KeyM: 'mute',
  };
  function onDown(e) {
    if (e.repeat) return;
    input._anyKey = true;
    const held = downMap[e.code];
    if (held) { input[held] = true; e.preventDefault(); }
    const action = actionMap[e.code];
    if (action) { input._pressed.add(action); e.preventDefault(); }
  }
  function onUp(e) {
    const held = downMap[e.code];
    if (held) input[held] = false;
  }
  function onBlur() {
    input.up = input.down = input.left = input.right = input.drift = false;
  }
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  input.detach = () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', onBlur);
  };
  return input;
}

// True once for the keypress, then cleared until the next press.
export function pressed(input, action) {
  if (input._pressed.has(action)) {
    input._pressed.delete(action);
    return true;
  }
  return false;
}

export function anyKey(input) {
  const v = input._anyKey;
  input._anyKey = false;
  return v;
}

// The control line the HUD prints, so the keys are always on screen.
export const CONTROL_HINT = '↑/W gas · ↓/S brake · ←/→ steer · SPACE drift · ENTER start · R restart · P pause · M mute';
