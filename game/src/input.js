// NEON STRIKERS — keyboard and mouse input, one small state object.
// The game reads this each frame; nothing else touches the DOM events.

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  shoot: ['Space'],
  pass: ['ShiftLeft', 'ShiftRight', 'KeyX'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  restart: ['KeyR'],
  mute: ['KeyM'],
  pause: ['KeyP', 'Escape'],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set(); // keys pressed since the last frame was consumed
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function keyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  function isHeld(action) {
    return KEYS[action].some((code) => held.has(code));
  }

  function wasPressed(action) {
    return KEYS[action].some((code) => pressed.has(code));
  }

  // Movement vector from the held keys, normalised to length 1.
  function moveVector() {
    let x = 0;
    let y = 0;
    if (isHeld('left')) x -= 1;
    if (isHeld('right')) x += 1;
    if (isHeld('up')) y -= 1;
    if (isHeld('down')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function endFrame() {
    pressed.clear();
    mouse.clicked = false;
  }

  return { held, mouse, isHeld, wasPressed, moveVector, endFrame };
}
