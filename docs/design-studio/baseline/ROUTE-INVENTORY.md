# ETHALA 1.5 — Route and primitive inventory (baseline, P02-UX-INVENTORY)

Method: source reading only (`src/App.tsx`, `src/data/navigation.ts`, `components/layout/*`, `FlowScreen`, `components/explore/*`, tailwind/CSS tokens, grep of pages). No browser was used; rendered states are **pending QA (P02-QA-BASELINE)**. "Not inspected" = the page file was not opened. Counted by hand: about 81 route elements, 13 of them redirects.

## 1. Shells

| Shell | File | Used by | Notes |
|---|---|---|---|
| `Layout` | `components/layout/Layout.tsx` | every route under `<Route element={<Layout/>}>` | Sticky `Header` (56px, 72px at md) + `<main key=pathname class=page-in>` + `Footer` + mobile `WorkspaceNav`. Moves focus to the first visible `main h1` on non-POP navigation and scrolls to top. Bar hidden when not signed in or on a focus screen. |
| `FlowScreen` | `components/shared/FlowScreen.tsx` | all flow/step routes (outside Layout) | Single centred column: `max-w-[560px]`, or 720 with `wide`. Top bar = `BackButton` + optional progressbar (max 280px) + `topEnd`. Action bar is `sticky bottom-0` (primary, then secondary; reversed on mobile). h1 takes focus on mount; scrolls to top. |
| `AdminLayout` | `pages/admin/AdminShell.tsx` | `/admin/*` | Own shell, no site chrome. `lg:grid-cols-[16rem_1fr]` sidebar; under lg a top aside with a horizontally scrolling nav. Own session gate. |
| Conversation | `pages/MessageThread.tsx` | `/messages/:id`, `/messages/to/:sitterId` | Full-screen thread with its own top bar and composer (outside Layout). |
| Focus screen | `isFocusScreen` in `data/navigation.ts` | `/sitters/:id` only | No main navigation; wordmark and Back only; fixed pill action bar inside the page (`SitterProfile.tsx`). |

Gate: `SessionGate` wraps all routes. A signed-out device with an account goes to `/login?next=`. Anything not in `PUBLIC_PATHS` is private. A device with no account sees the page, which explains what an account allows.
Space theme: `SpaceTheme` sets `html[data-space=owner|sitter|neutral]` from `resolveWorkspace(path, activeWorkspace)`.

## 2. Routes — public entry and account opening (flow shell)

| Path | Component file | Shell | Access | States/variants seen in source |
|---|---|---|---|---|
| `/welcome` | `pages/onboarding/Welcome.tsx` | flow, edge to edge | public | Landscape and portrait art, create account / sign in, language. Visuals not inspected. |
| `/register` | `onboarding/Register.tsx` `RegisterStart` | flow | public | Method choice: Google, Apple, phone (all simulated, `DemoNotice`). |
| `/register/:step` | `RegisterStepScreen` | flow | public | Steps `name`, `phone`, `code`, `photo`. Which steps appear depends on the method (`REGISTER_STEPS[method]` in `auth/providers`). Draft kept; code step accepts six digits. |
| `/login` | `Login` | flow | public | Reopens the account held in the browser. Accepts `?next=`. |
| `/auth` | `pages/Auth.tsx` | flow | public | Forwards to `/register` with `next`. Not inspected. |
| `/start` | `onboarding/Start.tsx` | flow | public | Owner/sitter split with `journeys/*` art. |
| `/owner/account` | `owner/OwnerAccount.tsx` | flow | private | Forwards to `/register` when there is no account. Not inspected. |

## 3. Routes — owner

