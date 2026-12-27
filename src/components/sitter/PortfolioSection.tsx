import { useTranslation } from "react-i18next";
import { Hand, UtensilsCrossed } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Puzzlepiece, WrenchAndScrewdriver } from "@/components/icons/symbols";
import { CARE_ICON } from "@/components/icons/domain-icons";
import { SPECIES_ICON } from "@/components/shared/species";
import type { PortfolioActivity, PortfolioItem } from "@/data/portfolio";
import { localized } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { formatDate } from "@/utils/dates";
import { arriving } from "@/lib/seen-images";

const ACTIVITY_ICON: Record<PortfolioActivity, LucideIcon> = {
  walk: CARE_ICON.walk,
  enrichment: Puzzlepiece,
  homeStay: CARE_ICON.boarding,
  feeding: UtensilsCrossed,
  play: Hand,
  careSetup: WrenchAndScrewdriver,
};

/**
 * The care portfolio (§47).
 *
 * Practical evidence of how this person actually looks after animals: what a
 * stay involves, how a room is set up, what a walk looks like. Not a social
 * feed — there is no follower count, no like, no comment and no ranking here,
 * because none of those fields exist in the model (§49).
 *
 * WHY THERE ARE NO PHOTOGRAPHS. The portfolio is a photographic feature and
 * ETHALA has no consented photography. Filling it with stock images would be
 * worse here than anywhere else in the product, because the whole point of the
 * section is to be evidence — and fabricated evidence is not weaker evidence,
 * it is the opposite. So each entry shows everything a real one carries except
 * the image, and the note says which part is missing. When consented images
 * exist they populate `imageUrl` and nothing else changes.
 *
 * Only `public` items reach this component: `publicItemsFor` filters on the
 * consent state, so a photo whose owner was never asked cannot be rendered by
 * a screen that forgot to check.
 */
export default function PortfolioSection({
  items,
  isDemoFixture,
  headingLevel = "h2",
}: {
  items: PortfolioItem[];
  isDemoFixture: boolean;
  /** The level of the profile's other sections, so the outline never jumps
      back up inside the sitter's preview (where the name is an h2). */
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const SectionHeading = headingLevel;
  const { t } = useTranslation();
  const locale = useAppLocale();

  /* Absent rather than empty. A sitter who has not built a portfolio has not
     failed at anything, and an empty grid would read as a broken section. */
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="sitter-portfolio" className="py-7 md:py-8">
      <SectionHeading id="sitter-portfolio" className="text-title font-semibold text-foreground">
        {t("portfolio.title")}
      </SectionHeading>
      {!isDemoFixture && <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{t("portfolio.intro")}</p>}

      <ul role="list" className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const Activity = ACTIVITY_ICON[item.activity];
          const SpeciesIcon = SPECIES_ICON[item.species];
          return (
            <li key={item.id} className="flex gap-3 py-2">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"
              >
                <Activity className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-foreground">
                  {t(`portfolio.activity.${item.activity}`)}
                  <span className="inline-flex items-center gap-1 font-normal text-muted-foreground">
                    <SpeciesIcon className="size-3.5" aria-hidden="true" />
                    {t(`species.${item.species}`)}
                  </span>
                </p>
                {item.imageUrl && <img {...arriving(item.imageUrl, true)} src={item.imageUrl} alt={localized(item.caption, locale)}
                  className="my-2 aspect-[4/3] w-full rounded-lg object-cover" />}
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground"><bdi>{localized(item.caption, locale)}</bdi></p>
                <p className="mt-1 text-caption text-muted-foreground">{formatDate(item.createdAt, locale)}</p>
              </div>
            </li>
          );
        })}
      </ul>

    </section>
  );
}
