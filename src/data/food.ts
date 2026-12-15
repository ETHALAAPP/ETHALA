import type { SitterProfile } from "@/data/types";

/** Whether the sitter supplies the animal's food — the one three-state answer
    the map cartouche, the list row and the profile all read (ETHALA 1.5,
    Gate B). The sitter's declaration (`foodProvided`) wins; without one, the
    feeding plan answers; with neither, it is « non renseigné ». An unknown is
    never drawn or worded as « non fournie ». */
export type FoodOffer = "provided" | "notProvided" | "unspecified";

/** In the order a key lists them. */
export const FOOD_OFFERS: readonly FoodOffer[] = ["provided", "notProvided", "unspecified"];

export const FOOD_LABEL_KEY: Readonly<Record<FoodOffer, string>> = {
  provided: "ethala14.food.provided",
  notProvided: "ethala14.food.notProvided",
  unspecified: "ethala14.food.unspecified",
};

export function foodOffer(sitter: Pick<SitterProfile, "foodProvided" | "care">): FoodOffer {
  const declared = sitter.foodProvided ?? (sitter.care.feeding ? sitter.care.feeding === "sitterProvides" : null);
  if (declared === true) return "provided";
  if (declared === false) return "notProvided";
  return "unspecified";
}
