# ETHALA --- Design Plan 2.0

## Pet-sitter Profile & Booking --- Spécification d'exécution pour Onlook

**Version :** 1.0\
**Date :** 20 décembre 2026\
**Périmètre principal :** profil Pet-sitter, panneau de demande,
stepper, confirmation et comportements partagés pertinents.

------------------------------------------------------------------------

## 0. Règles de travail et audit préalable

Avant toute modification :

-   Examiner le projet réellement ouvert dans Onlook et son état actuel.
    La version modifiée dans Onlook est la source de vérité visuelle et
    fonctionnelle.
-   Identifier les composants, styles, tokens, animations et validations
    déjà existants.
-   Vérifier les interactions actuelles avant de les remplacer.
-   Réutiliser les composants et les styles existants lorsqu'ils
    conviennent.
-   Ne pas réintroduire d'anciennes couleurs, anciennes maquettes ou
    anciennes décisions de design qui ne sont plus présentes dans la
    version actuelle.
-   Ne pas supposer une valeur HEX pour le vert des prix : retrouver le
    token ou la règle réellement utilisée par les prix des prestations
    dans la version actuelle.
-   Ne pas modifier les fonctionnalités, pages ou composants sans
    rapport avec ce périmètre.
-   Procéder progressivement : après chaque phase, afficher le résultat
    dans l'aperçu Onlook et présenter les changements réalisés. Attendre
    la validation avant de passer à la phase suivante.
-   Si une contrainte technique ou une incohérence est découverte,
    l'expliquer et proposer la solution la plus simple avant de
    poursuivre.

**Principe central :** une amélioration globale doit être construite une
seule fois dans un composant ou système partagé, puis réutilisée là où
elle est pertinente. Ne pas refaire la même implémentation page par
page.

------------------------------------------------------------------------

# ORDRE D'EXÉCUTION

## PHASE 1 --- Fondations globales réutilisables

Commencer par les comportements partagés nécessaires à plusieurs pages.
Ne pas modifier visuellement toutes les pages d'un seul coup : créer les
fondations, puis les appliquer aux occurrences pertinentes au fur et à
mesure.

### 1.1 A14 --- Direction-aware transitions

Créer ou améliorer un système commun de transitions directionnelles :

-   Navigation vers l'avant / vers la droite : entrée depuis la droite.
-   Retour / déplacement vers la gauche : entrée depuis la gauche.
-   Progression verticale dans un parcours : entrée depuis le bas ou
    déplacement vers le haut selon le sens de progression.
-   Retour vertical : mouvement inverse.
-   Ouverture d'un détail : expansion verticale depuis son point
    d'ancrage.
-   Fermeture : réduction dans le sens inverse.

Le sens du mouvement doit correspondre à l'action et à la hiérarchie de
navigation. Ne pas imposer une seule direction à tous les composants.

### 1.2 A15 --- Interruptible animation

Comportement global :

-   Une nouvelle interaction doit pouvoir interrompre ou remplacer
    proprement une animation en cours.
-   Éviter les animations empilées, les blocages et les états visuels
    incohérents.
-   Préserver l'état fonctionnel même si l'utilisateur clique rapidement
    ou change d'avis pendant une transition.
-   Respecter `prefers-reduced-motion` : proposer une transition réduite
    ou instantanée lorsque cette préférence est activée.

### 1.3 A05 --- Real-time input feedback

Créer un standard partagé de validation des formulaires :

-   Distinguer clairement les champs incomplets, valides et incorrects.
-   Afficher les retours au moment utile, sans signaler une erreur avant
    que l'utilisateur ait commencé à renseigner le champ.
-   Synchroniser la validation des champs avec l'état des boutons
    d'action.
-   Ne jamais se fier uniquement à la couleur : utiliser aussi un
    libellé, une icône ou un message accessible.
-   Réutiliser ce comportement dans les formulaires de l'application.

### 1.4 A04 --- Skeleton-to-content

Créer un comportement commun de chargement :

