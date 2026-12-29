import { useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import BackButton from "@/components/shared/BackButton";
import { BackSlotContext } from "@/components/shared/top-bar";
import { Skeleton } from "@/components/ui/skeleton";

/* One placeholder per family of screens, each on the grid of the screen it
   stands for (A04). They render no fabricated data and never delay a ready
   screen: they appear only when its code is still on its way after 300 ms. */
function BookingSkeleton({ profile }: { profile: boolean }) {
  const identity = (
    <div className="flex items-center gap-4">
      <Skeleton className={profile ? "aspect-square w-[48%] max-w-[168px] rounded-full" : "size-12 rounded-full"} />
      <div className="min-w-0 flex-1 space-y-3">
        <Skeleton className="h-6 w-3/4 max-w-40" />
        <Skeleton className="h-4 w-1/2 max-w-28" />
      </div>
    </div>
  );
  const rows = (
    <div className="space-y-4">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-16 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
    </div>
  );
  return profile ? (
    <div className="container pt-1 md:pt-3">
      <div className="booking-layout">
        <div className="-mx-4 min-h-dvh space-y-8 rounded-[2rem] bg-card px-5 pt-11 shadow-raised sm:mx-0 sm:pt-7 md:px-10 md:pt-10">
          {identity}
          <Skeleton className="h-5 w-5/6" />
          <div className="space-y-4 border-t border-border pt-8">
            <Skeleton className="h-5 w-44" />
            {[0, 1].map(i => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-12 w-44 rounded-full" />
              </div>
            ))}
          </div>
          <div className="space-y-4 border-t border-border pt-8">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="size-20 rounded-3xl" />
          </div>
        </div>
        <div className="hidden space-y-6 rounded-[1.75rem] bg-card p-6 shadow-raised lg:block">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-10" />
          <Skeleton className="h-14 rounded-full" />
        </div>
      </div>
    </div>
  ) : (
    <div className="container min-h-dvh pt-16 md:pt-24">
      <div className="mx-auto max-w-[560px] lg:grid lg:max-w-[1040px] lg:grid-cols-[17rem_minmax(0,40rem)] lg:justify-between lg:gap-x-12">
        <div className="hidden space-y-6 lg:block">{identity}{rows}</div>
        <div className="space-y-9">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-5 w-5/6" />
          {rows}
          <Skeleton className="h-12 rounded-2xl" />
          <Skeleton className="h-12 rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-full sm:w-48" />
        </div>
      </div>
    </div>
  );
}

const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const Tabs = () => <Skeleton className="mx-auto h-[3.25rem] max-w-[22rem] rounded-full bg-card shadow-pill" />;
const Round = ({ className = "size-11" }) => <Skeleton className={`shrink-0 rounded-full ${className}`} />;

/** Accueil, in both spaces: the criteria, then the front card of the stack. */
function ExploreSkeleton({ tabs }: { tabs: boolean }) {
  return (
    <div className="container pt-2 md:pt-6">
      {tabs && <Tabs />}
      <div className={`lg:grid lg:grid-cols-12 lg:gap-x-8 ${tabs ? "mt-4 md:mt-6" : ""}`}>
        <div className="lg:col-span-5">
          <div className="flex gap-2">
            <Skeleton className="h-11 flex-1 rounded-full bg-card" />
            <Skeleton className="h-11 w-24 rounded-full bg-card" />
          </div>
          <Skeleton className="mt-6 h-4 w-28" />
          <div className="mt-10 space-y-5 rounded-3xl p-5 shadow-raised">
            <div className="flex items-center gap-4">
              <Round className="size-32" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-6 w-3/4 max-w-40" />
                <Skeleton className="h-4 w-1/2 max-w-28" />
              </div>
            </div>
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="ms-auto h-11 w-32 rounded-full" />
          </div>
        </div>
        <Skeleton className="col-span-7 hidden h-[calc(100dvh-12rem)] rounded-3xl lg:block" />
      </div>
    </div>
  );
}

/** Demandes, Messages, Compte, Paramètres: a title or a views bar, then rows. */
function RowsSkeleton({ tabs }: { tabs: boolean }) {
  return (
    <div className="container pt-2 md:pt-6">
      {tabs && <Tabs />}
      <div className={`mx-auto max-w-3xl space-y-6 ${tabs ? "mt-6" : "pt-2"}`}>
        <Skeleton className="h-7 w-44" />
        {times(2).map(group => (
          <div key={group} className="divide-y divide-border rounded-2xl bg-card shadow-card">
            {times(3).map(row => (
              <div key={row} className="flex items-center gap-4 p-4">
                <Round />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3.5 w-3/5" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A step of a journey: back and progress, one question, its answers, one action. */
function StepSkeleton() {
  return (
    <div className="container min-h-dvh pt-4">
      <div className="flex items-center gap-4"><Round /><Skeleton className="h-1.5 flex-1 rounded-full" /></div>
      <div className="mx-auto max-w-xl space-y-5 pt-10">
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        {times(3).map(row => <Skeleton key={row} className="h-14 rounded-2xl bg-card" />)}
        <Skeleton className="h-[3.25rem] rounded-full" />
      </div>
    </div>
  );
}

function shapeOf(pathname: string) {
  if (/^\/sitters\/[^/]+\/?$/.test(pathname)) return <BookingSkeleton profile />;
  if (/^\/owner\/request\/[^/]+(\/when)?\/?$/.test(pathname)) return <BookingSkeleton profile={false} />;
  if (/^\/(search\/?)?$/.test(pathname)) return <ExploreSkeleton tabs />;
  if (/^\/sitter\/feed/.test(pathname)) return <ExploreSkeleton tabs={false} />;
  if (/^\/(owner\/requests|sitter\/requests|messages)\/?$/.test(pathname)) return <RowsSkeleton tabs />;
  if (/^\/(welcome|start|login|register|auth|admin)/.test(pathname)) return null;
  if (/^\/(owner\/(need|pets\/)|sitter\/(start|join|apply|profile\/|trust))/.test(pathname)) return <StepSkeleton />;
  return <RowsSkeleton tabs={/^\/account/.test(pathname)} />;
}

/** The browsable screens behind a tab: their Back control is in the header
    from the first frame, so the brand beside it does not move on arrival. */
const SECONDARY = /^\/(search|sitters\/[^/]+|owner\/(requests|posts)\/[^/]+|sitter\/(profile|posts\/[^/]+)|settings(\/[^/]+)?|policies|help|contact|services|about|how-it-works|terms|privacy|legal)\/?$/;

export default function RouteLoading() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const shape = shapeOf(pathname);
  const backSlot = useContext(BackSlotContext);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div aria-busy="true" data-route-loading="" data-loading-shape={!!shape || undefined}
      className={shape ? "min-h-dvh" : "container flex min-h-[50dvh] items-center justify-center py-10"}>
      <p role="status" aria-live="polite" className={shape ? "sr-only" : "text-sm text-muted-foreground"}>
        {visible ? t("common.loading") : null}
      </p>
      {backSlot && SECONDARY.test(pathname) && <BackButton fallback="/" />}
      {shape && visible && <div aria-hidden="true" className="animate-fade-in">{shape}</div>}
    </div>
  );
}
