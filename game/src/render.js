// Sunpetal Garden — rendering.
// One clear job: everything the player sees, drawn on one canvas, no images.

import {
  BEDS, CANVAS_H, CANVAS_W, CAN_CAPACITY, CROPS, DAY_LENGTH_S, PLOT_GAP,
  PLOT_H, PLOT_W, WELL, cropById, growthStage, seasonOf,
} from './config.js';
import { plotCenter } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop, drawn at its growth stage. Each crop keeps its own silhouette.
export function drawCrop(ctx, crop, stage, x, y, t) {
  const sway = Math.sin(t * 1.6 + x * 0.05) * 2;
  ctx.save();
  ctx.translate(x + sway * 0.15, y);
  if (stage === 0) {
    // Seeds: a little mound with three dots.
    ctx.fillStyle = '#6b4a2f';
    ellipse(ctx, 0, 0, 12, 5);
    ctx.fillStyle = '#3d2b1a';
    circle(ctx, -5, -2, 2.2);
    circle(ctx, 1, -4, 2.2);
    circle(ctx, 6, -2, 2.2);
  } else if (stage === 1) {
    // Sprout: two fresh leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -10);
    ctx.stroke();
    leaf(ctx, 0, -10, 12, -0.7, crop.leaf);
    leaf(ctx, 0, -10, 12, 0.7 + Math.PI, crop.leaf);
  } else if (stage === 2) {
    // Growing: a stem with leaves, fruit colour starting to show.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3, -14, 0, -24);
    ctx.stroke();
    leaf(ctx, 0, -12, 16, -0.9, crop.leaf);
    leaf(ctx, 0, -18, 16, 0.9 + Math.PI, crop.leaf);
    ctx.fillStyle = crop.color;
    circle(ctx, 0, -26, 4);
  } else if (stage === 3) {
    drawMatureCrop(ctx, crop, 0, 0, 0.85, t);
  } else {
    drawMatureCrop(ctx, crop, 0, 0, 1, t);
    // Ready to harvest: sparkles and a soft glow.
    ctx.fillStyle = 'rgba(255, 210, 63, 0.9)';
    for (let i = 0; i < 4; i += 1) {
      const a = t * 2 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 22;
      const sy = -26 + Math.sin(a) * 12;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.fillRect(-1.5, -4, 3, 8);
      ctx.fillRect(-4, -1.5, 8, 3);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawMatureCrop(ctx, crop, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(t * 1.6 + x * 0.05) * 1.5;
  ctx.translate(sway * 0.2, 0);
  if (crop.id === 'sunpetal') {
    ctx.strokeStyle = '#3f9e4d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -18, 0, -34);
    ctx.stroke();
    leaf(ctx, 0, -16, 18, -0.9, '#3f9e4d');
    leaf(ctx, 0, -22, 18, 0.9 + Math.PI, '#3f9e4d');
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 10, -36 + Math.sin(a) * 10, 6.5, 6.5);
    }
    ctx.fillStyle = '#7a4a21';
    circle(ctx, 0, -36, 7);
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.quadraticCurveTo(0, 6, 0, 2);
    ctx.quadraticCurveTo(0, 6, 9, -6);
    ctx.quadraticCurveTo(0, -12, -9, -6);
    ctx.fill();
    ctx.strokeStyle = '#d96a1e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(-3, -1);
    ctx.moveTo(4, -6);
    ctx.lineTo(2, 0);
    ctx.stroke();
    leaf(ctx, 0, -8, 18, -1.1, crop.leaf);
    leaf(ctx, 0, -8, 18, -0.3, crop.leaf);
    leaf(ctx, 0, -8, 18, 0.5, crop.leaf);
    leaf(ctx, 0, -8, 18, 1.3, crop.leaf);
  } else if (crop.id === 'moonberry') {
    ctx.fillStyle = crop.leaf;
    circle(ctx, -10, -8, 10);
    circle(ctx, 10, -8, 10);
    circle(ctx, 0, -16, 12);
    ctx.fillStyle = crop.color;
    circle(ctx, -10, -12, 4);
    circle(ctx, 8, -14, 4);
    circle(ctx, 0, -20, 4.5);
    circle(ctx, 12, -6, 3.5);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    circle(ctx, -11, -13, 1.4);
    circle(ctx, 7, -15, 1.4);
    circle(ctx, -1, -21, 1.4);
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -12, 20, 15);
    ctx.strokeStyle = '#b34a0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -12, 10, 15, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -12, 10, 15, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(6, -34, 12, -30);
    ctx.stroke();
    leaf(ctx, 6, -28, 14, -0.5, '#2f7d32');
  } else {
    // Golden Melon: a big striped oval.
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -13, 19, 15);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(-16, -13, -12, -2);
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(-3, -13, 0, 2);
    ctx.moveTo(12, -24);
    ctx.quadraticCurveTo(16, -13, 12, -2);
    ctx.stroke();
    leaf(ctx, -8, -26, 14, -1.2, crop.leaf);
    leaf(ctx, 8, -26, 14, -0.4, crop.leaf);
  }
  ctx.restore();
}

