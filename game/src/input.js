// input.js — keyboard and mouse: hold SPACE / mouse to pull the string,
// A/D or arrows to turn, W/S or mouse height for pitch, R restart, M mute.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseHeld: false,
    mousePitch: 0,
    mouseSeen: false,
    startRequested: false,
    restartRequested: false,
    muteRequested: false,
  };

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) event.preventDefault();
    if (code === 'Enter' || code === 'Space') input.startRequested = true;
    if (code === 'KeyR') input.restartRequested = true;
    if (code === 'KeyM') input.muteRequested = true;
    keys.add(code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('mousedown', () => { input.mouseHeld = true; input.startRequested = true; });
  window.addEventListener('mouseup', () => { input.mouseHeld = false; });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const ny = (event.clientY - rect.top) / rect.height; // 0 top .. 1 bottom
    input.mousePitch = Math.max(-1, Math.min(1, (0.5 - ny) * 1.7));
    input.mouseSeen = true;
  });
  canvas.addEventListener('touchstart', (event) => { input.mouseHeld = true; input.startRequested = true; event.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', () => { input.mouseHeld = false; });
  return input;
}

export function readControls(input) {
  const left = input.keys.has('KeyA') || input.keys.has('ArrowLeft');
  const right = input.keys.has('KeyD') || input.keys.has('ArrowRight');
  const up = input.keys.has('KeyW') || input.keys.has('ArrowUp');
  const down = input.keys.has('KeyS') || input.keys.has('ArrowDown');
  let pitch = (up ? 1 : 0) - (down ? 1 : 0);
  if (pitch === 0 && input.mouseSeen) pitch = input.mousePitch * 0.55;
  return {
    turn: (right ? 1 : 0) - (left ? 1 : 0),
    pitch,
    pullString: input.keys.has('Space') || input.mouseHeld,
  };
}