| Path | Component | Shell | Access | States/variants |
|---|---|---|---|---|
| `/` | `pages/Index.tsx` | Layout | public path but redirects to `/welcome` without a session; sitter space goes to `workspaceHome` | `?view=animals` (empty state with three animal portraits, or one card per pet; `md:grid-cols-2`, `max-w-[1080px]`) or `?view=explore` (`OwnerExplore`). |
| `/search` | `pages/Search.tsx` | Layout | public | `OwnerExplore` with `syncNeed`. Criteria in the URL; `display=map`, `area=`. |
| `/sitters/:id` | `pages/SitterProfile.tsx` | Layout, focus screen | public | Column `max-w-[720px]`/`760`. Fixed action bar. Variants: example profile (`DemoNotice`), suspended or missing (`EmptyState`), `ConfirmAction`. Reads search params for the brief. |
| `/owner/need/pet` `breed` `about` `needs` `location` `care` `publish` | `owner/need/Need*.tsx` | FlowScreen | private | Seven steps. `NeedLocation` uses `PointLocationSheet`. Draft via `DraftNotice`. Entry from `Index` with `?pet=&intent=search\|publish`. |
| `/owner/pets/new`, `/owner/pets/:id` | `owner/PetEdit.tsx` | FlowScreen | private | Add and edit an animal. |
| `/owner/request/:sitterId` | `owner/request/RequestReview.tsx` | FlowScreen | private | The summary is the request flow. URL carries `care&from&to&zone&pet`. |
| `/owner/request/:sitterId/when` | `RequestWhen.tsx` | FlowScreen | private | Service and dates for one sitter. |
| `/owner/request/:sitterId/sent` | `RequestSent.tsx` | FlowScreen | private | Confirmation, `?id=`. Redirects a mismatched sitter. |
| `/owner/request/:sitterId/{phone,verify,review}` | `LegacyRequestRedirect` | redirect | private | Search params carried across. |
| `/owner/requests` | `owner/OwnerRequests.tsx` | Layout | private | `?tab=received\|sent\|validated` (`Segmented`). `DraftCards` rendered above the tab panel, so the draft shows under every tab. |
| `/owner/requests/:id`, `/owner/posts/:id` | `OwnerRequestDetail.tsx`, `OwnerPostDetail.tsx` | Layout | private | Tracking, `ConfirmAction`, `SaveFeedback`, `DemoNotice`, `EmptyState`. |
| `/owner/pets`, `/pets`, `/owner/bookings` | redirects | | | To `/` or `/owner/requests`. |

## 4. Routes — shared (both spaces)

| Path | Component | Shell | Access | States/variants |
|---|---|---|---|---|
| `/messages` | `pages/Messages.tsx` | Layout | private | `?tab=conversations\|notifications` (`Segmented`), `max-w-[720px]`, local-only `DemoNotice`, `EmptyState`. |
| `/messages/:id`, `/messages/to/:sitterId` | `pages/MessageThread.tsx` | own shell | private | Thread, composer, `DraftNotice`/`SaveFeedback`, `EmptyState`. |
| `/account` | `pages/Account.tsx` | Layout | private | Identity, animals (owner), the two spaces, help. Gear to `/settings`. Not inspected in detail. |
| `/settings` | `pages/Settings.tsx` | Layout | private | List of sections, version line from `data/app-info.ts` (`APP_VERSION = "1.0"`, stage `prototype`). |
| `/settings/:section` | `pages/SettingsSection.tsx` | Layout | private | Sections: `security`, `notifications`, `preferences`, `location`, `help`, `legal`, `account` (`pages/settings-sections.ts`). `max-w-[720px]`. `ConfirmAction` for destructive actions. |
| `/help`, `/policies` | `Help.tsx`, `Policies.tsx` | Layout | public | Content describing what the prototype does. |
| `/book/:listingId`, `/chat/:bookingId` | `NotAvailable.tsx` | Layout | private | Honest "not part of the demo" screen. |
| `*` | `NotFound.tsx` | Layout | follows the gate | `EmptyState`. |
| `/sitter/:id` | `LegacySitterRedirect` | redirect | public only when `id` is not in `SITTER_AREA` | To `/sitters/:id`, query and hash kept. |

## 5. Routes — sitter

| Path | Component | Shell | Access | States/variants |
|---|---|---|---|---|
| `/sitter/start` | `sitter/SitterStart.tsx` | FlowScreen | private | Sitter introduction. `/sitter/register` redirects here. Not inspected. |
| `/sitter/apply/identity` `contact` `area` | `sitter/apply/ApplyGeneral.tsx` | FlowScreen | private | Admission steps 1–3. `/sitter/join/{name,phone,verify,location}` redirect here. Phone shown as unverified. |
| `/sitter/apply/quiz` | `ApplyQuiz.tsx` | FlowScreen | private | Phases `intro` / `question` / `review` (draft-persisted). Locked and done states. `progress` prop on the shell. |
| `/sitter/apply/documents` | `ApplyDocuments.tsx` | FlowScreen | private | Fictional specimens, `DemoNotice`. Not inspected in detail. |
| `/sitter/apply/submit` | `ApplySubmit.tsx` | FlowScreen | private | Commitments, `DemoNotice`, `SaveFeedback`. Not inspected in detail. |
| `/sitter/profile` | `sitter/SitterProfileHome.tsx` | Layout | private | Hub. Checklist groups use native `<details>` (uncontrolled open state). Status, history, preview link. |
| `/sitter/profile/{about,services,animals,housing,limits,availability}` | `SitterBuilder.tsx` (`Step*`) | FlowScreen | private | Section editors. |
| `/sitter/profile/{experience,professional,care}` | `SitterSections.tsx` | FlowScreen | private | Section editors. |
| `/sitter/trust`, `/sitter/preview`, `/sitter/published` | `SitterTrust`, `SitterPreview`, `SitterPublished` | FlowScreen | private | Not inspected in detail. |
| `/sitter/feed` | `sitter/SitterFeed.tsx` | Layout | private | Sitter Accueil: `ExploreBar` + `ExploreMap` + `ExploreSheet` + `LocationSheet`; list and map. |
| `/sitter/posts/:id` | `SitterPostDetail.tsx` | Layout | private | Post detail. Propose action to `/sitter/posts/:id/propose` (`SitterPropose`, FlowScreen). |
| `/sitter/requests` | `sitter/SitterRequests.tsx` | Layout | private | Tabs received/sent/validated, `EmptyState`, `StatusBadge`, `DemoNotice`. |
| `/sitter/dashboard` | redirect | | | To `/sitter/requests`. |

