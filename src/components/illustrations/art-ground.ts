import { PET_CATEGORIES, type PetCategory } from "@/data/types";

/** The ground every illustration is painted on since ETHALA 1.0 — the owner
    beige #F5E7D6 (`--sand`) — shown while an image loads. */
export const ART_GROUND = "bg-sand";

/** One warm ground for every category now that the artwork carries its own. */
export const SPECIES_TILE: Record<PetCategory, string> = Object.fromEntries(
  PET_CATEGORIES.map((category) => [category, ART_GROUND]),
) as Record<PetCategory, string>;