-   Afficher un skeleton adapté à la structure du contenu attendu.
-   Remplacer progressivement le skeleton par le contenu réel.
-   Éviter les changements brusques de dimensions et les sauts de mise
    en page.
-   Réutiliser le même système sur les pages concernées, sans créer un
    loader différent pour chaque page.

### 1.5 A13 --- Expanding buttons

Créer un comportement réutilisable pour les contrôles compacts qui
révèlent leur intitulé :

-   Conserver l'icône d'origine pendant l'expansion.
-   Révéler le libellé sans faire disparaître ni remplacer l'icône.
-   L'expansion doit partir de la position initiale du contrôle.
-   Préserver la place et la lisibilité des éléments voisins.
-   Prévoir un comportement adapté au tactile et au clavier : le libellé
    doit rester accessible même sans survol.

Utiliser ce composant uniquement lorsque l'expansion apporte une vraie
valeur, pas sur tous les boutons de l'application.

### 1.6 C01 --- Hick's Law

Appliquer ce principe UX à l'ensemble de l'application :

-   Une action principale clairement identifiable par contexte.
-   Une hiérarchie visuelle évidente entre actions principales et
    secondaires.
-   Les options avancées ou secondaires apparaissent lorsque cela
    devient utile.
-   Éviter les choix redondants et les boutons de même importance
    visuelle lorsqu'ils n'ont pas le même rôle.
-   Ne pas cacher une information essentielle au nom de la
    simplification.

**Résultat attendu de la phase 1 :** des comportements partagés
réutilisables, sans changement arbitraire de l'identité visuelle
actuelle.

------------------------------------------------------------------------

## PHASE 2 --- Structure Single Page du profil Pet-sitter et de la demande

### 2.1 Une seule page, deux colonnes

Conserver une seule page depuis « Voir le profil » jusqu'à l'envoi
effectif de la demande.

-   **Colonne gauche :** profil complet du Pet-sitter, qui reste visible
    pendant tout le parcours.
-   **Colonne droite :** panneau « Votre demande ».
-   Ne pas remplacer le profil par le formulaire.
-   Ne pas naviguer vers une nouvelle page ou une nouvelle route pour
    passer du profil à la demande ou entre les étapes du formulaire.
-   Après l'envoi, conserver la même disposition en deux colonnes.

### 2.2 Panneau « Votre demande » minimisé au départ

État initial :

-   Le panneau de demande reste compact et minimisé.
-   Il présente uniquement les informations de résumé utiles et l'action
    « Demander une garde ».
-   Ne pas afficher tout le formulaire tant que l'utilisateur n'a pas
    demandé à commencer.

Au clic sur « Demander une garde » :

-   Développer le panneau droit dans la même page.
-   Faire apparaître le stepper entre les deux colonnes.
-   Garder le profil de gauche visible et à sa place.
-   Afficher la première étape du formulaire dans le panneau droit.

### 2.3 Synchronisation des tarifs et du formulaire

-   Les prix des prestations dans le profil restent cliquables.
-   Au clic sur un prix, sélectionner automatiquement la prestation
    correspondante dans le formulaire.
-   Ouvrir ou développer le panneau « Votre demande » et afficher
    l'étape « Garde et dates ».
-   Ne pas déclencher de navigation vers une autre page.
-   Conserver la sélection si l'utilisateur revient consulter le profil.

------------------------------------------------------------------------

## PHASE 3 --- Organisation et lisibilité de la colonne gauche

Conserver un en-tête de présentation, puis organiser le profil en cinq
catégories, dans cet ordre :

### En-tête --- Identité

-   Photo et nom du Pet-sitter.
-   Localisation.
-   Note moyenne et nombre d'avis.
-   Badges pertinents.
-   Présentation courte.

### 01 --- Services & tarifs

-   Types de garde et prestations.
-   Icônes correspondantes.
-   Prix et unités de facturation.
-   Conserver la présentation tarifaire actuelle lorsqu'elle est
    cohérente avec le design existant.
