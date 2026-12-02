# glaze — Lisez-moi : point d'entrée de la mémoire de projet

_Version 0.19 · 2 décembre 2026 · façade React repensée (GlazeProvider, D-44)_

## Comment utiliser ces fichiers

Ces fichiers sont la mémoire des sessions de décision du projet PG\_LAB / glaze. Ils sont faits pour être donnés en contexte à un agent ou à une future session de travail. Chaque session ne charge que ce dont elle a besoin (voir plus bas).

- Les **décisions** (`03-decisions.md`) sont fermées : on ne les rediscute pas sans raison explicite.
- Les **questions ouvertes** (`06-questions-ouvertes.md`) ne doivent jamais être tranchées par un agent. En cas d'ambiguïté, l'agent s'arrête et demande.
- Le **glossaire** (`04-glossaire.md`) fait foi pour le vocabulaire : code, commentaires, discussions.

## Quoi charger

| Fichier                     | Contenu                                                       | Quand le charger                                  |
| --------------------------- | ------------------------------------------------------------- | ------------------------------------------------- |
| `00-lisez-moi.md`           | Ce fichier : rappel, processus, plan, amorce, journal         | toujours                                          |
| `02-charte.md`              | Charte de code                                                | toujours                                          |
| `03-decisions.md`           | Décisions fermées                                             | toujours                                          |
| `04-glossaire.md`           | Vocabulaire                                                   | toujours                                          |
| `06-questions-ouvertes.md`  | Questions non tranchées                                       | toujours                                          |
| `01-contexte-et-besoins.md` | Contexte, nature du projet, besoins, expériences de référence | session de cadrage ou de découpage                |
| `05-architecture.md`        | Modules candidats, règles de dépendance, outillage            | session de découpage en paquets                   |
| `07-workflow.md`            | Rôles, boucle d'une tâche de code, règle de fin de session    | session de workflow ou de rédaction d'`AGENTS.md` |

## Rappel essentiel

- glaze est une boîte à outils de rendu GPU (WebGL2, fragment shaders) en TypeScript, avec un cœur sans React et une façade React fine. Ce n'est pas un god lib.
- L'auteur est à l'aise en code mais **débutant sur le jargon graphique** et veut **comprendre lui-même le code produit** : diffs petits et lisibles, tout mot nouveau entre au glossaire.
- Critère de réussite global (D-11) : ré-exprimer les trois expériences de référence (Shadertoy, automate cellulaire, fractale) sans cas particulier dans le noyau.

## Point de vigilance — écouteurs d'événements

`<GlazeCanvas>` branche les événements du pointeur (D-42) ; `pan` et `zoom` branchent les leurs (D-24). Quand un scénario utilise les deux, le canvas reçoit deux jeux d'écouteurs sur `pointerdown`/`pointermove`/`pointerup`/`pointercancel`. C'est voulu : aucun mécanisme de centralisation ou de déduplication n'est ajouté. Chaque gestionnaire filtre son entrée (bouton gauche vs bouton du milieu, D-23) et le consumer reste responsable des conflits (D-19). Garder les contrôleurs (`pointer`, `view`, `uniforms`, `clock`) à identité stable pour éviter de rebrancher les écouteurs à chaque rendu.

## Processus et suite

| Étape | Contenu                                                                      | Statut                                                                           |
| ----- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1     | Charte de code                                                               | v0 écrite, à valider                                                             |
| 2     | Glossaire                                                                    | v0 écrit, à enrichir                                                             |
| 3     | Scénarios d'usage (3)                                                        | Shadertoy ébauché ; automate terminé (session 2) ; fractale terminée (session 3) |
| 4     | Découpage en paquets et règles de dépendance                                 | terminé pour le démarrage (D-30 : un seul paquet, dossiers séparés)              |
| 5     | Contrats (types et interfaces, sans implémentation) pour la première tranche | terminé (session 6, D-33 à D-36)                                                 |
| 6     | Décisions (une fiche courte par choix)                                       | abandonné, le tableau de `03-decisions.md` en tient lieu                         |
| 7     | Garde-fous et `AGENTS.md`                                                    | `AGENTS.md` en place ; garde-fous de lint (Q-12) à faire                         |
| 8     | Plan de tâches par tranches verticales                                       | tranche 5 cadrée (tâches 011–012)                                                |

## Plan ajusté

