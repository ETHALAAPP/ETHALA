import { useId } from "react";
import { useTranslation } from "react-i18next";

import { ChipGroup } from "@/components/shared/Chip";
import Disclosure from "@/components/shared/Disclosure";
import { Checkbox } from "@/components/ui/checkbox";
import type { Situation, SituationAnswer } from "@/data/types";

/**
 * One situation, one row: taken today, yes or no. Whether it has been done
 * before is a second fact, asked only of what is taken, by a box under it —
 * left empty, it says « without experience », which is no flaw.
 */
export default function SituationField({
  situation,
  value,
  onChange,
  missing = false,
  groupRef,
}: {
  situation: Situation;
  value: SituationAnswer | null;
  onChange: (next: SituationAnswer) => void;
  /** Shown once a save was refused with this question unanswered. */
  missing?: boolean;
  groupRef?: (el: HTMLDivElement | null) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const errorId = `${id}-missing`;
  const taken = value === "experienced" || value === "willing";
  return (
    <div ref={groupRef} data-situation={situation} className="scroll-mt-24 py-2.5">
      <div className="flex items-center gap-3">
        <p id={id} className="min-w-0 flex-1 text-ui font-medium text-foreground">
          {t(`sitterExperience.${situation}.fact`)}
        </p>
        <ChipGroup
          className="shrink-0 flex-nowrap"
          labelledBy={id}
          describedBy={missing ? errorId : undefined}
          value={value === null ? null : taken ? "yes" : "no"}
          onChange={(next) => onChange(next === "no" ? "declined" : value === "experienced" ? "experienced" : "willing")}
          options={[
            { value: "yes", label: t("pets.declared.yes") },
            { value: "no", label: t("pets.declared.no") },
          ]}
        />
      </div>
      <Disclosure compact open={taken}>
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5 pe-3 text-sm text-foreground">
          <Checkbox checked={value === "experienced"} onCheckedChange={(done) => onChange(done === true ? "experienced" : "willing")} />
          {t("sitterExperience.doneBefore")}
        </label>
      </Disclosure>
      {missing && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-destructive">
          {t("admission.capability.missing")}
        </p>
      )}
    </div>
  );
}
