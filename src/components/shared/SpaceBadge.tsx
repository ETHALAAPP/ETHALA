import { useTranslation } from "react-i18next";

import { DogWalker, Suitcase } from "@/components/icons/ethala-icons";
import type { Workspace } from "@/data/workspace";
import { cn } from "@/lib/utils";

/**
 * Which space the person is working in (ETHALA 1.0): a pictogram AND a word,
 * so the theme colour is never the only signal. Quiet by design — a label,
 * not a control; the switch lives in Compte.
 */
export default function SpaceBadge({ workspace, className }: { workspace: Workspace; className?: string }) {
  const { t } = useTranslation();
  const Icon = workspace === "sitter" ? DogWalker : Suitcase;
  const label = t(workspace === "sitter" ? "space.sitter" : "space.owner");
  return (
    <span
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card/70 pe-2.5 ps-2 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" strokeWidth={2} />
      <span className="sr-only">{t("space.current", { space: label })}</span>
      <span aria-hidden="true">{label}</span>
    </span>
  );
}
