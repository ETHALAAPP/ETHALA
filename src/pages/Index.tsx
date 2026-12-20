import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Megaphone, Plus, Search } from "lucide-react";

import OwnerExplore from "@/components/explore/OwnerExplore";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { ageText, categoryText } from "@/components/request/pet-facts";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { HOME_VIEWS, WELCOME_PATH, hasSession, homeViewFrom, workspaceHome, type HomeView } from "@/data/navigation";
import { kindLabel, needsAnswered, type Pet } from "@/data/pets";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";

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
 *                           animal » saves and comes back here.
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
  const [params, setParams] = useSearchParams();
  const view = homeViewFrom(params);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (state.activeWorkspace === "sitter" && state.sitter) {
    return <Navigate to={workspaceHome(state, "sitter")} replace />;
  }

  const setView = (next: HomeView) =>
    setParams(next === "explore" ? { view: "explore" } : {}, { replace: true, preventScrollReset: true });

  return (
    <div className="container pb-10 md:pb-16 [--explore-top:calc(var(--header-height)+4.75rem)] md:[--explore-top:9.625rem]">
      <Helmet>
        <title>
          {t("common.appName")} — {t("nav.home")}
        </title>
        <meta name="description" content={t("entry.subtitle")} />
      </Helmet>
      {/* Explorer: from 1024px the list and the map share the container's width. */}
      <div className={cn("mx-auto max-w-[1080px]", view === "explore" && "lg:max-w-none")}>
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
        <SegmentPanel idPrefix="home" activeKey={view} className={view === "animals" ? "mt-4 md:mt-2" : undefined}>
          {view === "animals" ? <MyAnimals pets={state.pets} /> : <OwnerExplore baseParams={{ view: "explore" }} />}
        </SegmentPanel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Mes animaux */

function careStart(pet: Pet, intent: "search" | "publish"): string {
  const q = `?pet=${encodeURIComponent(pet.id)}&intent=${intent}`;
  return needsAnswered(pet) ? `/owner/need/location${q}` : `/owner/need/needs${q}`;
}

function MyAnimals({ pets }: { pets: Pet[] }) {
  const { t } = useTranslation();
  const locale = useAppLocale();

  if (pets.length === 0) {
    return (
      <div className="surface flex flex-col items-center gap-4 p-6 text-center md:p-10">
        <div className="grid grid-cols-3 gap-2" aria-hidden="true">
          {(["dog", "cat", "bird"] as const).map((s) => (
            <AnimalPortrait key={s} species={s} className="size-16 rounded-xl" sizes="64px" eager />
          ))}
        </div>
        <div>
          <h2 className="text-title font-semibold text-foreground">{t("home.animals.emptyTitle")}</h2>
          <p className="mx-auto mt-1 max-w-[42ch] text-sm text-muted-foreground">{t("home.animals.emptyBody")}</p>
        </div>
        <Button asChild size="lg">
          <Link to="/owner/need/pet?then=pets">
            <Plus aria-hidden="true" />
            {t("home.animals.add")}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <ul role="list" className="grid gap-3 md:grid-cols-2">
        {pets.map((pet) => {
          const kind = kindLabel(pet, locale);
          const age = ageText(pet, t);
          const missing = [!pet.ageInfo && !pet.age.trim(), !needsAnswered(pet), !pet.photoUrl].filter(Boolean).length;
          return (
            <li key={pet.id} className="surface flex flex-col p-3">
              <Link
                to={`/owner/pets/${encodeURIComponent(pet.id)}`}
                className="flex items-center gap-3.5 rounded-lg p-1.5 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {pet.photoUrl ? (
                  <img src={pet.photoUrl} alt="" className="size-[4.5rem] shrink-0 rounded-xl object-cover" />
                ) : (
                  <AnimalPortrait species={pet.species} className="size-[4.5rem] shrink-0 rounded-xl" sizes="72px" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-name font-semibold text-foreground">
                    <bdi>{pet.name}</bdi>
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {[categoryText(pet, t), kind, age].filter(Boolean).join(" · ")}
                  </span>
                  <span className={cn("mt-1 block text-sm", missing ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {missing ? t("home.animals.toComplete", { count: missing }) : t("home.animals.seeInfo")}
                  </span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              {/* Side by side only when both labels fit the CARD (a viewport
                  breakpoint cut them in a two-column grid at 768px); else
                  each takes the row. */}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-border pt-3">
                <Button asChild variant="default" className="min-w-0 grow px-3">
                  <Link to={careStart(pet, "search")}>
                    <Search aria-hidden="true" />
                    <span className="truncate">{t("home.animals.find")}</span>
                  </Link>
                </Button>
                <Button asChild variant="surface" className="min-w-0 grow px-3">
                  <Link to={careStart(pet, "publish")}>
                    <Megaphone aria-hidden="true" />
                    <span className="truncate">{t("home.animals.publish")}</span>
                  </Link>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Button asChild variant="surface" size="lg" className="mt-4 w-full sm:w-auto">
        <Link to="/owner/need/pet?then=pets">
          <Plus aria-hidden="true" />
          {t("home.animals.add")}
        </Link>
      </Button>
    </>
  );
}
