import { useId } from "react";
import { useTranslation } from "react-i18next";

import { Chip, ChipGroup } from "@/components/shared/Chip";
import Disclosure from "@/components/shared/Disclosure";
import { asksRabies, complementaryVaccines, type OtherVaccineId, type Vaccination } from "@/data/health";
import type { PetCategory } from "@/data/types";

const ANSWERS = ["yes", "no"] as const;

/**
 * The vaccination declaration, the same at creation, on the animal's sheet
 * and before a request. Two answers only, none chosen in advance; the list of
 * vaccines depends on the species and appears with « Oui ».
 */
export default function VaccinationFields({
  species,
  value,
  onChange,
}: {
  species: PetCategory;
  value: Vaccination;
  onChange: (next: Vaccination) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const listed = complementaryVaccines(species);
  const rabies = asksRabies(species);

  const toggle = (vaccine: OtherVaccineId) => {
    const on = value.otherIds.includes(vaccine);
    /* « Je ne sais pas lesquels » and a named vaccine cannot both be true. */
    const others = vaccine === "unspecified" ? [] : value.otherIds.filter((v) => v !== vaccine && v !== "unspecified");
    onChange({ ...value, otherIds: on ? others : [...others, vaccine] });
  };

  return (
    <div className="space-y-6">
      {rabies && (
        <div data-vaccination="rabies">
          <p id={`${id}-rabies`} className="text-ui font-medium text-foreground">{t("vaccination.rabiesQuestion")}</p>
          <ChipGroup
            className="mt-2"
            labelledBy={`${id}-rabies`}
            value={value.rabies === "unknown" ? null : value.rabies}
            onChange={(next) => onChange({ ...value, rabies: next })}
            options={ANSWERS.map((v) => ({ value: v, label: t(`pets.declared.${v}`) }))}
          />
        </div>
      )}
      {listed.length > 0 && (
        <div data-vaccination="others">
          <p id={`${id}-others`} className="text-ui font-medium text-foreground">
            {t(rabies ? "vaccination.othersQuestion" : "vaccination.anyQuestion")}
          </p>
          <ChipGroup
            className="mt-2"
            labelledBy={`${id}-others`}
            value={value.others === "unknown" ? null : value.others}
            onChange={(next) => onChange({ ...value, others: next, otherIds: next === "no" ? [] : value.otherIds })}
            options={ANSWERS.map((v) => ({ value: v, label: t(`pets.declared.${v}`) }))}
          />
          <Disclosure open={value.others === "yes"} className="-mx-1 px-1 pb-1 pt-5">
            <p id={`${id}-which`} className="text-ui font-medium text-foreground">{t("vaccination.which")}</p>
            <div role="group" aria-labelledby={`${id}-which`} className="mt-2 flex flex-wrap gap-2">
              {[...listed, "unspecified" as const].map((vaccine) => (
                <Chip key={vaccine} selected={value.otherIds.includes(vaccine)} onClick={() => toggle(vaccine)}>
                  {t(`vaccination.vaccine.${vaccine}`)}
                </Chip>
              ))}
            </div>
          </Disclosure>
        </div>
      )}
    </div>
  );
}
