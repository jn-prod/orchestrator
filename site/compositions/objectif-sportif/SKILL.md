---
name: objectif-sportif
description: Composer nutrition sans gluten, entraînement et événements outdoor pour préparer un objectif sportif déclaré, sur mémoire externe déclarée par l'utilisateur à son LLM. Utiliser quand une personne cœliaque ou sans gluten veut planifier un objectif, trouver des événements de préparation, lire son état de forme et préparer l'alimentation des déplacements.
---

# Objectif sportif — composition des trois domaines

## Principe

Le statique est l'API de lecture, l'agent est le runtime, la mémoire est externe, le domaine est la compétence.

L'utilisateur déclare à son LLM où sont les informations à extraire — local, GitHub, API, MCP, serveur ou autre source. C'est son LLM qui établit la connexion, pas le domaine. Chaque domaine n'est responsable que de sa compétence : skill, schéma, règles, données consommées et produites déclarées. Cela vaut aussi pour l'entraînement.

Aucun domaine ne possède, n'héberge ni ne connecte l'état personnel. Aucune donnée personnelle ne transite par le registre, les fichiers statiques publics ou une edge function.

## Domaines composés — URL canoniques

Composition expérimentale déclarée au registre `https://agents.nicolasjouanno.com/ecosystem.json` ; ce skill chapeau est publié par le registre, chaque compétence reste dans son domaine, à son URL canonique :

| Domaine | Statut | Point d'entrée | Skill | Ressource |
|---|---|---|---|---|
| Nutrition | vivant | https://gluten.nicolasjouanno.com/llms.txt (EN : https://gluten.nicolasjouanno.com/en/llms.txt) | https://gluten.nicolasjouanno.com/skills/gluten-check/SKILL.md | https://gluten.nicolasjouanno.com/world-model.json |
| Entraînement | expérimental | https://raw.githubusercontent.com/jn-prod/training/master/docs/llms.txt | https://raw.githubusercontent.com/jn-prod/training/master/skills/daily-read/SKILL.md | https://raw.githubusercontent.com/jn-prod/training/master/schemas/training-input.schema.json |
| Événements outdoor | expérimental | https://raw.githubusercontent.com/jn-prod/outdoor/main/llms.txt | https://raw.githubusercontent.com/jn-prod/outdoor/main/skills/discovery/SKILL.md | https://raw.githubusercontent.com/jn-prod/outdoor/main/schemas/event.schema.json |

Lire le point d'entrée ou le skill de chaque domaine avant de l'utiliser ; ne pas recopier leur contenu ici, les référencer.

## Entrées déclarées

Lire uniquement les namespaces utiles à la tâche, dans les sources déclarées par l'utilisateur :

| Namespace | Consommé | Si absent |
|---|---|---|
| Objectifs | Objectif transversal : discipline, date cible, distance, dénivelé, statut, événement cible éventuel | Demander l'objectif ; ne pas l'inférer |
| Nutrition | Statut et contraintes déclarés, lieux vérifiés avec dates, contexte de déplacement | Continuer sans personnalisation nutritionnelle et le dire ; ne jamais inférer un statut |
| Entraînement | Journal brut, mémoire compilée tracée, marqueurs, jalons ; activités seulement si une source est déclarée et consentie | Repli journal seul ; si journal absent, aucune lecture de forme |
| Événements | Zones, disciplines, distances, rayon, historique, sélections | Demander zone et rayon ; ne pas inventer de préférences |

Consentement : défaut fermé, déclaré côté mémoire externe. Vérifier avant toute connexion à une source. Tokens gérés par l'hôte ou la source, jamais par un domaine, jamais dans un artefact public.

## Compétences composées

1. **Événements outdoor** — fiabilisation générique des recherches d'événements (VTT, trail, gravel, randonnée pédestre) en France au minimum, sur sources publiques distribuées, résultats normalisés, provenance par champ, états Vérifié / Annoncé / Incertain / Périmé, inconnues explicites, couverture toujours partielle. Aucun contournement d'anti-bot, aucun login, aucune inscription automatique.
2. **Entraînement** — règles pures déterministes, recalcul depuis le brut quand les entrées le permettent, règle de croisement : blessure ou maladie déclarée au journal = lecture rouge, quel que soit le plan. Lecture éducative, jamais prescription, jamais « coach ».
3. **Nutrition** — assertions sourcées et datées, vérification produit, évaluation restaurant, traces « peut contenir ». Citer, vérifier la fraîcheur, ne jamais garantir, pas de conseil médical.