## 6. Routes — admin (own session, `PUBLIC_PATHS` lets the gate through; `AdminGate` decides)

| Path | Component | States/variants |
|---|---|---|
| `/admin/login` | `AdminShell.tsx` `AdminLogin` | Fictional identity selector, no-security notice. |
| `/admin` | `AdminOverview` (`AdminPages.tsx`) | Six count cards (each carries a destination, `grid-cols-2 lg:grid-cols-3`) and recent decisions. |
| `/admin/applications` | `AdminApplications` | Search, 3 native `<select>` filters (status, wilaya, service), `aria-live` count, rows as links (5-column grid at lg). The list shows the assessment score and critical-mistake count. |
| `/admin/applications/:id` | `admin/AdminDossier.tsx` | One long page of `h2` sections (no index or anchors). Decision rail `xl:sticky`. Actions: startReview, approve, requestCorrection, reject, each via `useAction`. |
| `/admin/sitters` | `AdminSitters` | Suspend and reinstate with a required reason. |
| `/admin/reviews` | `AdminReviews` | Reported-review moderation (hide a comment, not the rating), empty state. |
| `/admin/settings` | `AdminSettings` | Demo session, exit. |

## 7. Navigation model

| Item | Source | Behaviour |
|---|---|---|
| Tabs, both spaces | `components/layout/workspace-nav.ts` | Accueil · Demandes · Messages · Compte. The `owns` patterns keep a tab current. At md+ the header drops Accueil because the wordmark goes to the same place. |
| Sitter bar | same | Drawn once a sitter profile exists (draft included). |
| Where things go | `data/navigation.ts` | `workspaceHome`, `sitterResumePath`, `sitterVisibility`, `navBadge`, `messagesPath`, `requestSentPath`, `requestsPath`, `postPath`, `afterSignInPath`. |
| Back | `components/shared/BackButton.tsx`, `top-bar.ts` | `fallback` path. Portals into the Header slot inside Layout. |

## 8. Shared primitives actually used

| Primitive | File | Used by |
|---|---|---|
| FlowScreen | `components/shared/FlowScreen.tsx` | Register, Need*, PetEdit, Request*, Apply*, SitterBuilder/Sections/Start/Preview/Published/Propose, OwnerAccount, NeedPublish |
| Segmented + SegmentPanel | `components/shared/Segmented.tsx` | Index, Messages, OwnerRequests, SitterRequests, SitterFeed |
| ExploreBar | `components/explore/ExploreBar.tsx` | OwnerExplore, SitterFeed (grid `md:grid-cols-[minmax(0,24rem)_auto_1fr_auto]`) |
| ExploreSheet (filters/place sheet) | `explore/ExploreSheet.tsx` | OwnerExplore, SitterFeed, LocationSheet, PointLocationSheet |
| LocationSheet / PointLocationSheet / LocationMethods | `explore/*` | explorers; NeedLocation (point sheet) |
| ExploreMap, MapLibreMap, ZonePreview | `explore/ExploreMap.tsx`, `MapLibreMap.tsx`, `OwnerExplore.tsx` | Map view. Clusters via GeoJSON source (`clusterRadius 46`, `clusterMaxZoom 13`); markers are `button.ethala-pin` |
| SaveFeedback, DraftNotice | `components/shared/SaveFeedback.tsx` | All forms and one-tap actions (`useAction`, `hooks/use-action.ts`) |
| DemoNotice, ProvenanceLabel | `components/shared/trust.tsx` | Register, Messages, Settings, profiles, Apply*, admin |
| EmptyState, ConfirmAction, StatusBadge | `components/shared/` | lists, details, settings |
| Form fields | `fields.tsx`, `NativeSelect`, `Combobox`, `KindPicker`, `KindList`, `AnimalCategories`, `AgeField`, `PhotoField`, `OptionGroup`, `Chip`, `InfoTip`, `DeclaredField` | Owner and sitter forms |
| Cards and rows | `components/sitter/SitterCard.tsx`, `SitterProfileView.tsx`, `requests/rows.tsx`, `requests/DraftCards.tsx`, `request/tracking.tsx`, `RequestSummary.tsx` | results, profile, requests |
| Other | `BrandMark`, `LanguageSwitcher`, `SpaceBadge`, `RouteLoading`, `ErrorBoundary`, `SessionGate`, `SpaceTheme` | chrome |

