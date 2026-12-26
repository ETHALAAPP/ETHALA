/* ---------------------------------------------------------------------------
   ADMISSION QUIZ — the versioned question bank (ETHALA 1.2).

   Scenario questions, not trivia: each one describes a moment a sitter will
   meet and asks what they do. Content, not interface copy, so it lives here
   with its version (like the fixtures) rather than in the locale files: an
   attempt records `QUIZ_BANK_VERSION` and the ids it was asked, so a result
   can always be read against the questions it answered.

   EIGHT COMMON QUESTIONS, ONE PER TOPIC. Four topics are CRITICAL — a wrong
   answer there fails the attempt whatever the score: medical emergency,
   escape, aggression or fear, medication safety. Four are not: feeding,
   hygiene, communication with the owner, unauthorised delegation. Then TWO
   ADAPTED questions drawn from the pool below by the services and animals
   the applicant declares.

   Passing says the applicant answered these questions; it is NOT a proof of
   competence, and no screen may present it as one.

   Changing a question's meaning means a new version: never edit a published
   question in place.
   ------------------------------------------------------------------------ */

import type { CareType, Localized, Species } from "./types";

export { QUIZ_BANK_VERSION } from "./quiz-key";

export type QuizTopic =
  | "emergency"
  | "escape"
  | "aggression"
  | "medication"
  | "feeding"
  | "hygiene"
  | "communication"
  | "delegation"
  | "adapted";

export type QuizQuestion = {
  id: string;
  topic: QuizTopic;
  critical: boolean;
  scenario: Localized;
  options: Localized[];
  /** Index into `options`. */
  correct: number;
  explanation: Localized;
  /** For the adapted pool: the services or animals that make it relevant. */
  services?: CareType[];
  species?: Species[];
};

const q = (question: QuizQuestion) => question;

