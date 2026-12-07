/* ---------------------------------------------------------------------------
   THE SITTER'S FEED (ETHALA 1.0 §6) — which published requests a sitter
   sees, in which order, under which tab.

   Two tabs, one rule each:

     Pour vous   requests inside the sitter's OWN declarations: an animal
                 they accept (confirmed, or « à confirmer » when the owner
                 did not give the breed), a service they offer, dates they
                 did not declare unavailable;
     Toutes      every open request, each with what does not fit said in
                 words. Nothing is hidden, and nothing pushes a sitter to
                 widen what they accept to see more.

   Fitting is never « disponible »: not having declared dates busy confirms
   nothing about them.

   The filters (animal, service, dates, maximum distance) and the place
   apply to both tabs and to list and map alike; everything lives in the
   address. A distance is an ORDER between chef-lieux, estimated, never a
   measured distance to anybody's home.
   ------------------------------------------------------------------------ */

import { compatibility, compatibilityRank, type Compatibility } from "./compatibility";
import { compareProximity, petRef, proximity, type Origin, type Proximity } from "./criteria";
import { offeredServices, overlapsDeclaredUnavailable } from "./offer";
import { acceptsProposals, type CarePost } from "./publications";
import { CARE_TYPES, SPECIES, type CareType, type DateRange, type PetCategory, type SitterProfile } from "./types";
import { isISODate } from "@/utils/dates";
import { getWilaya, getWilayaOfCommune, normalizeCommuneId } from "./algeria";

export type FeedTab = "forYou" | "all";
export const FEED_TABS: readonly FeedTab[] = ["forYou", "all"];

/** « Distance maximale », as tiers of the proximity order. `100` and `300`
    are kilometres between chef-lieux — an estimate, said so on screen. */
export type FeedDistance = "commune" | "wilaya" | "100" | "300";
export const FEED_DISTANCES: readonly FeedDistance[] = ["commune", "wilaya", "100", "300"];

export type FeedCriteria = {
  tab: FeedTab;
  species: PetCategory | null;
  care: CareType | null;
  dates: DateRange | null;
  distance: FeedDistance | null;
  /** The place: the device position, or a zone; neither = the profile's. */
  near: boolean;
  wilaya: string | null;
  commune: string | null;
};

export const EMPTY_FEED: FeedCriteria = {
  tab: "forYou",
  species: null,
  care: null,
  dates: null,
  distance: null,
  near: false,
  wilaya: null,
  commune: null,
};

export function parseFeed(params: URLSearchParams): FeedCriteria {
  const one = <T extends string>(key: string, allowed: readonly T[]): T | null => {
    const v = params.get(key);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : null;
  };
  const from = params.get("from");
  const to = params.get("to");
  const near = params.get("near") === "1";
  /* The place is checked against the reference geography, as the owner's
     criteria are: an unknown wilaya or commune is no place, and a commune
     brings its own wilaya, so the two can never disagree. */
  const commune = near ? null : normalizeCommuneId(params.get("commune"));
  const wilaya = near ? null : commune ? (getWilayaOfCommune(commune)?.id ?? null) : (getWilaya(params.get("wilaya"))?.id ?? null);
  const distance = one("dist", FEED_DISTANCES);
  return {
    tab: params.get("tab") === "all" ? "all" : "forYou",
    species: one("species", SPECIES),
    care: one("care", CARE_TYPES),
    dates: isISODate(from) && isISODate(to) && from <= to ? { start: from, end: to } : null,
    /* « Ma commune » needs a commune to measure from: never with the device
       position or a wilaya chosen alone (`usableDistance` also covers the
       profile's own place). */
    distance: distance === "commune" && (near || (wilaya && !commune)) ? null : distance,
    near,
    wilaya,
    commune,
  };
}

/** Whether a commune is known to order from: the one chosen, or — when no
    other place is chosen — the profile's own. */
export function communeKnown(c: Pick<FeedCriteria, "near" | "wilaya" | "commune">, profileCommune: string | null): boolean {
  if (c.near) return false;
  return c.commune ? true : !c.wilaya && Boolean(profileCommune);
}

/** The criteria as they can apply: « Ma commune » without a commune to
    measure from would empty the feed behind a chip the sheet does not even
    offer, so it is dropped instead. */
