import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Flag } from "lucide-react";

import RatingStar from "@/components/shared/RatingStar";
import { Button } from "@/components/ui/button";
import { RATINGS, summarise, type Rating, type Review } from "@/data/reviews";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/dates";

/** Shown before "show all". Enough to judge the tone; short enough that the
    section does not become the page. */
const VISIBLE = 3;

/**
 * What other people said, and what ETHALA can say when nobody has.
 *
 * The cold start is the important half (§46). A sitter with no reviews shows
 * "New on ETHALA" and their declared evidence — never `0.0`, never an empty
 * five-star row, and never a hidden section, because a missing section reads
 * as a page that failed to load rather than a sitter nobody has used yet.
 * `summarise` returns `null` for an empty list precisely so this cannot be got
 * wrong by accident.
 *
 * Deliberately not a Google Maps clone (§44). The useful parts are kept — a
 * summary, a distribution, dated entries and a way to see the rest — and the
 * decorative parts are not. Since ETHALA 1.2 sitters do not reply publicly.
 */
export default function ReviewSection({
  reviews,
  sitterName,
  headingLevel = "h2",
  onReport,
}: {
  reviews: Review[];
  /** Report a review as abusive (ETHALA 1.2). Absent where nobody may. */
  onReport?: (reviewId: string, reason:string) => void;
  sitterName: string;
  /** Same rule as the portfolio: one level below the sitter's name. */
  headingLevel?: "h2" | "h3";
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const SectionHeading = headingLevel;
  const [reporting,report]=useState("");
  const [reason,write]=useState("");
  const [expanded, setExpanded] = useState(false);

  const summary = summarise(reviews);
  const shown = expanded ? reviews : reviews.slice(0, VISIBLE);

  return (
    <section aria-labelledby="sitter-reviews" className="py-7 md:py-8">
      <SectionHeading id="sitter-reviews" className="text-title font-semibold text-foreground">
        {t("booking.reviews")}
      </SectionHeading>

      {!summary ? (
        /* THE COLD START. Stated as a fact about time, not a verdict about the
           person, and paired with what a reader can use instead. */
        <div className="mt-3">
          <p className="text-base font-medium text-foreground">{t("reviews.none.title")}</p>
          <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">
            {t("reviews.none.body", { name: sitterName })}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="flex items-baseline gap-2">
              {/* The glyphs round; the announced value does not. Rounding 4.7
                  to five filled stars is a fair visual summary, but telling a
                  screen-reader user "5 out of 5" while the page shows 4.7 is
                  simply a different number. */}
              <Stars value={Math.round(summary.average) as Rating} announce={summary.average} />
              <span className="text-price font-semibold tabular-nums text-foreground">
                {summary.average.toLocaleString(locale, { minimumFractionDigits: 1 })}
              </span>
            </p>
            <p className="text-sm text-muted-foreground">{t("reviews.count", { count: summary.count })}</p>
          </div>

          {/* The shape of the opinion, not just its mean: four fives and a one
              is not a four, and a reader deciding about their animal deserves
              to see that rather than have it averaged away. */}
          <ul role="list" className="mt-4 max-w-[420px] space-y-1.5">
            {[...RATINGS].reverse().map((star) => {
              const n = summary.distribution[star];
              const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
              return (
                <li key={star} className="flex items-center gap-3 text-sm">
                  <span className="w-4 shrink-0 tabular-nums text-muted-foreground">{star}</span>
                  <span
                    aria-hidden="true"
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"
                  >
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-6 shrink-0 text-end tabular-nums text-muted-foreground">{n}</span>
                  <span className="sr-only">{t("reviews.distributionRow", { count: n, star })}</span>
                </li>
              );
            })}
          </ul>

          <ul role="list" className="mt-5 divide-y divide-border">
            {shown.map((review, index) => (
              <li key={review.id} className={index >= VISIBLE ? "animate-fade-in py-4" : "py-4"}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-medium text-foreground">
                    <bdi>{review.authorName}</bdi>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(review.createdAt, locale)}
                    {" · "}
                    {t(`care.${review.careType}`)}
                  </p>
                </div>
                <Stars value={review.rating} className="mt-1.5" />
                {review.commentHidden ? (
                  <p className="mt-2 text-sm italic text-muted-foreground">{t("reviews.commentHidden")}</p>
                ) : (
                  review.body && <p className="mt-2 max-w-[70ch] text-base leading-relaxed text-foreground">{review.body}</p>
                )}
                {onReport && !review.commentHidden && (
                  reporting===review.id ? <form className="mt-2 space-y-2" onSubmit={e=>{
                    e.preventDefault();
                    if(reason.trim()){onReport(review.id,reason.trim());report("");write("");}
                  }}>
                    <label className="block text-sm">{t("ops.reportReason")}
                      <textarea required maxLength={600} className="block w-full rounded-lg border border-border bg-card p-2" dir="auto" value={reason} onChange={e=>write(e.target.value)}/>
                    </label>
                    <Button type="submit" disabled={!reason.trim()}>{t("reviews.report")}</Button>
                    <Button type="button" variant="ghost" onClick={()=>report("")}>{t("common.cancel")}</Button>
                  </form> : <div className="flex flex-wrap items-center gap-2 text-sm">
                    {review.reported && <span>{t("reviews.reported")}</span>}
                    <button type="button" className="inline-flex min-h-11 items-center gap-2 font-medium text-primary" onClick={()=>{report(review.id);write("");}}>
                      <Flag className="size-4" aria-hidden="true"/>{t("reviews.report")}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {reviews.length > VISIBLE && !expanded && (
            <Button type="button" variant="outline" className="mt-4" onClick={() => setExpanded(true)}>
              {t("reviews.showAll", { count: reviews.length })}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

/** Rating as stars AND as text. Colour and shape alone never carry meaning
    (§12.2), and a screen reader should hear "4 out of 5", not five icons. */
function Stars({
  value,
  announce,
  className,
}: {
  value: Rating;
  /** What to say, when it differs from what is drawn. */
  announce?: number;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      {RATINGS.map((star) => (
        <RatingStar key={star} filled={star <= value} className="size-4" />
      ))}
      <span className="sr-only">{t("reviews.ratingLabel", { value: announce ?? value })}</span>
    </span>
  );
}