function drawPlot(ctx, state, plot, t, hover) {
  const cx = plot.bed.x + plot.col * (PLOT_W + PLOT_GAP) + PLOT_W / 2;
  const cy = plot.bed.y + plot.row * (PLOT_H + PLOT_GAP) + PLOT_H / 2;
  const x = cx - PLOT_W / 2;
  const y = cy - PLOT_H / 2;
  // Soil darkens with moisture; dry soil pales.
  const wet = plot.moisture / 100;
  const r = Math.round(122 - wet * 52);
  const g = Math.round(84 - wet * 26);
  const b = Math.round(48 - wet * 10);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  roundRect(ctx, x, y, PLOT_W, PLOT_H, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + (i * PLOT_H) / 4);
    ctx.lineTo(x + PLOT_W - 8, y + (i * PLOT_H) / 4);
    ctx.stroke();
  }
  // Moisture sheen.
  if (wet > 0.55) {
    ctx.fillStyle = `rgba(93,183,255,${(wet - 0.55) * 0.5})`;
    roundRect(ctx, x + 4, y + PLOT_H - 16, PLOT_W - 8, 10, 5);
    ctx.fill();
  }
  if (plot.weed) {
    ctx.strokeStyle = '#4c8a3f';
    ctx.lineWidth = 2;
    for (const [wx, wy, h] of [[-24, 18, 14], [-8, 26, 18], [10, 16, 13], [24, 26, 15]]) {
      ctx.beginPath();
      ctx.moveTo(cx + wx, cy + wy);
      ctx.lineTo(cx + wx - 3, cy + wy - h);
      ctx.moveTo(cx + wx, cy + wy);
      ctx.lineTo(cx + wx + 3, cy + wy - h);
      ctx.stroke();
    }
  }
  if (plot.crop) {
    const stage = growthStage(plot.crop, plot.growth);
    drawCrop(ctx, plot.crop, stage, cx, cy + 22, t);
    if (stage < 4) {
      // Growth bar under the plant.
      const f = plot.growth / plot.crop.growth;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, cx - 26, cy + 34, 52, 6, 3);
      ctx.fill();
      ctx.fillStyle = stage >= 3 ? '#ffd23f' : '#8fd14f';
      roundRect(ctx, cx - 26, cy + 34, 52 * f, 6, 3);
      ctx.fill();
    }
    if (plot.pest) {
      // Aphid: a dark bug with legs, wobbling on the leaves.
      const px = cx + Math.sin(t * 6) * 4;
      const py = cy - 8 + Math.cos(t * 5) * 2;
      ctx.fillStyle = '#2b2b2b';
      ellipse(ctx, px, py, 6, 4.5);
      ctx.strokeStyle = '#2b2b2b';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(px + i * 3, py + 3);
        ctx.lineTo(px + i * 5, py + 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', px + 12, py - 6);
    }
  }
  if (hover) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x - 2, y - 2, PLOT_W + 4, PLOT_H + 4, 12);
    ctx.stroke();
  }
}

function drawBed(ctx, bed) {
  const w = bed.cols * PLOT_W + (bed.cols - 1) * PLOT_GAP;
  const h = bed.rows * PLOT_H + (bed.rows - 1) * PLOT_GAP;
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, bed.x - 10, bed.y - 10, w + 20, h + 20, 12);
  ctx.fill();
  ctx.fillStyle = '#a9744a';
  roundRect(ctx, bed.x - 6, bed.y - 6, w + 12, h + 12, 10);
  ctx.fill();
}

