// Input: pointer drags and keys, nothing else. Dragging a ring turns it slowly;
// the ring always lags the hand, so no flick is ever fast. Keys 1-3 pick a ring,
// arrows turn it, Space starts, M mutes. Every action the game reads is listed
// here as a bit, taken once per frame by the loop.
import { DIAL } from './config.js';
import { pickRing } from './dial.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;
export const ACTION_LEFT = 4;
export const ACTION_RIGHT = 8;

export function createInput(canvas, renderer, state) {
  let actions = 0;
  let dragging = false;
  let lastPointerAngle = 0;
  let keyDirection = 0;

  function pointerAngle(event) {
    const point = renderer.toField(event.clientX, event.clientY);
    return Math.atan2(point.x - DIAL.x, -(point.y - DIAL.y));
  }

  function fieldPoint(event) {
    return renderer.toField(event.clientX, event.clientY);
  }

  function inside(rect, point) {
    return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = fieldPoint(event);
    state.clickPoint = point;
    // Buttons first: the start/replay button and the mute toggle.
    if (state.onButton && state.onButton(point)) {
      actions |= ACTION_CONFIRM;
      return;
    }
    if (state.onMute && state.onMute(point)) {
      actions |= ACTION_MUTE;
      return;
    }
    const picked = pickRing(state.dial, point.x, point.y, DIAL.x, DIAL.y);
    if (picked !== -1) {
      state.dial.selected = picked;
      dragging = true;
      lastPointerAngle = pointerAngle(event);
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    state.dragTarget = angle;
    lastPointerAngle = angle;
  });

  function endDrag() {
    dragging = false;
    state.dragTarget = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      const index = Number(event.code.slice(-1)) - 1;
      if (!state.dial.rings[index].settled) state.dial.selected = index;
    } else if (event.code === 'ArrowLeft') {
      actions |= ACTION_LEFT;
      keyDirection = -1;
      event.preventDefault();
    } else if (event.code === 'ArrowRight') {
      actions |= ACTION_RIGHT;
      keyDirection = 1;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' && keyDirection === -1) keyDirection = 0;
    if (event.code === 'ArrowRight' && keyDirection === 1) keyDirection = 0;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    keyDirection() {
      return keyDirection;
    },
    isDragging() {
      return dragging;
    },
  };
}
