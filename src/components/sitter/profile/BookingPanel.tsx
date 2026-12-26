import { lazy, Suspense, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ChevronForward, Pencil } from "@/components/icons/symbols";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import SheetCompletion from "@/components/health/SheetCompletion";
import RequestFields from "@/components/request/RequestFields";
import RequestSummary from "@/components/request/RequestSummary";
import OptionGroup from "@/components/shared/OptionGroup";
import { BackControl } from "@/components/shared/BackButton";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import SuccessMark from "@/components/shared/SuccessMark";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProfileBooking } from "@/hooks/use-profile-booking";
import { useAnimatedStack } from "@/hooks/use-animated-stack";

import BookingSteps from "./BookingSteps";
import "./booking.css";

const PetEditScreen = lazy(() => import("@/pages/owner/PetEdit").then(module => ({ default: module.PetEditScreen })));

function AnimalStep({ booking }: { booking: ProfileBooking }) {
  const { t } = useTranslation();
  const { when, pets, editing, setEditing, choosePet } = booking;
  const { candidates, selected, fitMessage, allowed } = pets;

  if (editing) return (
    <Suspense fallback={<div role="status">{t("common.loading")}<Skeleton className="mt-4 h-40" /></div>}>
      <PetEditScreen id={editing} inline={{
        sitterId: when.sitter.id,
        onDone: id => {
          if (id) choosePet(id);
          setEditing(null);
        },
      }} />
    </Suspense>
  );

  return (
    <div>
      <p id="booking-animal" className="mb-3 text-ui font-medium">{t("request.review.petTitle")}</p>
      {!!candidates.length && (
        <OptionGroup
          labelledBy="booking-animal"
          value={pets.resolvedPetId}
          onChange={choosePet}
          options={candidates.map(({ pet, fit }) => ({
            value: pet.id,
            label: pet.name,
            description: (booking.incomplete && pet.id === pets.resolvedPetId ? null : fitMessage(fit, pet)) ?? t(`species.${pet.species}`),
            art: <AnimalPicture species={pet.species} photoUrl={pet.photoUrl} className="size-11 rounded-[16%]" />,
            disabled: fit.level === "incompatible" || !allowed(pet),
          }))}
        />
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-3">
        {selected && (
          <Button type="button" variant="link" className="px-0 text-sm" onClick={() => setEditing(selected.pet.id)}>
            <Pencil aria-hidden="true" />
            {t("request.review.editPet", { name: selected.pet.name })}
          </Button>
        )}
        <Button type="button" variant={candidates.length ? "link" : "default"}
          className={candidates.length ? "px-0 text-sm" : "w-full"} onClick={booking.addAnimal}>
          <Plus aria-hidden="true" />
          {t("home.animals.add")}
        </Button>
      </div>
      {booking.incomplete && selected && (
        <SheetCompletion key={selected.pet.id} pet={selected.pet} stage="confirm" className="mt-4 bg-secondary/60" />
      )}
      {booking.draftFailed && <p role="alert" className="mt-3 text-sm text-destructive">{t("save.failedBody")}</p>}
    </div>
  );
}

export default function BookingPanel({ booking, summary }: { booking: ProfileBooking; summary: ReactNode }) {
  const stack = useAnimatedStack();
  const { t } = useTranslation();
  const { when, current, direction, receipt, preview, go, pets, save, send } = booking;
  const { sitter } = when;
  const title = [t("request.steps.when"), t("request.steps.pet"), t("request.steps.send")][current];
  const showNext = current === 0 || (current === 1 && !!pets.candidates.length && !booking.editing);
  const nextEnabled = current === 0 ? when.ready : !!preview;

  return (
    <aside ref={booking.panel} data-booking={booking.open ? "" : undefined} aria-labelledby="request-panel-title" className="booking-panel">
      {!receipt && <BookingSteps booking={booking} />}
      <div ref={stack} data-panel-scroll="" className="booking-scroll rounded-[1.75rem] bg-card shadow-raised">
        {!booking.open ? summary : receipt ? (
          <div className="page-in space-y-5 p-5 sm:p-6" data-step-motion="advance">
            <div className="text-center">
              {!receipt.duplicate && <SuccessMark sent />}
              <h2 data-panel-heading="" tabIndex={-1} id="request-panel-title" className="mt-3 text-title font-semibold outline-none">
                {t(receipt.duplicate ? "booking.duplicate" : "booking.saved")}
              </h2>
            </div>
            <RequestSummary bare request={receipt.request} sitterName={sitter.publicName} headingLevel="h3" />
            <div className="grid gap-1">
              <Button asChild size="lg"><Link to={`/owner/requests/${receipt.request.id}`}>{t("request.sent.viewRequest")}</Link></Button>
              <Button asChild variant="ghost"><Link to="/">{t("request.sent.home")}</Link></Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 px-5 pt-4 sm:px-6">
              <h2 id="request-panel-title" className="text-title font-semibold">{t("request.review.title")}</h2>
              <Button type="button" size="icon" variant="ghost" aria-label={t("booking.minimize")} onClick={booking.minimize}>
                <Minus aria-hidden="true" />
              </Button>
            </div>
            <div data-stack-group="" className="relative mx-5 border-t border-border pt-4 sm:mx-6">
              {(booking.locked || booking.blockedReason === "booking.login") && (
                <p role="status" className="mb-3 text-sm font-medium text-warning">
                  {t(booking.blockedReason)}
                </p>
              )}
              <div key={current + ":" + (booking.editing ?? "")} className="page-in pb-4" data-step-motion={direction}>
                <h3 data-panel-heading="" tabIndex={-1} className="mb-4 flex flex-wrap items-center gap-2 text-name font-semibold outline-none">
                  <span dir="ltr" className="text-sm font-medium tabular-nums text-muted-foreground">{current + 1} / 3</span>
                  {title}
                </h3>
                {current === 0 && (
                  <form id="booking-when" noValidate data-stack-group="" className="booking-fields relative space-y-4"
                    onSubmit={event => { event.preventDefault(); booking.advance(); }}>
                    <DraftNotice save={when.draftState} />
                    <RequestFields when={when} />
                  </form>
                )}
                {current === 1 && <AnimalStep booking={booking} />}
                {current === 2 && preview && (
                  <>
                    <RequestSummary bare request={{ ...preview, id: "preview", createdAt: "" }}
                      sitterName={sitter.publicName} headingLevel="h4" />
                    <SaveFeedback save={save} className="mt-4" onRetry={send} />
                  </>
                )}
              </div>
            </div>
            {!booking.editing && (
              <div className="booking-actions flex items-center gap-2 bg-card px-5 pb-5 pt-2 sm:px-6">
                {current > 0 && (
                  <BackControl onClick={() => go(current === 2 ? 1 : 0)}
                    className="shadow-[inset_0_0_0_1px_hsl(var(--input))]" />
                )}
                {showNext && (
                  <Button data-continue="" type={current === 0 ? "submit" : "button"} size="lg" className="min-w-0 flex-1"
                    form={current === 0 ? "booking-when" : undefined}
                    onClick={current === 1 ? booking.advance : undefined} disabled={!nextEnabled}>
                    {t("common.continue")}<ChevronForward aria-hidden="true" className="rtl:rotate-180" />
                  </Button>
                )}
                {current === 2 && (
                  <Button data-send="" type="button" magnetic size="lg" className="min-w-0 flex-1" disabled={!preview} onClick={send}>
                    {t("request.review.send")}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
