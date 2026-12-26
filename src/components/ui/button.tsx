import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { useMagnetic } from "@/lib/magnetic"
import { cn } from "@/lib/utils"

/* Nidz 1.4 — every button is a pill (design system amendment 0.1-C).

   The shape is taken from iOS notifications: a fully rounded capsule, a
   semibold label, an optional leading icon. One shape for every action means
   the eye learns "this is something I can press" once.

   Press feedback is a 0.97 scale over 150ms with a strong ease-out (Emil
   Kowalski): instant enough to feel like the button heard the finger, short
   enough never to delay what the press does. Reduced motion collapses it via
   the global rule in index.css. */
const buttonVariants = cva(
  [
    /* border-transparent: forced-colours mode drops box shadows, and then
       draws this border so every pill keeps an edge. */
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full border border-transparent font-semibold",
    "transition-[transform,background-color,box-shadow,color] duration-150 ease-out active:scale-[0.97]",
    /* Focus (1.5): a 3px ink-teal outline, 3px away. An outline, not a ring:
       its offset is transparent, so it reads the same on a ground, a card or
       the terracotta fill, and forced-colours mode keeps it. */
    "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring",
    /* Unavailable: its own light ground and grey label, never a faded
       version of the action (palette 2.0). */
    "disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground disabled:shadow-none",
    "[&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        /* The one action colour. */
        default: "symbol-medium bg-primary text-primary-foreground shadow-pill hover:bg-primary-hover active:bg-primary-pressed",
        /* The last word before something ends: the red a held button rests in
           (HoldButton), filling as it is pressed. */
        destructive: "symbol-medium bg-destructive-soft text-destructive hover:bg-destructive hover:text-destructive-foreground active:bg-destructive active:text-destructive-foreground",
        destructiveGhost: "text-destructive hover:bg-destructive-soft hover:text-destructive disabled:bg-transparent",
        /* A white pill. On the mist ground it lifts on its own shadow; inside
           a white card the input-coloured ring carries the boundary. */
        outline:
          "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--input))] hover:bg-secondary active:bg-secondary-hover",
        /* The resting secondary action on the ground: white, soft shadow. */
        surface: "bg-raised text-foreground shadow-pill hover:bg-raised-hover active:bg-secondary-hover",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-hover",
        ghost: "hover:bg-secondary hover:text-foreground active:bg-secondary-hover disabled:bg-transparent",
        link: "rounded-md text-primary underline-offset-4 hover:underline active:scale-100 disabled:bg-transparent",
      },
      /* Three heights: 52 for a screen's main action, 44 for the others, 36
         inside a card — which still answers over 44 (`tap-44`). */
      size: {
        /* Wraps like `lg` (Nidz 1.4 corrections): "Address a test request
           to my profile" ran 9px out of its pill at 320px. A single-line
           label is unchanged — 44px, centred. */
        default:
          "min-h-11 max-w-full whitespace-normal px-5 py-2 text-center text-ui leading-tight [text-wrap:balance]",
        sm: "tap-44 h-9 px-4 text-sm",
        /* Large pills may wrap: a translated label in a wide face can be
           longer than a 320px screen, and a second line inside the capsule
           beats a page that scrolls sideways. */
        lg: "min-h-[3.25rem] max-w-full whitespace-normal px-6 py-2.5 text-center text-base leading-tight [text-wrap:balance]",
        icon: "size-11 active:scale-[0.94]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** The one main action of a screen leans towards a near cursor (rule 07). */
  magnetic?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, magnetic = false, ...props }, outer) => {
    const Comp = asChild ? Slot : "button"
    const ref = React.useRef<HTMLButtonElement>(null)
    React.useImperativeHandle(outer, () => ref.current!)
    useMagnetic(ref, magnetic)
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