function drawWell(ctx, x, y, t) {
  ctx.fillStyle = '#9c9c9c';
  roundRect(ctx, x - 30, y - 18, 60, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#6f6f6f';
  roundRect(ctx, x - 30, y - 18, 60, 12, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6db3';
  ellipse(ctx, x, y - 12, 20, 7);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 16);
  ctx.lineTo(x - 26, y - 52);
  ctx.moveTo(x + 26, y - 16);
  ctx.lineTo(x + 26, y - 52);
  ctx.stroke();
  ctx.fillStyle = '#b34a0e';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 52);
  ctx.lineTo(x + 34, y - 52);
  ctx.lineTo(x, y - 72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 52);
  ctx.lineTo(x, y - 20);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 44, y + 28, 88, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL', x, y + 40);
  const bob = Math.sin(t * 2) * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('refill: press R', x, y + 56 + bob);
}

function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const x = g.x;
  const y = g.y;
  const bob = g.moving ? Math.sin(t * 10) * 2 : Math.sin(t * 2) * 0.8;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(g.dir, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ellipse(ctx, 0, 16 - bob, 18, 5);
  // Legs.
  ctx.fillStyle = '#5b4a8a';
  ctx.fillRect(-9, 2, 7, 14);
  ctx.fillRect(2, 2, 7, 14);
  // Body: green apron over a shirt.
  ctx.fillStyle = '#e8b64c';
  roundRect(ctx, -13, -16, 26, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, -13, -6, 26, 10, 4);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#ffdbac';
  circle(ctx, 0, -24, 10);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -30, 17, 5);
  ctx.beginPath();
  ctx.arc(0, -30, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b34a0e';
  ctx.fillRect(-9, -32, 18, 3);
  // Watering can in hand, tilting while watering.
  const tilt = g.watering > 0 ? -0.7 : -0.15;
  ctx.save();
  ctx.translate(16, -8);
  ctx.rotate(tilt);
  ctx.fillStyle = '#5db7ff';
  roundRect(ctx, -4, -8, 16, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#3f8fd1';
  ctx.fillRect(-4, -8, 16, 4);
  ctx.strokeStyle = '#3f8fd1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(22, -10);
  ctx.stroke();
  ctx.fillStyle = '#7cc7ff';
  circle(ctx, 23, -11, 3);
  ctx.restore();
  // Water droplets while watering.
  if (g.watering > 0) {
    ctx.fillStyle = 'rgba(93,183,255,0.9)';
    for (let i = 0; i < 5; i += 1) {
      const dx = 34 + i * 4 + Math.sin(t * 8 + i) * 2;
      const dy = -2 + ((t * 90 + i * 17) % 46);
      circle(ctx, dx, dy, 2.2);
    }
  }
  ctx.restore();
}

function drawSky(ctx, state, t) {
  const season = seasonOf(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, 560);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#fdf6d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, 560);
  // Sun arcs across the day.
  const f = Math.min(1, state.dayTime / DAY_LENGTH_S);
  const sunX = 90 + f * 1100;
  const sunY = 120 - Math.sin(f * Math.PI) * 70;
  ctx.fillStyle = '#ffd23f';
  circle(ctx, sunX, sunY, 30);
  ctx.fillStyle = 'rgba(255,210,63,0.35)';
  circle(ctx, sunX, sunY, 44);
  // Clouds drift.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 6 + i * 420) % 1400) - 60;
    const cy = 56 + i * 26;
    ellipse(ctx, cx, cy, 42, 14);
    ellipse(ctx, cx + 26, cy + 4, 30, 11);
    ellipse(ctx, cx - 26, cy + 5, 26, 10);
  }
  // Ground.
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 560, CANVAS_W, CANVAS_H - 560);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 197) % CANVAS_W;
    const gy = 566 + ((i * 53) % 140);
    ellipse(ctx, gx, gy, 14, 3);
  }
  // Winter snowflakes drift.
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i += 1) {
      const fx = (i * 173 + t * 12) % CANVAS_W;
      const fy = (i * 97 + t * 30) % 560;
      circle(ctx, fx, fy, 2.2);
    }
  }
  // Rain streaks.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,170,255,0.55)';
    ctx.lineWidth = 2;
    for (const d of state.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + 16);
      ctx.stroke();
    }
  }
}

