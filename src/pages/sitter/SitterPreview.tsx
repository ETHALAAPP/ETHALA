import { useTranslation } from "react-i18next";

import { Eye } from "@/components/icons/symbols";
import SitterProfileView from "@/components/sitter/SitterProfileView";
import { sitterVisibility } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";

/**
 * The sitter's own profile, as owners see it — beside « Mon profil
 * pet-sitter » on a wide screen, where it answers every section that is saved,
 * and in a sheet over it on a phone.
 *
 * Literally as owners see it: this renders `SitterProfileView`, the same
 * component the owner's `/sitters/:id` renders. The audit requires
 * "exactement le même profil", and the only way to guarantee that is to have
 * one implementation.
 *
 * No criteria here: there is no visitor and no search, so the compatibility
 * section is absent rather than filled with a generic claim.
 */
export default function SitterPreview() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const profile = state.sitter?.profile;
  if (!profile) return null;
  const listed = sitterVisibility(state) === "listed";

  return (
    <div className="page-in pb-8">
      <p className="mb-6 flex min-h-11 items-center gap-2.5 pe-14 text-sm text-muted-foreground lg:mb-7 lg:min-h-0 lg:pe-0">
        <Eye className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {t(listed ? "admission.preview.live" : "admission.preview.notPublic")}
      </p>
      <SitterProfileView sitter={profile} hasCriteria={false} reasons={[]} mismatches={[]} petName={null} headingLevel="h2" />
    </div>
  );
}
