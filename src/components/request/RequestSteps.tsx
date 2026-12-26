import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { usePlaceLabel } from "@/components/explore/explore-format";
import { Rail, type KnotState } from "@/components/shared/Rail";
import { ACTION_LINK } from "@/components/shared/link-styles";
import type { CareType, DateRange, SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { formatDateRange } from "@/utils/dates";
import { initialsOf } from "@/utils/format";

/**
 * The request's steps, beside the stage at ≥ 1024 px (ETHALA 1.5, UX
 * architecture: « render the prototype's steps list as the summary with edit
 * links, not four new routes »).
 *
 * The app's request has two screens — service and dates (`/when`), then the
 * summary where the animal is chosen and the request sent — so the steps are
 * those three moments, drawn with the same rail as the request's tracking
 * once it is sent: one journey, one grammar. Each step says its state in
 * words; the knot is never the only cue. Below 1024 px the brief capsule
 * carries the same context on one line.
 */
export default function RequestSteps({
  sitter,
  stage,
  careType,
  dates,
  petName,
  whenTo,
}: {
  sitter: SitterProfile;
  stage: "when" | "review";
  careType: CareType | null;
  dates: DateRange | null;
  /** The animal chosen on the summary, if any. */
  petName: string | null;
  /** The service-and-dates step, for its « Modifier » link. */
  whenTo: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const place = usePlaceLabel()(sitter);

  const whenState: KnotState = stage === "when" ? "current" : "done";
  const petState: KnotState = stage === "when" ? "upcoming" : petName ? "done" : "current";
  const sendState: KnotState = stage === "review" && petName ? "current" : "upcoming";
  const stateText = (s: KnotState) => t(`request.steps.${s === "locked" ? "upcoming" : s}`);

  return (
    <nav aria-label={t("request.steps.label")}>
      <div className="flex items-center gap-3 px-1">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-base font-semibold text-primary">
          {initialsOf(sitter.publicName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-name font-semibold text-foreground">
            <bdi>{sitter.publicName}</bdi>
          </p>
          <p className="truncate text-sm text-muted-foreground">{place}</p>
        </div>
      </div>
      <Rail
        className="mt-5"
        steps={[
          {
            key: "when",
            state: whenState,
            label: t("request.steps.when"),
            stateText: stateText(whenState),
            hint:
              stage === "review" && careType && dates ? (
                <>
                  <p>
                    {t(`care.${careType}`)} · {formatDateRange(dates, lng)}
                  </p>
                  <Link to={whenTo} state={{ stepMotion: "retreat" }} replace aria-label={t("request.review.changeWhen")} className={ACTION_LINK}>
                    {t("search.context.edit")}
                  </Link>
                </>
              ) : null,
          },
          {
            key: "pet",
            state: petState,
            label: t("request.steps.pet"),
            stateText: stateText(petState),
            hint: stage === "review" ? <bdi>{petName ?? t("request.steps.toChoose")}</bdi> : null,
          },
          { key: "send", state: sendState, label: t("request.steps.send"), stateText: stateText(sendState) },
        ]}
      />
    </nav>
  );
}
