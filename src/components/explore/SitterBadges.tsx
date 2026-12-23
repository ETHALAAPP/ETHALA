import { useTranslation } from "react-i18next";
import { CARE_ICON } from "@/components/icons/domain-icons";
import { FoodIcon } from "@/components/sitter/FoodOffering";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import { serviceFits } from "@/data/animal-catalogue";
import { offeredServices } from "@/data/offer";
import { CARE_TYPES, isPetCategory, type SitterProfile, type CareType } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDZD } from "@/utils/format";
import { Link } from "react-router-dom";
import "./explore-row.css";


export function FoodBadge({ sitter }: { sitter: SitterProfile }) {
  const { t } = useTranslation();
  const offer = foodOffer(sitter);
  return (
    <span data-food={offer} className={cn(
      "inline-flex max-w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-black",
      /* Provided: the map pins' yellow. Not provided or not said: light grey. */
      offer === "provided" ? "bg-[var(--food-provided-yellow)]" : "bg-[#E7E9E8]",
    )}>
      <FoodIcon offer={offer} />
      {offer === "unspecified" ? t("search.card.foodUnknown") : t(FOOD_LABEL_KEY[offer])}
    </span>
  );
}

export function ServiceBadges({ sitter, care, search, onRate, titled = false }: {
  sitter: SitterProfile;
  care: CareType | null;
  search?: string;
  onRate?: (element: HTMLElement, service: CareType) => void;
  titled?: boolean;
}) {
  const { t } = useTranslation();
  const offered = offeredServices(sitter);
  const services = CARE_TYPES.filter(service => offered.includes(service));
  const primary = care && services.includes(care) ? care : services[0];

  return services.map(service => {
    const badge = <RateBadge key={service} sitter={sitter} service={service} primary={primary === service} search={search} onRate={onRate} />;
    return titled ? (
        <li key={service} className="profile-service flex items-center justify-between gap-3">
        <span className="text-ui font-medium">{t(`care.${service}`)}</span>
        {badge}
      </li>
    ) : badge;
  });
}

export function RateBadge({ sitter, service, primary, search, onRate }: {
  sitter: SitterProfile;
  service: CareType;
  primary: boolean;
  onRate?: (element: HTMLElement, service: CareType) => void;
  search?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const walkMinutes = sitter.serviceDurations?.walk ?? sitter.care.dog.walkMinutes;
  const Icon = CARE_ICON[service];
  const amount = sitter.rates[service]!;
  const params = new URLSearchParams(search);
  const species = params.get("species");
  if (isPetCategory(species) && !serviceFits(species, service)) {
    params.delete("species");
    params.delete("kind");
  }
  params.set("care", service);
  const props = {
    className: "sitter-rate",
    "data-service": service,
    "data-primary": primary || undefined,
    "data-row-rate": primary ? amount : undefined,
  };
  const content = (
    <>
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t(`search.card.${service}`)} </span>
      <span className="tabular-nums">
        <strong className="font-medium">{formatDZD(amount, lng)}</strong>
        <span className="inline-block whitespace-nowrap text-xs">{service === "walk" && walkMinutes
          ? `/${walkMinutes} ${t("admission.duration.minutes")}`
          : `/${t(`search.card.${service}Unit`)}`}</span>
      </span>
    </>
  );
  if (onRate) return (
    <button type="button" {...props} onClick={event => onRate(event.currentTarget, service)}>
      {content}
    </button>
  );
  params.set("booking", "when");
  return search === undefined ? (
    <span {...props}>{content}</span>
  ) : (
    <Link {...props} state={{ fromRate: true }} to={{ pathname: "/sitters/" + sitter.id, search: params.toString() }}>
      {content}
    </Link>
  );
}
