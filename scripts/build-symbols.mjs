/**
 * Writes `src/components/icons/symbols/`, and the list `symbols.ts`, from the owner's icon pack:
 *
 *   node scripts/build-symbols.mjs <folder with sf-symbols/regular and medium>
 *
 * The folder is what the pack's own `download_icons.py` produces. Every path
 * goes into the app CHARACTER FOR CHARACTER: nothing is redrawn, rounded or
 * simplified. What this script adds is only where a picture stands:
 *
 *  - one scale for all of them, so they keep the sizes they were drawn at
 *    beside one another, and one middle line (that of the capitals). Only a
 *    picture wider or taller than the slot is scaled down to it;
 *  - for the few shown in two tones, which of its own separate pieces is the
 *    second one.
 *
 * `scripts/icon-pack.lock.json` keeps the SHA-256 of each path, which
 * `npm run check:icons` compares with what the app draws.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const pack = process.argv[2];
if (!pack) { console.error("usage: node scripts/build-symbols.mjs <pack folder>"); process.exit(1); }

const OUT = "src/components/icons";

/** Units of the pack across a 24px slot, and the line everything sits on. */
const SLOT = 96, MIDDLE = -35.23, SPILL = 1.08;

/** Shown on the current tab or on a main action: these take Medium there. */
const MEDIUM = new Set([
  "house", "tray", "bubble.left", "bell", "person.crop.circle", "tray.and.arrow.down", "paperplane", "checkmark.circle",
  "pawprint", "location.north.line", "map", "list.bullet", "chevron.forward", "magnifyingglass", "megaphone",
]);

/** The second tone (housing, 50 %), by piece. */
const SECONDARY = {
  "building.2": [0], house: [1], tree: [1, 2], "door.french.open": [1, 2], "door.left.hand.closed": [1], "door.left.hand.open": [1],
  "person.badge.clock": [2], "person.3": [2, 3, 4, 5],
};
/** What carries the information (health record), by piece. */
const SIGNAL = { syringe: [1], "calendar.badge.exclamationmark": [10], "questionmark.circle": [1, 2], "checkmark.seal": [1] };
/** One single piece: the same, by region of the picture. */
const REGION = {
  "rectangle.split.2x1": { role: "secondary", of: ([x, y, w, h]) => [x + w / 2 - 3.6, y + 7.08, 7.2, h - 14.16] },
  nosign: { role: "signal", of: ([x, y, w, h]) => ({ circle: [x + w / 2, y + h / 2, w / 2 - 7.08] }) },
};

const usages = JSON.parse(readFileSync("scripts/icon-usages.json", "utf8")).filter((u) => !u.kept);
const read = (weight, name) => {
  const svg = readFileSync(`${pack}/sf-symbols/${weight}/${name}.svg`, "utf8");
  const paths = [...svg.matchAll(/<path d="([^"]+)"\s*\/>/g)];
  if (paths.length !== 1) throw new Error(`${weight}/${name}: ${paths.length} paths`);
  return { d: paths[0][1], box: svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number) };
};
const round = (n) => Math.round(n * 100) / 100;

/* ---- A path's separate pieces: an outer contour with its own holes. */
const flatten = (contour) => {
  const points = [];
  let x = 0, y = 0;
  for (const [, command, args] of contour.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    if (command === "C") {
      for (let i = 0; i < n.length; i += 6) {
        const p = n.slice(i, i + 6);
        for (let t = 0.125; t <= 1; t += 0.125) {
          const u = 1 - t, at = (k) => u ** 3 * [x, y][k] + 3 * u * u * t * p[k] + 3 * u * t * t * p[k + 2] + t ** 3 * p[k + 4];
          points.push([at(0), at(1)]);
        }
        [x, y] = p.slice(4);
      }
    } else for (let i = 0; i < n.length; i += 2) points.push(([x, y] = n.slice(i, i + 2)));
  }
  return points;
};
const inside = ([x, y], polygon) => {
  let within = false;
  polygon.forEach(([a, b], i) => {
    const [c, d] = polygon.at(i - 1);
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) within = !within;
  });
  return within;
};
function pieces(d) {
  const contours = d.match(/M[^M]+/g), shapes = contours.map(flatten);
  const depth = shapes.map((s, i) => shapes.filter((o, j) => j !== i && inside(s[0], o)).length);
  const out = contours.flatMap((_, i) => (depth[i] % 2 ? [] : [{ outer: i, all: [i] }]));
  contours.forEach((_, i) => {
    if (depth[i] % 2) out.find((o) => depth[o.outer] === depth[i] - 1 && inside(shapes[i][0], shapes[o.outer])).all.push(i);
  });
  return out.map((o) => o.all.sort((a, b) => a - b).map((k) => contours[k]).join(""));
}
const join = (all, keep) => all.filter((_, i) => keep(i)).join("");

