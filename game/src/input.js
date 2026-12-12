// Keyboard controls: number keys play hand cards, E ends the turn.
export function bindKeyboard(handler) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') handler({ type: 'play-index', index: Number(key) - 1 });
    else if (key === 'e' || key === ' ') { event.preventDefault(); handler({ type: 'end-turn' }); }
    else if (key === 'd') handler({ type: 'toggle-deck' });
    else if (key === 'm') handler({ type: 'toggle-mute' });
    else if (key === 'escape') handler({ type: 'escape' });
    else if (key === 'enter') handler({ type: 'confirm' });
  });
}
