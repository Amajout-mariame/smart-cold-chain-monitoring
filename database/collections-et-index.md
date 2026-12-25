
# MongoDB - Collections et Index

## 1. Présentation

Le projet Smart Cold Chain Monitoring utilise MongoDB Atlas comme système de gestion de base de données NoSQL.

La base de données permet de stocker les utilisateurs, les appareils ESP32, les lots de produits, les mesures environnementales, les alertes et les événements d'audit.

La modélisation est réalisée avec Mongoose.

## 2. Collections principales

### 2.1 Users

Cette collection contient les utilisateurs de l'application.

Informations principales :
- Identifiant MongoDB (_id).
- Nom et informations de connexion.
- Adresse e-mail.
- Mot de passe haché avec bcrypt.
- Rôle : ADMIN ou USER.

Règles :
- Les mots de passe ne sont jamais stockés en texte clair.
- Les rôles déterminent les autorisations d'accès.
- L'accès aux ressources est contrôlé côté backend.

### 2.2 Devices

Cette collection représente les équipements ESP32.

Informations principales :
- deviceId : identifiant unique de l'appareil.
- name : nom de l'appareil.
- status : état de connexion.
- location : emplacement de l'appareil.
- batch : référence vers le lot associé.
- authorizedUsers : utilisateurs autorisés.
- lastSeen : dernière communication connue.

Chaque appareil peut être associé à un lot de produits.

### 2.3 Batches

Cette collection représente les lots de produits surveillés.

Exemple de données :
- batchCode : LOT-2026-001.
- product : Vaccin.
- minTemperature : 2 °C.
- maxTemperature : 8 °C.
- minHumidity : 30 %.
- maxHumidity : 60 %.
- maxOutOfRangeMinutes : 30.
- outOfRangeMinutes : durée cumulée hors plage.
- verdict : en_cours ou état de conformité.
- status : active ou inactive.

Chaque lot possède ses propres limites de température et d'humidité.

### 2.4 Measurements

Cette collection stocke les mesures environnementales reçues depuis les appareils ESP32.

Informations principales prévues :
- deviceId : identifiant de l'appareil.
- batch : référence au lot associé, si utilisée par le modèle.
- temperature : température mesurée.
- humidity : humidité mesurée.
- timestamp : date et heure de la mesure.
- source : real ou simulated.
- outOfRange : indique si la mesure dépasse les limites autorisées.

Les mesures sont horodatées afin de permettre la consultation de l'historique.

### 2.5 Alerts

Cette collection est destinée aux notifications générées par le système.

Types d'alertes :
- Dépassement de température.
- Dépassement d'humidité.
- Appareil hors ligne.
- Non-conformité d'un lot.

Informations principales prévues :
- type : type d'alerte.
- deviceId : appareil concerné.
- batch : lot concerné, si applicable.
- message : description de l'alerte.
- status : état de traitement.
- timestamp : date de création.
- read : indique si l'alerte a été consultée.

### 2.6 AuditLogs

Cette collection conserve les événements importants liés à la sécurité et aux actions des utilisateurs.

Informations utilisées :
- user : référence à l'utilisateur.
- userEmail : adresse e-mail de l'utilisateur.
- action : action effectuée.
- resource : ressource concernée.
- ip : adresse IP.

Exemple d'événement :
- action : ACCESS_DENIED.

## 3. Relations entre les collections

Les relations principales sont les suivantes :

- Un appareil (Device) peut être associé à un lot (Batch).
- Un lot peut être associé à plusieurs mesures (Measurements).
- Un appareil peut produire plusieurs mesures.
- Un appareil ou un lot peut être concerné par plusieurs alertes.
- Un utilisateur peut être autorisé à consulter plusieurs appareils.
- Les événements d'audit peuvent être associés à des utilisateurs.

Les relations entre les documents sont principalement réalisées avec des références MongoDB (ObjectId).

## 4. Stratégie d'indexation

Les index permettent d'améliorer les performances des recherches et des filtres.

Les index suivants sont recommandés pour les principales opérations du projet.

| Collection | Champ(s) | Type d'index | Objectif |
|---|---|---|---|
| Users | email | Unique | Éviter les comptes avec le même e-mail |
| Devices | deviceId | Unique | Identifier rapidement un ESP32 |
| Batches | batchCode | Unique | Identifier chaque lot |
| Measurements | deviceId + timestamp | Composé | Consulter l'historique d'un appareil |
| Measurements | batch + timestamp | Composé | Consulter les mesures d'un lot |
| Alerts | status + timestamp | Composé | Filtrer les alertes par état et date |
| AuditLogs | user + createdAt | Composé | Consulter les événements d'un utilisateur |

Ces index constituent une stratégie recommandée. Leur présence effective doit être vérifiée dans les modèles Mongoose ou dans MongoDB Atlas.

## 5. Exemple de création d'index

```javascript
db.users.createIndex(
  { email: 1 },
  { unique: true }
);

db.devices.createIndex(
  { deviceId: 1 },
  { unique: true }
);

db.batches.createIndex(
  { batchCode: 1 },
  { unique: true }
);

db.measurements.createIndex(
  { deviceId: 1, timestamp: -1 }
);

db.measurements.createIndex(
  { batch: 1, timestamp: -1 }
);

db.alerts.createIndex(
  { status: 1, timestamp: -1 }
);

db.auditlogs.createIndex(
  { user: 1, createdAt: -1 }
);
```

Remarque : les noms exacts des champs et les contraintes doivent être vérifiés avec les schémas Mongoose avant l'exécution de ces commandes.

## 6. Conclusion

La structure MongoDB est conçue pour assurer :
- Une organisation claire des données.
- Une séparation entre les utilisateurs, les appareils et les lots.
- Un stockage horodaté des mesures.
- Une consultation efficace de l'historique.
- Une gestion des alertes et des événements de sécurité.
- Une amélioration des performances grâce aux index.
