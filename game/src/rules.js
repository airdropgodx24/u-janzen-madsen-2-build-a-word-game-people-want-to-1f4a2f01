// Pure rules for Echo Ladder. No DOM, no timers: every function here can be
// reasoned about (and tested) on its own. Word-list lookups go through
// words.js so this module never touches the raw list.

import { isWord } from './words.js';

/** The echo of a word: its last two letters, lowercase. */
export function echoOf(word) {
  const w = String(word || '').toLowerCase();
  return w.length >= 2 ? w.slice(-2) : w;
}

/**
 * Score for playing `word`. Normally one point per letter. On a Bonus Echo
 * rung the caller passes the bonus letter; a word containing that letter
 * scores double. `bonus` may be null (no bonus), a single-letter string, or
 * an object with a `letter` property.
 */
export function scoreWord(word, bonus) {
  const w = String(word || '').toLowerCase();
  const base = w.length;
  let letter = null;
  if (typeof bonus === 'string' && bonus.length > 0) letter = bonus[0].toLowerCase();
  else if (bonus && typeof bonus === 'object' && bonus.letter) letter = String(bonus.letter)[0].toLowerCase();
  else if (bonus === true) letter = null; // bonus rung but no letter named: no doubling rule applies
  if (letter && w.includes(letter)) return base * 2;
  return base;
}

/**
 * Judge one guess against the previous word and the set of used words.
 * Returns { ok, reason } where reason is a player-readable sentence when
 * the guess is rejected, and an empty string when it is accepted.
 * Checks, in order: non-empty, letters only, echo prefix, in the built-in
 * list, not already used.
 */
export function judgeGuess(word, prevWord, usedSet) {
  const guess = String(word || '').trim().toLowerCase();
  const prev = String(prevWord || '').toLowerCase();
  if (!guess) return { ok: false, reason: 'Type a word first.' };
  if (!/^[a-z]+$/.test(guess)) return { ok: false, reason: 'Letters only — no spaces or symbols.' };
  const need = echoOf(prev);
  if (need && !guess.startsWith(need)) {
    return { ok: false, reason: `Must start with "${need.toUpperCase()}" (the echo of ${prev.toUpperCase()}).` };
  }
  if (!isWord(guess)) return { ok: false, reason: `"${guess.toUpperCase()}" is not in the word list.` };
  if (usedSet && usedSet.has(guess)) return { ok: false, reason: `"${guess.toUpperCase()}" is already on the ladder.` };
  return { ok: true, reason: '' };
}
