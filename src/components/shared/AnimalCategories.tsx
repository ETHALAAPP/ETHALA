import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useRef, type KeyboardEvent, type ReactNode, type Ref } from "react";

import { AnimalPortrait } from "@/components/illustrations/animals";
import { PET_CATEGORIES, SPECIES, type PetCategory, type Species } from "@/data/types";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   THE ANIMAL CATALOGUE AS A GRID (Nidz 1.7).

   One component for the one classification owners and sitters share
   (`animal-catalogue.ts`): three cards to a row, the supplied illustration
   and the name, in catalogue order — dog, cat, bird first. The same cards on
   both sides, so « chien » means the same thing everywhere.

   Two modes, two honest roles:

     single  the owner's « Pour quel animal ? ». Toggle buttons (`aria-pressed`)
             in a group: one at a time, a second tap on the chosen card
             deselects it — a radio group cannot be emptied, and correcting a
             mis-tap must be easy (§6.2). « Autre » closes the grid.
     multi   the sitter's accepted animals: checkboxes, several on. No
             « Autre »: nobody is assumed to accept an animal ETHALA cannot
             name.

   SELECTED (ETHALA 1.5 « Le Fil », UX architecture « Picker »): an ink
   outline, `aria-pressed` / `aria-checked`, and a word — « Choisi » with its
   check — never colour or dimming alone. The other cards stay as they were:
   the 1.0 blur made every alternative look unavailable at the moment the
   owner might want to correct a mis-tap.

   Three to a row on a phone, four from 640 px; the arrow keys follow the
   columns actually drawn.
   ------------------------------------------------------------------------ */

const CARD = cn(
  "group relative flex min-h-11 flex-col overflow-hidden rounded-xl bg-card text-start",
  "transition-[transform,box-shadow,filter,opacity] duration-200 ease-out active:scale-[0.97]",
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
  "motion-reduce:transition-none motion-reduce:active:scale-100",
);

/* The selection outline is drawn on an overlay: an inset shadow on the button
   paints BELOW its children, so the full-width picture hid it everywhere
   but the label strip (colour review 1.7). Ink on every ground ≥ 12:1. */
const ring = (selected: boolean) =>
  selected
    ? "shadow-[0_10px_24px_-10px_hsl(var(--shadow)/0.35)] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_2px_hsl(var(--select-outline))]"
    : "shadow-card [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-raised";

function CardBody({
  category,
  label,
  selected,
  eager,
}: {
  category: PetCategory;
  label: string;
  selected?: boolean;
  eager?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <AnimalPortrait species={category} eager={eager} className="aspect-square w-full" />
      <span className="flex min-h-[2.75rem] items-center px-2.5 py-2">
        {/* A category name is never clamped: « Tortoises and turtles » may take a third line at 320px. */}
        <span className="break-words text-sm font-semibold leading-tight text-foreground sm:text-ui">{label}</span>
      </span>
      {selected ? (
        /* The word is in the button's name already (`aria-pressed`); here it
           is for the eye, so it is hidden from assistive technology. */
        <span
          aria-hidden="true"
          data-chosen=""
          className="absolute end-1.5 top-1.5 flex h-6 items-center gap-1 rounded-full bg-foreground pe-2 ps-1.5 text-xs font-semibold text-background animate-pop"
        >
          <Check className="size-3.5" strokeWidth={3} />
          {t("catalogue.chosen")}
        </span>
      ) : (
        selected !== undefined && (
          <span aria-hidden="true" className="absolute end-2 top-2 size-6 rounded-full bg-card/85 shadow-[inset_0_0_0_1.5px_hsl(var(--input-edge))]" />
        )
      )}
    </>
  );
}

/** Arrow keys move through the grid by the columns drawn (three, or four from
    640 px); Home / End jump. Reading order follows the page direction, so
    ArrowRight moves backwards in RTL. */
function useGridKeys() {
  const root = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("button[data-cell]") ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const columns = Math.max(1, items.filter((item) => item.offsetTop === items[0].offsetTop).length);
    const step: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    };
    let next = index;
    if (event.key in step) next = index + step[event.key];
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, next))]?.focus();
  };
  return { root, onKeyDown };
}

type Common = {
  className?: string;
  labelledBy?: string;
  describedBy?: string;
  /** Rows above the fold load eagerly; the rest lazily. */
  eagerCount?: number;
};

export function AnimalGridSingle({
  value,
  onChange,
  includeOther = true,
  invalid,
  groupRef,
  className,
  labelledBy,
  describedBy,
  eagerCount = 9,
  extra,
}: Common & {
  value: PetCategory | null;
  /** `null` when the chosen card is tapped again. */
  onChange: (category: PetCategory | null) => void;
  includeOther?: boolean;
  invalid?: boolean;
  groupRef?: Ref<HTMLDivElement>;
  extra?: ReactNode;
}) {
  const { t } = useTranslation();
  const keys = useGridKeys();
  const categories = includeOther ? PET_CATEGORIES : SPECIES;
  return (
    <div
      ref={(node) => {
        (keys.root as React.MutableRefObject<HTMLDivElement | null>).current = node;
        if (typeof groupRef === "function") groupRef(node);
        else if (groupRef) (groupRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }}
      role="group"
      tabIndex={-1}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      onKeyDown={keys.onKeyDown}
      className={cn("grid grid-cols-3 gap-2.5 focus:outline-none sm:grid-cols-4 sm:gap-3", className)}
    >
      {categories.map((category, index) => {
        const selected = value === category;
        return (
          <button
            key={category}
            type="button"
            data-cell
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : category)}
            className={cn(CARD, ring(selected))}
          >
            <CardBody
              category={category}
              label={category === "other" ? t("catalogue.other") : t(`species.${category}`)}
              selected={selected}
              eager={index < eagerCount}
            />
          </button>
        );
      })}
      {extra}
    </div>
  );
}

export function AnimalGridMulti({
  values,
  onToggle,
  className,
  labelledBy,
  describedBy,
  eagerCount = 9,
}: Common & {
  values: readonly Species[];
  onToggle: (species: Species) => void;
}) {
  const { t } = useTranslation();
  const keys = useGridKeys();
  return (
    <div
      ref={keys.root}
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={keys.onKeyDown}
      className={cn("grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3", className)}
    >
      {SPECIES.map((species, index) => {
        const selected = values.includes(species);
        return (
          <button
            key={species}
            type="button"
            data-cell
            role="checkbox"
            aria-checked={selected}
            onClick={() => onToggle(species)}
            className={cn(CARD, ring(selected))}
          >
            <CardBody category={species} label={t(`speciesPlural.${species}`)} selected={selected} eager={index < eagerCount} />
          </button>
        );
      })}
    </div>
  );
}
