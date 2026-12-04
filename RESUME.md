# Résumé du projet — Niort Terminal 2026

Ce document récapitule tout ce qui a été conçu, implémenté, corrigé et vérifié pour le défi **« Donnez un terminal à votre application »** (*Nuit de l'Info 2026 — Hub Niort Tech*).

---

## 1. Architecture mise en place

Pile technique : **Node.js + Express** (serveur HTTP unique servant deux représentations synchronisées).

```text
nuit-info-terminal/
├── package.json                  # Dépendance Express + scripts start / dev / test
├── README.md                     # Documentation et commandes curl pour le jury
├── RESUME.md                     # Ce fichier récapitulatif
├── data/
│   └── state.json                # Persistance de l'état partagé Web <-> Terminal
├── public/
│   ├── styles.css                # Interface Web moderne (thème sombre, cartes, barres)
│   └── app.js                    # Rafraîchissement live via GET /api/state
├── src/
│   ├── server.js                 # Point d'entrée HTTP (port 3000 par défaut)
│   ├── app.js                    # Configuration Express, routes GET/POST, 404
│   ├── middleware/
│   │   └── clientDetector.js     # Négociation de contenu (User-Agent + Accept)
│   ├── store/
│   │   └── state.js              # État partagé (quiz, votes, classement, journal)
│   ├── utils/
│   │   └── ansi.js               # Couleurs ANSI, boîtes UTF-8, tableaux, barres ≤ 80 cols
│   └── views/
│       ├── terminal/             # Vues texte pur (text/plain; charset=utf-8)
│       │   ├── home.js           # / (bannière ASCII, description 3 lignes, routes)
│       │   ├── quiz.js           # /quiz, /quiz/:id et feedback POST /quiz/:id
│       │   ├── stats.js          # /stats (jauges ANSI + journal [CLI]/[WEB])
│       │   ├── classement.js     # /classement (podium + POST équipe)
│       │   ├── info.js           # /info (architecture + mémo curl)
│       │   └── intro.js          # /intro (animation ANSI streaming < 2s)
│       └── web/                  # Vues HTML5 pour navigateurs
│           ├── layout.js         # Gabarit HTML + échappement XSS
│           └── pages.js          # Pages /, /quiz, /quiz/:id, /stats, /classement, /info
└── tests/
    └── app.test.js               # Suite de tests automatisés (node --test)
```

---

## 2. Fonctionnalités implémentées par critère

### Négociation de contenu (`src/middleware/clientDetector.js`)
- Inspecte les en-têtes `User-Agent` (détection de `curl`, `wget`, `httpie`, clients HTTP/scripts ou User-Agent absent) et `Accept` (absence de `text/html`).
- Répond avec `Content-Type: text/plain; charset=utf-8` et `Vary: Accept, User-Agent` aux clients terminal.
- Sert les pages HTML5 complètes aux navigateurs, tout en laissant passer les fichiers statiques (`/styles.css`, `/app.js`) et `/api/state`.
- Supporte un basculement manuel optionnel via `?format=terminal` ou `?format=html`.

### Niveau 1 — Accueil (`GET /`)
- Retourne du texte pur sans aucune balise HTML.
- Affiche le nom de l'application (`NIORT TERMINAL 2026`), une description exacte sur 3 lignes dans un encadré UTF-8, un tableau des routes disponibles et un résumé des compteurs en direct.

### Niveau 2 — Parcours multi-écrans
- `/quiz` : liste des 5 questions techniques (HTTP, Nuit de l'Info, sobriété 80 colonnes, codes HTTP, éco-conception) avec total de votes et taux de réussite.
- `/quiz/:id` : affichage détaillé d'une question avec barres de progression par option (`A`, `B`, `C`, `D`).
- `/stats` : statistiques globales partagées (total réponses, précision, requêtes Terminal vs Web) et journal d'activité temps réel `[CLI]` / `[WEB]`.
- `/classement` : podium des équipes/participants triés par score.
- `/info` : explication de l'architecture et mémo des commandes `curl`.

### Niveau 3 — Interaction et état partagé
- `POST /quiz/:id` (ex. `curl -sL -d "reponse=b" http://localhost:3000/quiz/2` avec `&pseudo=...` optionnel) valide la réponse, attribue +100 pts (bonne réponse) ou +20 pts (participation), met à jour les compteurs de votes, le classement et le journal.
- `POST /classement` (`-d "equipe=Nom"`) inscrit ou encourage une équipe (+15 pts).
- Les modifications sont sauvegardées dans `data/state.json` et immédiatement visibles dans les deux interfaces (terminal `curl` et navigateur web).

### Niveau 4 — Panache
- Mise en page calibrée à **80 colonnes visibles maximum** (`src/utils/ansi.js`), bordures UTF-8 (`╭─╮│╰─╯`, `┌─┬─┐`), couleurs ANSI et jauges de progression.
- Route `/intro` : animation de démarrage en streaming chunked (< 2 secondes, compatible `--max-time 10`).

---

## 3. Corrections effectuées pendant les tests

1. **Commentaire JSDoc dans `src/middleware/clientDetector.js`** : suppression de `*/*` dans le commentaire de bloc qui fermait prématurément le commentaire.
2. **Largeur des lignes dans `src/views/terminal/home.js` et `info.js`** : raccourcissement du préfixe d'invite pour éviter la troncature de la commande `curl` sur 80 colonnes.
3. **Alignement des colonnes dans `src/views/terminal/stats.js` et `classement.js`** : utilisation de `padRight` conscient des codes ANSI et remplacement des émojis double-largeur (`🥇🥈🥉`) par `★ #1`, `★ #2`, `★ #3` pour un alignement vertical exact des bordures `│`.

---

## 4. Vérifications effectuées

- **Tests automatisés (`npm test` / `tests/app.test.js`)** : 5/5 tests réussis (négociation terminal vs navigateur, zéro HTML côté terminal, respect strict des ≤ 80 colonnes visibles sur `/`, `/quiz`, `/quiz/2`, `/stats`, `/classement`, `/info`, `/intro` et `POST /quiz/2`, synchronisation de l'état partagé).
- **Tests réels avec `curl.exe`** sur `http://localhost:3000` :
  - Vérification des en-têtes `Content-Type: text/plain; charset=utf-8` et `Vary: Accept, User-Agent`.
  - Test de `POST /quiz/2` (`-d "reponse=b&pseudo=CurlCheck"`) suivi de `GET /stats` et `GET /classement` confirmant la mise à jour en direct.
- **Vérification des réponses navigateur** : simulation d'un navigateur (`Accept: text/html`) confirmant `Content-Type: text/html; charset=utf-8`, le service de `/styles.css` et la présence de `CurlCheck` dans `/classement` et `/api/state`. *(Note : l'inspection visuelle automatisée Chrome DevTools n'a pas pu se connecter car le débogage distant Chrome n'était pas activé sur le poste.)*

---

## 5. Commandes principales pour tester

Serveur actif localement sur : `http://localhost:3000`

```bash
curl.exe -sL --max-time 10 http://localhost:3000/
curl.exe -sL --max-time 10 http://localhost:3000/quiz
curl.exe -sL --max-time 10 http://localhost:3000/quiz/2
curl.exe -sL --max-time 10 -d "reponse=b" http://localhost:3000/quiz/2
curl.exe -sL --max-time 10 http://localhost:3000/stats
curl.exe -sL --max-time 10 http://localhost:3000/classement
curl.exe -sL --max-time 10 http://localhost:3000/info
curl.exe -sL --max-time 10 http://localhost:3000/intro
```
