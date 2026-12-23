import { useTranslation } from "react-i18next";

import { Chip } from "@/components/shared/Chip";
import { NEED_TAGS, type NeedTag } from "@/data/pets";

/** The needs a sitter can accept or decline, ticked; the owner's own words
    explain them in the field below. */
export default function NeedTagsField({ value, onChange }: { value: readonly NeedTag[]; onChange: (next: NeedTag[]) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("pets.needTagsLabel")} className="flex flex-wrap gap-2">
      {NEED_TAGS.map((tag) => {
        const on = value.includes(tag);
        return (
          <Chip key={tag} selected={on} onClick={() => onChange(on ? value.filter((v) => v !== tag) : NEED_TAGS.filter((v) => v === tag || value.includes(v)))}>
            {t(`pets.needTag.${tag}`)}
          </Chip>
        );
      })}
    </div>
  );
}
