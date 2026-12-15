# P02-QA-BASELINE: ETHALA 1.5 QA baseline (before any redesign)

Branch ETHALA-1.5 @ 78d807b. No application source was edited. Scripts and raw logs: `/tmp/claude-0/s/736798957442/scratchpad/qa/` (`cap.cjs`, `repro.cjs`, `repro2.cjs`, `repro3.cjs`, `perf.cjs`, `perf.jsonl`, `layout.log`, `build.log`, `cap-log.json`). This also serves as the AGENT-TRIALS exercise "navigation/map flow and responsive defect sweep".

## 1. Environment
- Browser: Chromium 158.0.8127.88 (Playwright 1.63.0, headless). Firefox and WebKit not installed or run: **NOT TESTED** (coverage gap).
- Viewports: 390x844 (m), 1440x900 (d), 768x1024 (t768), 1920x1080 (w1920); audit-layout adds 320. DPR 1. JPEG q72.
- Locales: fr and ar (RTL). en NOT TESTED. Roles: signed-out, owner (seeded Lina Kaci, dog Rex), sitter (draft, submitted, approved-not-activated, listed, suspended), fictional admin Nadia K. Synthetic seeds from `e2e/lib.mjs` only.
- Map: OpenFreeMap mocked (`mockOpenFreeMap`: blank style, no tiles). Map visuals are therefore NOT representative of the real basemap.
- Dev server :8080 for captures and repros; production build served by `vite preview` :4173 for perf (stopped; port 4173 now closed, 8080 untouched).
- Lighthouse is not installed and was not installed. No field data (no INP or p75); only lab numbers.

## 2. Captures
| Set | Path | Count | Notes |
|---|---|---|---|
| Existing harness, fr | `docs/design-studio/baseline/captures/fr/` | 66 (33 screens x m/d) | `node e2e/capture.mjs ... fr` |
| Existing harness, ar | `docs/design-studio/baseline/captures/ar/` | 66 | RTL |
| Current routes missed by harness | `docs/design-studio/baseline/captures/extra/{m,d}-{fr,ar}-<name>.jpg` | 140 | 35 screens x 2 viewports x 2 locales (see list below) |
| Wide/tablet | `.../extra/w1920-fr-{welcome,owner-explore-map}.jpg`, `t768-fr-{welcome,owner-explore-map}.jpg` | 4 | fr only |
| Reproduction evidence | `docs/design-studio/baseline/captures/repro/*.jpg` | 11 | see section 3 |

`extra` names: welcome, start, register, login, owner-explore-list, owner-explore-map, owner-animals, sitter-profile, demandes-{received,sent,validated}, messages-{conv,notif}, settings-{security,notifications,preferences,location,help,legal,account}, apply-{start,dashboard-draft,identity,quiz,documents,submit}, hub-{submitted,approved-notactive,listed,suspended}, admin-{login,overview,list,dossier}. A seeded dossier decision dialog is covered in repro (`repro/admin-in-review.jpg`, `admin-reject-empty-reason.jpg`).

**Stale or redirecting entries in `e2e/capture.mjs`** (checked with a no-screenshot dry run, 390x844 fr; no entry returned 404 except the intentional `notfound`):
- `home` `/` with an empty seed goes to `/welcome` (it duplicates `welcome`).
- `pets` `/owner/pets` redirects to `/` (the Accueil animals view), so it duplicates `home-owner`.
- `auth` `/auth` and `owner-account` `/owner/account` both redirect to `/register`. `sitter-name` `/sitter/join/name` redirects to `/sitter/start`.
- 4 of 33 shots therefore show another screen than their name (and `home`/`pets` are duplicates). The harness lacks `/start`, `/login`, explore map, Demandes tabs, `/settings/:section`, admission steps and `/admin`.
- Route notes from my own pass: `/start` redirects to `/welcome` for a signed-out device (`extra/m-fr-start.jpg` is the welcome screen). `/sitter/apply/identity` and `/sitter/apply/contact` go to `/sitter/apply/area` and `/sitter/apply/documents` goes to `/sitter/apply/quiz`, because the seeded drafts lack earlier steps. Those steps are not captured and are **NOT TESTED** visually in their own right (log: `cap-log.json` `final` field). Inspected visually: `extra/m-fr-owner-explore-map.jpg`, `extra/m-fr-hub-suspended.jpg`, `extra/d-fr-admin-dossier.jpg`, all render. Not all captures were viewed.
- Hub states: the four sitter hubs all render the h1 "Ma candidature pet-sitter". I only viewed suspended. Whether draft/submitted/approved/listed hubs differ as intended is unconfirmed beyond the route loading with 0 page errors.

## 3. Reproductions
Requirement IDs come from `docs/design-studio/redesign-requirements/*.md`.

