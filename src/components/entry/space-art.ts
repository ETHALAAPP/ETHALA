import ownerArt600 from "@/assets/illustrations/journeys/owner-600.webp";
import ownerArt1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import type { Workspace } from "@/data/workspace";
import { fetchPicture } from "@/lib/seen-images";

/* One picture per space, on that space's ground. Never mirrored. */
export const SPACE_ART: Record<Workspace, { src: string; srcSet: string; height: number }> = {
  owner: { src: ownerArt1200, srcSet: `${ownerArt600} 600w, ${ownerArt1200} 1200w`, height: 831 },
  sitter: { src: sitterArt1200, srcSet: `${sitterArt600} 600w, ${sitterArt1200} 1200w`, height: 992 },
};

/** How wide they are drawn in Compte. */
export const COMPACT_SIZES = "(min-width: 640px) 320px, 45vw";

/** Compte always shows both: here before it is, they do not arrive under the
    finger that turns to it. */
export const fetchSpaceArt = () =>
  Promise.all(Object.values(SPACE_ART).map(({ src, srcSet }) => fetchPicture(src, srcSet, COMPACT_SIZES)));
