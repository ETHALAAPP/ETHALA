import { useDemoSelector } from "@/state/demo/context";
import type { PetCategory } from "@/data/types";
import StoredPhoto from "@/components/shared/StoredPhoto";
import { cn } from "@/lib/utils";

import { AnimalPortrait } from "./animals";

/**
 * One animal's own picture: the photograph its owner added, else its
 * category's illustration. A request or a published post never carries the
 * photograph itself (see `stripTransientFields`): with `petId` it is read
 * from the owner's record, where it lives.
 */
export default function AnimalPicture({ species, photoUrl, petId, className, sizes, eager }: {
  species: PetCategory;
  photoUrl?: string;
  petId?: string | null;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const photo = useDemoSelector((state) => photoUrl ?? (petId ? state.pets.find((pet) => pet.id === petId)?.photoUrl : undefined));
  return photo
    ? <StoredPhoto source={photo} small={!eager} lazy={!eager} alt="" draggable={false} className={cn("block object-cover", className)} />
    : <AnimalPortrait species={species} className={className} sizes={sizes} eager={eager} />;
}
