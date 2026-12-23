/* ---------------------------------------------------------------------------
   THE ADMISSION QUESTIONNAIRE — ten written questions, the same for every
   applicant, in this order.

   Answers are free text. The questions suggest nothing: no example, no
   placeholder, no expected answer anywhere in the applicant's screens or in
   this file, because a suggested answer is what an applicant would hand back.
   There is no score. A person reads every answer (`AnswerEvaluation` in
   `admission.ts`), and spelling is never held against anyone.

   Changing what a question MEANS is a new version: the version is stored with
   each set of answers, so an old set is always read next to the questions it
   was written for. The multiple-choice questionnaire this replaced lives on in
   `quiz-bank.ts`, only to read the applications that were made with it.
   ------------------------------------------------------------------------ */

import type { Localized } from "./types";

export const ASSESSMENT_VERSION = "2027.01-open-v1";

export type AssessmentQuestion = { id: string; text: Localized };

export const ASSESSMENT_QUESTIONS: readonly AssessmentQuestion[] = [
  {
    id: "o-experience",
    text: {
      fr: "Quelle expérience avez-vous avec les animaux et dans quelles situations considéreriez-vous ne pas être suffisamment qualifié pour prendre un animal en charge ?",
      en: "What experience do you have with animals, and in which situations would you consider yourself not qualified enough to take an animal into your care?",
      ar: "ما خبرتك مع الحيوانات، وفي أي حالات تعتبر نفسك غير مؤهل بما يكفي للتكفل بحيوان؟",
    },
  },
  {
    id: "o-owner-info",
    text: {
      fr: "Quelles informations devez-vous obtenir auprès du propriétaire avant de prendre son animal en charge ?",
      en: "What information must you obtain from the owner before taking their animal into your care?",
      ar: "ما المعلومات التي يجب أن تحصل عليها من المالك قبل التكفل بحيوانه؟",
    },
  },
  {
    id: "o-safety",
    text: {
      fr: "Quelles précautions prenez-vous pour assurer la sécurité d'un animal dans un environnement qui lui est familier ou non ?",
      en: "What precautions do you take to keep an animal safe in an environment that is familiar to it, or that is not?",
      ar: "ما الاحتياطات التي تتخذها لضمان سلامة الحيوان في بيئة مألوفة لديه أو غير مألوفة؟",
    },
  },
  {
    id: "o-fearful",
    text: {
      fr: "Un animal refuse votre contact, se montre craintif et devient menaçant lorsque vous vous approchez. Comment réagissez-vous ?",
      en: "An animal refuses contact with you, is fearful, and becomes threatening when you come closer. How do you react?",
      ar: "حيوان يرفض أن تلمسه، ويبدو خائفًا، ويصبح مهدِّدًا عندما تقترب منه. كيف تتصرف؟",
    },
  },
  {
    id: "o-disease",
    text: {
      fr: "Quelles mesures prenez-vous pour prévenir la transmission de maladies et de parasites entre les animaux dont vous vous occupez ?",
      en: "What measures do you take to prevent diseases and parasites from passing between the animals you look after?",
      ar: "ما التدابير التي تتخذها لمنع انتقال الأمراض والطفيليات بين الحيوانات التي ترعاها؟",
    },
  },
  {
    id: "o-medication",
    text: {
      fr: "Un animal refuse de prendre le médicament prescrit par son vétérinaire. Comment gérez-vous cette situation ?",
      en: "An animal refuses to take the medication its vet prescribed. How do you handle this situation?",
      ar: "حيوان يرفض تناول الدواء الذي وصفه له الطبيب البيطري. كيف تتعامل مع هذا الموقف؟",
    },
  },
  {
    id: "o-escape",
    text: {
      fr: "Un animal s'échappe alors qu'il est sous votre responsabilité. Quelles actions entreprenez-vous ?",
      en: "An animal escapes while it is under your responsibility. What do you do?",
      ar: "هرب حيوان وهو تحت مسؤوليتك. ما الإجراءات التي تتخذها؟",
    },
  },
  {
    id: "o-emergency",
    text: {
      fr: "Quels signes chez un animal vous feraient suspecter une urgence vétérinaire et comment réagiriez-vous ?",
      en: "Which signs in an animal would make you suspect a veterinary emergency, and how would you react?",
      ar: "ما العلامات التي تجعلك تشتبه في حالة بيطرية طارئة لدى حيوان، وكيف ستتصرف؟",
    },
  },
  {
    id: "o-unmet-needs",
    text: {
      fr: "Vous constatez qu'un animal présente des besoins que vous ne pouvez pas satisfaire correctement. Comment gérez-vous cette situation avec son propriétaire ?",
      en: "You find that an animal has needs you cannot properly meet. How do you handle this with its owner?",
      ar: "تلاحظ أن لدى الحيوان احتياجات لا يمكنك تلبيتها كما ينبغي. كيف تتعامل مع هذا الموقف مع مالكه؟",
    },
  },
  {
    id: "o-interrupted",
    text: {
      fr: "Un imprévu personnel vous empêche de poursuivre une prise en charge déjà commencée. Que faites-vous ?",
      en: "Something unexpected in your own life prevents you from continuing a care that has already started. What do you do?",
      ar: "ظرف شخصي طارئ يمنعك من مواصلة رعاية بدأتها بالفعل. ماذا تفعل؟",
    },
  },
];

export const ASSESSMENT_IDS: readonly string[] = ASSESSMENT_QUESTIONS.map((q) => q.id);

export function getAssessmentQuestion(id: string): AssessmentQuestion | null {
  return ASSESSMENT_QUESTIONS.find((q) => q.id === id) ?? null;
}