### OBSERVED BUG / RISK
1. **Map selection does not carry to the list** (OWN-008, OWN-009, DISC-001). On desktop map, a keyboard-activated zone marker (`aria-pressed` true, preview card opened with 5 sitter links) then the Liste button gives `?view=explore` (the `display=map` param is dropped), and 8 cards show with no highlight or scroll to the selected zone. The selected zone is not in the URL either. Evidence: `repro/map-marker-selected.jpg`, `repro/map-to-list-after-select.jpg`; `repro.cjs` output `pressed-after`, `list-url`, `list-cards 8`.
2. **Tab order past the map is long** (OWN-009, A11Y-001). After a cluster expands, Tab goes member markers -> Zoomer/Dézoomer/Centrer -> then global header, footer and nav links before reaching the list toggle. The map controls come first, and there is no skip link or previous/next group control. Evidence: `tab-sequence` in `repro.cjs` output, `repro/map-cluster-keyboard-enter.jpg`. This is a risk and not a failure: members are reachable.
3. **Admin refusal reason minimum is silent until submit** (admin decisions). A one-word "ok" reason (2 chars) is refused with a red "Indiquez un motif." only after pressing "Confirmer le refus"; the code requires at least 3 characters (`AdminDossier.tsx:134`) but the label gives no minimum. Evidence: `repro/admin-reject-empty-reason.jpg`, `repro/admin-reject-done.jpg`. Severity is low and not release-blocking.
4. **Layout sweep, 1 real overlap** (see section 4): `admin-dossier` fictional ID specimen "Expire le 2034-05-31" collides with the "SPÉCIMEN FICTIF" stamp (88x11 px) at all fr widths. It is a decorative specimen, so low impact.
5. **Existing copy contradiction already logged** (OWN-003): the OTP screen shows "Aucun SMS" next to "Code envoyé au". I did not re-run the OTP screen and have not reconfirmed it; carried as a requirements-doc finding only. See NOT TESTED.

### OBSERVED OK
- **Cluster keyboard access** (OWN-009). The cluster is a native `<button>` (`aria-label` "6 résultats ici — zoomer", tabindex 0). Focus then Enter zoomed the map and replaced it with a count marker "5 résultats, zone Alger" and a dot marker, both focusable `<button>`s. Evidence: `repro/map-cluster-keyboard-enter.jpg`, `after-enter-markers` in output. Touch not tested.
- **Zone selection** is announced via `aria-pressed`; the preview lists member sitters as links (`/sitters/amina-b`, `karim-b`, ...). Evidence: `repro/map-marker-selected.jpg`.
- **Map failure fallback** (abort of tiles.openfreemap.org): role=status "La carte n'est pas disponible. La carte n'a pas pu se charger. Les mêmes résultats sont dans la liste." plus a "Voir la liste" action; the URL stays `display=map`. Evidence: `repro/map-abort-fallback.jpg`.
- **Return from profile restores place** (390x844 fr, `/search?species=dog&care=boarding`, 4 cards): scroll y=1088 before the profile and after Back; same URL. Evidence: `repro/return-before.jpg`, `repro/return-after.jpg`. Not tested: restoring from the Accueil explore view with filter-sheet edits or a map viewport.
- **Sitter admission draft survives reload**: `/sitter/profile/about` text typed then reload gave the same value and a not-saved notice (`sitter-after-reload` `notice:true`). Evidence: `repro/draft-sitter-after-reload.jpg` (earlier run).
- **Admin decision needs a reason**: with no text, pressing "Confirmer le refus" shows "Indiquez un motif." and the status stays unchanged. Evidence: `repro/admin-reject-empty-reason.jpg`. The admin banner states "identités fictives, aucune authentification ni sécurité réelle" (`extra/d-fr-admin-dossier.jpg`).
- **Honesty copy** seen in the dossier: "Le numéro n'a pas été vérifié : ETHALA n'envoie aucun code dans ce prototype"; the specimen documents are stamped SPÉCIMEN FICTIF. A grep of `src/locales/fr.json` for envoyé/vérifié found only negations ("Rien n'a été envoyé", "aucun profil n'affiche « identité vérifiée »", "rien n'est vérifié"), with no positive claim of verification, sending or delivery in fr. (grep only; ar/en not grepped.)

### NOT REPRODUCIBLE
- Owner pet form text field after reload (`/owner/pets/new`): the form opens on species selection with no text input until a species is chosen, and my script filled the wrong first input. Chien stayed selected after reload (`repro/draft-owner-after-reload.jpg`), but I cannot say whether that is a stored draft or a default; the name field was not verified. Evidence: `repro3.cjs` output `owner-after-reload {"v":""}`. Needs a manual retest.