## 9. Token families (names only)

- Colour roles (`tailwind.config.ts` reading `src/index.css`): `background`, `foreground`, `card`, `popover`, `primary` (+ `hover`, `soft`, `deep`, `on-deep`), `secondary`, `muted`, `accent`, `track`, `brand` (+ `soft`, `hover`), `sand`, `sky`, `owner` / `sitter` (+ `surface`), `success`, `warning`, `info`, `destructive`, `border`, `input`, `ring`, `sidebar-*`.
- Space swap: `html[data-space]` overrides background, card, popover, secondary, muted, border, shadow, primary-soft.
- Type: Readex Pro Variable; sizes `display`, `display-lg`, `h1`, `h1-lg`, `title`, `price`, `name`.
- Shape and depth: radius `sm`…`3xl` (`--radius` 0.875rem), shadows `card`, `pill`, `raised`, `chrome-b`, `chrome-t`; easing `out`, `in-out`, `drawer`.
- Layout: `container` padding 1rem, 1.5rem sm, 2rem lg; `2xl` 1400px; custom variant `landscape-wide`.
- Utility classes in CSS: `page-in`, `surface`, `surface-press`, `has-pinned-action`, `has-bottom-nav`, `ethala-pin`.

## 10. Animations that exist

| Name | Where defined | Duration / use |
|---|---|---|
| `page-in` | tailwind | 220ms, 6px rise, `backwards` fill; Layout and FlowScreen arrivals |
| `fade-in`, `fade-out`, `scale-in`, `scale-out`, `enter`, `exit` | tailwind | 150–220ms; popovers, `ZonePreview`, history list |
| `pop` | tailwind | 180ms; a check or count appearing |
| `slide-in-right`, `slide-out-right` | tailwind | 300ms / 250ms; sheets |
| `accordion-down`, `accordion-up` | tailwind | 220ms / 180ms; Radix accordion |
| `welcome-settle` | `src/index.css` | 1.4s; welcome scene |
| `rise-in` | `src/index.css` | 0.55s; entry |
| `logo-spin` | `src/App.css` | Vite template leftover; use not checked |
| Progress width, chevron rotate, press scale | inline utilities | 150–300ms |
| Reduced motion | `src/index.css` `@media (prefers-reduced-motion: reduce)` | present; coverage per component not verified |

## 11. Illustration assets (`src/assets/`)

| Asset | Used by |
|---|---|
| `illustrations/welcome-{portrait-640,portrait-1024,landscape-1280,landscape-2000}.webp` | `/welcome` |
| `illustrations/journeys/{owner,sitter}-{600,1200}.webp` | `/start` |
| `illustrations/animals/*-{192,384}.webp` (chameleon, cat, bird, dog, ferret, fish, guinea-pig, hamster, mouse, parrot, rabbit, snake, turtle, other) via `components/illustrations/animal-art.ts` | species pickers, pet cards, map markers, requests, sitter cards and profiles, Messages, Need*, SitterBuilder |
| `brand/ethala-logo*.svg` | `BrandMark` |
| `animals/3d-paw.svg` | not traced |
| `illustrations/application/*`, `illustrations/services/*` | no import found by grep in `src/*.ts(x)`; possibly unused or referenced differently (verify before assuming) |
| Index empty state | dog, cat, bird portraits via `AnimalPortrait` |

## 12. Not covered

Not opened: Welcome, Start, Auth, OwnerAccount, Account, SitterStart, ApplyDocuments, ApplySubmit, SitterTrust, SitterPreview, SitterPublished, NeedPet/Breed/About/Needs/Location/Care/Publish, SettingsSection internals. Their layout and states are listed from the route table and CLAUDE.md only. All rendered widths, overflow and RTL behaviour are pending QA.
