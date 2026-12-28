import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import OwnerExplore from "@/components/explore/OwnerExplore";
import { PageHead } from "@/components/layout/deck/pane";
import BackButton from "@/components/shared/BackButton";
import { activeCriteriaCount, parseCriteria } from "@/data/criteria";

/**
 * The results of a need (`/search`) — a screen under Accueil, reached from
 * the need flow, a profile's « Modifier » or a shared link.
 *
 * Since ETHALA 1.0 it is the shared explorer (`components/explore`): the same
 * place chip, « Filtres » sheet, count and List/Map views as Accueil's
 * « Explorer », on the same URL contract (`data/criteria.ts`). What differs is
 * only that the criteria are mirrored into the owner's need, so a request
 * later quotes what they last asked for. Sitters, matching and the URL
 * contract all live in `src/data`; this screen holds no rule of its own.
 */
export default function Search() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const hasCriteria = activeCriteriaCount(parseCriteria(params)) > 0;

  /* « Modifier » on a profile's brief arrives with `editBrief`: the filters
     open once, and the flag is consumed so Back and reload do not reopen
     them. Read before the first render so the sheet opens with the page. */
  const [startWithFilters] = useState(() => Boolean((location.state as { editBrief?: boolean } | null)?.editBrief));
  useEffect(() => {
    if (startWithFilters) navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <PageHead>
        <title>
          {t("common.appName")} — {t("nav.search")}
        </title>
        <meta name="description" content={t("search.demo.body")} />
      </PageHead>

      {/* Back returns to the step or the home it came from, and to Accueil
          from a shared link. */}
      <BackButton fallback="/" />

      <div className="container [--explore-top:var(--header-height)] pt-1 md:pb-2 md:pt-3">
        {/* From 1024px the list and the map share the container's width. */}
        <div className="mx-auto max-w-[1120px] lg:max-w-none">
          <OwnerExplore
            context="search"
            syncNeed
            startWithFilters={startWithFilters}
            heading={
              <h1 className="mb-2 text-h2 font-semibold text-foreground md:text-h1">
                {hasCriteria ? t("search.results.title") : t("search.results.titleAll")}
              </h1>
            }
          />
        </div>
      </div>
    </div>
  );
}
