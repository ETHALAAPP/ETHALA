/**
 * The icon gate: `npm run check:icons`.
 *
 * `scripts/icon-usages.json` is the validated mapping, one row per usage
 * (Q01–Q93): the owner's decision, not the code's. This checks that
 *
 *  1. every reference has its symbol in `src/components/icons/symbols/`,
 *     with a Fill variant where the mapping selects one, and is used;
 *     each path is the pack's, unchanged (`icon-pack.lock.json`);
 *  2. every kept icon still exists and is still used;
 *  3. no screen imports from Lucide a picture the mapping replaced.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const errors = [];
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const path = join(dir, f);
  return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(f) ? [path] : [];
});
const files = new Map(walk("src").map((f) => [f.replaceAll("\\", "/"), readFileSync(f, "utf8")]));
const usages = JSON.parse(readFileSync("scripts/icon-usages.json", "utf8"));
if (usages.length !== 93) errors.push(`icon-usages.json: ${usages.length} usages, expected 93`);

const SYMBOLS = "src/components/icons/symbols/";
const lock = JSON.parse(readFileSync("scripts/icon-pack.lock.json", "utf8"));
const sha = (d) => createHash("sha256").update(d).digest("hex").slice(0, 16);
const drawings = new Map(
  [...[...files].filter(([f]) => f.startsWith(SYMBOLS)).map(([, code]) => code).join("").matchAll(/^export const (\w+) = .*createSymbol\("([^"]+)", (\{.*\})\);$/gm)].map(([, name, reference, json]) => {
    const drawing = JSON.parse(json);
    for (const [part, file] of [["regular", `regular/${reference}`], ["medium", `medium/${reference}`], ["fill", `regular/${reference}.fill`], ["fillMedium", `medium/${reference}.fill`]]) {
      if (drawing[part] && sha(drawing[part].d) !== lock[file]) errors.push(`${name}: its ${part} shape is not the pack's ${file}.svg`);
    }
    return [reference, { name, solid: Boolean(drawing.fill) }];
  }),
);
const outside = [...files].filter(([f]) => !/\/icons\/(symbol\.tsx|symbols\.ts|symbols\/.+|ethala-icons\.ts)$/.test(f));
const imports = (name, from) => outside.some(([, code]) =>
  [...code.matchAll(/import (?:type )?\{([^}]*)\} from "([^"]+)"/g)].some(([, names, source]) => from.test(source) && names.split(",").some((n) => n.trim().split(/\s+as\s+/)[0] === name)));

for (const { id, usage, icon, kept, fill } of usages) {
  if (kept) {
    if (!imports(icon, /(^lucide-react|\/ethala-icons)$/)) errors.push(`${id} ${usage}: the kept icon ${icon} is used nowhere`);
    continue;
  }
  const drawing = drawings.get(icon);
  if (!drawing) errors.push(`${id} ${usage}: no drawing for ${icon}`);
  else {
    if (!imports(drawing.name, /\/symbols$/)) errors.push(`${id} ${usage}: ${drawing.name} (${icon}) is used nowhere`);
    if (fill && !drawing.solid) errors.push(`${id} ${usage}: ${icon} needs its solid variant`);
  }
}

const mapped = new Set(usages.map((u) => u.icon));
for (const [reference, { name }] of drawings) if (!mapped.has(reference)) errors.push(`${name}: ${reference} is not in the mapping`);

/* Lucide pictures the mapping replaced, whatever the screen. */
const REPLACED = ["Home", "House", "Inbox", "MessageCircle", "MessageSquare", "Bell", "UserCircle", "CircleUserRound", "PawPrint", "ArrowLeft", "ArrowRight", "Settings", "Search", "MapPin", "MapPinOff", "Map", "List", "Send", "Megaphone", "Syringe", "Info", "Loader2", "LoaderCircle", "Pencil", "PenLine", "Lock", "Shield", "Eye", "KeyRound", "Key"];
for (const [file, code] of outside) {
  const names = [...code.matchAll(/import \{([^}]*)\} from "lucide-react"/g)].flatMap((m) => m[1].split(",").map((n) => n.trim().split(/\s+as\s+/)[0]));
  for (const name of names) if (REPLACED.includes(name)) errors.push(`${file}: Lucide's ${name} is replaced by a symbol of the mapping`);
}

if (errors.length) {
  console.error(`icons — ${errors.length} problem(s)\n` + errors.map((e) => "  " + e).join("\n"));
  process.exit(1);
}
console.log(`icons OK — 93 usages, ${drawings.size} symbols, ${new Set(usages.filter((u) => u.kept).map((u) => u.icon)).size} kept icons`);
