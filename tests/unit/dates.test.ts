import test from "node:test";
import assert from "node:assert/strict";

import { fieldDay, formatDateRange } from "@/utils/dates";
import { isolateLatin } from "@/utils/format";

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

test("a field's date needs its year only when it could be another one", () => {
  const now = new Date(2026, 11, 26);
  const of = (iso: string, locale: "fr" | "en" | "ar" = "fr") => { const { weekday, day, far } = fieldDay(iso, locale, now); return { text: seen(weekday + "|" + day), far }; };
  assert.deepEqual(of("2026-12-26"), { text: "sam. |26 déc.", far: false });
  assert.deepEqual(of("2027-01-01"), { text: "ven. |1 janv.", far: false });
  assert.deepEqual(of("2027-06-26"), { text: "|26 juin 2027", far: true });
  assert.equal(of("2027-01-01", "ar").text.includes("2027"), false);
  assert.match(of("2027-01-01", "en").text, /^Fri,? \|1 Jan$/);
});

test("a Latin name keeps its full stop in an Arabic sentence, and nothing else is touched", () => {
  assert.equal(isolateLatin("Karim B."), "\u2068Karim B.\u2069");
  assert.equal(isolateLatin(isolateLatin("Karim B.")), "\u2068Karim B.\u2069");
  for (const value of ["Rex", "Lévrier afghan", "12", "ريكس.", "27 ديسمبر", "", ".", "Rex و Milo."]) assert.equal(isolateLatin(value), value);
});
