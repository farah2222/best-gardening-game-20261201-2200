// Bloomstead — DOM interface: seed shop, harvest basket, goals, upgrades,
// top-bar stats and the season calendar strip.
import { CROPS, SEASONS, seasonForDay, dayInSeason, cropById } from "./crops.js";
import { UPGRADES, xpForLevel } from "./state.js";

const $ = (id) => document.getElementById(id);

let toastTimer = null;
export function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

export function buildSeedShop(state, onPick) {
  const list = $("seedList");
  list.innerHTML = "";
  CROPS.forEach((crop, i) => {
    const locked = state.level < crop.unlockLevel;
    const btn = document.createElement("button");
    btn.className = "seed-btn" + (state.selectedSeed === crop.id ? " selected" : "") + (locked ? " locked" : "");
    btn.innerHTML =
      '<span class="seed-icon">' + crop.icon + '</span>' +
      '<span><span class="seed-name">' + crop.name + '</span><br>' +
      '<span class="seed-meta">' + crop.growDays + 'd · 💧' + crop.waterNeed + ' · sells 🪙' + crop.sellPrice +
      ' · own ' + (state.seeds[crop.id] || 0) + (locked ? ' · Lv ' + crop.unlockLevel : '') + '</span></span>' +
      '<span class="seed-price">🪙' + crop.seedCost + '</span>' +
      '<span class="key">' + (i + 1) + '</span>';
    btn.title = crop.blurb + (crop.season ? " Loves " + crop.season + "." : "");
    btn.addEventListener("click", (evt) => onPick(crop.id, evt));
    btn.addEventListener("dblclick", () => onPick(crop.id, { buy: true }));
    list.appendChild(btn);
  });
}

export function buildUpgrades(state, onBuy) {
  const list = $("upgradeList");
  list.innerHTML = "";
  for (const up of UPGRADES) {
    const owned = !!state.upgrades[up.id];
    const btn = document.createElement("button");
    btn.className = "upgrade-btn";
    btn.disabled = owned || state.coins < up.cost;
    btn.innerHTML =
      '<span class="up-name">' + (owned ? "✅ " : "") + up.name + '</span>' +
      '<span class="up-cost">' + (owned ? "Owned" : "🪙" + up.cost) + '</span><br>' +
      '<span class="up-desc">' + up.desc + '</span>';
    btn.addEventListener("click", () => onBuy(up.id));
    list.appendChild(btn);
  }
}

export function refreshHud(state) {
  const season = seasonForDay(state.day);
  document.querySelectorAll(".season-cell").forEach((cell) => {
    cell.classList.toggle("active", cell.dataset.season === season.name);
  });
  $("dayBadge").textContent = "Day " + dayInSeason(state.day) + " / 7 · Year Day " + state.day;
  const weatherIcon = state.weather === "rain" ? "🌧️ Rainy" : state.weather === "cloudy" ? "☁️ Cloudy" : "☀️ Sunny";
  $("weatherBadge").textContent = weatherIcon;
  const frac = state.dayClockMs / 45000;
  const part = frac < 0.25 ? "🌅 Morning" : frac < 0.5 ? "☀️ Midday" : frac < 0.75 ? "🌇 Afternoon" : "🌙 Evening";
  $("clockBadge").textContent = part;
  $("coinStat").textContent = "🪙 " + state.coins;
  $("xpStat").textContent = "✦ Lv " + state.level + " · " + state.xp + "/" + xpForLevel(state.level) + " XP";
  $("waterStat").textContent = "💧 " + state.water + "/" + state.canMax;
  $("waterMeter").style.width = (100 * state.water / state.canMax) + "%";
  $("waterMeterLabel").textContent = "Can: " + state.water + " / " + state.canMax;
  $("toolWater").classList.toggle("selected", state.tool === "water");
  $("toolHand").classList.toggle("selected", state.tool === "hand");

  // Harvest basket
  const hl = $("harvestList");
  hl.innerHTML = "";
  let any = false;
  for (const crop of CROPS) {
    const n = state.inventory[crop.id] || 0;
    if (n <= 0) continue;
    any = true;
    const row = document.createElement("div");
    row.className = "harvest-row";
    row.innerHTML = '<span class="h-icon">' + crop.icon + '</span><span>' + crop.name + '</span>' +
      '<span class="h-count">×' + n + '</span><span class="h-value">🪙' + (n * crop.sellPrice) + '</span>';
    hl.appendChild(row);
  }
  if (!any) {
    const p = document.createElement("p");
    p.className = "empty-note";
    p.textContent = "Nothing harvested yet — your crops will land here.";
    hl.appendChild(p);
  }
  $("sellAllBtn").disabled = !any;

  // Quests
  const ql = $("questList");
  ql.innerHTML = "";
  for (const q of state.quests) {
    const li = document.createElement("li");
    li.className = q.done ? "done" : "";
    li.innerHTML = (q.done ? "✅ " : "🌱 ") + q.text + " (" + q.progress + "/" + q.target + ")" +
      '<span class="q-reward">🪙' + q.reward + '</span>';
    ql.appendChild(li);
  }

  // Log
  const ll = $("logList");
  ll.innerHTML = "";
  for (const line of state.log.slice(0, 6)) {
    const li = document.createElement("li");
    li.textContent = line;
    ll.appendChild(li);
  }
}
