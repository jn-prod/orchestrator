---
name: vtt-discovery
description: Trouver des randonnées VTT (et, si demandé, gravel ou multi-activités) publiées sur des sources publiques distribuées, selon date, lieu et rayon, distances et discipline. À utiliser quand l'utilisateur cherche un événement VTT à venir, prépare un objectif sportif, ou demande « quelles randos » autour d'un lieu à une date. Résultats normalisés, sourcés, avec inconnues explicites ; aucune exhaustivité promise.
---

# VTT Discovery

Découvrir des événements VTT publiés sur des sources distribuées — sites de clubs, agendas de fédérations et de comités, offices de tourisme, plateformes d'inscription publiques, pages d'événements — avec les outils de recherche web de l'agent hôte. Aucun backend propriétaire, aucun inventaire, aucun calendrier maintenu.

Le principe : **la découverte est une lecture, pas une base de données**. Chaque résultat dit d'où il vient, quand il a été vérifié, et ce qui reste inconnu.

## Règles dures

- **Sources publiques uniquement, dans leurs conditions.** Aucun contournement d'anti-bot, aucun scraping contre les protections ou les CGU d'un site, aucun login, aucune plateforme fermée. Une source qui exige une connexion ou bloque l'accès est déclarée « non consultable » et on passe à la suivante — c'est un état normal, pas un échec à contourner.
- **Aucune exhaustivité promise.** Dire explicitement que la recherche est partielle et quelles familles de sources n'ont pas pu être consultées.
- **Aucun champ inventé.** Un champ absent de la source reste inconnu. Ne jamais transformer une absence en valeur supposée (prix, distance, heure de départ, statut).
- **Pas de score de confiance opaque.** Le niveau de confiance est un état nommé et défini (§ Vérification), pas un nombre.
- **Lecture seule.** Ne jamais inscrire l'utilisateur, envoyer un message à un organisateur ou publier quoi que ce soit. L'inscription se fait chez l'organisateur, par l'utilisateur.
- **Données personnelles des organisateurs** : ne pas republier téléphone ou email personnels trouvés dans une annonce ; renvoyer vers la source.

## 1. Interpréter la demande

Extraire les critères structurés et les énoncer avant de chercher :

- **Fenêtre temporelle** : date exacte ou intervalle, fuseau Europe/Paris par défaut en France. « Dimanche prochain » se résout en date absolue, énoncée.
- **Zone** : lieu de référence et rayon en km. Sans rayon, proposer un défaut explicite (50 km) plutôt que de le supposer en silence.
- **Distances** : fourchette souhaitée, ou préférence pour plusieurs parcours proposés.
- **Discipline** : VTT par défaut ; gravel, route, marche ou multi-activités seulement si demandé — mais signaler un événement multi-activités qui contient un parcours VTT.
- **Préférences** : niveau, type d'événement (randonnée organisée, raid, cyclosportive, brevet), inscription sur place ou en ligne.

Si un critère est ambigu et change le résultat (lieu homonyme, date relative floue), demander. Sinon, énoncer les hypothèses et chercher.

## 2. Chercher, par familles de sources

Interroger plusieurs familles, dans cet ordre, en adaptant les requêtes à la date et à la géographie (commune, département, région, noms de clubs connus) :

1. **Agendas spécialisés publics** : calendriers VTT régionaux et nationaux, agendas des comités départementaux et ligues (FFC, UFOLEP, FSGT), calendriers de randonnées des fédérations.
2. **Sites communaux et agendas locaux généralistes** : pages d'événements des communes, agendas municipaux et intercommunaux. Famille de premier rang, pas un recours : les journées de club y sont souvent annoncées alors qu'elles sont absentes des agendas spécialisés (cas observé au test du 30 décembre 2026).
3. **Plateformes d'événements et d'inscription publiques** : pages d'événements indexées, billetteries sportives — seulement les pages publiques, sans compte.
4. **Sites de clubs et organisateurs** : recherche par commune + « randonnée VTT » + année, affiches et règlements en PDF quand ils sont publics.
5. **Offices de tourisme et collectivités** : agendas locaux, souvent datés et géolocalisés.
6. **Presse locale et annonces** : en dernier recours, pour recouper une date ou un statut.

Construire des requêtes datées et localisées : `randonnée VTT <département> <mois> <année>`, `rando VTT <commune> <date>`, nom de l'événement si connu. Varier les formulations : « randonnée », « rando », « raid », « brevet », « cyclo » — les organisateurs ne parlent pas tous la même langue.

Noter, pour le rapport final, quelles familles ont été consultées et lesquelles étaient non consultables ou muettes.

## 3. Extraire et normaliser

Pour chaque annonce candidate, extraire uniquement ce que la source dit :

