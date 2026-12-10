# ETHALA 1.5 — 04 Typography & Visual Hierarchy

Status: six reference principles approved by the user: Apple, Pangram Pangram, Linear, GOV.UK, IBM Plex and Stripe. This is a reference and design brief, not approval of a new font, type scale, copy, layout or implementation. It complements Categories 01 (Art Direction), 02 (Visual Identity & Graphic Language) and 03 (Illustrations, Iconography & Shapes). Reference URLs are recorded below; screenshots are not bundled.

## 1. Objective and non-negotiable rules

Make ETHALA's typography more distinctive, expressive and precise while preserving its established graphic identity and making the marketplace easier to use. Treat typography as both an artistic composition tool and a functional information system.

- Inspect the existing font families, weights, loading strategy, CSS tokens, components, locales, DESIGN.md, PRODUCT.md and CLAUDE.md before proposing changes. Do not assume that the current fonts need replacement.
- Preserve ETHALA's primary logo, existing illustration language and approved brand anchors. Use the selected references for transferable design principles only, not their fonts, colors, copy, assets or exact layouts.
- Distinguish expressive public-facing surfaces from task-focused interfaces. A memorable landing-page headline must not turn search, profiles, forms or dashboards into decorative experiments.
- Preserve French, English and Arabic (including RTL), mobile usability, accessible reading and interaction, privacy and product truth. Do not introduce unsupported service, availability, booking, payment, insurance or verification claims through typography or copy.
- New fonts, assets and dependencies require a documented need, licensing and performance review, and the appropriate authorization. No wholesale typography replacement at the moodboard stage.

## 2. Approved reference 01 — Apple: headline impact

Reference: https://www.apple.com/

### Study

- Strong headline hierarchy through scale, weight, placement and negative space.
- A focused message rather than competing headlines and decorative labels.
- The relationship between the main title and the visual focal point.

### Apply to ETHALA

Develop a distinctive but readable headline treatment for suitable public and welcome screens. Compose titles and existing animal illustrations as a single intentional scene. Give the main message enough space, use concise copy and balance the headline with supporting text and the primary action. Use responsive sizing and intentional wrapping; verify the composition at narrow mobile widths and in all three languages. The objective is a memorable first impression, not oversized text on every screen.

### Do not copy

Apple's proprietary font, exact page composition, product imagery, color palette or wording.

## 3. Approved reference 02 — Pangram Pangram: expressive typography

Reference: https://pangrampangram.com/

### Study

- Typography as a compositional element, not merely a container for information.
- Expressive shifts in scale, rhythm, alignment and placement.
- The relationship between lettering, illustrations and graphic shapes.

### Apply to ETHALA

Explore a small number of signature compositions using the existing type and illustration language. Titles may interact visually with original ETHALA shapes and drawings, provided reading order and text clarity remain intact. Reserve more expressive layouts for selected brand moments. If headline animation is later approved, coordinate it with Category 05 and provide a readable reduced-motion equivalent. Maintain actual selectable text, meaningful heading structure and clear text alternatives where needed.

### Do not copy

Pangram Pangram's specific typefaces, colors, artwork, exact layout or deliberately distorted or clipped text. Do not introduce experimental typography into forms or dense marketplace workflows solely for visual novelty.

## 4. Approved reference 03 — Linear: typographic precision

Reference: https://linear.app/

### Study

- Clear information hierarchy within complex interfaces.
- Subtle, systematic differences in size, weight, line height and spacing.
- Consistent alignment and visual rhythm across repeated elements.

### Apply to ETHALA

Audit sitter cards, profiles, filter panels, forms and owner, sitter and administration workspaces. Establish clear roles for names, prices, section headings, values, labels, metadata, helper text and error messages. Make the most important information easy to scan without relying on tiny text, excessive bolding, or low-contrast secondary labels. Align repeated card content and numeric values where appropriate; allow wrapping when localization or user-generated text requires it. Use tabular figures only where supported and useful for comparing numeric values.

### Do not copy

Linear's dark theme, specific font, technology-brand aesthetic or compactness at the expense of ETHALA's readability and touch usability.

## 5. Approved reference 04 — GOV.UK: a systematic type scale

Reference: https://design-system.service.gov.uk/styles/typography/

### Study

- Explicit typographic roles and a reusable type scale rather than arbitrary font sizes.
- Predictable heading hierarchy, body text and supporting styles.
- Consistency across pages and responsive contexts.

### Apply to ETHALA

Propose a compact semantic type scale based on the actual existing components and rendered evidence. Define display, page title, section heading, subsection heading, body, compact body, label, button, helper and metadata roles where needed. Each role should specify font family, size or responsive range, weight, line height, letter spacing when appropriate, and intended usage. Reuse existing semantic tokens and component variants where practical; avoid a parallel design system. Heading level must reflect document structure, not visual size alone. Check zoom, narrow widths, longer translations and text resizing before approval.

### Do not copy

GOV.UK's government-service aesthetic, specific typeface or numerical scale without adaptation. The transferable principle is the disciplined system, not its appearance.

