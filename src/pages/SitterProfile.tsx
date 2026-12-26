import { useMemo } from "react";
import { Ban } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";

import { BubbleLeft } from "@/components/icons/symbols";
import BackButton from "@/components/shared/BackButton";
import EmptyState from "@/components/shared/EmptyState";
import ShareButton from "@/components/shared/ShareButton";
import FavoriteButton from "@/components/sitter/FavoriteButton";
import { useBriefText } from "@/components/search/use-brief-text";
import SitterProfileView, { QuotedRate } from "@/components/sitter/SitterProfileView";
import BookingPanel from "@/components/sitter/profile/BookingPanel";
import { useProfileBooking } from "@/hooks/use-profile-booking";
import type { SitterProfile as Profile } from "@/data/types";
import RequestPanel from "@/components/sitter/profile/RequestPanel";
import { Button } from "@/components/ui/button";
import { parseCriteria, petFit, reasonsFor } from "@/data/criteria";
import { hasSession } from "@/data/navigation";
import ConfirmAction from "@/components/shared/ConfirmAction";
import { ENDING_ACTION } from "@/components/shared/link-styles";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { useAction } from "@/hooks/use-action";
import { compatibility, fitReasons } from "@/data/compatibility";
import { getKind } from "@/data/animal-kinds";
import { isPubliclyListed } from "@/data/repository";
import { offeredServices, rateFor } from "@/data/offer";
import { communeName, getWilaya } from "@/data/algeria";
import { CARE_UNIT_KEY, localized } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useFavorite } from "@/hooks/use-favorite";
import { useSitter } from "@/hooks/use-sitter";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";
import { formatDZD } from "@/utils/format";

/**
 * The owner's view of a sitter.
 *
 * Kept inside the site layout rather than turned into a flow screen: it is a
 * browsable, shareable, deep-linkable destination, and stripping the header
 * would remove the wordmark, the language switcher and the way back into the
 * rest of the product.
 *
 * The search that led here travels in the query string, so a reloaded or
 * shared link still explains the same match and still offers a real link back
 * to the results.
 */
