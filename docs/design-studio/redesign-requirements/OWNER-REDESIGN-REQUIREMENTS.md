# ETHALA 1.5 — Owner experience: evidence and redesign requirements

Status: supplementary visual baseline, not concept approval or implementation authorization. Reviewed 49 PNG captures in `experience proprietaire.zip`, dated 10 December 2026, in timestamp order. Image dimensions range from 1907–1920 px wide and 1070–1080 px high. The owner journey is shown in French on desktop; the deployed build identifier, exact CSS viewport, zoom, browser, other locales, mobile layout, motion, input behavior, network traffic and end-to-end state transitions are not independently verified from still images. The archive opens successfully. Do not treat the captured account values as fixtures or repeat them in documentation. Raw images include names and phone numbers: keep them local/private; sanitize and inspect every image before any repository inclusion. No GitHub change is authorized by this document.

## Authority and design intent

Read `PRODUCT.md`, `DESIGN.md`, `CLAUDE.md`, `docs/design-studio/MASTER-GUIDELINES.md`, `QUALITY-STANDARDS.md` and the relevant six approved reference briefs. Reconcile these observations with the current branch and earlier `ETHALA-1.5-AUDIT` findings. Preserve the current logo, illustration assets and drawing style, approved color anchors, FR/EN/AR and RTL, eligibility, rates, local prototype behavior and approximate location. Do not copy reference brands or imply real identity verification, bookings, payments, reviews, insurance, messages, or availability guarantees. This is a requirements input for the final redesign prompt; creative direction and concrete layouts remain subject to the approved workflow.

## Executive diagnosis

The public landing and role-selection screen already use strong existing art. Most task screens, however, adopt a narrow central mobile-like column with a large unused desktop canvas, a back affordance far from the content and bottom action bars separated from the task. Preserve focused form widths where helpful; create purposeful desktop layouts, not indiscriminate enlargement or decorative clutter. Introduce a coherent hierarchy across entry, onboarding, discovery, profiles, requests, conversations and account settings. The largest strategic change is unified discovery. Still images establish that the map and one four-member cluster can render in the user's environment, but do not prove cluster interaction or keyboard support.

## Evidence index

IDs O01–O49 are stable aliases for the original filenames `experience proprietaire/Capture d'écran 2026-12-10 HHMMSS.png`. Keep originals unmodified and local; reference only approved redacted derivatives in any shared pack. Screens are ordered by capture time, not assumed to be distinct routes or proof of successful submission.

| ID | HHMMSS | Observed screen/state |
|---|---|---|
| O01 | 132449 | Public welcome, illustration, create account/sign in, language |
| O02 | 132546 | Account creation methods and prototype disclosure |
| O03 | 132612 | Name form; simulated Google disclosure; progress bar |
| O04 | 132637 | Phone number entry and privacy text |
| O05 | 132659 | Six-digit simulated confirmation, conflicting sent-code label |
| O06 | 132713 | Optional profile photo and skip |
| O07 | 132724 | Owner/sitter role choice, illustrated two-part composition |
| O08 | 132744 | Animal species tiles, none selected |
| O09 | 132755 | Dog selected, other species visually subdued |
| O10 | 132806 | Breed search/list; other/unknown options |
| O11 | 132844 | Pet name, age, optional image |
| O12 | 132853 | Native months dropdown open |
| O13 | 132905 | Pet needs/constraints, nothing-to-report action |
| O14 | 132914 | Search location methods and three next actions |
| O15 | 132923 | Location selection map sheet, approximate-area disclosure |
| O16 | 132944 | Care type and dates, no service selected |
| O17 | 132949 | Native date picker open |
| O18 | 133005 | Four filtered result cards, active criteria, list/map switch |
| O19 | 133012 | Filters sheet, species/breed/service (upper portion) |
| O20 | 133021 | Filters sheet, rate/date/order (lower portion) |
| O21 | 133038 | Live map rendered, four-result cluster, zoom and location controls |
| O22 | 133049 | Requests: received, local draft and empty proposals |
| O23 | 133053 | Requests: sent, local draft and empty request categories |
| O24 | 133058 | Requests: validated, local draft and empty accepted state |
| O25 | 133104 | Messages: no conversations, local-only disclosure |
| O26 | 133124 | Example sitter profile top, disclosure, accepted animals, fixed CTA |
| O27 | 133739 | Profile service-specific prices, about, experience and hosting |
| O28 | 133749 | Hosting conditions, details link and restrictions |
| O29 | 133756 | Availability calendar with declared unavailability and caveat |
| O30 | 133804 | Example care moments and review summary |
| O31 | 133814 | Example reviews and reporting affordances |
| O32 | 133832 | Request service and dates, sitter-specific choices |
| O33 | 133843 | Conversation, pet/request context and fictional recipient disclosure |
| O34 | 133855 | Conversation with a locally displayed sent message |
| O35 | 133918 | Messages list with one local conversation |
| O36 | 133938 | Account hub, personal info, pets, spaces, help |
| O37 | 133946 | Settings categories and prototype version |
| O38 | 134036 | Owner home, one pet card and two primary tasks |
| O39 | 134052 | Personal account editor (upper portion) |
| O40 | 134056 | Personal account editor (lower portion) |
| O41 | 134308 | About demo and limits |
| O42 | 134313 | Data/privacy policy, no-third-party claim |
| O43 | 134349 | Security/privacy and local session |
| O44 | 134353 | Notification preferences and local-only disclosure |
| O45 | 134358 | Language and reduced-animation preferences |
| O46 | 134403 | Location preferences and permission status |
| O47 | 134425 | Help/support and local copy-message action |
| O48 | 134444 | Legal/about and open source licenses |
| O49 | 134453 | Account management: logout and local deletion |

