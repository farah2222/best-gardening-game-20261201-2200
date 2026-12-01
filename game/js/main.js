// Bloomstead — entry point: game loop, input, day cycle and screens.
// Bootstraps state + renderer + sound + DOM interface and ties them together.
import { CROPS, cropById, seasonForDay, dayInSeason } from "./crops.js";
import { SoundEngine } from "./audio.js";
import {
  createState, DAY_LENGTH_MS, CAN_MAX, plotAt, activePlots, stageOf,
  plantSeed, waterPlot, harvestPlot, sellAll, buySeed, buyUpgrade, shooPest,
  advanceDay, refreshQuests, updateQuests, applyShotPreset, logLine, addXp,
} from "./state.js";
import { drawGarden, plotRect, burstAt, floatText, CANVAS_W, CANVAS_H } from "./render.js";
import { buildSeedShop, buildUpgrades, refreshHud, toast } from "./ui.js";

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
const state = createState();
const sound = new SoundEngine();
let lastTime = performance.now();
let hudTimer = 0;
let daySummaryShown = false;

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");

function pickSeed(id, evt) {
  const crop = cropById(id);
  if (!crop) return;
  // Shift-click or double-click on a seed buys one instead of selecting it.
  if (evt && (evt.shiftKey || evt.buy)) { onBuySeed(id); return; }
  if (state.level < crop.unlockLevel) {
    toast(crop.name + " unlocks at level " + crop.unlockLevel + ".");
    sound.error();
    return;
  }
  state.selectedSeed = id;
  state.tool = "hand";
  buildSeedShop(state, pickSeed);
  refreshHud(state);
}

function onBuySeed(id) {
  const res = buySeed(state, id);
  if (!res.ok) { toast(res.why); sound.error(); return; }
  sound.sell();
  buildSeedShop(state, pickSeed);
  refreshHud(state);
}

function onBuyUpgrade(id) {
  const res = buyUpgrade(state, id);
  if (!res.ok) { toast(res.why); sound.error(); return; }
  sound.levelUp();
  toast("Bought " + id + "! 🎉");
  buildUpgrades(state, onBuyUpgrade);
  refreshHud(state);
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (CANVAS_W / rect.width),
    y: (evt.clientY - rect.top) * (CANVAS_H / rect.height),
  };
}

function plotFromPos(x, y) {
  for (const plot of activePlots(state)) {
    const r = plotRect(plot);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return plot;
  }
  return null;
}

function pondHit(x, y) {
  return x >= 654 && x <= 826 && y >= 606 && y <= 662;
}

function handlePlotClick(plot, pos) {
  if (plot.pest) {
    const res = shooPest(state, plot);
    if (res.ok) {
      sound.shoo();
      burstAt(state, plot, "#ffd94d", 10);
      floatText(state, pos.x, pos.y - 20, "Shooed!", "#fff");
    }
    refreshHud(state);
    return;
  }
  if (state.tool === "water") {
    const res = waterPlot(state, plot);
    if (!res.ok) { toast(res.why); sound.error(); return; }
    sound.water();
    burstAt(state, plot, "#7cc4f5", 14);
    plot.wiggle = 1;
    refreshHud(state);
    return;
  }
  if (plot.cropId && stageOf(plot) >= 4) {
    const res = harvestPlot(state, plot);
    if (!res.ok) { toast(res.why); sound.error(); return; }
    sound.harvest();
    burstAt(state, plot, "#ffd94d", 18);
    floatText(state, pos.x, pos.y - 24, "+1 " + res.crop.name, "#ffd94d");
    updateQuests(state);
    refreshHud(state);
    return;
  }
  if (!plot.cropId) {
    const res = plantSeed(state, plot, state.selectedSeed);
    if (!res.ok) { toast(res.why); sound.error(); return; }
    sound.plant();
    burstAt(state, plot, "#9fd8a0", 12);
    plot.wiggle = 1;
    updateQuests(state);
    buildSeedShop(state, pickSeed);
    refreshHud(state);
    return;
  }
  toast("Still growing — water it and wait for tomorrow.");
}

canvas.addEventListener("click", (evt) => {
  if (!state.started || state.paused) return;
  sound.ensure();
  const pos = canvasPos(evt);
  if (pondHit(pos.x, pos.y)) {
    if (state.water >= state.canMax) { toast("The can is already full."); return; }
    state.water = state.canMax;
    sound.water();
    burstAt(state, { row: 3, col: 5 }, "#7cc4f5", 16);
    toast("💧 Can refilled at the pond!");
    refreshHud(state);
    return;
  }
  const plot = plotFromPos(pos.x, pos.y);
  if (plot) handlePlotClick(plot, pos);
});

canvas.addEventListener("mousemove", (evt) => {
  const pos = canvasPos(evt);
  state.mouse.x = pos.x;
  state.mouse.y = pos.y;
  state.mouse.inside = true;
  state.hover = plotFromPos(pos.x, pos.y);
});
canvas.addEventListener("mouseleave", () => {
  state.mouse.inside = false;
  state.hover = null;
});

document.getElementById("toolWater").addEventListener("click", () => {
  state.tool = "water";
  refreshHud(state);
});
document.getElementById("toolHand").addEventListener("click", () => {
  state.tool = "hand";
  refreshHud(state);
});
document.getElementById("sellAllBtn").addEventListener("click", () => {
  const res = sellAll(state);
  if (!res.ok) { toast(res.why); sound.error(); return; }
  sound.sell();
  toast("Sold " + res.count + " crops for 🪙 " + res.total + "!");
  updateQuests(state);
  refreshHud(state);
});

