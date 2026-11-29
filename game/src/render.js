// Drawing only: the room's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. The scene is painted at full
// light, then one dark veil is laid over it at the dim level, and the text is drawn
// after the veil so it stays readable as the room darkens. Every symbol is a canvas
// path: no emoji, no icon font, no image file.
import { BREATH, DIAL, FIELD, FONT_BODY, FONT_DISPLAY, PALETTE, RINGS } from './config.js';
import { ROSTER_LINE, allGuestNames, clockForSettled, currentGuestMood, sleeperLine } from './guests.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_DONE = 'done';

/** The start button on the title screen and the replay button on the done screen. */
export const START_BUTTON = { x: 480, y: 654, width: 320, height: 54 };
/** The mute toggle, top right. */
export const MUTE_BUTTON = { x: 1130, y: 16, width: 130, height: 36 };

const WINDOW_RECT = { x: 92, y: 104, width: 236, height: 316 };
const LAMP = { x: 1096, y: 300 };
const BOX = { x: 120, y: 560, width: 116, height: 64 };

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
  // Rain drops over the window: fixed seeds, falling slowly, looping forever.
  const drops = [];
  for (let i = 0; i < 42; i += 1) {
    drops.push({
      x: WINDOW_RECT.x + 8 + random() * (WINDOW_RECT.width - 16),
      y: WINDOW_RECT.y + random() * WINDOW_RECT.height,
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

  function drawWindow(time) {
    context.fillStyle = PALETTE.windowSky;
    context.fillRect(WINDOW_RECT.x, WINDOW_RECT.y, WINDOW_RECT.width, WINDOW_RECT.height);
    // The moon outside, half-hidden by the frame.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(WINDOW_RECT.x + WINDOW_RECT.width - 52, WINDOW_RECT.y + 58, 26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.windowSky;
    context.beginPath();
    context.arc(WINDOW_RECT.x + WINDOW_RECT.width - 42, WINDOW_RECT.y + 50, 22, 0, Math.PI * 2);
    context.fill();
    // Rain: slow streaks sliding down the glass.
    context.strokeStyle = PALETTE.rain;
    context.globalAlpha = 0.5;
    context.lineWidth = 1.5;
    for (const drop of drops) {
      const y = WINDOW_RECT.y + ((drop.y - WINDOW_RECT.y + time * drop.speed) % WINDOW_RECT.height);
      context.beginPath();
      context.moveTo(drop.x, y);
      context.lineTo(drop.x - 3, y + drop.length);
      context.stroke();
    }
    context.globalAlpha = 1;
    // Frame: two bars and a sill.
    context.fillStyle = PALETTE.windowFrame;
    context.fillRect(WINDOW_RECT.x + WINDOW_RECT.width / 2 - 5, WINDOW_RECT.y, 10, WINDOW_RECT.height);
    context.fillRect(WINDOW_RECT.x, WINDOW_RECT.y + WINDOW_RECT.height / 2 - 5, WINDOW_RECT.width, 10);
    context.fillRect(WINDOW_RECT.x - 10, WINDOW_RECT.y + WINDOW_RECT.height, WINDOW_RECT.width + 20, 10);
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

  function drawDial(dial, time) {
    // Face and the marker at the top: the marker never moves, the rings do.
    context.fillStyle = PALETTE.dialFace;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, RINGS[0].radius + 52, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.dialTrack;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, RINGS[0].radius + 52, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.dialMarker;
    context.beginPath();
    context.moveTo(DIAL.x, DIAL.y - RINGS[0].radius - 62);
    context.lineTo(DIAL.x - 9, DIAL.y - RINGS[0].radius - 44);
    context.lineTo(DIAL.x + 9, DIAL.y - RINGS[0].radius - 44);
    context.closePath();
    context.fill();

    for (let index = 0; index < dial.rings.length; index += 1) {
      const ring = dial.rings[index];
      const selected = dial.selected === index && !ring.settled;
      context.strokeStyle = selected ? shade(ring.color, 1) : PALETTE.dialTrack;
      context.globalAlpha = selected ? 1 : 0.85;
      context.lineWidth = selected ? ring.width - 28 : ring.width - 32;
      context.beginPath();
      context.arc(DIAL.x, DIAL.y, ring.radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
      // The symbol rides the ring; at angle 0 it sits under the marker.
      const sx = DIAL.x + Math.sin(ring.angle) * ring.radius;
      const sy = DIAL.y - Math.cos(ring.angle) * ring.radius;
      context.globalAlpha = ring.settled ? 1 : 0.92;
      drawSymbol(ring.symbol, sx, sy, 17, ring.settled ? '#f6ead0' : ring.color);
      context.globalAlpha = 1;
      // A settled ring keeps a small warm dot under the marker, so its state reads at a glance.
      if (ring.settled) {
        context.fillStyle = PALETTE.dialMarker;
        context.beginPath();
        context.arc(DIAL.x, DIAL.y - ring.radius, 5, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawRingNames(dial) {
    // One column per guest: "Rani · Bulan", with "tertidur" in amber once she sleeps.
    const y = DIAL.y + RINGS[0].radius + 80;
    for (let index = 0; index < dial.rings.length; index += 1) {
      const ring = dial.rings[index];
      const x = 390 + index * 270;
      context.fillStyle = ring.settled ? '#f6ead0' : PALETTE.muted;
      context.beginPath();
      context.arc(x - 62, y - 6, 6, 0, Math.PI * 2);
      context.fill();
      text(`${ring.guest} · ${ring.name}`, x - 48, y, 20, ring.settled ? PALETTE.text : PALETTE.muted, 'left', FONT_BODY);
      if (ring.settled) text('tertidur', x + 118, y, 18, PALETTE.dialMarker, 'left', FONT_BODY);
    }
  }

  function drawRoom(state, time) {
    context.fillStyle = PALETTE.wallTop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.wallBottom;
    context.fillRect(0, 430, FIELD.width, FIELD.height - 430);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 640, FIELD.width, FIELD.height - 640);
    drawWindow(time);
    drawLamp(state.dimming.lampGlow);
    drawMusicBox();
    drawDial(state.dial, time);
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
      text('Lullock', FIELD.width / 2, 88, 66, PALETTE.text, 'center', FONT_DISPLAY);
      text(`${sleeperLine()} — 23:40 sampai tengah malam`, FIELD.width / 2, 126, 26, PALETTE.muted, 'center', FONT_BODY);
      text(ROSTER_LINE, FIELD.width / 2, 162, 22, muted, 'center', FONT_BODY);
      text('Putar tiga cincin Nina sampai sejajar; tiap tamu yang tertidur meredupkan kamar.', FIELD.width / 2, 192, 18, muted, 'center', FONT_BODY);
      drawRingNames(state.dial);
      context.fillStyle = '#3a2f1e';
      context.fillRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
      context.strokeStyle = PALETTE.dialMarker;
      context.lineWidth = 2;
      context.strokeRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
      text('Mulai — klik atau Spasi', FIELD.width / 2, START_BUTTON.y + 35, 20, PALETTE.text, 'center', FONT_BODY);
      return;
    }

    if (screen === SCREEN_PLAY) {
      // The wall clock: it only marks the night walking on, one step per guest
      // who falls asleep. No countdown, no score, nothing to beat.
      text(`${clockForSettled(state.dial.settledCount)} · ${sleeperLine()}`, 40, 44, 22, PALETTE.text, 'left', FONT_BODY);
      text(currentGuestMood(state.dial), 40, 74, 19, muted, 'left', FONT_BODY);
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
      text('00:00 · tengah malam — Nina memainkan nada terakhir', FIELD.width / 2, 56, 22, muted, 'center', FONT_BODY);
      text(state.breathing.label, FIELD.width / 2, 92, 44, PALETTE.text, 'center', FONT_DISPLAY);
      text(`Napas ke ${Math.min(state.breathing.done + 1, BREATH.count)} dari ${BREATH.count} — ikuti lingkarannya`, FIELD.width / 2, 640, 20, muted, 'center', FONT_BODY);
      return;
    }

    // SCREEN_DONE
    text('Mara tertidur.', FIELD.width / 2, 300, 48, PALETTE.text, 'center', FONT_DISPLAY);
    text(`${allGuestNames()} ikut tertidur — kamar gelap, Nina diam.`, FIELD.width / 2, 356, 26, PALETTE.muted, 'center', FONT_BODY);
    context.fillStyle = '#3a2f1e';
    context.fillRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
    context.strokeStyle = PALETTE.dialMarker;
    context.lineWidth = 2;
    context.strokeRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height);
    text('Putar lagi — klik atau Spasi', FIELD.width / 2, START_BUTTON.y + 35, 20, PALETTE.text, 'center', FONT_BODY);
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
