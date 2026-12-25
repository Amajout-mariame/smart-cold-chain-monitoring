# Système de surveillance de la chaîne du froid intelligente

Un système IoT de surveillance de la chaîne du froid conçu pour suivre les conditions de stockage, collecter des mesures environnementales et détecter les situations susceptibles d'affecter la conformité des produits sensibles à la température.

Le projet combine un dispositif ESP32, une communication MQTT (EMQX Cloud avec TLS), un backend Node.js/Express, une base de données MongoDB Atlas et une interface frontend React.

> **État du projet :** L'ensemble de la chaîne est intégré : backend Node.js/Express, MongoDB Atlas, EMQX Cloud (TLS), collection Postman, firmware ESP32 (avec support du **Mode Simulation** `USE_SIMULATION = true` / `source: "simulated"` en fallback matériel) et interface frontend React.

---

## Table des matières

- [Présentation du projet](#présentation-du-projet)
- [Technologies utilisées](#technologies-utilisées)
- [Architecture du système](#architecture-du-système)
- [Fonctionnalités principales](#fonctionnalités-principales)
- [Structure du dépôt](#structure-du-dépôt)
- [Prérequis](#prérequis)
- [Installation et lancement](#installation-et-lancement)
- [Configuration de l'environnement](#configuration-de-lenvironnement)
- [API REST](#api-rest)
- [Configuration MQTT](#configuration-mqtt)
- [Base de données](#base-de-données)
- [Collection Postman](#collection-postman)
- [Sécurité](#sécurité)
- [État actuel et livrables](#état-actuel-et-livrables)
- [Informations sur le projet](#informations-sur-le-projet)

---

## Présentation du projet

Ce système a pour objectif de surveiller les conditions de stockage de produits nécessitant une chaîne du froid, tels que les vaccins ou d'autres produits sensibles à la température.

L'ESP32 collecte des données environnementales (température et humidité) — ou génère des mesures simulées via `USE_SIMULATION = true` (`source: "simulated"`) en cas de panne du capteur — puis les publie via MQTT. Le backend s'abonne aux topics MQTT, valide les messages reçus, enregistre les mesures dans MongoDB et génère des alertes lorsque les seuils configurés sont dépassés.

Les utilisateurs autorisés peuvent consulter les informations et piloter la LED d'alerte à travers le dashboard React connecté à l'API REST.

## Technologies utilisées

| Composant | Technologie |
|---|---|
| Dispositif IoT | ESP32 (Arduino C++ / Mode réel ou simulation) |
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
ESP32 (DHT / Mode Simulation)
  |
  | Mesures de température et d'humidité
  v
EMQX Cloud (MQTT avec TLS)
  |
  | Topics MQTT : télémétrie / état / commandes
  v
Backend Node.js / Express
  |
  +---- Traitement des mesures et des états (LWT)
  |
  +---- Validation, commandes LED et gestion des alertes
  |
  v
MongoDB Atlas
  |
  | API REST (JSON + authentification JWT)
  v
Frontend React
