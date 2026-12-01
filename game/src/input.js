// Sunpetal Garden — input.
// One clear job: keyboard and mouse, turned into game actions.

import { CROPS, PLOT_H, PLOT_W, WELL } from './config.js';
import { actOnPlot, buySeed, nearestPlot, refillCan } from './garden.js';
import { plotCenter } from './state.js';

export function attachInput(canvas, state, sound, hooks) {
  const keys = new Set();
  let mouse = { x: -1, y: -1 };

  function canvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function plotAt(x, y) {
    for (const plot of state.plots) {
      const c = plotCenter(plot);
      if (Math.abs(x - c.x) <= PLOT_W / 2 && Math.abs(y - c.y) <= PLOT_H / 2) return plot;
    }
    return null;
  }

  function seedSlotAt(x, y) {
    if (y < 608 || y > 692) return -1;
    for (let i = 0; i < CROPS.length; i += 1) {
      const sx = 26 + i * 104;
      if (x >= sx && x <= sx + 94) return i;
    }
    return -1;
  }

  function buyButtonAt(x, y) {
    const i = seedSlotAt(x, y);
    if (i < 0) return -1;
    const sx = 26 + i * 104;
    const bx = sx + 82;
    const by = 608 + 70;
    return Math.hypot(x - bx, y - by) <= 13 ? i : -1;
  }

  function nearWell(x, y) {
    return Math.hypot(x - WELL.x, y - WELL.y) < 60;
  }

  canvas.addEventListener('mousemove', (ev) => {
    mouse = canvasPos(ev);
  });

  canvas.addEventListener('click', (ev) => {
    sound.ensure();
    const p = canvasPos(ev);
    if (state.screen === 'title') { hooks.startGame(); return; }
    if (state.screen === 'summary' || state.screen === 'yearend') { hooks.advance(); return; }
    if (state.screen !== 'play') return;
    const buy = buyButtonAt(p.x, p.y);
    if (buy >= 0) {
      buySeed(state, CROPS[buy].id, sound);
      return;
    }
    const slot = seedSlotAt(p.x, p.y);
    if (slot >= 0) {
      state.selectedSeed = slot;
      sound.click();
      return;
    }
    if (nearWell(p.x, p.y)) {
      refillCan(state, sound);
      return;
    }
    const plot = plotAt(p.x, p.y);
    if (plot) actOnPlot(state, plot, sound);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    keys.add(k);
    sound.ensure();
    if (state.screen === 'title') {
      if (k === 'enter' || k === ' ') hooks.startGame();
      return;
    }
    if (state.screen === 'summary') {
      if (k === 'enter' || k === ' ') hooks.advance();
      return;
    }
    if (state.screen === 'yearend') {
      if (k === 'enter' || k === ' ') hooks.restart();
      return;
    }
    if (state.screen !== 'play') return;
    if (k === 'h') { state.help = !state.help; return; }
    if (k === 'm') { sound.toggleMute(); return; }
    if (k === 'p') { hooks.togglePause(); return; }
    if (k === 'enter') { hooks.endDay(); return; }
    if (k === 'r') {
      if (Math.hypot(state.gardener.x - WELL.x, state.gardener.y - WELL.y) < 90) refillCan(state, sound);
      else {
        const plot = nearestPlot(state, state.gardener.x, state.gardener.y, 120);
        if (plot) actOnPlot(state, plot, sound);
      }
      return;
    }
    if (k === 'e' || k === ' ') {
      const plot = nearestPlot(state, state.gardener.x, state.gardener.y, 120);
      if (plot) actOnPlot(state, plot, sound);
      return;
    }
    if (ev.shiftKey && ['1', '2', '3', '4', '5'].includes(k)) {
      buySeed(state, CROPS[Number(k) - 1].id, sound);
      return;
    }
    if (['1', '2', '3', '4', '5'].includes(k)) {
      state.selectedSeed = Number(k) - 1;
      sound.click();
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.key.toLowerCase());
  });

  // Movement keys, read every frame by the game loop.
  function moveVector() {
    let dx = 0;
    let dy = 0;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
    return { dx, dy };
  }

  return {
    moveVector,
    mouse: () => mouse,
  };
}
