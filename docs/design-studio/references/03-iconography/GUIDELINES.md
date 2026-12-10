# ETHALA 1.5 — 03 Illustrations, Iconography & Shapes

Status: two references approved by the user for their design principles only: IBM Carbon and Google Material. No new illustration style, icon family, logo, palette or production asset has been approved. This document complements Category 01 — Art Direction and Category 02 — Visual Identity & Graphic Language. The links below are reference pages selected during the moodboard discussion; no live screenshots or image files are bundled.

## 1. Objective and non-negotiable rules

Improve the precision, consistency and clarity of ETHALA's iconography and service pictograms while preserving its established illustration style and brand identity. This category is deliberately focused on two reference systems, not on replacing ETHALA's drawings or inventing a new character universe.

- Preserve the existing name, primary logo, illustration language and approved color anchors. Inspect the actual assets, icon library, components, CSS tokens, DESIGN.md, PRODUCT.md and CLAUDE.md before proposing changes.
- Extract transferable design methods only. Do not copy IBM or Google's icon shapes, pictograms, brand colors, typography or visual identity; do not import a new icon library merely because it appears in a reference.
- Reuse and improve the existing icon family where practical. Create original ETHALA pictograms only when there is a clear need and a suitable existing asset is unavailable.
- Keep product truth, privacy, accessibility, FR/EN/AR localization, RTL and mobile behavior intact. No graphic may imply verified identity, insurance, payment protection, booking confirmation or availability that ETHALA does not actually provide.
- Treat all reference imagery as study material rather than production assets. No third-party asset reuse or redistribution without appropriate rights.

## 2. Approved reference 01 — IBM Carbon: distinguish icons from pictograms

Reference: https://www.ibm.com/design/language/iconography/pictograms/design/

### Study

- The functional distinction between small interface icons and larger, more expressive pictograms.
- Consistency within each graphic family: proportions, stroke treatment, geometry, visual weight and intended scale.
- How to select an appropriate graphic level for a given interface context.

### Apply to ETHALA

Audit existing assets and distinguish three roles:

| Graphic role | Intended use | Design requirement |
| --- | --- | --- |
| Functional icons | Navigation, actions, filters, map controls, form feedback | Immediately understandable, optically consistent, legible at small sizes |
| Service pictograms | Existing care services, pet categories and explanatory sections, where applicable | Original, more expressive than functional icons, derived from ETHALA's existing visual language |
| Existing illustrations and decorative forms | Welcome screens, explanations, empty states or other suitable expressive surfaces | Preserve the current drawing style; use only where they support meaning or composition |

Define a small, reusable set of pictograms for actual product categories after checking PRODUCT.md and current screens. Specify proportions, stroke or fill treatment, visual density, clear space, intended display size and semantic purpose. Keep pictograms distinct from clickable controls. Avoid detailed artwork inside tiny buttons or map controls.

Examples to evaluate against existing functionality: pet-type pictograms, care-service categories and explanatory graphics. These are design opportunities, not authorization to introduce new services or new product claims.

### Do not copy

IBM's industrial aesthetic, proprietary graphic assets, exact pictogram geometry, color palette or icon designs. Do not impose a rigid IBM grid if it conflicts with ETHALA's existing artwork. Learn the distinction between functional and expressive graphics and adapt the rules to ETHALA.

## 3. Approved reference 02 — Google Material Symbols: optical precision and icon states

Reference: https://developers.google.com/fonts/docs/material_symbols

### Study

- The relationship between stroke weight, fill, optical size and perceived visual balance.
- How a coherent family can distinguish selected and unselected states.
- How icons remain clear at different rendering sizes and in different interface contexts.

### Apply to ETHALA

Inventory the existing functional icons and identify inconsistencies before replacing anything. Establish a practical icon specification compatible with the current React/Vite implementation and approved design system:

- A small set of consistent display sizes and alignment rules, chosen after inspecting actual components.
- Consistent perceived stroke weight, corner treatment, negative space and visual center. Optical alignment can differ slightly from mathematical centering when justified by rendered evidence.
- Clear normal, hover, focus-visible, active, selected and disabled states where applicable. A filled icon is one possible selected-state cue, not a universal rule. Do not rely on color or fill alone when the meaning must be accessible.
- Predictable alignment with text labels, inside pill-shaped action buttons, in compact navigation and on map controls.
- Clear distinction between icon drawing size and interactive hit area. Keep touch targets comfortably usable without unnecessarily enlarging the drawing.
- Accessible names for icon-only controls, semantic interactive elements, visible keyboard focus and appropriate decorative SVG treatment.
- Directional icon behavior checked in Arabic RTL. Mirror icons only when their meaning depends on reading or navigation direction; do not automatically mirror every symbol.

Use the existing icon library and its supported properties where possible. If the library cannot express a needed state, prefer a compatible component-level solution or an original SVG with documented rationale. Do not assume the variable axes of Material Symbols are available in ETHALA's current library.

### Do not copy

Google's exact icon outlines, Material brand aesthetic, component styling or complete icon library. Do not install Material Symbols or change frameworks simply to reproduce the reference. Apply its optical-design discipline to the existing ETHALA family.

## 4. Expected deliverables for the Design Studio

The Visual Identity Designer should prepare an evidence-based asset inventory and a compact proposed graphic specification. The Web UX Architect should identify the semantic roles and interaction states that actually matter. The parent session owns implementation and integration; the Brand Guardian and Web QA Auditor review the rendered result.

- Inventory: existing icon/pictogram/illustration asset or component, usage, role, issue, and proposed reuse/refine/create decision.
- Icon specification: intended sizes, stroke/fill rules, alignment, state behavior, accessibility and RTL rules, with representative rendered samples.
- Pictogram specification: a small coherent set for confirmed service/category needs, with original visual studies where necessary and with the existing illustration style preserved.
- Before/after examples at representative navigation, filter, button and service-category surfaces. Use actual screenshots when available; label unrendered concepts as proposals.
- Original asset provenance and technical details for new graphics, including format, dimensions or viewBox, intended size, accessibility treatment and actual preview status. Prefer lightweight reusable SVG where appropriate.

Use isolated prototypes only if explicitly assigned under the existing Design Studio workflow. Do not modify application code at the moodboard stage. No new dependency, icon library or primary-logo change without the appropriate authorization.

## 5. Acceptance criteria

- Existing ETHALA drawings and brand anchors remain recognizable and unchanged unless separately authorized.
- Functional icons are consistent in visual weight and legible at intended sizes; actual service pictograms belong to the same ETHALA visual universe without becoming ambiguous controls.
- Icon-only controls have accessible names, keyboard access, visible focus and appropriate touch targets. Selection and status are not communicated through color alone.
- Desktop and mobile layouts retain clear alignment and usable controls. FR/EN/AR and RTL behavior are checked at relevant surfaces.
- No invented trust or service claims, no unrelated illustration redesign, no unauthorized third-party asset copying and no unnecessary dependency growth.
- Findings and acceptance results are tied to actual rendered evidence. Missing tools, untested states and unverified measurements are disclosed rather than reported as passes.

## 6. Scope and approval record

Approved reference principles: IBM Carbon — pictogram system; Google Material — icon precision. Other references discussed for Category 03 were not selected and must not be treated as approved sources. This approval is for design methods only, not permission to implement a redesign, replace icons wholesale or change ETHALA's illustration language.

No screenshot collection, new assets or implementation changes accompany this document. The parent should consult the approved Category 01 and 02 guidelines for art direction and graphic identity rather than expanding this category into a separate visual redesign.
