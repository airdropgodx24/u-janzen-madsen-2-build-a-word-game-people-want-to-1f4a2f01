// DOM rendering for Echo Ladder. Each screen is a function that takes the
// game state plus callbacks and paints into the #app element. No game
// logic lives here — state changes happen in state.js.

import { echoOf } from './rules.js';
import { MAX_RUNGS, MAX_STRIKES, TIME_LIMIT } from './state.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function wordWithEcho(word, highlightEcho) {
  const span = el('span', 'rung-word');
  const w = String(word).toUpperCase();
  if (highlightEcho && w.length >= 2) {
    span.append(document.createTextNode(w.slice(0, -2)));
    const echo = el('span', 'echo', w.slice(-2));
    span.append(echo);
  } else {
    span.textContent = w;
  }
  return span;
}

function ladderView(state, highlightLast, compact = false) {
  const box = el('div', compact ? 'ladder compact' : 'ladder');
  state.ladder.forEach((word, i) => {
    const isLast = i === state.ladder.length - 1;
    const row = el('div', isLast && highlightLast ? 'rung current' : 'rung');
    row.append(el('span', 'rung-num', `Rung ${i + 1}`));
    row.append(wordWithEcho(word, isLast && highlightLast));
    const meta = el('span', 'rung-meta', isLast && highlightLast ? `next echo: ${echoOf(word).toUpperCase()}` : `${word.length} letters`);
    row.append(meta);
    box.append(row);
  });
  return box;
}

/** Title / how-to-play screen. `onStart` begins a game. */
export function renderStart(root, state, callbacks) {
  root.innerHTML = '';
  root.append(el('h1', 'title', 'Echo Ladder'));
  root.append(el('p', 'subtitle', 'A word-chain climb where every word echoes into the next.'));

  const card = el('section', 'card');
  card.append(el('h2', '', 'How to play'));
  const list = el('ul', 'rules');
  const items = [
    'The game deals a start word. Each word you play must BEGIN with the LAST TWO LETTERS of the word before it — the echo.',
    'Your word must be in the built-in word list and cannot repeat a word already on the ladder.',
    'Every valid word becomes a new rung and scores 1 point per letter.',
    'Every 5th rung is a Bonus Echo: the screen names a bonus letter, and a word containing it scores DOUBLE.',
    `You have ${TIME_LIMIT} seconds and ${MAX_STRIKES} strikes. An invalid guess costs a strike.`,
    `Reach ${MAX_RUNGS} rungs to win. Run out of time or strikes and the climb ends.`,
    'Stuck? The Hint button suggests a valid next word and costs 3 points.',
    'Controls: type a word and press Enter (or click Submit). Use Hint, New Game and Play Again buttons as shown.',
  ];
  for (const text of items) list.append(el('li', '', text));
  card.append(list);

  const example = el('div', 'example');
  example.append(document.createTextNode('Echo twist: GARD'));
  example.append(el('span', 'echo', 'EN'));
  example.append(document.createTextNode(' → '));
  example.append(el('span', 'echo', 'EN'));
  example.append(document.createTextNode('GINE → ENGI'));
  example.append(el('span', 'echo', 'NE'));
  example.append(document.createTextNode(' → '));
  example.append(el('span', 'echo', 'NE'));
  example.append(document.createTextNode('ST … the end of one word is the start of the next.'));
  card.append(example);

  if (state && state.ladder && state.ladder.length > 0) {
    card.append(el('p', 'prompt', `Your first ladder starts with ${state.ladder[0].toUpperCase()} — your first word must begin with "${echoOf(state.ladder[0]).toUpperCase()}".`));
  }
  const startBtn = el('button', 'big-btn', 'Start climbing');
  startBtn.type = 'button';
  startBtn.addEventListener('click', () => callbacks.onStart && callbacks.onStart());
  card.append(startBtn);
  root.append(card);
}

