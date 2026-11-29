// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Palette: a quiet apartment at 23:40. Bright end is lamplight-warm; the dark end is
// moonlight-blue, never black, so text stays readable as the room dims.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Centre of Nina's dial, and the three rings from outside in. */
export const DIAL = { x: 700, y: 400 };

export const RINGS = [
  { name: 'Bulan', symbol: 'moon', radius: 140, width: 46, start: -2.1, color: '#e8d9a0' },
  { name: 'Bintang', symbol: 'star', radius: 96, width: 44, start: 1.9, color: '#c9d6f2' },
  { name: 'Awan', symbol: 'cloud', radius: 52, width: 42, start: 2.6, color: '#b8c4c9' },
];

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
