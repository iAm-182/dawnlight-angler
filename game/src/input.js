// Keyboard and mouse for Dawnlight Angler: one held-button abstraction (mouse or Space)
// drives charging, hooking and reeling; shop keys are reported as one-shot presses.

export function createInput(canvas) {
  const input = {
    held: false,
    pressed: false, // true for the single frame a press begins
    reeling: false,
    keys: new Set(),
    keyPressed: new Set(),
    pointerX: 0,
    pointerY: 0,
  };
  const press = () => {
    if (!input.held) input.pressed = true;
    input.held = true;
    input.reeling = true;
  };
  const release = () => {
    input.held = false;
    input.reeling = false;
  };
  canvas.addEventListener('pointerdown', (event) => {
    input.pointerX = event.offsetX;
    input.pointerY = event.offsetY;
    press();
  });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('pointermove', (event) => {
    input.pointerX = event.offsetX;
    input.pointerY = event.offsetY;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    input.keyPressed.add(event.code);
    if (event.code === 'Space') { press(); event.preventDefault(); }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    if (event.code === 'Space') release();
  });
  window.addEventListener('blur', release);
  return input;
}

export function endFrame(input) {
  input.pressed = false;
  input.keyPressed.clear();
}
