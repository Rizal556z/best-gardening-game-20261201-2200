// Sunpetal Acres — crop catalogue: six original crops on different payoff schedules.
// days: days of watered growth to mature. cost: seed price in coins. sell: market price.
// The slow, expensive crops pay far more per day — if the season lets them finish.
export const CROPS = {
  sproutleaf: {
    id: 'sproutleaf', name: 'Sproutleaf', days: 2, cost: 2, sell: 5,
    leaf: '#5da83c', fruit: '#a8e063', blurb: 'Quick and thrifty — ready in 2 days.',
  },
  goldroot: {
    id: 'goldroot', name: 'Goldroot', days: 3, cost: 4, sell: 11,
    leaf: '#3f8f2f', fruit: '#f5a623', blurb: 'Golden roots, steady earner.',
  },
  cloudberry: {
    id: 'cloudberry', name: 'Cloudberry', days: 3, cost: 6, sell: 16,
    leaf: '#4c9a44', fruit: '#8e6cc8', blurb: 'Sweet purple berries in 3 days.',
  },
  starbean: {
    id: 'starbean', name: 'Starbean', days: 4, cost: 8, sell: 24,
    leaf: '#2f7d33', fruit: '#ffd94a', blurb: 'Climbing vines, star-shaped pods.',
  },
  emberpepper: {
    id: 'emberpepper', name: 'Ember Pepper', days: 4, cost: 10, sell: 30,
    leaf: '#2e7d32', fruit: '#e2483d', blurb: 'Hot peppers, worth the wait.',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', days: 6, cost: 15, sell: 55,
    leaf: '#2e7d32', fruit: '#7fc97f', blurb: 'Slow giant — sells DOUBLE on Festival Day 10.',
  },
};

export const CROP_ORDER = ['sproutleaf', 'goldroot', 'cloudberry', 'starbean', 'emberpepper', 'moonmelon'];

/** Growth stage 0..4 for a plot: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 mature. */
export function growthStage(plot) {
  const crop = CROPS[plot.crop];
  if (!crop || plot.growth >= crop.days) return 4;
  const frac = plot.growth / crop.days;
  if (frac <= 0) return 0;
  if (frac < 0.4) return 1;
  if (frac < 0.75) return 2;
  return 3;
}

export function isMature(plot) {
  return plot.crop && plot.growth >= CROPS[plot.crop].days;
}
