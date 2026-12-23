# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Pet owners** — people in Algeria who own a pet — dogs, cats and cage birds first, and since ETHALA 1.7 also parrots, rabbits, guinea pigs, hamsters, pet mice, ferrets, aquarium fish, tortoises and turtles, snakes and chameleons, or an animal outside that list — and need someone to care for their animal while they are away or unavailable. An owner may have several animals, and they will not all have the same needs. Their situation is one of uncertainty rather than scarcity: the hard question is not "where do I find someone?" but **"is this the right person for my animal, and do I have enough information to trust them?"** They arrive anxious about handing over a family member to a stranger.

**Pet-sitters** — individuals offering pet-care services in their own home or at the owner's. Their job is to present how they actually care for animals, receive requests that genuinely fit their limits and environment, build a reputation, and win further opportunities.

Both sides are Algerian, mobile-first, and read **French, Arabic, or English** (`fr`, `ar`, `en`; Arabic is RTL).

## Product Purpose

ETHALA is an **Algerian pet-sitting marketplace** connecting pet owners with pet-sitters nearby. The animals it knows are one central catalogue (`src/data/animal-catalogue.ts`: thirteen categories plus « Autre », each with its breeds or species, its services and its acceptance rules); a sitter states, per category, every breed or only some. It must not behave as a plain classifieds catalogue. "Nearby" is a matching input, not a claim of national coverage: administrative geography data covering the whole country never licenses a promise of supply everywhere.

Owner-side value chain: **find → understand → trust → hand over the animal with peace of mind.**

Success is a hand-over the owner felt calm and informed about, and a sitter who received requests they were genuinely suited to.

## Positioning

**Trust is a product function, not a marketing layer.** ETHALA's differentiator is that every trust signal has a stated, visible provenance — what the user declared, what ETHALA verified, what the community generated, and what the platform observed are kept distinct and never blurred into one flattering score. Matching separates hard constraints (animal, dates, care type, location, the sitter's stated limits and environment) from soft preferences, and explains itself instead of being a decorative black box.

## Operating Context

- Algeria; currency is always **Algerian Dinar**, formatted via `formatDZD(amount, locale)` in `src/utils/format.ts`.
- Trilingual `en` / `fr` / `ar` with full RTL for Arabic. All user-facing copy passes through i18n keys present in all three locale files.
- Mobile-first usage; PWA installable (`vite-plugin-pwa`, `registerType: 'autoUpdate'`).
- Two primary journeys documented in the design system: owner (discovery → need definition → results → sitter profile → request → after the stay) and sitter (intro → identity → location → profile creation → services, animals accepted, housing).
- Since ETHALA 1.7, two ways to find care: the owner searches and asks one sitter (a direct request), or publishes the request so that sitters propose (a published request and its proposals; the owner accepts one). Neither books or pays anything. One account holds both spaces; it is opened through a sign-up journey whose Google, Apple and SMS steps are prototypes that contact nobody.
- Since ETHALA 1.0, both spaces explore the same way (a place, filters, a count, a list or a map of approximate zones), and the sitter's home is the published requests in two tabs: « Pour vous » (what fits the sitter's own declarations) and « Toutes les demandes » (everything open, each saying what does not fit). Fitting is never availability. After an acceptance, the owner follows the arrangement on a timeline; « Garde effectuée » exists only once the owner confirms it, and the review that may follow is local and marked as simulated. Since ETHALA 1.2 that review — one per arrangement, by its owner only — appears on the sitter's profile tagged as left on this device, and a moderated comment keeps its rating.
- Since ETHALA 1.2 a sitter no longer publishes: a profile becomes findable only after an **admission application** (private identity and contact, presentation, services within rate limits, a quiz, a simulated identity document) is approved in the demo admin area and activated. The admin area has fictional identities and no security. See `docs/ETHALA-1.2-PROGRESS.md`.
- **Admission and activation are separate.** A sitter first answers the ten assessment questions, then selects fictional national ID and selfie specimens. After submission, the sitter can complete personal information, experience and services, and care and safety while the application is pending. The services section includes an explicit food declaration alongside pricing. Activation requires an approved application and a complete profile. The assessment is ten written answers, the same questions for everyone, with no mark; a person evaluates each one, and an application with an answer judged dangerous cannot be approved. The first finished attempt is locked and only an admin can request another. None of it appears on a public profile. Declared availability is a statement by the sitter.
- **An animal carries its health and its care.** Its owner declares its vaccinations when creating it, and may keep a health record (dates, photos, PDFs). A sitter reads the vaccination status and the needs before accepting; the care details (food, treatment, vet, emergency contact) and the health record open to the sitter of a confirmed care only, and close when it ends or is cancelled. Declared is never verified. See `docs/ETHALA-PRE-BETA.md`.

## Capabilities and Constraints

