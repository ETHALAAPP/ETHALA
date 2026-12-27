/* ---------------------------------------------------------------------------
   WHAT A MOVEMENT IS TOLD — which way it goes, where a page stood.

   These few values are read by the pictures of a view transition and by a
   screen's entrance (profile-motion.css, index.css). Written on <html>, a
   custom property is inherited by everything in the page: the browser then
   works out the style of every element again, at the very moment it is asked
   to move — several times for one navigation. Written in a rule of their own,
   for the only boxes that read them, they cost nothing.
   ------------------------------------------------------------------------ */

const RULES = {
  /** The pictures of the running view transition. */
  picture: "html::view-transition",
  /** A screen as it arrives (`screen-arrival`). */
  arrival: ".page-in, .entry-stage > main, .welcome-paper > main",
} as const;
type Reader = keyof typeof RULES;

const written = new Map<Reader, CSSStyleDeclaration>();

function ruleOf(reader: Reader): CSSStyleDeclaration | undefined {
  const known = written.get(reader);
  if (known) return known;
  const own = document.createElement("style");
  own.dataset.movingValues = reader;
  own.textContent = `${RULES[reader]} {}`;
  document.head.append(own);
  /* None where the browser does not know the selector: nothing moves there. */
  const rule = own.sheet?.cssRules[0] as CSSStyleRule | undefined;
  if (rule) written.set(reader, rule.style);
  return rule?.style;
}

export function tell(reader: Reader, name: `--${string}`, value: string | number) {
  const style = ruleOf(reader);
  if (style && style.getPropertyValue(name) !== String(value)) style.setProperty(name, String(value));
}

/** Nothing moves any more. */
export function forget(reader: Reader) {
  const style = written.get(reader);
  if (style?.length) style.cssText = "";
}
