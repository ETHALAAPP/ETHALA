import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMatch } from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";

/** Match the space occupied by the real screen. Render no fabricated data
 * and never delay a ready screen just to show its placeholder. */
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
      <Skeleton className="h-16 rounded-xl" />
      <Skeleton className="h-16 rounded-xl" />
    </div>
  );
  return profile ? (
    <div className="container pt-2 md:pt-6">
      <div className="booking-layout">
        <div className="-mx-4 min-h-dvh space-y-8 rounded-[2rem] bg-card px-5 pt-7 shadow-raised sm:mx-0 md:px-10 md:pt-10">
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
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-14 w-full rounded-full sm:w-48" />
        </div>
      </div>
    </div>
  );
}

export default function RouteLoading() {
  const { t } = useTranslation();
  const profile = useMatch("/sitters/:id");
  const when = useMatch("/owner/request/:id/when");
  const review = useMatch("/owner/request/:id");
  const booking = !!(profile || when || review);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div aria-busy="true" data-route-loading="" data-loading-shape={booking || undefined}
      className={booking ? "min-h-dvh" : "container flex min-h-[50dvh] items-center justify-center py-10"}>
      <p role="status" aria-live="polite" className={booking ? "sr-only" : "text-sm text-muted-foreground"}>
        {visible ? t("common.loading") : null}
      </p>
      {booking && visible && (
        <div aria-hidden="true" className="animate-fade-in">
          <BookingSkeleton profile={!!profile} />
        </div>
      )}
    </div>
  );
}