-   Les prix restent facilement repérables et cliquables.

### 02 --- Accueil & compatibilité

Regrouper dans une seule catégorie :

-   Animaux acceptés.
-   Environnement et conditions d'accueil.
-   Présence.
-   Couchage.
-   Nourriture.
-   Autres animaux présents, si l'information existe.
-   Restrictions éventuelles.

Les restrictions importantes doivent rester visibles sans action
supplémentaire.

### 03 --- Disponibilités

-   Calendrier.
-   Jours disponibles et indisponibles.
-   Informations nécessaires pour comprendre rapidement les
    disponibilités.

### 04 --- Expérience & présentation

-   Description détaillée.
-   Expérience et compétences.
-   Photos des moments de garde, si elles existent.

### 05 --- Avis & expériences

-   Note globale et répartition des notes.
-   Commentaires des propriétaires.
-   Quelques avis récents.
-   Accès aux autres avis.

La note globale peut également être rappelée dans l'en-tête, sans
dupliquer inutilement toute l'information.

### 3.1 Réduire la surcharge visuelle

-   Éviter une carte indépendante pour chaque petite information.
-   Regrouper les informations similaires.
-   Utiliser des grilles compactes, des icônes et des séparateurs
    discrets.
-   Réserver les cartes aux éléments qui ont réellement besoin d'être
    distingués, notamment les prestations tarifées.
-   Garder les informations essentielles visibles directement.
-   Utiliser « Lire la suite », « Voir les détails » ou un contrôle
    équivalent pour les informations secondaires.
-   Ne jamais cacher les prix, les disponibilités ou les restrictions
    importantes.
-   Ne pas multiplier les niveaux de cartes imbriquées.

------------------------------------------------------------------------

## PHASE 4 --- Effet de déploiement en couches pour les détails du profil

Remplacer l'idée d'une simple rotation de chevron par un effet de
**déploiement en couches (Layered Unfold / Stacked Panel Reveal)**,
inspiré du croquis fourni.

### État fermé

-   Le contenu essentiel de la catégorie reste visible.
-   Les détails secondaires sont repliés.
-   Le contrôle d'ouverture reste compact et identifiable.
-   Aucun mouvement de rotation du chevron.
-   Le libellé peut passer de « Voir les détails » à « Réduire » selon
    l'état.

### Ouverture

Au clic sur « Voir les détails » :

1.  Le panneau commence à se déployer verticalement depuis son point
    d'ancrage.
2.  Deux ou trois fines couches visuelles, légèrement décalées derrière
    le panneau principal, se séparent progressivement pour donner
    l'impression d'un contenu empilé qui se déplie.
3.  Le panneau principal s'étend pour accueillir le contenu.
4.  Les informations apparaissent avec un léger Fade-in et un
    déplacement vertical discret.
5.  Les groupes d'informations peuvent apparaître avec un très léger
    décalage séquentiel, sans effet de cascade excessif.
6.  Le contrôle reste stable et ne tourne pas.

### Fermeture

-   Rejouer le mouvement inverse : les contenus se replient, les couches
    se rapprochent et le panneau retrouve sa hauteur initiale.
-   Ne pas couper brutalement le contenu.
-   Permettre de refermer la section même si l'animation d'ouverture
    n'est pas terminée.

### Direction artistique et limites

-   Effet subtil, fluide et premium, inspiré du croquis.
-   Donner une impression de profondeur par de légers décalages, ombres
    et mouvements de couches.
-   Pas de rotation 3D, pas de retournement de carte, pas de perspective
    exagérée.
-   Ne pas transformer chaque information en carte indépendante.
-   Utiliser l'effet pour les blocs de détails secondaires, pas pour
    chaque ligne de texte.
-   Les grandes catégories restent visibles et indépendantes : ouvrir
    une catégorie ne doit pas fermer automatiquement les autres.
-   Préserver la position de lecture et éviter les sauts de mise en
    page.

------------------------------------------------------------------------

## PHASE 5 --- Animation de scroll des cartes Pet-sitter

