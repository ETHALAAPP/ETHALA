/* ---------------------------------------------------------------------------
   Layout audit — overflow, overlap and truncation, every screen, every width,
   every language (Nidz 1.4 corrections, "Responsive").

   Not a lot: `run-all.mjs` skips it, because a full sweep is several hundred
   page loads. Run it after any change to layout or copy:

     npx vite --host 127.0.0.1 --port 8080
     node e2e/audit-layout.mjs [filter] [--langs=fr,en,ar] [--widths=320,390]

   For each screen × width × language it reports, in the page as rendered:

     overflow   the document scrolls sideways, and the elements responsible
     spill      text that runs out of its own box (a word wider than its
                column, a price pushed past the card edge)
     overlap    two pieces of text — or text and an icon — drawn on top of
                each other, within one layer (a sticky bar passing over the
                page is a layer of its own and is not a collision)
     truncated  text cut by an ellipsis or a line clamp; listed separately,
                because a clamp can be a deliberate teaser

   Rectangles are measured from the TEXT itself (Range.getClientRects), not
   from the boxes around it: "Promenade" running into "600 DA" is invisible to
   box geometry, because both boxes were the right size — the word was not.
   Each rectangle is clipped by every overflow-hiding ancestor first, so a
   closed accordion's content is not reported as overlapping anything.

   Exit code is non-zero when anything other than `truncated` is found.
   ------------------------------------------------------------------------ */
import { ACCOUNT, BASE, isoIn, launch, mockMapTiles, publishedSitter, seedState } from "./lib.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3).split(",") : fallback;
};
const filter = args.find((a) => !a.startsWith("--")) ?? "";
const LANGS = opt("langs", ["fr", "en", "ar"]);
const WIDTHS = opt("widths", ["320", "360", "414", "768", "1024", "1280", "1440"]).map(Number);
const CONCURRENCY = Number(process.env.E2E_WORKERS) || 4;

/* ------------------------------------------------------------- the states */
const rex = {
  id: "pet-rex",
  name: "Rex",
  age: "3 ans",
  sex: "male",
  notes: "",
  species: "dog",
  details: { size: "medium", neutered: "yes", goodWithDogs: "yes", goodWithCats: "unknown", goodWithChildren: "yes", walksPerDay: 2, leashNotes: "" },
  care: { feeding: "", medication: "", vet: "", emergencyContact: "" },
};
const petCopy = { ...rex };
delete petCopy.care;
const request = {
  id: "req-1",
  createdAt: "2026-11-20T10:00:00.000Z",
  sitterId: "sitter-local",
  pet: petCopy,
  careType: "boarding",
  dates: { start: isoIn(5), end: isoIn(7) },
  communeCode: "hydra",
  ownerName: "Lina K.",
  displayedRate: { amount: 900, careType: "boarding" },
  status: "pending",
  respondedAt: null,
};
/* A sitter with every service, big prices and several limits: the worst case
   the glance and the folds have to hold. */
