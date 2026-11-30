// Drawing only: the room's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. The scene is painted at full
// light, then one dark veil is laid over it at the dim level, and the text is drawn
// after the veil so it stays readable as the room darkens. Every symbol is a canvas
// path: no emoji, no icon font, no image file.
//
// The dial is the round window: the night sky, the moon and the rain live inside
// it, clipped to its circle, and Nina's three rings turn on it like its frames.
import { BREATH, DIAL, FIELD, FONT_BODY, FONT_DISPLAY, MOON, PALETTE, RINGS, WINDOW } from './config.js';
import { moonPosition } from './moon.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_DONE = 'done';

/** The start button on the title screen and the replay button on the done screen. */
export const START_BUTTON = { x: 480, y: 654, width: 320, height: 54 };
/** The mute toggle, top right. */
export const MUTE_BUTTON = { x: 1130, y: 16, width: 130, height: 36 };

const LAMP = { x: 1096, y: 300 };
const BOX = { x: 120, y: 560, width: 116, height: 64 };

/** Where the moon rests, in words, one per station: top, low right, low left. */
const STATION_WORDS = ['at the top of the window', 'low on the right', 'low on the left'];

function shade(hex, factor) {
  const value = Number.parseInt(hex.slice(1), 16);
  const r = Math.round(((value >> 16) & 255) * factor);
  const g = Math.round(((value >> 8) & 255) * factor);
  const b = Math.round((value & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  // Stars over the window: fixed seeds, scattered inside the circle.
  const stars = [];
  for (let i = 0; i < 44; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * (WINDOW.radius - 16);
    stars.push({
      x: DIAL.x + Math.cos(angle) * radius,
      y: DIAL.y + Math.sin(angle) * radius,
      size: 1 + random() * 1.6,
      alpha: 0.35 + random() * 0.5,
    });
  }
  // Rain drops over the window: fixed seeds, falling slowly, looping forever.
  const drops = [];
  for (let i = 0; i < 42; i += 1) {
    drops.push({
      x: DIAL.x - WINDOW.radius + 8 + random() * (WINDOW.radius * 2 - 16),
      y: DIAL.y - WINDOW.radius + random() * (WINDOW.radius * 2),
      speed: 26 + random() * 30,
      length: 10 + random() * 14,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawMoon(state) {
    const position = moonPosition(state.moon);
    if (!position) return;
    const halo = context.createRadialGradient(position.x, position.y, 4, position.x, position.y, 64);
    const glow = state.moon.resting ? 0.5 : 0.32;
    halo.addColorStop(0, `rgba(233,228,200,${glow})`);
    halo.addColorStop(1, 'rgba(233,228,200,0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(position.x, position.y, 64, 0, Math.PI * 2);
    context.fill();
    // The moon itself: a pale disc with one quiet shadow, so it reads as a moon
    // and not a lamp.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(position.x, position.y, MOON.size, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(58,74,114,0.35)';
    context.beginPath();
    context.arc(position.x - 5, position.y - 3, 6, 0, Math.PI * 2);
    context.fill();
  }

  function drawMoonSymbol(x, y, radius, color) {
    // A true crescent: one path, two arcs, even-odd fill — no dark disc left behind.
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.arc(x + radius * 0.45, y - radius * 0.2, radius * 0.85, 0, Math.PI * 2);
    context.fill('evenodd');
  }

  function drawStarSymbol(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    const inner = radius * 0.28;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? radius : inner;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  function drawCloudSymbol(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x - radius * 0.5, y + radius * 0.15, radius * 0.5, 0, Math.PI * 2);
    context.arc(x + radius * 0.1, y - radius * 0.25, radius * 0.62, 0, Math.PI * 2);
    context.arc(x + radius * 0.62, y + radius * 0.15, radius * 0.45, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - radius, y + radius * 0.1, radius * 2.1, radius * 0.55);
  }

  function drawSymbol(symbol, x, y, radius, color) {
    if (symbol === 'moon') drawMoonSymbol(x, y, radius, color);
    else if (symbol === 'star') drawStarSymbol(x, y, radius, color);
    else drawCloudSymbol(x, y, radius, color);
  }

  function drawRings(dial) {
    for (let index = 0; index < dial.rings.length; index += 1) {
      const ring = dial.rings[index];
      const selected = dial.selected === index && !ring.settled;
      context.strokeStyle = selected ? shade(ring.color, 1) : PALETTE.dialTrack;
      context.globalAlpha = selected ? 1 : 0.85;
      context.lineWidth = selected ? ring.width - 20 : ring.width - 24;
      context.beginPath();
      context.arc(DIAL.x, DIAL.y, ring.radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
      // The symbol rides the ring; at the moon's rest it faces the moon.
      const sx = DIAL.x + Math.sin(ring.angle) * ring.radius;
      const sy = DIAL.y - Math.cos(ring.angle) * ring.radius;
      context.globalAlpha = ring.settled ? 1 : 0.92;
      drawSymbol(ring.symbol, sx, sy, 17, ring.settled ? '#f6ead0' : ring.color);
      context.globalAlpha = 1;
    }
  }

  function drawRoundWindow(state, time) {
    // Sky, stars, rain and moon, clipped to the window's circle.
    context.save();
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, WINDOW.radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = PALETTE.windowSky;
    context.fillRect(DIAL.x - WINDOW.radius, DIAL.y - WINDOW.radius, WINDOW.radius * 2, WINDOW.radius * 2);
    for (const star of stars) {
      context.globalAlpha = star.alpha;
      context.fillStyle = '#e9e4c8';
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    drawMoon(state);
    // Rain: slow streaks sliding down the glass.
    context.strokeStyle = PALETTE.rain;
    context.globalAlpha = 0.5;
    context.lineWidth = 1.5;
    for (const drop of drops) {
      const y = DIAL.y - WINDOW.radius + ((drop.y - (DIAL.y - WINDOW.radius) + time * drop.speed) % (WINDOW.radius * 2));
      context.beginPath();
      context.moveTo(drop.x, y);
      context.lineTo(drop.x - 3, y + drop.length);
      context.stroke();
    }
    context.globalAlpha = 1;
    context.restore();
    // The rings turn on the window like its frames, above the sky.
    drawRings(state.dial);
    // The window's own frame: wood outside, one thin brass line inside.
    context.strokeStyle = PALETTE.windowFrame;
    context.lineWidth = 12;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, WINDOW.radius + 2, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = '#c9a86a';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, WINDOW.radius - 8, 0, Math.PI * 2);
    context.stroke();
  }

  function drawLamp(lampGlow) {
    if (lampGlow <= 0.02) return;
    const glow = context.createRadialGradient(LAMP.x, LAMP.y, 10, LAMP.x, LAMP.y, 190);
    glow.addColorStop(0, `rgba(232,185,106,${0.5 * lampGlow})`);
    glow.addColorStop(1, 'rgba(232,185,106,0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(LAMP.x, LAMP.y, 190, 0, Math.PI * 2);
    context.fill();
    // The lamp itself: a small standing lamp, shade and stem.
    context.fillStyle = PALETTE.lampShade;
    context.beginPath();
    context.moveTo(LAMP.x - 34, LAMP.y - 26);
    context.lineTo(LAMP.x + 34, LAMP.y - 26);
    context.lineTo(LAMP.x + 22, LAMP.y + 18);
    context.lineTo(LAMP.x - 22, LAMP.y + 18);
    context.closePath();
    context.fill();
    context.fillStyle = '#6e5636';
    context.fillRect(LAMP.x - 3, LAMP.y + 18, 6, 96);
    context.fillRect(LAMP.x - 26, LAMP.y + 114, 52, 6);
  }

  function drawMusicBox() {
    context.fillStyle = PALETTE.boxWood;
    context.fillRect(BOX.x, BOX.y, BOX.width, BOX.height);
    context.fillStyle = PALETTE.boxLid;
    context.fillRect(BOX.x, BOX.y - 12, BOX.width, 14);
    context.strokeStyle = '#c9a86a';
    context.lineWidth = 2;
    context.strokeRect(BOX.x + 8, BOX.y + 10, BOX.width - 16, BOX.height - 20);
    // The crank on its side, still.
    context.beginPath();
    context.moveTo(BOX.x + BOX.width, BOX.y + 32);
    context.lineTo(BOX.x + BOX.width + 18, BOX.y + 32);
    context.lineTo(BOX.x + BOX.width + 18, BOX.y + 18);
    context.stroke();
    text('Nina', BOX.x + BOX.width / 2, BOX.y + BOX.height + 26, 20, PALETTE.muted, 'center', FONT_BODY);
  }

  function drawRingNames(dial) {
    // One column per ring: "Crescent", with "met the moon" in amber once it meets.
    const y = DIAL.y + WINDOW.radius + 30;
    for (let index = 0; index < dial.rings.length; index += 1) {
      const ring = dial.rings[index];
      const x = 390 + index * 270;
      context.fillStyle = ring.settled ? '#f6ead0' : PALETTE.muted;
      context.beginPath();
      context.arc(x - 62, y - 6, 6, 0, Math.PI * 2);
      context.fill();
      text(ring.name, x - 48, y, 20, ring.settled ? PALETTE.text : PALETTE.muted, 'left', FONT_BODY);
      if (ring.settled) text('· met the moon', x + 52, y, 16, PALETTE.dialMarker, 'left', FONT_BODY);
    }
  }

  function drawRoom(state, time) {
    context.fillStyle = PALETTE.wallTop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.wallBottom;
    context.fillRect(0, 430, FIELD.width, FIELD.height - 430);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 640, FIELD.width, FIELD.height - 640);
    drawRoundWindow(state, time);
    drawLamp(state.dimming.lampGlow);
    drawMusicBox();
  }

  function moonLine(state) {
    if (state.moon.phase === 'glide') return 'The moon is moving to its next rest.';
    if (state.moon.phase === 'setting') return 'The moon is setting.';
    if (state.moon.phase === 'set') return 'The moon has set.';
    return `The moon rests ${STATION_WORDS[state.moon.station]}.`;
  }

  function drawButton(label) {
    context.fillStyle = '#3a2f1e';
    context.fillRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
    context.strokeStyle = PALETTE.dialMarker;
    context.lineWidth = 2;
    context.strokeRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
    text(label, FIELD.width / 2, START_BUTTON.y + 35, 20, PALETTE.text, 'center', FONT_BODY);
  }

  /** Paint one frame: the room, the dim veil, then the text for the screen the game is on. */
  function draw(state, screen, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0b0e1a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRoom(state, time);
    // The dim veil: one translucent sheet over the whole room, never a jump.
    const veil = (1 - state.dimming.brightness) * 0.82;
    if (veil > 0.005) {
      context.fillStyle = `rgba(7,9,20,${veil.toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    const muted = state.dimming.brightness < 0.6 ? PALETTE.text : PALETTE.muted;
    if (screen === SCREEN_TITLE) {
      text('Lullock', FIELD.width / 2, 74, 58, PALETTE.text, 'center', FONT_DISPLAY);
      text('The moon stops three times over Room 23.', FIELD.width / 2, 112, 24, PALETTE.muted, 'center', FONT_BODY);
      text('Turn Nina\u2019s three rings so each symbol meets the moon where it rests — crescent, star, cloud. Each meeting dims the room.', FIELD.width / 2, 140, 18, muted, 'center', FONT_BODY);
      drawRingNames(state.dial);
      drawButton('Mulai — klik atau Spasi');
      return;
    }

    if (screen === SCREEN_PLAY) {
      text(moonLine(state), 40, 44, 22, PALETTE.text, 'left', FONT_BODY);
      const selected = state.dial.rings[state.dial.selected];
      if (selected) text(`Turn the ${selected.name.toLowerCase()} to face it.`, 40, 74, 19, muted, 'left', FONT_BODY);
      text(state.audio.muted ? 'Suara: mati (M)' : 'Suara: nyala (M)', MUTE_BUTTON.x + 8, MUTE_BUTTON.y + 25, 18, muted, 'left', FONT_BODY);
      drawRingNames(state.dial);
      text('Seret cincinnya pelan-pelan · 1 2 3 memilih cincin · ← → memutar', FIELD.width / 2, 692, 19, muted, 'center', FONT_BODY);
      return;
    }

    if (screen === SCREEN_BREATHING) {
      const radius = 62 + state.breathing.size * 132;
      context.strokeStyle = 'rgba(242,234,216,0.85)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(DIAL.x, DIAL.y - 20, radius, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = 'rgba(242,234,216,0.08)';
      context.beginPath();
      context.arc(DIAL.x, DIAL.y - 20, radius, 0, Math.PI * 2);
      context.fill();
      text('The moon has set — Nina plays her last note.', FIELD.width / 2, 56, 22, muted, 'center', FONT_BODY);
      text(state.breathing.label, FIELD.width / 2, 92, 44, PALETTE.text, 'center', FONT_DISPLAY);
      text(`Breath ${Math.min(state.breathing.done + 1, BREATH.count)} of ${BREATH.count} — follow the circle`, FIELD.width / 2, 640, 20, muted, 'center', FONT_BODY);
      return;
    }

    // SCREEN_DONE
    text('The moon has set.', FIELD.width / 2, 300, 48, PALETTE.text, 'center', FONT_DISPLAY);
    text('Crescent, star and cloud all met the moon — sleep well.', FIELD.width / 2, 356, 26, PALETTE.muted, 'center', FONT_BODY);
    drawButton('Putar lagi — klik atau Spasi');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField(x, y) {
    // The canvas fills the window; the 1280x720 field is scaled to fit it and
    // centred, so client pixels map back through the same scale and offset.
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const offsetX = (window.innerWidth - FIELD.width * scale) / 2;
    const offsetY = (window.innerHeight - FIELD.height * scale) / 2;
    return { x: (x - offsetX) / scale, y: (y - offsetY) / scale };
  } };
}