Appliquer un effet de **direction-aware scroll reveal** aux cartes
Pet-sitter dans les listes et résultats de recherche.

### Lorsque l'utilisateur fait défiler vers le bas

-   Une carte entre dans la zone visible depuis légèrement plus bas.
-   Elle apparaît avec une transition d'opacité de 0 à 1.
-   Elle remonte légèrement jusqu'à sa position finale.
-   Ajouter une très légère mise à l'échelle vers sa taille normale,
    sans déformation perceptible.

### Lorsque l'utilisateur fait défiler vers le haut

-   Une carte qui entre dans la zone visible depuis le haut apparaît
    avec le mouvement inverse : léger déplacement vers le bas jusqu'à sa
    position finale.
-   Respecter le sens réel du défilement.

### Rythme et comportement

-   Utiliser un décalage léger entre les cartes successives (stagger
    subtil).
-   Les cartes doivent conserver leurs dimensions et leur alignement.
-   Une fois stabilisée, une carte ne doit plus bouger pendant que
    l'utilisateur poursuit son scroll.
-   Éviter les animations qui se rejouent continuellement à chaque petit
    mouvement de scroll.
-   Pas de rotation, pas de parallaxe prononcée, pas de superposition
    permanente ni d'effet de pile qui gêne la lecture.
-   Ne pas ralentir le scroll natif ni intercepter inutilement les
    gestes.
-   Réduire ou supprimer les mouvements sur les appareils peu
    performants et lorsque `prefers-reduced-motion` est activé.

**But :** rendre la découverte des Pet-sitters plus fluide et vivante,
sans détourner l'attention des photos, informations et tarifs.

------------------------------------------------------------------------

## PHASE 6 --- Stepper interactif entre les deux colonnes

Le stepper apparaît lorsque le panneau de demande est développé.

### 6.1 Apparence et position

-   Positionner les trois boutons circulaires dans l'espace entre les
    deux colonnes.
-   Conserver exactement le design actuel du stepper : cercles, trait
    vertical central qui les relie, couleurs, formes et indicateurs.
-   Ne pas redessiner le stepper et ne pas supprimer son trait vertical.
-   Les trois étapes sont :
    1.  Garde et dates.
    2.  Animal.
    3.  Relire et envoyer.

### 6.2 Expansion au survol --- A13

-   Au repos, chaque contrôle reste un cercle compact.
-   Au survol, au focus clavier ou lorsqu'il est activé sur un appareil
    tactile, le cercle s'étend depuis son emplacement initial vers la
    zone du panneau de demande.
-   Conserver l'icône ou l'indicateur circulaire d'origine pendant
    l'expansion.
-   Faire apparaître le libellé à côté de l'icône.
-   Le cercle ne doit pas se déplacer de son point d'ancrage.
-   Le trait vertical reliant les trois étapes doit rester visible et
    cohérent pendant l'expansion.
-   Éviter tout chevauchement avec le profil ou le contenu du
    formulaire.
-   L'expansion doit être fluide et interrompable.

### 6.3 États et accès

-   Conserver les états visuels existants : étape active, terminée et à
    venir.
-   Une étape déjà accessible peut être cliquée pour relire ou modifier
    ses informations.
-   Une étape future ne peut pas être sélectionnée tant que les
    informations obligatoires des étapes précédentes ne sont pas
    complétées et valides.
-   Ne pas perdre les informations saisies lors d'un retour à une étape
    précédente.
-   L'état visuel doit expliquer clairement pourquoi une étape est ou
    n'est pas accessible.

------------------------------------------------------------------------

## PHASE 7 --- Formulaire, transitions et bouton Continuer

### 7.1 Les trois étapes restent dans le même panneau

-   **Garde et dates :** prestation, dates et informations nécessaires
    au service choisi.
-   **Animal :** sélection de l'animal enregistré ou ajout d'un animal
    si cette fonctionnalité existe déjà.
-   **Relire et envoyer :** récapitulatif du Pet-sitter, de la
    prestation, des dates, de l'animal et du tarif.