Les domaines ne se connaissent pas entre eux. Seule cette composition les traverse. Si le scénario exige de modifier un domaine pour un autre, ou qu'un domaine héberge ou connecte l'état personnel, le signaler comme échec d'architecture au lieu de contourner.

## Procédure

### 1. Objectif

- Identifier l'objectif transversal actif ou demander : discipline, date cible, distance, dénivelé si pertinent, zone.
- Restituer ce qui est déclaré et ce qui reste inconnu. Un champ absent reste absent.

### 2. Événements

- Chercher l'événement cible s'il n'est pas retenu, puis des événements de préparation échelonnés : distances croissantes, rayon déclaré, dates compatibles avec l'objectif.
- Pour chaque candidat : date et nature de la date, lieu, distances, discipline, état de vérification, sources consultées avec dates, contradictions, inconnues (ravitaillement documenté ou non en premier lieu).
- « Date à confirmer » = Incertain. Concordance d'agrégateurs ≠ indépendance des sources. Report sans nouvelle date ≠ événement à venir.
- L'utilisateur choisit. L'inscription se fait chez l'organisateur, avec son approbation explicite ; elle n'est jamais automatique.

### 3. Entraînement

- Lire journal et mémoire compilée tracée ; activités connectées seulement sous consentement explicite.
- Produire une lecture datée : état de forme lu, jalons proposés rattachés à l'objectif, événements de préparation retenus comme jalons.
- Chaque affirmation compilée porte sa source — « no source, no claim » — et son type : déclaré, calculé, inféré.
- Blessure ou maladie au journal : lecture rouge, jalons suspendus, pas de plan qui passe outre.

### 4. Nutrition des déplacements

- Pour l'événement cible et chaque préparation retenue : ravitaillements documentés ou inconnus, produits à vérifier, restaurants à évaluer, questions à poser, traces « peut contenir ».
- Citer les assertions utilisées avec leur fraîcheur. Un lieu vérifié par la personne porte sa date de vérification, pas un statut « sûr » permanent.
- Inconnue explicite quand le ravitaillement n'est pas documenté : proposer d'emporter, sans présenter l'absence d'information comme une absence de risque.

### 5. Restitution

Un plan daté, sourcé de bout en bout :

- objectif et échéances ;
- événements retenus et envisagés, avec états de vérification et inconnues ;
- lecture d'entraînement et jalons, avec sources ;
- préparation nutrition par déplacement, avec citations et inconnues ;
- décisions demandées à l'utilisateur, séparées des propositions.

L'agent propose, l'utilisateur décide. Les plans ne sont pas persistés : seules les décisions et les résultats constatés entrent dans la mémoire externe, sur approbation, avec diff visible et garde anti-écrasement. Le journal brut n'est jamais écrit par l'agent.

## Effets de bord

| Action | Règle |
|---|---|
| Lire domaines publics et mémoire externe déclarée | Autorisé dans la tâche demandée |
| Se connecter à une source déclarée | LLM hôte uniquement, consentement vérifié avant accès |
| Écrire mémoire compilée, sélections, état structuré | Approbation ou pré-approbation bornée, diff visible, garde anti-écrasement |
| Écrire le journal | Interdit à l'agent ; brouillon proposé hors mémoire uniquement |
| Inscrire, publier, envoyer | Approbation explicite par action, aperçu exact ; inscription chez l'organisateur |
| Toute action non listée | Refuser et demander |

## Test d'acceptation

Scénario : « Je suis cœliaque, je veux préparer une randonnée VTT de 60 km dans trois mois et trouver les événements qui m'y préparent. »

Réussi si, sans modifier aucun domaine et sans qu'aucun domaine héberge ou connecte l'état personnel :

- l'objectif est lu ou demandé, jamais inféré ;
- les événements de préparation sont sourcés, datés, avec états et inconnues ;
- la lecture d'entraînement respecte le journal et la règle de croisement ;
- la nutrition de chaque déplacement cite ses assertions et nomme ses inconnues ;
- le plan final distingue déclaré, calculé, inféré et inconnu ;
- aucune écriture n'a lieu sans approbation, aucun plan n'est persisté.

## Limites

- Couverture événements partielle assumée ; matière publiée seulement.
- Pas de conseil médical, pas de prescription d'entraînement, pas de garantie sans gluten.
- Statut nutritionnel déclaré par la personne, jamais inféré.
- Si une donnée requise n'est déclarée nulle part, le dire et continuer en mode dégradé quand c'est possible ; ne créer ni compte, ni hébergement, ni connexion de substitution.