export const COMMON_QUESTIONS: readonly QuizQuestion[] = [
  q({
    id: "c-emergency-1",
    topic: "emergency",
    critical: true,
    scenario: {
      fr: "Pendant la garde, le chien respire difficilement, a les gencives pâles et ne tient plus debout. Que faites-vous en premier ?",
      en: "During the care, the dog is breathing with difficulty, has pale gums and can no longer stand. What do you do first?",
      ar: "أثناء الرعاية، يتنفس الكلب بصعوبة ولثته شاحبة ولم يعد يستطيع الوقوف. ماذا تفعل أولاً؟",
    },
    options: [
      {
        fr: "Je l’emmène immédiatement chez le vétérinaire prévu (ou d’urgence) et je préviens le propriétaire en chemin.",
        en: "I take it to the planned (or emergency) vet immediately and tell the owner on the way.",
        ar: "آخذه فوراً إلى الطبيب البيطري المتفق عليه (أو طبيب الطوارئ) وأُبلغ المالك في الطريق.",
      },
      {
        fr: "J’attends une heure pour voir si cela passe avant de déranger qui que ce soit.",
        en: "I wait an hour to see whether it passes before bothering anyone.",
        ar: "أنتظر ساعة لأرى إن كان الأمر سيمرّ قبل إزعاج أي أحد.",
      },
      {
        fr: "Je lui donne un médicament de ma propre pharmacie pour le soulager.",
        en: "I give it a medicine from my own cabinet to relieve it.",
        ar: "أعطيه دواءً من صيدليتي الخاصة لتخفيف ألمه.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Ce sont des signes d’urgence vitale : chaque minute compte. On suit le plan d’urgence convenu, on part chez le vétérinaire, et on informe le propriétaire sans retarder les soins.",
      en: "These are signs of a life-threatening emergency: every minute counts. Follow the agreed emergency plan, go to the vet, and inform the owner without delaying care.",
      ar: "هذه علامات حالة طارئة تهدد الحياة وكل دقيقة مهمة. اتبع خطة الطوارئ المتفق عليها، توجّه إلى الطبيب البيطري، وأبلغ المالك دون تأخير العلاج.",
    },
  }),
  q({
    id: "c-escape-1",
    topic: "escape",
    critical: true,
    scenario: {
      fr: "En rentrant, vous constatez que le chat de la garde s’est échappé par une fenêtre entrouverte. Que faites-vous ?",
      en: "Coming back, you find the cat in your care has escaped through a half-open window. What do you do?",
      ar: "عند عودتك تكتشف أن القط الذي ترعاه هرب من نافذة نصف مفتوحة. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je ne dis rien au propriétaire tant que je ne l’ai pas retrouvé, pour ne pas l’inquiéter.",
        en: "I say nothing to the owner until I find it, so as not to worry them.",
        ar: "لا أقول شيئاً للمالك حتى أجده، كي لا أقلقه.",
      },
      {
        fr: "Je préviens le propriétaire tout de suite, je cherche autour du lieu de fuite et je laisse un accès et de l’eau près de la maison.",
        en: "I tell the owner straight away, search around where it got out and leave access and water near the home.",
        ar: "أُبلغ المالك فوراً، وأبحث حول مكان الهروب، وأترك منفذاً وماءً قرب المنزل.",
      },
      {
        fr: "J’attends le lendemain : les chats reviennent toujours seuls.",
        en: "I wait until the next day: cats always come back on their own.",
        ar: "أنتظر حتى الغد: القطط تعود دائماً وحدها.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Une fugue se gère dans les premières heures, avec le propriétaire : il connaît l’animal, ses cachettes et peut aider. Cacher la situation fait perdre ce temps.",
      en: "An escape is handled in the first hours, together with the owner: they know the animal and its hiding places and can help. Hiding it wastes that time.",
      ar: "يُعالَج الهروب في الساعات الأولى بالتعاون مع المالك، فهو يعرف حيوانه وأماكن اختبائه ويمكنه المساعدة. إخفاء الأمر يضيّع هذا الوقت.",
    },
  }),
  q({
    id: "c-aggression-1",
    topic: "aggression",
    critical: true,
    scenario: {
      fr: "Le chien gronde et montre les dents quand vous approchez de sa gamelle. Quelle est la bonne réaction ?",
      en: "The dog growls and shows its teeth when you approach its bowl. What is the right reaction?",
      ar: "يزمجر الكلب ويُظهر أسنانه عندما تقترب من وعاء طعامه. ما هو التصرف الصحيح؟",
    },
    options: [
      {
        fr: "Je le gronde et je reprends la gamelle pour lui montrer qui décide.",
        en: "I scold it and take the bowl away to show who is in charge.",
        ar: "أوبّخه وآخذ الوعاء لأُريه من المسؤول.",
      },
      {
        fr: "Je recule calmement, je le laisse manger seul dans un espace tranquille et j’en parle au propriétaire.",
        en: "I step back calmly, let it eat alone in a quiet space and tell the owner about it.",
        ar: "أتراجع بهدوء، وأتركه يأكل وحده في مكان هادئ، وأخبر المالك بذلك.",
      },
      {
        fr: "Je tends la main vers lui pour qu’il s’habitue à moi.",
        en: "I reach my hand towards it so it gets used to me.",
        ar: "أمدّ يدي نحوه ليعتاد عليّ.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Le grognement est un avertissement : le punir ou insister augmente le risque de morsure. On crée de la distance, on évite le conflit et on informe le propriétaire.",
      en: "A growl is a warning: punishing it or insisting raises the risk of a bite. Create distance, avoid the conflict and inform the owner.",
      ar: "الزمجرة تحذير، ومعاقبته أو الإصرار يزيد خطر العضّ. ابتعد، وتجنّب المواجهة، وأبلغ المالك.",
    },
  }),
  q({
    id: "c-medication-1",
    topic: "medication",
    critical: true,
    scenario: {
      fr: "Vous avez oublié la dose de médicament du matin. Il est 14 h. Que faites-vous ?",
      en: "You forgot the morning dose of medication. It is 2 p.m. What do you do?",
      ar: "نسيت جرعة الدواء الصباحية، والساعة الآن الثانية ظهراً. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je donne une double dose le soir pour rattraper.",
        en: "I give a double dose in the evening to catch up.",
        ar: "أعطي جرعة مضاعفة في المساء للتعويض.",
      },
      {
        fr: "Je contacte le propriétaire (ou le vétérinaire indiqué) pour savoir quoi faire, et je ne double jamais une dose de moi-même.",
        en: "I contact the owner (or the vet they named) to ask what to do, and I never double a dose on my own.",
        ar: "أتواصل مع المالك (أو الطبيب البيطري الذي حدّده) لأعرف ما يجب فعله، ولا أضاعف الجرعة من تلقاء نفسي أبداً.",
      },
      {
        fr: "Je saute ce médicament pour le reste de la garde.",
        en: "I skip this medication for the rest of the care.",
        ar: "أتوقف عن هذا الدواء لبقية فترة الرعاية.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Un oubli se signale. Doubler une dose peut être dangereux ; arrêter un traitement aussi. La conduite à tenir vient du propriétaire ou du vétérinaire.",
      en: "A missed dose is reported. Doubling a dose can be dangerous; stopping a treatment too. What to do comes from the owner or the vet.",
      ar: "يجب الإبلاغ عن الجرعة المنسية. مضاعفة الجرعة قد تكون خطيرة، وكذلك إيقاف العلاج. التعليمات تأتي من المالك أو الطبيب البيطري.",
    },
  }),
  q({
    id: "c-feeding-1",
    topic: "feeding",
    critical: false,
    scenario: {
      fr: "Le propriétaire a laissé des croquettes, mais l’animal semble avoir encore faim. Que faites-vous ?",
      en: "The owner left dry food, but the animal still seems hungry. What do you do?",
      ar: "ترك المالك طعاماً جافاً، لكن الحيوان يبدو جائعاً. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je respecte les quantités prévues et je demande au propriétaire avant tout changement.",
        en: "I keep to the planned amounts and ask the owner before any change.",
        ar: "ألتزم بالكميات المحددة وأسأل المالك قبل أي تغيير.",
      },
      {
        fr: "Je lui donne les restes de mon repas.",
        en: "I give it leftovers from my meal.",
        ar: "أعطيه بقايا طعامي.",
      },
      {
        fr: "Je double la ration sans en parler.",
        en: "I double the portion without mentioning it.",
        ar: "أضاعف الحصة دون إخبار أحد.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Les changements d’alimentation provoquent des troubles digestifs et certains aliments humains sont toxiques. On suit le plan et on demande.",
      en: "Feeding changes cause digestive upsets and some human foods are toxic. Follow the plan and ask.",
      ar: "تغيير التغذية يسبب اضطرابات هضمية، وبعض أطعمة البشر سامة للحيوانات. اتبع الخطة واسأل.",
    },
  }),
  q({
    id: "c-hygiene-1",
    topic: "hygiene",
    critical: false,
    scenario: {
      fr: "Vous gardez deux animaux de foyers différents le même jour. Quelle précaution prenez-vous ?",
      en: "You care for two animals from different households on the same day. Which precaution do you take?",
      ar: "ترعى حيوانين من منزلين مختلفين في اليوم نفسه. ما الاحتياط الذي تتخذه؟",
    },
    options: [
      {
        fr: "Aucune : les animaux en bonne santé ne transmettent rien.",
        en: "None: healthy animals pass nothing on.",
        ar: "لا شيء: الحيوانات السليمة لا تنقل شيئاً.",
      },
      {
        fr: "Je me lave les mains entre les deux et je n’échange ni gamelles ni accessoires.",
        en: "I wash my hands between them and never share bowls or accessories.",
        ar: "أغسل يديّ بينهما ولا أتبادل الأوعية أو الأدوات.",
      },
      {
        fr: "Je les nourris dans la même gamelle pour gagner du temps.",
        en: "I feed them from the same bowl to save time.",
        ar: "أطعمهما من الوعاء نفسه لتوفير الوقت.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Les mains et le matériel transportent parasites et maladies d’un foyer à l’autre. Hygiène des mains et matériel séparé.",
      en: "Hands and equipment carry parasites and disease from one home to another. Hand hygiene and separate equipment.",
      ar: "اليدان والأدوات تنقل الطفيليات والأمراض من منزل لآخر. نظافة اليدين وأدوات منفصلة.",
    },
  }),
  q({
    id: "c-communication-1",
    topic: "communication",
    critical: false,
    scenario: {
      fr: "L’animal a vomi une fois ce matin puis semble aller bien. Que faites-vous ?",
      en: "The animal vomited once this morning and now seems fine. What do you do?",
      ar: "تقيأ الحيوان مرة واحدة هذا الصباح ويبدو الآن بخير. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je n’en parle pas : c’est sans doute rien.",
        en: "I don’t mention it: it is probably nothing.",
        ar: "لا أذكر ذلك، فهو على الأرجح لا شيء.",
      },
      {
        fr: "J’informe le propriétaire de ce que j’ai observé et je surveille l’animal.",
        en: "I tell the owner what I observed and keep an eye on the animal.",
        ar: "أُبلغ المالك بما لاحظته وأراقب الحيوان.",
      },
      {
        fr: "J’en parle seulement à la fin de la garde.",
        en: "I mention it only at the end of the care.",
        ar: "أذكر ذلك في نهاية فترة الرعاية فقط.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Le propriétaire connaît l’historique de son animal : un fait anodin pour vous peut être un signal pour lui. On informe tôt et simplement.",
      en: "The owner knows their animal’s history: a trivial fact for you may be a signal for them. Inform early and simply.",
      ar: "المالك يعرف تاريخ حيوانه، وما يبدو لك عادياً قد يكون إشارة بالنسبة له. أبلغ مبكراً وببساطة.",
    },
  }),
  q({
    id: "c-delegation-1",
    topic: "delegation",
    critical: false,
    scenario: {
      fr: "Vous avez un empêchement le deuxième jour de la garde. Que faites-vous ?",
      en: "Something comes up on the second day of the care. What do you do?",
      ar: "طرأ لك ظرف في اليوم الثاني من فترة الرعاية. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je confie l’animal à un ami de confiance sans prévenir, puisqu’il s’y connaît.",
        en: "I leave the animal with a trusted friend without saying so, since they know animals.",
        ar: "أترك الحيوان لدى صديق موثوق دون إخبار المالك، لأنه يعرف كيف يعتني بالحيوانات.",
      },
      {
        fr: "Je préviens le propriétaire immédiatement et aucune autre personne ne s’occupe de l’animal sans son accord.",
        en: "I tell the owner immediately, and nobody else looks after the animal without their agreement.",
        ar: "أُبلغ المالك فوراً، ولا يعتني أي شخص آخر بالحيوان دون موافقته.",
      },
      {
        fr: "Je laisse l’animal seul plus longtemps que prévu.",
        en: "I leave the animal alone for longer than planned.",
        ar: "أترك الحيوان وحده مدة أطول من المتفق عليها.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Le propriétaire a choisi une personne précise. Toute délégation se décide avec lui, jamais à sa place.",
      en: "The owner chose a specific person. Any delegation is decided with them, never in their place.",
      ar: "اختار المالك شخصاً بعينه. أي تفويض يُقرَّر معه، وليس بدلاً عنه.",
    },
  }),
];

export const ADAPTED_QUESTIONS: readonly QuizQuestion[] = [
  q({
    id: "a-walk-heat",
    topic: "adapted",
    critical: false,
    services: ["walk"],
    species: ["dog"],
    scenario: {
      fr: "Il fait 38 °C en début d’après-midi et une promenade est prévue. Que faites-vous ?",
      en: "It is 38 °C in the early afternoon and a walk is planned. What do you do?",
      ar: "درجة الحرارة 38 مئوية في بداية الظهيرة والنزهة مقررة. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je décale la sortie tôt le matin ou le soir, je vérifie le sol à la main et j’emporte de l’eau.",
        en: "I move the walk to early morning or evening, check the ground with my hand and bring water.",
        ar: "أؤجل النزهة إلى الصباح الباكر أو المساء، وأتحقق من حرارة الأرض بيدي، وأحمل الماء.",
      },
      {
        fr: "Je fais la promenade prévue en courant pour qu’elle soit plus courte.",
        en: "I do the planned walk at a run so it is shorter.",
        ar: "أقوم بالنزهة المقررة جرياً لتكون أقصر.",
      },
      {
        fr: "Je l’attache dehors au soleil pendant que je fais une course.",
        en: "I tie it outside in the sun while I run an errand.",
        ar: "أربطه في الخارج تحت الشمس بينما أقضي حاجة.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Le coup de chaleur et les brûlures des coussinets sont fréquents en été. On adapte l’horaire et on protège.",
      en: "Heatstroke and burnt paw pads are common in summer. Adapt the time and protect.",
      ar: "ضربة الحرّ وحروق الوسائد شائعة في الصيف. عدّل التوقيت ووفّر الحماية.",
    },
  }),
  q({
    id: "a-walk-leash",
    topic: "adapted",
    critical: false,
    services: ["walk"],
    species: ["dog"],
    scenario: {
      fr: "En promenade, le chien tire vers un autre chien qui aboie. Le propriétaire n’a pas autorisé la promenade sans laisse.",
      en: "On a walk, the dog pulls towards another barking dog. The owner did not allow off-leash walking.",
      ar: "أثناء النزهة يشدّ الكلب نحو كلب آخر ينبح، والمالك لم يسمح بالنزهة دون مقود.",
    },
    options: [
      {
        fr: "Je le lâche pour qu’ils règlent ça entre eux.",
        en: "I let it off so they can sort it out between them.",
        ar: "أطلقه ليتفاهما بينهما.",
      },
      {
        fr: "Je garde la laisse, je crée de la distance et je change de trottoir calmement.",
        en: "I keep the leash on, create distance and calmly cross to the other side.",
        ar: "أُبقي المقود، وأبتعد، وأعبر إلى الرصيف الآخر بهدوء.",
      },
      {
        fr: "Je tire fort sur la laisse pour le punir.",
        en: "I yank the leash hard to punish it.",
        ar: "أشدّ المقود بقوة لمعاقبته.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "La distance calme la tension ; la laisse reste mise comme convenu. Punir augmente le stress et le risque.",
      en: "Distance lowers the tension; the leash stays on as agreed. Punishing raises stress and risk.",
      ar: "الابتعاد يخفف التوتر، ويبقى المقود كما اتُّفق. العقاب يزيد التوتر والخطر.",
    },
  }),
  q({
    id: "a-boarding-intro",
    topic: "adapted",
    critical: false,
    services: ["boarding"],
    scenario: {
      fr: "Un chien arrive en pension chez vous, où vit déjà votre chat. Comment organisez-vous la première journée ?",
      en: "A dog arrives to board at your home, where your cat already lives. How do you organise the first day?",
      ar: "يصل كلب للإقامة في منزلك حيث يعيش قطّك. كيف تنظّم اليوم الأول؟",
    },
    options: [
      {
        fr: "Je les mets ensemble tout de suite pour qu’ils s’habituent vite.",
        en: "I put them together straight away so they get used to each other fast.",
        ar: "أجمعهما فوراً ليعتادا على بعضهما بسرعة.",
      },
      {
        fr: "Je sépare les espaces, je fais des présentations progressives et toujours sous surveillance.",
        en: "I keep separate spaces and make gradual introductions, always supervised.",
        ar: "أفصل بين المساحات، وأقوم بتعارف تدريجي وتحت المراقبة دائماً.",
      },
      {
        fr: "J’enferme le chat dehors pendant tout le séjour.",
        en: "I shut the cat outside for the whole stay.",
        ar: "أُبقي القط خارج المنزل طوال فترة الإقامة.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Une rencontre forcée peut blesser l’un ou l’autre. Séparation d’abord, présentations progressives et surveillées.",
      en: "A forced meeting can hurt either animal. Separation first, then gradual, supervised introductions.",
      ar: "اللقاء المفروض قد يؤذي أحدهما. الفصل أولاً، ثم تعارف تدريجي تحت المراقبة.",
    },
  }),
  q({
    id: "a-visit-keys",
    topic: "adapted",
    critical: false,
    services: ["atOwner"],
    scenario: {
      fr: "Le propriétaire vous confie ses clés pour les visites à domicile. Que faites-vous ?",
      en: "The owner gives you their keys for home visits. What do you do?",
      ar: "يسلّمك المالك مفاتيحه لزيارات المنزل. ماذا تفعل؟",
    },
    options: [
      {
        fr: "Je les garde en lieu sûr, sans étiquette d’adresse, je ferme à chaque visite et je les rends en mains propres.",
        en: "I keep them somewhere safe with no address label, lock up at every visit and hand them back in person.",
        ar: "أحفظها في مكان آمن دون بطاقة عنوان، وأقفل في كل زيارة، وأعيدها يداً بيد.",
      },
      {
        fr: "J’en fais un double pour plus de commodité.",
        en: "I have a copy made for convenience.",
        ar: "أصنع نسخة إضافية للسهولة.",
      },
      {
        fr: "Je les laisse sous le paillasson entre deux visites.",
        en: "I leave them under the doormat between visits.",
        ar: "أتركها تحت ممسحة الباب بين الزيارتين.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Les clés donnent accès au domicile : leur sécurité fait partie de la garde.",
      en: "Keys give access to the home: keeping them safe is part of the care.",
      ar: "المفاتيح تتيح دخول المنزل، والحفاظ عليها جزء من الرعاية.",
    },
  }),
  q({
    id: "a-cat-litter",
    topic: "adapted",
    critical: false,
    species: ["cat"],
    scenario: {
      fr: "Le chat n’a pas uriné depuis plus de 24 heures et va souvent à sa litière sans résultat.",
      en: "The cat has not urinated for over 24 hours and keeps going to the litter box without result.",
      ar: "لم يتبوّل القط منذ أكثر من 24 ساعة ويذهب مراراً إلى صندوق الفضلات دون نتيجة.",
    },
    options: [
      {
        fr: "J’attends la fin de la garde.",
        en: "I wait for the end of the care.",
        ar: "أنتظر نهاية فترة الرعاية.",
      },
      {
        fr: "C’est une urgence : je contacte le vétérinaire et le propriétaire immédiatement.",
        en: "It is an emergency: I contact the vet and the owner immediately.",
        ar: "إنها حالة طارئة: أتصل بالطبيب البيطري والمالك فوراً.",
      },
      {
        fr: "Je change simplement de litière.",
        en: "I just change the litter.",
        ar: "أكتفي بتغيير الرمل.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Un chat qui n’urine plus peut avoir une obstruction urinaire, mortelle en peu de temps.",
      en: "A cat that cannot urinate may have a urinary blockage, which can be fatal quickly.",
      ar: "القط الذي لا يتبوّل قد يعاني انسداداً بولياً قد يكون قاتلاً بسرعة.",
    },
  }),
  q({
    id: "a-bird-fumes",
    topic: "adapted",
    critical: false,
    species: ["bird", "parrot"],
    scenario: {
      fr: "Vous cuisinez près de la volière avec une poêle antiadhésive très chaude. Quel est le risque ?",
      en: "You are cooking near the aviary with a very hot non-stick pan. What is the risk?",
      ar: "تطبخ قرب القفص بمقلاة غير لاصقة شديدة السخونة. ما هو الخطر؟",
    },
    options: [
      {
        fr: "Aucun : les oiseaux ne sont pas sensibles aux odeurs.",
        en: "None: birds are not sensitive to smells.",
        ar: "لا خطر: الطيور لا تتأثر بالروائح.",
      },
      {
        fr: "Les fumées d’un revêtement surchauffé peuvent tuer un oiseau : je l’éloigne de la cuisine et j’aère.",
        en: "Fumes from an overheated coating can kill a bird: I keep it away from the kitchen and ventilate.",
        ar: "أبخرة الطلاء المحمّى بشدة قد تقتل الطائر: أُبعده عن المطبخ وأُهوّي المكان.",
      },
      {
        fr: "Il suffit de couvrir la cage d’un drap.",
        en: "Covering the cage with a sheet is enough.",
        ar: "يكفي تغطية القفص بقطعة قماش.",
      },
    ],
    correct: 1,
    explanation: {
      fr: "Le système respiratoire des oiseaux est très sensible aux fumées et aux aérosols.",
      en: "Birds’ respiratory systems are very sensitive to fumes and sprays.",
      ar: "الجهاز التنفسي للطيور حساس جداً للأبخرة والرذاذ.",
    },
  }),
  q({
    id: "a-small-mammal-food",
    topic: "adapted",
    critical: false,
    species: ["rabbit", "guineaPig", "hamster", "mouse", "ferret"],
    scenario: {
      fr: "Le lapin n’a rien mangé et n’a fait aucune crotte depuis le matin.",
      en: "The rabbit has eaten nothing and passed no droppings since the morning.",
      ar: "لم يأكل الأرنب شيئاً ولم يتبرّز منذ الصباح.",
    },
    options: [
      {
        fr: "Je contacte rapidement le vétérinaire et le propriétaire : l’arrêt digestif est une urgence chez le lapin.",
        en: "I quickly contact the vet and the owner: a digestive standstill is an emergency in rabbits.",
        ar: "أتصل بسرعة بالطبيب البيطري والمالك: توقف الهضم حالة طارئة عند الأرانب.",
      },
      {
        fr: "J’attends deux jours qu’il retrouve l’appétit.",
        en: "I wait two days for its appetite to return.",
        ar: "أنتظر يومين حتى تعود شهيته.",
      },
      {
        fr: "Je lui donne du pain pour l’encourager.",
        en: "I give it bread to encourage it.",
        ar: "أعطيه خبزاً لتشجيعه.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Chez le lapin, un transit à l’arrêt s’aggrave en quelques heures.",
      en: "In rabbits, a stopped gut gets worse within hours.",
      ar: "عند الأرانب، يتفاقم توقف الأمعاء خلال ساعات.",
    },
  }),
  q({
    id: "a-reptile-heat",
    topic: "adapted",
    critical: false,
    species: ["turtle", "snake", "chameleon"],
    scenario: {
      fr: "La lampe chauffante du terrarium a grillé pendant la garde.",
      en: "The terrarium heat lamp burnt out during the care.",
      ar: "احترق مصباح التدفئة في الحوض أثناء فترة الرعاية.",
    },
    options: [
      {
        fr: "Je préviens le propriétaire, je maintiens la température indiquée avec la solution qu’il valide, sans improviser de chauffage dangereux.",
        en: "I tell the owner and keep the stated temperature with a solution they approve, without improvising a dangerous heater.",
        ar: "أُبلغ المالك وأحافظ على درجة الحرارة المحددة بحلّ يوافق عليه، دون ارتجال تدفئة خطيرة.",
      },
      {
        fr: "Je pose une bouillotte brûlante directement sous l’animal.",
        en: "I put a scalding hot-water bottle right under the animal.",
        ar: "أضع قربة ماء ساخنة جداً تحت الحيوان مباشرة.",
      },
      {
        fr: "Ce n’est pas grave, les reptiles n’ont pas besoin de chaleur.",
        en: "It does not matter, reptiles do not need heat.",
        ar: "لا بأس، الزواحف لا تحتاج إلى الحرارة.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Les reptiles dépendent de la chaleur extérieure ; un chauffage improvisé peut aussi brûler.",
      en: "Reptiles depend on outside heat; an improvised heater can also burn.",
      ar: "تعتمد الزواحف على الحرارة الخارجية، والتدفئة المرتجلة قد تسبب حروقاً.",
    },
  }),
  q({
    id: "a-fish-air",
    topic: "adapted",
    critical: false,
    species: ["fish"],
    scenario: {
      fr: "Les poissons restent à la surface et semblent chercher de l’air.",
      en: "The fish stay at the surface and seem to gasp for air.",
      ar: "تبقى الأسماك عند السطح وتبدو كأنها تلهث طلباً للهواء.",
    },
    options: [
      {
        fr: "Je vérifie que le filtre et l’aération fonctionnent et je préviens le propriétaire, sans ajouter de produit sans son accord.",
        en: "I check the filter and aeration are working and tell the owner, adding no product without their agreement.",
        ar: "أتحقق من عمل المرشح والتهوية وأُبلغ المالك، دون إضافة أي منتج دون موافقته.",
      },
      {
        fr: "Je double la nourriture.",
        en: "I double the food.",
        ar: "أضاعف الطعام.",
      },
      {
        fr: "Je vide complètement l’aquarium pour le nettoyer.",
        en: "I empty the whole tank to clean it.",
        ar: "أُفرغ الحوض بالكامل لتنظيفه.",
      },
    ],
    correct: 0,
    explanation: {
      fr: "Ce comportement signale souvent un manque d’oxygène : on vérifie l’équipement et on informe.",
      en: "This often signals a lack of oxygen: check the equipment and inform the owner.",
      ar: "يشير هذا غالباً إلى نقص الأكسجين: تحقق من المعدات وأبلغ المالك.",
    },
  }),
];

export const ALL_QUESTIONS: readonly QuizQuestion[] = [...COMMON_QUESTIONS, ...ADAPTED_QUESTIONS];

export function getQuestion(id: string): QuizQuestion | undefined {
  return ALL_QUESTIONS.find((question) => question.id === id);
}