1. Session 2 : scénario de l'automate cellulaire. **Terminée.**
2. Session 3 : scénario de la fractale. **Terminée.**
3. Session 4 : découpage en paquets (Q-01, Q-02, Q-03) et vérification de `AGENTS.md`. **Terminée.**
4. Tâche 001 : amorçage du monorepo (`06afc60`). **Terminée.**
5. Session 5 : clôture de Q-15 et Q-16 (D-31, D-32). **Terminée.**
6. Session 6 : contrats de la première tranche (Shadertoy minimal — Q-04, Q-07, Q-10). **Terminée.**
7. Tâche 002 (`src/core/time`) : `Clock` et `FrameScheduler`. **Terminée.**
8. Tâche 003 (`src/core/pipeline`) : `Uniforms`, `PipelineDescription`, `PipelineRuntime` WebGL2. **Terminée.**
9. Tâche 004 (`src/core/shadertoy`) : `createShadertoyAdapter` (Shadertoy minimal). **Terminée.**
10. Tâche 005 (`src/react/`) : installer React (`react`, `react-dom`, `@types/react`, `@types/react-dom`), implémenter `<GlazeCanvas>` et un premier scénario Shadertoy dans `src/scenario/`. **Terminée (`d7e986a`).**
11. Tâche 006 (`src/core/view` + Fractale) : implémenter `View`, conversion écran → scène, `pan`, `zoom`, intégration `view` + `onMount` dans `<GlazeCanvas>`, et scénario Mandelbrot en `on-demand`. **Terminée (`34ee09e`).**
12. Tâche 007 (`src/core/pipeline`) : types de ressources, `reads` et `target` obligatoire, validation de la description. **Terminée (`vp check` OK).**
13. Tâche 008 (`PipelineRuntime`) : allocation RGBA8/NEAREST, framebuffers, liaisons de samplers, viewport par cible et ping-pong. **Terminée (`vp check` OK).**
14. Tâche 009 (`src/scenario/`) : scénario Conway minimal (init + tick + frame), sans UI. **Terminée (`vp check` OK).**
15. Session 13 : cadrage de la tranche 4 (pointeur et pinceau, Q-09). **Terminée (D-42).**
16. Tâche 010 (`src/core/pointer` + pinceau Conway) : contrôleur `Pointer`, prop `pointer` et uniformes dans `<GlazeCanvas>`, passe `brush` dans `ConwayScenario`. **Terminée (`vp check` OK).**
17. Session 16 : cadrage de la tranche 5 (Shadertoy étendu, Q-07). **Terminée (D-43).**
18. Tâche 011 (`src/core/shadertoy`) : `iMouse` fidèle, `dispose()`, scénario mis à jour. **À faire.**
19. Tâche 012 (`src/core/shadertoy` + scénario) : buffers A–D, `iChannel0..3`, `Common`, multipass. **À faire.**

## Amorce pour reprendre une session

Texte à coller au début d'une nouvelle conversation, avec les fichiers à charger en pièces jointes :

> Tu m'aides à cadrer une bibliothèque de rendu GPU en TypeScript (WebGL2, façade React) nommée glaze, pour mon laboratoire personnel PG\_LAB. Voici les fichiers de cadrage (v0.17) : lisez-moi, charte, décisions, glossaire, questions ouvertes, plus \[autres fichiers utiles\]. Ils font foi. Respecte les décisions D-01 à D-42 et le glossaire. Ne tranche aucune question ouverte sans me la poser. Aujourd'hui, nous travaillons sur : \[sujet\]. Écris le code, les noms et les commentaires selon la charte de code. N'écris aucun code avant que je te le demande.

## Journal des sessions

