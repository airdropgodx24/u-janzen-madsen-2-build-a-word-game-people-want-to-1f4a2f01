// Screenshot staging for Echo Ladder. When the page is opened with
// ?shot=start|play|end (and a seed), stageShot pre-plays the game into a
// deterministic, readable state so each capture shows a real screen:
// the title, a mid-climb ladder with feedback, and a finished win.

import { wordsStartingWith } from './words.js';
import { echoOf } from './rules.js';
import { applyGuess, MAX_RUNGS } from './state.js';

/** Find the next word that keeps a chain alive: prefer continuations that themselves continue. */
function nextChainWord(state) {
  const prev = state.ladder[state.ladder.length - 1];
  const options = wordsStartingWith(echoOf(prev)).filter((w) => !state.used.has(w));
  if (options.length === 0) return null;
  const withNext = options.filter(
    (w) => wordsStartingWith(echoOf(w)).some((n) => !state.used.has(n) && n !== w),
  );
  return (withNext.length > 0 ? withNext : options)[0];
}

/** Pre-play `count` valid rungs (or until the game ends). */
function prePlay(state, count) {
  for (let i = 0; i < count && state.status === 'playing'; i += 1) {
    const word = nextChainWord(state);
    if (!word) break;
    applyGuess(state, word);
  }
  return state;
}

/**
 * Stage `state` for the named shot. Returns the screen to show:
 * 'start' | 'play' | 'end'. Mutates state only for play/end staging;
 * the start shot leaves the fresh game untouched.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    prePlay(state, 4);
    // Show a realistic mid-game clock and keep the last good feedback line.
    if (state.status === 'playing') state.secondsLeft = 64;
    return 'play';
  }
  if (name === 'end') {
    prePlay(state, MAX_RUNGS);
    if (state.status === 'playing') {
      // Fallback: keep climbing while any continuation exists.
      while (state.status === 'playing') {
        const word = nextChainWord(state);
        if (!word) break;
        applyGuess(state, word);
      }
    }
    if (state.status === 'won') state.secondsLeft = 23;
    return 'end';
  }
  return 'start';
}
