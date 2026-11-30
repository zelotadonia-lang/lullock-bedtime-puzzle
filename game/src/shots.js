// The screenshot scenes behind ?shot=start|play|late|end. Each one plays the real
// rules forward from a fresh dial for a fixed number of steps, steered by a simple
// autopilot that turns the selected ring toward the moon's rest at the keyboard's
// slow speed, so the frame is what a short session really looks like and the same
// seed always gives the same frame. The four shots walk the night arc: bright
// title with the moon at its first rest, one meeting with the moon at its second
// rest, two meetings with the moon at its third rest, breathing after the moon sets.
import { STEP } from './config.js';
import { angleDifference, createDial, turnDialByKeys } from './dial.js';
import { createDimming, dimTowardSettled, stepDimming } from './dimming.js';
import { createMoon, startGlide, startSetting, stationAngle, stepMoon } from './moon.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds of autopilot turning for a play scene: enough to meet the moon three times. */
const PLAY_SECONDS = 60;
/** Seconds of breathing shown in the end scene: mid-inhale of the first breath. */
const END_BREATH_SECONDS = 2;

/** Turn the selected ring toward the moon's rest for one step; meet and move on. */
function autopilotStep(dial, moon, dimming) {
  const ring = dial.rings[dial.selected];
  if (!ring) return;
  const target = stationAngle(moon);
  const direction = angleDifference(target, ring.angle) >= 0 ? 1 : -1;
  const settled = turnDialByKeys(dial, direction, STEP, target, moon.resting);
  if (settled) {
    dimTowardSettled(dimming, dial.settledCount);
    if (dial.settledCount < 3) startGlide(moon);
    else startSetting(moon);
  }
  stepDimming(dimming, STEP);
  stepMoon(moon, STEP);
}

/**
 * Set `state` to the named scene (start, play, late or end; any other name is
 * start) and return the screen to draw over it. Play stops after one meeting,
 * late after two, end after all three, at the breathing cue — each time with
 * the moon resting at its next station (or set, for end), so the frame is calm.
 */
export function stageShot(name, state) {
  state.dial = createDial();
  state.moon = createMoon();
  state.dimming = createDimming();
  if (name !== 'play' && name !== 'late' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  const stopAt = name === 'play' ? 1 : name === 'late' ? 2 : 3;
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    if (state.dial.settledCount >= stopAt) break;
    if (state.dial.allSettled) break;
    autopilotStep(state.dial, state.moon, state.dimming);
  }
  if (name === 'end') {
    // Let the moon finish setting before the frame is taken.
    for (let index = 0; index < 8 / STEP; index += 1) {
      if (state.moon.set) break;
      stepMoon(state.moon, STEP);
      stepDimming(state.dimming, STEP);
    }
    state.breathing.time = END_BREATH_SECONDS;
    return { screen: SCREEN_BREATHING };
  }
  // Let the moon finish gliding to its next rest, and the light finish travelling.
  for (let index = 0; index < 6 / STEP; index += 1) {
    if (state.moon.resting) break;
    stepMoon(state.moon, STEP);
    stepDimming(state.dimming, STEP);
  }
  for (let settle = 0; settle < 4 / STEP; settle += 1) stepDimming(state.dimming, STEP);
  return { screen: SCREEN_PLAY };
}
