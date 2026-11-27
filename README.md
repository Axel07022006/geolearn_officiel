# GeoLearn — Discover Malaysia

Application d’apprentissage de la Malaisie réalisée pour le projet
Advanced Web Programming d’Asia Pacific University.

Technologies : Vue 3, Vue Router, Vite, Node.js, Express et MySQL.

## Fonctionnalités

- Carte interactive des États et territoires fédéraux.
- Flashcards classées par région et par thème.
- Quiz aléatoires avec un nombre de questions personnalisable.
- Scores, historique, statistiques par thème et graphique des résultats.
- Passeport : un quiz réussi sur un État débloque son tampon.
- Profil personnalisable et changement de mot de passe.
- Espace administrateur : statistiques générales et liste des comptes.
- Interface disponible en français et en anglais.

Un quiz est réussi à partir de 70 % de bonnes réponses.
Les quiz « Tous les États », « Péninsule » et « Malaisie orientale »
ne débloquent pas de tampon pour un État précis.

## Organisation

- `client/src/views` : pages de l’application.
- `client/src/components` : composants visuels réutilisables.
- `client/src/composables` : logique partagée de sélection des thèmes et régions.
- `client/src/data` : contenus pédagogiques et contours de la carte.
- `client/src/assets` : styles et images.
- `client/src/router` : navigation entre les pages.
- `server/auth` : authentification et contrôle des rôles.
- `server/player` : profils, résultats et passeport.
- `server/admin` : accès aux statistiques et comptes pour les administrateurs.
- `server/routes` : API des États.
- `server/scripts` : migrations et attribution du rôle administrateur.
- `database` : scripts SQL.

Les comptes, sessions, préférences et résultats sont enregistrés dans MySQL.
Les contenus pédagogiques sont fournis dans les fichiers du projet.

## Prérequis

- Node.js avec npm et la prise en charge de `node --watch`.
- Un serveur MySQL démarré.
- MySQL Workbench, ou un autre outil permettant d’exécuter les scripts SQL.

MySQL est nécessaire pour l’authentification, les profils, les résultats
et les fonctionnalités liées aux comptes.

## Première installation

Les commandes suivantes sont à exécuter depuis la racine du projet,
sauf indication contraire.

### 1. Installer les dépendances

```powershell
npm --prefix server install
npm --prefix client install
```

### 2. Configurer le serveur

Créer un fichier `.env` dans le dossier `server` :

```dotenv
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=VOTRE_MOT_DE_PASSE_MYSQL
DB_NAME=geolearn
PORT=3001
APP_ORIGINS=http://localhost:5173,http://localhost:3001
NODE_ENV=development
```

Adapter les identifiants à l’installation MySQL locale.
Le fichier `.env` contient la configuration personnelle et ne doit pas
être ajouté au dépôt Git.

### 3. Créer la base

Dans MySQL Workbench :

1. Se connecter au serveur MySQL.
2. Ouvrir `database/schema.sql`.
3. Exécuter le script pour créer la base `geolearn` et la table des États.

### 4. Créer les tables des comptes et des résultats

Exécuter dans cet ordre :

```powershell
npm run migrate:auth
npm run migrate:player
```

### 5. Ajouter les États et territoires

```powershell
npm run seed
```

## Lancer le projet en développement

Ouvrir deux terminaux à la racine du projet.

Dans le premier, lancer le serveur :

```powershell
npm run server
```

Dans le second, lancer l’interface :

```powershell
npm run dev
```

Adresses :

- Application : http://localhost:5173
- API : http://localhost:3001

Les deux processus doivent rester actifs.

`npm run dev` à la racine lance uniquement le client.
`npm run server` lance le serveur.

## Comptes et rôles

Créer un compte depuis la page d’inscription.

Un joueur peut consulter et modifier son profil, utiliser les activités
et consulter ou réinitialiser sa propre progression.

Un administrateur dispose également de la page `/admin`, qui affiche
les statistiques générales et une liste paginée des comptes.
Cette page est en lecture seule.

Pour attribuer le rôle administrateur à un compte existant, exécuter
dans MySQL Workbench en remplaçant l’adresse :

```sql
USE geolearn;

UPDATE users
SET role = 'admin'
WHERE email = 'adresse-du-compte@example.com';
```

Se déconnecter puis se reconnecter pour actualiser l’interface.

Les permissions sont vérifiées par le serveur à chaque accès aux routes
administratives. Masquer le lien dans le menu ne constitue pas
la protection de l’API.

## Principales routes API

| Méthode | Route | Fonction |
|---|---|---|
| GET | `/api/states` | Liste des États et territoires |
| GET | `/api/states/:slug` | Détails d’un État |
| POST | `/api/auth/register` | Inscription |
| POST | `/api/auth/login` | Connexion |
| POST | `/api/auth/logout` | Déconnexion |
| GET | `/api/auth/me` | Compte connecté |
| GET | `/api/account/profile` | Lecture du profil |
| PUT | `/api/account/profile` | Modification du profil |
| POST | `/api/account/password` | Changement du mot de passe |
| GET | `/api/account/progress` | Statistiques et derniers résultats |
| POST | `/api/account/attempts` | Enregistrement d’un quiz |
| DELETE | `/api/account/progress` | Réinitialisation de la progression |
| GET | `/api/account/passport` | Tampons débloqués |
| GET | `/api/admin/overview?page=1` | Statistiques générales et comptes |

Les routes `/api/account` nécessitent une connexion.
Les routes `/api/admin` nécessitent également le rôle administrateur.

## Vérifications manuelles

- Créer un compte et se connecter.
- Consulter une catégorie de Discover et retourner les cartes.
- Terminer un quiz puis vérifier son enregistrement dans Scores.
- Réussir un quiz sur un État et vérifier son tampon dans Passeport.
- Modifier le profil puis recharger la page.
- Changer le mot de passe et tester la connexion.
- Vérifier qu’un joueur ne peut pas accéder à l’espace administrateur.
- Vérifier le menu, les cartes et les tableaux sur un petit écran.
- Vérifier le changement de langue.
- Réinitialiser la progression avec un compte de test.

La réinitialisation supprime les résultats, les XP et les tampons associés.
Elle conserve le compte et les préférences du profil.

## Version compilée — facultatif

Pour générer une version prête à être servie par Express :

```powershell
npm run build
npm start
```

Ouvrir ensuite http://localhost:3001.

La compilation crée le dossier `client/dist`.
Ce dossier est généré automatiquement et ne doit pas être modifié à la main.
Il n’est pas nécessaire pour travailler avec `npm run dev`.

## Problèmes courants

- **Erreur de proxy ou serveur inaccessible** : vérifier que le serveur
  est lancé dans le deuxième terminal.
- **Connexion MySQL refusée** : vérifier que MySQL fonctionne et que
  les paramètres de `server/.env` sont corrects.
- **Table inexistante** : vérifier l’exécution du script de création
  de la base et des deux migrations.
- **États absents** : vérifier l’exécution de `npm run seed`.
- **Administration absente du menu** : vérifier le rôle du compte
  et se reconnecter.
- **Le client utilise un autre port que 5173** : libérer le port attendu
  ou adapter la configuration des origines autorisées.