const text = (s) => ({ en: s, fr: s, ar: s });
const richSitter = publishedSitter({
  services: ["boarding", "atOwner", "walk"],
  rates: { boarding: 12500, atOwner: 11200, walk: 600 },
  acceptedSpecies: ["dog", "cat", "bird", "parrot", "rabbit"],
  /* Nidz 1.7: breeds instead of sizes — a long « only some » list is the
     worst case for the glance. */
  acceptedKinds: { dog: { mode: "some", ids: ["dog.sloughi", "dog.labrador", "dog.german-shepherd"], others: ["Lévrier afghan"] } },
  maxAnimals: 3,
  limits: [text("Pas de mâles non castrés."), text("Pas d'animaux réactifs avec les enfants.")],
  about: text("J'ai grandi avec des animaux et je garde ceux de mes voisins depuis des années, dans un appartement calme."),
});
const owner = seedState({
  account: ACCOUNT,
  capabilities: { owner: true, sitter: false },
  activeWorkspace: "owner",
  pets: [rex],
  need: { species: "dog", petId: "pet-rex", wilayaCode: "alger", communeCode: null, careType: "boarding", dates: null, maxPrice: null, step: "care", updatedAt: new Date().toISOString() },
});
const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const both = seedState({
  account: ACCOUNT,
  capabilities: { owner: true, sitter: true },
  activeWorkspace: "owner",
  pets: [rex],
  sitter: richSitter,
  requests: [request],
  conversations: [
    {
      id: "conv-1",
      sitterId: "sitter-local",
      ownerName: "Lina K.",
      createdAt: ago(180),
      context: { pet: petCopy, careType: "boarding", dates: { start: isoIn(12), end: isoIn(15) }, communeCode: "hydra" },
      messages: [
        { id: "m1", author: "owner", text: "Bonjour ! Rex n'a jamais dormi ailleurs. Est-ce qu'on peut se voir avant ?", createdAt: ago(170) },
        { id: "m2", author: "sitter", text: "Bonjour Lina, avec plaisir. Je peux vous recevoir samedi matin.", createdAt: ago(40) },
      ],
      seen: { owner: ago(100), sitter: ago(35) },
    },
  ],
});
/* Nidz 1.7: a published request with a proposal on it, from this device. */
const post = {
  id: "post-own",
  createdAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-20T10:00:00.000Z",
  pet: { ...petCopy, kindId: "dog.sloughi", needsStatus: null, notes: "Il tire en laisse et n'aime pas les ascenseurs. Deux promenades longues par jour, le matin tôt." },
  petId: "pet-rex",
  careType: "boarding",
  dates: { start: isoIn(9), end: isoIn(14) },
  wilayaCode: "alger",
  communeCode: "hydra",
  ownerName: "Lina K.",
  status: "open",
  acceptedProposalId: null,
  isDemoFixture: false,
};
const proposal = {
  id: "prop-1",
  postId: "post-own",
  sitterId: "nadia-l",
  createdAt: ago(30),
  message: "Bonjour, j'ai un grand jardin clos et je travaille de chez moi : Rex ne resterait jamais seul plus d'une heure.",
  displayedRate: { amount: 1500, careType: "boarding" },
  status: "pending",
  respondedAt: null,
  simulated: true,
};
both.posts = [post];
both.proposals = [proposal];
const sitter = { ...both, activeWorkspace: "sitter" };
const fresh = seedState();
/* Pre-beta: a full health record, an accepted care with its private details
   open, and an animal saved before the vaccination questions. */
const healthyRex = {
  ...rex,
  needTags: ["allergy", "specialDiet", "reactive"],
  vaccination: { rabies: "yes", others: "yes", otherIds: ["distemper", "hepatitis", "parvovirus", "leptospirosis", "kennelCough"] },
  care: { feeding: "80 g de croquettes à 7 h et à 19 h, jamais de restes de table", treatment: "yes", medication: "Un comprimé le soir, dans la nourriture", hasVet: "yes", vet: "Dr Haddad, Hydra, 021 00 00 00", emergencyContact: "Sofiane, 0550 00 00 00" },
  health: {
    entries: [
      { id: "v1", vaccine: "rabies", otherName: "", givenOn: isoIn(-400), dueOn: isoIn(-35) },
      { id: "v2", vaccine: "leptospirosis", otherName: "", givenOn: isoIn(-60), dueOn: isoIn(300) },
    ],
    documents: [{ id: "d1", name: "carnet-de-vaccination-de-rex-pages-1-et-2.pdf", type: "application/pdf", dataUrl: "data:application/pdf;base64,JVBERi0xLjQK", addedAt: "2026-12-01T00:00:00.000Z" }],
    antiparasiticOn: isoIn(-20),
  },
};
const sharedRex = {
  ...petCopy, needTags: healthyRex.needTags, vaccination: healthyRex.vaccination,
  shared: { rabiesDueOn: isoIn(-35), otherDue: [{ vaccine: "leptospirosis", dueOn: isoIn(-5) }], hasDocument: true, antiparasiticOn: isoIn(-20), treatment: "yes" },
};
const caring = {
  ...both, activeWorkspace: "sitter", pets: seedState({ account: ACCOUNT, pets: [healthyRex] }).pets,
  requests: [{ ...request, pet: sharedRex, status: "accepted", respondedAt: "2026-11-21T00:00:00.000Z" }],
};
const deciding = { ...caring, requests: [{ ...request, pet: sharedRex }] };
const unanswered = { ...owner, pets: seedState({ account: ACCOUNT, pets: [{ ...rex, incomplete: true }] }).pets };
/* A draft as `useFormDraft` stores it. */
const draft = (fields) => ({ v: 2, fields: { __form: fields }, base: null, savedAt: new Date().toISOString() });
const animal = (over) => ({ category: "parrot", otherCategory: "", kindMode: "", kindId: "", kindOther: "", name: "", ageMode: "", ageYears: 0, ageMonths: 0, photo: "", notes: "", needs: "", ...over });
const req = `care=boarding&from=${isoIn(5)}&to=${isoIn(7)}&pet=pet-rex`;

