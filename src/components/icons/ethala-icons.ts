import { createLucideIcon } from "lucide-react";

/* ---------------------------------------------------------------------------
   ETHALA CUSTOM ICONS

   The few pictures Lucide does not carry, drawn in Lucide's own grammar: a
   24 × 24 grid, 2px round-capped strokes, no fills. Built with
   `createLucideIcon`, so each one IS a `LucideIcon` — it takes the same props,
   inherits `currentColor`, and drops into every `icon: LucideIcon` slot in the
   codebase without a second icon type.

   Rule: when Lucide has the picture, use Lucide. These exist only where it
   does not (a cage, a walk on a lead, a home with someone else's animal in it).
   ------------------------------------------------------------------------ */

/** Boarding: the animal stays in the sitter's home. A house with a heart. */
export const HomeHeart = createLucideIcon("HomeHeart", [
  ["path", { d: "M3 10.5 12 3l9 7.5", key: "roof" }],
  ["path", { d: "M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9", key: "walls" }],
  [
    "path",
    {
      d: "M12 17.5s-3.5-2-3.5-4.25A1.75 1.75 0 0 1 12 12.4a1.75 1.75 0 0 1 3.5.85c0 2.25-3.5 4.25-3.5 4.25Z",
      key: "heart",
    },
  ],
]);

/** A visit at the owner's home: the sitter comes with a key. */
export const HomeKey = createLucideIcon("HomeKey", [
  ["path", { d: "M3 10.5 12 3l9 7.5", key: "roof" }],
  ["path", { d: "M5 9v10a2 2 0 0 0 2 2h4", key: "walls-l" }],
  ["path", { d: "M19 9v3", key: "walls-r" }],
  ["circle", { cx: "15", cy: "17", r: "2.25", key: "bow" }],
  ["path", { d: "m16.6 18.6 3.9 3.9", key: "blade" }],
  ["path", { d: "m19.2 21.2 1.3-1.3", key: "bit" }],
]);

/** A bird cage: dome, ring and bars. */
export const BirdCage = createLucideIcon("BirdCage", [
  ["path", { d: "M12 2v2", key: "hook" }],
  ["path", { d: "M5 21V11a7 7 0 0 1 14 0v10", key: "dome" }],
  ["path", { d: "M3 21h18", key: "base" }],
  ["path", { d: "M9.5 21V8.5", key: "bar-l" }],
  ["path", { d: "M14.5 21V8.5", key: "bar-r" }],
  ["path", { d: "M5 15h14", key: "perch" }],
]);

/** A balcony: a door opening onto a railing. */
export const Balcony = createLucideIcon("Balcony", [
  ["path", { d: "M8 13V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v8", key: "door" }],
  ["path", { d: "M3 13h18", key: "rail" }],
  ["path", { d: "M3 21h18", key: "floor" }],
  ["path", { d: "M5 13v8M9.5 13v8M14.5 13v8M19 13v8", key: "bars" }],
]);

/** ETHALA's info mark: a small "!" in a circle, used only to open secondary
    explanations (design system amendment 0.1-F). Same picture as Lucide's
    CircleAlert, renamed so its job is legible at the call site. */
export const InfoMark = createLucideIcon("InfoMark", [
  ["circle", { cx: "12", cy: "12", r: "9", key: "ring" }],
  ["path", { d: "M12 7.5v5.5", key: "bar" }],
  ["path", { d: "M12 16.5h.01", key: "dot" }],
]);

/** The owner's space: an outlined paw — four oval toes over a rounded pad
    (supplied reference). Replaces the suitcase. */