## Findings and requirements

Severity denotes product impact or verification urgency, not aesthetic taste. P1 = serious trust or key interaction risk; P2 = meaningful UX issue/improvement; P3 = smaller refinement. S/M/L are indicative implementation sizes, not time estimates. “Observed” refers only to the captured state. “Design” is a proposal. “Verify” is not a confirmed defect. Existing audit IDs retain their original scope and classification. Do not count duplicated findings as independent bugs.

| ID | Status / priority | Evidence and diagnosis | Requirement and acceptance |
|---|---|---|---|
| OWN-001 | Design P2, M | O01, O07: existing illustrations create a recognizable entrance; public text and actions occupy a smaller left area, large gradient darkens lower art. Role selection is split into two large bands. | Elevate focal composition and headline/art integration using existing assets. Give each role a clear full-context choice; preserve real readable text and contrast at every responsive size. Keep both account actions and language selector reachable. Do not replace illustrations. |
| OWN-002 | Design P2, L | O02–O06, O08–O17, O39–O40: narrow centrally aligned flows with remote back button and bottom bar, large dead space on desktop. | Create a shared responsive wizard/form architecture: content-aligned back/progress, meaningful step titles/context, grouped fields, clear action hierarchy. Use a quiet contextual pane or existing art only where useful. Keep sensible text/form widths, no artificial fields. At 1280/1440/1920 and 320/390, CTA never obscures required fields; keyboard focus/scroll and back preserve supported draft state. |
| OWN-003 | Observed copy contradiction P1, S | O05: “Aucun SMS n’a été envoyé” and “Code envoyé au” coexist on the same screen. | Align every OTP heading, label and helper in FR/EN/AR with simulated local behavior. Say no SMS was sent; describe six-digit demo entry and unverified phone status. Never imply actual validation; no real personal number in demo fixtures. Confirm no other signup method falsely claims real Google/Apple/SMS contact (O02–O06). |
| OWN-004 | Design P2, M | O08–O10: animal cards use useful art, lower species extend below viewport, fixed action area; selected state dims alternatives; breed list is narrow and scrollable. | Reflow species grid for desktop and mobile, retain every supported species, visible selected/nonselected states, readable names and keyboard selection. Ensure final row and action are reachable without clipping; breed search and Other/Unknown remain discoverable. Test empty/search/unknown states. |
| OWN-005 | Design P2, M | O11–O13, O17: native dropdown/date picker and sparse pet forms; optional photo, unknown age, needs disclosure and skip. | Standardize field grouping, labels, help, required/optional and error states; keep native controls if appropriate or justify accessible replacement. Test years/months/unknown, long translated text, date boundaries, empty values and 200% zoom. Preserve actual age/needs/photo semantics and local storage limitations. |
| OWN-006 | Design P2, M | O14–O16: location screen offers Voir les pet-sitters, Publier ma demande and Continuer, then care/date screen offers two outcomes. | Clarify the distinction between choosing location, completing a request and exploring; align next action with actual prerequisites and user intent. Preserve wilaya/commune/GPS/map choices and optional fields. Verify paths with denied location and unknown date, back, cancel and resume. Do not change eligibility or require precise address. |
| OWN-007 | Design P2, M | O15, O19–O20: large mobile-style bottom sheets on desktop, narrow centered content and long scroll; some fields extend below fold. Extends VIS-002. | Use a desktop-appropriate dialog, anchored panel or split layout for filters/location, keeping mobile sheet if useful. Align title and fields, keep visible close/reset/apply controls, keyboard focus trap/restore, Escape, no hidden content. Show active filters and actual units; verify min/max/date/reset and cancel behavior. |
| OWN-008 | Planned strategic change, L | O18 vs O21: same search has four results; separate list and map views, substantial space devoted solely to map. Confirms DISC-001 and adds live-map rendering evidence. | Implement unified desktop search: persistent map and independently scrolling list, shared query/filter/selection state, visible selected/hover/focus treatment, counts from same data, profile return restoring supported state and scroll. Mobile keeps list/map toggle and equivalent functionality. Handle WebGL/network failure without losing results. Preserve approximate locations, attribution, real eligibility and existing filtering rules. |
| OWN-009 | Verify P1, M | O21: rendered cluster marker labeled 4. Cluster contents not open in archive. A11Y-001 remains unconfirmed. | Reproduce group opening with mouse, keyboard and touch. If needed add previous/next controls, count/index, focus restoration, Escape and RTL-consistent direction. Check every member opens; no swipe-only interactions. Confirm actual live map, don't infer behavior from marker screenshot. |
| OWN-010 | Design P2, M | O18: results cards have initials, text, disclosure, service unit and CTA; title/filter controls and chips compete for space. | Improve scanability without fictional photos, badges, ratings, availability or trust signals. Keep service/rate units and locality visible, organize active criteria, title/count and filters, match map selection. Test long names, multiple services and empty/loading/fallback states only as supported. |
| OWN-011 | Design P2, L | O26–O31: long narrow profile with large side margins, sticky action footer, pricing, hosting conditions, calendar, care moments and fictional reviews. | Use deliberate desktop profile composition: identity/summary, main content and persistent contextual service/action panel where suitable, semantic section navigation if justified. Keep mobile reading order and no sticky overlap. Preserve restrictions, declared availability vs booking, example labels and reporting controls. Show service-specific prices clearly without inventing verified status. |
| OWN-012 | Verify / refine P2, M | O18, O26–O32: filtered cards show per-night price, profile footer shows lowest per-walk price, request screen offers per-night and per-walk choices. Extends UX-004; filtered capture shows service selected in request, not a proven state loss. | Ensure explicit service choice, dates and matching unit carry into profile/CTA/request, or disclose generic starting price and require clear choice when no service filter. Test both services independently and open search. Keep existing price bounds and distinction between request and booking. |
| OWN-013 | Design / verify P2, M | O22–O24: identical draft appears under received/sent/validated tabs even when those categories are empty. This may be intentional global draft recovery, not a misclassified request. | Distinguish resumable draft from tab-specific requests visually and semantically. Preserve recovery across navigation if intended, but avoid suggesting sent/accepted state. Give empty states next actions and meaningful context. Test drafts, no results, local status changes and deletion confirmation in safe fixtures. |
| OWN-014 | Design P2, L | O25, O33–O35: conversation and conversation list are separate narrow/large-empty layouts; message context and input stay local. | Consider desktop conversation split view (list + selected thread), consistent request context and composer, useful empty state, accessible focus/scroll. Keep mobile navigation and clear local-only/example recipient disclosures; no false delivered/read/online state or actual messaging. Test message persistence according to documented behavior. |
| OWN-015 | Design / verify P2, L | O18, O22–O25, O36–O38: desktop header exposes Requests/Messages/Account; home is associated with ETHALA logo and some routes provide back arrow. Home accessibility has not been proven deficient. O38 single animal card leaves large canvas empty. Extends VIS-001. | Establish consistent web navigation: discoverable Home/Explore, role context, active states, predictable return and browser back. Choose header/sidebar by approved concept; avoid redundant navigation. Design owner dashboard around animals and find/publish tasks, zero/one/multiple animals, draft resume only when present. No fake metrics. |
| OWN-016 | Design P2, M | O36–O40, O43–O49: account and settings are stacked list/detail screens with unused lateral space. | Consider a desktop settings shell with categories and detail pane, readable legal text, consistent forms, role switch and return. Preserve FR/EN/AR, reduced motion, notification semantics, location permission and local data disclosures. Distinguish always-on preferences from editable options; test focus, switches and destructive confirmations with synthetic data. |
| OWN-017 | Existing trust finding P1 | O15, O21, O41–O42, O46: map renders with OpenFreeMap/OpenMapTiles/OpenStreetMap attribution; privacy copy denies third-party services. Extends UX-001. | Inspect actual network domains/parameters on compatible environment and correct policy/help consistently; distinguish local form data from remote map resources. Do not claim exact-location or form-data transmission based on screenshots. Keep map location privacy and attribution. |
| OWN-018 | Existing version issue P2 | O37, O48: 1.0 prototype/jalon shown despite 1.4 baseline label. Extends UX-003. | Distinguish build identifier from product milestone, retain prototype disclosure. Verify actual release provenance and localized copy. |

