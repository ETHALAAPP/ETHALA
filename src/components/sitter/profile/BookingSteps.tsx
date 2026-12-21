import type { CSSProperties } from "react";
import { LockKeyhole } from "lucide-react";
import { useTranslation } from "react-i18next";
import ExpandingButton from "@/components/shared/ExpandingButton";
import { Knot, type KnotState } from "@/components/shared/Rail";
import type { ProfileBooking } from "@/hooks/use-profile-booking";

export default function BookingSteps({ booking }: { booking: ProfileBooking }) {
  const { t } = useTranslation();
  const { current, accessible, go } = booking;
  const labels = [t("request.steps.when"), t("request.steps.pet"), t("request.steps.send")];
  return (
    <nav aria-label={t("request.steps.label")} aria-hidden={!booking.open} className="booking-steps">
      <ol style={{ "--steps-done": current / 2 } as CSSProperties}>
        {([0, 1, 2] as const).map(i => {
          const locked = i > accessible;
          const state: KnotState = i === current ? "current" : i < current ? "done" : "upcoming";
          const hint = locked ? t(booking.blockedReason) : t(`request.steps.${state}`);
          return (
            <li key={i} data-rail-step={state}>
              <ExpandingButton
                tabIndex={booking.open ? 0 : -1}
                mouseOnly
                label={labels[i]} aria-label={labels[i] + " · " + hint}
                icon={<>
                  <Knot state={state} className="mt-0 size-5" />
                  {locked && <LockKeyhole className="absolute bottom-1 end-1 size-3 rounded-sm bg-card" />}
                </>}
                aria-current={i === current ? "step" : undefined}
                aria-disabled={locked || undefined}
                onClick={() => go(i)}
                className="booking-knot focus-visible:outline-ring"
              />
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