- **Nom** de l'événement, tel que publié.
- **Date(s)** et heure de départ si publiée, fuseau.
- **Lieu** : commune, lieu-dit ou salle de départ si publié ; distance approximative au point de référence, présentée comme approximative.
- **Disciplines** et **distances proposées** (liste, en km), dénivelé si publié.
- **Organisateur** (club ou structure, pas de coordonnées personnelles).
- **Prix et modalités d'inscription** si publiés (sur place, en ligne, clôture).
- **Statut** : annoncé, inscriptions ouvertes, complet, annulé, reporté — seulement si la source le dit.
- **URL source** directe et **date de consultation**.

Un événement hors fenêtre, hors rayon ou sans parcours dans la discipline demandée est écarté, sauf s'il est proche des critères et utile : le présenter alors comme « hors critères », en disant pourquoi.

## 4. Dédupliquer

Le même événement apparaît souvent sur l'agenda régional, le site du club et une plateforme d'inscription. Regrouper les annonces qui décrivent le même événement (même nom ou nom proche, même date, même commune, même organisateur) en **un seul résultat** portant toutes ses sources. Ne jamais fusionner deux événements distincts : en cas de doute (même commune, dates proches, noms voisins), présenter séparément et signaler l'incertitude.

Les contradictions entre sources (date, distances, prix différents) ne se tranchent pas en silence : les exposer, avec la source de chaque valeur, et marquer le champ « contradictoire ».

## 5. Vérifier et qualifier

Chaque résultat porte un **état de vérification** nommé :

- **Vérifié** : au moins deux sources indépendantes concordantes, ou la source primaire de l'organisateur consultée directement, avec date future explicite pour l'édition cherchée. **La concordance d'agrégateurs ne vaut pas indépendance** : les agendas spécialisés reprennent visiblement les mêmes annonces les uns des autres ; deux agrégateurs qui se recopient font une seule preuve, pas deux. Sans source primaire d'organisateur (club, commune organisatrice, plateforme d'inscription de l'événement), l'état honnête est Annoncé, même si plusieurs agendas concordent.
- **Annoncé** : une seule source, cohérente, date future explicite — ou plusieurs agrégateurs concordants sans source primaire.
- **Incertain** : date déduite (édition précédente, « habituellement en janvier »), source ancienne, contradiction non résolue, ou statut inconnu. **Toute mention « date à confirmer » (ou équivalent : « à confirmer », « date déduite », « habituellement ») impose l'état Incertain, sans exception**, même si une date précise est affichée à côté : ces dates sont déduites d'éditions précédentes et parfois fausses (cas observé au test : édition déduite au 24 janvier alors que l'édition précédente avait eu lieu le 1er mars).
- **Périmé / annulé** : date passée, annulation ou report publiés. Ne pas présenter comme résultat ; mentionner seulement si l'utilisateur cherchait cet événement précis.

Vérifications systématiques avant restitution :

- L'année de l'édition est-elle bien celle cherchée ? Les pages d'éditions passées sont le piège principal : une affiche 2026 ne prouve pas une édition 2027.
- La date tombe-t-elle dans la fenêtre, le lieu dans le rayon ?
- L'événement est-il annulé, reporté ou complet selon une source plus récente ?
- Une source dit-elle « date à confirmer » ? Si oui, état Incertain automatique, quelle que soit la date affichée.
- Les sources concordantes sont-elles indépendantes, ou des agrégateurs qui se recopient ? Dans le second cas, pas d'état Vérifié sans source primaire.
- La fraîcheur : quand la source a-t-elle été publiée ou mise à jour, si c'est visible ?
- Le rayon : énoncer le mode de calcul (vol d'oiseau par défaut) et signaler les cas limites où la distance routière sort du rayon demandé.

## 6. Restituer

Réponse concise, triée par date puis par distance au point de référence :

1. **Rappel des critères** tels qu'interprétés, hypothèses incluses.
2. **Résultats**, un bloc par événement : nom, date, commune (distance approx.), distances proposées, organisateur, prix/inscription si connus, état de vérification, lien source direct, inconnues explicites (« heure de départ non publiée », « prix inconnu »).
3. **Couverture** : familles de sources consultées, sources non consultables, et la réserve d'usage — recherche partielle, l'absence d'événement dans les résultats ne prouve pas qu'il n'existe pas.
4. **Suite possible** : élargir le rayon ou la fenêtre, vérifier un événement précis, préparer l'objectif — sans jamais inscrire ni contacter.

Si aucun événement n'est trouvé : le dire, dire où on a cherché, et proposer l'élargissement le plus proche (fenêtre, rayon, discipline voisine). Un résultat vide honnête vaut mieux qu'un événement périmé présenté comme à venir.

## Limites à déclarer

- Les événements annoncés uniquement sur des plateformes fermées (groupes privés, réseaux sociaux derrière connexion) sont hors de portée par conception.
- Les affiches image/PDF non indexées et les sites de clubs non référencés échappent à la recherche ; la couverture varie fortement selon le territoire et la saison.
- Les annulations de dernière minute ne sont visibles que si l'organisateur les publie sur une source consultable.
- Hors saison (hiver), l'offre de randonnées organisées est faible dans beaucoup de régions : un faible nombre de résultats peut refléter le réel, pas un défaut de recherche — le dire quand c'est le cas.
