import type { ImgHTMLAttributes } from "react";

import type { PetCategory } from "@/data/types";
import { ANIMAL_ART } from "./animal-art";
import { ART_GROUND } from "./art-ground";
import { cn } from "@/lib/utils";


/* ---------------------------------------------------------------------------
   ETHALA ANIMAL ILLUSTRATIONS (1.7, regrounded in 1.0).

   The supplied catalogue artwork (`Images.zip`, delivered with the 1.7
   brief): one rendered figure per category. ETHALA 1.0 moved every ground
   from the original yellow sand to the owner beige #F5E7D6 — the animal was
   cut out with a learned matte and only the ground recoloured, contact
   shadows kept as a ratio of the old ground, the animal untouched. « Autre »
   is a matte terracotta clay paw (#A84F32: four toe pads and the main pad)
   rendered for 1.0 on the same ground and framing. WebP at two sizes (192
   and 384 px, 2–8 KB each) so a phone downloads the size it draws.

   These are ILLUSTRATIONS OF A CATEGORY, never a person's animal: an owner's
   own photograph is a separate field (`pet.photoUrl`) and always wins where
   it exists. Decorative here — the category is always named in text beside
   the picture — so every image has an empty alt.

   The sand of the artwork is the « living things » warmth of the system:
   never a control colour. Selection on a card is the teal ring and check.
   ------------------------------------------------------------------------ */

const ART = ANIMAL_ART;

/**
 * One category's illustration. `sizes` tells the browser how wide it is
 * drawn so it picks 192 or 384; the default suits a card three to a row on a
 * phone. « Autre » is the clay paw, framed like the animals.
 */
export function AnimalPortrait({
  species,
  className,
  tile = true,
  sizes = "(min-width: 768px) 160px, 33vw",
  eager = false,
  ...rest
}: {
  species: PetCategory;
  tile?: boolean;
  sizes?: string;
  /** For the first screen's images; everything else loads lazily. */
  eager?: boolean;
} & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "alt">) {
  const art = ART[species];
  return (
    <img
      src={art.small}
      srcSet={art.small === art.large ? undefined : `${art.small} 192w, ${art.large} 384w`}
      sizes={sizes}
      alt=""
      aria-hidden="true"
      width={192}
      height={192}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("block object-cover", tile && ART_GROUND, className)}
      {...rest}
    />
  );
}
