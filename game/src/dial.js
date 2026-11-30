// Nina's rings: three concentric rings on the round window, each carrying one
// sleep symbol. A ring turns slowly, by drag or by keys, and meets the moon
// when its symbol faces the moon where the moon rests. Meeting is the whole
// puzzle: no score, no timer, no fail state. A ring that has met the moon
// locks and never turns again.
//
// The rings never turn on their own. The moon is the only thing that moves,
// and it waits at each rest: the player is never chased and never chases.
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
  }));
  return {
    rings,
    /** Index of the ring the player is turning now (outer ring first). */
    selected: 0,
    /** How many rings have met the moon. */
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
 * `stationAngle` is the angle the moon rests at; `moonResting` says whether the
 * moon is waiting there now. Returns the ring that met the moon, or null.
 */
export function turnDialToward(dial, targetAngle, dt, stationAngle, moonResting) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  const wanted = angleDifference(targetAngle, ring.angle);
  const maxStep = DRAG_SPEED * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, wanted * DRAG_FOLLOW));
  ring.angle += step;
  return settleIfAligned(dial, ring, stationAngle, moonResting);
}

/**
 * Turn the selected ring by keys, in `direction` (-1 or 1).
 * Returns the ring that met the moon, or null.
 */
export function turnDialByKeys(dial, direction, dt, stationAngle, moonResting) {
  const ring = dial.rings[dial.selected];
  if (!ring || ring.settled) return null;
  ring.angle += direction * KEY_SPEED * dt;
  return settleIfAligned(dial, ring, stationAngle, moonResting);
}

/**
 * Lock a ring in when its symbol faces the moon at the moon's rest. The moon
 * must be resting: a symbol that arrives while the moon is still gliding waits
 * for it, it does not chase it.
 */
export function settleIfAligned(dial, ring, stationAngle, moonResting) {
  if (ring.settled || !moonResting) return null;
  if (Math.abs(angleDifference(stationAngle, ring.angle)) <= SNAP) {
    ring.angle = stationAngle;
    ring.settled = true;
    // Hand the next unturned ring to the player without them asking.
    const next = dial.rings.findIndex((candidate) => !candidate.settled);
    dial.selected = next === -1 ? dial.selected : next;
    return ring;
  }
  return null;
}

/** Pick a ring by its distance from the window centre: the nearest ring's band wins. */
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
