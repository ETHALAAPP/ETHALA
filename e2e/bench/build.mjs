/* ---------------------------------------------------------------------------
   THE BUILD THAT IS MEASURED — the production build, and nothing else changed
   than who is in it: the examples of `src/data` become as many as the page asks
   for (`many.ts`).

     node e2e/bench/build.mjs --out=/tmp/new
     node e2e/bench/build.mjs --out=/tmp/old --root=/path/to/another/checkout
     node e2e/bench/build.mjs --out=/tmp/named --named   names kept, to read a profile

   The two builds of a comparison are both made here, from the same `many.ts`.
   ------------------------------------------------------------------------ */
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(arg("root") ?? join(here, "../.."));
const outDir = resolve(arg("out") ?? join(root, "dist-bench"));
const named = process.argv.includes("--named");
const { build } = await import(createRequire(join(root, "package.json")).resolve("vite").replace("index.cjs", "dist/node/index.js"));

/* Where the examples are made into what the application reads. Exactly one such
   place in each file, or what is measured is not what is believed. */
const PLACES = { "demo-sitters": "manySitters", "demo-reviews": "manyReviews", "demo-posts": "manyPosts" };
const examples = {
  name: "ethala-bench-examples",
  enforce: "pre",
  transform(code, id) {
    const make = Object.entries(PLACES).find(([file]) => id.endsWith(`/src/data/${file}.ts`))?.[1];
    if (!make) return null;
    const parts = code.split("= SEEDS.map(");
    if (parts.length !== 2) throw new Error(`${id}: the examples are no longer made in one place.`);
    return `import { ${make} } from ${JSON.stringify(join(here, "many.ts"))};\n${parts[0]}= ${make}(SEEDS).map(${parts[1]}`;
  },
};

process.chdir(root);
await build({
  root, configFile: join(root, "vite.config.ts"), plugins: [examples], logLevel: "warn",
  build: { outDir, emptyOutDir: true, ...(named ? { minify: false } : {}) },
});
console.log(outDir);
