# glaze — Point d'entrée agent (`START.md`)

Si l'utilisateur te dit « lis ce document et exécute les instructions », suis exactement cette procédure **sans charger tout le dossier `docs/` inutilement**.

## 1. Identifier le mode

Regarde la demande de l'utilisateur (ou, s'il dit simplement « continue », lis la section **Plan ajusté** de [00-lisez-moi.md](00-lisez-moi.md) pour prendre la prochaine étape) :

| Mode                           | Quand l'utiliser                                              | Fichiers à lire                                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Décision / Cadrage**         | Scénario, architecture, questions ouvertes, contrats          | `00-lisez-moi.md`, `02-charte.md`, `03-decisions.md`, `04-glossaire.md`, `06-questions-ouvertes.md` (+ `01` ou `05` seulement si le sujet l'exige) |
| **Implémentation / Prototype** | Écrire du code ou exécuter une tâche `tasks/NNN-*.md`         | La fiche `tasks/NNN-*.md` (si elle existe), `02-charte.md`, `04-glossaire.md` (+ `03-decisions.md` si besoin de vérifier une contrainte)           |
| **Analyse**                    | Explorer un problème, comparer des options, auditer un module | Les fichiers de code/docs ciblés + `03-decisions.md`                                                                                               |
| **Review**                     | Relire un diff, une PR ou du code existant                    | Le diff / les fichiers concernés + `02-charte.md` + `03-decisions.md` + `04-glossaire.md`                                                          |

## 2. Démarrer immédiatement

- **En mode Décision / Cadrage :**
    - N'écris **aucun code**.
    - Résume en 2-3 lignes où on en est, puis pose **une seule question claire** pour avancer sur le sujet.
    - Ne tranche jamais une question de `06-questions-ouvertes.md` sans accord explicite.
- **En mode Implémentation / Prototype :**
    - Si un point est ambigu ou touche à une question ouverte, **arrête-toi et demande** avant de coder.
    - Écris un diff petit et lisible, en respectant le glossaire (`04-glossaire.md`) et la charte (`02-charte.md`).
    - **Pas de tests par défaut** pendant la phase de prototypage (sauf demande explicite).
    - Vérifie avec `vp check` (format, lint, types).
- **En mode Analyse :**
    - Reste factuel, cite les fichiers et symboles vérifiés, et propose des options concrètes sans modifier le code.
- **En mode Review :**
    - Vérifie la conformité à la charte (`02-charte.md`), aux décisions (`03-decisions.md`) et au glossaire (`04-glossaire.md`), puis liste les points bloquants / suggestions de façon concise.

## 3. Clôturer la session

- **Décision / Cadrage :** quand l'utilisateur valide la fin de session, mets à jour `03-decisions.md`, `06-questions-ouvertes.md`, `04-glossaire.md` (si nouveaux termes) et `00-lisez-moi.md` (statut, plan ajusté, journal, numéro de version).
- **Implémentation / Prototype :** affiche le résultat de `vp check`, explique le diff en termes simples, et signale tout mot nouveau à ajouter au glossaire.
