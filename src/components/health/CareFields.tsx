import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ChipGroup } from "@/components/shared/Chip";
import Disclosure from "@/components/shared/Disclosure";
import { FieldShell } from "@/components/shared/fields";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CareDetail, PetCare } from "@/data/pets";

type Props = { care: PetCare; onChange: (patch: Partial<PetCare>) => void };

/* « Détails de garde », one field per detail. « Aucun traitement » and « pas
   de vétérinaire habituel » are answers: both questions are asked first, and
   the words are asked only when there is something to write. */

function Question({ question, value, options, onChange, children }: {
  question: string;
  value: PetCare["treatment"];
  options: { value: "yes" | "no"; label: string }[];
  onChange: (next: "yes" | "no") => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <p id={id} className="text-ui font-medium text-foreground">{question}</p>
      <ChipGroup className="mt-2" labelledBy={id} value={value === "unknown" ? null : value} onChange={onChange} options={options} />
      <Disclosure open={value === "yes"} className="-mx-1 px-1 pb-1 pt-4">{children}</Disclosure>
    </div>
  );
}

export function FeedingField({ care, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <FieldShell label={t("pets.care.feeding")}>
      {({ id }) => (
        <Textarea id={id} rows={3} maxLength={600} value={care.feeding} placeholder={t("careDetails.feedingPlaceholder")}
          onChange={(e) => onChange({ feeding: e.target.value })} />
      )}
    </FieldShell>
  );
}

export function TreatmentField({ care, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <Question
      question={t("careDetails.treatmentQuestion")}
      value={care.treatment}
      onChange={(treatment) => onChange({ treatment })}
      options={[
        { value: "yes", label: t("careDetails.treatmentYes") },
        { value: "no", label: t("careDetails.treatmentNone") },
      ]}
    >
      <FieldShell label={t("careDetails.treatmentDetails")}>
        {({ id }) => (
          <Textarea id={id} rows={3} maxLength={600} value={care.medication} placeholder={t("careDetails.treatmentPlaceholder")}
            onChange={(e) => onChange({ medication: e.target.value })} />
        )}
      </FieldShell>
    </Question>
  );
}

export function VetField({ care, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <Question
      question={t("careDetails.vetQuestion")}
      value={care.hasVet}
      onChange={(hasVet) => onChange({ hasVet })}
      options={[
        { value: "yes", label: t("pets.declared.yes") },
        { value: "no", label: t("careDetails.vetNone") },
      ]}
    >
      <FieldShell label={t("careDetails.vetDetails")}>
        {({ id }) => (
          <Input id={id} maxLength={160} autoComplete="off" value={care.vet} onChange={(e) => onChange({ vet: e.target.value })} />
        )}
      </FieldShell>
    </Question>
  );
}

export function EmergencyField({ care, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <FieldShell label={t("pets.care.emergency")} help={t("careDetails.emergencyHelp")}>
      {({ id, describedBy }) => (
        <Input id={id} maxLength={160} autoComplete="off" value={care.emergencyContact} aria-describedby={describedBy}
          onChange={(e) => onChange({ emergencyContact: e.target.value })} />
      )}
    </FieldShell>
  );
}

const FIELD = { feeding: FeedingField, treatment: TreatmentField, vet: VetField, emergency: EmergencyField } satisfies Record<CareDetail, unknown>;

export function CareDetailField({ detail, ...props }: Props & { detail: CareDetail }) {
  const Field = FIELD[detail];
  return <Field {...props} />;
}