document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("resumeBtn").addEventListener("click", togglePause);
document.getElementById("restartBtn").addEventListener("click", restartGame);
document.getElementById("againBtn").addEventListener("click", () => {
  document.getElementById("summaryScreen").classList.add("hidden");
  state.paused = false;
});

function startGame() {
  sound.ensure();
  sound.startPad();
  state.started = true;
  document.getElementById("titleScreen").classList.add("hidden");
  logLine(state, "🌱 Welcome to Bloomstead! Plant your first seeds.");
  refreshQuests(state);
  refreshHud(state);
  toast("Plant seeds, water them, harvest at the glow! 🌻");
}

function togglePause() {
  if (!state.started) return;
  state.paused = !state.paused;
  document.getElementById("pauseScreen").classList.toggle("hidden", !state.paused);
}

function restartGame() {
  const fresh = createState();
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  document.getElementById("pauseScreen").classList.add("hidden");
  document.getElementById("summaryScreen").classList.add("hidden");
  document.getElementById("titleScreen").classList.remove("hidden");
  daySummaryShown = false;
  buildSeedShop(state, pickSeed);
  buildUpgrades(state, onBuyUpgrade);
  refreshHud(state);
}

window.addEventListener("keydown", (evt) => {
  if (evt.key >= "1" && evt.key <= "6") {
    const crop = CROPS[Number(evt.key) - 1];
    if (crop) pickSeed(crop.id);
  } else if (evt.key === "w" || evt.key === "W") {
    state.tool = "water";
    refreshHud(state);
  } else if (evt.key === "q" || evt.key === "Q") {
    state.tool = "hand";
    refreshHud(state);
  } else if (evt.key === " ") {
    evt.preventDefault();
    if (state.started && !state.paused && state.hover) {
      const pos = { x: state.mouse.x, y: state.mouse.y };
      state.tool = "water";
      handlePlotClick(state.hover, pos);
    }
  } else if (evt.key === "p" || evt.key === "P") {
    togglePause();
  } else if (evt.key === "m" || evt.key === "M") {
    sound.setMuted(!sound.muted);
    toast(sound.muted ? "🔇 Sound muted" : "🔊 Sound on");
  } else if (evt.key === "r" || evt.key === "R") {
    restartGame();
  }
});

// Seed-shop buttons handle their own clicks (select, shift/double-click buys)
// in ui.js's buildSeedShop; nothing delegated here, so a rebuild of the
// shop never leaves a click handler pointing at a detached button.

function endOfDay() {
  const before = seasonForDay(state.day).name;
  const res = advanceDay(state);
  updateQuests(state);
  const after = res.season.name;
  if (after !== before) {
    toast(res.season.icon + " " + after + " has arrived! " + cropById(res.season.favourite).name + " loves it here.");
    sound.levelUp();
  } else if (res.weather === "rain") {
    toast("☔ Rain overnight — every plot is watered!");
    sound.rain();
  } else {
    toast("🌅 Day " + state.day + " begins — " + res.season.name + ", " + res.weather + ".");
  }
  // Season summary every 4 seasons (a full year).
  if (state.day % (7 * 4) === 1 && state.day > 1 && !daySummaryShown) {
    daySummaryShown = true;
    const s = state.stats;
    document.getElementById("summaryText").textContent =
      "A full year in Bloomstead! You planted " + s.planted + " seeds, harvested " + s.harvested +
      " crops and earned 🪙" + s.earned + " from sales. You are level " + state.level + " — the garden keeps growing.";
    document.getElementById("summaryScreen").classList.remove("hidden");
    state.paused = true;
  }
  refreshHud(state);
}

function frame(now) {
  const dt = Math.min(100, now - lastTime);
  lastTime = now;
  const t = now / 1000;

  if (state.started && !state.paused) {
    state.dayClockMs += dt;
    if (state.dayClockMs >= DAY_LENGTH_MS) {
      state.dayClockMs -= DAY_LENGTH_MS;
      endOfDay();
    }
    // Rain drops
    if (state.weather === "rain") {
      if (state.rainDrops.length < 60 && Math.random() < 0.6) {
        state.rainDrops.push({ x: Math.random() * CANVAS_W, y: -10 });
      }
    }
  }
  for (const d of state.rainDrops) d.y += dt * 0.45;
  state.rainDrops = state.rainDrops.filter((d) => d.y < CANVAS_H + 20);

  // Particles and floats
  for (const p of state.particles) {
    p.x += p.vx * (dt / 1000);
    p.y += p.vy * (dt / 1000);
    p.vy += 60 * (dt / 1000);
    p.life -= dt / 1000;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= dt * 0.05;
    f.life -= dt / 1000;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const plot of state.plots) {
    if (plot.wiggle > 0) plot.wiggle = Math.max(0, plot.wiggle - dt / 500);
  }

  drawGarden(ctx, state, t);

  hudTimer += dt;
  if (hudTimer > 500) {
    hudTimer = 0;
    refreshHud(state);
  }
  requestAnimationFrame(frame);
}

// ---- boot ----
buildSeedShop(state, pickSeed);
buildUpgrades(state, onBuyUpgrade);
refreshQuests(state);
refreshHud(state);
logLine(state, "🌱 Welcome to Bloomstead!");

if (shot) {
  applyShotPreset(state, shot);
  if (shot !== "start") document.getElementById("titleScreen").classList.add("hidden");
  refreshHud(state);
  buildSeedShop(state, pickSeed);
  buildUpgrades(state, onBuyUpgrade);
  // Let the first frame paint, then signal readiness for screenshots.
  setTimeout(() => { window.__bloomsteadReady = true; }, 600);
} else {
  window.__bloomsteadReady = true;
}

requestAnimationFrame(frame);
