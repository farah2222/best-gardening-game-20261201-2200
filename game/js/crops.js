// Bloomstead — crop and season definitions.
// Every crop is an original Bloomstead creation with its own look,
// growth schedule, water appetite and market price.

export const DAYS_PER_SEASON = 7;
export const PLOT_ROWS = 4;
export const PLOT_COLS = 6;

export const SEASONS = [
  { name: "Spring", icon: "🌱", sky: "#a8d8ea", grass: "#7fb069", soil: "#8a5a33",
    growth: 1.0, rainChance: 0.30, favourite: "sunpetal", tint: "rgba(255, 220, 120, 0.05)" },
  { name: "Summer", icon: "☀️", sky: "#8ecae6", grass: "#5da24a", soil: "#7a4a28",
    growth: 1.25, rainChance: 0.15, favourite: "moonmelon", tint: "rgba(255, 190, 60, 0.08)" },
  { name: "Autumn", icon: "🍂", sky: "#e8b06a", grass: "#a88a3f", soil: "#6e4526",
    growth: 0.85, rainChance: 0.35, favourite: "goldenpumpkin", tint: "rgba(200, 110, 30, 0.10)" },
  { name: "Winter", icon: "❄️", sky: "#cdd8e4", grass: "#8fae9a", soil: "#5f4630",
    growth: 0.6, rainChance: 0.25, favourite: "whisperherb", tint: "rgba(160, 190, 230, 0.12)" },
];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature, 4 harvestable (glowing).
export const STAGE_NAMES = ["Seed", "Sprout", "Growing", "Mature", "Ready!"];

export const CROPS = [
  {
    id: "sunpetal", name: "Sunpetal", icon: "🌻", seedCost: 3, sellPrice: 9,
    growDays: 2, waterNeed: 1, unlockLevel: 1, season: "Spring",
    blurb: "A cheerful flower that turns to follow the sun.",
    petal: "#ffd94d", centre: "#8a5a1d", leaf: "#3f7a2e",
  },
  {
    id: "embercarrot", name: "Ember Carrot", icon: "🥕", seedCost: 5, sellPrice: 15,
    growDays: 3, waterNeed: 2, unlockLevel: 1, season: "Autumn",
    blurb: "Sweet, crunchy, and warm as a hearth ember.",
    petal: "#ff7b2f", centre: "#c94f0e", leaf: "#3f7a2e",
  },
  {
    id: "skyberry", name: "Skyberry", icon: "🫐", seedCost: 8, sellPrice: 26,
    growDays: 3, waterNeed: 2, unlockLevel: 2, season: "Summer",
    blurb: "Blue berries that taste like a clear morning sky.",
    petal: "#5b8def", centre: "#2f4f9e", leaf: "#2e6b34",
  },
  {
    id: "moonmelon", name: "Moonmelon", icon: "🍈", seedCost: 12, sellPrice: 40,
    growDays: 5, waterNeed: 3, unlockLevel: 2, season: "Summer",
    blurb: "Pale and cool; it ripens best under a full moon.",
    petal: "#cfe8a8", centre: "#8fb573", leaf: "#2e6b34",
  },
  {
    id: "goldenpumpkin", name: "Golden Pumpkin", icon: "🎃", seedCost: 16, sellPrice: 55,
    growDays: 6, waterNeed: 3, unlockLevel: 3, season: "Autumn",
    blurb: "A great golden globe, heavy with autumn light.",
    petal: "#ff9e1b", centre: "#b35c00", leaf: "#2e6b34",
  },
  {
    id: "whisperherb", name: "Whisper Herb", icon: "🌿", seedCost: 20, sellPrice: 75,
    growDays: 4, waterNeed: 1, unlockLevel: 4, season: "Winter",
    blurb: "Its leaves murmur old garden secrets when the wind blows.",
    petal: "#9fd8a0", centre: "#4a8a5a", leaf: "#2e6b34",
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonForDay(totalDay) {
  const idx = Math.floor((totalDay - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[idx];
}

export function dayInSeason(totalDay) {
  return ((totalDay - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonIndexForDay(totalDay) {
  return Math.floor((totalDay - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

// Quest templates: small garden goals that pay coins and XP.
export const QUEST_POOL = [
  { id: "q-harvest-5", text: "Harvest 5 crops", target: 5, stat: "harvested", reward: 25, xp: 20 },
  { id: "q-plant-8", text: "Plant 8 seeds", target: 8, stat: "planted", reward: 20, xp: 15 },
  { id: "q-water-10", text: "Water 10 plots", target: 10, stat: "watered", reward: 20, xp: 15 },
  { id: "q-earn-60", text: "Earn 60 coins from sales", target: 60, stat: "earned", reward: 30, xp: 25 },
  { id: "q-sunpetal-5", text: "Harvest 5 Sunpetals", target: 5, stat: "harvestedSunpetal", reward: 30, xp: 25 },
  { id: "q-shoo-3", text: "Shoo away 3 pests", target: 3, stat: "shooed", reward: 20, xp: 15 },
  { id: "q-pumpkin-2", text: "Harvest 2 Golden Pumpkins", target: 2, stat: "harvestedGoldenpumpkin", reward: 45, xp: 35 },
  { id: "q-harvest-12", text: "Harvest 12 crops", target: 12, stat: "harvested", reward: 50, xp: 40 },
];
