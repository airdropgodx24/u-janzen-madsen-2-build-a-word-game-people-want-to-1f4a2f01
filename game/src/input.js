// Input wiring for Echo Ladder: keyboard (Enter submits) plus the
// Submit / Hint / New Game buttons on the play screen. This module only
// forwards player intent to callbacks; it never changes game state itself.

/**
 * Wire the play-screen controls. `controls` is { input, submitBtn,
 * hintBtn, newBtn } as handed over by renderPlay. `callbacks` provides
 * onSubmit(word), onHint() and onNewGame().
 */
export function wirePlayControls(controls, callbacks) {
  const { input, submitBtn, hintBtn, newBtn } = controls || {};
  if (!input) return;

  const submit = () => {
    const word = input.value;
    if (callbacks.onSubmit) callbacks.onSubmit(word);
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
  });
  if (submitBtn) submitBtn.addEventListener('click', submit);
  if (hintBtn) hintBtn.addEventListener('click', () => callbacks.onHint && callbacks.onHint());
  if (newBtn) newBtn.addEventListener('click', () => callbacks.onNewGame && callbacks.onNewGame());

  input.focus();
}

/** Read and clear the guess box after a submission. */
export function clearGuess(controls) {
  if (controls && controls.input) {
    controls.input.value = '';
    controls.input.focus();
  }
}
