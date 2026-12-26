import type { DateRange } from "@/data/types";
import { addDays, fromISODate, toISODate } from "./dates";

const day = (iso: string) => iso.replace(/-/g, "");
const escaped = (text: string) => text.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** A line holds at most 75 bytes; what is left goes on after a space
    (RFC 5545 §3.1), and a letter is never cut in two. */
function folded(line: string): string {
  const encoder = new TextEncoder();
  const rows: string[] = [];
  let row = "", size = 0;
  for (const letter of line) {
    const bytes = encoder.encode(letter).length;
    if (size + bytes > 75) {
      rows.push(row);
      row = " ";
      size = 1;
    }
    row += letter;
    size += bytes;
  }
  return [...rows, row].join("\r\n");
}

/**
 * One care as a calendar file: whole days, since no hour is stored. It holds
 * what it is given and nothing else, so the caller decides what leaves the
 * app: never a phone number, a surname or an address.
 */
export function careCalendar({ uid, title, dates, stamp }: { uid: string; title: string; dates: DateRange; stamp: Date }): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ETHALA//Care//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    /* The same care keeps its name: opened twice, it is one event. */
    `UID:${uid}@ethala`,
    `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${day(dates.start)}`,
    /* The end is the first day after it. */
    `DTEND;VALUE=DATE:${day(toISODate(addDays(fromISODate(dates.end), 1)))}`,
    `SUMMARY:${escaped(title)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(folded).join("\r\n");
}
