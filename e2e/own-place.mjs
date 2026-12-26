/* ---------------------------------------------------------------------------
   Where the person is: given by any of the three ways, shown to them on the
   map of both spaces, kept in Paramètres as they gave it, and never shared
   with other people unless they confirm it on a screen that says who will see
   it. Updated (map interactions): no approximate area any more.
   ------------------------------------------------------------------------ */
import { pickCombobox, ACCOUNT, BASE, check, clean, done, open, publishedSitter, seedState, storedState, placeWay } from "./lib.mjs";

const HERE = { latitude: 36.752532, longitude: 3.042331, accuracy: 30 };
const pet = { id: "pet-1", name: "Nemo", species: "fish", details: {}, care: {} };
const base = (space, over = {}) => seedState({
  account: { ...ACCOUNT, wilayaId: null }, pets: [pet], capabilities: { owner: true, sitter: true },
  activeWorkspace: space, sitter: publishedSitter({ wilayaCode: null, communeCode: null }), ...over,
});
const EXPLORER = { owner: "/?view=explore", sitter: "/sitter/feed?tab=all" };
const viewport = { width: 1366, height: 850 };
const exact = (state) => JSON.stringify(state).match(/36\.7525|3\.0423/g) ?? [];

async function openPlaceSheet(page) {
  /* Updated in ETHALA 2.0: the place is the first group of « Filters ». */
  await page.getByRole("button", { name: /^Filters/ }).first().click();
  return page.getByRole("dialog");
}
const GIVE = {
  gps: async (page, sheet) => {
    await sheet.getByRole("button", { name: /^GPS location/ }).click();
    await sheet.getByText(/^Position found/).waitFor();
    await sheet.getByRole("button", { name: /^Show / }).click();
  },
  map: async (page, sheet) => {
    await sheet.getByRole("button", { name: /^Select on map/ }).click();
    /* Updated in ETHALA 2.0: pointed at on the explorer's own map, by a press
       on it (nothing is chosen before that). */
    const canvas = page.locator(".map-frame .maplibregl-canvas").filter({ visible: true }).first();
    await canvas.waitFor();
    await page.waitForTimeout(700);
    const box = await canvas.boundingBox();
    await page.mouse.click(box.x + box.width * .4, box.y + box.height * .6);
    await page.getByRole("button", { name: "Confirm location" }).click();
    const show = page.getByRole("dialog").getByRole("button", { name: /^Show / });
    if (await show.waitFor({ timeout: 1500 }).then(() => true, () => false)) await show.click();
  },
  administrative: async (page, sheet) => {
    await sheet.getByRole("button", { name: /^Wilaya and commune/ }).click();
    await sheet.getByRole("combobox", { name: /Wilaya/ }).first().click();
    await page.getByRole("option", { name: /Oran/ }).first().click();
    await sheet.getByRole("button", { name: /^Show / }).click();
  },
};

