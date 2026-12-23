import type { SitterProfile } from "@/data/types";

/** Whether the sitter supplies the animal's food — the one three-state answer
    the map cartouche, the list row and the profile all read (ETHALA 1.5,
    Gate B). The one question is `foodProvided`; without an answer it is
    « non renseigné », never drawn or worded as « non fournie ». */
export type FoodOffer = "provided" | "notProvided" | "unspecified";

export const FOOD_LABEL_KEY: Readonly<Record<FoodOffer, string>> = {
  provided: "ethala14.food.provided",
  notProvided: "ethala14.food.notProvided",
  unspecified: "ethala14.food.unspecified",
};

export function foodOffer(sitter: Pick<SitterProfile, "foodProvided">): FoodOffer {
  if (sitter.foodProvided === true) return "provided";
  if (sitter.foodProvided === false) return "notProvided";
  return "unspecified";
}
