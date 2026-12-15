import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { getDemoSitter } from "@/data/demo-sitters";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import type { SitterProfile } from "@/data/types";

/* ETHALA 1.5 (Gate B) — the food icon on a map cartouche, a list row and the
   profile reads ONE three-state answer. « Non renseigné » is never drawn as
   « non fournie ». */

const base = (): SitterProfile => {
  const sitter = getDemoSitter("amina-b");
  assert.ok(sitter, "the demo sitter exists");
  return sitter;
};

const withFood = (foodProvided: boolean | null | undefined, feeding?: SitterProfile["care"]["feeding"]): SitterProfile => {
  const sitter = base();
  return { ...sitter, foodProvided, care: { ...sitter.care, feeding } };
};

describe("foodOffer", () => {
  test("the sitter's own declaration wins", () => {
    assert.equal(foodOffer(withFood(true, "ownerFoodAndRoutine")), "provided");
    assert.equal(foodOffer(withFood(false, "sitterProvides")), "notProvided");
  });

  test("without a declaration, the feeding plan answers", () => {
    assert.equal(foodOffer(withFood(undefined, "sitterProvides")), "provided");
    assert.equal(foodOffer(withFood(null, "ownerFoodOwnRoutine")), "notProvided");
  });

  test("nothing declared is « non renseigné », never « non fournie »", () => {
    assert.equal(foodOffer(withFood(undefined, undefined)), "unspecified");
    assert.equal(foodOffer(withFood(null, undefined)), "unspecified");
  });

  test("each state has its own existing label", () => {
    assert.deepEqual(FOOD_LABEL_KEY, {
      provided: "ethala14.food.provided",
      notProvided: "ethala14.food.notProvided",
      unspecified: "ethala14.food.unspecified",
    });
  });
});
