# ETHALA 1.5 — rapport final (Phase 12, 2026-12-15)

Version candidate, **avec limites**, du plan `docs/ETHALA-1.5-MASTER-DESIGN-PROMPT.md`. Commit et push sur `ETHALA-1.5` autorisés explicitement par l'utilisateur le 2026-12-15. Ce rapport ne revendique ni score parfait, ni sécurité de production, ni couverture exhaustive : il n'y a toujours aucun backend, et des tests d'interface locaux ne prouvent aucune sécurité serveur.

## 1. Décisions et approbations

| Étape | Décision | Source |
|---|---|---|
| Phase 01 | Préflight approuvé (npm ci, contexte Impeccable, prototypes code, illustrations existantes) | utilisateur, 2026-12-10 |
| Gate A | Direction « Le Fil » | utilisateur, 2026-12-11 |
| Gate B | Approuvée avec conditions Q1–Q4 (hiérarchie typographique, cartouches de carte + liste synchronisées, héros `welcome-woman-dogs-cat` + deux parcours reliés par le fil, choix du rôle dès l'accueil, rail) | `GATE-B.md` §9 |
| Barre de finition | « Finition irréprochable… sans sophistication superflue » | utilisateur |

Décisions prises sans consigne explicite : D01–D18 (`IMPLEMENTATION-CONTRACT.md`), plus celles de la Phase 12, dans l'ordre :
- Filtres en panneau latéral dès 720 px.
- Retour du focus au déclencheur.
- Règles « grand texte » (le nom ETHALA et le libellé d'espace s'effacent selon la largeur de la barre, mesurée en em).
- Onglets du haut centrés dans la place restante entre md et lg.
- Étape `map-location-picker` du balayage reciblée.

## 2. Chantiers et fichiers

152 fichiers suivis modifiés (+5 369 / −3 482), 5 supprimés, 34 chemins nouveaux. Aucune dépendance ajoutée : `package.json` et `package-lock.json` sont inchangés.

- **Système** : tokens `src/index.css` et `tailwind.config.ts` (fil `--thread`, `--select-outline`, `--rail-locked`, ombres nommées), `cn()` étendu aux ombres personnalisées (`src/lib/utils.ts`), anneau de focus de 3 px partout (46 fichiers), primitives `Rail`, `Tick`, `FoodIcon`, `Segmented`.
- **Accueil** : `/welcome` (héros, deux parcours, fil animé, choix du rôle), `src/components/entry/*`, géométrie du fil échantillonnée (`thread-geometry.ts`), images héros/parcours `src/assets/illustrations/welcome/` (anciennes `welcome-landscape/portrait-*.webp` supprimées).
- **Propriétaire** : découverte liste ↔ carte avec cartouches compacts et synchronisation bidirectionnelle (`ExploreRow`, `MapCartouches`, `cartouche-layout`, `explore-view`), filtres en panneau latéral (`ExploreSheet`), panneau de profil, résumé de demande, brouillons dans Demandes, choix des espèces.
- **Pet-sitter** : tableau de bord en rail, évaluation, documents, envoi, zone, animaux, flux, états.
- **Admin** : navigation, charge, liste sans score, dossier avec rail, dialogues de décision, suspension.
- **Transverse** : version/build, rail des paramètres, Messages en deux volets, confidentialité, pied de page différé (CLS), espaces insécables en français (381).
- **Tests** : `e2e/lot22-ethala-15.mjs` (nouveau), lots 02/05/… adaptés avec notes « Updated in ETHALA 1.5 », 5 nouveaux tests unitaires (`tests/unit/`), `e2e/audit-layout.mjs` (fond décoratif ignoré, étape carte reciblée).
- **Documentation** : `DESIGN.md` et `.impeccable/design.json` (documenteur officiel, puis compléments Phase 12), `docs/design-studio/*` (GATE-B, UX-ARCHITECTURE, IMPLEMENTATION-CONTRACT, REQUIREMENTS-TRACE, MASTER-EXECUTION-STATUS, baseline, prototypes).
- Supprimé : `src/components/sitter/SitterCard.tsx` (inutilisé).

## 3. Preuves

| Preuve | Chemin |
|---|---|
| Avant (baseline app) | `docs/design-studio/baseline/captures/{fr,ar,extra,repro}`, `QA-BASELINE.md` |
| Directions et prototypes | `docs/design-studio/prototypes/{p03-directions,brand-identity-lab,p05-composition,motion-lab}` |
| Après (écrans) | `.impeccable/review/screens/*.png`, `desktop.png`, `mobile.png` |
| Mouvement (normal et réduit) | `.impeccable/review/motion/{normal,reduced}/` — 10 interactions : fil (chargement, parcours, propriétaire, pet-sitter, reciblage, remontée, 390, arabe), sélection liste↔carte |
| Couleurs forcées, rail 390 | `.impeccable/review/qa/forced-*.png`, `rail-390-{fr,ar}.png` |
| Filtres (OWN-007) | `.impeccable/review/qa/filters-{fr-1440,ar-1440,fr-768,fr-390}.png` |
| Zoom texte et 1920 | `.impeccable/review/qa/zoom/` |
| Performance | `.impeccable/review/qa/perf.json` |

`.impeccable/review/` est ignoré par git : ces preuves sont locales.

## 4. Tests et mesures (exécutés, Chromium uniquement)

| Commande | Résultat |
|---|---|
| `npm run typecheck` | OK |
| `npm run lint` | 0 erreur, 7 avertissements préexistants |
| `npm run check:locales` | OK |
| `npm run test:unit` | 303/303 |
| `npm run build` | OK ; bundle d'entrée 1 000,37 ko (gzip 345,83 ko ; référence 340,19 ko) |
| `npm run test:e2e` | 21/21 fichiers, **992/992 vérifications** : lots 01–15 dans la suite complète (467/467) ; lots 16–22 rejoués (525/525) parce que l'environnement a arrêté le serveur de développement pendant le lot 17. Un échec isolé dans la suite complète, lot16 « GPS: no precise coordinates are stored », est passé au nouvel essai (81/81) : instable, à surveiller |
| `node e2e/audit-layout.mjs` | 1 890 rendus (320 → 1440, fr/en/ar) : 48 chevauchements à 768, corrigés ; relance 768/1024 : 0 ; étape carte reciblée : 21 rendus, 0 |
| Zoom texte 130/150/200 % à 390, 200 % à 1280, et 1920 | 10 écrans fr/ar : 0 problème après correctifs (avant : 18 écrans en défaut à 200 %) |
| Détecteur Impeccable | `detect src` : 0 anti-pattern ; `/welcome`, `/register`, `/login` rendus : aucun constat |
| Carte live OpenFreeMap | **non testée** : hôte bloqué par le réseau de l'environnement ; carte simulée dans les tests |

### Performance

Mesures sur le build de production servi par `vite preview` et mesuré par Playwright CDP. Lighthouse n'est pas disponible ici, et aucune donnée terrain n'existe.

Conditions : CPU ×4, 150 ms RTT, 1,6 Mb/s, médiane de 3 :

| Écran | LCP | TBT | CLS |
|---|---|---|---|
| welcome mobile | 3 380 ms | 438 ms | 0 |
| welcome desktop | 3 304 ms | 320 ms | 0 |
| accueil propriétaire | 4 060 ms | 313 ms | — |
| explorer desktop | 4 124 ms | 250 ms | 0 |
| profil | 3 836 ms | 157 ms | — |
| messages | 3 408 ms | 184 ms | — |

Ces LCP dépassent l'objectif de 2,5 s. Ils sont dominés par le bundle d'entrée d'environ 1 Mo, antérieur à ce travail.

Régressions corrigées pendant la Phase 12 :
- `/welcome`, tâches longues à CPU ×4 : 2 243–3 078 ms → 463–707 ms (référence 211–230 ms).
- CLS de l'explorateur desktop : 0,105 → 0.

## 5. Les 44 exigences

Détail ligne par ligne : `REQUIREMENTS-TRACE.md`, section « Phase 12 — final dispositions ».

| Disposition | Nombre | Exigences |
|---|---|---|
| Implémentée | 18 | OWN-003, 005, 007, 011, 012, 013, 014 ; SIT-001, 005, 006, 007, 013 ; ADM-R02, R04, R05, R06, R07, R08 |
| Implémentée, partiellement testée | 20 | OWN-001, 002, 004, 006, 008, 009, 010, 016, 017, 018 ; SIT-002, 003, 004, 008, 009, 014 ; ADM-R01, R03, R11, R12 |
| Existante vérifiée | 6 | OWN-015 ; SIT-010, 011, 012 ; ADM-R09, R10 |
| Différée | 0 | Aucune ligne entière. Une partie l'est : le volet liste + détail du flux pet-sitter (dans OWN-008 et SIT-014) |
| Bloquée | 0 | Le blocage d'OpenFreeMap touche une partie des preuves d'OWN-017 et d'OWN-008 |
| Non testée | 0 | — |

## 6. Relecteurs

| Relecteur | Disposition |
|---|---|
| Finish (Impeccable) | **ship** au tour 2, après correction du contour de la notice de démo |
| Motion (Impeccable) | **ship** au tour 2, après la chute du fil en une seule animation. Note ouverte : `from` n'est pas recalculé après `setKeyframes`, exact pour la chute |
| Gardien de la marque (`nidz-color-guardian`) | Aucun bloquant ; ses conditions sont traitées : compteurs en encre, rail en couleurs forcées, captures |
| Code reviewer, Phase 10 | Aucun bloquant ; tout est corrigé |
| Code reviewer, Phase 12 | Aucun bloquant ; avertissement (marge du titre du panneau dès 768 px) corrigé |
| Documenteur | `DESIGN.md` et sidecar régénérés depuis le code livré ; deux écarts Gate B signalés (§7) |

## 7. Questions ouvertes et limites

1. **Décision à prendre** — deux écarts avec la Gate B, signalés par le documenteur :
   - au repos, les cartes gardent une ombre au lieu d'un filet fin ;
   - pastilles, lignes d'option, contrôle segmenté et onglets marquent la sélection par un fond teal et une coche, pas par le contour encre.
   
   Garder tels quels, ou aligner ?
2. Volet liste + détail du flux pet-sitter : différé (OWN-008, SIT-014).
3. Focus après fermeture : si la feuille s'ouvre d'elle-même au chargement, ou après le passage du lieu à la carte, le focus revient sur la page, comme avant.
4. Textes arabes et anglais composés pendant ce travail : non relus par un traducteur.
5. OpenFreeMap : conditions d'utilisation non vérifiées, tuiles réelles non observées ici.
6. Capture du mouvement : enregistreur de substitution (`motion-capture` d'Impeccable a refusé l'animation du fil).
7. Un seul moteur testé (Chromium) : rien sur Firefox, Safari ni un appareil réel.
8. Bundle d'entrée d'environ 1 Mo : le découpage du code est un chantier séparé.
9. Hygiène du futur commit (dépôt public) : `docs/design-studio/prototypes/` pèse 194 Mo, dont 95 Mo de traces JSON (`motion-lab/captures/perf`) et une archive `preflight-01/captures/trace-desktop.zip`. Ces traces sont exclues du dépôt (`.gitignore`) et restent locales ; leurs résultats mesurés (`perf-results.json`, statut) sont versionnés. Aucune donnée privée ni secret n'a été trouvé (recherche faite). Les trois archives `legacy-screenshots/*.zip` étaient déjà versionnées avant ce travail ; elles n'ont été ni ouvertes ni modifiées.
10. Le rail a un état `locked` défini, mais aucun écran ne le produit, donc aucune capture « Verrouillé ».

## 8. Grilles

**Préparation, 0–4 (§16)** :

| Axe | Note | Justification |
|---|---|---|
| 1 Organisation de l'agence | 3 | Agents invoqués en phase (directeur créatif, architecte UX, QA, gardien, relecteurs finish/motion/code, documenteur) ; pas les 12 |
| 2 Compétences et outils | 3 | Impeccable, Emil, détecteur, captures ; génération d'images et Lighthouse indisponibles, `motion-capture` remplacé |
| 3 Illustrations ETHALA | 3 | Illustrations fournies utilisées (héros, parcours, animaux) ; aucune nouvelle production raster |
| 4 Exigences UX | 3 | 44/44 dispositions ; 20 partiellement testées |
| 5 Références historiques | 2 | Archives non ouvertes (dépôt public) |
| 6 Identité visuelle | 3 | « Le Fil » livré, gardien sans bloquant ; deux écarts Gate B en attente |
| 7 Moodboard | 3 | Inchangé depuis la Phase 02 |
| 8 Direction créative | 3 | Gates A/B approuvées, finish « ship » ; écarts du §7.1 |
| 9 Motion | 3 | Fil et sélection livrés, motion « ship », mouvement réduit ; Chromium et enregistreur de substitution |
| 10 Capacités réelles de Claude | 3 | Navigateur, captures, traces, mesures CDP ; réseau limité |
| 11 Prototypes | 4 | Directions, laboratoires et composition capturés, approuvés aux gates |

**Travail livré, grille de `QUALITY-STANDARDS.md`** :

| Dimension | Note |
|---|---|
| Originalité et composition | 3 |
| Cohérence marque/assets | 3 |
| Typographie et hiérarchie | 3 |
| Utilisabilité responsive | 3 |
| Mouvement | 3 |
| Implémentation et performance | 2 (LCP sous contrainte au-dessus de l'objectif, bundle d'1 Mo) |

Aucun bloquant de confiance, de vie privée, de rôle, d'éligibilité ou d'accessibilité critique n'est connu.

## 9. Lancer et prévisualiser

Le travail n'est pas poussé : il n'existe que dans cet environnement. Une fois le push autorisé, sur votre machine, depuis la branche `ETHALA-1.5` :

```bash
npm ci
```

```bash
npm run dev
```

L'application est alors sur http://localhost:8080. Pour le build de production :

```bash
npm run build && npm run preview
```

## 10. Prochaine étape recommandée

Acceptez ou refusez cette version candidate, en tranchant les deux écarts Gate B (§7.1). Donnez ensuite, séparément, l'autorisation de commit et de push, en précisant si les traces lourdes des prototypes doivent être exclues (§7.9).
