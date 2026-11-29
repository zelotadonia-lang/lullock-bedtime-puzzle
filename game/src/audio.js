// Sound, synthesized in the browser: a music-box lullaby and rain on the window.
// No audio file is shipped and nothing is fetched. The box plays a slow pentatonic
// line; every note is a sine with a soft harmonic that fades on its own. Volume
// follows the dimming, so the room quiets as it darkens. Everything is guarded:
// without a user gesture the browser gives no audio, and the game plays on mute.
const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
const NOTE_SECONDS = 1.15;

export function createAudio() {
  return {
    context: null,
    master: null,
    musicGain: null,
    rainGain: null,
    noteIndex: 0,
    noteTimer: null,
    muted: false,
    started: false,
  };
}

/** Start the box and the rain. Call only from a user gesture (click or key). */
export function startAudio(audio) {
  if (audio.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    audio.context = context;
    audio.master = context.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.9;
    audio.master.connect(context.destination);

    audio.musicGain = context.createGain();
    audio.musicGain.gain.value = 0.5;
    audio.musicGain.connect(audio.master);

    // Rain: a loop of filtered noise, built once from a buffer, never from a file.
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06;
      data[i] = last * 2.2;
    }
    const rain = context.createBufferSource();
    rain.buffer = buffer;
    rain.loop = true;
    const rainFilter = context.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 900;
    audio.rainGain = context.createGain();
    audio.rainGain.gain.value = 0.05;
    rain.connect(rainFilter);
    rainFilter.connect(audio.rainGain);
    audio.rainGain.connect(audio.master);
    rain.start();

    audio.started = true;
    scheduleNote(audio);
  } catch {
    // No audio is a quiet game, not a broken one.
    audio.started = false;
  }
}

function scheduleNote(audio) {
  if (!audio.started || !audio.context) return;
  playMusicBoxNote(audio, NOTES[audio.noteIndex % NOTES.length]);
  audio.noteIndex += 1;
  audio.noteTimer = window.setTimeout(() => scheduleNote(audio), NOTE_SECONDS * 1000);
}

function playMusicBoxNote(audio, frequency) {
  const context = audio.context;
  const now = context.currentTime;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
  gain.connect(audio.musicGain);
  for (const [multiple, level] of [[1, 1], [2, 0.35], [3, 0.12]]) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency * multiple;
    const voiceGain = context.createGain();
    voiceGain.gain.value = level;
    voice.connect(voiceGain);
    voiceGain.connect(gain);
    voice.start(now);
    voice.stop(now + 2.5);
  }
}

/** A soft bell when a ring settles: two notes, a fifth apart, fading slowly. */
export function playSettleChime(audio) {
  if (!audio.started || !audio.context) return;
  try {
    playMusicBoxNote(audio, 1046.5);
    window.setTimeout(() => playMusicBoxNote(audio, 1567.98), 260);
  } catch {
    // A missed chime is silence, not an error.
  }
}

/** Follow the dimming: the box and the rain both soften as the room darkens. */
export function setAudioLevel(audio, musicLevel) {
  if (!audio.started || !audio.context) return;
  try {
    const now = audio.context.currentTime;
    audio.musicGain.gain.setTargetAtTime(0.5 * musicLevel, now, 0.8);
    audio.rainGain.gain.setTargetAtTime(0.05 * (0.4 + 0.6 * musicLevel), now, 0.8);
  } catch {
    // Levels are a nicety; the game goes on without them.
  }
}

/** Mute or unmute everything at once. Returns the new muted state. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.started && audio.context && audio.master) {
    try {
      audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.9, audio.context.currentTime, 0.1);
    } catch {
      // Mute state is kept in `muted` even if the gain call fails.
    }
  }
  return audio.muted;
}
