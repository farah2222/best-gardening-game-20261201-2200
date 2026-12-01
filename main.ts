// Bloomstead — hand-in program for the best-gardening-game bounty.
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored library.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Empty the output directory first, then copy the game and its screenshots.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const gameSrc = join(here, "game");
const shotsSrc = join(here, "screenshots");
cpSync(gameSrc, join(outDir, "game"), { recursive: true });
if (readdirSync(shotsSrc).length > 0) {
  cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots_max: 4,
  screenshot_max_bytes: 262144,
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  path_max_bytes: 1000,
};

const dossier = await buildDossier(outDir, caps);
writeFileSync(join(outDir, "dossier.json"), dossier);
