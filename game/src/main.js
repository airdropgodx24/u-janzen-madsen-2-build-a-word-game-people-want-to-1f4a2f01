// Boot for Echo Ladder: parse the query (shot, seed), create state, wire
// rendering and input, and run the 1-second clock during play. In shot
// mode the clock is paused so screenshots are stable.

import { newGame, applyGuess, hint, tick } from './state.js';
import { renderStart, renderPlay, renderEnd } from './render.js';
import { wirePlayControls } from './input.js';
import { stageShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shotMode = shot === 'start' || shot === 'play' || shot === 'end';

let state = newGame(seed);
let timerId = null;
let screen = 'start';

function stopTimer() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  if (shotMode) return;
  timerId = window.setInterval(() => {
    tick(state);
    if (state.status !== 'playing') {
      stopTimer();
      show();
    } else {
      show();
    }
  }, 1000);
}

function show() {
  if (screen === 'start') {
    renderStart(root, state, { onStart: beginPlay });
  } else if (screen === 'play') {
    if (state.status !== 'playing') {
      screen = 'end';
      stopTimer();
      renderEnd(root, state, { onRestart: restart });
      return;
    }
    renderPlay(root, state, {
      onRenderPlay: (controls) => {
        wirePlayControls(controls, {
          onSubmit: (word) => {
            applyGuess(state, word);
            if (state.status !== 'playing') stopTimer();
            show();
          },
          onHint: () => {
            hint(state);
            show();
          },
          onNewGame: () => restart(),
        });
      },
    });
  } else {
    renderEnd(root, state, { onRestart: restart });
  }
}

function beginPlay() {
  screen = 'play';
  show();
  startTimer();
}

function restart() {
  stopTimer();
  state = newGame(seed);
  screen = 'play';
  show();
  startTimer();
}

if (shotMode) {
  screen = stageShot(shot, state);
  show();
} else {
  screen = 'start';
  show();
}
