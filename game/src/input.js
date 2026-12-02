// Window-level input keeps controls responsive while the pointer is over UI.
export function createInput(canvas) {
  const state = { keys: new Set(), pressed: new Set(), mouseX: 640, mouseY: 360, firing: false, lookX: 0, lookY: 0, active: false };
  const down = event => {
    const key = event.key.toLowerCase();
    if (['w','a','s','d',' ','shift','e','r','1','2','3','p','escape','m'].includes(key)) event.preventDefault();
    if (!state.keys.has(key)) state.pressed.add(key);
    state.keys.add(key);
  };
  const up = event => state.keys.delete(event.key.toLowerCase());
  const move = event => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = event.clientX - rect.left;
    state.mouseY = event.clientY - rect.top;
    if (document.pointerLockElement === canvas) { state.lookX += event.movementX; state.lookY += event.movementY; }
  };
  const release = event => { if (!event || event.button === 0) state.firing = false; };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', release);
  window.addEventListener('blur', () => { state.keys.clear(); state.pressed.clear(); state.firing = false; });
  canvas.addEventListener('mousedown', event => { if (event.button === 0 && state.active) state.firing = true; });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('wheel', event => {
    if (!state.active) return;
    event.preventDefault();
    state.pressed.add(event.deltaY > 0 ? 'wheelDown' : 'wheelUp');
  }, { passive: false });
  state.releasePointer = () => { state.firing = false; state.keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); };
  state.endFrame = () => { state.pressed.clear(); state.lookX = 0; state.lookY = 0; };
  return state;
}