export default function SitterProfile() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { state } = useDemo();
  const { sitter, isOwnProfile } = useSitter(id);

  /* An unpublished draft is not a public profile. `useSitter` resolves it so
     the sitter's own preview can render, but this route serves the public and
     `profile.notFoundBody` already promises the distinction. */
  const publicallyVisible = sitter && isPubliclyListed(state, sitter);

  if (!sitter || !publicallyVisible) {
    return (
      <div className="container pb-6 pt-2 md:pb-10 md:pt-6">
        <Helmet>
          <title>
            {t("common.appName")} — {t("profile.notFoundTitle")}
          </title>
        </Helmet>
        <div className="mx-auto max-w-[720px]">
          <EmptyState
            page
            /* This state IS the page, so it carries its heading. */
            headingLevel="h1"
            title={t("profile.notFoundTitle")}
            body={t("profile.notFoundBody")}
            action={
              <Button asChild>
                <Link to="/search">{t("profile.backToSearch")}</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const search = searchParams.toString();
  return <PublicProfile key={sitter.id + "?" + search} sitter={sitter} search={search} isOwnProfile={isOwnProfile} />;
}

function PublicProfile({ sitter, search, isOwnProfile }: { sitter: Profile; search: string; isOwnProfile: boolean }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const card = useLocation().state;
  const favorite = useFavorite(sitter);
  /* Your own profile takes no request, except the trial one the settings'
     test tools open: its address carries the step. */
  const own = isOwnProfile && !new URLSearchParams(search).has("booking");
  const booking = useProfileBooking(sitter, search, own);
  const original = new URLSearchParams(search);
  original.delete("booking");
  const paramKey = original.toString();
  const criteria = useMemo(() => parseCriteria(new URLSearchParams(paramKey)), [paramKey]);
  const brief = useBriefText(criteria);
  const hasCriteria = Boolean(
    criteria.species || criteria.kind || criteria.care || criteria.commune || criteria.wilaya || criteria.dates,
  );
  /* Recomputed from the sitter's own data rather than trusted from the URL:
     `?species=cat` on a dog-only sitter must not print "Accepte les chats". */
  const reasons = reasonsFor(sitter, criteria);
  const zoneLabel = criteria.commune
    ? (communeName(criteria.commune, lng) ?? criteria.commune)
    : criteria.wilaya
      ? localized(getWilaya(criteria.wilaya)?.name ?? { en: "", fr: "", ar: "" }, lng)
      : "";

  /* What the visitor asked for that this sitter does not do. Volunteering the
     mismatch is the whole positioning — an owner who learns here that this
     person takes only dogs has been told something useful. */
  /* Only quoted when the sitter actually offers what was asked for. Otherwise
     `rateFor` falls back to their whole offer, and the pinned bar would price
     a different service than the one the owner searched for, beside a CTA. */
  const quotable = !criteria.care || offeredServices(sitter).includes(criteria.care);
  /* The lowest rate is still what a budget is compared with when no service
     was chosen (the mismatch below says « par prestation »)… */
  const budgetRate = quotable ? rateFor(sitter, criteria.care ? [criteria.care] : []) : null;
  /* …but the page quotes ONE price only once a service is chosen and offered
     (ETHALA 1.5, D12): « à partir de » the cheapest service priced a
     different service than the one the owner will pick at the next step. */
  const selectedCare = booking.started ? booking.when.careType : criteria.care;
  const selectedDates = booking.started ? (booking.when.ready ? booking.when.period : null) : criteria.dates;
  const selectedPet = booking.started && hasSession(state) ? booking.pets.selected?.pet : null;
  const rate = selectedCare && offeredServices(sitter).includes(selectedCare)
    ? rateFor(sitter, [selectedCare]) : null;

  /* Every criterion the visitor set that this sitter does not satisfy. Derived
     from the same reasons the fit section uses, so the two halves of the
     section cannot contradict each other, and covering ALL the criteria —
     a location or a budget that does not match is exactly as useful to know
     as a species that does not. */
  const zoneAsked = criteria.commune ?? criteria.wilaya;
  /* The owner's own animal, while the criteria still describe it: same
     category, and the breed searched for is this animal's. An owner who
     defined a need for their cat and then opened a dog search must not be
     told a dog sitter is « bien adapté à Mimi ». */
  const needPet = hasSession(state) ? state.pets.find((p) => p.id === state.need.petId) : null;
  const pet = needPet && needPet.species === criteria.species && (!criteria.kind || needPet.kindId === criteria.kind) ? needPet : null;
  /* Compatibility with the animal asked about, three-valued (Nidz 1.7): the
     whole animal once it is known — its vaccination, its needs — and only
     its kind for a bare search. */
  const askedFit = pet
    ? petFit(pet, sitter, criteria.care)
    : criteria.species
      ? compatibility(sitter, { species: criteria.species, kindId: criteria.kind })
      : null;
  const petName = pet && askedFit?.level === "confirmed" ? pet.name : null;
  const askedKind = criteria.species && criteria.species !== "other" ? getKind(criteria.kind, criteria.species) : null;
  const mismatches = [
    ...(askedFit?.level === "incompatible" && askedFit.reason === "category" && criteria.species !== "other"
      ? [t("profile.mismatch.species", { species: t(`species.${criteria.species}`) })]
      : []),
    ...(askedFit?.level === "incompatible" && askedFit.reason === "kind" && askedKind
      ? [t("profile.mismatch.kind", { kind: askedKind.name[lng] })]
      : []),
    ...(askedFit?.level === "incompatible"
      ? fitReasons(askedFit).filter((r) => r !== "category" && r !== "kind").map((r) => t(`compat.owner.incompatible.${r}`))
      : []),
    ...(criteria.care && !offeredServices(sitter).includes(criteria.care)
      ? [t("profile.mismatch.care", { care: t(`care.${criteria.care}`) })]
      : []),
    ...(zoneAsked && !reasons.some((r) => r.kind === "zone")
      ? [t("profile.mismatch.zone", { zone: zoneLabel })]
      : []),
    ...(criteria.dates && !reasons.some((r) => r.kind === "dates") ? [t("profile.mismatch.dates")] : []),
    ...(criteria.maxPrice !== null && budgetRate && budgetRate.amount > criteria.maxPrice
      ? [
          t("profile.mismatch.price", {
            /* Never a price without its unit (Audit 1.3 LOT 03). */
            price: `${formatDZD(criteria.maxPrice, lng)} ${
              criteria.care ? t(CARE_UNIT_KEY[criteria.care]) : t("search.filters.perService")
            }`,
          }),
        ]
      : []),
  ];

  /* « À confirmer » is stated inside the fit section, rather than leaving
     « Accepte les chiens » to read as « will take your dog » (§19.2). */
  const uncertain = askedFit?.level === "unknown" ? fitReasons(askedFit).map((r) => t(`compat.owner.unknown.${r}`)) : [];

  const canBlock = !isOwnProfile && hasSession(state);
  original.set("booking", "when");
  const requestTo = { pathname: `/sitters/${sitter.id}`, search: original.toString() };
  const begin = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    booking.start(event.currentTarget);
  };

  /* Your own profile does not invite you to request care from yourself; it
     offers the thing you would actually want from this page. */
  const cta = own ? (
    <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
      <Link to="/sitter/profile">{t("sitterFlow.preview.edit")}</Link>
    </Button>
  ) : (
    <Button asChild magnetic size="lg" className="w-full sm:w-auto">
      <Link data-start-booking="" to={requestTo} onClick={begin}>{t("profile.cta")}</Link>
    </Button>
  );

  /* Messages before a request (1.4): one thread per sitter, carrying the
     brief as its context. Not on your own profile. */
  const askHref = `/messages/to/${sitter.id}${paramKey ? `?${paramKey}` : ""}`;

  /* No search recap with « Modifier » on the profile: the filters belong to
     the results, reached with Back. */

  return (
    <div className="has-pinned-action-sm">
      <Helmet>
        <title>
          {t("common.appName")} — {sitter.publicName}
        </title>
        <meta name="description" content={localized(sitter.headline, lng)} />
      </Helmet>

      {/* ETHALA 1.0 §5.2: a focus screen — no main navigation (Layout), a
          Back control in the header and ONE action bar pinned to the foot.

          Back is unconditional (Audit 1.2 §86): a profile opened from a shared
          link inside an installed PWA has no other way back. `BackButton` pops
          real history when this app put something behind us; the fallback
          rebuilds the result set from the URL for anyone who arrived cold, and
          the control names a destination only when the URL carries one. */}
      <BackButton
        fallback={hasCriteria ? `/search?${paramKey}` : "/search"}
        label={!card?.fromRequestDraft && hasCriteria ? t("profile.backToResults") : undefined}
      />

      {/* ETHALA 1.5 (OWN-011): from 1024 px the profile and a sticky « Votre
          demande » panel sit side by side, and the panel replaces the pinned
          bar. The panel is `sticky`, so nothing above it may clip overflow. */}
      <div className="container pb-36 pt-1 md:pb-40 md:pt-3 lg:pb-10">
        <div className="booking-layout">
          <div className="min-w-0">
          {/* One sheet, its sections open and separated by hairlines. Edge to
              edge on a phone, so the page reads as the profile itself. */}
          <article data-profile-id={sitter.id} data-rate-layout={card?.rateLayout} style={{
            "--portrait-size": card?.portraitSize ? card.portraitSize + "px" : undefined,
            "--rate-width": card?.rateWidth ? card.rateWidth + "px" : undefined,
            "--rate-height": card?.rateHeight ? card.rateHeight + "px" : undefined,
          } as React.CSSProperties} className="relative -mx-4 rounded-[2rem] bg-card px-5 pb-4 pt-11 shadow-raised sm:mx-0 sm:pt-7 md:px-10 md:pt-10">
            {/* The heart is where it is on the card. On a phone the name starts
                under the two, however long it is. */}
            <div className="absolute end-2 top-2 flex items-center md:end-4 md:top-4">
              <ShareButton path={`/sitters/${sitter.id}`} title={t("share.profileTitle", { name: sitter.publicName })} />
              {favorite && <FavoriteButton favorite={favorite} />}
            </div>
            {favorite?.feedback}
            <SitterProfileView
              allowReport
              care={selectedCare}
              onRate={own ? undefined : booking.start}
              askTo={own ? undefined : askHref}
              sitter={sitter}
              hasCriteria={hasCriteria}
              reasons={reasons}
              mismatches={mismatches}
              uncertain={uncertain}
              petName={petName}
              askedDates={selectedDates}
            />
          </article>
          {/* Safety (Nidz 1.7 §24): an owner can stop seeing a sitter. */}
          {canBlock && (
            /* Not above the steps while a request is being prepared. */
            <div className={cn("mt-6 px-1", booking.open && "max-lg:hidden")}>
              <BlockControl sitterId={sitter.id} name={sitter.publicName} />
            </div>
          )}
          </div>
          <BookingPanel booking={booking} summary={
            <RequestPanel
              criteria={{ ...criteria, care: selectedCare, dates: selectedDates, species: selectedPet?.species ?? criteria.species }}
              animalLabel={selectedPet?.name ?? petName ?? brief.title}
              zoneLabel={zoneLabel}
              rate={rate}
              onStart={begin}
              requestTo={requestTo}
              ownProfileTo={own ? "/sitter/profile" : null}
            />
          } />
        </div>
      </div>

      {/* THE action bar below 1024 px: the rate of the chosen service with its
          unit (none until a service is chosen, D12), the way to ask a
          question, and « Demander une garde ». */}
      {!booking.open && <div className="action-bar profile-actions px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1 lg:hidden">
        <div className="mx-auto flex max-w-[760px] items-center gap-2 rounded-full bg-card p-1.5 ps-5 shadow-raised">
          {/* The price keeps its width; the action's label wraps instead. */}
          {rate ? <QuotedRate amount={rate.amount} careType={rate.careType} isFrom={false} compact className="shrink-0" /> : null}
          {!own && (
            <Button asChild variant="secondary" size="icon" className="ms-auto size-12 shrink-0">
              <Link to={askHref} aria-label={t("messages.askName", { name: sitter.publicName })}>
                <BubbleLeft className="!size-5" aria-hidden="true" />
              </Link>
            </Button>
          )}
          <div className={cn("min-w-0 flex-1 [&>*]:w-full [&>*]:whitespace-normal [&>*]:px-3 [&>*]:text-ui [&>*]:leading-tight min-[360px]:[&>*]:px-4 sm:flex-none sm:[&>*]:px-6", own && "ms-auto")}>
            {cta}
          </div>
        </div>
      </div>}
    </div>
  );
}

/** « Ne plus voir ce pet-sitter » — local to this device, said so in the
    dialog, and reversible here or in Paramètres › Sécurité et confidentialité. */
function BlockControl({ sitterId, name }: { sitterId: string; name: string }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const action = useAction();
  const feedback = <SaveFeedback className="mt-3" save={action.save} onRetry={action.retry} />;
  if (state.blockedSitters.includes(sitterId)) {
    return (
      <>
        <p className="text-sm text-muted-foreground">
          {t("profile.block.blocked")}{" "}
          <button
            type="button"
            className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            onClick={() => action.run({ type: "unblockSitter", id: sitterId })}
          >
            {t("settings.security.unblock")}
          </button>
        </p>
        {feedback}
      </>
    );
  }
  return (
    <>
    <ConfirmAction
      destructive
      variant="ghost"
      className={ENDING_ACTION}
      trigger={
        <>
          <Ban aria-hidden="true" />
          {t("profile.block.action")}
        </>
      }
      title={t("profile.block.title", { name })}
      body={t("profile.block.body")}
      confirm={t("profile.block.confirm")}
      onConfirm={() => action.run({ type: "blockSitter", id: sitterId })}
    />
    {feedback}
    </>
  );
}
