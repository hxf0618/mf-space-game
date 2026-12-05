// Keyboard and mouse: arrows or WASD to steer and thrust, S to brake, E
// to hold a scan, mouse click to drop a nav beacon the ship can fly to.
// Nothing here knows the rules — it only reports what the player is doing.

/** Fresh input state: no keys down, no beacon, no clicks pending. */
export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    beacon: null, // { x, y } in world coordinates, or null
    clicked: false, // a click this frame, consumed by main.js
    pressed: new Set(), // keys pressed this frame (Enter, R, P, M, E)
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  KeyE: 'scan',
  Space: 'brake',
};

/** Attach listeners to the window and the canvas. Returns the input state. */
export function attachInput(canvas) {
  const input = createInput();
  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      input.keys.add(mapped);
      if (['up', 'down', 'left', 'right'].includes(mapped)) event.preventDefault();
    }
    if (['Enter', 'KeyR', 'KeyP', 'KeyM'].includes(event.code) && !event.repeat) {
      input.pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input.keys.delete(mapped);
  });
  canvas.addEventListener('pointermove', (event) => {
    input.mouse.x = event.clientX;
    input.mouse.y = event.clientY;
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.mouse.x = event.clientX;
    input.mouse.y = event.clientY;
    input.mouse.down = true;
    input.clicked = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouse.down = false;
  });
  return input;
}

/**
 * Read the current drive from the keys: steer -1..1, thrust, brake.
 * The mouse beacon is steering for the autopilot, not for the player.
 */
export function readDrive(input) {
  const steer = (input.keys.has('right') ? 1 : 0) - (input.keys.has('left') ? 1 : 0);
  return {
    steer,
    thrust: input.keys.has('up'),
    brake: input.keys.has('down') || input.keys.has('brake'),
  };
}

/** True while the player is holding the scan key. */
export function scanHeld(input) {
  return input.keys.has('scan');
}

/** Consume this frame's one-shot presses (Enter / R / P / M). */
export function takePressed(input) {
  const pressed = new Set(input.pressed);
  input.pressed.clear();
  return pressed;
}

/** Consume a click, if one happened this frame. */
export function takeClick(input) {
  const clicked = input.clicked;
  input.clicked = false;
  return clicked;
}
