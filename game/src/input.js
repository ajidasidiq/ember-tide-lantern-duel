// Keyboard play: number keys pick lanterns, Enter commits the clash,
// R restarts, M mutes. Mouse clicks are wired in main.js beside the cards.
export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '6') {
      handlers.pickSlot(Number(key) - 1);
    } else if (key === 'enter' || key === ' ') {
      event.preventDefault();
      handlers.confirm();
    } else if (key === 'r') {
      handlers.restart();
    } else if (key === 'm') {
      handlers.toggleSound();
    } else if (key === 'escape') {
      handlers.clearPicks();
    }
  });
}
