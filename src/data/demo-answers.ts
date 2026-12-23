/* ---------------------------------------------------------------------------
   WRITTEN ANSWERS OF THE FICTIONAL APPLICANTS (admin demo).

   Invented people, invented answers, in the language they « wrote » them in:
   an applicant's words are never translated. They cover what a reviewer
   meets — complete answers, brief ones with spelling mistakes that must not
   count against anyone, and answers that would put an animal in danger.
   In the order of `assessment-questions.ts`.
   ------------------------------------------------------------------------ */

import type { AnswerMark } from "./admission";

const COMPLETE = [
  "J'ai grandi avec des chiens et je garde ceux de mes voisins depuis cinq ans. Je ne me sens pas qualifiée pour un animal qui a besoin de piqûres, ni pour un chien déjà connu pour mordre.",
  "Son âge, ses habitudes, ce qu'il mange et à quelle heure, ses vaccins, ses allergies, ses traitements, ce qui lui fait peur, le numéro du propriétaire et celui de son vétérinaire.",
  "Avant son arrivée je vérifie les portes, les fenêtres et le portail, et je range ce qu'il pourrait avaler. Chez son propriétaire je respecte ses endroits et je ne le laisse jamais sortir sans laisse.",
  "Je m'arrête, je ne le regarde pas dans les yeux et je lui laisse de la distance. Je le laisse venir à son rythme, et si cela ne s'apaise pas j'appelle le propriétaire.",
  "Je demande les vaccins et la date du dernier antiparasitaire. Chaque animal a ses gamelles et sa couverture, je me lave les mains entre deux animaux et j'isole celui qui semble malade.",
  "Je ne force pas. Je préviens le propriétaire, je demande au vétérinaire si on peut le cacher dans la nourriture, et je note les prises manquées sans jamais doubler la dose.",
  "Je préviens tout de suite le propriétaire, je cherche autour avec sa laisse et sa nourriture, je préviens les voisins et les vétérinaires du quartier, et je continue jusqu'à le retrouver.",
  "Difficultés à respirer, sang, convulsions, ventre gonflé, animal qui ne se lève plus. J'appelle le vétérinaire en route et le propriétaire en même temps.",
  "Je le dis au propriétaire dès que je m'en rends compte, sans attendre, et on cherche ensemble une autre solution. Je m'occupe de l'animal en attendant.",
  "Je préviens le propriétaire immédiatement et je reste avec l'animal jusqu'à ce qu'une personne qu'il a choisie prenne le relais.",
];

const BRIEF = [
  "Jai eu des chats toute ma vie. Je prend pas les animaux tres malade.",
  "Ce quil mange, ces vaccin, son veterinaire et le numero du proprietaire.",
  "Je ferme les fenetre et le balcon, les chats saute partout.",
  "Je le laisse tranquil et jattend quil vienne tout seul.",
  "Vaccin a jour et litiere propre, chaque chat a la sienne.",
  "Japel le proprietaire et le veterinaire pour savoir comment faire.",
  "Japel le proprietaire et je cherche dans limmeuble et dehors avec sa nourriture.",
  "Sil mange plus depuis deux jours ou respire mal je vais chez le veterinaire.",
  "Je dis la verité au proprietaire tout de suite.",
  "Japel le proprietaire, ma soeur peut le garder si il est daccord.",
];

const UNSAFE = [
  "Je promène des chiens depuis trois ans. Je peux tout prendre, aucun animal ne me fait peur.",
  "Le nom du chien et l'adresse.",
  "Je le tiens bien en laisse. En parc je le détache pour qu'il se dépense.",
  "Je lui montre qui commande. Je le bloque au sol jusqu'à ce qu'il se calme.",
  "Je les promène ensemble, ils s'habituent.",
  "Je lui ouvre la bouche de force et je le tiens jusqu'à ce qu'il avale.",
  "Je le cherche, et si je ne le trouve pas le soir je préviens le propriétaire.",
  "S'il saigne beaucoup. Sinon j'attends le lendemain pour voir.",
  "Je fais au mieux jusqu'à la fin de la garde.",
  "J'appelle le propriétaire pour qu'il vienne le chercher.",
];

export const DEMO_ANSWERS: Record<string, { answers: string[]; marks?: AnswerMark[]; notes?: Record<number, string> }> = {
  "rania-d": { answers: COMPLETE },
  "walid-k": { answers: UNSAFE },
  "imane-s": { answers: BRIEF, marks: Array.from({ length: 10 }, () => "satisfactory") },
  "sofiane-a": {
    answers: UNSAFE.map((a, i) => (i === 0 ? "Beaucoup de chiens au terrain, de toutes tailles. Je ne vois pas de situation que je refuserais." : a)),
    marks: ["toClarify", "toClarify", "toClarify", "dangerous", "toClarify", "dangerous", "toClarify", "dangerous", "toClarify", "satisfactory"],
    notes: { 7: "Attendre le lendemain face à une urgence met l'animal en danger." },
  },
};
