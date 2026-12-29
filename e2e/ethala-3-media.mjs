import { readFile } from "node:fs/promises";
import { ACCOUNT, BASE, check, done, open, seedState } from "./lib.mjs";

const photoUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const { page, context } = await open({ state: seedState({ version: 7, account: { ...ACCOUNT, photoUrl } }) });
await page.goto(BASE + "/contact");
check(
  "contact includes both public contact links",
  (await page.locator('a[href="mailto:ethala.app@gmail.com"],a[href="https://www.instagram.com/ethala.dz/"]').count()) === 2,
);
await page.getByRole("link", { name: /ETHALA messaging/ }).click();
const picker = page.locator("input[type=file][multiple]").first();
await picker.evaluate(async (el) => {
  const transfer = new DataTransfer();
  for (const width of [72, 2200]) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = width / 2;
    const input = await new Promise((resolve) => canvas.toBlob(resolve));
    transfer.items.add(new File([input], width + ".png", { type: "image/png" }));
  }
  el.files = transfer.files;
  el.dispatchEvent(new Event("change", { bubbles: true }));
});
await page.locator(".tray-photo").nth(1).waitFor();
await page.locator("form button[type=submit]").click();
await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem("nidz.demo")).office ?? {}).length === 1);
const sizes = await page.evaluate(async () => {
  const [thread] = Object.values(JSON.parse(localStorage.getItem("nidz.demo")).office);
  return Promise.all(
    thread.messages[0].attachments.map(async (a) => {
      const img = new Image();
      img.src = a.thumb;
      await img.decode();
      return [a.width, img.naturalWidth, a.mime];
    }),
  );
});
check("no upscaling", sizes[0][0] === 72 && sizes[0][1] === 72);
check("gallery and thumb sizes with WebP", sizes[1].join(",") === "1600,128,image/webp");
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("nidz.demo")).account.photoUrl);
const ref = await stored();
check(
  "v7 portrait migrated and bytes retrievable",
  ref.startsWith("media:photo-") &&
    (await page.evaluate(async (id) => {
      const db = await new Promise((resolve) => {
        const open = indexedDB.open("ethala.media");
        open.onsuccess = () => resolve(open.result);
      });
      const size = await new Promise((resolve) => {
        const request = db.transaction("media").objectStore("media").get(id);
        request.onsuccess = () => resolve(request.result?.size);
      });
      db.close();
      return size === 68;
    }, ref)),
);
await page.reload();
check("migration idempotent after reload", ref === (await stored()));
await page.goto(BASE + "/settings/privacy");
const download = page.waitForEvent("download");
await page.getByRole("button", { name: /Download my data/ }).click();
const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
check("personal export includes original portrait bytes", data.account.photoUrl === photoUrl);
check("personal export excludes administrator files", !data.fixtureApplications && !data.reviewModeration);
await context.close();
await done();
