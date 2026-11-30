// The moon: it rests at three stations around the round window, glides slowly
// from one rest to the next, and sets below the sill after the last meeting.
// It never hurries and never has to be chased: while it glides, no ring can
// meet it; it waits at each rest until a symbol comes to face it.
import { DIAL, MOON } from './config.js';

/** Smoothstep easing: slow at both ends, so the glide never starts or stops with a jolt. */
function smooth(t) {
  return t * t * (3 - 2 * t);
}

/** Ease-in for the setting moon: it gathers a little speed as it sinks. */
function easeIn(t) {
  return t * t;
}

/** The moon's centre on the window for a station angle, in field coordinates. */
export function positionAt(angle) {
  return {
    x: DIAL.x + Math.sin(angle) * MOON.radius,
    y: DIAL.y - Math.cos(angle) * MOON.radius,
  };
}

/** The station angle the moon is resting at, travelling to, or has just left. */
export function stationAngle(moon) {
  return MOON.stations[Math.min(moon.station, MOON.stations.length - 1)];
}

export function createMoon() {
  return {
    /** Index of the station the moon rests at (0, 1 or 2). */
    station: 0,
    /** The moon's current angle around the window, radians from the top. */
    angle: MOON.stations[0],
    /** 'rest' (waiting at a station), 'glide' (travelling), 'setting', 'set'. */
    phase: 'rest',
    /** Progress of the current glide, 0 to 1. */
    glideT: 0,
    /** Angle the glide started from. */
    fromAngle: MOON.stations[0],
    /** Progress of the setting, 0 to 1. */
    setT: 0,
    /** Where the moon sits while it sets, in field coordinates. */
    setFrom: positionAt(MOON.stations[MOON.stations.length - 1]),
    /** True while the moon waits at a station: the only time a ring can meet it. */
    get resting() {
      return this.phase === 'rest';
    },
    /** True once the moon has sunk below the sill. */
    get set() {
      return this.phase === 'set';
    },
  };
}

/** Send the moon gliding to its next rest. Called once per meeting, never twice. */
export function startGlide(moon) {
  if (moon.phase !== 'rest') return;
  moon.station = Math.min(moon.station + 1, MOON.stations.length - 1);
  moon.fromAngle = moon.angle;
  moon.glideT = 0;
  moon.phase = 'glide';
}

/** Send the moon setting below the sill after the last meeting. */
export function startSetting(moon) {
  if (moon.phase === 'set') return;
  moon.setFrom = positionAt(moon.angle);
  moon.setT = 0;
  moon.phase = 'setting';
}

/** Advance the moon by `dt` seconds: glide eased, setting eased in. */
export function stepMoon(moon, dt) {
  if (moon.phase === 'glide') {
    moon.glideT = Math.min(1, moon.glideT + dt / MOON.glideSeconds);
    const target = stationAngle(moon);
    moon.angle = moon.fromAngle + (target - moon.fromAngle) * smooth(moon.glideT);
    if (moon.glideT >= 1) {
      moon.angle = target;
      moon.phase = 'rest';
    }
  } else if (moon.phase === 'setting') {
    moon.setT = Math.min(1, moon.setT + dt / MOON.setSeconds);
    if (moon.setT >= 1) moon.phase = 'set';
  }
}

/**
 * Where to draw the moon now, or null once it has set. While setting it slides
 * straight down from its last rest, eased in, and the window's clip hides it
 * behind the sill.
 */
export function moonPosition(moon) {
  if (moon.phase === 'set') return null;
  if (moon.phase === 'setting') {
    const drop = 170 * easeIn(moon.setT);
    return { x: moon.setFrom.x, y: moon.setFrom.y + drop };
  }
  return positionAt(moon.angle);
}
