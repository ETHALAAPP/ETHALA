import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type Ref } from "react";

import { AnimalPortrait } from "@/components/illustrations/animals";
import seatedMouse from "../../../design/asset-library/animals/white-rat-alternative-transparent.webp";
import { PET_CATEGORIES, SPECIES, type PetCategory, type Species } from "@/data/types";
import { cn } from "@/lib/utils";
import { useCardHover } from "@/hooks/use-card-hover";
import "./animal-categories.css";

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

   Three to a row on a phone, four from 640 px; the arrow keys follow the
   columns actually drawn.
   ------------------------------------------------------------------------ */

function AnimalCard({ category, label, selected, eager, multi = false, onClick }: {
  category: PetCategory;
  label: string;
  selected: boolean;
  eager: boolean;
  multi?: boolean;
  onClick: () => void;
}) {
  const hover = useCardHover();
  const face = useRef<HTMLSpanElement>(null);
  const previous = useRef(selected);

  useLayoutEffect(() => {
    if (previous.current === selected) return;
    previous.current = selected;
    if (document.documentElement.classList.contains("reduce-motion") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pulse = face.current?.animate(
      [{ scale: "1" }, { scale: "1.025" }, { scale: "1" }],
      { duration: 290, easing: "ease-in-out", direction: selected ? "normal" : "reverse" },
    );
    return () => pulse?.cancel();
  }, [selected]);

  return (
    <button
      type="button"
      data-cell
      data-animal={category}
      data-selected={selected || undefined}
      role={multi ? "checkbox" : undefined}
      aria-checked={multi ? selected : undefined}
      aria-pressed={multi ? undefined : selected}
      onClick={onClick}
      {...hover}
      className="animal-card card-tilt relative flex min-h-11 flex-col rounded-xl text-start focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]"
    >
      <span ref={face} className="animal-face card-face shadow-card">
        <span className="animal-content">
          <span className="animal-art">
            {category === "mouse" ? (
              <img src={seatedMouse} alt="" width={989} height={828} draggable={false}
                loading={eager ? "eager" : "lazy"} decoding="async" />
            ) : (
              <AnimalPortrait species={category} eager={eager} />
            )}
          </span>
          <span className="flex min-h-[2.75rem] items-center justify-center px-2.5 py-2 text-center">
            <span className="break-words text-sm font-semibold leading-tight text-foreground sm:text-ui">{label}</span>
          </span>
        </span>
        <span aria-hidden="true" data-chosen={selected ? "" : undefined} className="animal-check absolute right-2 top-2 size-6 rounded-full">
          <Check className="size-4" strokeWidth={3} />
        </span>
        <span className="card-shine" aria-hidden="true"><span><i /></span></span>
      </span>
    </button>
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
      className={cn("animal-grid grid grid-cols-3 gap-2.5 focus:outline-none sm:grid-cols-4 sm:gap-3", className)}
    >
      {categories.map((category, index) => (
        <AnimalCard
          key={category}
          category={category}
          label={category === "other" ? t("catalogue.other") : t(`species.${category}`)}
          selected={value === category}
          eager={index < eagerCount}
          onClick={() => onChange(value === category ? null : category)}
        />
      ))}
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
      className={cn("animal-grid grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3", className)}
    >
      {SPECIES.map((species, index) => (
        <AnimalCard
          key={species}
          multi
          category={species}
          label={t(`speciesPlural.${species}`)}
          selected={values.includes(species)}
          eager={index < eagerCount}
          onClick={() => onToggle(species)}
        />
      ))}
    </div>
  );
}