export function usableDistance(c: FeedCriteria, profileCommune: string | null): FeedCriteria {
  return c.distance === "commune" && !communeKnown(c, profileCommune) ? { ...c, distance: null } : c;
}

export function feedToParams(c: FeedCriteria): Record<string, string> {
  const out: Record<string, string> = {};
  if (c.tab === "all") out.tab = "all";
  if (c.species) out.species = c.species;
  if (c.care) out.care = c.care;
  if (c.dates) {
    out.from = c.dates.start;
    out.to = c.dates.end;
  }
  if (c.distance) out.dist = c.distance;
  if (c.near) out.near = "1";
  else {
    if (c.wilaya) out.wilaya = c.wilaya;
    if (c.commune) out.commune = c.commune;
  }
  return out;
}

/** The filters in the sheet that are set — the badge on « Filtres ». */
export function feedFilterCount(c: FeedCriteria): number {
  return [c.species, c.care, c.dates, c.distance].filter((v) => v !== null).length;
}

/** Why a request is outside the sitter's own declarations, when it is. */
export type Outside = "animal" | "service" | "unavailable";

export type FeedEntry = {
  post: CarePost;
  compat: Compatibility;
  outside: Outside | null;
  proximity: Proximity;
};

/** « Pour vous » is what the sitter's own declarations cover. An animal
    outside ETHALA's list (« Autre ») is never covered — a sitter cannot
    declare it — so it stays in « Toutes », « à confirmer », and never
    reaches every sitter's « Pour vous » just because nothing rules it out. */
export function assessPost(post: CarePost, profile: SitterProfile): { compat: Compatibility; outside: Outside | null } {
  const compat = compatibility(profile, petRef(post.pet));
  const outside: Outside | null =
    compat.level === "incompatible" || (compat.level === "unknown" && compat.reason === "otherCategory")
      ? "animal"
      : !offeredServices(profile).includes(post.careType)
        ? "service"
        : overlapsDeclaredUnavailable(profile, post.dates)
          ? "unavailable"
          : null;
  return { compat, outside };
}

export function withinDistance(p: Proximity, distance: FeedDistance | null): boolean {
  switch (distance) {
    case null:
      return true;
    case "commune":
      return p.tier === 0;
    case "wilaya":
      return p.tier <= 1;
    default:
      return p.tier <= 1 || (p.tier === 2 && p.km <= Number(distance));
  }
}

const overlaps = (a: DateRange, b: DateRange) => a.start <= b.end && a.end >= b.start;

/**
 * The requests for one view of the feed, nearest first (then the better
 * fit, then the earliest start), with how many each tab holds under the
 * same filters — so a tab can say « 0 » honestly before it is opened.
 *
 * A profile with no animal declared cannot be matched: « Pour vous » is
 * empty for it (the screen says why) and « Toutes » holds everything.
 */
export function feedEntries(
  posts: readonly CarePost[],
  profile: SitterProfile,
  criteria: FeedCriteria,
  origin: Origin | null,
  todayISO: string,
): { entries: FeedEntry[]; counts: Record<FeedTab, number> } {
  const undeclared = profile.acceptedSpecies.length === 0;
  const all = posts
    .filter((post) => acceptsProposals(post, todayISO))
    .filter((post) => !criteria.species || post.pet.species === criteria.species)
    .filter((post) => !criteria.care || post.careType === criteria.care)
    .filter((post) => !criteria.dates || overlaps(post.dates, criteria.dates))
    .map((post) => ({ post, ...assessPost(post, profile), proximity: proximity(origin, post) }))
    .filter((entry) => withinDistance(entry.proximity, criteria.distance))
    .sort((a, b) => {
      const near = compareProximity(a.proximity, b.proximity);
      if (near !== 0) return near;
      const fit = compatibilityRank(a.compat) - compatibilityRank(b.compat);
      if (fit !== 0) return fit;
      return a.post.dates.start < b.post.dates.start ? -1 : a.post.dates.start > b.post.dates.start ? 1 : 0;
    });
  const forYou = undeclared ? [] : all.filter((e) => e.outside === null);
  return {
    entries: criteria.tab === "all" ? all : forYou,
    counts: { forYou: forYou.length, all: all.length },
  };
}
