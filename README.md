# Topo interactif du mur d'escalade de Lardy

Application web mobile pour suivre, au pied du mur, les voies faites au mur
d'escalade de Lardy (ASSGA Escalade, topo 2026-2027).

Production : <https://mur-escalade-lardy.mestres.fr>

Hébergement : Cloudflare Workers (fichiers statiques). La configuration est
dans [`wrangler.jsonc`](wrangler.jsonc) et les en-têtes HTTP (cache du service
worker, sécurité) dans [`public/_headers`](public/_headers).
## Fonctionnalités

- **Mur** (mode par défaut) : les voies d'un mur ; on passe d'un mur à
  l'autre en balayant l'écran ou avec la barre de pastilles.
- **Difficulté** : les voies d'une cotation, avec leur mur.
- **Toutes** : toutes les voies, avec des filtres (niveau min/max, faites ou
  non, tête, moulinette, à vue, flash, enchaînées, à retravailler, partielles,
  favoris, compétition) et un tri (par mur, facile→dur, dur→facile).
- **Favoris** : les voies marquées d'une étoile, avec leur mur.
- **Stats** : compteurs de progression globaux (tête, moulinette, faites),
  niveau max par style (à vue, flash, tête et moulinette propres),
  répartition des ascensions par style, voies à retravailler (partielles,
  tête avec chute ou repos, moulinette pas encore en tête) et progression par
  niveau. Tuiles et raccourcis ouvrent « Toutes » sur le filtre correspondant.
- « Tête » et « Moulinette » sont cochées indépendamment ; les compteurs
  globaux et ceux de chaque page se mettent à jour.
- Détails d'ascension (appui long ou clic droit sur Tête / Moul. pour un
  menu rapide, ou bouton crayon) : pour la tête et la moulinette, **à vue**
  ou **flash** (premier essai, sans ou avec informations), ou bien avec
  **chute**, avec **repos** et/ou **partiel** (non terminée). Une voie cochée
  sans détail est enchaînée proprement ; une ascension partielle ne compte pas
  comme faite. Le bouton d'une ascension avec chute, repos ou partielle est en
  pointillés.
- Aide « États d'une voie » : bouton (i) à côté des détails, ou Réglages →
  Aide. Elle décrit chaque état et indique s'il compte comme fait.