## Cross-cutting craft criteria

- Art direction: build an original rhythm of expressive public and role selection pages, calm focused workflows, and higher information density where necessary. Use Lusion/Apple/Mana/Immersive Garden/Linear/Stripe as approved methods, not styles. Keep landing illustration and animal species assets; use existing graphics where they aid orientation, not on every functional screen.
- Identity: maintain owner warm sand and sitter differentiation, anchor teal/terracotta and role labels. Audit token relationships, contrast and surface hierarchy before proposing refinements. Use logo-derived supporting shapes only if appropriate; no logo redesign.
- Iconography: audit back, home, close, map controls, status and settings icon alignment, accessible names, consistent stroke/size and hit areas. Existing animal illustrations are not functional icon replacements.
- Typography: improve semantic hierarchy, heading-to-body contrast, helpful text, service units and dense card scans. Current font choice is not automatically replaced. Test Arabic shaping, RTL and FR/EN/AR long strings, 200% text/zoom.
- Motion: screenshots provide no timing or performance evidence. Design purposeful entry transitions, shared layout continuity, immediate feedback, interruptibility and reduced-motion alternatives; no scroll hijacking or expensive effects by default. Verify real interactions with captures/traces.
- Architecture: owner experience must work as a web application, not merely stretched mobile UI. Unified discovery is a strategic release goal. Make key navigation explicit, keep state truthful, improve forms and recovery. Keep mobile and keyboard parity, not a separate product.

