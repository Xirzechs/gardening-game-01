// Sunpetal Garden — state.
// One clear job: what a saved game is, how a day starts and ends, and the score.

import {
  BEDS, CAN_CAPACITY, CROPS, DAYS_PER_YEAR, MOISTURE_OVERNIGHT_LOSS,
  START_COINS, START_SEEDS, WELL,
} from './config.js';

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 40, pest: false, weed: false };
}

export function createGameState() {
  const plots = [];
  for (const bed of BEDS) {
    for (let r = 0; r < bed.rows; r += 1) {
      for (let c = 0; c < bed.cols; c += 1) {
        plots.push({ ...emptyPlot(), bed, col: c, row: r });
      }
    }
  }
  return {
    screen: 'title', // title | play | summary | yearend
    day: 1,
    dayTime: 0, // seconds into the current day
    weather: 'sunny', // sunny | rainy | cloudy
    coins: START_COINS,
    earned: 0,
    harvests: 0,
    seeds: { ...START_SEEDS },
    basket: {}, // crop id -> harvested count this year
    plots,
    gardener: { x: 640, y: 560, dir: 1, moving: false, watering: 0 },
    can: CAN_CAPACITY,
    selectedSeed: 0, // index into CROPS
    pestTimer: 18,
    weedTimer: 24,
    chirpTimer: 6,
    summary: null, // { earned, harvested, weather, note }
    particles: [],
    floaters: [], // { x, y, text, color, life }
    rainDrops: [],
    message: '',
    messageTimer: 0,
    best: 0,
  };
}

export function plotCenter(plot) {
  const x = plot.bed.x + plot.col * (118 + 12) + 59;
  const y = plot.bed.y + plot.row * (104 + 12) + 52;
  return { x, y };
}

export function seasonDayCount(state) {
  return state.day;
}

export function isYearOver(state) {
  return state.day > DAYS_PER_YEAR;
}

// Coins earned across the year plus a bonus per harvest: the score.
export function scoreOf(state) {
  return state.earned + state.harvests * 5;
}

export function bestScore() {
  try {
    return Number(window.localStorage.getItem('sunpetal-best') || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    const prev = bestScore();
    if (score > prev) window.localStorage.setItem('sunpetal-best', String(score));
  } catch { /* storage unavailable: best score simply is not kept */ }
}

// Roll tomorrow's weather: mostly sun, sometimes rain that waters everything.
export function rollWeather() {
  const r = Math.random();
  if (r < 0.2) return 'rainy';
  if (r < 0.3) return 'cloudy';
  return 'sunny';
}

// Overnight: soil dries a little, water and growth carry to the next day,
// rain soaks every bed, pests that were ignored nibble their crop.
export function advanceDay(state) {
  state.day += 1;
  state.dayTime = 0;
  state.weather = rollWeather();
  for (const plot of state.plots) {
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_OVERNIGHT_LOSS);
    if (state.weather === 'rainy') plot.moisture = 100;
    if (plot.pest && plot.crop) {
      plot.growth = Math.max(0, plot.growth - plot.crop.growth * 0.3);
    }
  }
  state.pestTimer = 18 + Math.random() * 10;
  state.weedTimer = 20 + Math.random() * 12;
}

export function wellPosition() {
  return { x: WELL.x, y: WELL.y };
}
