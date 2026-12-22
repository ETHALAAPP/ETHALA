import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Use only where there is inline room for the full label. The first 44px
 * always belong to the icon. Touch users see the name before activating. */
export default function ExpandingButton({ icon, label, className, mouseOnly, onPointerEnter, onPointerLeave, ...props }:
  Omit<ComponentPropsWithoutRef<"button">, "children"> & { icon: ReactNode; label: string; mouseOnly?: boolean }
) {
  return (
    <button type="button" aria-label={label} {...props}
      data-mouse-only={mouseOnly || undefined}
      onPointerEnter={event => {
        if (mouseOnly && event.pointerType === "mouse") event.currentTarget.dataset.mouseOver = "";
        onPointerEnter?.(event);
      }}
      onPointerLeave={event => {
        if (mouseOnly) delete event.currentTarget.dataset.mouseOver;
        onPointerLeave?.(event);
      }}
      className={cn("expanding-button min-h-11 max-w-full rounded-full text-sm font-semibold", className)}>
      <ExpandingContent icon={icon} label={label} />
    </button>
  );
}

export function ExpandingContent({ icon, label, labelClassName = "block pe-4" }: { icon: ReactNode; label: ReactNode; labelClassName?: string }) {
  return (
    <>
      <span className="grid size-11 place-items-center" aria-hidden="true">{icon}</span>
      <span className="overflow-hidden" aria-hidden="true">
        <span className={labelClassName}>{label}</span>
      </span>
    </>
  );
}