function drawCalendar(ctx, state) {
  const x0 = 24;
  const y0 = 62;
  const cw = (CANVAS_W - 48) / 28;
  const ch = 26;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  for (let d = 1; d <= 28; d += 1) {
    const season = seasonOf(d);
    const x = x0 + (d - 1) * cw;
    ctx.fillStyle = season.calendar;
    ctx.globalAlpha = d < state.day ? 0.45 : 1;
    roundRect(ctx, x + 1, y0, cw - 2, ch, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.fillText(String(d), x + cw / 2, y0 + 17);
    if (d === state.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x - 1, y0 - 2, cw + 2, ch + 4, 6);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(x + cw / 2, y0 - 4);
      ctx.lineTo(x + cw / 2 - 5, y0 - 10);
      ctx.lineTo(x + cw / 2 + 5, y0 - 10);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px sans-serif';
  // (The strip itself is the label: season colours, today ringed in white.)
}

function drawHUD(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(47, 92, 44, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 52);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('🌻 Sunpetal Garden', 16, 34);
  // Coins.
  ctx.fillStyle = '#ffd23f';
  circle(ctx, 268, 26, 12);
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 268, 30);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 286, 33);
  // Day, season, weather.
  const season = seasonOf(state.day);
  const weatherIcon = state.weather === 'rainy' ? '🌧' : state.weather === 'cloudy' ? '⛅' : '☀️';
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`Day ${state.day} · ${season.name} ${weatherIcon}`, 640, 33);
  // Day clock: sun progress.
  const f = Math.min(1, state.dayTime / DAY_LENGTH_S);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 980, 18, 170, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 980, 18, 170 * f, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('day', 980, 46);
  ctx.textAlign = 'right';
  ctx.fillText('End day: Enter', 1252, 33);
}

function drawInventory(ctx, state, mouse) {
  const y0 = 578;
  ctx.fillStyle = 'rgba(47, 92, 44, 0.92)';
  roundRect(ctx, 12, y0, 1256, 130, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SEED POUCH — click a seed to pick it, click + to buy one', 26, y0 + 20);
  ctx.fillText('HARVEST BASKET', 560, y0 + 20);
  ctx.fillText('WATERING CAN', 1060, y0 + 20);
  // Seed slots.
  CROPS.forEach((crop, i) => {
    const x = 26 + i * 104;
    const y = y0 + 30;
    const selected = state.selectedSeed === i;
    ctx.fillStyle = selected ? '#ffd23f' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x, y, 94, 84, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, 94, 84, 10);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 3, x + 30, y + 52, 0);
    const ink = selected ? '#2f5c2c' : '#fff';
    ctx.fillStyle = ink;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.short, x + 52, y + 22);
    ctx.font = '12px sans-serif';
    ctx.fillText(`x${state.seeds[crop.id] || 0}`, x + 52, y + 40);
    ctx.fillStyle = selected ? '#8a6d00' : '#ffd23f';
    ctx.fillText(`${crop.seed}c`, x + 52, y + 58);
    ctx.fillStyle = ink;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`[${i + 1}]`, x + 6, y + 16);
    // Buy button.
    ctx.fillStyle = '#57a773';
    circle(ctx, x + 82, y + 70, 11);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('+', x + 82, y + 75);
  });
  // Harvest basket.
  let bx = 560;
  ctx.textAlign = 'left';
  let anyBasket = false;
  for (const crop of CROPS) {
    const n = state.basket[crop.id] || 0;
    if (n <= 0) continue;
    anyBasket = true;
    drawCrop(ctx, crop, 3, bx + 16, y0 + 82, 0);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`x${n}`, bx + 34, y0 + 86);
    bx += 92;
  }
  if (!anyBasket) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px sans-serif';
    ctx.fillText('Nothing yet — harvest a ripe crop!', bx, y0 + 86);
  }
  // Watering can gauge.
  const gx = 1060;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, gx, y0 + 34, 180, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#5db7ff';
  roundRect(ctx, gx, y0 + 34, 180 * (state.can / CAN_CAPACITY), 18, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText(`${state.can} / ${CAN_CAPACITY} water`, gx, y0 + 72);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.fillText('Refill at the well (R)', gx, y0 + 92);
  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move · E plant · water · harvest · 1–5 seeds · Shift+1–5 buy · R refill · Enter end day · H help · M mute', 640, y0 + 122);
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  ctx.font = 'bold 15px sans-serif';
  const w = ctx.measureText(state.message).width + 28;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  roundRect(ctx, (CANVAS_W - w) / 2, 104, w, 32, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, CANVAS_W / 2, 125);
}