export const PawOutline = createLucideIcon("PawOutline", [
  ["ellipse", { cx: "4.6", cy: "11.4", rx: "2", ry: "2.9", transform: "rotate(-22 4.6 11.4)", key: "toe-1" }],
  ["ellipse", { cx: "9", cy: "6.6", rx: "2.1", ry: "3.2", transform: "rotate(-14 9 6.6)", key: "toe-2" }],
  ["ellipse", { cx: "15", cy: "6.6", rx: "2.1", ry: "3.2", transform: "rotate(14 15 6.6)", key: "toe-3" }],
  ["ellipse", { cx: "19.4", cy: "11.4", rx: "2", ry: "2.9", transform: "rotate(22 19.4 11.4)", key: "toe-4" }],
  ["path", { d: "M12 11.3c-2.3 0-3.6 1.5-5 3.6-.7 1-1.4 1.6-2 2.1-1.4 1-2 2.3-2 3.3 0 1.9 1.8 3.3 3.8 2.6 1.6-.6 3.4-1 5.2-1s3.6.4 5.2 1c2 .7 3.8-.7 3.8-2.6 0-1-.6-2.3-2-3.3-.6-.5-1.3-1.1-2-2.1-1.4-2.1-2.7-3.6-5-3.6Z", transform: "translate(0 -1.6)", key: "pad" }],
]);

/** Supplied ETHALA dog-walker artwork, scaled from its 48px viewBox. */
export const DogWalker = createLucideIcon("DogWalker", [
  ["circle", { cx: "11", cy: "7", r: "3.5", transform: "scale(.5)", strokeWidth: "2.5", key: "head" }],
  ["path", { d: "M11 14 L11 27 L5 41 M11 27 L19 41 M11 15 L18 22 L24 23 M24 23 L35 29", transform: "scale(.5)", strokeWidth: "2.5", key: "walker" }],
  ["path", { d: "M25 29 L28 33 L36 33 L39 28 L39 24 L43 28 L46 29 L45 33 L41 33 L39 37 L39 42 M36 37 L29 36 L28 42 M28 33 L24 28", transform: "scale(.5)", strokeWidth: "2.5", key: "dog" }],
]);

/* Food (ETHALA 1.5, Gate B): a bowl, read by shape and never by colour alone.
   Three states, one per `FoodOffer` (src/data/food.ts). */

/** The sitter supplies the food: a bowl with its contents. */
export const FoodBowl = createLucideIcon("FoodBowl", [
  ["path", { d: "M3.5 12.5h17", key: "rim" }],
  ["path", { d: "M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5", key: "bowl" }],
  ["path", { d: "M7.5 12.5c.6-2.3 2.4-3.6 4.5-3.6s3.9 1.3 4.5 3.6", key: "food" }],
]);

/** The owner brings the food: an empty bowl, struck through. */
export const FoodBowlOff = createLucideIcon("FoodBowlOff", [
  ["path", { d: "M3.5 12.5h17", key: "rim" }],
  ["path", { d: "M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5", key: "bowl" }],
  ["path", { d: "m5 4.5 14 15", key: "strike" }],
]);

/** Not stated: an empty bowl under a question mark. */
export const FoodBowlUnknown = createLucideIcon("FoodBowlUnknown", [
  ["path", { d: "M3.5 12.5h17", key: "rim" }],
  ["path", { d: "M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5", key: "bowl" }],
  ["path", { d: "M10.2 5.6a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.9.7-.9 1.4", key: "hook" }],
  ["path", { d: "M12 10.4v.1", key: "dot" }],
]);

/** Gmail, as a line drawing beside Lucide's Instagram: the envelope whose
 * flap folds into an M. Monochrome — it takes the colour of its link. */
export const GmailMark = createLucideIcon("GmailMark", [
  ["path", { d: "M3 8v10a1 1 0 0 0 1 1h3v-8.5", key: "left" }],
  ["path", { d: "M21 8v10a1 1 0 0 1-1 1h-3v-8.5", key: "right" }],
  ["path", { d: "M3 8a1.6 1.6 0 0 1 2.55-1.3L12 11.5l6.45-4.8A1.6 1.6 0 0 1 21 8", key: "flap" }],
]);
