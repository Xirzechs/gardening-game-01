// Sunpetal Garden — the garden simulation.
// One clear job: planting, watering, harvesting, growth, pests, weeds and weather.

import {
  CAN_CAPACITY, CAN_COST_PER_WATER, CROPS, DAYS_PER_YEAR, DAY_LENGTH_S,
  DRY_GROWTH_FACTOR, FAVORED_SEASON_FACTOR, GROWTH_RATE, MOISTURE_DECAY_PER_S,
  PEST_EVERY_S, PEST_GROWTH_PENALTY, WATER_MOISTURE, WEED_EVERY_S,
  WEED_SLOW_FACTOR, WINTER_FACTOR, cropById, seasonOf, growthStage,
} from './config.js';
import { advanceDay, plotCenter } from './state.js';

export function nearestPlot(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist || 120;
  for (const plot of state.plots) {
    const c = plotCenter(plot);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { bestD = d; best = plot; }
  }
  return best;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 2.6;
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#fff', life: 1.4 });
}

function burst(state, x, y, color, n) {
  for (let i = 0; i < (n || 10); i += 1) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 140,
      vy: -40 - Math.random() * 90,
      life: 0.5 + Math.random() * 0.4,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// Plant the selected seed in an empty plot. Costs one seed from the pouch.
export function plantPlot(state, plot, sound) {
  if (plot.crop) return false;
  const crop = CROPS[state.selectedSeed];
  if ((state.seeds[crop.id] || 0) <= 0) {
    setMessage(state, `No ${crop.name} seeds left — click its seed slot to buy one (${crop.seed} coins).`);
    sound.error();
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop;
  plot.growth = 0;
  plot.pest = false;
  plot.weed = false;
  const c = plotCenter(plot);
  burst(state, c.x, c.y - 10, '#8a6d3b', 8);
  addFloater(state, c.x, c.y - 24, crop.name, '#fff');
  sound.plant();
  return true;
}

// Water a planted plot: the can drains, the soil soaks.
export function waterPlot(state, plot, sound) {
  if (!plot.crop) return false;
  if (state.can < CAN_COST_PER_WATER) {
    setMessage(state, 'The can is empty — visit the well on the right to refill it.');
    sound.error();
    return false;
  }
  state.can -= CAN_COST_PER_WATER;
  plot.moisture = Math.min(100, plot.moisture + WATER_MOISTURE);
  state.gardener.watering = 0.5;
  const c = plotCenter(plot);
  burst(state, c.x, c.y - 20, '#5db7ff', 12);
  sound.water();
  return true;
}

// Harvest a ready crop: coins at the market stall, one more in the basket.
export function harvestPlot(state, plot, sound) {
  if (!plot.crop) return false;
  const crop = plot.crop;
  if (growthStage(crop, plot.growth) < 4) {
    setMessage(state, `${crop.name} is not ripe yet — keep it watered.`);
    return false;
  }
  let value = crop.sell;
  const season = seasonOf(state.day);
  if (season.id === crop.favored) value *= 2;
  state.coins += value;
  state.earned += value;
  state.harvests += 1;
  state.basket[crop.id] = (state.basket[crop.id] || 0) + 1;
  const c = plotCenter(plot);
  burst(state, c.x, c.y - 16, crop.color, 16);
  addFloater(state, c.x, c.y - 30, `+${value} coins`, '#ffd23f');
  plot.crop = null;
  plot.growth = 0;
  plot.pest = false;
  sound.harvest();
  setTimeout(() => sound.coin(), 120);
  return true;
}

// One context action on a plot: harvest if ripe, water if thirsty, plant if empty.
export function actOnPlot(state, plot, sound) {
  if (!plot) return false;
  if (plot.pest) return shooPest(state, plot, sound);
  if (plot.weed && !plot.crop) return pullWeed(state, plot, sound);
  if (plot.crop && growthStage(plot.crop, plot.growth) >= 4) return harvestPlot(state, plot, sound);
  if (plot.crop) return waterPlot(state, plot, sound);
  return plantPlot(state, plot, sound);
}

export function shooPest(state, plot, sound) {
  if (!plot.pest) return false;
  plot.pest = false;
  const c = plotCenter(plot);
  addFloater(state, c.x, c.y - 24, 'Shooed!', '#fff');
  sound.shoo();
  return true;
}

export function pullWeed(state, plot, sound) {
  if (!plot.weed) return false;
  plot.weed = false;
  const c = plotCenter(plot);
  burst(state, c.x, c.y - 8, '#57a773', 8);
  sound.weed();
  return true;
}

export function refillCan(state, sound) {
  if (state.can >= CAN_CAPACITY) {
    setMessage(state, 'The can is already full.');
    return false;
  }
  state.can = CAN_CAPACITY;
  addFloater(state, state.gardener.x, state.gardener.y - 40, 'Can refilled!', '#5db7ff');
  sound.water();
  return true;
}

// Buy one seed of the given crop id, if the purse allows.
export function buySeed(state, cropId, sound) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seed) {
    setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.seed} coins).`);
    sound.error();
    return false;
  }
  state.coins -= crop.seed;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
  sound.buy();
  return true;
}

function hasWeedNeighbour(state, plot) {
  for (const other of state.plots) {
    if (!other.weed || other === plot) continue;
    const a = plotCenter(plot);
    const b = plotCenter(other);
    if (Math.abs(a.x - b.x) < 200 && Math.abs(a.y - b.y) < 160) return true;
  }
  return false;
}

// Per-frame simulation: growth, drying soil, pests, weeds, the day clock.
export function updateGarden(state, dt, sound) {
  state.dayTime += dt;
  const season = seasonOf(state.day);

  for (const plot of state.plots) {
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY_PER_S * dt);
    if (!plot.crop) continue;
    let rate = GROWTH_RATE;
    if (plot.moisture <= 30) rate *= DRY_GROWTH_FACTOR;
    if (season.id === plot.crop.favored) rate *= FAVORED_SEASON_FACTOR;
    if (season.id === 'winter') rate *= WINTER_FACTOR;
    if (plot.pest) rate *= PEST_GROWTH_PENALTY;
    if (hasWeedNeighbour(state, plot)) rate *= WEED_SLOW_FACTOR;
    plot.growth = Math.min(plot.crop.growth, plot.growth + rate * dt);
  }

  // Pests: an aphid lands on a random growing crop.
  state.pestTimer -= dt;
  if (state.pestTimer <= 0) {
    state.pestTimer = PEST_EVERY_S + Math.random() * 12;
    const grown = state.plots.filter((p) => p.crop && !p.pest && growthStage(p.crop, p.growth) < 4);
    if (grown.length > 0) {
      const target = grown[Math.floor(Math.random() * grown.length)];
      target.pest = true;
      const c = plotCenter(target);
      addFloater(state, c.x, c.y - 30, 'Aphids!', '#ff6b6b');
    }
  }

  // Weeds: a sprout pops up on a random empty plot.
  state.weedTimer -= dt;
  if (state.weedTimer <= 0) {
    state.weedTimer = WEED_EVERY_S + Math.random() * 14;
    const empty = state.plots.filter((p) => !p.crop && !p.weed);
    if (empty.length > 0) {
      empty[Math.floor(Math.random() * empty.length)].weed = true;
    }
  }

  // Rain: drops fall and the soil drinks.
  if (state.weather === 'rainy') {
    if (Math.random() < 0.5) {
      state.rainDrops.push({ x: Math.random() * 1280, y: -10, speed: 420 + Math.random() * 160 });
    }
    for (const plot of state.plots) plot.moisture = Math.min(100, plot.moisture + 6 * dt);
  }
  for (const drop of state.rainDrops) drop.y += drop.speed * dt;
  state.rainDrops = state.rainDrops.filter((d) => d.y < 720);

  // Particles and floaters fade.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.gardener.watering > 0) state.gardener.watering -= dt;

  // Birds chirp on sunny days.
  state.chirpTimer -= dt;
  if (state.chirpTimer <= 0) {
    state.chirpTimer = 5 + Math.random() * 9;
    if (state.weather === 'sunny') sound.chirp();
  }

  // The day ends: tally the day, then roll into the next one.
  if (state.dayTime >= DAY_LENGTH_S) {
    return endDay(state, sound);
  }
  return null;
}

// Close the day: a summary panel, then the next morning (or the year-end screen).
export function endDay(state, sound) {
  const earnedToday = state.earned - (state.summary ? state.summary.earnedTotal || 0 : 0);
  const summary = {
    day: state.day,
    earned: earnedToday,
    earnedTotal: state.earned,
    harvests: state.harvests,
    weather: state.weather,
  };
  state.summary = summary;
  advanceDay(state);
  sound.dayEnd();
  if (state.day > DAYS_PER_YEAR) {
    state.screen = 'yearend';
    return { type: 'yearend', summary };
  }
  state.screen = 'summary';
  return { type: 'summary', summary };
}
