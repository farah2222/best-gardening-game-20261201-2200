// Bloomstead — game state: plots, wallet, inventory, quests, upgrades,
// weather and the day/season clock. Pure data + rules; no drawing here.
import { CROPS, QUEST_POOL, SEASONS, DAYS_PER_SEASON, PLOT_ROWS, PLOT_COLS, cropById, seasonForDay } from "./crops.js";

export const DAY_LENGTH_MS = 45000; // one in-game day lasts 45 seconds
export const CAN_MAX = 10;

export const UPGRADES = [
  { id: "bed", name: "Extra Bed", cost: 60, desc: "Adds a 5th row of plots to your garden.", max: 1 },
  { id: "sprinkler", name: "Sprinkler", cost: 90, desc: "Waters one dry plot each morning, free.", max: 1 },
  { id: "scarecrow", name: "Scarecrow", cost: 50, desc: "Pests visit far less often.", max: 1 },
  { id: "fertilizer", name: "Rich Compost", cost: 70, desc: "All crops grow 1 day faster.", max: 1 },
  { id: "bigcan", name: "Big Watering Can", cost: 45, desc: "Holds 16 water instead of 10.", max: 1 },
];

export function createPlot(row, col) {
  return {
    row, col, cropId: null, growth: 0, watered: 0, waterNeed: 0,
    pest: null, // "aphid" | "snail" | null
    plantedDay: 0, fertilized: false, wiggle: 0,
  };
}

export function createState() {
  const plots = [];
  for (let r = 0; r < PLOT_ROWS; r++) {
    for (let c = 0; c < PLOT_COLS; c++) plots.push(createPlot(r, c));
  }
  return {
    started: false,
    paused: false,
    day: 1,
    dayClockMs: 0, // milliseconds into the current day
    weather: "sunny", // sunny | rain | cloudy
    coins: 40,
    xp: 0,
    level: 1,
    water: CAN_MAX,
    canMax: CAN_MAX,
    plots,
    extraRow: false,
    inventory: {}, // cropId -> count
    seeds: { sunpetal: 3, embercarrot: 2 },
    selectedSeed: "sunpetal",
    tool: "hand", // hand | water
    upgrades: {},
    quests: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, shooed: 0,
             harvestedSunpetal: 0, harvestedGoldenpumpkin: 0 },
    log: [],
    particles: [],
    floats: [],
    rainDrops: [],
    hover: null, // {row, col}
    mouse: { x: -1, y: -1, inside: false },
    seasonAnnounced: "",
  };
}

export function xpForLevel(level) { return 40 + (level - 1) * 40; }

export function addXp(state, amount) {
  state.xp += amount;
  let leveled = false;
  while (state.xp >= xpForLevel(state.level)) {
    state.xp -= xpForLevel(state.level);
    state.level += 1;
    leveled = true;
  }
  return leveled;
}

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 8) state.log.length = 8;
}

export function plotAt(state, row, col) {
  return state.plots.find((p) => p.row === row && p.col === col) || null;
}

export function activePlots(state) {
  const rows = state.extraRow ? PLOT_ROWS + 1 : PLOT_ROWS;
  return state.plots.filter((p) => p.row < rows);
}

export function stageOf(plot) {
  const crop = cropById(plot.cropId);
  if (!crop) return -1;
  const total = effectiveGrowDays(plot, crop);
  const frac = Math.min(1, plot.growth / total);
  if (frac >= 1) return 4;
  if (frac >= 0.66) return 3;
  if (frac >= 0.33) return 2;
  if (frac > 0) return 1;
  return 0;
}

export function effectiveGrowDays(plot, crop) {
  let d = crop.growDays;
  if (plot.fertilized) d = Math.max(1, d - 1);
  return d;
}