**Stage: pre-launch startup.** Intended to become a real marketplace with real Algerian sitters and owners; design and code should be judged against production readiness and trust that survives real users — not against demo polish.

**Currently a front-end prototype with no backend.** Marketplace data comes from fixtures and browser-local state. Both workspaces share one map, MapLibre over the OpenStreetMap Standard layer, with a List fallback. Users can give a location with GPS, a map point, or a wilaya and optional commune. A place is published as an approximate area by default; an exact point is shown only when its owner chooses it on a screen that says who will see it. A point used for a search stays in memory and only its area is kept in the settings. Any future backend must enforce publication privacy independently. See [map and location privacy](docs/MAP-AND-LOCATION.md).

**Stack (existing):** Vite 5 + React 18 + TypeScript (SWC), shadcn/ui on Radix, Tailwind CSS 3, react-router-dom 6, lucide-react, MapLibre GL JS. Unit tests use `node:test` and browser checks use Playwright (`e2e/`).

**Honesty constraint (absolute):** never make a simulated or demo feature look genuinely functional. Never invent verification, reviews, availability, payment protection, booking confirmation, insurance, guarantees, real users, or trust metrics that do not exist. A prettier interface must never become less honest, less accessible, or more ambiguous.

**Explicitly undecided product facts:** payment, booking, verification, insurance, commission, and ranking mechanisms are all unvalidated. The one decision taken (ETHALA 1.2): the beta charges **0 % commission** and no fee of any kind; a later commission model is only a design study (`docs/ETHALA-1.2-BACKEND-HANDOFF.md`). The current prototype is not product truth. These must not be designed as though settled without the user's decision.

## Brand Commitments

- **Name: ETHALA.** Canonical string is the `common.appName` i18n key (`ETHALA` in en/fr, `ETHALA` in ar); prefer `t("common.appName")` over a literal. The legacy name "PetLink DZ" was removed in the Audit 1.1 rebrand and must not reappear.
- **A real logo / brand asset set exists or is being produced** and future work should use it rather than inventing a mark.
- **Brand feel (project brand commitment):** calm, human, reliable, warm, clean, contemporary, accessible.
- **The current visual system is a baseline, not a ceiling.** The user explicitly authorized substantially redesigning the visual system, layouts, components, typography, color usage, navigation, spacing, and overall art direction where a stronger result is achievable. No visual decision is to be preserved merely because it already exists. This license covers appearance only — product truth, trust and safety rules, privacy, accessibility, core marketplace logic, and honest representation of functionality are preserved regardless.
- `CLAUDE.md` governs the design workflow; `DESIGN.md` describes the implemented visual baseline, which is open to replacement within the license above. Audit 1.2's white canvas and Inter-only typography are historical. The 1.4 baseline (mist `#EDF2F0`, white cards) is historical too: ETHALA 1.0 implements the approved palette — primary `#0B4B46`, terracotta `#A84F32`, ink `#18211F` — with a warm owner space (`#F5E7D6` / `#FFF9F2`) and a sage sitter space (`#E3EEE9` / `#F7FBF9`), and keeps Readex Pro for Latin and Arabic. The latest explicit brief governs authorized visual changes; product truth and mandatory safeguards remain.

## Evidence on Hand

- **Real:** the existing product documentation, the screen-by-screen audit and plan (`docs/Audit 1.1.md`, `docs/NIDZ-1.1-IMPLEMENTATION-PLAN.md`), and the brand name and logo assets.
- **Not real:** every sitter, listing, rating, price, availability, and booking currently displayed is placeholder. There are no real reviews, no verified sitters, and no confirmed onboarded users.
- Whether genuine sitter photography or real onboarded sitters will be available was **not confirmed** in the interview — until it is, treat all displayed people and content as placeholder and label it as such.

## Product Principles

1. **Trust is engineered, not decorated.** Every claim shown to an owner carries a visible provenance; unverified is stated as unverified.
2. **Relevance over inventory.** Show the sitters who actually fit the animal, dates, care type, location, and the sitter's own stated limits — before showing more.
3. **Serenity through predictability.** At each step the user knows what is asked, why ETHALA asks it, what happens next, what is confirmed, and what is not yet.
4. **Honesty outranks beauty.** When an aesthetic improvement would imply a capability that does not exist, the capability wins and the aesthetic yields.
5. **Algerian and trilingual by construction.** DZD, and en/fr/ar with RTL, are design inputs from the first sketch — never a retrofit.

## Accessibility & Inclusion

Accessibility ranks above design-system consistency and aesthetic preference in the product's own priority order. Concretely: mobile-first responsive behavior must be preserved, Arabic RTL layouts must be tested rather than assumed, color must meet contrast requirements and never be the sole carrier of meaning, and touch targets must meet the ETHALA minimum defined in the design system.
