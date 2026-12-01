// Sunpetal Acres — input and actions: clicking beds with the active tool,
// keyboard shortcuts, buying seeds, selling the harvest, ending the day.
import { CROPS, CROP_ORDER, isMature } from './crops.js';
import { COMPOST_COST, MAX_WATER, endDay, sellPrice } from './state.js';
import { plotRect } from './render.js';
import { sfx } from './audio.js';

export function makeUi() {
  return { hoverPlot: -1, mouse: { x: -1, y: -1 }, time: 0, raining: false };
}

export function plotAt(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (canvas.width / rect.width);
  const y = (clientY - rect.top) * (canvas.height / rect.height);
  for (let i = 0; i < 24; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function describePlot(state, i) {
  const plot = state.plots[i];
  if (!plot.crop) {
    return `Empty bed plot — soil ${plot.moisture > 0 ? 'watered' : 'dry'}${plot.fertility > 0 ? ', fed with compost' : ''}.`;
  }
  const crop = CROPS[plot.crop];
  if (plot.wilted) return `${crop.name} — WILTED. Water it and spread compost to revive it.`;
  if (isMature(plot)) return `${crop.name} — RIPE! Harvest it with the basket.`;
  return `${crop.name} — ${plot.growth}/${crop.days} days grown, soil ${plot.moisture > 0 ? 'watered' : 'dry'}.`;
}

/** Apply the active tool to a plot. Returns a status message for the status bar. */
export function useToolOnPlot(state, i) {
  const plot = state.plots[i];
  const tool = state.tool;
  if (tool === 'plant') {
    if (plot.crop) return { ok: false, msg: 'Something already grows here.' };
    const seed = state.selectedSeed;
    if (state.seeds[seed] <= 0) return { ok: false, msg: `No ${CROPS[seed].name} seeds left — buy more in the Seed Shop.` };
    state.seeds[seed] -= 1;
    plot.crop = seed;
    plot.growth = 0;
    plot.dryDays = 0;
    plot.wilted = false;
    state.plantedTotal += 1;
    sfx.plant();
    return { ok: true, msg: `Planted ${CROPS[seed].name}. Keep its soil watered!` };
  }
  if (tool === 'water') {
    if (state.water <= 0) return { ok: false, msg: 'The rain barrel is empty — it refills overnight, or in the rain.' };
    if (plot.moisture >= 2) return { ok: false, msg: 'This soil is soaked already.' };
    state.water -= 1;
    plot.moisture = Math.min(2, plot.moisture + 1);
    sfx.water();
    return { ok: true, msg: plot.crop ? `Watered the ${CROPS[plot.crop].name}.` : 'Watered the soil.' };
  }
  if (tool === 'harvest') {
    if (!plot.crop) return { ok: false, msg: 'Nothing grows here to harvest.' };
    if (!isMature(plot)) return { ok: false, msg: `${CROPS[plot.crop].name} is not ripe yet (${plot.growth}/${CROPS[plot.crop].days} days).` };
    const crop = CROPS[plot.crop];
    state.harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.fertility = Math.max(0, plot.fertility - 1);
    plot.moisture = 0;
    sfx.harvest();
    return { ok: true, msg: `Harvested a ${crop.name}! It is in your basket.` };
  }
  if (tool === 'compost') {
    if (state.coins < COMPOST_COST) return { ok: false, msg: 'Not enough coins for compost.' };
    if (plot.fertility >= 2) return { ok: false, msg: 'This soil is already well fed.' };
    state.coins -= COMPOST_COST;
    plot.fertility = 2;
    if (plot.wilted && plot.moisture > 0) {
      plot.wilted = false;
      plot.dryDays = 0;
    }
    sfx.buy();
    return { ok: true, msg: 'Compost spread — this soil will grow crops twice as fast.' };
  }
  // hand tool: just inspect.
  return { ok: true, msg: describePlot(state, i) };
}

export function buySeed(state, id) {
  const crop = CROPS[id];
  if (state.coins < crop.cost) return { ok: false, msg: `Not enough coins for ${crop.name} seeds.` };
  state.coins -= crop.cost;
  state.seeds[id] += 1;
  state.selectedSeed = id;
  state.tool = 'plant';
  sfx.buy();
  return { ok: true, msg: `Bought a ${crop.name} seed for ${crop.cost} coins.` };
}

export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  let festivalBonus = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    const price = sellPrice(CROPS[id], state.day);
    total += n * price;
    if (price > CROPS[id].sell) festivalBonus += n * (price - CROPS[id].sell);
    count += n;
    state.harvest[id] = 0;
  }
  if (count === 0) return { ok: false, msg: 'Your basket is empty — harvest something first.' };
  state.coins += total;
  state.earnedTotal += total;
  state.soldTotal += count;
  sfx.coin();
  const bonus = festivalBonus > 0 ? ` (includes a ${festivalBonus}-coin festival bonus!)` : '';
  return { ok: true, msg: `Sold ${count} crops at market for ${total} coins${bonus}.` };
}

export function endDayAction(state, showNight, onDone) {
  sfx.night();
  const raining = endDay(state);
  showNight(raining, () => {
    if (raining) sfx.rain();
    else sfx.dawn();
    onDone(raining);
  });
}

export function bindKeyboard(state, refresh, endDayBtn) {
  window.addEventListener('keydown', (e) => {
    if (state.over || !state.started) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '6') {
      const id = CROP_ORDER[Number(k) - 1];
      state.selectedSeed = id;
      state.tool = 'plant';
      refresh();
    } else if (k === 'q') { state.tool = 'hand'; refresh(); }
    else if (k === 'w') { state.tool = 'water'; refresh(); }
    else if (k === 'e') { state.tool = 'harvest'; refresh(); }
    else if (k === 'c') { state.tool = 'compost'; refresh(); }
    else if (k === 'm') {
      state.muted = !state.muted;
      refresh();
    } else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      endDayBtn.click();
    }
  });
}

export { MAX_WATER };
