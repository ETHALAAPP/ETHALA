import * as SheetPrimitive from "@radix-ui/react-dialog"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { Xmark } from "@/components/icons/symbols";
import { useBottomSheet } from "@/hooks/use-bottom-sheet";
import { cn } from "@/lib/utils"

/** Whether it is open and how it is closed, for the sheet that is dragged:
    Radix keeps both to itself. `onOpenChange` may return false: it did not
    close, it asked something first. */
const SheetState = React.createContext<{ open: boolean; dismiss: () => unknown }>({ open: false, dismiss: () => {} })

function Sheet({ open = false, onOpenChange, ...props }: React.ComponentPropsWithoutRef<typeof SheetPrimitive.Root>) {
  const state = React.useMemo(() => ({ open, dismiss: () => onOpenChange?.(false) as unknown }), [open, onOpenChange])
  return (
    <SheetState.Provider value={state}>
      <SheetPrimitive.Root open={open} onOpenChange={onOpenChange} {...props} />
    </SheetState.Provider>
  )
}

const SheetTrigger = SheetPrimitive.Trigger

const SheetClose = SheetPrimitive.Close

const SheetPortal = SheetPrimitive.Portal

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    data-scrim=""
    className={cn(
      "screen-scrim fixed inset-0 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
    ref={ref}
  />
))
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName

const sheetVariants = cva(
  "fixed z-50 gap-4 bg-card p-6 shadow-raised transition ease-drawer data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=open]:duration-300",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
        right:
          "inset-y-0 right-0 h-full w-3/4  border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
      },
    },
    defaultVariants: {
      side: "right",
    },
  }
)

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content> {
  side?: VariantProps<typeof sheetVariants>["side"] | "bottom"
  /** Accessible name of the close button. Pass a translated string — the
      default is only a fallback for callers outside an i18n context. */
  closeLabel?: string
}

/** `end-4` (logical) rather than `right-4`: the close control must follow
    the reading direction in Arabic. Sized to the ETHALA ~44px touch floor. */
const SheetCloseButton = ({ label }: { label?: string }) => (
  <SheetPrimitive.Close className="absolute end-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px] disabled:pointer-events-none">
    <Xmark className="h-4 w-4" />
    <span className="sr-only">{label}</span>
  </SheetPrimitive.Close>
)

/**
 * A SHEET FROM THE BOTTOM EDGE. Its handle is real: a finger takes the sheet
 * by it, or by anything in it that has nothing to scroll back, and it follows,
 * turns back and leaves with the finger (`hooks/use-bottom-sheet`). The handle
 * is only drawn for the eye: the close button and Escape say the same to a
 * keyboard and a screen reader.
 */
const BottomSheet = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  Omit<SheetContentProps, "side">
>(({ className, children, closeLabel, ...props }, ref) => {
  const { open, dismiss } = React.useContext(SheetState)
  const { mounted, attach, scrim } = useBottomSheet(open, dismiss)
  const both = React.useCallback((node: HTMLDivElement | null) => {
    attach(node)
    if (typeof ref === "function") ref(node)
    else if (ref) ref.current = node
  }, [attach, ref])
  if (!mounted) return null
  /* The container is named: without one, Radix mounts the portal empty, then
     fills it from an effect, all at once, and nothing is built in pieces. */
  return (
    <SheetPortal forceMount container={document.body}>
      <SheetPrimitive.Overlay ref={scrim} forceMount data-scrim="" className="screen-scrim fixed inset-0 z-50" />
      <SheetPrimitive.Content
        ref={both}
        forceMount
        data-sheet=""
        className={cn("fixed inset-x-0 bottom-0 z-50 gap-4 rounded-t-3xl bg-card p-6 shadow-raised", className)}
        {...props}
      >
        <span data-sheet-grip="" aria-hidden="true"><span /></span>
        {children}
        <SheetCloseButton label={closeLabel} />
      </SheetPrimitive.Content>
    </SheetPortal>
  )
})
BottomSheet.displayName = "BottomSheet"

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = "right", className, children, closeLabel, ...props }, ref) => side === "bottom" ? (
  <BottomSheet ref={ref} className={className} closeLabel={closeLabel} {...props}>{children}</BottomSheet>
) : (
  <SheetPortal>
    <SheetOverlay />
    <SheetPrimitive.Content
      ref={ref}
      className={cn(sheetVariants({ side }), className)}
      {...props}
    >
      {children}
      <SheetCloseButton label={closeLabel} />
    </SheetPrimitive.Content>
  </SheetPortal>
))
SheetContent.displayName = SheetPrimitive.Content.displayName

const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-2 text-center sm:text-start",
      className
    )}
    {...props}
  />
)
SheetHeader.displayName = "SheetHeader"

const SheetFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
)
SheetFooter.displayName = "SheetFooter"

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn("text-title font-semibold text-foreground", className)}
    {...props}
  />
))
SheetTitle.displayName = SheetPrimitive.Title.displayName

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
SheetDescription.displayName = SheetPrimitive.Description.displayName

export {
  Sheet, SheetClose,
  SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetOverlay, SheetPortal, SheetTitle, SheetTrigger
}

