import { BASE, check, done, open } from "./lib.mjs";
import { readFile } from "node:fs/promises";

// Dev server only. Use a deterministic coarse gradient and luminance noise
// to exercise both size reduction and the quality floor in a real encoder.
const { page, context } = await open({ reducedMotion: "reduce" });
await page.goto(BASE + "/welcome");
const heic = process.env.HEIC_SAMPLE ? (await readFile(process.env.HEIC_SAMPLE)).toString("base64") : null;
const rows = await page.evaluate(async (heic) => {
  const { prepareFile, storePhoto, getMedia } = await import("/src/utils/media.ts");
  const rows = [];
  async function sample(name, w, h, type, noisy, documentText = false) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const data = ctx.createImageData(w, h);
    let seed = 401;
    for (let i = 0; i < w * h; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const intensity = (seed / 4294967296 - 0.5) * noisy;
      const light = documentText ? 230 : 115 + 65 * Math.sin((i % w) / 115);
      data.data[4 * i] = light + intensity;
      data.data[4 * i + 1] = light + intensity + (documentText ? 0 : 50 * Math.sin(i / w / 90));
      data.data[4 * i + 2] = light + intensity + (documentText ? 0 : 30);
      data.data[4 * i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    if (documentText) {
      ctx.font = "18px sans-serif";
      ctx.fillStyle = "black";
      for (let y = 40; y < h; y += 36)
        ctx.fillText("Fiche fictive · 09/02/2026 · Vaccination · Rappel le 09/02/2027 · Référence 004218", 40, y);
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.95));
    return new File([blob], name, { type });
  }
  async function measure(file, kind) {
    const out = kind === "file" ? await prepareFile(file) : await storePhoto(file, kind);
    if (typeof out === "string") {
      rows.push({ file: file.name, kind, result: out });
      return;
    }
    const blob = out.blob ?? (await getMedia(out.ref));
    const bitmap = await createImageBitmap(blob);
    const thumb = out.attachment ? await (await fetch(out.attachment.thumb)).blob() : await getMedia(out.ref + "-thumb");
    rows.push({
      file: file.name,
      kind,
      before: file.size,
      after: blob.size,
      width: bitmap.width,
      height: bitmap.height,
      thumbnail: thumb?.size,
      mime: blob.type,
    });
    bitmap.close();
  }
  const jpeg = await sample("large.jpg", 3200, 2100, "image/jpeg", 136);
  for (const kind of ["profile", "animal", "gallery", "file"]) await measure(jpeg, kind);
  await measure(await sample("illustration.png", 2400, 1600, "image/png", 18), "file");
  await measure(await sample("small.png", 72, 48, "image/png", 18), "profile");
  await measure(await sample("text.png", 1500, 2080, "image/png", 8, true), "health");
  await measure(await sample("noisy-text.jpg", 1500, 2080, "image/jpeg", 128, true), "health");
  if (heic)
    await measure(new File([Uint8Array.from(atob(heic), (c) => c.charCodeAt(0))], "sample.heic", { type: "image/heic" }), "profile");
  return rows;
}, heic);
console.log(JSON.stringify(rows));
for (const r of rows) {
  if (r.file.endsWith("heic") && r.result === "read") {
    console.log("HEIC unsupported by browser");
    continue;
  }
  const cap = { profile: 800, animal: 1200, gallery: 1600, file: 1600, health: 1920 }[r.kind];
  const max = { profile: 80, animal: 150, gallery: 220, file: 220 }[r.kind];
  const side = Math.max(r.width, r.height);
  check(
    r.file + " " + r.kind,
    (r.kind === "health" ? side >= 1600 : r.after <= 1024 * max && r.thumbnail <= 8192) &&
      side <= cap &&
      (!r.file.startsWith("small") || side === 72) &&
      /image\/(webp|jpeg)/.test(r.mime),
  );
}
check("file picker and gallery output match", rows[2].after === rows[3].after);
await context.close();
await done();
