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
  return <VerticalStepper open={booking.open} steps={([0, 1, 2] as const).map(i => {
    const locked = i > accessible;
    const state: KnotState = i === current ? "current" : i < current ? "done" : "upcoming";
    const hint = locked ? t(booking.blockedReason) : t(`request.steps.${state}`);
    return { label: labels[i], state, hint, locked, select: () => go(i) };
  })} />;
}

export type VerticalStep = {
  label: string;
  state: KnotState;
  hint?: string;
  locked?: boolean;
  select: () => void;
};

/** `active` is the step on screen when it may differ from the real one (a
 *  request's tracking, where earlier steps can be looked at again); it gets
 *  the highlight, while the thread still runs to the real current step. */
export function VerticalStepper({ open, steps, active }: { open: boolean; steps: VerticalStep[]; active?: number }) {
  const { t } = useTranslation();
  const current = steps.findIndex(step => step.state === "current");
  const shown = active ?? current;
  const progress = current < 0 ? 1 : current / Math.max(1, steps.length - 1);
  return (
    <nav aria-label={t("request.steps.label")} aria-hidden={!open} className="booking-steps">
      <ol style={{ "--steps-done": progress, "--steps-count": steps.length } as CSSProperties}>
        {steps.map(({ label, state, locked, hint, select }, i) => {
          return (
            <li key={i} data-rail-step={state}>
              <ExpandingButton
                tabIndex={open ? 0 : -1}
                mouseOnly
                label={label} aria-label={hint ? label + " · " + hint : label}
                icon={<>
                  <Knot state={state} className="mt-0 size-5" />
                  {locked && <LockKeyhole className="absolute bottom-1 end-1 size-3 rounded-sm bg-card" />}
                </>}
                aria-current={i === shown ? "step" : undefined}
                aria-disabled={locked || undefined}
                onClick={select}
                className="booking-knot focus-visible:outline-ring"
              />
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
