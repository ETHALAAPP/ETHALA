/* Runs every lot's browser checks against NIDZ_URL (default
   http://127.0.0.1:8080) and exits non-zero if any check failed. */
import { readdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here).filter((f) => /^(lot\d+|ethala-\d+).*\.mjs$/.test(f)).sort();
/* `E2E_JOBS=3` runs several files at once (each has its own browser and its
   own storage); a file's output is then printed whole when it ends. */
const jobs = Math.max(1, Number(process.env.E2E_JOBS ?? 1) || 1);
let failed = 0;

function run(file) {
  return new Promise((resolve) => {
    if (jobs === 1) console.log(`\n=== ${file}`);
    const child = spawn(process.execPath, [join(here, file)], { stdio: jobs === 1 ? "inherit" : ["ignore", "pipe", "pipe"] });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) stream?.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      if (jobs > 1) console.log(`\n=== ${file}\n${output}`);
      if (code !== 0) failed += 1;
      resolve();
    });
  });
}

const queue = [...files];
await Promise.all(
  Array.from({ length: jobs }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) await run(file);
  }),
);
console.log(`\n${files.length - failed}/${files.length} files passed`);
process.exitCode = failed ? 1 : 0;
