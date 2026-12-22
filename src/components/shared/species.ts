import { PawOutline } from "@/components/icons/ethala-icons";
import { Bird, Cat, Dog, Fish, Rabbit, Rat, Turtle, Worm, createLucideIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { PetCategory } from "@/data/types";
import { ANIMAL_ART } from "@/components/illustrations/animal-art";

const OtherAnimal = createLucideIcon("OtherAnimal", [
  ["image", { href: ANIMAL_ART.other.small, width: "24", height: "24", key: "paw" }],
]);

/**
 * One small icon per category, defined once — for chips and dense rows where
 * the catalogue illustration would be too large. A `Record` keyed on the
 * union fails to compile when a category is added, rather than rendering a
 * dog beside the word « lapin ». Categories Lucide has no drawing for use the
 * paw; the name is always written beside it.
 */
export const SPECIES_ICON: Record<PetCategory, LucideIcon> = {
  dog: Dog,
  cat: Cat,
  bird: Bird,
  parrot: Bird,
  rabbit: Rabbit,
  guineaPig: PawOutline,
  hamster: PawOutline,
  mouse: Rat,
  ferret: PawOutline,
  fish: Fish,
  turtle: Turtle,
  snake: Worm,
  chameleon: PawOutline,
  other: OtherAnimal,
};
