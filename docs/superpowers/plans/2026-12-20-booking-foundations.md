# ETHALA 2.0 — Pet-sitter profiles and care requests

The brief is ETHALA_Design_Plan_2.0_PetSitter_Booking.md on ETHALA-1.6.
The implementation builds on the newer Onlook workspace at 3acb5f5.
It keeps ETHALA's local demo storage, privacy rules and existing services.

## Implementation and acceptance criteria

1. Shared foundations use RouteLoading, FieldShell, DetailReveal, ExpandingButton and the existing screen motion. Slow loads show a layout placeholder. Navigation follows history and step changes use the vertical axis. Users can reverse an action and opt out of motion.
2. SitterProfile owns the compact summary and the inline booking panel. The profile stays mounted through submission. A service rate starts the corresponding request. A visitor who needs an account returns from the existing sign-up flow with the same sitter, service and dates.
3. SitterProfileView is shared with the sitter preview. It presents identity, rates, compatibility, availability, experience and reviews. Restrictions remain visible. Dates outside declared unavailability still require confirmation.
4. ProfileDetails uses two offset layers for secondary information. Sections operate independently and the control keeps focus on reversal.
5. useScrollReveal observes list entries and plays a short entrance from the edge they crossed. Reduced motion, limited hardware and profile transitions suppress the effect.
6. BookingSteps reuses the existing Knot and thread. An inaccessible step explains the prerequisite. Narrow screens expose all three labels above the panel.
7. The inline and direct-link journeys share service, date, compatibility and delivery checks. The existing pet editor also works inside the panel. A walk uses a single day. An unavailable period cannot be submitted.
8. SuccessMark uses the service price token. The summary identifies a local demo save and links to the request and home. A failed save preserves the review. An existing pending request is identified without creating another record or replaying the animation.
9. Check French, English and Arabic, keyboard operation, reduced motion and narrow screens. The desktop breakpoint remains 1024 px.

## Reproducible checks

Run the package scripts for type checking, lint, locale parity, unit tests and the production build. With the development server running, point NIDZ_URL at it and run the following Playwright scripts from the repository root.

- `node e2e/lot23-booking-foundations.mjs` covers delayed loading, disclosure reversal, keyboard expansion, date feedback, movement and motion preferences.
- `node e2e/lot24-booking.mjs` covers the three steps, selection changes, failure recovery, local persistence, sign-up and pet edits.
- `node e2e/lot01-request-context.mjs` covers existing direct request links and saved drafts.
- `node e2e/lot06-profile.mjs` and `node e2e/lot09-a11y-mobile.mjs` cover the profile and responsive accessibility.
- `node e2e/service-links.mjs` and `node e2e/profile-expand.mjs` cover rate entry and the return to the same result.
