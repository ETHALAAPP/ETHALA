import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { cn } from "@/lib/utils";

/* ETHALA 1.5 — the type scale's own keys (tailwind.config.ts) are sizes, not
   colours. Unconfigured, tailwind-merge read `text-caption` as a colour and
   dropped it when a text colour followed in the same `cn()`. */

const SIZES = ["display", "display-lg", "h1", "h1-lg", "title", "price", "name", "ui", "caption", "display-entry", "display-entry-lg", "persuade-2", "persuade-3", "lead"];

describe("cn and the type scale", () => {
  test("a scale size survives a text colour after it", () => {
    for (const size of SIZES) assert.equal(cn(`text-${size}`, "text-primary"), `text-${size} text-primary`);
  });

  test("a later size replaces an earlier one", () => {
    assert.equal(cn("text-sm", "text-caption"), "text-caption");
    assert.equal(cn("text-ui", "md:text-name", "text-base"), "md:text-name text-base");
  });

  test("colours still merge as before", () => {
    assert.equal(cn("text-muted-foreground", "text-foreground"), "text-foreground");
  });
});

/* The custom shadows (tailwind.config.ts › boxShadow) are shadows, not
   shadow colours: unconfigured, `shadow-pill` and a later `shadow-none`
   both stayed, and the stylesheet's order — not the caller — decided. */
const SHADOWS = ["card", "pill", "raised", "chrome-b", "chrome-t"];

describe("cn and the custom shadows", () => {
  test("a later shadow replaces a custom one", () => {
    for (const shadow of SHADOWS) assert.equal(cn(`shadow-${shadow}`, "shadow-none"), "shadow-none");
    assert.equal(cn("shadow-none", "shadow-raised"), "shadow-raised");
  });

  test("a shadow colour still sits beside a shadow", () => {
    assert.equal(cn("shadow-pill", "shadow-foreground/10"), "shadow-pill shadow-foreground/10");
  });
});