export function canPlant(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: "Unknown seed." };
  if (state.level < crop.unlockLevel) return { ok: false, why: crop.name + " unlocks at level " + crop.unlockLevel + "." };
  if ((state.seeds[cropId] || 0) < 1) return { ok: false, why: "No " + crop.name + " seeds — buy some in the shop." };
  return { ok: true };
}

export function plantSeed(state, plot, cropId) {
  const check = canPlant(state, cropId);
  if (!check.ok) return check;
  if (plot.cropId) return { ok: false, why: "That plot is already planted." };
  const crop = cropById(cropId);
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.watered = 0;
  plot.waterNeed = crop.waterNeed;
  plot.pest = null;
  plot.plantedDay = state.day;
  plot.fertilized = !!state.upgrades.fertilizer;
  state.stats.planted += 1;
  addXp(state, 2);
  logLine(state, "Planted a " + crop.name + ".");
  return { ok: true };
}

export function waterPlot(state, plot) {
  if (state.water <= 0) return { ok: false, why: "The can is empty — refill at the pond!" };
  if (!plot.cropId) return { ok: false, why: "Nothing planted here to water." };
  if (plot.watered >= plot.waterNeed) return { ok: false, why: "This crop is already watered enough." };
  state.water -= 1;
  plot.watered += 1;
  state.stats.watered += 1;
  addXp(state, 1);
  return { ok: true };
}

export function harvestPlot(state, plot) {
  if (!plot.cropId) return { ok: false, why: "Nothing to harvest here." };
  if (stageOf(plot) < 4) return { ok: false, why: "Not ripe yet — keep watering it." };
  const crop = cropById(plot.cropId);
  state.inventory[crop.id] = (state.inventory[crop.id] || 0) + 1;
  state.stats.harvested += 1;
  const key = "harvested" + crop.name.replace(/\s/g, "");
  if (state.stats[key] !== undefined) state.stats[key] += 1;
  addXp(state, 4);
  logLine(state, "Harvested a " + crop.name + "! 🧺");
  plot.cropId = null;
  plot.growth = 0;
  plot.watered = 0;
  plot.waterNeed = 0;
  plot.pest = null;
  return { ok: true, crop };
}

export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(state.inventory)) {
    const n = state.inventory[id];
    if (n <= 0) continue;
    const crop = cropById(id);
    total += n * crop.sellPrice;
    count += n;
    state.inventory[id] = 0;
  }
  if (count === 0) return { ok: false, why: "Your basket is empty — harvest something first." };
  state.coins += total;
  state.stats.earned += total;
  addXp(state, Math.min(20, count * 2));
  logLine(state, "Sold " + count + " crops for 🪙 " + total + ".");
  return { ok: true, total, count };
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: "Unknown seed." };
  if (state.level < crop.unlockLevel) return { ok: false, why: crop.name + " unlocks at level " + crop.unlockLevel + "." };
  if (state.coins < crop.seedCost) return { ok: false, why: "Not enough coins for " + crop.name + " seeds." };
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return { ok: true };
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return { ok: false, why: "Unknown upgrade." };
  if (state.upgrades[id]) return { ok: false, why: "You already own " + up.name + "." };
  if (state.coins < up.cost) return { ok: false, why: "Not enough coins for " + up.name + "." };
  state.coins -= up.cost;
  state.upgrades[id] = true;
  if (id === "bed") {
    for (let c = 0; c < PLOT_COLS; c++) state.plots.push(createPlot(PLOT_ROWS, c));
    state.extraRow = true;
  }
  if (id === "bigcan") {
    state.canMax = 16;
    state.water = 16;
  }
  logLine(state, "Bought " + up.name + "! 🎉");
  return { ok: true };
}

export function shooPest(state, plot) {
  if (!plot.pest) return { ok: false };
  plot.pest = null;
  state.stats.shooed += 1;
  addXp(state, 2);
  logLine(state, "Shooed a pest away! 🐛");
  return { ok: true };
}

export function seasonOf(state) { return seasonForDay(state.day); }