Le panneau droit change de contenu, mais la page et la disposition
générale restent les mêmes.

### 7.2 Transitions du stepper

-   Progression vers l'étape suivante : contenu qui se déplace
    verticalement vers le haut.
-   Retour à l'étape précédente : contenu qui se déplace verticalement
    vers le bas.
-   Synchroniser le mouvement du contenu avec l'état du stepper.
-   Ne pas déplacer les autres éléments de la page.
-   Les transitions doivent être fluides, directionnelles et
    interrompables.

### 7.3 Bouton Continuer --- A05

Conserver le principe de fonctionnement actuel :

-   Le bouton reste dans son apparence neutre/désactivée tant que les
    informations obligatoires de l'étape ne sont pas complétées et
    valides.
-   Il adopte son apparence active actuelle uniquement lorsque l'étape
    suivante est accessible.
-   Ne pas inventer une nouvelle couleur active : réutiliser le style
    existant.
-   Empêcher la progression si les conditions ne sont pas remplies.
-   À la troisième étape, afficher « Envoyer ma demande » avec le même
    principe de validation.
-   La validation visuelle ne remplace jamais la validation
    fonctionnelle.

------------------------------------------------------------------------

## PHASE 8 --- Confirmation après l'envoi

Après l'envoi réellement réussi de la demande :

-   Conserver la page et les deux colonnes.
-   Garder le profil Pet-sitter dans la colonne gauche.
-   Remplacer uniquement le contenu du panneau droit par la
    confirmation.
-   Afficher un résumé clair de la demande.
-   Présenter deux actions distinctes :
    -   « Voir ma demande ».
    -   « Retour à l'accueil ».

Ne pas afficher une confirmation de réussite si la demande n'a pas
réellement été transmise. Si le backend n'est pas connecté, conserver un
état de démonstration clairement identifiable plutôt que simuler un
envoi réel.

### 8.1 Indicateur de réussite

-   Afficher un indicateur circulaire de réussite avec une coche (✓).
-   La coche et/ou son indicateur utilisent exactement le vert
    réellement employé pour les prix des prestations dans la version
    actuelle d'Onlook.
-   Ne pas supposer ni réintroduire une ancienne valeur HEX : retrouver
    le token ou la règle de couleur actuelle des prix et la réutiliser.

### 8.2 Animation --- Ring Pulse + Minimal Success

Combiner les deux références visuelles validées :

-   Animer le tracé de la coche.
-   Déclencher un anneau lumineux qui se développe progressivement
    autour de l'indicateur de réussite.
-   Utiliser pour les effets lumineux autour de l'indicateur la palette
    suivante :
    -   `#8BCFC9` --- Aqua.
    -   `#0B4B46` --- Vert pétrole.
    -   `#041D1B` --- Vert foncé.
    -   `#F2A624` --- Ambre.
-   Faire disparaître progressivement l'anneau après l'animation.
-   Garder l'indicateur de réussite visible après la fin de l'animation.
-   Durée indicative : 700 à 900 ms.
-   Pas de confettis.
-   Pas de boucle permanente.
-   Animation discrète, élégante et premium.
-   Animation interrompable et respectueuse de `prefers-reduced-motion`.

**Important :** le vert de la coche/indicateur est celui des prix. La
palette aqua, pétrole, vert foncé et ambre est réservée aux effets
lumineux autour de cet indicateur. Les boutons « Voir ma demande » et «
Retour à l'accueil » restent des actions distinctes : ne pas leur
appliquer automatiquement la couleur de la coche.

### 8.3 Portée globale

-   Construire l'animation de réussite comme un composant réutilisable
    pour les confirmations pertinentes dans l'application.
-   Réutiliser ce composant au lieu de recréer l'effet sur chaque page.
-   Ne pas déclencher cette célébration pour des actions mineures ou
    répétitives.

------------------------------------------------------------------------

## PHASE 9 --- Responsive, accessibilité et vérification

