# Système de surveillance de la chaîne du froid intelligente

Un système IoT de surveillance de la chaîne du froid conçu pour suivre les conditions de stockage, collecter des mesures environnementales et détecter les situations susceptibles d'affecter la conformité des produits sensibles à la température.

Le projet combine un dispositif ESP32, une communication MQTT, un backend Node.js/Express et une base de données MongoDB. Une interface frontend développée avec React est réalisée séparément et consomme l'API du backend.

> **État du projet :** La configuration du backend, la connexion à MongoDB, la connexion à EMQX Cloud, les routes API des mesures et des alertes ainsi que la collection Postman ont été préparées. Les tests de bout en bout avec des mesures réelles provenant de l'ESP32 et l'intégration complète du frontend restent à valider.

---

## Table des matières

- [Présentation du projet](#présentation-du-projet)
- [Technologies utilisées](#technologies-utilisées)
- [Architecture du système](#architecture-du-système)
- [Fonctionnalités principales](#fonctionnalités-principales)
- [Structure du dépôt](#structure-du-dépôt)
- [Prérequis](#prérequis)
- [Installation du backend](#installation-du-backend)
- [Configuration de l'environnement](#configuration-de-lenvironnement)
- [Lancement du backend](#lancement-du-backend)
- [API REST](#api-rest)
- [Configuration MQTT](#configuration-mqtt)
- [Base de données](#base-de-données)
- [Collection Postman](#collection-postman)
- [Sécurité](#sécurité)
- [État actuel et prochaines étapes](#état-actuel-et-prochaines-étapes)

---

## Présentation du projet

Ce système a pour objectif de surveiller les conditions de stockage de produits nécessitant une chaîne du froid, tels que les vaccins ou d'autres produits sensibles à la température.

L'ESP32 collecte des données environnementales, notamment la température et l'humidité, puis les publie via MQTT. Le backend s'abonne aux topics MQTT, valide les messages reçus, enregistre les mesures dans MongoDB et génère des alertes lorsque les seuils configurés sont dépassés.

Les utilisateurs autorisés peuvent consulter les informations à travers une API REST. Le frontend utilise ces endpoints pour afficher les appareils, les lots, les mesures et les alertes.

## Technologies utilisées

| Composant | Technologie |
|---|---|
| Dispositif IoT | ESP32 |
| Protocole de communication | MQTT avec TLS |
| Plateforme MQTT | EMQX Cloud |
| Environnement backend | Node.js |
| Framework backend | Express.js |
| Base de données | MongoDB Atlas |
| ODM | Mongoose |
| Authentification | JSON Web Token (JWT) |
| Tests et documentation API | Postman |
| Frontend | React |

## Architecture du système

```text
ESP32
  |
  | Mesures de température et d'humidité
  v
EMQX Cloud (MQTT avec TLS)
  |
  | Topics MQTT : télémétrie / état
  v
Backend Node.js / Express
  |
  +---- Traitement des mesures et des états
  |
  +---- Validation et gestion des alertes
  |
  v
MongoDB Atlas
  |
  | API REST (JSON + authentification JWT)
  v
Frontend React
```

## Fonctionnalités principales

### Gestion des appareils et des lots
- Enregistrer les informations des appareils et leur lot associé.
- Suivre l'état des appareils et leur dernière date de communication.
- Définir les plages acceptables de température et d'humidité pour chaque lot.

### Traitement des mesures
- Recevoir les messages de télémétrie via MQTT.
- Valider les identifiants des appareils, la température, l'humidité, la source et l'horodatage.
- Comparer les mesures aux limites configurées pour le lot associé.
- Enregistrer les mesures dans MongoDB.
- Consulter toutes les mesures ou celles d'un appareil précis.

### Gestion des alertes
- Générer des alertes lorsque les seuils de température ou d'humidité sont dépassés.
- Suivre les événements de déconnexion des appareils.
- Générer une alerte de non-conformité du lot lorsque la durée configurée hors plage est atteinte.
- Consulter les alertes et marquer une alerte comme lue.

### Authentification
- Protéger les requêtes API à l'aide de jetons JWT de type Bearer.
- Distinguer les rôles administrateur et utilisateur lorsque l'autorisation par rôle est appliquée.

---

## Structure du dépôt

La structure principale du projet comprend :

```text
smart-cold-chain-monitoring/
├── backend/
│   ├── server.js
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── mqtt/
│       └── routes/
├── database/
├── docs/
│   └── postman/
│       └── Smart Cold Chain.postman_collection.json
├── documentation/
│   └── captures/
└── README.md
```

Le contenu exact de chaque dossier peut évoluer au cours du développement.

## Prérequis

Installer les outils suivants avant de lancer le backend :

- Node.js et npm
- Une base de données MongoDB Atlas (ou un déploiement MongoDB compatible)
- Un déploiement MQTT sur EMQX Cloud
- Git pour cloner et mettre à jour le dépôt

## Installation du backend

Cloner le dépôt :

```bash
git clone https://github.com/Amajout-mariame/smart-cold-chain-monitoring.git
cd smart-cold-chain-monitoring
```

Accéder au dossier backend et installer les dépendances :

```bash
cd backend
npm install
```

Créer un fichier `.env` dans le dossier `backend/` et le configurer avec les variables attendues par le backend.

## Configuration de l'environnement

Le backend utilise des variables d'environnement pour la connexion à la base de données, l'authentification, la configuration du serveur et les identifiants MQTT.

Créer `backend/.env` à partir du modèle suivant, puis remplacer chaque valeur indicative par les informations de vos propres services :

```env
PORT=5000

MONGO_URI=VOTRE_CHAINE_DE_CONNEXION_MONGODB
JWT_SECRET=REMPLACER_PAR_UN_SECRET_ALEATOIRE_LONG

MQTT_HOST=VOTRE_HOTE_EMQX_CLOUD
MQTT_PORT=8883
MQTT_USERNAME=VOTRE_NOM_UTILISATEUR_MQTT
MQTT_PASSWORD=VOTRE_MOT_DE_PASSE_MQTT
MQTT_TOPIC_PREFIX=kit-esp32/06/A/team06A

MAX_MEASUREMENT_GAP_SECONDS=120
```

**Important :**
- Ne jamais ajouter le véritable fichier `.env` au dépôt Git.
- Ne pas publier les mots de passe MongoDB ou MQTT, les secrets JWT ou les jetons d'accès réels.
- Vérifier que `.env` figure dans le fichier `.gitignore`.
- Le modèle ci-dessus est fourni à titre indicatif : utiliser les noms exacts des variables attendues par la configuration du backend.

## Lancement du backend

Depuis le dossier `backend/` :

```bash
node server.js
```

Lorsque la configuration est correcte, le terminal doit indiquer que les connexions MongoDB et MQTT ont réussi et que le serveur Express écoute sur le port configuré.

L'endpoint de vérification du serveur est :

```text
GET http://localhost:5000/api/health
```

Une réponse positive confirme que le serveur HTTP répond. Elle ne prouve pas, à elle seule, que des mesures réelles provenant de l'ESP32 sont reçues ou enregistrées.

## API REST

Le backend expose des groupes de routes REST sous le préfixe `/api`.

| Groupe de routes | URL de base | Description |
|---|---|---|
| Authentification | `/api/auth` | Authentification |
| Utilisateurs | `/api/users` | Opérations liées aux utilisateurs |
| Lots | `/api/batches` | Gestion des lots |
| Appareils | `/api/devices` | Gestion des appareils |
| Mesures | `/api/measurements` | Consultation des mesures |
| Alertes | `/api/alerts` | Consultation et mise à jour des alertes |

### Endpoints des mesures

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/measurements` | Récupérer les mesures. Paramètres de requête facultatifs : `deviceId`, `batchId` et `limit`. |
| GET | `/api/measurements/device/:deviceId` | Récupérer les mesures d'un appareil précis. |

Le paramètre `limit` est limité à un maximum de 500 résultats par le contrôleur actuel.

### Endpoints des alertes

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/alerts` | Récupérer les alertes. Filtres facultatifs : `status`, `deviceId` et `type`. |
| PATCH | `/api/alerts/:id/read` | Marquer une alerte comme lue. |

Les routes des mesures et des alertes nécessitent un jeton JWT de type Bearer.

Exemple d'en-tête d'autorisation :

```http
Authorization: Bearer VOTRE_JETON_JWT
```

Pour consulter la configuration complète des requêtes, les paramètres et les exemples enregistrés, utiliser la collection Postman incluse dans ce dépôt.

## Configuration MQTT

Le backend se connecte à EMQX Cloud à l'aide du protocole MQTT avec TLS.

Structure des topics configurés :

| Utilisation | Topic |
|---|---|
| Télémétrie | `kit-esp32/06/A/team06A/telemetry` |
| Commandes | `kit-esp32/06/A/team06A/commands` |
| État de l'appareil | `kit-esp32/06/A/team06A/status` |

Le backend s'abonne aux topics de télémétrie et d'état. Le topic des commandes est destiné aux messages publiés par le backend vers les appareils.

Les identifiants MQTT du backend et de l'ESP32 doivent être configurés séparément, avec des autorisations limitées aux topics nécessaires à chaque client.

## Base de données

Le projet utilise MongoDB. Les modèles de données du backend comprennent :

- **Users** — utilisateurs de l'application et leurs rôles.
- **Devices** — identifiants des appareils, emplacement, état, lot associé et utilisateurs autorisés.
- **Batches** — informations sur les produits et limites environnementales acceptables.
- **Measurements** — mesures horodatées de température et d'humidité.
- **Alerts** — notifications liées aux seuils, à l'état des appareils et à la conformité des lots.
- **AuditLogs** — enregistrement des événements pertinents liés aux utilisateurs et aux accès.

Des index sont configurés pour faciliter les recherches courantes sur les mesures, ainsi qu'une politique de conservation pour les anciennes mesures.

## Collection Postman

La collection Postman exportée est disponible à l'emplacement suivant :

```text
docs/postman/Smart Cold Chain.postman_collection.json
```

Pour l'utiliser :

1. Ouvrir Postman.
2. Sélectionner **Import**.
3. Choisir le fichier JSON de la collection dans `docs/postman/`.
4. Configurer les variables nécessaires et les jetons d'authentification dans votre environnement Postman local ou dans la collection.
5. Exécuter la requête de connexion afin d'obtenir un nouveau jeton avant de tester les endpoints protégés.

Ne jamais ajouter de mots de passe ou de jetons réels dans la collection exportée.

## Sécurité

- Stocker les identifiants et les secrets dans des variables d'environnement.
- Utiliser l'authentification JWT Bearer pour les routes protégées.
- Utiliser HTTPS/TLS pour les connexions externes lorsque cela est pris en charge, notamment MQTT avec TLS.
- Valider les messages MQTT entrants avant leur enregistrement.
- Mettre en place une autorisation basée sur les rôles et les ressources afin que chaque utilisateur puisse accéder uniquement aux appareils, lots, mesures et alertes qui lui sont autorisés.
- Ne jamais exposer les identifiants de la base de données, les identifiants MQTT, les secrets JWT ou les jetons privés sur GitHub.

## État actuel et prochaines étapes

### Éléments préparés
- Configuration de MongoDB Atlas et connexion du backend.
- Connexion du backend à EMQX Cloud.
- Abonnements MQTT aux topics de télémétrie et d'état.
- Gestionnaires des messages de mesure et d'état.
- Routes et contrôleurs API pour les mesures et les alertes.
- Collection Postman avec les requêtes documentées.
- Premières vérifications de l'API, notamment l'endpoint de santé et les requêtes de consultation.

### Éléments restant à valider ou à terminer
- Tests de bout en bout avec des mesures réelles provenant de l'ESP32.
- Vérification de la réception et de l'enregistrement des mesures et des alertes dans MongoDB.
- Vérification de la détection de la déconnexion de l'appareil à l'aide de la configuration MQTT Last Will de l'ESP32.
- Développement du frontend et intégration avec l'API REST.
- Vérification des autorisations par rôle et par ressource.
- Tests d'intégration finaux, rapport du projet et démonstration.

---

## Informations sur le projet

**Projet :** Smart Cold Chain Monitoring System  
**Sujet :** Sujet 06 — Smart Cold Chain Monitoring  
**Dépôt GitHub :** https://github.com/Amajout-mariame/smart-cold-chain-monitoring