### NOT TESTED
- Touch and pointer-drag map interaction; clustered-card expansion with the real OpenFreeMap tiles (smoke script `e2e/openfreemap-smoke.mjs` not run).
- Reduced-motion captures, screen reader behaviour, Firefox/WebKit, English locale, Arabic reproductions (the repros ran in fr only; ar only appears in captures).
- Real transfer under network throttling, field INP, contrast measurement, tablet 768 for anything other than two screens.
- OTP copy contradiction (OWN-003), `/sitter/apply/identity` and `/documents` steps rendered with a complete seed, full admin approve/suspend dialogs.

## 4. Layout sweep
Command: `node e2e/audit-layout.mjs --langs=fr,ar --widths=320,390,1440` (log `qa/layout.log`). Result: "540 renders, 2 layout problem(s), 10 truncation(s), 9 redirected screen(s)".
- OVERLAP: `admin-dossier` "Expire le 2034-05-31" x "SPÉCIMEN FICTIF" (88x11 px) at fr@320, fr@390, fr@1440. Not in ar.
- ERROR: `map-location-picker` "locator.click: Timeout 5000ms exceeded" at all six fr/ar widths (a script or selector failure, so that screen is NOT TESTED by the sweep; possibly stale against the current picker).
- No horizontal overflow or text spill reported in any screen/width/locale.
- TRUNCATED (line clamps, listed by the tool, not failures): `messages` last-message preview (fr and ar @320/390), `sitter-feed` "Besoins" notes in fr and ar. Deliberate 2-line teasers.
- REDIRECTED (stale audit entries): account-guest, apply-contact, apply-documents, apply-identity, auth, home, owner-account, sitter-propose, sitter-trust, so those 9 were audited as the screen they redirect to.

## 5. Performance baseline (lab, dev-only data excluded)
Method: `npm run build`, `vite preview` on 127.0.0.1:4173, Playwright CDP, Chromium 158, 390x844, DPR 1, cold load (new context, cache disabled, service worker blocked), mocked map style, fr, seeded owner state for explore. Network unthrottled (localhost); CPU 1x and 4x (CDP `Emulation.setCPUThrottlingRate`). 3 runs each. Metrics from PerformanceObserver (LCP, layout-shift without recent input, longtask). Raw: `qa/perf.jsonl`.

| Route | CPU | LCP ms (3 runs) | CLS | Long tasks (count / total ms) | JS kB | CSS kB | Img kB | Font kB | Requests |
|---|---|---|---|---|---|---|---|---|---|
| /welcome | 1x | 192, 180, 172 | 0 | 0 / 0 | 532 | 22 | 66 | 31 | 107 |
| /welcome | 4x | 528, 524, 524 | 0 | 2 / 211-230 | 532 | 22 | 66 | 31 | 107 |
| owner explore list (`/?view=explore`) | 1x | 304, 256, 288 | 0 | 0 / 0 | 522 | 22 | 75 | 31 | 114 |
| owner explore list | 4x | 740, 840, 840 | 0 | 3 / 342-351 | 522 | 22 | 75 | 31 | 114 |

Caveats: sizes are CDP `encodedDataLength` as received from the local preview server; they are not production CDN numbers. About 107 requests on /welcome means many small chunks; this was not analysed. Variation across runs is small. These are lab figures, not field CWV, and the numbers are goals-vs-lab only. The explore map view was not measured (the map chunk loads lazily; map costs are NOT TESTED). Interaction lag and frame pacing are NOT TESTED.

Build output (`qa/build.log`, built in 8.57 s, 179 asset lines, PWA precache 143 entries / 1789.70 KiB):
- `index-DLtXLqR7.js` 985.41 kB (gzip 340.19 kB), the main entry bundle, above Vite's 500 kB warning threshold.
- `MapLibreMap-CyArT1JK.js` 1,110.08 kB (gzip 309.17 kB), lazy; `maplibre-gl-worker-*.js` 523.67 kB; `MapLibreMap-*.css` 71.55 kB gzip.
- `index-DOeO6JIF.css` 120.89 kB (gzip 21.83 kB).
- Other notable chunks: `fields` 44.12 kB, `SitterProfileView` 30.19 kB, `OwnerExplore` 27.23 kB, `Register` 25.90 kB (as parsed from the build log; the awk column parse was rough, so check against `build.log` before quoting).

## 6. Blockers and gaps
- No Firefox/WebKit; no Lighthouse; no field data.
- Real map tiles not exercised (mocked style), so map visual fidelity and cluster behaviour on real tiles are unverified.
- The owner draft check and OTP copy check are open; seed fixtures for admission steps beyond the first need richer drafts to reach identity/documents.
- Working tree contains unrelated modified files from other tasks (e.g. DESIGN.md, `.impeccable/`); I changed nothing outside `docs/design-studio/baseline/`.
