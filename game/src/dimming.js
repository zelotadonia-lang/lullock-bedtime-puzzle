// Dimming: the room's light follows the settled rings, one slow step at a time.
// The level moves toward its target at a fixed slow rate, so light and sound never
// jump. Brightness, lamp glow and music level are all read from the same level.
import { DIM } from './config.js';

function levelAt(level, stops) {
  const whole = Math.floor(level);
  const frac = level - whole;
  const low = stops[Math.min(whole, stops.length - 1)];
  const high = stops[Math.min(whole + 1, stops.length - 1)];
  return low + (high - low) * frac;
}

export function createDimming() {
  return {
    /** Current light level, 0 (full lamplight) to 3 (near dark). Moves slowly. */
    level: 0,
    /** The level the light is travelling toward: the settled ring count. */
    target: 0,
    get brightness() {
      return levelAt(this.level, DIM.brightness);
    },
    get lampGlow() {
      return levelAt(this.level, DIM.lampGlow);
    },
    get musicLevel() {
      return levelAt(this.level, DIM.musicLevel);
    },
  };
}

/** Ease the light toward its target: one step takes DIM.secondsPerStep seconds. */
export function stepDimming(dimming, dt) {
  const rate = 1 / DIM.secondsPerStep;
  if (dimming.level < dimming.target) dimming.level = Math.min(dimming.target, dimming.level + rate * dt);
  else if (dimming.level > dimming.target) dimming.level = Math.max(dimming.target, dimming.level - rate * dt);
}

/** Point the light at the settled count after a ring locks in. */
export function dimTowardSettled(dimming, settledCount) {
  dimming.target = Math.min(DIM.steps, settledCount);
}