/* ---- One line per symbol. */
const pascal = (name) => name.replace(/(^|\.)(\w)/g, (_, dot, c) => c.toUpperCase()).replace(/\.(\d)/g, "$1");
const lock = {};
const sha = (d) => createHash("sha256").update(d).digest("hex").slice(0, 16);
const lines = [...new Set(usages.map((u) => u.icon))].map((name) => {
  const regular = read("regular", name), [x, y, w, h] = regular.box, cx = x + w / 2;
  const size = Math.max(SLOT, w / SPILL, (2 * Math.max(MIDDLE - y, y + h - MIDDLE)) / SPILL);
  const shift = (box) => round(cx - (box[0] + box[2] / 2));
  const variant = (weight, file) => {
    const { d, box } = read(weight, file);
    lock[`${weight}/${file}`] = sha(d);
    return shift(box) ? { d, x: shift(box) } : { d };
  };
  const symbol = { frame: [round(cx - size / 2), round(MIDDLE - size / 2), round(size)], regular: variant("regular", name) };
  if (MEDIUM.has(name)) symbol.medium = variant("medium", name);
  if (usages.some((u) => u.icon === name && u.fill)) {
    symbol.fill = variant("regular", `${name}.fill`);
    if (MEDIUM.has(name)) symbol.fillMedium = variant("medium", `${name}.fill`);
  }
  const split = (list, role) => {
    const all = pieces(regular.d);
    return { role, rest: join(all, (i) => !list.includes(i)), part: join(all, (i) => list.includes(i)) };
  };
  if (SECONDARY[name]) symbol.tone = split(SECONDARY[name], "secondary");
  if (SIGNAL[name]) symbol.tone = split(SIGNAL[name], "signal");
  if (REGION[name]) {
    const region = REGION[name].of(regular.box);
    symbol.tone = { role: REGION[name].role, region: Array.isArray(region) ? region.map(round) : { circle: region.circle.map(round) } };
  }
  /* Eight spokes, the last one full: what makes a turn visible. */
  if (name === "progress.indicator") symbol.spokes = pieces(regular.d);
  return [name, `export const ${pascal(name)} = /* @__PURE__ */ createSymbol("${name}", ${JSON.stringify(symbol)});`];
});

/* One file each: a screen downloads the pictures it shows, not all of them. */
const NOTE = `/* Written by scripts/build-symbols.mjs from the owner's icon pack. Do not edit:
   the paths are the pack's own, character for character (check:icons). */
`;
rmSync(`${OUT}/symbols`, { recursive: true, force: true });
mkdirSync(`${OUT}/symbols`);
for (const [name, line] of lines) writeFileSync(`${OUT}/symbols/${name}.ts`, `${NOTE}import { createSymbol } from "../symbol";\n\n${line}\n`);
writeFileSync(`${OUT}/symbols.ts`, `${NOTE}${lines.map(([name]) => `export { ${pascal(name)} } from "./symbols/${name}";\n`).join("")}`);
writeFileSync("scripts/icon-pack.lock.json", `${JSON.stringify(lock, null, 2)}\n`);
console.log(`${lines.length} symbols, ${Object.keys(lock).length} files of the pack`);
