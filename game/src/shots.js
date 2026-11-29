// The screenshot scenes behind ?shot=start|play|late|end. Each one plays the real
// rules forward from a fresh dial for a fixed number of steps, steered by a simple
// autopilot that turns the selected ring toward the marker at the keyboard's slow
// speed, so the frame is what a short session really looks like and the same seed
// always gives the same frame. The four shots walk the night arc: 23:40 bright
// title, one guest asleep at 23:47, two asleep at 23:54, breathing at midnight.
import { STEP } from './config.js';
import { angleDifference, createDial, settleIfAligned, turnDialByKeys } from './dial.js';
import { createDimming, dimTowardSettled, stepDimming } from './dimming.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds of autopilot turning for a play scene: enough to settle every ring. */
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
 * Set `state` to the named scene (start, play, late or end; any other name is
 * start) and return the screen to draw over it. Play stops after one guest
 * falls asleep, late after two, end after all three, at the breathing cue.
 */
export function stageShot(name, state) {
  state.dial = createDial();
  state.dimming = createDimming();
  if (name !== 'play' && name !== 'late' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  const stopAt = name === 'play' ? 1 : name === 'late' ? 2 : 3;
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    if (state.dial.settledCount >= stopAt) break;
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
