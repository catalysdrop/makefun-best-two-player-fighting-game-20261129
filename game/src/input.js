// Keyboard + mouse input. Tracks held keys and edge-triggered presses,
// and the mouse position / clicks for the menu buttons.

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 };

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    // Keep arrows / space from scrolling the page while fighting.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.clicked = true;
    mouse.clickedX = mouse.x;
    mouse.clickedY = mouse.y;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  return {
    held,
    pressed,
    mouse,
    /** Attach mouse listeners to the canvas once it exists. */
    attachCanvas(canvas) {
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
    },
    isHeld(code) {
      return held.has(code);
    },
    /** True only on the frame the key went down; consumed at end of frame. */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** True only on the frame the mouse went down; consumed at end of frame. */
    mouseClicked() {
      return mouse.clicked;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}

/**
 * Read one player's pad from the raw input: -1/0/1 move, jump/block held,
 * and edge-triggered punch/kick/special presses.
 */
export function readPad(input, controls) {
  const left = input.isHeld(controls.left) ? -1 : 0;
  const right = input.isHeld(controls.right) ? 1 : 0;
  return {
    move: left + right,
    jump: input.wasPressed(controls.jump),
    block: input.isHeld(controls.block),
    punch: input.wasPressed(controls.punch),
    kick: input.wasPressed(controls.kick),
    special: input.wasPressed(controls.special),
  };
}
