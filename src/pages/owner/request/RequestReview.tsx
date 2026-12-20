import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";

import RequestSteps from "@/components/request/RequestSteps";
import RequestSummary from "@/components/request/RequestSummary";
import FlowScreen from "@/components/shared/FlowScreen";
import OptionGroup from "@/components/shared/OptionGroup";
import { AnimalPortrait } from "@/components/illustrations/animals";
import BriefCapsule from "@/components/search/BriefCapsule";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoLine } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { parseCriteria } from "@/data/criteria";
import { offeredServices, overlapsDeclaredUnavailable } from "@/data/offer";
import { FROM_REQUEST, profilePathForRequest, requestPath, requestWhenPath } from "@/data/request-draft";
import { requestSentPath } from "@/data/navigation";
import { isPubliclyListed } from "@/data/repository";
import { isSpecies, type PetCategory } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { requestPreview, useRequestDelivery } from "@/hooks/use-request-delivery";
import { useRequestPets } from "@/hooks/use-request-pets";
import { useSitter } from "@/hooks/use-sitter";
import { useDemo } from "@/state/demo/context";
import { formatDateRange, toISODate, today } from "@/utils/dates";
import { isolate } from "@/utils/format";
import { ACTION_LINK } from "@/components/shared/link-styles";

/**
 * "Votre demande à Amina" — everything that is about to be sent, before it is
 * sent, addressed to ONE sitter.
 *
 * §9.5 and the audit both require the request to restate the animal, the
 * dates, the service and anything important — recognition rather than recall
 * (§4.4). The action says what it does: "Envoyer ma demande". Never
 * "Réserver", because nothing is reserved, and never "Payer", because there is
 * no payment.
 *
 * WHY THIS SCREEN NO LONGER SENDS ANYONE TO THE NEED FLOW (Audit 1.3 LOT 01).
 * It used to redirect to `/owner/need/pet` when no animal was chosen, and that
 * flow ends on the results list — so an owner who picked Amina, created an
 * account and added a dog was dropped among every sitter in the wilaya, with
 * the cheapest one first. Now every missing piece is collected against THIS
 * sitter and returns here:
 *
 *   - service and dates → `/owner/request/:id/when`, which offers only what
 *     this sitter does;
 *   - who is asking     → the sign-in gateway, carrying this URL as `next`;
 *   - which animal      → chosen on this screen; adding or editing one goes to
 *     the animal screen and comes straight back.
 *
 * The URL is the source of truth for all of it (see `request-draft.ts`). The
 * demo state's `need` brief is never used to fill in a service or a date
 * silently: it pre-fills the service-and-dates step, where it is visible.
 *
 * The record is built ONCE and the preview renders that same object. Building
 * it twice — once to show and once to store — let the two drift.
 */