/* The demo admin session (ETHALA 1.2): separate from the account's. */
const ADMIN = { "ethala.admin.session": JSON.stringify({ adminId: "admin-nadia", since: new Date().toISOString() }) };

/* name, path, state, open every fold after load, drafts to seed, raw
   storage entries */
const SCREENS = [
  ["welcome", "/welcome", null],
  /* Nidz 1.7 */
  ["register", "/register", fresh],
  ["register-phone", "/register/phone", fresh, false, { registration: draft({ method: "phone", firstName: "", lastName: "", phone: "", code: "", photo: "", reached: "" }) }],
  ["register-code", "/register/code", fresh, false, { registration: draft({ method: "phone", firstName: "", lastName: "", phone: "550123456", code: "", photo: "", reached: "code" }) }],
  ["register-name", "/register/name", fresh, false, { registration: draft({ method: "google", firstName: "", lastName: "", phone: "", code: "", photo: "", reached: "name" }) }],
  ["register-photo", "/register/photo", fresh, false, { registration: draft({ method: "phone", firstName: "Lina", lastName: "Kaci", phone: "550123456", code: "123456", photo: "", reached: "photo" }) }],
  ["login", "/login", { ...owner, signedIn: false }],
  ["start", "/start", owner],
  ["home-explore", "/?view=explore", owner],
  ["map-owner", "/?view=explore&display=map", owner],
  /* Updated in the UX harmonisation: an animal is described in Accueil's own
     panel, which replaced the breed, about and new-animal pages; the steps of
     a request open there too. */
  ["animal-profile", "/?animal=pet-rex", owner],
  ["animal-add", "/?panel=add", owner],
  ["animal-add-named", "/?panel=add", owner, false, { "need-animal": draft(animal({ kindMode: "unknown", name: "Coco", ageMode: "unknown" })) }],
  ...["needs", "location", "care", "publish"].map((panel) => [`animal-${panel}`, `/?animal=pet-rex&pet=pet-rex&panel=${panel}`, { ...owner, need: { ...owner.need, dates: { start: isoIn(20), end: isoIn(24) } } }]),
  ["need-needs", "/owner/need/needs?pet=pet-rex", owner],
  ["need-publish", "/owner/need/publish", { ...owner, need: { ...owner.need, dates: { start: isoIn(20), end: isoIn(24) } } }],
  ["owner-requests-received", "/owner/requests?tab=received", both],
  ["owner-post", "/owner/posts/post-own", both],
  ["sitter-feed", "/sitter/feed", sitter],
  ["map-sitter", "/sitter/feed?tab=all&display=map", sitter],
  ["sitter-post", "/sitter/posts/post-demo-mimi", sitter],
  ["sitter-propose", "/sitter/posts/post-demo-noisette/propose", sitter],
  ["sitter-requests-sent", "/sitter/requests?tab=sent", sitter],
  ...["security", "privacy", "notifications", "preferences", "location", "legal", "account"].map((section) => [`settings-${section}`, `/settings/${section}`, both]),
  ["home", "/", fresh],
  ["home-owner", "/", owner],
  ["need-location", "/owner/need/location", owner],
  ["need-care", "/owner/need/care", owner],
  ["search", "/search?species=dog&size=medium&care=boarding&wilaya=alger", owner],
  ["search-empty", "/search", fresh],
  ["profile", "/sitters/amina-b?species=dog&care=boarding&wilaya=alger", owner],
  ["profile-open", "/sitters/amina-b", owner, true],
  ["profile-karim", "/sitters/karim-t", owner, true],
  ["profile-own", "/sitters/sitter-local", both, true],
  ["request-when", "/owner/request/amina-b/when", owner],
  ["request-review", `/owner/request/amina-b?${req}`, owner],
  ["request-sent", "/owner/request/sitter-local/sent?id=req-1", both],
  ["owner-requests", "/owner/requests", both],
  ["owner-request", "/owner/requests/req-1", both],
  ["pet-edit", "/owner/pets/pet-rex", owner],
  ["auth", "/auth", fresh],
  ["owner-account", "/owner/account", fresh],
  ["account", "/account", both],
  ["account-sitter", "/account", sitter],
  ["account-guest", "/account", fresh],
  ["settings", "/settings", both],
  ["settings-sitter", "/settings", sitter],
  ["help", "/help", owner],
  ...["legal","terms","privacy","about","services","contact","how-it-works"].map(path => [path, "/"+path, owner]),
  ["sitter-start", "/sitter/start", fresh],
  /* ETHALA 1.2: the application replaced the join steps (their old
     addresses still forward here). */
  ["apply-identity", "/sitter/apply/identity", sitter],
  ["apply-contact", "/sitter/apply/contact", sitter],
  ["apply-area", "/sitter/apply/area", sitter],
  /* Updated in ETHALA 1.5: the sitter's area has been administrative only
     since ETHALA 1.2 (no map choice there, so this step timed out); the map
     picker lives on the owner's need location. */
  ["map-location-picker", "/owner/need/location", owner],
  ["apply-quiz", "/sitter/apply/quiz", sitter],
  ["apply-documents", "/sitter/apply/documents", sitter],
  ["apply-submit", "/sitter/apply/submit", sitter],
  ["sitter-requests", "/sitter/requests", sitter],
  ["health-record", "/owner/pets/pet-rex", { ...caring, activeWorkspace: "owner" }],
  ["health-deciding", "/sitter/requests", deciding],
  ["health-caring", "/sitter/requests?tab=validated", caring],
  ["health-missing", `/owner/request/amina-b?${req}`, unanswered],
  ["health-publish", "/owner/need/publish", { ...unanswered, need: { ...owner.need, communeCode: "hydra", dates: { start: isoIn(20), end: isoIn(24) } } }],
  ["sitter-profile", "/sitter/profile", sitter],
  ["sitter-about", "/sitter/profile/about", sitter],
  ["sitter-experience", "/sitter/profile/experience", sitter],
  ["sitter-professional", "/sitter/profile/professional", sitter],
  ["sitter-services", "/sitter/profile/services", sitter],
  ["sitter-animals", "/sitter/profile/animals", sitter],
  ["sitter-housing", "/sitter/profile/housing", sitter],
  ["sitter-care", "/sitter/profile/care", sitter],
  ["sitter-limits", "/sitter/profile/limits", sitter],
  ["sitter-availability", "/sitter/profile/availability", sitter],
  ["sitter-trust", "/sitter/trust", sitter],
  /* ETHALA 2.0, second audit: the shorter ways. */
  ["explore-favourites", "/?view=explore&saved=1", { ...owner, favoriteSitters: ["amina-b", "karim-t"] }],
  ["animal-fill", "/?animal=pet-rex&fill=1", unanswered],
  ["owner-ask-again", "/owner/requests/req-1", { ...both, requests: [{ ...request, sitterId: "amina-b", dates: { start: isoIn(-9), end: isoIn(-6) }, status: "accepted", respondedAt: ago(20000), completion: { confirmedAt: ago(600), review: null } }] }],
  ["owner-accepted", "/owner/requests/req-1", { ...both, requests: [{ ...request, sitterId: "amina-b", status: "accepted", respondedAt: ago(600) }] }],
  ["owner-asked", "/owner/requests/req-1", { ...both, requests: [{ ...request, thread: [{ id: "q1", author: "sitter", text: "Rex a-t-il déjà dormi ailleurs ?", createdAt: ago(90) }] }] }],
  ["sitter-refused", "/sitter/posts/post-own", { ...sitter, proposals: [], posts: [{ ...post, ownerName: "Samir K.", pet: { ...post.pet, species: "fish", kindId: null, name: "Bulle" } }] }],
  ["messages-first", "/messages/to/karim-t", both],
  ["sitter-preview", "/sitter/preview", sitter, true],
  ["sitter-published", "/sitter/published", sitter],
  ["messages", "/messages", both],
  ["messages-notifications", "/messages?tab=notifications", both],
  ["thread", "/messages/conv-1", both],
  ["thread-new", "/messages/to/amina-b", both],
  ["notfound", "/nowhere", owner],
  ["not-available", "/book/x", owner],
  /* ETHALA 1.2: the admin demo, with its own session. */
  ["admin-login", "/admin/login", owner],
  ["admin-overview", "/admin", owner, false, null, ADMIN],
  ["admin-applications", "/admin/applications", owner, false, null, ADMIN],
  ["admin-dossier", "/admin/applications/app-applicant-rania-d", owner, false, null, ADMIN],
  ["admin-dossier-answers", "/admin/applications/app-applicant-walid-k", owner, true, null, ADMIN],
  ["admin-users", "/admin/users", owner, false, null, ADMIN],
  ["admin-reviews", "/admin/reviews", owner, false, null, ADMIN],
  ["admin-settings", "/admin/settings", owner, false, null, ADMIN],
].filter(([name]) => filter.split(",").some(part => name.includes(part)));