/* 1. Each way, in each space: the marker, and the settings. */
await Promise.all(Object.keys(EXPLORER).map(async (space) => {
  for (const way of Object.keys(GIVE)) {
    const { context, page } = await open({ state: base(space), viewport });
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation(HERE);
    await page.goto(BASE + EXPLORER[space]);
    await page.locator("[data-pin]").first().waitFor();
    check(`${space}, ${way}: no place given, no place drawn`, await page.locator(".map-me").count() === 0);
    await GIVE[way](page, await openPlaceSheet(page));
    const drawn = await page.locator(".map-me").waitFor({ state: "attached" }).then(() => true, () => false);
    check(`${space}, ${way}: the person's own place is on the map`, drawn);
    const { account } = await storedState(page);
    /* On the map, the wilaya is the one the press fell in. */
    check(`${space}, ${way}: it is kept in the settings`, (way === "map" ? Boolean(account.wilayaId) : account.wilayaId === (way === "administrative" ? "oran" : "alger"))
      && (account.location?.mode ?? "administrative") === way, JSON.stringify([account.wilayaId, account.location]));
    const kept = await storedState(page);
    const { location, ...rest } = kept.account;
    check(`${space}, ${way}: the point is kept as given in the settings, and only there`,
      (way === "administrative" ? !location?.point : Array.isArray(location?.point) && location.shared === "precise")
      && exact({ ...kept, account: rest }).length === 0 && !/36\.75|3\.04/.test(page.url()), JSON.stringify(location));
    if (way === "gps") {
      const other = space === "owner" ? "sitter" : "owner";
      await page.evaluate((space) => {
        const s = JSON.parse(localStorage.getItem("nidz.demo"));
        localStorage.setItem("nidz.demo", JSON.stringify({ ...s, activeWorkspace: space }));
      }, other);
      await page.goto(BASE + EXPLORER[other]);
      check(`${space}, gps: the other space shows it too`, await page.locator(".map-me").waitFor({ state: "attached" }).then(() => true, () => false));
      await page.goto(`${BASE}/settings/location`);
      check(`${space}, gps: Paramètres says where, and how precisely`, /Algiers/.test(clean(await page.locator("#loc-area, main").first().innerText()))
        && await page.getByText("Precise location", { exact: true }).first().isVisible() && await page.getByText("Approximate area", { exact: true }).count() === 0);
    }
    check(`${space}, ${way}: no error`, page.errors.length === 0, page.errors.slice(0, 2).join(" | "));
    await context.close();
  }
}));

/* 2. The settings keep the point chosen, on a screen that says who sees it;
      it is not proposed as exact to other people. */
{
  const { context, page } = await open({ state: base("owner"), viewport });
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(HERE);
  await page.goto(`${BASE}/settings/location`);
  await page.getByRole("button", { name: "Edit" }).first().click();
  await placeWay(page, "gps");
  await page.getByRole("button", { name: "Use my position" }).click();
  await page.getByText(/^This exact point is saved on this device/).waitFor();
  check("settings: no approximate area is offered, and the screen says who sees the point", await page.getByRole("radio", { name: "Approximate area" }).count() === 0);
  await page.getByRole("button", { name: "Confirm this precise location" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("nidz.demo")).account.location?.shared === "precise");
  check("settings: the point is kept as chosen", true);
  await page.goto(`${BASE}/?view=explore`);
  check("the map marks it for its owner alone", await page.locator(".map-me").waitFor({ state: "attached" }).then(() => true, () => false));

  await page.goto(`${BASE}/owner/need/location?pet=pet-1`);
  check("a request proposes the same wilaya, never the settings' exact point", await page.getByText(/Algiers/).first().waitFor().then(() => true, () => false)
    && await page.getByText("Precise location", { exact: true }).count() === 0);
  /* Updated: a place given by hand names its commune. */
  await placeWay(page, "administrative");
  await pickCombobox(page, "Commune", "Hydra");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForURL(/panel=care/);
  const { need } = await storedState(page);
  check("and keeps only the administrative place", need.publicLocation?.mode === "administrative" && !need.publicLocation.point && need.wilayaCode === "alger", JSON.stringify(need));
  await context.close();
}

/* 3. A record from before the settings kept every place given. */
{
  const { context, page } = await open({ state: base("sitter", { sitter: publishedSitter({ wilayaCode: "oran" }) }), viewport });
  await page.goto(BASE + EXPLORER.sitter);
  check("an older record: the sitter's own area is on their map", await page.locator(".map-me").waitFor({ state: "attached" }).then(() => true, () => false));
  await context.close();
}

/* 4. Refused by the device: said, and the other ways stay. */
{
  const { context, page } = await open({ state: base("owner") });
  await page.goto(BASE + EXPLORER.owner);
  const sheet = await openPlaceSheet(page);
  await sheet.getByRole("button", { name: /^GPS location/ }).click();
  check("a refused position is said, with the other ways at hand", await sheet.getByRole("alert").waitFor().then(() => true, () => false)
    && await sheet.getByRole("button", { name: /^Select on map/ }).isVisible());
  await context.close();
}
await done();
