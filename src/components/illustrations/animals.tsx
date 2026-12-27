import type { PetCategory } from "@/data/types";
import { ANIMAL_ART } from "./animal-art";
import { ART_GROUND } from "./art-ground";
import { arriving } from "@/lib/seen-images";
import { cn } from "@/lib/utils";

/** Decorative catalogue art. AnimalPicture handles personal photos separately. */
export function AnimalPortrait({
  species,
  className,
  tile = true,
  sizes = "(min-width: 768px) 160px, 33vw",
  eager = false,
}: {
  species: PetCategory;
  className?: string;
  tile?: boolean;
  sizes?: string;
  /** For the first screen's images; everything else loads lazily. */
  eager?: boolean;
}) {
  const art = ANIMAL_ART[species];
  return (
    <span
      data-portrait={species}
      aria-hidden="true"
      className={cn("relative block overflow-hidden", tile && ART_GROUND, className)}
    >
      <img
        {...arriving(art.small, !eager, art.small === art.large ? undefined : sizes)}
        src={art.small}
        srcSet={art.small === art.large ? undefined : `${art.small} 192w, ${art.large} 384w`}
        sizes={sizes}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-contain"
        style={{ scale: String(art.scale) }}
      />
    </span>
  );
}