- Tutoriel de prise en main au premier lancement (y compris pour les
  utilisateurs d'avant le tutoriel), qu'on peut passer, et à revoir depuis
  Réglages → Aide.
- **Cotation ressentie** (feuille de détails, bouton crayon) : chaque grimpeur
  donne sa cotation d'une voie qu'il a faite, à ±4 crans de la cotation
  officielle. Voter demande la sauvegarde en ligne (un vote par code) ; la
  répartition des votes est visible de tous. Une flèche à côté de la
  cotation (rouge vers le haut : plus dure, verte vers le bas : plus facile,
  « = » : juste) compare la médiane des votes à la cotation officielle, à partir de 3 avis
  (voir [Cotations ressenties](#cotations-ressenties)).
- Favoris, notes par voie (méthode…), thème Auto / Clair / Sombre,
  taille du texte Petite / Moyenne / Grande.
- Décor de Noël, du 1er décembre au 6 janvier : de la neige qui tombe sur
  tout l'écran, un bonnet sur le logo, un sapin et des cadeaux derrière les
  voies, de la neige posée sur la barre du bas (ou en
  bas de l'écran sans barre), et une
  gerbe de flocons quand une voie devient faite. Il se coupe dans Réglages →
  Décor de Noël ; la neige et les flocons ne s'affichent pas quand le système
  demande de réduire les animations. Tout son code est isolé dans
  [`src/festive`](src/festive/index.ts) : l'application n'en pose que les
  balises.
- Sauvegarde et restauration par copier-coller d'un texte JSON, et remise à
  zéro des voies avec confirmation.
- Sauvegarde en ligne facultative (Réglages → Sauvegarde en ligne), pour
  retrouver ses voies en cas de perte ou de casse du téléphone, sans compte :
  voir [Sauvegarde en ligne](#sauvegarde-en-ligne). Tant qu'elle est active, la
  sauvegarde par copier-coller est masquée.

Les données restent dans le navigateur (`localStorage`) :

| Clé                        | Contenu                                                          |
| -------------------------- | ---------------------------------------------------------------- |
| `lardy.progress.<saison>`  | `{"mur-COULEUR": {t, m, tx, mx, s, n, g}}` (voir ci-dessous)     |
| `lardy2026.ui`             | mode, page courante de chaque mode, filtres, filtre des stats    |
| `lardy2026.theme`          | `auto`, `light` ou `dark`                                         |
| `lardy2026.fontSize`       | `small`, `medium` (défaut) ou `large`                            |
| `lardy2026.festive`        | `off` si le décor de Noël est coupé (absent = activé)            |
| `lardy2026.version`        | dernière version dont les nouveautés ont été vues                |
| `lardy2026.tutorial`       | `1` une fois le tutoriel passé ou terminé                        |
| `lardy.sync.code`          | code de sauvegarde en ligne, absent si elle est désactivée      |
| `lardy.sync.<saison>`      | révision en ligne, progression à cette révision, envoi en attente |
| `lardy.votes.<saison>`     | dernière répartition des cotations ressenties lue en ligne       |

Dans la progression : `t` / `m` = faite en tête / en moulinette, `tx` / `mx` =
détails de cette ascension (liste de codes `avue`, `flash`, `chute`, `repos`,
`partiel` ; absent = enchaînée proprement), `s` = favori, `n` = note, `g` =
cotation ressentie votée. Les détails sont des champs
ajoutés : les données sans détails restent valides telles quelles. Les
sauvegardes sont en version 3 ; les versions 1 et 2 s'importent toujours.

La progression est rangée par saison (`lardy.progress.2026-2027`…). L'ancienne
clé de la V1, `lardy2026.v1`, est reprise automatiquement dans la saison
2026-2027 au premier lancement.

Si le stockage est indisponible (navigation privée…), l'application continue
en mémoire et le signale dans les réglages.

## Sauvegarde en ligne

Facultative, activée depuis **Réglages → Sauvegarde en ligne** ou depuis l'étape
« Ne perdez pas vos voies » du tutoriel. L'usage visé est la récupération des
voies sur un nouveau téléphone (perte, casse) ; techniquement, c'est une
synchronisation, donc plusieurs appareils peuvent aussi partager un code. Pas
de compte : l'appareil crée un code de sauvegarde aléatoire de 24 caractères
(120 bits), que l'utilisateur est invité à garder en lieu sûr et à saisir sur
son nouveau téléphone. Le Worker ([`worker/`](worker)) l'attend en
`Authorization: Bearer <code>` et la base ne garde que son empreinte SHA-256.

| Requête                         | Effet                                                           |
| ------------------------------- | --------------------------------------------------------------- |
| `GET /api/progress`             | `{ seasons }` : saisons enregistrées pour ce code               |
| `GET /api/progress/<saison>`    | `{ rev, data, updatedAt }`, 404 si rien n'est enregistré        |
| `PUT /api/progress/<saison>`    | envoie `{ rev, data }` ; 409 + version en ligne si `rev` a changé |
| `DELETE /api/progress`          | efface toutes les saisons du code                               |
| `GET /api/votes/<saison>`       | `{ votes, mine }` : cotations ressenties (code facultatif)      |

Le `localStorage` reste la référence (l'application marche hors ligne) :
chaque modification part 2 secondes plus tard, et la version en ligne est
relue à l'ouverture, au retour sur l'application et au retour du réseau. Si
deux appareils ont modifié la progression entre deux synchros, la fusion se
fait voie par voie : les voies modifiées sur l'appareil qui synchronise
l'emportent, les autres viennent de la version en ligne
([`src/lib/sync.ts`](src/lib/sync.ts)).

Garde-fous contre la perte de voies :

- « Récupérer » refuse un code sans aucune sauvegarde en ligne (faute de
  frappe) au lieu de créer une sauvegarde vide sous ce code.
- Une sauvegarde effacée depuis un autre appareil (404 alors que cet appareil
  y avait déjà écrit) désactive la sauvegarde ici en gardant les voies, avec
  un message, au lieu de les remplacer par une progression vide.
- Les voies inconnues de la version installée (topo plus récent sur un autre
  appareil) sont renvoyées telles quelles, jamais supprimées.

### Cotations ressenties

Le vote d'un grimpeur est le champ `g` de sa progression : il part et revient
avec la sauvegarde en ligne (un code, un vote par voie, même sur plusieurs
appareils) et disparaît quand on l'efface. Pas de table ni de migration : le
Worker calcule la répartition à la lecture (`json_each` sur la table
`progress`). Un vote ne compte que si la voie est faite (tête ou moulinette,
pas partielle) et si la cotation fait partie de l'échelle de
[`src/lib/grades.ts`](src/lib/grades.ts), plus fine que celle du topo (5c+,
6a+…). `GET /api/votes/<saison>` est public ; avec le code, `mine` indique les
votes de ce code tels que le serveur les compte, et l'application les remplace
par son état local (vote pas encore envoyé). L'indicateur compare la médiane
des votes à la cotation officielle : « + » ou « − » à partir d'un cran
d'écart, rien sous 3 avis. La répartition est relue au lancement, au retour
sur l'application et après chaque envoi de la progression, et gardée en local
pour le hors ligne.

La base D1 `mur-assga` est déclarée dans [`wrangler.jsonc`](wrangler.jsonc) ;
son schéma est dans [`migrations/`](migrations). Pour une nouvelle migration :
`npx wrangler d1 migrations create mur-assga <nom>`, puis
`npx wrangler d1 migrations apply mur-assga --remote` avant de déployer.

Les prévisualisations des branches (Workers Builds) n'héritent pas des
liaisons de production : elles utilisent leur propre base, `mur-assga-preview`
(bloc `previews` de `wrangler.jsonc`). Une nouvelle migration doit aussi y être
appliquée, par exemple
`npx wrangler d1 execute mur-assga-preview --remote --file migrations/<fichier>.sql`.

## Application installable et hors ligne (PWA)

L'application fonctionne sans réseau après une première visite : le service
worker met en cache tout le site, données du topo comprises.

Pour l'installer comme une application, ouvrir **Réglages → Application** :

- **Android, Chrome, Edge** : bouton « Installer l'application ».
- **iPhone / iPad** : la marche à suivre est affichée (Safari → Partager →
  « Sur l'écran d'accueil »), iOS ne proposant pas d'installation directe.

Après un déploiement, la nouvelle version (nouveau topo compris) est
téléchargée en arrière-plan. Si elle arrive dans les 15 secondes qui suivent
l'ouverture de la page ou le retour sur l'application, elle est appliquée
tout de suite (rechargement automatique) : un simple rafraîchissement suffit
donc. Sinon, en cours d'utilisation, un bandeau « Nouvelle version
disponible » propose de recharger (« Mettre à jour ») ou d'attendre
(« Plus tard »). L'application vérifie les mises à jour à chaque retour au
premier plan et toutes les heures. Les voies cochées, en
`localStorage`, sont conservées.

### Notes de version

Les nouveautés de chaque version sont dans
[`src/data/release-notes.json`](src/data/release-notes.json), de la plus
récente à la plus ancienne :

```json
{ "version": "1.2.0", "date": "2026-11-02", "notes": ["Nouvelles voies au mur 3."] }
```

Une nouveauté peut aussi renvoyer vers des étapes du tutoriel pour présenter
la fonctionnalité : un lien « Voir comment ça marche » ouvre ces étapes seules.

```json
{ "text": "Ajout des tags sur les voies.", "tutorial": ["tags"] }
```

Les étapes sont définies par identifiant dans `TUTORIAL_STEPS`
([`tutorial-sheet.ts`](src/components/tutorial-sheet.ts)) ; `ONBOARDING` liste
celles de la prise en main. Une étape dédiée n'a pas à en faire partie. Un test
vérifie que chaque étape citée par les notes existe. Dans le bandeau de mise à
jour, une étape que la version installée ne connaît pas encore n'a pas de lien.

Pour publier une version (application ou topo), ajouter une entrée en tête du
fichier et reporter le même numéro dans `version` de `package.json` (vérifié
par les tests). La version la plus récente du fichier est celle de
l'application. Les notes apparaissent à trois endroits :

- **Bandeau « Nouvelle version disponible »** : un bouton (i) montre les
  nouveautés de la version en attente. Le fichier est aussi publié à la racine
  du site (`/release-notes.json`, hors cache du service worker) : la version
  installée le lit pour connaître celles de la version déployée. Sans entrée
  plus récente (ou hors ligne), le bouton n'apparaît pas.
- **Après une mise à jour** : les nouveautés des versions manquées s'affichent
  une fois au lancement (version vue gardée dans `lardy2026.version`). Rien à la
  toute première visite, ni quand le tutoriel s'ouvre (la version est quand
  même marquée vue).
- **Réglages → Nouveautés** : relire les notes de la version installée.

Les icônes PNG (`public/pwa-*.png`, `maskable-icon-512x512.png`,
`apple-touch-icon-180x180.png`, `favicon.ico`) sont générées depuis
`public/logo-assga.png` (logo du club, 512×512) : après l'avoir modifié, lancer
`npm run generate-pwa-assets` (réglages dans
[`pwa-assets.config.ts`](pwa-assets.config.ts)). Le manifeste est dans
[`vite.config.ts`](vite.config.ts).

## Mettre à jour le topo

Toutes les voies sont dans [`src/data/topo.json`](src/data/topo.json) :

```json
{ "color": "VERTE", "grade": "6a", "setter": "BC" }
{ "color": "VIOLETTE", "grade": "5a+", "competition": true }
{ "color": "BEIGE", "traverse": true }
{ "color": "ROUGE", "grade": "6c", "setter": "L", "rev": 2 }
```

- `color` : nom de la couleur en majuscules. Une nouvelle couleur doit avoir
  ses tokens `--c-<couleur>` et `--c-<couleur>-ink` dans
  [`src/styles/tokens.css`](src/styles/tokens.css).
- `grade` : une valeur de la liste `grades` (sauf traversée).
- `setter` : initiales affichées telles quelles.
- `rev` (optionnel) : révision de la voie, voir ci-dessous.

La progression d'une voie est rattachée à sa clé `mur-COULEUR`, rangée par
saison. Deux cas de renouvellement :

- **Nouvelle saison** : changer `season` (par exemple `"2027-2028"`), ainsi que
  `title` et `updated`. Tout le monde repart d'une progression vide ; celle de
  la saison précédente reste dans le navigateur. Une sauvegarde d'une autre
  saison est refusée à la restauration.
- **Voie rouverte en cours de saison** (même couleur, même mur) : ajouter
  `"rev": 2` à la voie (puis 3, 4… aux réouvertures suivantes). Sa clé
  devient `mur-COULEUR~2` : elle repart de zéro, les autres voies gardent leur
  progression. Une pastille orange « NEW » s'affiche sur le coin de sa
  couleur (« violette new » dans les textes).
  Retirer `rev` en début de saison suivante.

Le fichier est vérifié au chargement (cotation inconnue, voie en double…) et
par les tests : lancer `npm test` après chaque modification.

## Développement

Prérequis : Node.js 20.19+ ou 22.12+ (exigé par Vite 8). Avec nvm : `nvm use`
(lit [`.nvmrc`](.nvmrc)).

```sh
nvm use
npm install
npm run dev      # serveur de développement
npm test         # tests unitaires (Vitest + happy-dom)
npm run build    # vérification TypeScript + build dans dist/
npm run dev:worker  # build + Worker et base D1 locaux (wrangler dev), synchro comprise
```

Avec `npm run dev`, l'API de synchronisation n'existe pas : la synchro affiche
une erreur, le reste fonctionne.

Pile : [Vite](https://vite.dev), [Lit](https://lit.dev), TypeScript.

```
src/
  data/topo.json          données du topo
  data/release-notes.json notes de version (la plus récente = version de l'application)
  lib/                    stockage, store de progression, synchro, filtres, thème, état d'interface
  components/             composants Lit, chacun avec son fichier *.test.ts
    lardy-app             racine : en-tête, modes, vue, pastilles, feuilles
    route-pager           pager horizontal en scroll-snap
    pager-dots            barre de pastilles (point plein = toutes faites, évidé = en partie)
    route-list, route-row liste et ligne de voie
    progress-counters     compteurs tête / moulinette / faites
    mode-tabs             sélecteur de mode
    all-routes-view       mode « Toutes » : filtres, tri, liste
    bottom-sheet          feuille modale générique
    note-sheet            édition d'une note
    settings-sheet        thème, nouveautés, sauvegarde en ligne, sauvegarde manuelle, restauration, remise à zéro
    sync-panel            section « Sauvegarde en ligne » des réglages
    update-banner         bandeau « Nouvelle version disponible » et son bouton (i)
    release-notes-sheet   affichage des notes de version
    tutorial-sheet        tutoriel de prise en main (étapes, pastilles, « Passer »)
    icons                 icônes SVG partagées
  styles/tokens.css       tokens de couleur (clair + sombre) et styles globaux
worker/                   Worker Cloudflare : fichiers statiques + API /api/progress (D1)
migrations/               schéma de la base D1
```

Un clic sur une voie ne repeint que sa ligne et les compteurs : chaque composant
s'abonne au store via `StoreController` et filtre sur l'id de la voie modifiée.
