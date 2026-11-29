// Nina's dial: three concentric rings, each carrying one sleep symbol and one
// night guest. A ring turns slowly, by drag or by keys, and settles when its
// symbol reaches the marker at the top. Settling is the whole puzzle: no score,
// no timer, no fail state. A settled ring locks and never turns again.
//
// Each guest's ring behaves its own way (see config.js RINGS):
// - Rani (forward) drifts slowly onward, floating.
// - Bimo (away) drifts back, away from the marker, so the player keeps turning.
// - Sari (pull) tugs the other unsettled rings along as she turns, and when she
//   falls asleep the whole dial goes still: every ring stops drifting.
import { DRAG_FOLLOW, DRAG_SPEED, DRIFT_AWAY, DRIFT_FORWARD, KEY_SPEED, PULL, RINGS, SNAP } from './config.js';

/** Smallest signed angle from `from` to `to`, in (-PI, PI]. */
export function angleDifference(to, from) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff <= -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createDial() {
  const rings = RINGS.map((def) => ({
    name: def.name,
    symbol: def.symbol,
    radius: def.radius,
    width: def.width,
    color: def.color,
    guest: def.guest,
    guestTitle: def.guestTitle,
    mood: def.mood,
    drift: def.drift,
    angle: def.start,
    settled: false,
  }));
  return {
    rings,
    /** Index of the ring the player is turning now (outer ring first). */
    selected: 0,
    /** True once Sari falls asleep: the dial goes still, no ring drifts. */
    quiet: false,
    /** How many rings have settled. */
    get settledCount() {
      return rings.reduce((sum, ring) => sum + (ring.settled ? 1 : 0), 0);
    },
    get allSettled() {
      return rings.every((ring) => ring.settled);
    },
  };
}

/**
 * Turn the selected ring toward `targetAngle` by at most the drag cap this step.
 * Sari's ring pulls the other unsettled rings a little with it.
 * Returns the ring that settled on this call, or null.
 */
export function turnDialToward(dial, targetAngle, dt) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  const wanted = angleDifference(targetAngle, ring.angle);
  const maxStep = DRAG_SPEED * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, wanted * DRAG_FOLLOW));
  ring.angle += step;
  pullOtherRings(dial, ring, step);
  return settleIfAligned(dial, ring);
}

/** Turn the selected ring by keys, in `direction` (-1 or 1). Returns the ring that settled, or null. */
export function turnDialByKeys(dial, direction, dt) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  const step = direction * KEY_SPEED * dt;
  ring.angle += step;
  pullOtherRings(dial, ring, step);
  return settleIfAligned(dial, ring);
}

/**
 * Sari's pull: when her ring turns, the other unsettled rings follow a little.
 * Settled rings never move. Other guests pull nothing.
 */
function pullOtherRings(dial, ring, step) {
  if (ring.drift !== 'pull') return;
  for (const other of dial.rings) {
    if (other !== ring && !other.settled) other.angle += step * PULL;
  }
}

/** Snap a ring to the marker and lock it when its symbol is close enough. */
export function settleIfAligned(dial, ring) {
  if (ring.settled) return null;
  if (Math.abs(angleDifference(0, ring.angle)) <= SNAP) {
    ring.angle = 0;
    ring.settled = true;
    // Sari falling asleep locks the room: every ring stops drifting.
    if (ring.drift === 'pull') dial.quiet = true;
    // Hand the next unturned ring to the player without them asking.
    const next = dial.rings.findIndex((candidate) => !candidate.settled);
    dial.selected = next === -1 ? dial.selected : next;
    return ring;
  }
  return null;
}

/** Pick a ring by its distance from the dial centre: the nearest ring's band wins. */
export function pickRing(dial, x, y, centreX, centreY) {
  const distance = Math.hypot(x - centreX, y - centreY);
  let best = -1;
  let bestGap = Infinity;
  for (let index = 0; index < dial.rings.length; index += 1) {
    const ring = dial.rings[index];
    if (ring.settled) continue;
    const gap = Math.abs(distance - ring.radius);
    if (gap < ring.width / 2 + 14 && gap < bestGap) {
      best = index;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * Each guest's idle drift: Rani's ring floats slowly onward, Bimo's slips back
 * away from the marker, Sari's holds still. Once Sari is asleep the dial is
 * quiet and nothing drifts. Slow on purpose, and never a jump.
 */
export function driftDial(dial, dt, time) {
  if (dial.quiet) return;
  for (const ring of dial.rings) {
    if (ring.settled) continue;
    if (ring.drift === 'forward') ring.angle += DRIFT_FORWARD * dt;
    else if (ring.drift === 'away') ring.angle += Math.sign(ring.angle) * DRIFT_AWAY * dt;
  }
}
