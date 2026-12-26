import { Bird as Parrot, Rat, Worm } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Bird, Cat, Dog, Fish, Hare, Lizard, Pawprint, Tortoise } from "@/components/icons/symbols";
import type { PetCategory } from "@/data/types";

/**
 * One small icon per category, defined once (Q17–Q28) — for chips and dense
 * rows where the catalogue illustration would be too large. A `Record` keyed
 * on the union fails to compile when a category is added, rather than
 * rendering a dog beside the word « lapin ». The categories without a drawing
 * of their own use the paw; the name is always written beside it. A parrot
 * keeps its own bird, so it is never taken for « Oiseau ».
 */
export const SPECIES_ICON: Record<PetCategory, LucideIcon> = {
  dog: Dog,
  cat: Cat,
  bird: Bird,
  parrot: Parrot,
  rabbit: Hare,
  guineaPig: Pawprint,
  hamster: Pawprint,
  mouse: Rat,
  ferret: Pawprint,
  fish: Fish,
  turtle: Tortoise,
  snake: Worm,
  chameleon: Lizard,
  other: Pawprint,
};
