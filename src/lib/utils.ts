import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/* The type scale's own keys (tailwind.config.ts › fontSize) are font SIZES.
   Without this, tailwind-merge reads `text-caption` or `text-title` as a
   colour and silently drops it when a text colour follows in the same
   `cn()` (ETHALA 1.5; tests/unit/cn.test.ts). Keep both lists in step with
   the config (fontSize, boxShadow). */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "display-lg",
            "h1",
            "h1-lg",
            "title",
            "price",
            "name",
            "ui",
            "caption",
            "display-entry",
            "display-entry-lg",
            "persuade-2",
            "persuade-3",
            "lead",
          ],
        },
      ],
      /* The same trap for boxShadow: `shadow-pill` read as a shadow COLOUR
         survived a later `shadow-none`, and the stylesheet's order won. */
      shadow: [{ shadow: ["card", "pill", "raised", "chrome-b", "chrome-t"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