### 9.1 Responsive

-   Préserver le parcours Single Page sur les écrans plus petits.
-   Adapter les deux colonnes à une disposition mobile lisible sans
    créer de nouvelles étapes ou pages.
-   Adapter le stepper entre les colonnes à la largeur disponible, sans
    perdre ses états ni son accès.
-   Éviter les éléments qui débordent ou recouvrent le contenu.
-   Préserver l'accès au panneau de demande et à l'action principale.

### 9.2 Accessibilité et confort

-   Les contrôles doivent fonctionner au clavier et au tactile, pas
    uniquement au survol.
-   Les états actifs, terminés, désactivés et ouverts doivent être
    perceptibles autrement que par la couleur seule.
-   Respecter `prefers-reduced-motion`.
-   Conserver des zones cliquables suffisantes.
-   Ne pas déplacer le focus de façon inattendue lors de l'ouverture ou
    de la fermeture d'une section.

### 9.3 Contrôle final

Vérifier :

-   Le profil reste visible du début à la confirmation.
-   Le panneau de demande est minimisé au départ et se développe sans
    navigation.
-   Les prix sélectionnent la bonne prestation.
-   Le stepper conserve son design et son trait vertical.
-   Les étapes futures sont bloquées tant que les champs obligatoires
    précédents ne sont pas valides.
-   Le bouton Continuer ne devient actif qu'au bon moment.
-   Les données restent présentes lorsqu'on revient modifier une étape.
-   Les animations peuvent être interrompues sans glitch.
-   Les sections détaillées utilisent le déploiement en couches sans
    surcharge.
-   Les cartes Pet-sitter apparaissent au scroll sans perturber le
    défilement.
-   La confirmation n'apparaît qu'après un envoi effectif.
-   Les composants globaux sont réutilisés et ne sont pas dupliqués.
-   Aucun élément hors périmètre n'a été modifié.

------------------------------------------------------------------------

# MATRICE DE PORTÉE --- LOCAL VS GLOBAL

  -----------------------------------------------------------------------
  Élément                 Application au profil / Portée
                          demande                 
  ----------------------- ----------------------- -----------------------
  A04 ---                 Chargement des          Global, composant
  Skeleton-to-content     informations du profil  partagé
                          et des données          

  A05 --- Real-time input Champs, étapes et       Global, appliqué au
  feedback                bouton Continuer        formulaire

  A13 --- Expanding       Trois cercles du        Global, composant
  buttons                 stepper, icône          réutilisable
                          conservée et libellé    
                          révélé                  

  A14 --- Direction-aware Stepper vertical,       Global, adapté au
  transitions             navigation horizontale, contexte
                          déploiement des détails 
                          et scroll des cartes    

  A15 --- Interruptible   Toutes les animations   Global
  animation               concernées              

  C01 --- Hick's Law      Hiérarchie du profil,   Principe UX global
                          du formulaire et des    
                          actions                 

  Layered Unfold          Détails secondaires des Local au profil,
                          catégories du profil    composant réutilisable
                                                  si pertinent

  Pet-sitter Scroll       Cartes Pet-sitter dans  Local à ces cartes,
  Reveal                  les listes et résultats système de mouvement
                                                  partagé

  Ring Pulse + Minimal    Confirmation de demande Composant global de
  Success                                         réussite réutilisable
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Consigne finale à Onlook

Exécuter les phases dans l'ordre, sans essayer de tout transformer en
une seule opération.

Pour chaque phase :

1.  Examiner les composants existants concernés.
2.  Effectuer uniquement les changements de cette phase.
3.  Montrer le résultat dans l'aperçu réel de l'application.
4.  Signaler les composants globaux créés ou réutilisés.
5.  Présenter les éventuels écarts ou limites.
6.  Attendre la validation avant de poursuivre.

Préserver l'identité visuelle actuelle d'ETHALA. L'objectif est
d'améliorer la hiérarchie, la lisibilité, la fluidité et la cohérence du
parcours, pas de redessiner l'application entière.