export function rollWeather(state) {
  const season = seasonOf(state);
  const r = Math.random();
  if (r < season.rainChance) state.weather = "rain";
  else if (r < season.rainChance + 0.25) state.weather = "cloudy";
  else state.weather = "sunny";
}

// Advance one full day: growth, rain, pests, sprinkler, quests.
export function advanceDay(state) {
  state.day += 1;
  state.dayClockMs = 0;
  const season = seasonOf(state);
  rollWeather(state);
  const fav = season.favourite;

  for (const plot of activePlots(state)) {
    if (!plot.cropId) continue;
    const crop = cropById(plot.cropId);
    let grew = 0;
    if (state.weather === "rain") {
      plot.watered = plot.waterNeed;
      grew = 1;
    } else if (plot.watered >= plot.waterNeed) {
      grew = 1;
      plot.watered = 0;
    }
    // Season favourite grows an extra step; out-of-season crops grow slower.
    if (grew > 0) {
      if (crop.id === fav) grew += 1;
      const rate = season.growth * (crop.season === season.name ? 1.15 : 0.85);
      plot.growth += grew * rate;
    }
    // Pests: appear on growing crops, slowed by the scarecrow.
    if (!plot.pest && stageOf(plot) >= 1 && stageOf(plot) < 4) {
      const chance = state.upgrades.scarecrow ? 0.03 : 0.14;
      if (Math.random() < chance) plot.pest = Math.random() < 0.6 ? "aphid" : "snail";
    }
    // A pest on a plot steals a little growth.
    if (plot.pest) plot.growth = Math.max(0, plot.growth - 0.25);
  }

  // Sprinkler waters one dry planted plot each morning.
  if (state.upgrades.sprinkler) {
    const dry = activePlots(state).find((p) => p.cropId && p.watered < p.waterNeed);
    if (dry) dry.watered = dry.waterNeed;
  }

  if (state.weather === "rain") logLine(state, "☔ Rain! Every plot is watered for free.");
  const seasonKey = season.name + "-" + Math.floor((state.day - 1) / DAYS_PER_SEASON);
  if (state.seasonAnnounced !== seasonKey) {
    state.seasonAnnounced = seasonKey;
    logLine(state, season.icon + " " + season.name + " has arrived — " + cropById(season.favourite).name + " loves it here.");
  }
  return { season, weather: state.weather };
}

export function refreshQuests(state) {
  // Keep 3 active quests; replace finished ones from the pool.
  state.quests = state.quests.filter((q) => !q.done);
  let i = 0;
  while (state.quests.length < 3 && i < QUEST_POOL.length * 2) {
    const tpl = QUEST_POOL[(state.quests.length + state.stats.harvested + i) % QUEST_POOL.length];
    i += 1;
    if (state.quests.some((q) => q.id === tpl.id)) continue;
    state.quests.push({ ...tpl, progress: 0, done: false });
  }
}

export function updateQuests(state) {
  for (const q of state.quests) {
    if (q.done) continue;
    q.progress = Math.min(q.target, state.stats[q.stat] || 0);
    if (q.progress >= q.target) {
      q.done = true;
      state.coins += q.reward;
      addXp(state, q.xp);
      logLine(state, "✅ Goal done: " + q.text + " (+🪙" + q.reward + ")");
    }
  }
  refreshQuests(state);
}