/** Play screen: ladder, echo prompt, input, buttons, score, timer, strikes, feedback. */
export function renderPlay(root, state, callbacks) {
  root.innerHTML = '';
  root.append(el('h1', 'title', 'Echo Ladder'));

  const hud = el('div', 'hud');
  const mkPill = (label, value) => {
    const pill = el('span', 'pill');
    pill.append(el('span', 'label', `${label} `));
    pill.append(document.createTextNode(value));
    return pill;
  };
  hud.append(mkPill('Score:', String(state.score)));
  hud.append(mkPill('Rungs:', `${state.ladder.length} / ${MAX_RUNGS}`));
  hud.append(mkPill('Time:', `${state.secondsLeft}s`));
  hud.append(mkPill('Strikes:', `${state.strikes} / ${MAX_STRIKES}`));
  root.append(hud);

  const track = el('div', 'timer-track');
  const fill = el('div', state.secondsLeft <= 15 ? 'timer-fill low' : 'timer-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (state.secondsLeft / TIME_LIMIT) * 100))}%`;
  track.append(fill);
  root.append(track);

  root.append(ladderView(state, true));

  const prev = state.ladder[state.ladder.length - 1];
  const prompt = el('p', 'prompt');
  prompt.append(document.createTextNode('Next word must begin with '));
  prompt.append(el('span', 'echo-big', `"${echoOf(prev).toUpperCase()}"`));
  prompt.append(document.createTextNode(` (the echo of ${prev.toUpperCase()}).`));
  root.append(prompt);

  if (state.bonusLetter) {
    root.append(el('p', 'bonus', `Bonus Echo rung! Include the letter "${state.bonusLetter.toUpperCase()}" to score double.`));
  }

  const controls = el('div', 'controls');
  const input = el('input');
  input.id = 'guess-input';
  input.type = 'text';
  input.placeholder = `Word starting with ${echoOf(prev).toUpperCase()}…`;
  input.autocomplete = 'off';
  input.spellcheck = false;
  controls.append(input);

  const submitBtn = el('button', 'big-btn', 'Submit');
  submitBtn.type = 'button';
  submitBtn.id = 'submit-btn';
  controls.append(submitBtn);

  const hintBtn = el('button', 'ghost-btn', 'Hint (−3)');
  hintBtn.type = 'button';
  hintBtn.id = 'hint-btn';
  controls.append(hintBtn);

  const newBtn = el('button', 'ghost-btn', 'New Game');
  newBtn.type = 'button';
  newBtn.id = 'new-btn';
  controls.append(newBtn);
  root.append(controls);

  const feedback = el('p', `feedback ${state.feedbackKind || 'info'}`, state.feedback || '');
  feedback.id = 'feedback';
  root.append(feedback);

  if (callbacks && callbacks.onRenderPlay) callbacks.onRenderPlay({ input, submitBtn, hintBtn, newBtn });
}

/** End screen: win/lose, score, longest word, full ladder, Play Again. */
export function renderEnd(root, state, callbacks) {
  root.innerHTML = '';
  const won = state.status === 'won';
  root.append(el('h1', 'title', 'Echo Ladder'));
  root.append(el('h2', 'end-title', won ? 'You reached the top!' : 'The climb ends here'));

  const card = el('section', 'card');
  const stats = el('div', 'stats');
  const lines = [
    won ? `Result: WIN — ${state.ladder.length} rungs climbed.` : `Result: ${state.secondsLeft <= 0 ? 'Time up' : 'Three strikes'} — ${state.ladder.length} of ${MAX_RUNGS} rungs climbed.`,
    `Final score: ${state.score} points.`,
    `Longest word: ${String(state.longestWord || '').toUpperCase()} (${String(state.longestWord || '').length} letters).`,
    `Strikes used: ${state.strikes} of ${MAX_STRIKES}. Time left: ${state.secondsLeft}s.`,
  ];
  for (const line of lines) stats.append(el('div', '', line));
  card.append(stats);
  if (state.feedback) card.append(el('p', `feedback ${state.feedbackKind || 'info'}`, state.feedback));
  card.append(ladderView(state, false, true));

  const againBtn = el('button', 'big-btn', 'Play Again');
  againBtn.type = 'button';
  againBtn.addEventListener('click', () => callbacks.onRestart && callbacks.onRestart());
  card.append(againBtn);
  root.append(card);
}