/* ------------------------------------------------------- the measurement */
function measure() {
  const vw = document.documentElement.clientWidth;
  const out = { overflow: [], spill: [], overlap: [], truncated: [] };
  const describe = (el) => {
    const t = (el.innerText || el.textContent || el.getAttribute?.("aria-label") || "").trim().replace(/\s+/g, " ");
    const tag = el.tagName.toLowerCase();
    return `${tag}${el.id ? `#${el.id}` : ""} "${t.slice(0, 60)}"`;
  };
  const visible = (el) => {
    /* ETHALA 1.3: the content of a closed <details> is not drawn (it keeps
       stale boxes), only its <summary> is. */
    for (let e = el, prev = null; e; prev = e, e = e.parentElement) {
      if (e.tagName === "DETAILS" && !e.open && !(prev && prev.tagName === "SUMMARY" && prev.parentElement === e)) return false;
    }
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
      if (e.getAttribute("aria-hidden") === "true" && e.closest("[data-radix-popper-content-wrapper]")) return false;
    }
    return true;
  };
  /* The layer an element is drawn in: the nearest fixed or sticky ancestor,
     or its own card in a loop, where opaque cards cover the ones behind. */
  const layerOf = (el) => {
    const card = el.closest(".sitter-list > li");
    if (card) return card;
    for (let e = el; e; e = e.parentElement) {
      const p = getComputedStyle(e).position;
      if (p === "fixed" || p === "sticky") return e;
    }
    return null;
  };
  /* Intersect a rect with every element from `from` upward that clips — for
     a text run that includes its own element: a `truncate` span clips its
     own text, and the hidden part is not drawn anywhere. */
  const clip = (rect, from) => {
    let { left, top, right, bottom } = rect;
    for (let e = from; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      const cx = s.overflowX !== "visible" || s.clipPath !== "none";
      const cy = s.overflowY !== "visible" || s.clipPath !== "none";
      if (!cx && !cy) continue;
      const r = e.getBoundingClientRect();
      if (cx) {
        left = Math.max(left, r.left);
        right = Math.min(right, r.right);
      }
      if (cy) {
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
    }
    return { left, top, right, bottom };
  };
  const area = (r) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);

  /* 1. Sideways scrolling. */
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) {
    const culprits = [];
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 1 || r.left < -1) {
        const c = clip(r, el.parentElement);
        if (c.right > vw + 1 || c.left < -1) {
          /* Only the outermost offender, not every child of it. */
          if (!culprits.some((p) => p.contains(el))) culprits.push(el);
        }
      }
    }
    out.overflow.push(`scrollWidth ${sw} > ${vw}: ${culprits.slice(0, 4).map(describe).join(" | ")}`);
  }

  /* 2. Collect text runs and icons. */
  const runs = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.data.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest("script,style,noscript,.sr-only,[hidden]")) continue;
    if (!visible(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const c = clip(r, el);
      if (c.right - c.left < 2 || c.bottom - c.top < 2) continue;
      runs.push({ el, rect: c, raw: r, kind: "text", layer: layerOf(el), label: n.data.trim().slice(0, 40) });
    }
  }
  for (const svg of document.body.querySelectorAll("svg")) {
    if (!visible(svg)) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 4) continue;
    /* ETHALA 1.5: a decorative backdrop — hidden from assistive technology,
       never hit by the pointer, at least a screen wide and tall (the entry's
       thread) — is drawn beneath opaque copy, not beside it; it is not an
       icon. That it never shows above a word is lot02's check. */
    if (svg.getAttribute("aria-hidden") === "true" && getComputedStyle(svg).pointerEvents === "none" && r.width >= vw * 0.9 && r.height >= window.innerHeight) continue;
    const c = clip(r, svg.parentElement);
    if (c.right - c.left < 2 || c.bottom - c.top < 2) continue;
    runs.push({ el: svg, rect: c, raw: r, kind: "icon", layer: layerOf(svg), label: "[icon]" });
  }

  /* 3. Spill: text drawn outside the box of the block that holds it. */
  for (const run of runs) {
    if (run.kind !== "text") continue;
    let box = run.el;
    while (box && getComputedStyle(box).display === "inline") box = box.parentElement;
    if (!box) continue;
    const b = box.getBoundingClientRect();
    /* The DRAWN text: what a clipping ancestor hides is not spilling. */
    const r = run.rect;
    if (r.right > b.right + 1.5 || r.left < b.left - 1.5) {
      out.spill.push(`"${run.label}" spills ${Math.round(Math.max(r.right - b.right, b.left - r.left))}px out of ${describe(box)}`);
    }
  }

  /* 4. Overlap between unrelated runs of the same layer. */
  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      const a = runs[i];
      const b = runs[j];
      if (a.kind === "icon" && b.kind === "icon") continue;
      if (a.el === b.el || a.layer !== b.layer) continue;
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const inter = {
        left: Math.max(a.rect.left, b.rect.left),
        right: Math.min(a.rect.right, b.rect.right),
        top: Math.max(a.rect.top, b.rect.top),
        bottom: Math.min(a.rect.bottom, b.rect.bottom),
      };
      const w = inter.right - inter.left;
      const h = inter.bottom - inter.top;
      /* Line boxes of stacked lines overlap by a few pixels wherever the
         line height is tighter than the font's box; a collision covers a
         real share of the smaller run's height. */
      const shorter = Math.min(a.rect.bottom - a.rect.top, b.rect.bottom - b.rect.top);
      if (w > 2 && h > Math.max(4, shorter * 0.4) && area(inter) > 12) {
        out.overlap.push(`"${a.label}" × "${b.label}" (${Math.round(w)}×${Math.round(h)}px)`);
      }
    }
  }

  /* 5. Truncation: an ellipsis or a clamp that is actually cutting. */
  for (const el of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    const clamp = s.webkitLineClamp && s.webkitLineClamp !== "none";
    const ellipsis = s.textOverflow === "ellipsis";
    if (!clamp && !ellipsis) continue;
    if (!visible(el) || el.closest(".sr-only")) continue;
    if (ellipsis && el.scrollWidth > el.clientWidth + 1) out.truncated.push(`ellipsis: ${describe(el)}`);
    else if (clamp && el.scrollHeight > el.clientHeight + 1) out.truncated.push(`clamp ${s.webkitLineClamp}: ${describe(el)}`);
  }

  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])];
  return out;
}

