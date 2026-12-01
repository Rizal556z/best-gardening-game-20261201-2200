// Sunpetal Acres — canvas renderer: beds, crops at five growth stages, the gardener
// with her watering can, the rain barrel, and the little animations that make the
// garden feel alive. All art is drawn in code; there are no image files.
import { CROPS, growthStage, isMature } from './crops.js';
import { BED_COUNT, PLOTS_PER_BED } from './state.js';

export const CANVAS_W = 720;
export const CANVAS_H = 600;

const BED_X = 48;
const BED_W = 624;
const BED_Y = [64, 214, 364];
const BED_H = 118;
const PLOT_W = 70;
const PLOT_H = 96;
const GAP = 6;

/** Pixel rect of plot `index` (0..23) for hit-testing and drawing. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: BED_X + 8 + col * (PLOT_W + GAP),
    y: BED_Y[bed] + 11,
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Deterministic grass speckles, fixed once so the frame does not shimmer. */
const SPECKLES = [];
{
  let s = 987654321;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    SPECKLES.push({ x: rnd() * CANVAS_W, y: rnd() * CANVAS_H, r: 1 + rnd() * 2.2, g: rnd() });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at its growth stage inside a plot rect. */
function drawCrop(ctx, crop, stage, cx, baseY, t, wilted) {
  const sway = Math.sin(t / 700 + cx * 0.13) * (stage >= 2 ? 2.5 : 1);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (wilted) ctx.globalAlpha = 0.85;
  const leafCol = wilted ? '#8a7a4a' : crop.leaf;
  const fruitCol = wilted ? '#9a8a5a' : crop.fruit;

  if (stage === 0) {
    // Seeds: three dots nestled in the soil.
    ctx.fillStyle = wilted ? '#6a5a3a' : '#e8d27a';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.arc(dx, -4, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leafCol; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
    leaf(ctx, 0, -12, 13, -0.7, leafCol);
    leaf(ctx, 0, -12, 13, 0.7, leafCol);
  } else {
    // Growing stem with leaves; the plant gets taller and fuller with stage.
    const h = stage === 2 ? 26 : stage === 3 ? 38 : 44;
    ctx.strokeStyle = leafCol; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -h / 2, 0, -h); ctx.stroke();
    leaf(ctx, 0, -h * 0.45, 18, -0.8, leafCol);
    leaf(ctx, 0, -h * 0.65, 18, 0.8, leafCol);
    if (stage >= 3) {
      leaf(ctx, 0, -h * 0.8, 15, -1.3, leafCol);
      leaf(ctx, 0, -h * 0.85, 15, 1.3, leafCol);
    }
    if (stage === 3) {
      // Buds: the crop is almost ripe.
      ctx.fillStyle = fruitCol;
      ctx.beginPath(); ctx.arc(-7, -h - 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7, -h - 4, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 4) drawFruit(ctx, crop, h, fruitCol, t);
  }
  ctx.restore();
}

/** The ripe fruit or flower that makes each crop recognisable. */
function drawFruit(ctx, crop, h, fruitCol, t) {
  ctx.fillStyle = fruitCol;
  switch (crop.id) {
    case 'sproutleaf': {
      ctx.beginPath(); ctx.arc(0, -h - 8, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9f29b';
      ctx.beginPath(); ctx.arc(-4, -h - 10, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, -h - 6, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'goldroot': {
      ctx.fillStyle = '#f5a623';
      ctx.beginPath(); ctx.ellipse(0, -h - 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d98a12'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-5, -h - 10); ctx.lineTo(5, -h - 10); ctx.stroke();
      break;
    }
    case 'cloudberry': {
      for (const [dx, dy, r] of [[-9, -h - 4, 5.5], [8, -h - 8, 5.5], [0, -h - 14, 6], [-2, -h + 2, 4.5]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#d9c8f5';
      ctx.beginPath(); ctx.arc(0, -h - 15, 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'starbean': {
      ctx.save();
      ctx.translate(0, -h - 10);
      for (let i = 0; i < 5; i++) {
        ctx.rotate(Math.PI * 2 / 5);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3.5, -11); ctx.lineTo(-3.5, -11); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.beginPath(); ctx.arc(10, -h + 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-11, -h + 4, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'emberpepper': {
      for (const dx of [-10, 9]) {
        ctx.save(); ctx.translate(dx, -h - 2); ctx.rotate(dx < 0 ? -0.5 : 0.5);
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'moonmelon': {
      ctx.fillStyle = '#7fc97f';
      ctx.beginPath(); ctx.arc(0, -h + 2, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4e9a4e'; ctx.lineWidth = 2;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(dx, -h - 13); ctx.quadraticCurveTo(dx + 3, -h + 2, dx, -h + 17); ctx.stroke();
      }
      ctx.fillStyle = '#e8f5d8';
      ctx.beginPath(); ctx.arc(-6, -h - 2, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default:
      ctx.beginPath(); ctx.arc(0, -h - 6, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Ripe sparkle.
  const tw = (Math.sin(t / 180) + 1) / 2;
  ctx.fillStyle = `rgba(255, 255, 220, ${0.35 + tw * 0.5})`;
  ctx.beginPath(); ctx.arc(-14, -h - 16, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(15, -h - 18, 1.8, 0, Math.PI * 2); ctx.fill();
}

/** The gardener, standing on the path with her watering can in hand. */
function drawGardener(ctx, state, t, mouse) {
  const gx = 92;
  const gy = 548;
  const watering = state.tool === 'water';
  ctx.save();
  ctx.translate(gx, gy);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Legs and dress.
  ctx.fillStyle = '#5b7fa6';
  ctx.fillRect(-14, -34, 11, 34);
  ctx.fillRect(3, -34, 11, 34);
  ctx.fillStyle = '#e26d9c';
  roundRect(ctx, -20, -62, 40, 34, 10); ctx.fill();
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, -13, -56, 26, 22, 6); ctx.fill();
  // Arms: one holds the can.
  ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -52); ctx.lineTo(-30, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -52); ctx.lineTo(30, -38); ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -76, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(0, -84, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -86, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e26d9c';
  ctx.fillRect(-11, -88, 22, 4);
  // Eyes.
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(-5, -77, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -77, 1.8, 0, Math.PI * 2); ctx.fill();
  // The watering can, held out in front.
  const tilt = watering ? -0.35 + Math.sin(t / 300) * 0.05 : -0.08;
  ctx.save();
  ctx.translate(34, -36);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4a90c2';
  roundRect(ctx, -12, -12, 30, 24, 5); ctx.fill();
  ctx.fillStyle = '#35719e';
  ctx.fillRect(-12, -12, 30, 6);
  ctx.strokeStyle = '#35719e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(30, -16); ctx.stroke();
  ctx.fillStyle = '#7fb8dd';
  ctx.beginPath(); ctx.arc(31, -17, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#35719e'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(-2, -12, 9, Math.PI, 0); ctx.stroke();
  ctx.restore();
  // Droplets when the can is in hand.
  if (watering) {
    ctx.fillStyle = 'rgba(127, 184, 221, 0.9)';
    for (let i = 0; i < 4; i++) {
      const ph = ((t / 320) + i * 0.25) % 1;
      ctx.beginPath();
      ctx.arc(128 + ph * 6, -46 + ph * 52, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // A floating can follows the mouse while the watering tool is active.
  if (watering && mouse && mouse.x > 0 && mouse.y > 0 && mouse.y < 480) {
    ctx.save();
    ctx.translate(mouse.x, mouse.y - 18);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#4a90c2';
    roundRect(ctx, -11, -9, 26, 19, 4); ctx.fill();
    ctx.strokeStyle = '#35719e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(24, -12); ctx.stroke();
    ctx.fillStyle = '#7fb8dd';
    ctx.beginPath(); ctx.arc(25, -13, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/** The rain barrel at the path's far end, its level showing the water left. */
function drawBarrel(ctx, state) {
  const bx = 648;
  const by = 500;
  const level = state.water / 16;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(0, 48, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a35';
  roundRect(ctx, -26, -46, 52, 92, 8); ctx.fill();
  ctx.fillStyle = '#6a4c26';
  ctx.fillRect(-26, -46, 52, 8);
  ctx.fillRect(-26, 30, 52, 8);
  // Water inside.
  const waterH = 78 * level;
  ctx.fillStyle = '#5aa9e0';
  ctx.fillRect(-22, 38 - waterH, 44, waterH);
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BARREL', 0, -54);
  ctx.fillStyle = '#3a2a18';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${state.water}/16`, 0, 62);
  ctx.restore();
}

export function drawGarden(canvas, state, ui) {
  const ctx = canvas.getContext('2d');
  const t = ui.time;
  const { width: W, height: H } = canvas;

  // Grass.
  const grass = ctx.createLinearGradient(0, 0, 0, H);
  grass.addColorStop(0, '#a5d46e');
  grass.addColorStop(1, '#8cc35c');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, W, H);
  for (const s of SPECKLES) {
    ctx.fillStyle = s.g > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,120,40,0.12)';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }

  // Wooden fence along the top.
  ctx.fillStyle = '#a97e4f';
  ctx.fillRect(0, 8, W, 10);
  for (let x = 20; x < W; x += 60) {
    ctx.fillRect(x, 0, 14, 34);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 7, -6); ctx.lineTo(x + 14, 0); ctx.closePath(); ctx.fill();
  }
  // Sun.
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath(); ctx.arc(668, 44, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,122,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t / 4000;
    ctx.beginPath();
    ctx.moveTo(668 + Math.cos(a) * 26, 44 + Math.sin(a) * 26);
    ctx.lineTo(668 + Math.cos(a) * 33, 44 + Math.sin(a) * 33);
    ctx.stroke();
  }

  // Beds.
  const bedNames = ['Bed A', 'Bed B', 'Bed C'];
  for (let b = 0; b < BED_COUNT; b++) {
    const y = BED_Y[b];
    ctx.fillStyle = '#7a5a35';
    roundRect(ctx, BED_X - 6, y - 6, BED_W + 12, BED_H + 12, 12); ctx.fill();
    ctx.fillStyle = '#8a6a42';
    roundRect(ctx, BED_X, y, BED_W, BED_H, 9); ctx.fill();
    // Bed sign.
    ctx.fillStyle = '#f7e8c8';
    roundRect(ctx, 6, y + BED_H / 2 - 14, 34, 28, 6); ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bedNames[b], 23, y + BED_H / 2 + 4);
    for (let c = 0; c < PLOTS_PER_BED; c++) {
      const i = b * PLOTS_PER_BED + c;
      const plot = state.plots[i];
      const r = plotRect(i);
      // Soil: darker when wet.
      const soil = plot.moisture > 0 ? '#5d4126' : '#7d5a38';
      ctx.fillStyle = soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      roundRect(ctx, r.x, r.y + r.h - 10, r.w, 10, 5); ctx.fill();
      // Moisture dots.
      if (plot.moisture > 0) {
        ctx.fillStyle = '#7fb8dd';
        for (let d = 0; d < plot.moisture; d++) {
          ctx.beginPath(); ctx.arc(r.x + 10 + d * 12, r.y + 8, 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Fed soil sparkles.
      if (plot.fertility > 0) {
        ctx.fillStyle = '#c9f29b';
        ctx.font = '12px sans-serif';
        ctx.fillText('✦', r.x + r.w - 12, r.y + 14);
      }
      if (plot.crop) {
        const crop = CROPS[plot.crop];
        const stage = growthStage(plot);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 12, t, plot.wilted);
        if (plot.wilted) {
          ctx.fillStyle = '#fff3d6';
          ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
          ctx.fillText('WILTED', r.x + r.w / 2, r.y + 16);
        } else if (isMature(plot)) {
          ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 4]);
          roundRect(ctx, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 8); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      // Hover highlight.
      if (ui.hoverPlot === i) {
        ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 2.5;
        roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8); ctx.stroke();
      }
    }
  }

  // Path along the bottom, with flowers.
  ctx.fillStyle = '#e8d3a0';
  ctx.fillRect(0, 492, W, 108);
  ctx.fillStyle = 'rgba(180,140,80,0.5)';
  for (let x = 0; x < W; x += 46) {
    ctx.beginPath(); ctx.ellipse(x + 20, 540, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const [fx, col] of [[220, '#e26d9c'], [300, '#ffd94a'], [380, '#e26d9c'], [470, '#ffd94a'], [540, '#e26d9c']]) {
    ctx.fillStyle = col;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 6, 566 + Math.sin(a) * 6, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f5a623';
    ctx.beginPath(); ctx.arc(fx, 566, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  drawGardener(ctx, state, t, ui.mouse);
  drawBarrel(ctx, state);

  // Rain overlay.
  if (ui.raining) {
    ctx.strokeStyle = 'rgba(170, 210, 240, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 53 + t / 8) % (W + 40)) - 20;
      const ry = ((i * 97 + t / 5) % H);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
    }
  }
}
