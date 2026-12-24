import { useTranslation } from "react-i18next";

import { DogWalker, PawOutline } from "@/components/icons/ethala-icons";
import type { Workspace } from "@/data/workspace";
import { cn } from "@/lib/utils";

/**
 * Which space the person is working in (ETHALA 1.0): a pictogram, and its
 * word. Quiet by design — a label, not a control; the switch lives in Compte.
 *
 * Navigation 2026: the pictogram alone, the word revealing on hover with the
 * Back button's own motion (`.expanding-button`, Hover Label Reveal). Where
 * nothing hovers — a phone — the word stays shown. The full name is always
 * read out, so the theme colour and the pictogram are never the only signal.
 */
export default function SpaceBadge({ workspace, className }: { workspace: Workspace; className?: string }) {
  const { t } = useTranslation();
  const Icon = workspace === "sitter" ? DogWalker : PawOutline;
  const label = t(workspace === "sitter" ? "space.sitter" : "space.owner");
  return (
    <span
      className={cn(
        "expanding-button relative h-9 max-w-full shrink-0 rounded-full border border-border bg-card/70 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      <span className="grid size-[2.125rem] place-items-center" aria-hidden="true">
        <Icon className="size-4 shrink-0" strokeWidth={2} />
      </span>
      <span className="overflow-hidden" aria-hidden="true">
        <span className="block whitespace-nowrap pe-3">{label}</span>
      </span>
      <span className="sr-only">{t("space.current", { space: label })}</span>
    </span>
  );
}
