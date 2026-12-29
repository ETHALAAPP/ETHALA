import { serviceLabel } from "@/data/rates";
import { useDemo } from "@/state/demo/context";
import { useTranslation } from "react-i18next";
import { CalendarDays, UserRound } from "lucide-react";

import { Banknote, Mappin } from "@/components/icons/symbols";
import { CARE_ICON } from "@/components/icons/domain-icons";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { HealthFacts } from "@/components/health/VaccinationStatus";
import { needsText, petFacts } from "@/components/request/pet-facts";
import { communeWithWilaya } from "@/data/algeria";
import { kindLabel } from "@/data/pets";
import { CARE_UNIT_KEY, type CareRequest, type SharedPet } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange } from "@/utils/dates";
import { formatDZD, isolate } from "@/utils/format";

/**
 * What is being asked, and of whom.
 *
 * The same component backs the summary before sending and the confirmation
 * after it — §4.4 says not to make someone remember what they were shown
 * elsewhere. A request already sent is read through `CareFacts`, in both
 * spaces.
 *
 * The price is what was displayed when the request was made. It is not a
 * total, not a charge and not a commitment: nothing here moves money, and
 * §28 says the payment model is not decided.
 */
export default function RequestSummary({
  request,
  sitterName,
  className,
  /** The needs block is a real content group; give it a heading level that
      fits the page it lands on. */
  headingLevel = "h2",
}: {
  /** `pet` may be null on the pre-send summary only, while the owner is still
      choosing or adding the animal: the rest of the request is shown so the
      sitter, service and dates stay in view (Audit 1.3 LOT 01). A stored
      request always has one. */
  request: Omit<CareRequest, "pet"> & { pet: SharedPet | null };
  sitterName: string;
  className?: string;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const workspace = useDemo().state.activeWorkspace;
  const { t } = useTranslation();
  const lng = useAppLocale();
  const Heading = headingLevel;

  /* The owner's area, labelled as such. Unlabelled and sitting under the
     sitter's name, it read as a claim about where the SITTER is. */
  const ownerZone = communeWithWilaya(request.communeCode, lng);

  /* The species-specific answers the owner actually gave. Unanswered questions
     are omitted rather than listed as "I don't know": a short list of facts
     tells a sitter something, nine rows of unknown tell them nothing and stop
     them reading. */
  const pet = request.pet;
  const facts = pet ? petFacts(pet, t, lng) : [];
  const needs = pet ? needsText(pet, t) || (pet.needsStatus === "nothing" ? t("needs.nothing") : "") : "";

  /* 1.4: the request as a PASS — the animal on top, then labelled
     segments, like a ticket you could hand over. It states what was ASKED;
     nothing on it reads as confirmed (no stamp, no seat, no booking). */
  const segments: { key: string; label: string; value: string; icon: typeof CalendarDays }[] = [
    { key: "sitter", label: t("request.summary.sitter"), value: sitterName, icon: UserRound },
    { key: "care", label: t("request.summary.care"), value: t(serviceLabel(request.careType, workspace)), icon: CARE_ICON[request.careType] },
    { key: "dates", label: t("request.summary.dates"), value: formatDateRange(request.dates, lng), icon: CalendarDays },
    ...(ownerZone ? [{ key: "zone", label: t("request.summary.ownerZone"), value: ownerZone, icon: Mappin }] : []),
    ...(request.displayedRate
      ? [
          {
            key: "rate",
            label: t("request.summary.rate"),
            value: `${formatDZD(request.displayedRate.amount, lng)} ${t(CARE_UNIT_KEY[request.displayedRate.careType])}`,
            icon: Banknote,
          },
        ]
      : []),
  ];
  const kind = pet ? kindLabel(pet, lng) : null;

  return (
    <div className={className}>
      {/* The animal, first: it is what the request is about. */}
      <div className="flex items-center gap-3.5 pb-4">
        {pet ? (
          <AnimalPicture species={pet.species} photoUrl={pet.photoUrl} petId={pet.id} sizes="96px" className="size-portrait-card shrink-0 rounded-[16%]" />
        ) : (
          <span aria-hidden="true" className="size-portrait-card shrink-0 rounded-[16%] bg-secondary" />
        )}
        <div className="min-w-0 flex-1">
          {pet ? (
            <>
              <p className="break-words text-name font-semibold text-foreground">
                <bdi>{pet.name}</bdi>
              </p>
              {/* Each part isolated: a breed or an age is the owner's own text
                  ("3 ans") and may be Latin inside Arabic. Wraps, never cut. */}
              <p className="break-words text-sm text-muted-foreground">
                {[t(`species.${pet.species}`), kind, pet.age].filter(Boolean).map((part, i) => (
                  <span key={i}>
                    {i > 0 && <span aria-hidden="true"> · </span>}
                    <bdi>{part}</bdi>
                  </span>
                ))}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("request.summary.pet")}</p>
          )}
        </div>
      </div>

      {/* The tear line of a pass. */}
      <div aria-hidden="true" className="border-t-2 border-dashed border-border" />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 py-4">
        {segments.map(({ key, label, value, icon: Icon }) => (
          <div key={key} className="min-w-0">
            <dt className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {label}
            </dt>
            <dd className={cn("mt-1 text-ui font-semibold text-foreground", key === "rate" && "tabular-nums")}>
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>

      {/* What the owner said about THIS animal. Collected on the pet screen
          under an explicit promise that it helps a sitter judge whether they
          can take it — so it has to arrive. */}
      {pet && (
        <div className="space-y-4 rounded-lg bg-muted p-4">
          {facts.length > 0 && (
            <div>
              <Heading className="text-ui font-semibold text-foreground">
                {t("request.summary.aboutPet", { name: isolate(pet.name) })}
              </Heading>
              <dl className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2">
                {facts.map((fact) => (
                  <div key={fact.key} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 sm:block">
                    <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                    <dd className="text-ui text-foreground">
                      <bdi>{fact.value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {/* The needs travel with the request: they are what a sitter most
              needs in order to answer honestly. */}
          <HealthFacts pet={pet} heading={headingLevel} />
          {needs && (
            <div>
              <Heading className="text-ui font-semibold text-foreground">{t("request.summary.needs")}</Heading>
              <p dir="auto" className="mt-1.5 max-w-[64ch] whitespace-pre-line text-base leading-relaxed text-foreground">{needs}</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
