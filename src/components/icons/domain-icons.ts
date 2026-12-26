import { Fence } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { FoodOffer } from "@/data/food";
import type { CareType, HousingType, OutdoorSpace } from "@/data/types";

import { DogWalker, FoodBowl, FoodBowlOff, FoodBowlUnknown } from "./ethala-icons";
import { Building2, DoorFrenchOpen, DoorLeftHandClosed, House, HouseLodge, Key, Tree } from "./symbols";

/* One picture per domain value, defined once — the same rule as
   `SPECIES_ICON`: a `Record` keyed on the union fails to compile when a value
   is added, instead of rendering the wrong picture beside a new word. */

/** Q11–Q13. A care is never drawn with the housing's `house` (Q32). */
export const CARE_ICON: Record<CareType, LucideIcon> = {
  boarding: HouseLodge,
  atOwner: Key,
  walk: DogWalker,
};

/** Q31–Q32. */
export const HOUSING_ICON: Record<HousingType, LucideIcon> = {
  apartment: Building2,
  house: House,
};

/** Q33–Q36. */
export const OUTDOOR_ICON: Record<OutdoorSpace, LucideIcon> = {
  none: DoorLeftHandClosed,
  balcony: DoorFrenchOpen,
  yard: Fence,
  garden: Tree,
};

/** The food a sitter supplies, by shape (Q14–Q16): one icon per `FoodOffer`. */
export const FOOD_ICON: Record<FoodOffer, LucideIcon> = {
  provided: FoodBowl,
  notProvided: FoodBowlOff,
  unspecified: FoodBowlUnknown,
};
