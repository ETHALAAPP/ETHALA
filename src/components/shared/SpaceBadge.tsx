import { useTranslation } from "react-i18next";

import { Pawprint } from "@/components/icons/symbols";
import { DogWalker } from "@/components/icons/ethala-icons";
import type { Workspace } from "@/data/workspace";
import { cn } from "@/lib/utils";

/**
 * The space's signature (navigation 2026): the active space's pictogram at
 * the end of the desktop header, right of the bell. No circle, no ground, no
 * border, no shadow — information only, never a control; the switch lives in
 * Compte. Hovering names it (`.space-tip`); a screen reader hears the name.
 * Phones do not draw it.
 */
export default function SpaceBadge({ workspace, className }: { workspace: Workspace; className?: string }) {
  const { t } = useTranslation();
  const Icon = workspace === "sitter" ? DogWalker : Pawprint;
  const label = t(workspace === "sitter" ? "space.sitter" : "space.owner");
  return (
    <span
      data-desktop-only=""
      role="img"
      aria-label={t("space.current", { space: label })}
      className={cn("space-signature relative size-11 shrink-0 items-center justify-center text-primary max-md:!hidden", className)}
    >
      <Icon className="size-[1.375rem]" strokeWidth={1.9} aria-hidden="true" />
      <span aria-hidden="true" className="space-tip">{label}</span>
    </span>
  );
}
