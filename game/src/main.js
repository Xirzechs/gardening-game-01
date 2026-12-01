// Sunpetal Garden — entry point.
// One clear job: the game loop, the screens, and the staging hooks screenshots use.

import { CANVAS_H, CANVAS_W, CROPS, DAY_LENGTH_S, WELL, cropById, seasonOf } from './config.js';
import { SoundEngine } from './audio.js';
import { bestScore, createGameState, saveBest, scoreOf } from './state.js';
import { endDay, updateGarden } from './garden.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const sound = new SoundEngine();
const state = createGameState();
state.best = bestScore();

let paused = false;
let last = performance.now();
let elapsed = 0;

function startGame() {
  if (state.screen !== 'title') return;
  state.screen = 'play';
  sound.ensure();
  sound.dayEnd();
}

function advanceSummary() {
  if (state.screen === 'summary') state.screen = 'play';
}

function restartYear() {
  const fresh = createGameState();
  fresh.best = bestScore();
  Object.assign(state, fresh);
  state.screen = 'play';
}

function endDayNow() {
  if (state.screen !== 'play') return;
  const result = endDay(state, sound);
  if (result && result.type === 'yearend') saveBest(scoreOf(state));
}

const input = attachInput(canvas, state, sound, {
  startGame,
  advance: advanceSummary,
  restart: restartYear,
  endDay: endDayNow,
  togglePause: () => { paused = !paused; },
});

