// Sunpetal Garden — tuning, crops and seasons.
// One clear job: every number the game balances on lives here, nowhere else.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// A day lasts this long in real seconds; the sun arc and the clock show it.
export const DAY_LENGTH_S = 100;

// The garden is four raised beds, each a 2 x 2 grid of plots.
export const BEDS = [
  { x: 150, y: 190, cols: 2, rows: 2 },
  { x: 430, y: 190, cols: 2, rows: 2 },
  { x: 710, y: 190, cols: 2, rows: 2 },
  { x: 990, y: 190, cols: 2, rows: 2 },
];
export const PLOT_W = 118;
export const PLOT_H = 104;
export const PLOT_GAP = 12;

// The well stands at the garden's right edge; standing beside it refills the can.
export const WELL = { x: 1150, y: 480, r: 34 };

// Watering can: capacity, cost per watering, moisture added.
export const CAN_CAPACITY = 100;
export const CAN_COST_PER_WATER = 12;
export const WATER_MOISTURE = 55;

// Growth: points a crop needs, points per second while watered.
export const GROWTH_RATE = 1.0;
export const DRY_GROWTH_FACTOR = 0.35;
export const FAVORED_SEASON_FACTOR = 1.5;
export const WINTER_FACTOR = 0.6;
export const WEED_SLOW_FACTOR = 0.75;

// Moisture: a plot dries this much per second, and loses this much overnight.
export const MOISTURE_DECAY_PER_S = 0.55;
export const MOISTURE_OVERNIGHT_LOSS = 35;

// A 28-day year: four seasons of seven days.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: [1, 2, 3, 4, 5, 6, 7], sky: '#bfe8ff', ground: '#8fce6e', accent: '#ff9ecf', calendar: '#7ec850' },
  { id: 'summer', name: 'Summer', days: [8, 9, 10, 11, 12, 13, 14], sky: '#8fd4ff', ground: '#6fbf4a', accent: '#ffd23f', calendar: '#f4b400' },
  { id: 'autumn', name: 'Autumn', days: [15, 16, 17, 18, 19, 20, 21], sky: '#ffd9a0', ground: '#b98a4a', accent: '#e36414', calendar: '#e36414' },
  { id: 'winter', name: 'Winter', days: [22, 23, 24, 25, 26, 27, 28], sky: '#dfe9f5', ground: '#c9d6c5', accent: '#7fb3d5', calendar: '#7fb3d5' },
];
export const DAYS_PER_YEAR = 28;

export function seasonOf(day) {
  for (const s of SEASONS) if (s.days.includes(day)) return s;
  return SEASONS[0];
}

// Five original crops. growth = points to mature; sell = coins at the market stall;
// favored = the season that doubles the harvest; seed = coins per seed packet.
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', short: 'Sunpetal', seed: 2, sell: 6, growth: 60, favored: 'spring', color: '#ffd23f', leaf: '#3f9e4d', blurb: 'Fast and cheerful, loves spring.' },
  { id: 'carrot', name: 'Star Carrot', short: 'Carrot', seed: 3, sell: 8, growth: 60, favored: 'summer', color: '#ff8c42', leaf: '#57a773', blurb: 'Sweet roots, best in summer sun.' },
  { id: 'moonberry', name: 'Moonberry', short: 'Moonberry', seed: 5, sell: 14, growth: 90, favored: 'autumn', color: '#9b5de5', leaf: '#5a3d99', blurb: 'Purple berries that glow at dusk.' },
  { id: 'pumpkin', name: 'Ember Pumpkin', short: 'Pumpkin', seed: 8, sell: 26, growth: 120, favored: 'autumn', color: '#e36414', leaf: '#2f7d32', blurb: 'Slow, heavy, worth the wait.' },
  { id: 'melon', name: 'Golden Melon', short: 'Melon', seed: 12, sell: 45, growth: 150, favored: 'summer', color: '#fee440', leaf: '#2e7d32', blurb: 'The pride of the summer garden.' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready to harvest.
export function growthStage(crop, growth) {
  const f = growth / crop.growth;
  if (f >= 1) return 4;
  if (f >= 0.8) return 3;
  if (f >= 0.5) return 2;
  if (f >= 0.25) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

// Starting purse and seed pouch.
export const START_COINS = 20;
export const START_SEEDS = { sunpetal: 4, carrot: 3, moonberry: 2, pumpkin: 1, melon: 1 };

// Pests and weeds: how often the garden throws a surprise at the gardener.
export const PEST_EVERY_S = 26;
export const WEED_EVERY_S = 34;
export const PEST_GROWTH_PENALTY = 0.3;
