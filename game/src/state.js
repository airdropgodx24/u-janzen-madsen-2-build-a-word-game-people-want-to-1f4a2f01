// Game state for Echo Ladder: the ladder, score, strikes, clock and bonus
// letter, plus the moves that change them. Rendering lives in render.js;
// this module only owns data and rules application.

import { START_WORDS, isWord, wordsStartingWith } from './words.js';
import { echoOf, judgeGuess, scoreWord } from './rules.js';

export const MAX_RUNGS = 12;
export const TIME_LIMIT = 90;
export const MAX_STRIKES = 3;
export const HINT_COST = 3;

const BONUS_LETTERS = ['e', 'a', 'r', 's', 't', 'o', 'n', 'i'];

/** Deterministic start-word picker: the same seed always deals the same word. */
export function pickStartWord(seed) {
  const viable = START_WORDS.filter(
    (w) => isWord(w) && wordsStartingWith(echoOf(w)).length > 0,
  );
  const pool = viable.length > 0 ? viable : START_WORDS;
  const n = Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) : 1;
  const idx = (((n - 1) % pool.length) + pool.length) % pool.length;
  return pool[idx];
}

/** Bonus letter for the next rung, or null when the next rung is not a bonus rung. */
export function bonusLetterFor(ladderLength, seed) {
  const nextRung = ladderLength + 1; // 1-based position the new word will take
  if (nextRung % 5 !== 0) return null;
  const n = Number.isFinite(Number(seed)) ? Math.trunc(Number(seed)) : 1;
  const idx = (((n + ladderLength) % BONUS_LETTERS.length) + BONUS_LETTERS.length) % BONUS_LETTERS.length;
  return BONUS_LETTERS[idx];
}

/** Create a fresh game. `seed` makes the deal deterministic (default 1). */
export function newGame(seed = 1) {
  const start = pickStartWord(seed);
  const state = {
    seed,
    ladder: [start],
    score: 0,
    strikes: 0,
    secondsLeft: TIME_LIMIT,
    used: new Set([start]),
    bonusLetter: null,
    status: 'playing', // 'playing' | 'won' | 'lost'
    feedback: `Start word: ${start.toUpperCase()}. Play a word beginning with "${echoOf(start).toUpperCase()}".`,
    feedbackKind: 'info',
    hintWord: null,
    longestWord: start,
  };
  state.bonusLetter = bonusLetterFor(state.ladder.length, seed);
  return state;
}

/**
 * Apply one typed guess. Mutates `state` and returns it.
 * A valid word becomes a new rung and scores its length (doubled on a
 * bonus rung when it contains the bonus letter). An invalid guess costs a
 * strike. Reaching MAX_RUNGS rungs wins; MAX_STRIKES strikes loses.
 */
export function applyGuess(state, rawWord) {
  if (state.status !== 'playing') return state;
  const guess = String(rawWord || '').trim().toLowerCase();
  const prev = state.ladder[state.ladder.length - 1];
  const verdict = judgeGuess(guess, prev, state.used);
  state.hintWord = null;
  if (!verdict.ok) {
    state.strikes += 1;
    state.feedback = verdict.reason;
    state.feedbackKind = 'bad';
    if (state.strikes >= MAX_STRIKES) {
      state.status = 'lost';
      state.feedback = `${verdict.reason} That is strike ${MAX_STRIKES} — game over.`;
    }
    return state;
  }
  const gained = scoreWord(guess, state.bonusLetter);
  const doubled = state.bonusLetter && guess.includes(state.bonusLetter);
  state.ladder.push(guess);
  state.used.add(guess);
  state.score += gained;
  if (guess.length > state.longestWord.length) state.longestWord = guess;
  state.feedback = doubled
    ? `Bonus Echo! ${guess.toUpperCase()} contains "${state.bonusLetter.toUpperCase()}" — +${gained} points (doubled).`
    : `Nice — ${guess.toUpperCase()} is rung ${state.ladder.length}. +${gained} points.`;
  state.feedbackKind = 'good';
  if (state.ladder.length >= MAX_RUNGS) {
    state.status = 'won';
    state.feedback = `Ladder complete! ${guess.toUpperCase()} is rung ${MAX_RUNGS}. +${gained} points.`;
    state.bonusLetter = null;
    return state;
  }
  state.bonusLetter = bonusLetterFor(state.ladder.length, state.seed);
  return state;
}

/**
 * Suggest a valid next word, or null when none exists. Costs HINT_COST
 * points (score never drops below 0). The suggestion is stored on the
 * state so the render layer can show it; the player still has to type it.
 */
export function hint(state) {
  if (state.status !== 'playing') return null;
  const prev = state.ladder[state.ladder.length - 1];
  const options = wordsStartingWith(echoOf(prev)).filter((w) => !state.used.has(w));
  if (options.length === 0) {
    state.feedback = 'No hint available — no listed word continues this echo.';
    state.feedbackKind = 'info';
    state.hintWord = null;
    return null;
  }
  // Prefer a word that itself has a continuation, so the hint never
  // strands the player on the very next rung when a better option exists.
  const withNext = options.filter(
    (w) => wordsStartingWith(echoOf(w)).some((n) => !state.used.has(n) && n !== w),
  );
  const pick = (withNext.length > 0 ? withNext : options)[0];
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintWord = pick;
  state.feedback = `Hint: try ${pick.toUpperCase()} (−${HINT_COST} points).`;
  state.feedbackKind = 'info';
  return pick;
}

/** Tick the clock by one second. Running out of time loses the game. */
export function tick(state) {
  if (state.status !== 'playing') return state;
  state.secondsLeft = Math.max(0, state.secondsLeft - 1);
  if (state.secondsLeft <= 0) {
    state.status = 'lost';
    state.feedback = 'Time up — the ladder stops here.';
    state.feedbackKind = 'bad';
  }
  return state;
}
