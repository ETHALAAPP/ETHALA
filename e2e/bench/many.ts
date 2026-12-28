/* ---------------------------------------------------------------------------
   MANY EXAMPLES — for measuring only. Never part of the application.

   The build of `e2e/bench/build.mjs` puts these in the place of the examples of
   `src/data`; how many is asked by the page itself before it starts
   (`globalThis.__ETHALA_BENCH__ = { sitters: 500 }`), so one build serves every
   size. Without it, the examples are the application's own.

   The same number always gives the same people, in the same order: the first
   ones are the application's own examples, the others are made from them, with
   names, places, prices and lengths of text that vary as they do in life —
   short cards, long ones, every number of services.
   ------------------------------------------------------------------------ */
import { WILAYAS, communesOf } from "@/data/algeria";
import { serviceFits } from "@/data/animal-catalogue";
import type { CareType, Localized, Species } from "@/data/types";

type Asked = { sitters?: number; posts?: number };
const asked = (what: keyof Asked, or: number) => Math.max(0, Number((globalThis as { __ETHALA_BENCH__?: Asked }).__ETHALA_BENCH__?.[what] ?? or));

const FIRST = ["Amina", "Karim", "Sarah", "Youcef", "Nadia", "Yasmine", "Lyna", "Mehdi", "Rania", "Sofiane", "Imene", "Walid", "Meriem", "Anis", "Kahina", "Bilal", "Ines", "Reda", "Samia", "Nassim",
  "Abderrahmane", "Lina", "Omar", "Assia", "Hichem", "Fatima-Zohra", "Tarek", "Selma", "Ilyes", "Dounia", "Ryad", "Hanane", "Farid", "Wassila", "Zinedine", "Nour", "Said", "Malika", "Adel", "Chahinez"];
const LETTERS = "ABCDFGHKLMNORSTZ";
/* Half of them in the four large cities, the others everywhere. */
const CITIES = ["alger", "alger", "alger", "oran", "oran", "constantine", "annaba"];
const placeOf = (i: number) => {
  const wilaya = i % 2 ? CITIES[(i >> 1) % CITIES.length] : WILAYAS[(i * 7) % WILAYAS.length].id;
  const communes = communesOf(wilaya);
  return { wilayaCode: wilaya, communeCode: communes.length && i % 9 ? communes[(i * 13) % communes.length].id : "" };
};

const each = (text: Localized, change: (words: string) => string): Localized =>
  Object.fromEntries(Object.entries(text).map(([lng, words]) => [lng, change(words)])) as Localized;
/** Short, as written, or long: one, two, or as many lines as a card gives. */
const length = (i: number, text: Localized, more: Localized): Localized =>
  i % 3 === 0 ? each(text, (words) => words.split(/[,،:]/)[0].trim() + ".")
    : i % 3 === 1 ? text
      : Object.fromEntries(Object.keys(text).map((lng) => [lng, `${text[lng as keyof Localized]} ${more[lng as keyof Localized]}`])) as Localized;

/** One, two or three services — a walk only from who takes an animal that is walked. */
const servicesOf = (i: number, species: readonly Species[]): CareType[] => {
  const all: CareType[] = species.some((one) => serviceFits(one, "walk")) ? ["boarding", "walk", "atOwner"] : ["boarding", "atOwner"];
  return all.filter((_, k) => k === i % all.length || k <= ((i * 5) % 4) - 1);
};
const RATE: Record<string, number> = { boarding: 1500, walk: 500, atOwner: 1100 };

type SitterSeed = { id: string; publicName: string; headline: Localized; acceptedSpecies: Species[]; services: CareType[]; rates: Partial<Record<CareType, number>>; publicLocation?: unknown };
export function manySitters<T extends SitterSeed>(seeds: T[]): T[] {
  return Array.from({ length: asked("sitters", seeds.length) }, (_, i) => {
    const seed = seeds[i % seeds.length];
    if (i < seeds.length) return seed;
    const services = servicesOf(i, seed.acceptedSpecies);
    return {
      ...seed, ...placeOf(i),
      id: `sitter-${i}`,
      publicName: `${FIRST[(i * 11) % FIRST.length]} ${LETTERS[i % LETTERS.length]}.`,
      headline: length(i, seed.headline, seeds[(i + 3) % seeds.length].headline),
      services,
      rates: Object.fromEntries(services.map((service) => [service, RATE[service] + ((i * 37) % 9) * 50])),
      publicLocation: undefined,
    };
  });
}

type ReviewSeed = { id: string; sitterId: string };
/** None, one, two or three for each person made here; the examples keep theirs. */
export function manyReviews<T extends ReviewSeed>(seeds: T[]): T[] {
  const made = Array.from({ length: asked("sitters", 0) }, (_, i) => i).slice(8)
    .flatMap((i) => Array.from({ length: (i * 7) % 4 }, (_, k) => ({ ...seeds[(i + k) % seeds.length], id: `review-${i}-${k}`, sitterId: `sitter-${i}` })));
  return [...seeds, ...made];
}

type PostSeed = { id: string; wilayaCode: string; communeCode: string };
/** The same for the published requests a pet-sitter reads. */
export function manyPosts<T extends PostSeed>(seeds: T[]): T[] {
  return Array.from({ length: asked("posts", seeds.length) }, (_, i) =>
    i < seeds.length ? seeds[i] : { ...seeds[i % seeds.length], ...placeOf(i), id: `post-${i}` });
}
