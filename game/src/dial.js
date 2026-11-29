// Nina's dial: three concentric rings, each carrying one sleep symbol. A ring turns
// slowly, by drag or by keys, and settles when its symbol reaches the marker at the
// top. Settling is the whole puzzle: no score, no timer, no fail state. A settled
// ring locks and never turns again.
import { DRAG_FOLLOW, DRAG_SPEED, KEY_SPEED, RINGS, SNAP } from './config.js';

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
    angle: def.start,
    settled: false,
    // A slow idle drift while its ring is unturned: the dial is alive, never still.
    drift: 0,
  }));
  return {
    rings,
    /** Index of the ring the player is turning now (outer ring first). */
    selected: 0,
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
 * Returns the ring that settled on this call, or null.
 */
export function turnDialToward(dial, targetAngle, dt) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  const wanted = angleDifference(targetAngle, ring.angle);
  const maxStep = DRAG_SPEED * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, wanted * DRAG_FOLLOW));
  ring.angle += step;
  return settleIfAligned(dial, ring);
}

/** Turn the selected ring by keys, in `direction` (-1 or 1). Returns the ring that settled, or null. */
export function turnDialByKeys(dial, direction, dt) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  ring.angle += direction * KEY_SPEED * dt;
  return settleIfAligned(dial, ring);
}

/** Snap a ring to the marker and lock it when its symbol is close enough. */
export function settleIfAligned(dial, ring) {
  if (ring.settled) return null;
  if (Math.abs(angleDifference(0, ring.angle)) <= SNAP) {
    ring.angle = 0;
    ring.settled = true;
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

/** Idle drift: unturned rings breathe almost imperceptibly, so the dial never looks dead. */
export function driftDial(dial, dt, time) {
  for (const ring of dial.rings) {
    if (ring.settled) continue;
    ring.angle += Math.sin(time * 0.11 + ring.radius) * 0.00012 * dt * 60;
  }
}
