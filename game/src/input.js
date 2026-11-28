// Hands on the dial: drag a ring with the mouse, or turn the chosen ring with the arrow keys.
// One action per frame, and the game reads it, so nothing here touches the world.
import { DIAL, FIELD, RING } from './config.js';
import { SOUND_MARK } from './render.js';

/** Raised by a press that confirms the screen the game is on. */
export const ACTION_CONFIRM = 1;
/** Raised by M, or a click on the sound mark. */
export const ACTION_MUTE = 2;
/** Raised by R, or a click once the night has closed. */
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  let selected = 0;
  let dragging = false;
  let pointerAngle = null;
  let keyDirection = 0;
  let actions = 0;
  const keys = new Set();

  // The canvas is letterboxed into the window; map a pointer back into the 1280x720 field.
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const x = (clientX - rect.left - (rect.width - FIELD.width * scale) / 2) / scale;
    const y = (clientY - rect.top - (rect.height - FIELD.height * scale) / 2) / scale;
    return { x, y };
  }

  function ringAt(point) {
    const dx = point.x - DIAL.x;
    const dy = point.y - DIAL.y;
    const distance = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    for (let ring = 0; ring < DIAL.rings.length; ring += 1) {
      const gap = Math.abs(distance - DIAL.rings[ring]);
      if (gap < RING.grabBand && gap < bestGap) {
        bestGap = gap;
        best = ring;
      }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    if (point.x >= SOUND_MARK.x && point.x <= SOUND_MARK.x + SOUND_MARK.width
      && point.y >= SOUND_MARK.y && point.y <= SOUND_MARK.y + SOUND_MARK.height) {
      actions |= ACTION_MUTE;
      return;
    }
    const ring = ringAt(point);
    if (ring >= 0) {
      selected = ring;
      dragging = true;
      pointerAngle = Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
    } else {
      actions |= ACTION_CONFIRM;
    }
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = toLogical(event.clientX, event.clientY);
    pointerAngle = Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
  });

  canvas.addEventListener('pointerup', () => {
    dragging = false;
    pointerAngle = null;
  });

  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    pointerAngle = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'ArrowLeft') keyDirection = -1;
    else if (event.code === 'ArrowRight') keyDirection = 1;
    else if (event.code === 'Digit1') selected = 0;
    else if (event.code === 'Digit2') selected = 1;
    else if (event.code === 'Digit3') selected = 2;
    else if (event.code === 'Tab') {
      selected = (selected + 1) % DIAL.rings.length;
      event.preventDefault();
    } else if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'ArrowLeft' && keyDirection === -1) keyDirection = keys.has('ArrowRight') ? 1 : 0;
    if (event.code === 'ArrowRight' && keyDirection === 1) keyDirection = keys.has('ArrowLeft') ? -1 : 0;
  });

  /** The steering for this frame: a pointer angle while dragging, else the held arrow key. */
  function turn() {
    if (dragging && pointerAngle !== null) return { pointerAngle };
    if (keyDirection !== 0) return { keyDirection };
    return null;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return {
    get selected() {
      return selected;
    },
    get dragging() {
      return dragging;
    },
    turn,
    takeActions,
  };
}
