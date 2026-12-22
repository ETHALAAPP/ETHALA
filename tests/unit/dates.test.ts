import test from "node:test";
import assert from "node:assert/strict";

import { formatDateRange } from "@/utils/dates";

/* What the reader sees, whatever joins it. */
const seen = (text: string) => text.replace(/[\u2009\u00a0\u202f]/g, " ").replace(/[\u2060\u200e\u200f]/g, "");
const breaks = (text: string) => /\d[ \u2009]?–[ \u2009]?\d/.test(text);

test("a range within a month names it once, and its two days never part", () => {
  const range = { start: "2026-12-27", end: "2026-12-29" };
  assert.equal(seen(formatDateRange(range, "fr")), "27–29 décembre");
  assert.equal(seen(formatDateRange(range, "en")), "December 27 – 29");
  assert.match(seen(formatDateRange(range, "ar")), /27.*29/);
  for (const locale of ["fr", "en", "ar"] as const) assert.equal(breaks(formatDateRange(range, locale)), false, locale);
});

test("a range across two months names both", () => {
  const range = { start: "2026-12-30", end: "2027-01-02" };
  assert.match(formatDateRange(range, "fr"), /décembre.* – .*janvier/);
  assert.match(formatDateRange(range, "en"), /December.* – .*January/);
});

test("a single day is one date", () => {
  assert.equal(formatDateRange({ start: "2026-12-27", end: "2026-12-27" }, "fr"), "27 décembre");
});
