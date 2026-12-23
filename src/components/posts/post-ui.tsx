import { CircleCheck, CircleHelp, CircleSlash, FileText } from "lucide-react";
import { useTranslation } from "react-i18next";

import { fitReasons, type Compatibility } from "@/data/compatibility";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   PUBLISHED REQUESTS ON SCREEN (ETHALA 1.7, cards 1.0) — the pieces the sitter feed, the
   owner's Demandes and the details share, so a post reads the same wherever
   it appears.
   ------------------------------------------------------------------------ */

/** Compatibility in words, with an icon — for the sitter's feed (« vos
    critères ») and for an owner's view of a sitter. Never a percentage. */
export function CompatLine({
  compat,
  className,
  perspective = "sitter",
  omit = [],
}: {
  compat: Compatibility;
  className?: string;
  perspective?: "sitter" | "owner";
  /** Reasons the same card already states elsewhere. */
  omit?: readonly string[];
}) {
  const { t } = useTranslation();
  const lines =
    compat.level === "confirmed"
      ? [`compat.${perspective}.confirmed`]
      : fitReasons(compat).filter((reason) => !omit.includes(reason)).map((reason) => `compat.${perspective}.${compat.level}.${reason}`);
  if (lines.length === 0) return null;
  const Icon = compat.level === "confirmed" ? CircleCheck : compat.level === "unknown" ? CircleHelp : CircleSlash;
  return (
    <div
      data-compat={compat.level}
      className={cn(
        "space-y-1.5 text-sm",
        compat.level === "confirmed" ? "text-success" : compat.level === "unknown" ? "text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      {lines.map((key) => (
        <p key={key} className="flex items-start gap-1.5">
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t(key)}</span>
        </p>
      ))}
    </div>
  );
}

/** « Demande publiée » vs « Demande directe » — the two must never be read
    as the same thing (§14.3). */
export function KindTag({ kind }: { kind: "post" | "direct" | "proposal" }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1 text-caption font-semibold text-muted-foreground">
      <FileText className="size-3.5" aria-hidden="true" />
      {t(`requestKind.${kind}`)}
    </span>
  );
}
