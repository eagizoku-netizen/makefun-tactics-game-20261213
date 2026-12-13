// Mouse + keyboard input. Converts canvas clicks to board tiles or HUD buttons.
export function attachInput(canvas, state, actions, board) {
  function toView(ev) {
    const r = canvas.getBoundingClientRect();
    return [(ev.clientX - r.left) * canvas.width / r.width,
            (ev.clientY - r.top) * canvas.height / r.height];
  }
  canvas.addEventListener('pointerdown', ev => {
    const [x, y] = toView(ev);
    const btn = [...state.buttons].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (btn) { actions.button(btn.id); return; }
    const tx = Math.floor((x - board.x) / board.tile);
    const ty = Math.floor((y - board.y) / board.tile);
    if (tx >= 0 && tx < 12 && ty >= 0 && ty < 9) actions.tileClicked(tx, ty);
  });
  canvas.addEventListener('pointermove', ev => {
    const [x, y] = toView(ev);
    const tx = Math.floor((x - board.x) / board.tile);
    const ty = Math.floor((y - board.y) / board.tile);
    if (tx >= 0 && tx < 12 && ty >= 0 && ty < 9) actions.hover(tx, ty);
  });
  addEventListener('keydown', ev => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (state.screen === 'title' && (k === 'enter' || k === ' ')) { actions.button('start'); return; }
    if ((state.screen === 'victory' || state.screen === 'defeat') && k === 'enter') {
      actions.button(state.screen === 'victory' && state.mapIndex < 2 ? 'next' : 'again'); return;
    }
    if (k === 'arrowup' || k === 'w') actions.moveCursor(0, -1);
    else if (k === 'arrowdown' || k === 's') actions.moveCursor(0, 1);
    else if (k === 'arrowleft' || k === 'a') actions.moveCursor(-1, 0);
    else if (k === 'arrowright' || k === 'd') actions.moveCursor(1, 0);
    else if (k === 'enter' || k === 'z') actions.confirmCursor();
    else if (k === 'escape' || k === 'x') actions.cancel();
    else if (k === 'e' || k === ' ') actions.button('endturn');
    else if (k === 'r') actions.button('restart');
    else if (k === 'm') actions.button('mute');
  });
}
