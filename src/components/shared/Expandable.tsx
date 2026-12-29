import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import Disclosure from "@/components/shared/Disclosure";
import { cn } from "@/lib/utils";

/**
 * Progressive disclosure: a secondary explanation, or a tool used now and
 * then, folded under one row — the filters' accordion (the same row, chevron
 * and `Disclosure` fold), so the essentials stay in view.
 */
export default function Expandable({
  label,
  line,
  children,
  defaultOpen = false,
  expanded,
  onExpanded,
  surface = false,
}: {
  label: string;
  line?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  expanded?: boolean;
  onExpanded?: (next: boolean) => void;
  /** White, for a row that stands on the page's ground. */
  surface?: boolean;
}) {
  const [local, setLocal] = useState(defaultOpen);
  const open = expanded ?? local;
  const setOpen = onExpanded ?? setLocal;
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-transparent px-4 py-3 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
          surface ? "bg-raised shadow-pill hover:bg-raised-hover" : "bg-secondary hover:bg-secondary/80",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-ui font-semibold text-foreground">{label}</span>
          {line && <span className="block text-sm text-muted-foreground">{line}</span>}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <Disclosure measured id={id} open={open} className="px-1 pb-1 pt-3">
        {children}
      </Disclosure>
    </div>
  );
}
