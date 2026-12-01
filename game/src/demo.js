// Sunpetal Acres — staged scenes for the entry's screenshots. Each scene is a
// deterministic game state built by the game's own rules (no fake pixels): the
// screenshots are real renders of the game in that state.
//   ?shot=cover   Day 7: beds full of crops at every stage, can in hand.
//   ?shot=sprouts Day 2: first sprouts, planting a new row.
//   ?shot=harvest Day 12: ripe beds and a full basket at market time.
//   ?shot=season  The season-end summary after Day 14.
import { CROPS } from './crops.js';
import { emptyPlot, newGame } from './state.js';

function fillPlot(state, i, cropId, growth, moisture, fertility = 0) {
  const plot = state.plots[i];
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fertility = fertility;
  plot.dryDays = 0;
  plot.wilted = false;
}

export function stageDemo(shot) {
  const state = newGame(20261201);
  state.started = true;
  if (shot === 'sprouts') {
    state.day = 2;
    state.coins = 36;
    state.water = 12;
    fillPlot(state, 0, 'sproutleaf', 1, 2);
    fillPlot(state, 1, 'sproutleaf', 1, 2);
    fillPlot(state, 2, 'sproutleaf', 1, 1);
    fillPlot(state, 3, 'goldroot', 1, 2);
    fillPlot(state, 4, 'goldroot', 0, 1);
    fillPlot(state, 8, 'cloudberry', 1, 2);
    fillPlot(state, 9, 'cloudberry', 0, 1);
    state.tool = 'plant';
    state.selectedSeed = 'starbean';
    state.seeds = { sproutleaf: 2, goldroot: 1, cloudberry: 0, starbean: 2, emberpepper: 1, moonmelon: 0 };
    state.plantedTotal = 7;
    return { state, message: 'Day 2 — first sprouts are up. Plant the Starbeans before the season warms.' };
  }
  if (shot === 'harvest') {
    state.day = 12;
    state.coins = 186;
    state.water = 9;
    fillPlot(state, 0, 'moonmelon', 6, 1);
    fillPlot(state, 1, 'moonmelon', 6, 1);
    fillPlot(state, 2, 'moonmelon', 5, 2);
    fillPlot(state, 3, 'starbean', 4, 1);
    fillPlot(state, 4, 'starbean', 4, 2);
    fillPlot(state, 5, 'emberpepper', 4, 1);
    fillPlot(state, 6, 'emberpepper', 3, 1);
    fillPlot(state, 8, 'cloudberry', 3, 1);
    fillPlot(state, 9, 'cloudberry', 3, 2);
    fillPlot(state, 10, 'goldroot', 3, 1);
    fillPlot(state, 11, 'goldroot', 2, 1);
    fillPlot(state, 12, 'sproutleaf', 2, 2);
    fillPlot(state, 16, 'moonmelon', 6, 1);
    fillPlot(state, 17, 'starbean', 4, 1);
    fillPlot(state, 18, 'emberpepper', 4, 2);
    state.tool = 'harvest';
    state.seeds = { sproutleaf: 3, goldroot: 2, cloudberry: 1, starbean: 1, emberpepper: 0, moonmelon: 0 };
    state.harvest = { sproutleaf: 4, goldroot: 3, cloudberry: 2, starbean: 2, emberpepper: 1, moonmelon: 2 };
    state.harvestedTotal = 31;
    state.earnedTotal = 214;
    state.soldTotal = 17;
    state.plantedTotal = 46;
    return { state, message: 'Day 12 — the beds are ripe! Harvest everything and sell before the frost.' };
  }
  if (shot === 'season') {
    state.day = 15;
    state.over = true;
    state.coins = 312;
    state.water = 16;
    state.harvest = { sproutleaf: 2, goldroot: 1, cloudberry: 1, starbean: 0, emberpepper: 0, moonmelon: 1 };
    state.harvestedTotal = 48;
    state.earnedTotal = 342;
    state.soldTotal = 43;
    state.plantedTotal = 61;
    return { state, message: 'The frost came after Day 14. Springtide is over.' };
  }
  // Default: cover — Day 7, the garden at its fullest.
  state.day = 7;
  state.coins = 128;
  state.water = 11;
  fillPlot(state, 0, 'sproutleaf', 2, 2);
  fillPlot(state, 1, 'sproutleaf', 1, 2);
  fillPlot(state, 2, 'goldroot', 2, 1);
  fillPlot(state, 3, 'goldroot', 3, 2);
  fillPlot(state, 4, 'cloudberry', 2, 2, 1);
  fillPlot(state, 5, 'cloudberry', 3, 1);
  fillPlot(state, 6, 'starbean', 3, 2);
  fillPlot(state, 7, 'starbean', 2, 1);
  fillPlot(state, 8, 'moonmelon', 4, 2, 1);
  fillPlot(state, 9, 'moonmelon', 3, 2);
  fillPlot(state, 10, 'moonmelon', 5, 1);
  fillPlot(state, 11, 'emberpepper', 3, 2);
  fillPlot(state, 12, 'emberpepper', 4, 1);
  fillPlot(state, 13, 'starbean', 4, 2);
  fillPlot(state, 14, 'goldroot', 1, 1);
  fillPlot(state, 16, 'sproutleaf', 2, 2);
  fillPlot(state, 17, 'cloudberry', 1, 1);
  fillPlot(state, 18, 'moonmelon', 2, 2);
  fillPlot(state, 19, 'emberpepper', 2, 1);
  fillPlot(state, 20, 'starbean', 1, 2);
  state.tool = 'water';
  state.selectedSeed = 'moonmelon';
  state.seeds = { sproutleaf: 3, goldroot: 2, cloudberry: 2, starbean: 1, emberpepper: 1, moonmelon: 1 };
  state.harvest = { sproutleaf: 3, goldroot: 2, cloudberry: 1, starbean: 1, emberpepper: 0, moonmelon: 0 };
  state.harvestedTotal = 19;
  state.earnedTotal = 96;
  state.soldTotal = 12;
  state.plantedTotal = 34;
  return { state, message: 'Day 7 — the garden is thriving. Water the Moonmelons for Festival Day 10!' };
}

export { CROPS, emptyPlot };