// ---- deterministic screenshot scenes (used with ?shot=) ----
export function applyShotPreset(state, shot) {
  state.started = true;
  state.paused = true; // freeze the clock so the shot is stable
  if (shot === "start") {
    state.started = false;
    seedDemoGarden(state, "spring");
    return;
  }
  if (shot === "play") {
    state.day = 3;
    state.tool = "water";
    state.water = 7;
    state.coins = 86;
    state.xp = 34;
    state.level = 2;
    state.seeds = { sunpetal: 4, embercarrot: 3, skyberry: 2, moonmelon: 1 };
    state.inventory = { sunpetal: 3, embercarrot: 2 };
    seedDemoGarden(state, "spring");
    return;
  }
  if (shot === "harvest") {
    state.day = 6;
    state.tool = "hand";
    state.coins = 132;
    state.xp = 78;
    state.level = 3;
    state.seeds = { sunpetal: 5, embercarrot: 4, skyberry: 3, moonmelon: 2, goldenpumpkin: 1 };
    state.inventory = { sunpetal: 6, embercarrot: 4, skyberry: 3, moonmelon: 2 };
    seedDemoGarden(state, "harvest");
    return;
  }
  if (shot === "season") {
    state.day = 16; // autumn
    state.tool = "water";
    state.water = 9;
    state.coins = 104;
    state.xp = 96;
    state.level = 3;
    state.seeds = { sunpetal: 2, embercarrot: 5, goldenpumpkin: 3, whisperherb: 1 };
    state.inventory = { embercarrot: 3, goldenpumpkin: 1 };
    seedDemoGarden(state, "autumn");
    return;
  }
  state.started = true;
}

function seedDemoGarden(state, mode) {
  const plans = {
    spring: [
      ["sunpetal", 0], ["sunpetal", 1], ["embercarrot", 2], ["skyberry", 1],
      ["sunpetal", 2], ["embercarrot", 3], ["skyberry", 2], ["moonmelon", 1],
      ["embercarrot", 0], ["sunpetal", 3], ["skyberry", 3], ["moonmelon", 2],
      ["sunpetal", 1], ["embercarrot", 2], ["skyberry", 4], ["moonmelon", 3],
    ],
    harvest: [
      ["sunpetal", 4], ["sunpetal", 4], ["embercarrot", 4], ["skyberry", 4],
      ["moonmelon", 4], ["goldenpumpkin", 4], ["sunpetal", 4], ["embercarrot", 3],
      ["skyberry", 3], ["moonmelon", 2], ["goldenpumpkin", 3], ["sunpetal", 2],
      ["embercarrot", 4], ["skyberry", 4], ["sunpetal", 1], ["moonmelon", 4],
    ],
    autumn: [
      ["goldenpumpkin", 3], ["embercarrot", 2], ["goldenpumpkin", 4], ["embercarrot", 3],
      ["sunpetal", 2], ["goldenpumpkin", 2], ["embercarrot", 4], ["whisperherb", 1],
      ["embercarrot", 1], ["goldenpumpkin", 3], ["sunpetal", 3], ["whisperherb", 2],
      ["goldenpumpkin", 1], ["embercarrot", 2], ["sunpetal", 4], ["goldenpumpkin", 2],
    ],
  };
  const plan = plans[mode] || plans.spring;
  const plots = activePlots(state);
  plots.forEach((plot, i) => {
    const entry = plan[i % plan.length];
    const crop = cropById(entry[0]);
    plot.cropId = crop.id;
    plot.waterNeed = crop.waterNeed;
    plot.watered = Math.min(crop.waterNeed, 1 + (i % 2));
    // growth maps to the requested stage: stage s needs growth in its band.
    const total = crop.growDays;
    const stage = entry[1];
    plot.growth = stage === 0 ? 0 : stage === 1 ? total * 0.2 : stage === 2 ? total * 0.5 : stage === 3 ? total * 0.8 : total;
    plot.pest = (mode === "spring" && i === 5) ? "aphid" : null;
    plot.fertilized = false;
  });
  if (mode === "spring") state.weather = "sunny";
  if (mode === "harvest") state.weather = "sunny";
  if (mode === "autumn") state.weather = "cloudy";
  state.dayClockMs = DAY_LENGTH_MS * 0.45; // mid-afternoon light
  refreshQuests(state);
  state.quests[0].progress = Math.min(state.quests[0].target, 3);
  state.quests[1].progress = Math.min(state.quests[1].target, 5);
}
