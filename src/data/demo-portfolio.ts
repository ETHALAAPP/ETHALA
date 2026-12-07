/* ---------------------------------------------------------------------------
   DEMONSTRATION CARE PORTFOLIO.

   WHY THERE ARE NO PHOTOGRAPHS HERE.

   A care portfolio is a photographic feature, and ETHALA has no consented
   photography. Filling it with stock images of other people's dogs would be
   the anti-pattern §21 and §40 name — and it would be worse here than
   anywhere else in the product, because the entire purpose of the portfolio is
   to be *evidence*. A fabricated proof is not a weaker proof; it is the
   opposite of one.

   So each fixture item carries what a real one would carry MINUS the image:
   the activity, the species, the sitter's own caption, the date and the
   consent state. The screen renders that and says plainly that the photographs
   are the part this demonstration does not have. When real consented images
   exist, they drop into `imageUrl` and nothing else changes.

   CONSENT STATES ARE EXERCISED ON PURPOSE. Two of these are not `public`, so
   the filtering in `publicItemsFor` is doing visible work rather than being
   dead code that happens to compile. A withdrawn item is kept as a record
   rather than deleted, because "they changed their mind" and "it was never
   asked" are different facts.
   ------------------------------------------------------------------------ */

import type { PortfolioItem } from "./portfolio";
import { addDays, toISODate, today } from "@/utils/dates";

type PortfolioSeed = Omit<PortfolioItem, "createdAt" | "isDemoFixture"> & { daysAgo: number };

const SEEDS: PortfolioSeed[] = [
  {
    id: "p-amina-1",
    sitterId: "amina-b",
    species: "dog",
    activity: "homeStay",
    caption: {
      en: "Sleeping spot in the hallway, away from the front door so nobody is disturbed coming in.",
      fr: "Le coin de couchage dans l’entrée, à l’écart de la porte pour que personne ne le dérange en rentrant.",
      ar: "ركن النوم في المدخل، بعيداً عن الباب حتى لا يزعجه أحد عند الدخول.",
    },
    consent: "public",
    daysAgo: 20,
  },
  {
    id: "p-amina-2",
    sitterId: "amina-b",
    species: "dog",
    activity: "walk",
    caption: {
      en: "The morning route along the quiet side of the neighbourhood, about forty minutes.",
      fr: "Le parcours du matin, du côté calme du quartier, environ quarante minutes.",
      ar: "مسار الصباح في الجهة الهادئة من الحي، نحو أربعين دقيقة.",
    },
    consent: "public",
    daysAgo: 46,
  },
  {
    id: "p-amina-3",
    sitterId: "amina-b",
    species: "dog",
    activity: "play",
    caption: {
      en: "In the yard with my own dog. Not shown publicly — the owner has not been asked.",
      fr: "Dans la cour avec mon propre chien. Non publié : le propriétaire n’a pas été sollicité.",
      ar: "في الفناء مع كلبي. غير منشور: لم يُستأذن المالك.",
    },
    consent: "consent_requested",
    daysAgo: 8,
  },

  {
    id: "p-sarah-1",
    sitterId: "sarah-m",
    species: "cat",
    activity: "careSetup",
    caption: {
      en: "How I leave things after an evening visit: fresh water, litter done, curtain left open.",
      fr: "Ce que je laisse après une visite du soir : eau fraîche, litière faite, rideau ouvert.",
      ar: "ما أتركه بعد زيارة المساء: ماء نظيف، رمل مُنظَّف، وستارة مفتوحة.",
    },
    consent: "public",
    daysAgo: 15,
  },
  {
    id: "p-sarah-2",
    sitterId: "sarah-m",
    species: "cat",
    activity: "enrichment",
    caption: {
      en: "Ten minutes of play at the end of each visit, so the flat is not only about food.",
      fr: "Dix minutes de jeu à la fin de chaque visite, pour que l’appartement ne se résume pas à la gamelle.",
      ar: "عشر دقائق من اللعب في نهاية كل زيارة، حتى لا تكون الشقة مجرد وعاء طعام.",
    },
    consent: "public",
    daysAgo: 37,
  },
  {
    id: "p-sarah-3",
    sitterId: "sarah-m",
    species: "cat",
    activity: "feeding",
    caption: {
      en: "An owner asked me to take this down after their stay ended.",
      fr: "Un propriétaire m’a demandé de le retirer après la fin de la garde.",
      ar: "طلب مني مالك حذفه بعد انتهاء الحضانة.",
    },
    consent: "consent_withdrawn",
    daysAgo: 90,
  },

  {
    id: "p-nadia-1",
    sitterId: "nadia-l",
    species: "cat",
    activity: "homeStay",
    caption: {
      en: "The upstairs room I use when a cat needs to be kept away from the dogs.",
      fr: "La pièce à l’étage que j’utilise quand un chat doit rester à l’écart des chiens.",
      ar: "الغرفة العلوية التي أستعملها حين يجب إبعاد قطة عن الكلاب.",
    },
    consent: "public",
    daysAgo: 11,
  },
  {
    id: "p-nadia-2",
    sitterId: "nadia-l",
    species: "dog",
    activity: "careSetup",
    caption: {
      en: "The garden gate and the latch, so owners can see how it closes before they leave.",
      fr: "Le portail du jardin et son loquet, pour que les propriétaires voient comment il ferme avant de partir.",
      ar: "بوابة الحديقة ومزلاجها، ليرى المالكون كيف تُغلق قبل مغادرتهم.",
    },
    consent: "public",
    daysAgo: 30,
  },

  {
    id: "p-karim-1",
    sitterId: "karim-b",
    species: "dog",
    activity: "walk",
    caption: {
      en: "Late afternoon walk. Three a day, always the same times.",
      fr: "Promenade de fin d’après-midi. Trois par jour, toujours aux mêmes heures.",
      ar: "نزهة آخر النهار. ثلاث في اليوم، دائماً في المواعيد نفسها.",
    },
    consent: "public",
    daysAgo: 5,
  },
];

export const DEMO_PORTFOLIO: PortfolioItem[] = SEEDS.map(({ daysAgo, ...seed }) => ({
  ...seed,
  createdAt: toISODate(addDays(today(), -daysAgo)),
  isDemoFixture: true,
}));
