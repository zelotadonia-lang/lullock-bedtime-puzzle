// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Palette: a quiet apartment at 23:40. Bright end is lamplight-warm; the dark end is
// moonlight-blue, never black, so text stays readable as the room dims.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Centre of Nina's dial, and the three rings from outside in. */
export const DIAL = { x: 700, y: 400 };

/**
 * The three night guests, one per ring. Each guest is a restless thought with a
 * mood the player can read and a ring that behaves its own way:
 * - Rani si Daftar (the to-do list): her ring drifts slowly forward, floating on.
 * - Bimo si Besok (tomorrow's worry): his ring drifts back, away from the marker.
 * - Sari si Lagu (the earworm): her ring pulls the other two along as it turns,
 *   and when she falls asleep every ring goes still.
 * `drift` names the behaviour; dial.js owns what it does.
 */
export const RINGS = [
  { name: 'Bulan', symbol: 'moon', radius: 140, width: 46, start: -2.1, color: '#e8d9a0',
    guest: 'Rani', guestTitle: 'si Daftar', mood: 'daftarnya belum selesai', drift: 'forward' },
  { name: 'Bintang', symbol: 'star', radius: 96, width: 44, start: 1.9, color: '#c9d6f2',
    guest: 'Bimo', guestTitle: 'si Besok', mood: 'pikirannya berbalik arah', drift: 'away' },
  { name: 'Awan', symbol: 'cloud', radius: 52, width: 42, start: 2.6, color: '#b8c4c9',
    guest: 'Sari', guestTitle: 'si Lagu', mood: 'lagunya menarik cincin lain', drift: 'pull' },
];

/** The wall clock: one step per guest who falls asleep, 23:40 to midnight. */
export const CLOCK = ['23:40', '23:47', '23:54', '00:00'];

/** The sleeper and her room, named on the title screen and in the play text. */
export const SLEEPER = { name: 'Mara', room: 'Kamar 23' };

/** How strongly Sari's ring pulls the other unsettled rings as it turns. */
export const PULL = 0.25;
/** Rani's ring drifts forward this fast, radians per second. */
export const DRIFT_FORWARD = 0.02;
/** Bimo's ring drifts away from the marker this fast, radians per second. */
export const DRIFT_AWAY = 0.035;

/** How close a symbol must be to the top marker to settle, in radians. */
export const SNAP = 0.07;
/** Slowest the player can turn a ring by dragging: radians per second, capped on purpose. */
export const DRAG_SPEED = 0.9;
/** Keyboard turning speed, radians per second: slower than dragging, by design. */
export const KEY_SPEED = 0.45;
/** How much of a drag's angle actually reaches the ring: the ring always lags the hand. */
export const DRAG_FOLLOW = 0.4;

/** Dimming: one settled ring is one step darker. Brightness and lamp glow at each step. */
export const DIM = {
  steps: 3,
  /** Seconds for the light to travel one full dim step: slow, never a jump. */
  secondsPerStep: 3.5,
  brightness: [1, 0.78, 0.58, 0.4],
  lampGlow: [1, 0.72, 0.45, 0.22],
  musicLevel: [1, 0.8, 0.6, 0.42],
};

/** The closing breathing cue: seconds in, seconds out, breaths before the session ends. */
export const BREATH = { inhale: 4, exhale: 6, count: 3 };

export const PALETTE = {
  // Wall and floor at full light; the renderer darkens them with the dim level.
  wallTop: '#2b3350',
  wallBottom: '#1d2338',
  floor: '#241d2e',
  windowSky: '#3a4a72',
  windowFrame: '#4a3f30',
  moon: '#e9e4c8',
  lampLight: '#e8b96a',
  lampShade: '#8a6a3f',
  dialFace: '#232a42',
  dialTrack: '#39415e',
  dialMarker: '#e8b96a',
  boxWood: '#5a4030',
  boxLid: '#6e4f3a',
  text: '#f2ead8',
  muted: '#b9b4a4',
  faint: '#8d887a',
  rain: '#7d90b8',
};

export const FONT_DISPLAY = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
export const FONT_BODY = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Where the game keeps nothing: no score, no best, no persistence. A session just ends. */
export const BEST_KEY = null;
