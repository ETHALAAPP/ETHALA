# ETHALA 1.3 — Sitter admission simplification

> **Status: completed** on branch `ETHALA-1.3`. Outcome, test results and
> limitations: [ETHALA-1.3-PROGRESS.md](ETHALA-1.3-PROGRESS.md). Do not
> implement this brief again.

Implement this release on ETHALA-1.3, following CLAUDE.md and the existing design system. Keep the current local prototype; no backend, real identity capture or unrelated redesign.

## 1. Assessment, not an exam
- Keep the 10-question adaptive quiz. Require completion, never a passing score, to submit an application. No automatic rejection or approval based on score or critical answers.
- Allow review before finalizing; lock the first completed attempt. No free retries, including after reload. Only an admin can request a reassessment. Preserve the original and all later attempts.
- Do not reveal scores, corrections or answers to the applicant before the admin decision. Admins see score /10, selected and correct answers, explanations, critical mistakes and attempt history.
- Replace “quiz passed” with “assessment reviewed” in the admin checklist. Approval after a critical mistake requires explicit review and written justification; admins can request clarification/reassessment or reject with a reason. Keep all other safety requirements.

## 2. Separate admission from profile activation
- Before submission, require only identity/contact/age, service area, intended services/species, relevant experience and professional status, applicable care/housing/safety conditions (including limits and emergency plan), completed assessment, demo identity specimens and existing mandatory commitments.
- Defer public profile photo, headline/bio, gallery, rates, commercial durations, availability/unavailable days and other non-safety preferences until acceptance. Do not block admission or admin approval on these fields.
- After approval, keep the profile private until publication essentials are complete (including valid rates/durations, public photo/headline and an explicit availability setup), then require deliberate activation. Bio/gallery and optional preferences must not block activation. Availability remains declared, not guaranteed; preserve the existing rate bounds, privacy, critical-change review and eligibility rules. Do not grant discovery, new requests or proposals before activation.
- Separate admission requirements from publication requirements in domain rules, snapshots, persistence, navigation and admin review; migrate existing states without losing data or reopening approved applications unnecessarily.

## 3. Simplify the UX
Use progressive disclosure: short conditional steps (personal details; experience/services; relevant care/safety; assessment; identity), autosaved progress, one primary action per screen, compact progress indicator rather than a long permanent checklist. Show clear pending/correction/rejected/approved-incomplete/ready/active states. After approval, offer one “finish my profile” action with short guided steps; keep optional settings in their natural dashboard sections. Follow existing Impeccable/Emil workflow, mobile-first, accessibility and FR/EN/AR RTL.

## Acceptance
Update relevant unit/e2e tests: any completed score (including 0/10 and critical mistakes) can submit; incomplete quizzes cannot; retries are admin-authorized; snapshots retain the assessed attempt; missing commercial fields never block admission but missing publication essentials block activation; existing safety, persistence and discovery protections remain. Check real rendered flows on mobile/desktop and RTL, run relevant tests, locale check, typecheck and build. Update PRODUCT.md, CLAUDE.md and release/backend handoff docs to match. Report changes, test results and any blockers; commit the implementation to ETHALA-1.3 only.