| Session | Date              | Résultat                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | 1er décembre 2026 | Cadrage initial, v0.1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1 bis   | 1er décembre 2026 | Workflow défini (`07-workflow.md`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2       | 1er décembre 2026 | Scénario de l'automate (Conway comme banc d'essai) terminé : D-14 à D-25, Q-09 reformulée, Q-08 précisée, Q-13 et Q-14 ouvertes puis fermées, Q-15 et Q-16 ouvertes. Document découpé en fichiers. v0.4                                                                                                                                                                                                                                                                                                                                   |
| 3       | 1er décembre 2026 | Scénario de la fractale (Mandelbrot simple) terminé : D-26 à D-28, Q-06 fermée. v0.5                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 4       | 1er décembre 2026 | Découpage initial (un seul paquet, dossiers `src/core/`, `src/react/`, `src/scenario/`) et format de description actés : D-29 à D-30, Q-01 à Q-03 fermées. `AGENTS.md` déjà en place. v0.6                                                                                                                                                                                                                                                                                                                                                |
| 5       | 1er décembre 2026 | Q-15 et Q-16 tranchées (D-31 : cadence `init` + `reset()` sur runtime/pipeline ; D-32 : statu quo D-18 sur les bords). v0.7                                                                                                                                                                                                                                                                                                                                                                                                               |
| 6       | 1er décembre 2026 | Contrats de la première tranche (Shadertoy minimal) figés : D-33 (`MAX_TICKS_PER_FRAME = 8`, Q-04), D-34 (périmètre Shadertoy minimal, Q-07), D-35 (`dispose()` explicite, Q-10), D-36 (contrats `time`, `pipeline`, `shadertoy`, `react`). v0.8                                                                                                                                                                                                                                                                                          |
| 7       | 1er décembre 2026 | Implémentation du cœur de la première tranche : `src/core/time` (`Clock`, `FrameScheduler`), `src/core/pipeline` (`Uniforms`, `PipelineDescription`, `PipelineRuntime`), `src/core/shadertoy` (`createShadertoyAdapter`), conformité `vp check`. Prochaine étape : `<GlazeCanvas>` dans `src/react/` + scénario Shadertoy. v0.9                                                                                                                                                                                                           |
| 8       | 1er décembre 2026 | Clôture documentaire de la Tâche 005 (première tranche Shadertoy minimal terminée : `src/react/GlazeCanvas.tsx`, `src/scenario/ShadertoyScenario.tsx`, `vp check` OK). v0.10                                                                                                                                                                                                                                                                                                                                                              |
| 9       | 1er décembre 2026 | Cadrage de la deuxième tranche (Fractale / `src/core/view`) : D-37 (`view` + uniforms + `invalidate`), D-38 (`onMount`), D-39 (contrats tranche 2). v0.11                                                                                                                                                                                                                                                                                                                                                                                 |
| 10      | 1er décembre 2026 | Cadrage de la troisième tranche (ping-pong + ticks) : D-40 (ressources, liaisons, cible obligatoire, ping-pong caché), D-41 (bords `repeat`/`clamp`, mode « vide » reporté), découpage en tâches 007 à 009 ; tâche 007 (types et validation) implémentée, `vp check` OK. v0.12                                                                                                                                                                                                                                                            |
| 11      | 1er décembre 2026 | Tâche 008 implémentée : `CompiledResource` (textures RGBA8/NEAREST, framebuffers, ping-pong), liaisons de samplers dans `CompiledPassProgram`, cible et viewport par passe dans `PipelineRuntime`, libération GPU ; `vp check` OK. Glossaire : « unité de texture ». Prochaine étape : tâche 009 (scénario Conway minimal). v0.13                                                                                                                                                                                                         |
| 12      | 1er décembre 2026 | Tâche 009 implémentée : `src/scenario/ConwayScenario.tsx` (R-pentomino, passes `init`/`tick`/`frame`, ping-pong et bords `repeat`), `src/main.ts` bascule sur le scénario Conway ; `vp check` OK. Glossaire : cellule, voisinage, génération, R-pentomino. Prochaine étape : cadrage de la tranche suivante (pinceau / pointeur, Q-09). v0.14                                                                                                                                                                                             |
| 13      | 1er décembre 2026 | Cadrage de la quatrième tranche (pointeur + pinceau) : D-42 (contrôleur `Pointer` injecté, instantané `position`/`previousPosition` en repère D-27, `pressed` bouton gauche, uniformes auto-injectés, événements branchés par `<GlazeCanvas>`, gestes au consumer ; passe `brush` Conway avant `step`), Q-09 fermée. Glossaire : pointeur, position précédente. Prochaine étape : tâche 010. v0.15                                                                                                                                        |
| 14      | 1er décembre 2026 | Tâche 010 implémentée : `src/core/pointer` (`Pointer`, `endFrame()`), prop `pointer` et uniformes `uPointerPosition`/`uPointerPreviousPosition`/`uPointerPressed` dans `<GlazeCanvas>`, invalidation au mouvement, et passe `brush` dans `ConwayScenario` (trait continu par segment). `vp check` OK. v0.16                                                                                                                                                                                                                               |
| 15      | 1er décembre 2026 | Revue des écouteurs d'événements : chaque ajout a son retrait et les cleanups sont appelés, donc aucun cumul. Deux jeux d'écouteurs indépendants coexistent quand pointeur et pan/zoom sont combinés (D-24, D-42) ; pas de centralisation, le consumer gère les conflits (D-19, D-23). Note ajoutée au lisez-moi. v0.17                                                                                                                                                                                                                   |
| 16      | 1er décembre 2026 | Cadrage de la tranche 5 (Shadertoy étendu) : D-43 (iMouse fidèle, iChannel0..3 par passe, buffers A–D multipass avec feedback, Common, ressources externes déclarées ; hors périmètre cubemap, son, vidéo, images URL, iChannelResolution/iChannelTime), Q-07 complétée. Glossaire : iMouse, canal, buffer Shadertoy, Common. Prochaine étape : tâche 011. v0.18                                                                                                                                                                          |
| 17      | 2 décembre 2026   | Refonte de la façade React (D-44) : `GlazeProvider` crée les contrôleurs par défaut, retient les surcharges ou les désactive (`null`), seul point de configuration ; `<GlazeCanvas>` allégé, sans props de contrôleurs ; hooks `useGlaze`/`useView`/`usePointer`/`useClock`/`useUniforms` (erreur explicite si désactivé) ; `uResolution` injecté à chaque frame. `clock: null` fige le temps et corrige le rendu continu de la fractale (D-10, D-28), validé au navigateur. Scénarios migrés, `vp check` OK. Glossaire : Provider. v0.19 |
