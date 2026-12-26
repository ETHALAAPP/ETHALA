import { forwardRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import { Magnifyingglass, Xmark } from "@/components/icons/symbols";
import { cn } from "@/lib/utils";

/* The one search field: soft filled, a capsule, its glass and its words inside,
   a cross once something is typed. Escape empties it. */
const SearchField = forwardRef<
  HTMLInputElement,
  {
    value: string;
    onChange: (value: string) => void;
    /** What is searched: read aloud, and shown unless `placeholder` is given. */
    label: string;
    placeholder?: string;
    describedBy?: string;
    /** `ground`: straight on a space's background; else on a surface. */
    on?: "surface" | "ground";
    clearable?: boolean;
    onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
    className?: string;
  }
>(function SearchField({ value, onChange, label, placeholder, describedBy, on = "surface", clearable = true, onKeyDown, className }, ref) {
  const { t } = useTranslation();
  return (
    <div role="search" className={className}>
      <div
        className={cn("field field-soft", clearable && "pe-0")}
        data-on={on}
        onPointerDown={(e) => {
          if (e.target instanceof Element && e.target.closest("input, button")) return;
          e.preventDefault();
          e.currentTarget.querySelector("input")?.focus();
        }}
      >
        <Magnifyingglass className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          aria-label={label}
          aria-describedby={describedBy}
          placeholder={placeholder ?? label}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented) return;
            if (e.key === "Escape" && value) {
              e.preventDefault();
              onChange("");
            }
            /* Enter in a search inside a form would send the form. */
            if (e.key === "Enter") e.preventDefault();
          }}
        />
        {clearable && (
          <button
            type="button"
            hidden={!value}
            onClick={(e) => {
              onChange("");
              e.currentTarget.parentElement?.querySelector("input")?.focus();
            }}
            aria-label={t("common.clearSearch")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring [&[hidden]]:hidden"
          >
            <Xmark className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
});

export default SearchField;
