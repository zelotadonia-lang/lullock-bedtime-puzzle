// The closing breathing cue: one slow circle that grows as the player breathes in
// and shrinks as they breathe out. Three breaths, then the session is done. The
// cue is paced in seconds, never in frames, so it feels the same on any machine.
import { BREATH } from './config.js';

export function createBreathing() {
  return {
    /** Seconds since the cue began. */
    time: 0,
    /** Breaths finished so far. */
    done: 0,
    get cycle() {
      return BREATH.inhale + BREATH.exhale;
    },
    /** 0 at the start of a breath, 1 at its end. */
    get progress() {
      return (this.time % this.cycle) / this.cycle;
    },
    /** True while the circle is growing (breathing in). */
    get inhaling() {
      return (this.time % this.cycle) < BREATH.inhale;
    },
    /** The circle's size, 0 (smallest) to 1 (fullest), eased so it never snaps. */
    get size() {
      const inCycle = this.time % this.cycle;
      if (inCycle < BREATH.inhale) {
        const t = inCycle / BREATH.inhale;
        return 0.35 + 0.65 * (1 - Math.pow(1 - t, 2));
      }
      const t = (inCycle - BREATH.inhale) / BREATH.exhale;
      return 1 - 0.65 * (t * t);
    },
    get label() {
      return this.inhaling ? 'Breathe in…' : 'Breathe out…';
    },
    get finished() {
      return this.done >= BREATH.count;
    },
  };
}

/** Advance the cue by `dt` seconds. */
export function stepBreathing(breathing, dt) {
  const before = Math.floor(breathing.time / breathing.cycle);
  breathing.time += dt;
  const after = Math.floor(breathing.time / breathing.cycle);
  breathing.done += after - before;
}
