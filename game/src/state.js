// Sunpetal Acres — game state: one season of 14 days, three beds of eight plots.
// Water, soil and the calendar all carry between days; the season ends in frost.
import { CROP_ORDER } from './crops.js';

export const SEASON_DAYS = 14;
export const FESTIVAL_DAY = 10;
export const FESTIVAL_CROP = 'moonmelon';
export const MAX_WATER = 16;
export const COMPOST_COST = 2;
export const PLOTS_PER_BED = 8;
export const BED_COUNT = 3;

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, fertility: 0, dryDays: 0, wilted: false };
}

/** A tiny deterministic RNG (mulberry32) so forecasts and demo scenes are repeatable. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = 20261201) {
  const rng = makeRng(seed);
  // Forecast for the whole season: rain on ~30% of days, never on the festival.
  const forecast = [];
  for (let d = 1; d <= SEASON_DAYS; d++) {
    forecast.push(d === FESTIVAL_DAY ? 'sun' : (rng() < 0.3 ? 'rain' : 'sun'));
  }
  return {
    seed,
    day: 1,
    coins: 40,
    water: MAX_WATER,
    forecast,
    plots: Array.from({ length: BED_COUNT * PLOTS_PER_BED }, () => emptyPlot()),
    seeds: { sproutleaf: 4, goldroot: 2, cloudberry: 1, starbean: 0, emberpepper: 0, moonmelon: 0 },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    tool: 'plant',
    selectedSeed: 'sproutleaf',
    compostArmed: false,
    plantedTotal: 0,
    harvestedTotal: 0,
    earnedTotal: 0,
    soldTotal: 0,
    started: false,
    over: false,
    muted: false,
    lastRain: false,
  };
}

/** Price of one harvested crop today (festival doubles the festival crop). */
export function sellPrice(crop, day) {
  const base = crop.sell;
  if (crop.id === FESTIVAL_CROP && day === FESTIVAL_DAY) return base * 2;
  return base;
}

/** Advance the season one night: grow watered crops, dry the soil, refill the barrel. */
export function endDay(state) {
  const tomorrow = state.day + 1;
  const raining = tomorrow <= SEASON_DAYS && state.forecast[tomorrow - 1] === 'rain';
  for (const plot of state.plots) {
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    if (plot.wilted) {
      // A wilted plant recovers only if it is watered and fed.
      if (plot.moisture > 0 && plot.fertility > 0) {
        plot.wilted = false;
        plot.dryDays = 0;
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    if (plot.moisture > 0) {
      plot.growth += 1;
      if (plot.fertility > 0) {
        plot.growth += 1; // fed soil grows twice as fast
        plot.fertility -= 1;
      }
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) plot.wilted = true;
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
    if (raining) plot.moisture = Math.min(2, plot.moisture + 2);
  }
  if (raining) {
    state.water = MAX_WATER;
  } else {
    state.water = Math.min(MAX_WATER, state.water + 8);
  }
  state.lastRain = raining;
  state.day = tomorrow;
  if (state.day > SEASON_DAYS) state.over = true;
  return raining;
}

/** Season grade from coins earned and crops harvested. */
export function seasonGrade(state) {
  const score = state.earnedTotal + state.harvestedTotal * 3;
  if (score >= 320) return 'S — Master Gardener!';
  if (score >= 220) return 'A — Fine harvest!';
  if (score >= 140) return 'B — A good season.';
  if (score >= 70) return 'C — The garden survived.';
  return 'D — The weeds send their regards.';
}
