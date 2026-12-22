import { CalendarDays, CircleCheck, CircleHelp, CircleSlash, FileText, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import RequestCardLink from "@/components/requests/RequestCardLink";

import { CARE_ICON } from "@/components/icons/domain-icons";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { ageText, categoryText } from "@/components/request/pet-facts";
import { useNeedsText } from "./post-status";
import { placeName } from "@/data/algeria";
import type { Compatibility } from "@/data/compatibility";
import { sharedPoint } from "@/data/location";
import { kindLabel } from "@/data/pets";
import type { CarePost } from "@/data/publications";
import { localized } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/utils/dates";
import { isolate } from "@/utils/format";

/* ---------------------------------------------------------------------------
   PUBLISHED REQUESTS ON SCREEN (ETHALA 1.7, cards 1.0) — the pieces the sitter feed, the
   owner's Demandes and the details share, so a post reads the same wherever
   it appears.
   ------------------------------------------------------------------------ */

/** One published request as a card (ETHALA 1.0 §6.3): the animal's picture,
    who it is (name, category, breed or species, age when known), then one
    pictogram per fact — the service, the dates, the approximate area — a
    preview of the needs, and what fits. The whole card is the link: one tab
    stop, no second button saying the same thing. */
export function PostCard({
  post,
  to,
  compat,
  className,
  footer,
}: {
  post: CarePost;
  to: string;
  compat?: Compatibility | null;
  className?: string;
  footer?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const kind = kindLabel(post.pet, locale);
  const age = ageText(post.pet, t);
  const needs = useNeedsText(post);
  const CareIcon = CARE_ICON[post.careType];
  const area = placeName({ wilayaCode: post.wilayaCode, communeCode: post.communeCode }, locale);
  const given = sharedPoint(post);

  return (
    <li className={cn("list-none", className)}>
      <RequestCardLink
        card={`feed-${post.id}`}
        to={to}
        className="surface surface-press flex h-full flex-col gap-3 p-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-background"
      >
        <div className="flex items-start gap-3.5">
          <AnimalPicture species={post.pet.species} photoUrl={post.pet.photoUrl} petId={post.petId} className="size-20 shrink-0 rounded-[16%]" sizes="80px" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-name font-semibold text-foreground">
              <bdi>{post.pet.name}</bdi>
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {categoryText(post.pet, t)}
              {kind ? ` · ${kind}` : ""}
              {age ? ` · ${age}` : ""}
            </p>
            {post.isDemoFixture && <p className="mt-1 text-caption font-medium text-muted-foreground">{t("posts.example")}</p>}
          </div>
        </div>

        {/* Plain lines, not a list: inside a link a list is announced as
            one more structure to walk through for three short facts. */}
        <div className="space-y-1.5 text-sm text-foreground">
          <p className="flex items-start gap-2">
            <CareIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 font-medium">{t(`care.${post.careType}`)}</span>
          </p>
          <p className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0">{formatDateRange(post.dates, locale)}</span>
          </p>
          {area && (
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 break-words">{isolate(area)}{given ? ` · ${t(`locationPicker.precision.${given.precision}`)}` : ""}</span>
            </p>
          )}
        </div>

        {needs.kind === "text" && (
          /* The padding sits outside the clamp, or the clamped third line
             shows through it. */
          <div className="rounded-xl bg-muted/60 px-3 py-2">
            <p className="line-clamp-2 text-sm text-foreground">
              <span className="font-medium">{t("needs.labelInline")} </span>
              {needs.text}
            </p>
          </div>
        )}
        {(compat || footer) && (
          <div className="mt-auto">
            {compat && <CompatLine compat={compat} />}
            {footer}
          </div>
        )}
      </RequestCardLink>
    </li>
  );
}

/** Compatibility in words, with an icon — for the sitter's feed (« vos
    critères ») and for an owner's view of a sitter. Never a percentage. */
export function CompatLine({
  compat,
  className,
  perspective = "sitter",
}: {
  compat: Compatibility;
  className?: string;
  perspective?: "sitter" | "owner";
}) {
  const { t } = useTranslation();
  const key =
    compat.level === "confirmed"
      ? `compat.${perspective}.confirmed`
      : compat.level === "unknown"
        ? `compat.${perspective}.unknown.${compat.reason}`
        : `compat.${perspective}.incompatible.${compat.reason}`;
  const Icon = compat.level === "confirmed" ? CircleCheck : compat.level === "unknown" ? CircleHelp : CircleSlash;
  return (
    <p
      className={cn(
        "flex items-start gap-1.5 text-sm",
        compat.level === "confirmed" ? "text-success" : compat.level === "unknown" ? "text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{t(key)}</span>
    </p>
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