/* ------------------------------------------------------------------ run */
const browser = await launch();
const jobs = [];
for (const lang of LANGS) for (const width of WIDTHS) for (const screen of SCREENS) jobs.push({ lang, width, screen });

const findings = [];
let next = 0;
async function worker() {
  while (next < jobs.length) {
    const { lang, width, screen } = jobs[next++];
    const [name, path, state, openFolds, drafts, entries] = screen;
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce", serviceWorkers: "block" });
    await mockMapTiles(context);
    await context.addInitScript(
      ({ lang, state, drafts, entries }) => {
        if (sessionStorage.getItem("__seeded")) return;
        sessionStorage.setItem("__seeded", "1");
        localStorage.clear();
        localStorage.setItem("nidz.lang", lang);
        if (state) localStorage.setItem("nidz.demo", JSON.stringify(state));
        for (const [scope, value] of Object.entries(drafts ?? {})) localStorage.setItem(`nidz.draft.${scope}`, JSON.stringify(value));
        for (const [key, value] of Object.entries(entries ?? {})) localStorage.setItem(key, value);
      },
      { lang, state, drafts, entries },
    );
    const page = await context.newPage();
    try {
      await page.goto(`${BASE}${path}`);
      await page.waitForSelector("h1", { timeout: 15000 }).catch(() => {});
      if (name === "map-location-picker") {
        const mapLabel = { en: "Select on map", fr: "Choisir sur la carte", ar: "اختيار نقطة على الخريطة" }[lang];
        await page.getByRole("button", { name: mapLabel, exact: true }).click({ timeout: 5000 });
      }
      if (name.startsWith("map-")) await page.locator(".maplibregl-canvas").first().waitFor({ timeout: 15000 });
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      if (name === "admin-dossier-answers") {
        await page.locator("#admin-main header nav button").nth(3).click();
        await page.locator("#d-quiz").waitFor();
      }
      if (openFolds) {
        for (const b of await page.locator('button[aria-expanded="false"][data-state="closed"]').all()) {
          if (await b.isVisible()) await b.click().catch(() => {});
        }
      }
      await page.waitForTimeout(150);
      /* A screen that redirected was not measured: say where it landed, so
         « 0 problems » is never a screen that was never drawn. */
      const landed = new URL(page.url()).pathname;
      if (landed !== new URL(`${BASE}${path}`).pathname) findings.push({ kind: "redirect", lang, width, name, item: `→ ${landed}` });
      const out = await page.evaluate(measure);
      for (const [kind, list] of Object.entries(out)) {
        for (const item of list) findings.push({ kind, lang, width, name, item });
      }
    } catch (e) {
      findings.push({ kind: "error", lang, width, name, item: e.message.split("\n")[0] });
    }
    await context.close();
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
await browser.close();

/* Group identical findings across widths and languages, so one bug is one
   line with the places it shows up. */
const grouped = new Map();
for (const f of findings) {
  const key = `${f.kind} | ${f.name} | ${f.item.replace(/\(\d+×\d+px\)|\d+px/g, "")}`;
  const g = grouped.get(key) ?? { ...f, where: new Set() };
  g.where.add(`${f.lang}@${f.width}`);
  grouped.set(key, g);
}
const order = ["error", "overflow", "overlap", "spill", "truncated", "redirect"];
const rows = [...grouped.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name));
for (const g of rows) console.log(`${g.kind.toUpperCase().padEnd(9)} ${g.name.padEnd(20)} ${g.item}\n          at ${[...g.where].join(" ")}`);
const blocking = rows.filter((g) => g.kind !== "truncated" && g.kind !== "redirect").length;
const redirects = rows.filter((g) => g.kind === "redirect").length;
console.log(`\n${jobs.length} renders · ${blocking} layout problem(s) · ${rows.length - blocking - redirects} truncation(s) · ${redirects} redirected screen(s)`);
process.exitCode = blocking ? 1 : 0;
