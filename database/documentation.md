
# Documentation de la Base de Données

## 1. Introduction

La base de données du projet Smart Cold Chain Monitoring est basée sur MongoDB Atlas.

Elle permet de gérer et de conserver les données nécessaires à la surveillance des conditions de stockage des produits sensibles à la température.

Le système collecte les données provenant des capteurs ESP32, les traite dans le backend Node.js et les stocke dans MongoDB.

Les principales données surveillées sont :
- La température.
- L'humidité.
- L'état de connexion des appareils.
- Les alertes environnementales.
- La conformité des lots de produits.

## 2. Architecture de persistance

L'architecture de persistance suit le flux suivant :

1. L'ESP32 collecte les mesures de température et d'humidité.
2. Les données sont envoyées au broker MQTT.
3. Le backend Node.js reçoit les messages MQTT.
4. Les données reçues sont validées.
5. Les mesures sont enregistrées dans MongoDB.
6. Les alertes sont générées lorsque les limites configurées sont dépassées.
7. Le frontend React consulte les données à travers l'API REST.

## 3. Modélisation des documents

MongoDB est une base de données orientée documents. Les informations sont organisées dans des collections contenant des documents BSON.

### 3.1 Embedding (Imbrication)

L'Embedding consiste à stocker des informations directement à l'intérieur d'un même document.

Avantages :
- Lecture rapide des données liées.
- Réduction du nombre de requêtes.
- Structure adaptée aux informations de petite taille.

Limites :
- Duplication possible des données.
- Mise à jour plus complexe lorsque les informations sont partagées.

### 3.2 Referencing (Référencement)

Le Referencing consiste à stocker une référence ObjectId vers un document d'une autre collection.

Avantages :
- Réduction de la duplication.
- Séparation des entités.
- Gestion plus simple des données indépendantes.

Dans notre projet, le référencement est adapté aux relations entre :
- Devices et Batches.
- Measurements et Devices.
- Measurements et Batches.
- Alerts et Devices.
- Users et Devices autorisés.

Cette approche facilite la gestion indépendante des appareils, des lots et des mesures historiques.

## 4. Stockage des mesures horodatées

Les mesures de température et d'humidité sont des données temporelles.

Chaque mesure doit être associée à :
- Un identifiant d'appareil.
- Une date et une heure.
- Une température.
- Une humidité.
- Une source : real ou simulated.

### 4.1 Collection standard

Une collection MongoDB standard stocke chaque mesure comme un document indépendant.

Avantages :
- Grande flexibilité.
- Indexation personnalisée.
- Facilité de consultation et de filtrage.

### 4.2 MongoDB Time Series

MongoDB propose également les collections Time Series, spécialement conçues pour les données horodatées.

Avantages :
- Optimisation du stockage des séries temporelles.
- Organisation efficace des mesures.
- Adaptation aux données générées régulièrement par les capteurs.

### 4.3 Choix de conception

Pour notre projet, une collection standard constitue l'approche de référence tant que le volume de mesures reste limité et que le modèle Mongoose actuel est basé sur des documents classiques.

Une collection Time Series pourra être étudiée si le volume des mesures devient important et si les besoins de stockage le justifient.

## 5. Stratégie d'indexation

L'indexation améliore les performances des requêtes MongoDB.

Les recherches les plus importantes concernent :
- Les mesures d'un appareil.
- Les mesures d'un lot.
- Les mesures les plus récentes.
- Les alertes non traitées.
- Les événements d'audit.

### Index composé

Un index composé utilise plusieurs champs.

Exemple :

```javascript
db.measurements.createIndex({
  deviceId: 1,
  timestamp: -1
});
```

Cet index facilite la recherche des mesures d'un appareil et leur classement par date décroissante.

Un autre exemple :

```javascript
db.measurements.createIndex({
  batch: 1,
  timestamp: -1
});
```

Il facilite la consultation de l'historique d'un lot.

Les index doivent être adaptés aux requêtes réellement exécutées par le backend.

## 6. Pipelines d'agrégation

Les pipelines d'agrégation permettent d'analyser les données et de produire des statistiques.

Ils sont particulièrement utiles pour le tableau de bord du projet.

### 6.1 $match

Filtre les documents selon une condition.

Exemple :

```javascript
db.measurements.aggregate([
  {
    $match: {
      deviceId: "esp32-01"
    }
  }
]);
```

Objectif : récupérer les mesures d'un appareil précis.

### 6.2 $group

Regroupe les documents et calcule des statistiques.

Exemple :

```javascript
db.measurements.aggregate([
  {
    $group: {
      _id: "$deviceId",
      averageTemperature: {
        $avg: "$temperature"
      },
      averageHumidity: {
        $avg: "$humidity"
      }
    }
  }
]);
```

Objectif : calculer les moyennes de température et d'humidité par appareil.

### 6.3 $bucket

Regroupe les mesures dans des intervalles numériques.

Exemple :

```javascript
db.measurements.aggregate([
  {
    $bucket: {
      groupBy: "$temperature",
      boundaries: [0, 2, 4, 6, 8, 10],
      default: "Other",
      output: {
        totalMeasurements: {
          $sum: 1
        }
      }
    }
  }
]);
```

Objectif : analyser la répartition des mesures selon des plages de température.

Ces exemples illustrent les analyses possibles. Ils doivent être adaptés aux champs et aux données réellement enregistrés dans la collection.

## 7. Gestion de la durée hors plage

Le projet prévoit de surveiller la durée pendant laquelle un lot reste en dehors de ses limites autorisées.

Chaque lot possède :
- Une température minimale.
- Une température maximale.
- Une humidité minimale.
- Une humidité maximale.
- Une durée maximale autorisée hors plage.

Le système compare les mesures reçues aux limites configurées.

La durée cumulée hors plage permet de déterminer si un lot reste conforme ou devient non conforme.

Le verdict doit être mis à jour selon les règles métier du backend.

## 8. Politique de rétention des données (TTL)

MongoDB propose les index TTL (Time To Live) pour supprimer automatiquement les documents après une durée définie.

Exemple :

```javascript
db.measurements.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 31536000 }
);
```

Cet exemple correspond à une durée d'un an.

Cependant, pour notre système de chaîne du froid, les historiques peuvent être importants pour analyser les incidents et vérifier la conformité des produits.

La rétention doit donc être définie selon les besoins du projet et les exigences de conservation.

Il ne faut pas appliquer cet index sans validation préalable de la durée de conservation souhaitée.

## 9. Sécurité et protection des données

La sécurité de la base de données repose sur plusieurs mécanismes :

- Authentification des utilisateurs avec JWT.
- Hachage des mots de passe avec bcrypt.
- Contrôle des rôles ADMIN et USER.
- Vérification des autorisations côté backend.
- Protection des informations de connexion avec les variables d'environnement.
- Accès sécurisé à MongoDB Atlas.
- Journalisation des actions sensibles dans AuditLogs.

Les identifiants et secrets ne doivent jamais être publiés dans GitHub.

## 10. Conclusion

MongoDB joue un rôle central dans le projet Smart Cold Chain Monitoring.

La modélisation des collections, les références entre documents, les index et les pipelines d'agrégation permettent de :
- Conserver les mesures environnementales.
- Suivre les appareils et les lots.
- Analyser les historiques.
- Détecter les dépassements de seuils.
- Produire des statistiques.
- Améliorer les performances des recherches.
- Assurer la traçabilité des événements.

Cette architecture constitue la base de la gestion et de l'analyse des données du système de surveillance de la chaîne du froid.
