// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh dial for a fixed number of steps, steered by a simple
// autopilot that turns the selected ring toward the marker at the keyboard's slow
// speed, so the frame is what a short session really looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { angleDifference, createDial, settleIfAligned, turnDialByKeys } from './dial.js';
import { createDimming, dimTowardSettled, stepDimming } from './dimming.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds of autopilot turning for the play scene: two rings settle, one stays open. */
const PLAY_SECONDS = 40;
/** Seconds of breathing shown in the end scene: mid-inhale of the first breath. */
const END_BREATH_SECONDS = 2;

/** Turn the selected ring toward the marker for one step; settle and move on. */
function autopilotStep(dial, dimming) {
  const ring = dial.rings[dial.selected];
  if (!ring) return;
  const direction = angleDifference(0, ring.angle) >= 0 ? 1 : -1;
  const settled = turnDialByKeys(dial, direction, STEP);
  if (settled) dimTowardSettled(dimming, dial.settledCount);
  stepDimming(dimming, STEP);
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, state) {
  state.dial = createDial();
  state.dimming = createDimming();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  const seconds = name === 'end' ? PLAY_SECONDS + 30 : PLAY_SECONDS;
  for (let index = 0; index < seconds / STEP; index += 1) {
    // The play scene stops mid-session: two rings settled, one still open.
    if (name === 'play' && state.dial.settledCount >= 2) break;
    if (state.dial.allSettled) break;
    autopilotStep(state.dial, state.dimming);
  }
  // Let the light finish travelling before the frame is taken.
  for (let settle = 0; settle < 4 / STEP; settle += 1) stepDimming(state.dimming, STEP);
  if (name === 'end') {
    state.breathing.time = END_BREATH_SECONDS;
    return { screen: SCREEN_BREATHING };
  }
  return { screen: SCREEN_PLAY };
}
