import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";

import DetailReveal from "@/components/shared/DetailReveal";

export default function ProfileDetails({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const Icon = open ? Minus : Plus;
  return (
    <div className="profile-details mt-2">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-md text-start text-ui font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-ring">
        <Icon aria-hidden="true" className="size-4" />
        {open ? t("profile.page.hideDetails") : label}
      </button>
      <DetailReveal id={id} open={open}>
        <div className="profile-layers">
          <div className="relative space-y-4 rounded-2xl bg-card px-4 py-4 shadow-card">{children}</div>
        </div>
      </DetailReveal>
    </div>
  );
}
