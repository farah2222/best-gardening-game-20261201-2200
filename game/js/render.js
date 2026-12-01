// Bloomstead — canvas renderer. Every plant, bed, pest and drop of water
// is drawn with Canvas 2D paths; no images are loaded.
import { cropById, seasonForDay, dayInSeason, SEASONS } from "./crops.js";
import { activePlots, stageOf, DAY_LENGTH_MS } from "./state.js";

export const CANVAS_W = 860;
export const CANVAS_H = 700;

const BED_X = 60;
const BED_Y = 70;
const PLOT_W = 112;
const PLOT_H = 118;
const GAP_X = 14;
const GAP_Y = 16;

export function plotRect(plot) {
  return {
    x: BED_X + plot.col * (PLOT_W + GAP_X),
    y: BED_Y + plot.row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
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

function drawLeaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStem(ctx, x, yBase, height, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.quadraticCurveTo(x + 3, yBase - height * 0.6, x, yBase - height);
  ctx.stroke();
}

// Draw one crop at its growth stage. `t` is seconds, for gentle sway.
export function drawCrop(ctx, plot, cx, baseY, t) {
  const crop = cropById(plot.cropId);
  const stage = stageOf(plot);
  if (!crop || stage < 0) return;
  const sway = Math.sin(t * 1.4 + plot.row * 1.3 + plot.col * 0.7) * 2;
  const squash = 1 + Math.sin(t * 3 + plot.col) * 0.03 * (plot.wiggle || 0);

  if (stage === 0) {
    // A seed: two small dots tucked in the soil.
    ctx.fillStyle = "#5a3d1e";
    ctx.beginPath(); ctx.arc(cx - 6, baseY - 4, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, baseY - 3, 3, 0, Math.PI * 2); ctx.fill();
    return;
  }

  const h = stage === 1 ? 16 : stage === 2 ? 30 : stage === 3 ? 44 : 52;
  ctx.save();
  ctx.translate(sway, 0);
  ctx.scale(1, squash);
  drawStem(ctx, cx, baseY, h, crop.leaf);

  if (stage === 1) {
    drawLeaf(ctx, cx - 8, baseY - 10, 8, crop.leaf, -0.6);
    drawLeaf(ctx, cx + 8, baseY - 12, 8, crop.leaf, 0.6);
    ctx.fillStyle = "#7ed957";
    ctx.beginPath(); ctx.arc(cx, baseY - 16, 4, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    drawLeaf(ctx, cx - 12, baseY - 16, 11, crop.leaf, -0.7);
    drawLeaf(ctx, cx + 12, baseY - 18, 11, crop.leaf, 0.7);
    drawLeaf(ctx, cx - 6, baseY - 26, 8, "#5da24a", -0.3);
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(cx, baseY - h - 2, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    drawLeaf(ctx, cx - 14, baseY - 18, 12, crop.leaf, -0.7);
    drawLeaf(ctx, cx + 14, baseY - 20, 12, crop.leaf, 0.7);
    drawLeaf(ctx, cx - 8, baseY - 30, 9, "#5da24a", -0.3);
    const topY = baseY - h - 4;
    const glow = stage === 4;
    if (glow) {
      ctx.save();
      ctx.shadowColor = "#ffd94d";
      ctx.shadowBlur = 18;
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.arc(cx, topY, 17, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (crop.id === "goldenpumpkin" || crop.id === "moonmelon") {
      // Big round fruit resting low on the vine.
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.ellipse(cx, baseY - 14, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = crop.centre;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 8, baseY - 26); ctx.quadraticCurveTo(cx - 10, baseY - 12, cx - 8, baseY - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8, baseY - 26); ctx.quadraticCurveTo(cx + 10, baseY - 12, cx + 8, baseY - 2); ctx.stroke();
      ctx.fillStyle = crop.centre;
      ctx.beginPath(); ctx.arc(cx, topY, 4, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === "embercarrot") {
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.moveTo(cx - 9, topY - 4);
      ctx.quadraticCurveTo(cx, topY - 12, cx + 9, topY - 4);
      ctx.quadraticCurveTo(cx + 5, topY + 16, cx, topY + 20);
      ctx.quadraticCurveTo(cx - 5, topY + 16, cx - 9, topY - 4);
      ctx.fill();
      ctx.fillStyle = crop.centre;
      ctx.beginPath(); ctx.arc(cx - 3, topY + 2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 4, topY + 8, 1.6, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === "whisperherb") {
      ctx.fillStyle = crop.petal;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + t * 0.2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 9, topY + Math.sin(a) * 6, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.centre;
      ctx.beginPath(); ctx.arc(cx, topY, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Petalled flower (sunpetal, skyberry): petals around a centre.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillStyle = crop.petal;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 13, topY + Math.sin(a) * 13, 9, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.centre;
      ctx.beginPath(); ctx.arc(cx, topY, 9, 0, Math.PI * 2); ctx.fill();
      if (crop.id === "skyberry") {
        ctx.fillStyle = "#2f4f9e";
        ctx.beginPath(); ctx.arc(cx - 3, topY - 2, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 4, topY + 3, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (glow) {
      ctx.fillStyle = "#fff3b0";
      ctx.font = "bold 13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦ Ready! ✦", cx, baseY - h - 30);
    }
  }
  ctx.restore();
}

function drawPest(ctx, plot, cx, baseY, t) {
  const bob = Math.sin(t * 5 + plot.col) * 2;
  if (plot.pest === "aphid") {
    ctx.fillStyle = "#2b2118";
    ctx.beginPath(); ctx.arc(cx + 18, baseY - 22 + bob, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 26, baseY - 18 + bob, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b2118"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + 22, baseY - 26 + bob); ctx.lineTo(cx + 26, baseY - 32 + bob); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🐛 click to shoo!", cx, baseY - 40 + bob);
  } else {
    ctx.fillStyle = "#c98f4e";
    ctx.beginPath(); ctx.arc(cx + 20, baseY - 10 + bob, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#8a5a33";
    ctx.beginPath(); ctx.ellipse(cx + 30, baseY - 4 + bob, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🐌 click to shoo!", cx, baseY - 30 + bob);
  }
}

function drawPond(ctx, t) {
  const x = 660, y = 612, w = 160, h = 44;
  ctx.fillStyle = "#7a5a33";
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 22);
  ctx.fill();
  ctx.fillStyle = "#4aa3df";
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = y + 10 + i * 12;
    const off = Math.sin(t * 1.2 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(x + 18 + off, yy);
    ctx.quadraticCurveTo(x + 60, yy - 3, x + 140 - off, yy);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.font = "bold 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("💧 Pond — click to refill", x + w / 2, y + h + 18);
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Spout
  ctx.strokeStyle = "#7a8a99";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-38, -22); ctx.stroke();
  ctx.fillStyle = "#7a8a99";
  ctx.beginPath(); ctx.arc(-40, -24, 5, 0, Math.PI * 2); ctx.fill();
  // Body
  ctx.fillStyle = "#5b8def";
  roundRect(ctx, -18, -22, 40, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#3f6fc4";
  roundRect(ctx, -18, -6, 40, 8, 4);
  ctx.fill();
  // Handle
  ctx.strokeStyle = "#3f6fc4";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(24, -8, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  // Water drops
  ctx.fillStyle = "#9fd8ff";
  ctx.beginPath(); ctx.arc(-46, -14, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-52, -6, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawScarecrow(ctx, x, y, t) {
  const sway = Math.sin(t * 0.8) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = "#6e4526"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-26, -46); ctx.lineTo(26, -46); ctx.stroke();
  // Hat
  ctx.fillStyle = "#d9a441";
  ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(14, -64); ctx.lineTo(8, -78); ctx.lineTo(-8, -78); ctx.closePath(); ctx.fill();
  ctx.fillRect(-20, -66, 40, 4);
  // Head
  ctx.fillStyle = "#e8c88a";
  ctx.beginPath(); ctx.arc(0, -58, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath(); ctx.arc(-3.5, -60, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.5, -60, 1.6, 0, Math.PI * 2); ctx.fill();
  // Shirt
  ctx.fillStyle = "#c96a4a";
  ctx.beginPath(); ctx.moveTo(-24, -48); ctx.lineTo(24, -48); ctx.lineTo(14, -18); ctx.lineTo(-14, -18); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawGarden(ctx, state, t) {
  const season = seasonForDay(state.day);
  const w = CANVAS_W, h = CANVAS_H;

  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 200);
  skyGrad.addColorStop(0, season.sky);
  skyGrad.addColorStop(1, "#f6e8c8");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Sun / moon by time of day
  const dayFrac = state.dayClockMs / DAY_LENGTH_MS;
  const sunX = 60 + dayFrac * 700;
  const sunY = 60 - Math.sin(dayFrac * Math.PI) * 25;
  if (dayFrac < 0.85) {
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,77,0.5)"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d8d2b0";
    ctx.beginPath(); ctx.arc(sunX - 6, sunY - 4, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Distant hills and fence
  ctx.fillStyle = season.grass;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(200, 100, 430, 140);
  ctx.quadraticCurveTo(650, 175, 860, 120);
  ctx.lineTo(860, 220); ctx.lineTo(0, 220); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#a9805a";
  for (let x = 10; x < w; x += 46) {
    ctx.fillRect(x, 168, 8, 26);
  }
  ctx.fillRect(0, 176, w, 5);
  ctx.fillRect(0, 188, w, 5);

  // Lawn
  const lawnGrad = ctx.createLinearGradient(0, 200, 0, h);
  lawnGrad.addColorStop(0, season.grass);
  lawnGrad.addColorStop(1, "#4c7a3d");
  ctx.fillStyle = lawnGrad;
  ctx.fillRect(0, 200, w, h - 200);

  // Flower tufts on the lawn
  const tuftColors = ["#ff8fb3", "#ffd94d", "#c9a0ff", "#ffffff"];
  for (let i = 0; i < 14; i++) {
    const tx = 30 + ((i * 97) % 800);
    const ty = 225 + ((i * 53) % 60);
    ctx.fillStyle = tuftColors[i % tuftColors.length];
    ctx.beginPath(); ctx.arc(tx, ty, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 9, ty + 4, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Scarecrow (owned) and pond
  if (state.upgrades.scarecrow) drawScarecrow(ctx, 40, 640, t);
  drawPond(ctx, t);

  // Season label on the garden
  ctx.fillStyle = "rgba(43,33,24,0.75)";
  roundRect(ctx, 24, 16, 250, 34, 17);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 16px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(season.icon + " " + season.name + " · Day " + dayInSeason(state.day) + " of " + 7, 38, 38);
  ctx.font = "13px Trebuchet MS, sans-serif";
  const favText = "Favourite: " + (cropById(season.favourite) || {}).name;
  const favW = ctx.measureText(favText).width + 20;
  ctx.fillStyle = "rgba(43,33,24,0.55)";
  roundRect(ctx, 836 - favW, 22, favW, 24, 12);
  ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.textAlign = "right";
  ctx.fillText(favText, 836 - 10, 38);

  // Beds and plots
  const plots = activePlots(state);
  for (const plot of plots) {
    const r = plotRect(plot);
    const hovered = state.hover && state.hover.row === plot.row && state.hover.col === plot.col;
    ctx.fillStyle = hovered ? "#a06a3a" : "#8a5a33";
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
    ctx.fill();
    ctx.fillStyle = plot.watered >= plot.waterNeed && plot.cropId ? "#5f3d22" : season.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    // Soil furrows
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 16;
    if (plot.cropId) {
      drawCrop(ctx, plot, cx, baseY, t);
      if (plot.pest) drawPest(ctx, plot, cx, baseY, t);
      // Water drops indicator
      ctx.fillStyle = "#9fd8ff";
      ctx.font = "bold 13px Trebuchet MS, sans-serif";
      ctx.textAlign = "left";
      let drops = "";
      for (let i = 0; i < plot.waterNeed; i++) drops += i < plot.watered ? "💧" : "·";
      ctx.fillText(drops, r.x + 8, r.y + 16);
      // Crop name tag
      const crop = cropById(plot.cropId);
      ctx.fillStyle = "rgba(255,250,240,0.9)";
      ctx.font = "bold 11px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(crop.name, cx, r.y + r.h - 2);
    } else {
      ctx.fillStyle = "rgba(255,250,240,0.55)";
      ctx.font = "13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("empty plot", cx, baseY - 20);
      ctx.font = "20px Trebuchet MS, sans-serif";
      ctx.fillText("＋", cx, baseY - 38);
    }
    if (hovered) {
      ctx.strokeStyle = "#ffd94d";
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
      ctx.stroke();
    }
  }

  // Rain
  if (state.weather === "rain") {
    ctx.strokeStyle = "rgba(180,210,255,0.7)";
    ctx.lineWidth = 2;
    for (const d of state.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + 14);
      ctx.stroke();
    }
  }

  // Particles
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating texts (+coins, +XP)
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = "bold 16px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Day / night tint
  const nightFrac = dayFrac > 0.8 ? (dayFrac - 0.8) / 0.2 : 0;
  if (nightFrac > 0) {
    ctx.fillStyle = "rgba(20, 30, 80, " + (nightFrac * 0.35).toFixed(2) + ")";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, w, h);

  // Watering can in hand (drawn at the cursor when the water tool is active)
  if (state.tool === "water" && state.mouse.inside) {
    drawWateringCan(ctx, state.mouse.x, state.mouse.y, 1.15);
    ctx.fillStyle = "rgba(43,33,24,0.85)";
    roundRect(ctx, state.mouse.x + 18, state.mouse.y - 34, 96, 22, 11);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("💧 Watering Can", state.mouse.x + 26, state.mouse.y - 19);
  }

  // Hovered plot hint
  if (state.hover && state.mouse.inside) {
    const plot = state.hover;
    let hint = "";
    if (plot.pest) hint = "Click to shoo the pest!";
    else if (state.tool === "water" && plot.cropId) hint = "Click to water";
    else if (plot.cropId && stageOf(plot) >= 4) hint = "Click to harvest!";
    else if (plot.cropId) hint = cropById(plot.cropId).name + " · " + ["Seed", "Sprout", "Growing", "Mature", "Ready!"][stageOf(plot)];
    else hint = "Click to plant " + (cropById(state.selectedSeed) || {}).name;
    if (hint) {
      ctx.fillStyle = "rgba(43,33,24,0.85)";
      const tw = ctx.measureText(hint).width + 20;
      roundRect(ctx, state.mouse.x + 14, state.mouse.y + 18, tw, 24, 12);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px Trebuchet MS, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(hint, state.mouse.x + 24, state.mouse.y + 34);
    }
  }
}

// Spawn a burst of particles at a plot.
export function burstAt(state, plot, color, n) {
  const r = plotRect(plot);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  for (let i = 0; i < (n || 12); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 50;
    state.particles.push({
      x: cx, y: cy,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 3, color,
    });
  }
}

export function floatText(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || "#ffd94d", life: 1.1, maxLife: 1.1 });
}