function drawPanel(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 620;
  const h = 120 + lines.length * 30 + (foot ? 46 : 0);
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = '#fdf6d8';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#2f5c2c';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.fillStyle = '#2f5c2c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(title, CANVAS_W / 2, y + 48);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#333';
  lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_W / 2, y + 88 + i * 30);
  });
  if (foot) {
    ctx.fillStyle = '#2f5c2c';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(foot, CANVAS_W / 2, y + h - 22);
  }
}

export function drawGame(ctx, state, t, mouse) {
  drawSky(ctx, state, t);
  // Beds and plots.
  for (const bed of BEDS) drawBed(ctx, bed);
  let hover = null;
  if (mouse) {
    for (const plot of state.plots) {
      const c = plotCenter(plot);
      if (Math.abs(mouse.x - c.x) < PLOT_W / 2 + 6 && Math.abs(mouse.y - c.y) < PLOT_H / 2 + 6) hover = plot;
    }
  }
  for (const plot of state.plots) drawPlot(ctx, state, plot, t, plot === hover);
  drawWell(ctx, WELL.x, WELL.y, t);
  drawGardener(ctx, state, t);
  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
  }
  ctx.globalAlpha = 1;
  // Floaters.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawHUD(ctx, state);
  drawCalendar(ctx, state);
  drawInventory(ctx, state, mouse);
  drawMessage(ctx, state);

  if (state.screen === 'title') {
    drawPanel(ctx, '🌻 Sunpetal Garden', [
      'Grow a garden through four seasons in 28 days.',
      'Plant seeds, keep the soil wet, shoo the aphids, pull the weeds.',
      'Ripe crops sell at the market — plant what the season rewards.',
      'Rain waters everything for free. Winter slows every plant down.',
      state.best > 0 ? `Best score so far: ${state.best}` : 'Your first year in the garden starts now.',
    ], 'Press Enter to start  ·  H for help');
  } else if (state.screen === 'summary' && state.summary) {
    const s = state.summary;
    drawPanel(ctx, `Day ${s.day} done — ${seasonOf(s.day).name}`, [
      `You earned ${s.earned} coins today (${s.earnedTotal} this year).`,
      `${s.harvests} harvests so far. Tomorrow: ${s.weather === 'rainy' ? 'rain — free watering!' : s.weather}.`,
      s.day + 1 <= 28 ? `Tomorrow is Day ${s.day + 1}, ${seasonOf(s.day + 1).name}.` : 'The year is over!',
    ], 'Press Enter for the next day');
  } else if (state.screen === 'yearend') {
    const score = state.earned + state.harvests * 5;
    drawPanel(ctx, 'The year is over! 🎉', [
      `You earned ${state.earned} coins and made ${state.harvests} harvests.`,
      `Final score: ${score}  (best: ${Math.max(score, state.best)})`,
      'Sunpetals in spring, melons in summer, pumpkins in autumn —',
      'next year, plant what the season rewards.',
    ], 'Press Enter to plant a new year');
  } else if (state.help) {
    drawPanel(ctx, 'How to play', [
      'WASD / arrows — walk around the garden.',
      'E — plant, water or harvest the nearest plot (also shoo aphids, pull weeds).',
      'Click a plot to do the same with the mouse. Click the well, or press R, to refill.',
      '1–5 — pick a seed. Click + on a seed slot (or Shift+1–5) to buy one.',
      'Enter — end the day. Ripe crops in their favored season pay double.',
      'M — mute. P — pause.',
    ], 'Press H to close');
  }
}
