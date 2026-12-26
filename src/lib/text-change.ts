/**
 * What changes between two versions of a label, word by word: « 8 pet-sitters »
 * to « 5 pet-sitters » is only « 8 » to « 5 ». Whole words, so Arabic letters
 * keep their joins, and the spaces stay with the words before them.
 */
export function textChange(before: string, after: string): { start: string; old: string; now: string; end: string } {
  const a = before.match(/\S+\s*/g) ?? [];
  const b = after.match(/\S+\s*/g) ?? [];
  let from = 0;
  while (from < a.length && from < b.length && a[from] === b[from]) from += 1;
  let to = 0;
  while (to < a.length - from && to < b.length - from && a[a.length - 1 - to] === b[b.length - 1 - to]) to += 1;
  return {
    start: b.slice(0, from).join(""),
    old: a.slice(from, a.length - to).join(""),
    now: b.slice(from, b.length - to).join(""),
    end: b.slice(b.length - to).join(""),
  };
}