## 6. Approved reference 05 — IBM Plex: multilingual harmony

Reference: https://www.ibm.com/design/language/typography/type-scale/

### Study

- Adaptation of typographic systems to different writing systems.
- Optical balance between Latin and Arabic text.
- Script-appropriate size, weight, line height and spacing.

### Apply to ETHALA

Inspect the actual French, English and Arabic font coverage and fallback behavior. Preserve the current font families if they already provide a strong, coherent result. Ensure Arabic text has appropriate joining, shaping, diacritic clearance and line height; avoid applying Latin letter-spacing rules to Arabic. Use logical layout properties and correct language/direction metadata. Test mixed-direction content such as prices, dates, phone numbers and user names with appropriate bidirectional isolation when needed. Compare equivalent pages in FR, EN and AR for perceived hierarchy rather than forcing identical glyph dimensions or line counts. Never truncate essential labels or hide translated content to maintain a fixed composition.

### Do not copy

Do not install IBM Plex or replace existing font families merely because IBM is a reference. Any proposed font change must demonstrate multilingual coverage, legibility, license compatibility, loading cost and visual improvement.

## 7. Approved reference 06 — Stripe: contrast and information hierarchy

Reference: https://stripe.com/

### Study

- Clear separation of primary messages, supporting information and actions.
- Contrast through typography, spacing, composition and visual emphasis.
- Scannable sections with a clear reading path.

### Apply to ETHALA

Establish a deliberate order of attention across landing pages, search, sitter profiles, service information, forms and action areas. Make the primary message and primary action identifiable without unnecessary competing elements. Use size, weight, spacing and alignment together; do not rely on color alone to indicate meaning or state. Secondary information must remain readable, including on owner and sitter backgrounds. Maintain a coherent hierarchy across repeated components and avoid giving every text block the same visual emphasis.

### Do not copy

Stripe's gradients, color system, typefaces, financial-product copy, assets or exact page layouts.

## 8. Expected deliverables for the Design Studio

The Creative Director defines the expressive headline direction; the Visual Identity Designer specifies the visual relationship between type, illustrations and shapes; the Web UX Architect defines information roles and reading order. The parent session owns integration. Brand Guardian, Web QA Auditor and Impeccable Finish Reviewer assess evidence within their respective roles.

- **Baseline audit:** actual fonts, weights, CSS tokens, text roles, font-loading behavior and representative screenshots; identify inconsistency, overflow, poor hierarchy, insufficient contrast or script-specific issues. Mark uninspected screens explicitly.
- **Proposed typography specification:** semantic role, family, size/responsive range, weight, line height, spacing, usage, FR/EN/AR adaptation and rationale. Separate existing rules from proposed changes; no arbitrary new font scale before the audit.
- **Representative composition studies:** one expressive public/entry section using existing ETHALA illustrations and one functional marketplace surface (e.g. sitter cards or a form), with desktop and mobile treatments in all three languages.
- **Rendered comparison:** before/after screenshots with equivalent content and viewports; include a dense interface and Arabic RTL. Clearly label unrendered studies as proposals. Use isolated prototypes only if assigned under the existing Design Studio workflow.
- **Implementation and performance plan:** identify affected tokens and shared components, avoid duplicated styles, minimize unnecessary font weights or requests, document font fallback and loading risks, and plan relevant accessibility, layout and locale checks.

## 9. Acceptance criteria

- ETHALA remains recognizable. Typography strengthens its own identity instead of imitating a reference brand; no unauthorized logo or illustration-style change.
- Public-facing headlines have a clear focal point and intentional composition. Functional pages remain calm, readable, scannable and task-oriented.
- Equivalent text roles use a coherent reusable scale. Heading semantics, reading order and action hierarchy remain clear.
- Normal text meets WCAG AA contrast of at least 4.5:1; qualifying large text meets at least 3:1. Check actual rendered foreground/background combinations, including both owner and sitter surfaces. Do not claim compliance without evidence.
- FR/EN/AR and RTL are tested at representative desktop and mobile widths, including long labels, mixed-direction content, zoom and text resizing. No unintended clipping, overlap, horizontal overflow or loss of essential content.
- Existing functional controls, localization and accessibility remain intact. Any motion preserves readable text and provides an appropriate reduced-motion treatment.
- No unnecessary dependency or font-library replacement. If a font change is separately approved, document licensing, script coverage, loading strategy and measured or explicitly untested performance impact.
- Review relevant evidence and existing quality gates, including locale parity where copy changes, layout checks and browser captures. Missing tools, untested states and blocked checks are reported honestly.

## 10. Scope and approval record

Approved principles only: Apple — headline impact; Pangram Pangram — expressive typography; Linear — typographic precision; GOV.UK — systematic type scale; IBM Plex — multilingual harmony; Stripe — contrast and information hierarchy.

No font family, numerical type scale, new wording, animated headline, final composition or production change is approved by this selection. The reference pages are pointers to the previously selected studies, not newly captured or verified screenshots. The parent should combine these principles with the approved preceding categories and the existing ETHALA design identity before proposing a final direction. No application modification or GitHub push is included in this document.
