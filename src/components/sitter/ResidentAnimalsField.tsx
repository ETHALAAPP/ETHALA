import { useId, type Ref } from "react";
import { useTranslation } from "react-i18next";

import { AnimalPortrait } from "@/components/illustrations/animals";
import { Chip, ChipGroup } from "@/components/shared/Chip";
import { Input } from "@/components/ui/input";
import { vaccinationConcerns } from "@/data/health";
import { SPECIES, type ResidentAnimals, type Species } from "@/data/types";

const MAX_COUNT = 50;

/**
 * The animals that live at the sitter's home, from the one ETHALA catalogue.
 * How many, and — for the species vaccines exist for — whether they are up to
 * date. These are the sitter's own animals; whether other families' animals
 * are taken in at the same time is the next question of the form.
 */
export default function ResidentAnimalsField({
  has,
  onHas,
  value,
  onChange,
  groupRef,
  listRef,
}: {
  has: "yes" | "no" | null;
  onHas: (next: "yes" | "no") => void;
  value: ResidentAnimals[];
  onChange: (next: ResidentAnimals[]) => void;
  groupRef?: Ref<HTMLDivElement>;
  listRef?: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation();
  const id = useId();
  const patch = (species: Species, next: Partial<ResidentAnimals>) =>
    onChange(value.map((r) => (r.species === species ? { ...r, ...next } : r)));
  const toggle = (species: Species) =>
    onChange(
      value.some((r) => r.species === species)
        ? value.filter((r) => r.species !== species)
        : [...value, { species, count: 1, vaccinated: "unknown" }],
    );

  return (
    <div className="space-y-6">
      <div ref={groupRef} tabIndex={-1} className="focus:outline-none">
        <p id={id} className="text-ui font-medium text-foreground">
          {t("sitterFlow.housing.residentsLabel")}
        </p>
        <ChipGroup
          className="mt-2"
          labelledBy={id}
          value={has}
          onChange={onHas}
          options={(["yes", "no"] as const).map((v) => ({ value: v, label: t(`pets.declared.${v}`) }))}
        />
      </div>

      {has === "yes" && (
        <div ref={listRef} tabIndex={-1} className="focus:outline-none">
          <p id={`${id}-species`} className="text-ui font-medium text-foreground">
            {t("sitterFlow.housing.residentsSpecies")}
          </p>
          <div role="group" aria-labelledby={`${id}-species`} className="mt-2 flex flex-wrap gap-2">
            {SPECIES.map((s) => (
              <Chip key={s} selected={value.some((r) => r.species === s)} onClick={() => toggle(s)}>
                {t(`speciesPlural.${s}`)}
              </Chip>
            ))}
          </div>
          {value.length > 0 && (
            <ul role="list" className="mt-4 divide-y divide-border border-y border-border">
              {value.map((r) => {
                const name = t(`speciesPlural.${r.species}`);
                const field = `${id}-${r.species}`;
                return (
                  <li key={r.species} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                    <AnimalPortrait species={r.species} className="size-portrait-row shrink-0 rounded-[16%]" sizes="64px" />
                    <label htmlFor={field} className="min-w-24 flex-1 text-base font-medium text-foreground">
                      {name}
                      <span className="sr-only"> — {t("sitterFlow.housing.residentsCount")}</span>
                    </label>
                    <Input
                      id={field}
                      type="number"
                      min={1}
                      max={MAX_COUNT}
                      inputMode="numeric"
                      className="w-20"
                      value={r.count || ""}
                      onChange={(e) => patch(r.species, { count: Math.min(MAX_COUNT, Math.max(0, Math.trunc(Number(e.target.value)) || 0)) })}
                      onBlur={() => r.count < 1 && patch(r.species, { count: 1 })}
                    />
                    {vaccinationConcerns(r.species) && (
                      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:ps-[3.75rem]">
                        <p id={`${field}-v`} className="text-sm text-foreground">
                          <span className="sr-only">{name} — </span>
                          {t("sitterFlow.housing.residentsVaccinated")}
                        </p>
                        <ChipGroup
                          labelledBy={`${field}-v`}
                          value={r.vaccinated === "unknown" ? null : r.vaccinated}
                          onChange={(vaccinated) => patch(r.species, { vaccinated })}
                          options={(["yes", "no"] as const).map((v) => ({ value: v, label: t(`pets.declared.${v}`) }))}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