function clampGardener() {
  const g = state.gardener;
  g.x = Math.max(40, Math.min(CANVAS_W - 40, g.x));
  g.y = Math.max(430, Math.min(560, g.y));
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!paused && state.screen === 'play') {
    const mv = input.moveVector();
    const speed = 240;
    state.gardener.x += mv.dx * speed * dt;
    state.gardener.y += mv.dy * speed * dt;
    state.gardener.moving = mv.dx !== 0 || mv.dy !== 0;
    if (mv.dx !== 0) state.gardener.dir = mv.dx > 0 ? 1 : -1;
    clampGardener();
    const result = updateGarden(state, dt, sound);
    if (result && result.type === 'yearend') saveBest(scoreOf(state));
    if (state.weather === 'rainy') sound.startRain();
    else sound.stopRain();
  }
  drawGame(ctx, state, elapsed, input.mouse());
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// ---- Staging hooks: screenshots drive these, they are part of the game. ----
// Each stage sets a complete, deterministic scene so a screenshot shows the
// garden at its best: beds at several growth stages, the can in hand, the
// seed pouch and harvest basket, and the season calendar on screen.
function stageScene(name) {
  const fresh = createGameState();
  fresh.best = bestScore();
  Object.assign(state, fresh);
  state.screen = 'play';
  state.gardener.x = 640;
  state.gardener.y = 500;
  state.gardener.dir = 1;

  const setPlot = (i, cropId, growthFrac, moisture, extra) => {
    const plot = state.plots[i];
    plot.crop = cropById(cropId);
    plot.growth = plot.crop.growth * growthFrac;
    plot.moisture = moisture;
    Object.assign(plot, extra || {});
  };

  if (name === 'cover') {
    // Summer, day 9: every stage on show, can half full, basket started.
    state.day = 9;
    state.dayTime = DAY_LENGTH_S * 0.45;
    state.weather = 'sunny';
    state.coins = 64;
    state.earned = 44;
    state.harvests = 5;
    state.can = 58;
    state.seeds = { sunpetal: 3, carrot: 2, moonberry: 2, pumpkin: 1, melon: 1 };
    state.basket = { sunpetal: 3, carrot: 2 };
    state.selectedSeed = 2;
    setPlot(0, 'sunpetal', 1.0, 70);
    setPlot(1, 'sunpetal', 0.55, 80);
    setPlot(2, 'carrot', 0.3, 65);
    setPlot(3, 'carrot', 1.0, 60);
    setPlot(4, 'moonberry', 0.85, 75);
    setPlot(5, 'moonberry', 0.4, 90);
    setPlot(6, 'pumpkin', 0.6, 55);
    setPlot(7, 'pumpkin', 1.0, 50);
    setPlot(8, 'melon', 0.5, 85);
    setPlot(9, 'melon', 0.9, 70);
    setPlot(10, 'sunpetal', 0.15, 95);
    setPlot(11, 'carrot', 0.75, 45);
    setPlot(12, 'moonberry', 1.0, 65, { pest: true });
    setPlot(13, 'pumpkin', 0.25, 80);
    setPlot(14, 'melon', 0.35, 60);
    state.plots[15].weed = true;
    state.gardener.x = 560;
    state.gardener.watering = 2.0;
  } else if (name === 'planting') {
    // Spring, day 2, morning rain: fresh beds, sprouts, full can.
    state.day = 2;
    state.dayTime = DAY_LENGTH_S * 0.18;
    state.weather = 'rainy';
    state.coins = 18;
    state.earned = 0;
    state.harvests = 0;
    state.can = 100;
    state.seeds = { sunpetal: 4, carrot: 3, moonberry: 2, pumpkin: 1, melon: 1 };
    state.selectedSeed = 0;
    setPlot(0, 'sunpetal', 0.3, 100);
    setPlot(1, 'sunpetal', 0.1, 100);
    setPlot(4, 'carrot', 0.35, 100);
    setPlot(5, 'carrot', 0.05, 100);
    setPlot(8, 'moonberry', 0.2, 100);
    setPlot(9, 'moonberry', 0.45, 100);
    setPlot(12, 'pumpkin', 0.15, 100);
    for (let i = 0; i < 40; i += 1) {
      state.rainDrops.push({ x: Math.random() * CANVAS_W, y: Math.random() * 500, speed: 480 });
    }
    state.gardener.x = 330;
    state.gardener.watering = 2.0;
  } else if (name === 'harvest') {
    // Autumn, day 17, golden hour: ripe pumpkins and melons, full basket.
    state.day = 17;
    state.dayTime = DAY_LENGTH_S * 0.82;
    state.weather = 'sunny';
    state.coins = 132;
    state.earned = 112;
    state.harvests = 14;
    state.can = 40;
    state.seeds = { sunpetal: 2, carrot: 2, moonberry: 1, pumpkin: 2, melon: 0 };
    state.basket = { sunpetal: 4, carrot: 3, moonberry: 3, pumpkin: 2, melon: 2 };
    state.selectedSeed = 3;
    setPlot(0, 'pumpkin', 1.0, 40);
    setPlot(1, 'pumpkin', 1.0, 35);
    setPlot(2, 'melon', 1.0, 45);
    setPlot(3, 'melon', 1.0, 50);
    setPlot(4, 'moonberry', 1.0, 55);
    setPlot(5, 'moonberry', 0.9, 60);
    setPlot(6, 'pumpkin', 0.8, 40);
    setPlot(7, 'carrot', 1.0, 70);
    setPlot(8, 'sunpetal', 1.0, 65);
    setPlot(9, 'sunpetal', 0.9, 60);
    setPlot(10, 'moonberry', 1.0, 50);
    setPlot(11, 'melon', 0.7, 55);
    setPlot(12, 'pumpkin', 1.0, 30);
    setPlot(13, 'carrot', 1.0, 65);
    setPlot(14, 'sunpetal', 0.6, 75);
    setPlot(15, 'moonberry', 0.85, 60);
    state.gardener.x = 769;
    state.gardener.y = 430;
  } else if (name === 'winter') {
    // Winter, day 24, dusk: snow, hardy crops, the calendar deep in winter.
    state.day = 24;
    state.dayTime = DAY_LENGTH_S * 0.7;
    state.weather = 'cloudy';
    state.coins = 96;
    state.earned = 76;
    state.harvests = 11;
    state.can = 72;
    state.seeds = { sunpetal: 1, carrot: 2, moonberry: 1, pumpkin: 0, melon: 0 };
    state.basket = { sunpetal: 3, carrot: 4, moonberry: 2, pumpkin: 1, melon: 1 };
    state.selectedSeed = 1;
    setPlot(0, 'carrot', 0.7, 50);
    setPlot(1, 'carrot', 1.0, 45);
    setPlot(2, 'sunpetal', 0.4, 55);
    setPlot(4, 'moonberry', 0.6, 60);
    setPlot(5, 'moonberry', 1.0, 40);
    setPlot(6, 'carrot', 0.85, 50);
    setPlot(8, 'pumpkin', 0.55, 45);
    setPlot(9, 'sunpetal', 0.3, 65);
    setPlot(10, 'carrot', 0.5, 55);
    setPlot(12, 'moonberry', 0.75, 50);
    setPlot(13, 'carrot', 1.0, 40);
    state.gardener.x = 420;
  }
  return true;
}

window.__garden = {
  stage: stageScene,
  ready: () => state.screen === 'play' || state.screen === 'title',
  state: () => ({
    screen: state.screen,
    day: state.day,
    season: seasonOf(state.day).name,
    weather: state.weather,
    coins: state.coins,
    can: state.can,
    seeds: { ...state.seeds },
    plotsPlanted: state.plots.filter((p) => p.crop).length,
    plotsReady: state.plots.filter((p) => p.crop && p.growth >= p.crop.growth).length,
  }),
};
