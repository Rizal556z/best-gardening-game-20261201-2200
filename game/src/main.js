// Sunpetal Acres — game wiring: the HUD (calendar, tools, seed shop, inventories),
// the day/night cycle, the title and season-summary screens, and the render loop.
import { CROPS, CROP_ORDER } from './crops.js';
import { FESTIVAL_DAY, FESTIVAL_CROP, MAX_WATER, SEASON_DAYS, newGame, seasonGrade, sellPrice } from './state.js';
import { drawGarden, plotRect } from './render.js';
import { buySeed, bindKeyboard, describePlot, endDayAction, makeUi, plotAt, sellHarvest, useToolOnPlot } from './input.js';
import { setMuted, sfx } from './audio.js';
import { stageDemo } from './demo.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state;
let statusMessage = 'Welcome to Sunpetal Acres. Pick a tool and click a garden bed.';
const ui = makeUi();

if (shot) {
  const staged = stageDemo(shot);
  state = staged.state;
  statusMessage = staged.message;
} else {
  state = newGame();
}

const canvas = $('garden');
const TOOLS = [
  { id: 'hand', name: 'Hand (inspect)', key: 'Q', color: '#f2c9a0' },
  { id: 'plant', name: 'Plant seeds', key: '1–6', color: '#5da83c' },
  { id: 'water', name: 'Watering Can', key: 'W', color: '#4a90c2' },
  { id: 'harvest', name: 'Harvest Basket', key: 'E', color: '#f5a623' },
  { id: 'compost', name: 'Compost', key: 'C', color: '#8a6a35' },
];

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function setStatus(msg) {
  statusMessage = msg;
  $('status-text').textContent = msg;
}

function renderCalendar() {
  const cal = $('calendar');
  cal.innerHTML = '';
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    if (d < state.day || state.over) cell.classList.add('past');
    if (d === state.day && !state.over) cell.classList.add('today');
    if (d === FESTIVAL_DAY) cell.classList.add('festival');
    const weather = state.forecast[d - 1];
    const icon = d === FESTIVAL_DAY ? '🎪' : weather === 'rain' ? '🌧' : '☀';
    const label = d === FESTIVAL_DAY ? 'Fest!' : weather === 'rain' ? 'Rain' : 'Sun';
    cell.innerHTML = `<span class="dnum">${d}</span><span class="wic">${icon}</span> ${label}`;
    cal.appendChild(cell);
  }
  const frost = document.createElement('div');
  frost.className = 'cal-day frost';
  frost.innerHTML = '<span class="dnum">15</span><span class="wic">❄</span> Frost';
  cal.appendChild(frost);
}

function renderTools() {
  const list = $('tool-list');
  list.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn' + (state.tool === tool.id ? ' active' : '');
    btn.innerHTML = `<span class="swatch" style="background:${tool.color}"></span>${tool.name}<span class="key">${tool.key}</span>`;
    btn.addEventListener('click', () => {
      state.tool = tool.id;
      refresh();
    });
    list.appendChild(btn);
  }
  $('compost-btn').classList.toggle('active', state.tool === 'compost');
}

function renderSeedShop() {
  const shop = $('seed-shop');
  shop.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const btn = document.createElement('button');
    btn.className = 'seed-btn' + (state.tool === 'plant' && state.selectedSeed === id ? ' active' : '');
    btn.disabled = state.coins < crop.cost;
    btn.innerHTML = `<span class="swatch" style="background:${crop.fruit}"></span>${crop.name} <span class="price">${crop.cost}🪙 · ${crop.days}d</span><span class="key">×${state.seeds[id]}</span>`;
    btn.title = crop.blurb;
    btn.addEventListener('click', () => {
      if (state.seeds[id] > 0) {
        state.selectedSeed = id;
        state.tool = 'plant';
        refresh();
      } else {
        const res = buySeed(state, id);
        toast(res.msg);
        setStatus(res.msg);
        refresh();
      }
    });
    shop.appendChild(btn);
  }
}

function renderInventories() {
  const seedsEl = $('seed-inventory');
  seedsEl.innerHTML = '';
  let anySeed = false;
  for (const id of CROP_ORDER) {
    const n = state.seeds[id];
    if (n <= 0) continue;
    anySeed = true;
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `<span class="swatch" style="background:${crop.fruit}"></span>${crop.name}<span class="sub">${crop.sell}🪙</span><span class="count">× ${n}</span>`;
    seedsEl.appendChild(row);
  }
  if (!anySeed) seedsEl.innerHTML = '<div class="inv-empty">No seeds left — buy more in the Seed Shop.</div>';

  const harvEl = $('harvest-inventory');
  harvEl.innerHTML = '';
  let anyHarvest = false;
  let totalValue = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    anyHarvest = true;
    const crop = CROPS[id];
    const price = sellPrice(crop, state.day);
    totalValue += n * price;
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `<span class="swatch" style="background:${crop.fruit}"></span>${crop.name}<span class="sub">${price}🪙</span><span class="count">× ${n}</span>`;
    harvEl.appendChild(row);
  }
  if (!anyHarvest) harvEl.innerHTML = '<div class="inv-empty">Basket is empty — harvest ripe crops.</div>';
  $('sell-btn').disabled = !anyHarvest;
  $('sell-hint').textContent = anyHarvest
    ? `Basket is worth ${totalValue} coins today${state.day === FESTIVAL_DAY ? ' — Festival Day! Moonmelons pay double!' : ''}.`
    : '';
}

