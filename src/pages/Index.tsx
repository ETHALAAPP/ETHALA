import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { bookingOrigin } from "@/data/booking-animal";
import { Plus } from "lucide-react";

import OwnerExplore from "@/components/explore/OwnerExplore";
import { AnimalPortrait } from "@/components/illustrations/animals";
import AnimalStack from "@/components/owner/AnimalStack";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { HOME_VIEWS, WELCOME_PATH, hasSession, homeViewFrom, workspaceHome, type HomeView } from "@/data/navigation";
import { type Pet } from "@/data/pets";
import { useScreenView } from "@/hooks/use-screen-view";
import { useDemo } from "@/state/demo/context";

/**
 * THE OWNER'S ACCUEIL (Nidz 1.7 §16) — two views of one tab, in the address:
 *
 *   Mes animaux             every animal the owner registered, each its own
 *                           card: tap the information to read, complete or
 *                           edit it; two actions start care FOR THAT ANIMAL —
 *                           « Trouver un pet-sitter » and « Publier une
 *                           demande » — reusing what is already known and
 *                           asking only what is missing (its needs if never
 *                           answered, then where and when). « Ajouter un
 *                           animal » opens the six-step creation panel alongside the list.
 *   Explorer les pet-sitters the sitters, without describing an animal
 *                           first: the shared explorer (ETHALA 1.0 — place,
 *                           « Filtres », count, List/Map), nearest first.
 *
 * `/` belongs to whichever space is active, so an account on the sitter side
 * is sent to where that side begins.
 */
export default function Index() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const [params] = useSearchParams();
  const showView = useScreenView();
  const view = homeViewFrom(params);
  const fromNeed = params.get("source") === "need";
  const origin = bookingOrigin(useLocation());

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!origin && state.activeWorkspace === "sitter" && state.sitter) {
    return <Navigate to={workspaceHome(state, "sitter")} replace />;
  }

  const setView = (next: HomeView) => (next === "explore" ? showView("explore", "?view=explore") : showView("", ""));

  return (
    <div className="container pb-10 md:pb-16 [--explore-top:calc(var(--header-height)+4.75rem)] md:[--explore-top:9.625rem]">
      <Helmet>
        <title>
          {t("common.appName")} — {t("nav.home")}
        </title>
        <meta name="description" content={t("entry.subtitle")} />
      </Helmet>
      {/* Explorer: from 1024px the list and the map share the container's width. */}
      <div className="mx-auto max-w-[1080px] lg:max-w-none">
        {/* ETHALA 1.0 §5.1: no greeting — the two views are the header. */}
        <h1 className="sr-only">{t("nav.home")}</h1>
        {/* Desktop: 10px inside the header + 14px above the tabs equals
            16px below them + the map's 8px inset. */}
        <div className="workspace-tabs">
          <Segmented
            stretch
            equal={false}
            idPrefix="home"
            label={t("nav.home")}
            value={view}
            onChange={setView}
            items={HOME_VIEWS.map((key) => ({ key, label: t(`home.views.${key}`) }))}
          />
        </div>
        <SegmentPanel idPrefix="home" activeKey={view}>
          {view === "animals" ? <MyAnimals pets={state.pets} /> : (
            <OwnerExplore context="owner" syncNeed={fromNeed} baseParams={fromNeed ? { view: "explore", source: "need" } : { view: "explore" }} />
          )}
        </SegmentPanel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Mes animaux */

function MyAnimals({ pets }: { pets: Pet[] }) {
  const { t } = useTranslation();

  return (
    <AnimalStack pets={pets}>
      <div className="col-span-full flex flex-col items-center gap-4 py-4 text-center">
        <div className="grid grid-cols-3 gap-2" aria-hidden="true">
          {(["dog", "cat", "bird"] as const).map((s) => (
            <AnimalPortrait key={s} species={s} className="size-16 rounded-[16%]" sizes="64px" eager />
          ))}
        </div>
        <div>
          <h2 className="text-title font-semibold text-foreground">{t("home.animals.emptyTitle")}</h2>
          <p className="mx-auto mt-1 max-w-[42ch] text-sm text-muted-foreground">{t("home.animals.emptyBody")}</p>
        </div>
        <Button asChild size="lg">
          <Link to="/?panel=add" preventScrollReset>
            <Plus aria-hidden="true" />
            {t("home.animals.add")}
          </Link>
        </Button>
      </div>
    </AnimalStack>
  );
}
