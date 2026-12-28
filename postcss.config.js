import autoprefixer from "autoprefixer";
import tailwindcss from "tailwindcss";

/* Tailwind writes `space-y-*` and `divide-*` as « what follows a brother »
   (`> :not([hidden]) ~ :not([hidden])`). Nothing in that says which element it
   is about: each time one is added or taken away among its brothers, the
   browser goes over all of them and all they contain. A card arriving in the
   stack had 1,900 elements worked out again, in the middle of a throw.
   « Not the first » says the same thing with the same weight, and asks about
   nobody else. The one difference: a container whose FIRST element has the
   `hidden` attribute, which nothing here does (e2e/ethala-20-many-cards.mjs). */
const notTheFirst = {
  postcssPlugin: "not-the-first",
  OnceExit(root) {
    root.walkRules(/~ :not\(\[hidden\]\)/, (rule) => {
      rule.selector = rule.selector.replaceAll("> :not([hidden]) ~ :not([hidden])", "> :not([hidden]):not(:first-child)");
    });
  },
};

export default { plugins: [tailwindcss(), notTheFirst, autoprefixer()] };
