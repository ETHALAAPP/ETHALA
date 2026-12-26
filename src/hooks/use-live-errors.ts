import { useState } from "react";

/**
 * Field errors that follow the typing (rule 01).
 *
 * A form gives what is wrong now; this decides what may be said. A field is
 * spoken about once the person has left it with something in it, or has tried
 * to send the form — never while a first answer is still being typed. From
 * then on the word is live: it goes with the keystroke that puts it right and
 * comes back if it is undone. An empty field left behind is not scolded: it
 * is simply not done yet.
 */
export function useLiveErrors<K extends string>() {
  const [asked, setAsked] = useState<readonly K[]>([]);
  return {
    /** What to show, out of what is wrong now. */
    shown: (found: Partial<Record<K, string | undefined>>): Partial<Record<K, string>> =>
      Object.fromEntries(asked.filter((key) => found[key]).map((key) => [key, found[key]])) as Partial<Record<K, string>>,
    /** The form was sent: every one of these may be spoken about. */
    ask: (keys: readonly K[]) => setAsked((prev) => [...new Set([...prev, ...keys])]),
    /** The form starts again, blank. */
    forget: () => setAsked([]),
    /** Spread on the control: leaving it with an answer opens the word, and a
        correct answer is confirmed by the control's own line. */
    field: (key: K, value: string, wrong: string | undefined) => ({
      "data-valid": value.trim() !== "" && !wrong,
      onBlur: () => {
        if (value.trim()) setAsked((prev) => (prev.includes(key) ? prev : [...prev, key]));
      },
    }),
  };
}
