# Shared synthetic content for the P03 direction prototypes (identical in all three)

All data is the app's own demo fixture (`src/data/demo-sitters.ts`) and real locale strings. No real people, no ratings, badges, availability or booking language.

Entry (`/welcome`): title « La garde de votre animal, en toute confiance. » / « رعاية حيوانك، بكل ثقة. »; subtitle « Trouvez une personne adaptée à votre compagnon, près de chez vous. » / « اعثر على شخص يناسب رفيقك، بالقرب منك. »; actions « Ouvrir un compte » / « فتح حساب » (primary) and « Se connecter » / « تسجيل الدخول ». Role choice (/start): « Faire garder mon animal — Partez l'esprit tranquille. » and « Devenir pet-sitter — Prenez soin des animaux. Gagnez de l'argent. »

Owner discovery (owner Accueil › Explorer): owner « Rex », dog, boarding, zone Alger. Count « 4 pet-sitters », order « Les plus proches de votre zone d'abord », view toggle Liste / Carte, « Filtres ». Rows:
| Name | Commune (Alger) | Services and rates (DZD) | Fit for Rex |
|---|---|---|---|
| Amina B. | Hydra | Garde chez le pet-sitter 1 200 par nuit · Promenade 600 par promenade | Confirmé (accepte les chiens) |
| Karim B. | El Biar | Garde chez le pet-sitter 900 par nuit · Promenade 500 par promenade | Confirmé |
| Youcef H. | Bab Ezzouar | Garde chez le pet-sitter 800 par nuit | À confirmer (a point to confirm with the sitter; no invented reason) |
| Nadia L. | Chéraga | Garde chez le pet-sitter 1 500 par nuit · Visite à domicile 900 par visite · Promenade 700 par promenade | Confirmé |
Sarah M. (Kouba, cats only) is excluded: a hard mismatch never appears in results.
Map: OpenFreeMap-style plain base drawn as a placeholder (no network), commune-level zones only (never a precise point), attribution line « © OpenFreeMap © OpenStreetMap ». Headlines (FR): Amina « Je garde les chiens chez moi, dans une maison avec cour clôturée. »

Sitter workspace (sitter admission hub « Ma candidature pet-sitter » / « طلبي كحارس حيوانات »): Admission (5): Informations personnelles ✓, Expérience et services ✓, Garde et sécurité ✓, Évaluation (en cours: « 10 questions, en une seule fois »), Identité (à faire, « document fictif de démonstration »). Then Publication (3, after approval): Présentation, Tarifs et durées, Disponibilités — locked until approval. One primary action: « Continuer l'évaluation ». A DemoNotice: « Prototype : aucune vérification réelle n'est effectuée. »

Art (existing only, by catalogued purpose): `docs/design-studio/prototypes/shared/legacy-welcome/welcome-landscape-1280.webp` / `-2000` and `welcome-portrait-640.webp` / `-1024` (entry), `journeys/owner-1200.webp`, `journeys/sitter-1200.webp` (role choice), `services/boarding-1200.webp`, `services/walking-1200.webp`, `application/application-intro-1200.webp`, `application/commitments-1200.webp`, animal portraits `animals/<species>-384.webp`. Masters and catalogue: `design/asset-library/ASSET-CATALOG.md`.