export default function RequestReview() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const navigate = useNavigate();
  const location = useLocation();
  const { sitterId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { sitter: found } = useSitter(sitterId);
  const { state, dispatch } = useDemo();
  /* Only a sitter owners may find can be asked: an own profile that is not
     published — or lost an essential after publication — has no request flow
     (`isPubliclyListed`, LOT 05 review). Treated as absent before any effect
     writes the draft bookmark or the URL. */
  const sitter = found && isPubliclyListed(state, found) ? found : null;
  const search = searchParams.toString();

  const { save, submit } = useRequestDelivery();
  const petGroupRef = useRef<HTMLDivElement>(null);
  const [petError, setPetError] = useState<string>();

  const criteria = useMemo(() => parseCriteria(new URLSearchParams(search)), [search]);
  const careType = criteria.care;
  const dates = criteria.dates;
  const account = state.account;

  const urlPetId = searchParams.get("pet");
  const { candidates, draft, resolvedPetId, selected, fitMessage, allowed } = useRequestPets(sitter, criteria, urlPetId);

  const offers = sitter ? offeredServices(sitter) : [];
  const needsWhen =
    !careType ||
    !offers.includes(careType) ||
    !dates ||
    dates.start < toISODate(today()) ||
    (sitter ? overlapsDeclaredUnavailable(sitter, dates) : false);
  const needsAccount = !account?.accountComplete;
  const ready = Boolean(sitter) && !needsWhen && !needsAccount;

  useEffect(() => {
    if (!sitter) return;
    if (ready && (resolvedPetId ?? null) !== urlPetId) {
      const next = new URLSearchParams(search);
      if (resolvedPetId) next.set("pet", resolvedPetId);
      else next.delete("pet");
      setSearchParams(next, { replace: true, state: location.state });
      return;
    }
    if (ready && draft?.petHandoff) dispatch({ type: "consumePetHandoff" });
    /* The bookmark that lets Home offer "reprendre". Written even before the
       account exists, so abandoning at the sign-in gateway is resumable too. */
    dispatch({ type: "touchRequestDraft", sitterId: sitter.id, search });
  }, [sitter, ready, resolvedPetId, urlPetId, search, setSearchParams, location.state, draft?.petHandoff, dispatch]);

  if (!sitter) return <Navigate to="/search" replace />;

  const here = requestPath(sitter.id, search);
  /* A request is about a service and a period this sitter can be asked for.
     Missing or impossible — a service they do not offer, a past date, a period
     they declared unavailable — the owner chooses again, for this sitter. A
     summary must never substitute a default for something nobody chose. */
  if (needsWhen || !careType || !dates) return <Navigate to={requestWhenPath(sitter.id, search)} replace />;

  /* The first point at which ETHALA needs to know who is asking. Everything
     before it works with no account at all (§15). `next` is this exact URL. */
  if (needsAccount || !account) return <Navigate to={`/auth?next=${encodeURIComponent(here)}`} replace />;

  const sitterName = isolate(sitter.publicName);

  /* The species a new animal starts as: what the search asked for if this
     sitter takes it, otherwise this sitter's only species. A live choice on the
     animal screen either way — never recorded unless the owner saves it. */
  const startSpecies: PetCategory | null =
    criteria.species && isSpecies(criteria.species) && sitter.acceptedSpecies.includes(criteria.species)
      ? criteria.species
      : sitter.acceptedSpecies.length === 1
        ? sitter.acceptedSpecies[0]
        : null;
  const addParams = new URLSearchParams({ ...(startSpecies ? { species: startSpecies } : {}), next: here });
  const addHref = `/owner/pets/new?${addParams.toString()}`;
  const editHref = selected ? `/owner/pets/${selected.pet.id}?next=${encodeURIComponent(here)}` : null;

  const canSend = Boolean(selected) && selected!.fit.level !== "incompatible";
  const selectedFitMessage = selected ? fitMessage(selected.fit, selected.pet) : null;

  /* One record. The preview below is this object; sending stamps it with an
     id and a time and stores it unchanged. */
  const draftRequest = requestPreview(sitter, account, criteria, careType, dates, selected?.pet ?? null);

  const send = () => {
    if (!selected || !canSend || !draftRequest.pet) {
      setPetError(selected ? (selectedFitMessage ?? undefined) : t("request.review.petRequired"));
      /* The action bar is pinned: without moving focus the reason can be
         entirely off-screen. */
      petGroupRef.current?.focus();
      return;
    }
    const result = submit(draftRequest);
    if (result) navigate(result.duplicate ? `/owner/requests/${result.request.id}?again=1` : requestSentPath(result.request), { replace: true });
  };

  const noPets = candidates.length === 0;

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("request.review.titleFor", { sitter: sitterName })}
        </title>
      </Helmet>
      <FlowScreen
        expandBack
        wide
        /* Back to the profile this request is about. The search travels with
           it so the profile still explains the same match. */
        backTo={profilePathForRequest(here) ?? "/search"}
        title={t("request.review.titleFor", { sitter: sitterName })}
        /* THE BRIEF CAPSULE (direction contract): what this request asks —
           the animal, the care, the dates — and the way to change the care
           or the dates. `replace`, and the step replaces itself on submit:
           changing the dates must not leave the OLD summary behind in
           history, still sendable one Back away. */
        headerExtra={
          <BriefCapsule
            /* From 1024 px the steps beside the stage carry the same context. */
            className="mt-5 lg:hidden"
            species={selected?.pet.species ?? null}
            /* The dates lead the second line: this screen exists to confirm
               them, so they must never sit behind the ellipsis. */
            title={selected ? `${selected.pet.name} · ${t(`care.${careType}`)}` : t(`care.${careType}`)}
            parts={[formatDateRange(dates, lng)]}
            emptyText=""
            actionText={t("search.context.edit")}
            actionLabel={t("request.review.changeWhen")}
            to={requestWhenPath(sitter.id, search)}
            state={{ stepMotion: "retreat" }}
            replace
          />
        }
        action={
          noPets ? (
            /* With no animal there is nothing to send yet, and the one useful
               thing to do is the action — not a disabled "Send" beside it. */
            <Button asChild size="lg">
              <Link to={addHref} state={FROM_REQUEST}>
                {t("request.review.addPet")}
              </Link>
            </Button>
          ) : (
            <Button type="button" size="lg" onClick={send}>
              {t("request.review.send")}
            </Button>
          )
        }
        footNote={<DemoLine>{t("request.review.demoNote")}</DemoLine>}
        aside={
          <RequestSteps
            sitter={sitter}
            stage="review"
            careType={careType}
            dates={dates}
            petName={selected && canSend ? selected.pet.name : null}
            whenTo={requestWhenPath(sitter.id, search)}
          />
        }
      >
        <section aria-labelledby="request-pet" className="mb-6">
          <h2 id="request-pet" className="text-title font-semibold text-foreground">
            {t("request.review.petTitle")}
          </h2>

          {noPets ? (
            <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
              {t("request.review.petNone", { sitter: sitterName })}
            </p>
          ) : (
            <>
              <OptionGroup
                className="mt-4"
                labelledBy="request-pet"
                describedBy={petError ? "request-pet-error" : selectedFitMessage ? "request-pet-fit" : undefined}
                invalid={Boolean(petError)}
                groupRef={petGroupRef}
                value={resolvedPetId}
                onChange={(id) => {
                  setPetError(undefined);
                  const next = new URLSearchParams(search);
                  next.set("pet", id);
                  setSearchParams(next, { replace: true });
                }}
                options={candidates.map(({ pet, fit }) => ({
                  value: pet.id,
                  label: pet.name,
                  description: fitMessage(fit, pet) ?? t(`species.${pet.species}`),
                  art: <AnimalPortrait species={pet.species} className="size-11" />,
                  disabled: fit.level === "incompatible" || !allowed(pet),
                }))}
              />

              {petError ? (
                <p id="request-pet-error" role="alert" className="mt-3 text-sm font-medium text-destructive">
                  {petError}
                </p>
              ) : (
                selectedFitMessage && (
                  <p id="request-pet-fit" className="mt-3 text-sm font-medium text-foreground">
                    {selectedFitMessage}
                  </p>
                )
              )}

              <div className="mt-3 flex flex-wrap gap-x-4">
                {editHref && selected && (
                  <Link
                    to={editHref}
                    state={FROM_REQUEST}
                    className={ACTION_LINK}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    {selected.fit.level === "unknown" && selected.fit.reason === "kindNotGiven"
                      ? t("request.review.specifyKind", { name: isolate(selected.pet.name) })
                      : t("request.review.editPet", { name: isolate(selected.pet.name) })}
                  </Link>
                )}
                <Link
                  to={addHref}
                  state={FROM_REQUEST}
                  className={ACTION_LINK}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t("request.review.addAnother")}
                </Link>
              </div>
            </>
          )}
        </section>

        <RequestSummary request={{ ...draftRequest, id: "preview", createdAt: "" }} sitterName={sitter.publicName} />

        <SaveFeedback className="mt-6" save={save} onRetry={send} />

      </FlowScreen>
    </>
  );
}
