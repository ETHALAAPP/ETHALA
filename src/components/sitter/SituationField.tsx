import { useId } from "react";
import { useTranslation } from "react-i18next";

import { ChipGroup } from "@/components/shared/Chip";
import { SITUATION_ANSWERS, type Situation, type SituationAnswer } from "@/data/types";

/**
 * One situation, one tap: does the sitter take it today, and have they done
 * it before. Asking the two apart (« have you ever… », then « would you… »)
 * doubled the list, and one answer said nothing without the other: someone
 * can have cared for old animals for years and no longer take any.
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
  return (
    <div ref={groupRef}>
      <p id={id} className="text-ui font-medium text-foreground">
        {t(`sitterExperience.${situation}.fact`)}
      </p>
      <ChipGroup
        className="mt-2"
        labelledBy={id}
        describedBy={missing ? errorId : undefined}
        value={value}
        onChange={onChange}
        options={SITUATION_ANSWERS.map((answer) => ({ value: answer, label: t(`sitterExperience.answer.${answer}`) }))}
      />
      {missing && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-destructive">
          {t("admission.capability.missing")}
        </p>
      )}
    </div>
  );
}
