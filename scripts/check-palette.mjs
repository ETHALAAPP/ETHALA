/**
 * The colour gate: `npm run check:palette`.
 *
 * ETHALA has twenty-seven colours (Color Palette 2.0). They live twice: as
 * HSL tokens in `src/index.css`, and as HEX in `src/lib/palette.ts` for the
 * few places a CSS variable cannot reach. Nothing else may name a colour, so
 * the palette cannot drift one « almost the same » grey at a time.
 *
 *  1. TOKENS — every colour token of index.css rounds back to a palette HEX,
 *     and every palette colour is reachable from a token or from palette.ts.
 *  2. RAW    — no HEX, rgb(), hsl(<number>) or named Tailwind colour anywhere
 *     else in src/, index.html and vite.config.ts. Black and white stay
 *     available as Tailwind's `black` / `white`: they are palette colours.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const errors = [];
const read = (f) => readFileSync(f, "utf8");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/[^\n]*/g, "$1");

const PALETTE = new Map([...read("src/lib/palette.ts").matchAll(/(\w+): "(#[0-9A-F]{6})"/g)].map((m) => [m[2], m[1]]));
if (PALETTE.size !== 27) errors.push(`src/lib/palette.ts: ${PALETTE.size} colours, expected 27`);

function hex(h, s, l) {
  s /= 100; l /= 100;
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/* 1. Tokens. */
const used = new Set();
for (const [, name, h, s, l] of strip(read("src/index.css")).matchAll(/--([\w-]+):\s*([\d.]+) ([\d.]+)% ([\d.]+)%;/g)) {
  const value = hex(+h, +s, +l);
  if (!PALETTE.has(value)) errors.push(`src/index.css: --${name} is ${value}, not in the palette`);
  used.add(value);
}
for (const [value, name] of PALETTE) if (!used.has(value)) errors.push(`src/index.css: ${name} ${value} has no token`);

/* 2. Raw colours. */
const files = ["index.html", "vite.config.ts"];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(f) && !p.endsWith("lib/palette.ts")) files.push(p);
  }
})("src");
const TW = "gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const RAW = [
  [/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?![\w-])/g, (m) => !PALETTE.has(m.toUpperCase()) || null],
  [/\brgba?\(\s*[\d.]/g, () => true],
  [/\bhsla?\(\s*[\d.]/g, () => true],
  [new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|divide|accent|caret)-(?:${TW})-\\d{2,3}\\b`, "g"), () => true],
];
for (const f of files) {
  const text = strip(read(f));
  text.split("\n").forEach((line, i) => {
    for (const [rx, bad] of RAW) for (const [m] of line.matchAll(rx)) {
      /* `#000` in a mask is an alpha channel, not a colour; an href anchor or
         an SVG url(#id) is not a colour either. */
      if (/mask|url\(#|href="#|to="#/.test(line) || (/^#000$/.test(m) && f.endsWith(".css"))) continue;
      if (m.startsWith("#") && !/\.css$|index\.html|vite\.config/.test(f) && !/["'`(]#/.test(line)) continue;
      const verdict = bad(m);
      if (verdict) errors.push(`${f}:${i + 1}: ${m} — use a token (src/index.css) or PALETTE`);
      else if (f.startsWith("src")) errors.push(`${f}:${i + 1}: ${m} — a palette colour, but written by hand: use its token`);
    }
  });
}

if (errors.length) {
  console.error(errors.join("\n") + `\n${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`palette OK — ${PALETTE.size} colours, ${files.length} files`);
