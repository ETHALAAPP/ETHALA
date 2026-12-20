import { ArrowRight, MessageCircle } from "lucide-react";
import { CARE_ICON } from "@/components/icons/domain-icons";
import { useTranslation } from "react-i18next";
import { Link, type To } from "react-router-dom";

import { AnimalPortrait } from "@/components/illustrations/animals";
import { Button } from "@/components/ui/button";
import type { SearchCriteria } from "@/data/criteria";
import { CARE_UNIT_KEY, type CareType } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/utils/dates";
import { formatDZD } from "@/utils/format";

/**
 * « Votre demande » — the profile's action panel at ≥ 1024 px (ETHALA 1.5,
 * OWN-011/012). It replaces the pinned bar there: the request context the
 * owner brought from the search, the rate of the service they chose, and the
 * one teal action.
 *
 * D12: no single price until a service is chosen. With no service in the
 * address, or one this sitter does not offer, the rate row gives way to a line
 * saying the service is chosen at the next step — the request offers only this
 * sitter's services (`RequestWhen`). The page's services section lists every
 * rate with its unit meanwhile.
 *
 * D13: the action reads « Demander une garde »: nothing is sent from here.
 */
export default function RequestPanel({
  criteria,
  animalLabel,
  zoneLabel,
  rate,
  editTo,
  requestTo,
  askTo,
  askLabel,
  ownProfileTo,
  className,
}: {
  criteria: SearchCriteria;
  /** The animal: the owner's pet name when it is verifiably this search's
      animal, else the brief's title (« Chien », a breed). */
  animalLabel: string | null;
  zoneLabel: string;
  /** Only when a service is chosen AND offered (D12). */
  rate: { amount: number; careType: CareType } | null;
  /** Back to the same results with the brief editor open; null without a search. */
  editTo: To | null;
  requestTo: To;
  askTo: To;
  askLabel: string;
  /** The sitter's own profile: an edit link instead of a request. */
  ownProfileTo?: To | null;
  className?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const care = criteria.care;
  const CareIcon = CARE_ICON[care ?? "boarding"];

  return (
    <aside aria-labelledby="request-panel-title" className={cn("rounded-[1.75rem] bg-card p-6 shadow-raised", className)}>
      <h2 id="request-panel-title" className="text-title font-semibold text-foreground">
        {t("request.review.title")}
      </h2>
      <dl className="mt-3 text-ui">
        {animalLabel && (
          <Row label={t("request.summary.pet")}>
            {criteria.species && <AnimalPortrait species={criteria.species} sizes="28px" className="size-7 shrink-0 rounded-full" />}
            <bdi className="min-w-0 truncate">{animalLabel}</bdi>
          </Row>
        )}
        <Row label={
          <span className="inline-flex items-center gap-2">
            <CareIcon aria-hidden="true" className="size-4" />
            {t("request.summary.care")}
          </span>
        }>
          {care && rate ? t(`care.${care}`) : <span className="font-normal text-muted-foreground">{t("profile.panel.serviceToChoose")}</span>}
        </Row>
        {criteria.dates && <Row label={t("request.summary.dates")}>{formatDateRange(criteria.dates, lng)}</Row>}
        {zoneLabel && (
          <Row label={t("request.summary.ownerZone")}>
            <bdi className="min-w-0 truncate">{zoneLabel}</bdi>
          </Row>
        )}
        {rate && (
          <Row label={t("request.summary.rate")}>
            <span className="text-price font-semibold tabular-nums" data-panel-rate={rate.amount}>
              {formatDZD(rate.amount, lng)}
            </span>
            <span className="whitespace-nowrap text-sm font-normal text-muted-foreground">{t(CARE_UNIT_KEY[rate.careType])}</span>
          </Row>
        )}
      </dl>
      {editTo && (
        <Link
          to={editTo}
          state={{ editBrief: true }}
          className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t("search.context.editLabel")}
        </Link>
      )}
      <div className="mt-4 grid gap-2">
        {ownProfileTo ? (
          <Button asChild size="lg" variant="outline" className="w-full">
            <Link to={ownProfileTo}>{t("sitterFlow.preview.edit")}</Link>
          </Button>
        ) : (
          <>
            <Button asChild size="lg" className="w-full">
              <Link to={requestTo}>
                {t("profile.cta")}
                <ArrowRight className="rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="w-full">
              <Link to={askTo} aria-label={askLabel}>
                <MessageCircle aria-hidden="true" />
                {t("messages.ask")}
              </Link>
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border py-2">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center justify-end gap-2 text-end font-medium text-foreground">{children}</dd>
    </div>
  );
}
