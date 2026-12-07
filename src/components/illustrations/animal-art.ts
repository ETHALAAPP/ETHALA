/* The animal illustrations, by category (ETHALA 1.0): one map for the
   portraits and for the map markers of published requests. */
import type { PetCategory } from "@/data/types";

import chameleon192 from "@/assets/illustrations/animals/chameleon-192.webp";
import chameleon384 from "@/assets/illustrations/animals/chameleon-384.webp";
import cat192 from "@/assets/illustrations/animals/cat-192.webp";
import cat384 from "@/assets/illustrations/animals/cat-384.webp";
import bird192 from "@/assets/illustrations/animals/bird-192.webp";
import bird384 from "@/assets/illustrations/animals/bird-384.webp";
import dog192 from "@/assets/illustrations/animals/dog-192.webp";
import dog384 from "@/assets/illustrations/animals/dog-384.webp";
import ferret192 from "@/assets/illustrations/animals/ferret-192.webp";
import ferret384 from "@/assets/illustrations/animals/ferret-384.webp";
import fish192 from "@/assets/illustrations/animals/fish-192.webp";
import fish384 from "@/assets/illustrations/animals/fish-384.webp";
import guineaPig192 from "@/assets/illustrations/animals/guinea-pig-192.webp";
import guineaPig384 from "@/assets/illustrations/animals/guinea-pig-384.webp";
import hamster192 from "@/assets/illustrations/animals/hamster-192.webp";
import hamster384 from "@/assets/illustrations/animals/hamster-384.webp";
import mouse192 from "@/assets/illustrations/animals/mouse-192.webp";
import mouse384 from "@/assets/illustrations/animals/mouse-384.webp";
import parrot192 from "@/assets/illustrations/animals/parrot-192.webp";
import parrot384 from "@/assets/illustrations/animals/parrot-384.webp";
import rabbit192 from "@/assets/illustrations/animals/rabbit-192.webp";
import rabbit384 from "@/assets/illustrations/animals/rabbit-384.webp";
import snake192 from "@/assets/illustrations/animals/snake-192.webp";
import snake384 from "@/assets/illustrations/animals/snake-384.webp";
import turtle192 from "@/assets/illustrations/animals/turtle-192.webp";
import turtle384 from "@/assets/illustrations/animals/turtle-384.webp";
import other192 from "@/assets/illustrations/animals/other-192.webp";
import other384 from "@/assets/illustrations/animals/other-384.webp";

export const ANIMAL_ART: Record<PetCategory, { small: string; large: string }> = {
  dog: { small: dog192, large: dog384 },
  cat: { small: cat192, large: cat384 },
  bird: { small: bird192, large: bird384 },
  parrot: { small: parrot192, large: parrot384 },
  rabbit: { small: rabbit192, large: rabbit384 },
  guineaPig: { small: guineaPig192, large: guineaPig384 },
  hamster: { small: hamster192, large: hamster384 },
  mouse: { small: mouse192, large: mouse384 },
  ferret: { small: ferret192, large: ferret384 },
  fish: { small: fish192, large: fish384 },
  turtle: { small: turtle192, large: turtle384 },
  snake: { small: snake192, large: snake384 },
  chameleon: { small: chameleon192, large: chameleon384 },
  other: { small: other192, large: other384 },
};
