// The night guests: the words the player reads about them. One job only —
// names, moods and the wall clock. The ring behaviour behind each mood lives
// in dial.js; the drawing lives in render.js.
import { CLOCK, RINGS, SLEEPER } from './config.js';

/** The wall clock for a settled count: 23:40, then one step per sleeping guest. */
export function clockForSettled(settledCount) {
  return CLOCK[Math.min(settledCount, CLOCK.length - 1)];
}

/** The title screen's roster line: every guest, named once, in one line. */
export const ROSTER_LINE = 'Tamu malam: Rani si Daftar · Bimo si Besok · Sari si Lagu';

/** "Rani si Daftar" — the guest's full name as the game says it. */
export function guestFullName(ring) {
  return `${ring.guest} ${ring.guestTitle}`;
}

/**
 * The play screen's mood line: the first guest still awake, in her or his own
 * words, or the midnight line once all three are asleep.
 */
export function currentGuestMood(dial) {
  const awake = dial.rings.find((ring) => !ring.settled);
  if (!awake) return 'Ketiganya tertidur — kamar gelap, Nina memainkan nada terakhir.';
  return `${guestFullName(awake)} masih terjaga — ${awake.mood}.`;
}

/** The sleeper's name and room, for the title and the closing screens. */
export function sleeperLine() {
  return `${SLEEPER.name} di ${SLEEPER.room}`;
}

/** Every guest's name, for the closing line that puts them all to sleep. */
export function allGuestNames() {
  return RINGS.map((ring) => ring.guest).join(', ');
}
