import { Fragment } from "react";

const HYPHENATED = /([\p{Script=Latin}'’]+(?:-[\p{Script=Latin}'’]+)+)/u;

/**
 * A title whose hyphenated words stay whole: « proposez-vous » and
 * « pet-sitter » never end a line on their hyphen. A long compound keeps the
 * right to break, so nothing overflows a narrow phone.
 */
export default function Unbroken({ children }: { children: string }) {
  return children.split(HYPHENATED).map((part, i) => (
    i % 2 && part.length <= 16
      ? <span key={i} className="whitespace-nowrap">{part}</span>
      : <Fragment key={i}>{part}</Fragment>
  ));
}
