# ETHALA stable3 · Stockage local et limites de la démonstration

## Données locales

La démonstration conserve un compte utilisateur par navigateur et des profils fictifs. Les rôles propriétaire et pet-sitter partagent le même compte. Les sessions d’administration sont simulées. Toute personne qui contrôle le navigateur peut inspecter ou modifier son stockage.

La version 8 de `nidz.demo` lit les versions 2 à 7 et conserve la conversion du format initial. Les vues relationnelles se calculent à partir des enregistrements existants pour éviter une deuxième copie à synchroniser.

| Donnée | Clé et relation |
| --- | --- |
| Compte | `local:` suivi de la date de création immuable, ou `local:legacy` pour l’unique compte sans date. Les comptes fictifs utilisent `sitter:` suivi de l’identifiant du profil. |
| Animal et profil | L’identifiant de l’animal et celui du profil restent associés au compte. La visibilité vient de `sitterDiscoverable`. |
| Candidature | L’identifiant de candidature et le numéro de version identifient une soumission. Les événements gardent leur identifiant, leur acteur et la version connue. Une note de lecture ne crée aucun événement. |
| Garde et avis | `careIndex` distingue les demandes des annonces. Il relie le propriétaire, l’animal et le profil, en utilisant la proposition acceptée pour une annonce. Un avis local garde son identifiant dérivé de cette garde. Les noms seuls ne permettent jamais d’attribuer un compte. |
| Signalement et décision | Chaque avis peut avoir plusieurs signalements. Chaque décision référence son signalement et son administrateur. Une révision ajoute une ligne. Les anciens signalements sans identité restent anonymes. |
| Messagerie | Un fil administratif par identifiant de compte. Les messages portent un identifiant, un auteur, une date et éventuellement une référence de contexte. Les fils privés entre particuliers restent séparés. |
| Média | Les références de photos et de documents de santé appartiennent à des espaces distincts. Les pièces jointes ont leur propre identifiant. Les contenus binaires résident dans IndexedDB, base `ethala.media`. |

Au démarrage, les anciennes images et pièces du carnet sont copiées sans réencodage. Les références remplacent les valeurs encore identiques après écriture des fichiers. Un échec laisse les données intégrées lisibles. Seules les photos correspondant à l’empreinte enregistrée sont rattachées aux instantanés historiques. La migration ne modifie ni décision, ni statut, ni date de soumission. Les miniatures de messages existantes restent lisibles. La réinitialisation de la démonstration efface les médias.

## Images

Le navigateur décode l’orientation. Chaque format est produit directement à partir des pixels d’origine, sans agrandissement. Le canevas écarte les métadonnées et les coordonnées GPS. Les nouvelles images utilisent WebP avec repli JPEG. Les tailles sont indicatives et la lisibilité prime.

| Usage | Grand côté maximal | Poids visé |
| --- | --- | --- |
| Miniature | 128 px | 5–15 Ko |
| Portrait | 1 200 px | 60–150 Ko |
| Animal | 1 600 px | 100–250 Ko |
| Galerie | 1 920 px | 150–300 Ko |
| Futur selfie | 1 920 px | 150–400 Ko |
| Future pièce d’identité | Résolution native | 300–800 Ko |

Le parcours d’identité actuel utilise exclusivement des spécimens fictifs. Pour une future capture sécurisée, prévoir la caméra frontale uniquement, une reprise de la prise de vue et une nouvelle demande d’autorisation en cas de refus. Aucun recours à la galerie. La comparaison et toutes les décisions d’admission et de modération restent humaines.

## Exigences pour un futur serveur

- Authentifier les personnes et les administrateurs. Révoquer les sessions et contrôler les droits à chaque lecture et écriture sur chaque ressource.
- Limiter les preuves d’identité et les identifiants de signalants aux administrateurs habilités. Réserver les échanges privés aux participants. Respecter les droits existants du propriétaire et du gardien accepté pour les données de soin.
- Stocker les objets dans un espace privé. Délivrer des accès temporaires après contrôle des droits et journaliser acteur, ressource, action, résultat et horodatage sans recopier le contenu.
- Appliquer les autorisations avant la recherche indexée et la pagination serveur. Départager les dates identiques par identifiant stable.
- Définir et publier les durées de conservation par catégorie avant la collecte. Prévoir la suppression des originaux, miniatures, objets orphelins et sauvegardes selon ces durées, ainsi que la traçabilité des suppressions.