function renderHeader() {
  $('day-num').textContent = state.over ? SEASON_DAYS : state.day;
  $('season-name').textContent = 'Springtide';
  $('weather-now').textContent = state.over
    ? 'Frost'
    : state.forecast[state.day - 1] === 'rain' ? 'Rainy' : 'Sunny';
  $('coins').textContent = state.coins;
  $('water').textContent = state.water;
  $('mute-btn').textContent = state.muted ? '♪ Off' : '♪ On';
  $('end-day-btn').disabled = state.over || !state.started;
  $('festival-label').textContent = state.day === FESTIVAL_DAY
    ? 'TODAY! Moonmelon ×2'
    : `Day ${FESTIVAL_DAY} · Moonmelon`;
}

function refresh() {
  renderHeader();
  renderCalendar();
  renderTools();
  renderSeedShop();
  renderInventories();
  $('status-text').textContent = statusMessage;
}

function showSummary() {
  const grade = seasonGrade(state);
  $('summary-line').textContent = `Springtide has ended — the frost came after Day ${SEASON_DAYS}.`;
  $('summary-stats').innerHTML =
    `🪙 <b>${state.coins}</b> coins in hand &nbsp;·&nbsp; 🌾 <b>${state.harvestedTotal}</b> crops harvested<br>` +
    `💰 <b>${state.earnedTotal}</b> coins earned at market &nbsp;·&nbsp; 🌱 <b>${state.plantedTotal}</b> seeds planted<br>` +
    `🧺 <b>${state.soldTotal}</b> crops sold`;
  $('summary-grade').textContent = `Season grade: ${grade}`;
  $('summary-screen').classList.remove('hidden');
  if (state.day === FESTIVAL_DAY) sfx.festival();
}

function showNight(raining, done) {
  const veil = $('night-veil');
  $('night-text').textContent = raining
    ? `Night falls… rain waters the garden ☔`
    : `Night falls… Day ${state.day} of ${SEASON_DAYS}`;
  veil.classList.remove('hidden');
  ui.raining = raining;
  setTimeout(() => {
    veil.classList.add('hidden');
    ui.raining = false;
    done();
  }, 1400);
}

// ---- events ----
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  ui.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
  ui.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  const i = plotAt(canvas, e.clientX, e.clientY);
  ui.hoverPlot = i;
  $('plot-info').textContent = i >= 0 ? describePlot(state, i) : '';
});
canvas.addEventListener('mouseleave', () => {
  ui.hoverPlot = -1;
  ui.mouse.x = -1;
  ui.mouse.y = -1;
  $('plot-info').textContent = '';
});
canvas.addEventListener('click', (e) => {
  if (!state.started || state.over) return;
  const i = plotAt(canvas, e.clientX, e.clientY);
  if (i < 0) return;
  const res = useToolOnPlot(state, i);
  if (!res.ok) sfx.error();
  toast(res.msg);
  setStatus(res.msg);
  refresh();
});

$('compost-btn').addEventListener('click', () => {
  state.tool = 'compost';
  refresh();
  setStatus('Compost selected — click a plot to feed its soil (2 coins).');
});
$('sell-btn').addEventListener('click', () => {
  const res = sellHarvest(state);
  if (!res.ok) sfx.error();
  toast(res.msg);
  setStatus(res.msg);
  refresh();
});
$('mute-btn').addEventListener('click', () => {
  state.muted = !state.muted;
  setMuted(state.muted);
  refresh();
});
$('end-day-btn').addEventListener('click', () => {
  if (!state.started || state.over) return;
  endDayAction(state, showNight, (raining) => {
    if (state.over) {
      refresh();
      showSummary();
      setStatus('The season is over — see your harvest summary!');
    } else {
      let msg = `Day ${state.day} begins.`;
      if (raining) msg += ' Overnight rain watered every bed and refilled the barrel!';
      else msg += ' The barrel refilled a little overnight.';
      if (state.day === FESTIVAL_DAY) {
        msg += ' 🎪 FESTIVAL DAY — Moonmelons sell for DOUBLE today!';
        sfx.festival();
      }
      setStatus(msg);
      toast(msg);
      refresh();
    }
  });
});
$('start-btn').addEventListener('click', () => {
  state.started = true;
  $('title-screen').classList.add('hidden');
  sfx.dawn();
  setStatus('Day 1 — plant your first seeds, then water them!');
  refresh();
});
$('again-btn').addEventListener('click', () => {
  const seed = (Date.now() % 100000) | 0;
  state = newGame(seed);
  state.started = true;
  $('summary-screen').classList.add('hidden');
  setStatus('A new season begins — plant your first seeds!');
  refresh();
});

bindKeyboard(state, refresh, $('end-day-btn'));

// The render loop: the garden is always alive (swaying leaves, ripe sparkles).
function frame(now) {
  ui.time = now;
  drawGarden(canvas, state, ui);
  requestAnimationFrame(frame);
}

if (shot) {
  $('title-screen').classList.add('hidden');
  if (shot === 'season') showSummary();
}
refresh();
requestAnimationFrame(frame);
