/* Nidz 1.4 step 5 — Messages before a request, local and honest.
   A conversation is notes kept in this browser: never "sent", "delivered" or
   "read"; unread is per space; only the visitor's own sitter profile can
   answer; an example profile says nobody will read it.
   Nidz 1.7: the test tools sit in Paramètres › Gestion du compte, and the
   sitter space opens on its feed.
   Updated in ETHALA 1.5: unchanged checks, at the phone width this lot opens
   at — where a conversation is still a screen of its own. From 1024 px it
   opens beside the list (D05); that is covered by lot22 section 10. */
import { ACCOUNT, BASE, check, clean, done, open, publishedSitter, seedState, storedState } from "./lib.mjs";

const FAKE = /\b(sent|delivered|seen|read by|envoyé|délivré|vu par|lu par)\b|message envoyé|a lu votre/i;
const state = seedState({
  account: ACCOUNT,
  capabilities: { owner: true, sitter: true },
  activeWorkspace: "owner",
  sitter: publishedSitter(),
});

const { page, context } = await open({ lang: "fr", state });

/* 1. A profile offers the question; your OWN profile does not (you do not
   ask yourself) — the test detour lives in Compte, like the self-request. */
await page.goto(`${BASE}/sitters/amina-b`);
check("another sitter's profile offers « Poser une question »", (await page.getByRole("link", { name: /Poser une question/ }).count()) > 0);
await page.goto(`${BASE}/sitters/sitter-local`);
check("your own profile does not", (await page.getByRole("link", { name: /Poser une question/ }).count()) === 0);
await page.goto(`${BASE}/settings/account`);
await page.getByRole("link", { name: "M'écrire un message d'essai" }).click();
await page.waitForURL(/\/messages\/to\/sitter-local/);
let text = clean(await page.locator("body").innerText());
check("own profile: no local notice", !text.includes("votre propre profil de pet-sitter") && !text.includes("Sur cet appareil uniquement"));
await page.getByLabel(/Votre message/).fill("Bonjour, peut-on se voir avant ?");
await page.getByRole("button", { name: "Ajouter le message" }).click();
await page.waitForURL(/\/messages\/conv-/);
text = clean(await page.locator("body").innerText());
check("the message is shown as yours", text.includes("Bonjour, peut-on se voir avant ?") && text.includes("Vous"));
check("no sent / delivered / read wording in the thread", !FAKE.test(text));
let st = await storedState(page);
check("one conversation, one message", st.conversations.length === 1 && st.conversations[0].messages.length === 1);

/* 2. Writing to the same sitter again opens the same conversation. */
await page.goto(`${BASE}/messages/to/sitter-local`);
await page.waitForURL(/\/messages\/conv-/);
st = await storedState(page);
check("one thread per sitter", st.conversations.length === 1);

/* 3. The sitter space sees it unread, opens it, answers. */
await page.goto(`${BASE}/account`);
await page.getByRole("button", { name: /Espace pet-sitter/ }).click();
await page.waitForURL(/\/sitter\/feed/);
check("sitter bar: 1 unread conversation, in words", await page.getByRole("link", { name: /Messages, 1 conversation non lue/ }).isVisible());
await page.getByRole("link", { name: /Messages, 1 conversation non lue/ }).click();
await page.waitForURL(/\/messages$/);
check("the list says it is unread in words", (await page.locator("main").innerText()).includes("1 non lu"));
await page.getByRole("link", { name: /Lina K\./ }).first().click();
await page.waitForURL(/\/messages\/conv-/);
check("sitter side: no device notice", !clean(await page.locator("body").innerText()).includes("personne ne la reçoit"));
await page.getByLabel(/Votre message/).fill("Oui, samedi matin.");
await page.getByRole("button", { name: "Ajouter le message" }).click();
await page.waitForTimeout(300);
st = await storedState(page);
check("the reply is stored as the sitter's", st.conversations[0].messages.at(-1).author === "sitter");
check("opening marked it seen for the sitter space only", st.conversations[0].seen.sitter !== null);

/* 4. Back in the owner space: the reply is unread there, and a notification. */
await page.goto(`${BASE}/account`);
await page.getByRole("button", { name: /Espace propriétaire/ }).click();
/* Updated in ETHALA 2.0: Notifications is a tab of the phone's bar, and an
   unread conversation is counted by Messages alone. */
await page.goto(`${BASE}/messages`);
await page.waitForSelector("main h1");
check("the owner's bar counts the reply, in words", await page.getByRole("link", { name: /Messages, 1 conversation non lue/ }).isVisible());
await page.getByRole("link", { name: /^Notifications/ }).click();
await page.waitForURL(/\/notifications/);
text = clean(await page.locator("main").innerText());
check("the reply is not counted twice, as a notification too", !/a écrit 1 nouveau message/.test(text));
check("notification settings link without a delivery disclaimer", !text.includes("ni SMS, ni e-mail") && await page.locator('main a[href="/settings/notifications"]').filter({ visible: true }).count() === 1);
check("no fake delivery wording anywhere", !FAKE.test(text));

/* 5. An example profile: nobody will read it. */
await page.goto(`${BASE}/messages/to/amina-b`);
const profile = page.locator('a[href="/sitters/amina-b"]');
await profile.waitFor();
check("conversation keeps the profile link without a booking shortcut",
  await profile.isVisible() && await page.locator('a[href^="/owner/request/"], a[href*="booking="]').count() === 0);
check("example profile: no local warning", !clean(await page.locator("body").innerText()).includes("personne ne lira cette conversation"));

check("no page errors", page.errors.length === 0, page.errors.join(" | "));
await context.close();
await done();