## Implementation verification to embed in the final master prompt

1. At startup perform the repository preflight in actual Claude Code; verify agents, skills, branch, tools, browser and tests. Read prior audit and this brief; verify screenshots against actual routes. If baseline version differs, identify it and do not conflate builds. Do not restart a full research/audit cycle unless necessary; reproduce material uncertain findings during the implementation workflow.
2. Before substantive redesign, establish approved creative direction and follow actual Impeccable approval gates (unless explicitly authorized code-led scope). Develop coherent global shell and tokens; then implement owner discovery and supporting surfaces in scoped changes; reconcile sitter/admin findings before final system decisions.
3. Test anonymous welcome/sign-in/sign-up variants and complete synthetic owner journey from role selection through animal creation, location, service/date filters, search, profile, request review and safe draft, local conversation and settings. Include role switching, empty/error states, browser back/forward, supported refresh and draft persistence. Test only synthetic data; no real account or identity documents.
4. Reproduce live map cluster interaction with actual WebGL; test list/map selection sync, scroll independence, filter update and reset, map failure, privacy and network behavior. No precise address exposure. Verify both service/rate units and the exact product-state transitions.
5. Record before/after captures at representative 1280/1440/1920 desktop, 768 tablet and 390/320 mobile widths; FR, EN, AR RTL; keyboard, touch, mouse, focus, text scaling and reduced motion. Use actual available tools and state coverage gaps. Follow quality standards for real measurements; no invented Lighthouse or field metrics. Run relevant repository commands (`npm run typecheck`, `npm run lint`, `npm run build`, `npm run check:locales`, `npm run test:unit`, `npm run test:e2e` with server and existing layout audit). No unauthorized GitHub push.

## Remaining evidence gaps

No active cluster carousel, individual marker interaction, mobile/tablet, non-French manual capture, recordings, reduced-motion behavior, network trace, sign-in recovery, full request review/submission, multi-pet/zero-pet examples, notification tab, destructive confirmation, complete keyboard/assistive-tech coverage or actual backend behavior are established by this archive. Earlier Work audit covers some different locale/role screens but also has limitations. Claude must verify as applicable during implementation and explicitly report blocked checks. The sitter journey and consolidated requirements are still pending. Do not claim the owner experience is exhaustively tested.
