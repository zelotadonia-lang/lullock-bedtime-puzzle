// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves between four screens: title, play, breathing and done.
// There is no score, no timer and no fail state anywhere in the loop.
//
// ?seed=N fixes the rain and the starting angles. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createDial, driftDial, turnDialByKeys, turnDialToward } from './dial.js';
import { createDimming, dimTowardSettled, stepDimming } from './dimming.js';
import { createBreathing, stepBreathing } from './breathing.js';
import { createAudio, playSettleChime, setAudioLevel, startAudio, toggleMute } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { MUTE_BUTTON, SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, START_BUTTON, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const renderer = createRenderer(canvas, random);

const state = {
  dial: createDial(),
  dimming: createDimming(),
  breathing: createBreathing(),
  audio: createAudio(),
  time: 0,
  dragTarget: null,
  clickPoint: null,
  onButton: null,
  onMute: null,
};

function inside(rect, point) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, state.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer, state);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // A small read-only handle for local play-testing (headless CDP checks read the
  // dial angles and the screen through it; the game never writes through it).
  window.__lullock = { state, screen: () => screen };

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    startAudio(state.audio);
    state.dial = createDial();
    state.dimming = createDimming();
    state.breathing = createBreathing();
    screen = SCREEN_PLAY;
    announce('Playing. Mara is in Room 23. Turn Nina\u2019s rings slowly; each night guest who falls asleep dims the room toward midnight.');
  }

  function beginBreathing() {
    screen = SCREEN_BREATHING;
    announce('Midnight. Rani, Bimo and Sari are asleep. Breathe in, breathe out; Nina plays her last note.');
  }

  function endSession() {
    screen = SCREEN_DONE;
    announce('The session is done. Mara is asleep, and so are Rani, Bimo and Sari. Sleep well.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMute(state.audio);
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startSession();
      else if (screen === SCREEN_DONE) startSession();
    }
  }

  function step() {
    state.time += STEP;
    stepDimming(state.dimming, STEP);
    setAudioLevel(state.audio, state.dimming.musicLevel);
    if (screen === SCREEN_TITLE) {
      driftDial(state.dial, STEP, state.time);
      return;
    }
    if (screen === SCREEN_PLAY) {
      driftDial(state.dial, STEP, state.time);
      const direction = input.keyDirection();
      if (direction !== 0) {
        const settled = turnDialByKeys(state.dial, direction, STEP);
        if (settled) {
          dimTowardSettled(state.dimming, state.dial.settledCount);
          playSettleChime(state.audio);
          announce(`${settled.guest} is asleep. The lamp dims a little; the clock moves toward midnight.`);
        }
      }
      if (state.dragTarget !== null && input.isDragging()) {
        const settled = turnDialToward(state.dial, state.dragTarget, STEP);
        if (settled) {
          dimTowardSettled(state.dimming, state.dial.settledCount);
          playSettleChime(state.audio);
          announce(`${settled.guest} is asleep. The lamp dims a little; the clock moves toward midnight.`);
        }
      }
      if (state.dial.allSettled && state.dimming.level >= state.dimming.target - 0.02) beginBreathing();
      return;
    }
    if (screen === SCREEN_BREATHING) {
      stepBreathing(state.breathing, STEP);
      if (state.breathing.finished) endSession();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The buttons live on the title and done screens; the mute toggle on the play screen.
    state.onButton = (point) => (screen === SCREEN_TITLE || screen === SCREEN_DONE) && inside(START_BUTTON, point);
    state.onMute = (point) => screen === SCREEN_PLAY && inside(MUTE_BUTTON, point);
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(state, screen, state.time);
  }

  announce('Lullock. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
