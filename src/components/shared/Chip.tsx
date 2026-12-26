import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";

import { solidWhen } from "@/components/icons/symbol";
import { cn } from "@/lib/utils";

const chipClass = (selected: boolean) =>
  cn(
    /* A pill, like every control in 1.4. White with a 1px --input ring at
       rest (3.5:1 on white, 3.1:1 on mist — a control boundary, WCAG 1.4.11); teal tint, a
       1.5px teal ring and a check when chosen — never colour alone (§12.2).
       min-h-11 holds the ETHALA ~44px floor (§17). */
    /* The transparent border is for forced-colours mode, which drops box
       shadows: the system then draws the chip's edge itself. */
    "inline-flex min-h-11 select-none items-center rounded-full border border-transparent px-4 py-2 text-ui transition-[transform,background-color,box-shadow,color] duration-150 ease-out active:scale-[0.97]",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
    selected
      ? "bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_hsl(var(--primary))]"
      : "bg-card text-foreground shadow-[inset_0_0_0_1px_hsl(var(--input)),0_1px_2px_hsl(var(--shadow)/0.05)] hover:bg-secondary",
  );

/* A glyph slot that opens and closes in width (0fr ↔ 1fr), so the label
   beside it glides instead of jumping. The gap lives inside the slot. */
const slot = (open: boolean) =>
  cn(
    "grid transition-[grid-template-columns,opacity] duration-200 ease-move motion-reduce:transition-none",
    open ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
  );

/**
 * One label, with the check sliding in before it. An invisible copy of the
 * widest state (check + bold label) shares the grid cell, so the chip keeps
 * its width and choosing never reflows the row under the finger; the visible
 * label stays centred in that width and moves smoothly between the states.
 * A pictogram stays where it is and turns solid when its option is chosen.
 */
export function ChipContent({ selected, icon: Icon, children, start }: { selected: boolean; icon?: LucideIcon; children: React.ReactNode; start?: boolean }) {
  const align = start ? "justify-start text-start" : "justify-center";
  return (
    <span className={cn("grid", start && "w-full")}>
      <span aria-hidden="true" className={cn("invisible col-start-1 row-start-1 flex items-center gap-1.5 font-semibold", align)}>
        <span className="size-[1.125rem] shrink-0" />
        {Icon && <span className="size-[1.125rem] shrink-0" />}
        {children}
      </span>
      <span className={cn("col-start-1 row-start-1 flex items-center", align)}>
        <span aria-hidden="true" className={slot(selected)}>
          <span className="min-w-0 overflow-hidden">
            <span className="flex pe-1.5">
              <Check className={cn("size-[1.125rem] shrink-0", selected && "animate-pop")} strokeWidth={2.5} />
            </span>
          </span>
        </span>
        {Icon && (
          <Icon
            aria-hidden="true"
            {...solidWhen(Icon, selected)}
            className={cn("me-1.5 size-[1.125rem] shrink-0 transition-colors duration-200", selected ? "text-primary" : "text-muted-foreground")}
          />
        )}
        <span className={cn("transition-[font-weight] duration-200 ease-out motion-reduce:transition-none", selected ? "font-semibold" : "font-normal")}>
          {children}
        </span>
      </span>
    </span>
  );
}

/**
 * A multi-select filter chip.
 *
 * `checkbox` is the honest role — several can be on at once. The check glyph
 * means the selected state is never carried by colour alone (design system
 * §12.2), and the glyph slot is always reserved so toggling never reflows the
 * row under the user's finger. `min-h-12` clears the ETHALA ~44px touch floor
 * (§17).
 */
export function Chip({
  selected,
  onClick,
  icon: Icon,
  children,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: LucideIcon;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(chipClass(selected), "disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground")}
    >
      <ChipContent selected={selected} icon={Icon}>
        {children}
      </ChipContent>
    </button>
  );
}

/**
 * The single-select form of the same chip.
 *
 * Radix RadioGroup, so arrow keys move between the options and the group takes
 * one tab stop — a row of hand-rolled `role="radio"` buttons gets both wrong.
 * Used wherever a filter has exactly one answer, which after the need flow is
 * every filter: the brief the owner defined and the filters they adjust are
 * the same single-valued model.
 */
export function ChipGroup<T extends string>({
  label,
  labelledBy,
  describedBy,
  groupRef,
  value,
  onChange,
  options,
  className,
  layout = "wrap",
}: {
  /** Where the focus goes when a save is refused for want of this answer. */
  groupRef?: React.Ref<HTMLDivElement>;
  /** `grid`: two equal columns of equal tiles, softly rounded, text at the
      start — for long lists of names (breeds) where pills of every width
      read as noise. */
  layout?: "wrap" | "grid";
  /** Use when there is no visible label. When there IS one, pass its id as
      `labelledBy` instead — naming the group twice makes screen readers
      announce the question twice. */
  label?: string;
  labelledBy?: string;
  /** Help text that belongs to the question, announced with the group. */
  describedBy?: string;
  /** `null` renders the group with NOTHING selected. Needed wherever the
      absence of an answer is a real state: pre-selecting an option shows the
      user a choice they never made. */
  value: T | null;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon?: LucideIcon }[];
  className?: string;
}) {
  return (
    <RadioGroupPrimitive.Root
      ref={groupRef}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      value={value ?? ""}
      onValueChange={(v) => onChange(v as T)}
      className={cn(layout === "grid" ? "grid auto-rows-fr grid-cols-2 gap-2" : "flex flex-wrap gap-2", className)}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          className={cn(chipClass(value === option.value),
            layout === "grid" && "min-h-14 w-full rounded-xl px-4 py-2 leading-snug active:scale-[0.98]")}
        >
          <ChipContent selected={value === option.value} icon={option.icon} start={layout === "grid"}>
            {option.label}
          </ChipContent>
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}

export default Chip;
