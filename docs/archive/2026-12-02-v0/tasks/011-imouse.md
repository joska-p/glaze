# Tâche 011 — `iMouse` fidèle

## Objectif

Fournir l'uniforme `iMouse` de Shadertoy dans l'adaptateur, avec la sémantique fidèle fixée par D-43, et le visualiser dans le scénario Shadertoy.

## Décisions liées

- D-43 : contrat de la tranche 5.
- D-42 : contrôleur `Pointer` (position et position précédente en repère D-27, `pressed`).
- D-27 : convention de coordonnées de `view`.
- D-35 : `dispose()` explicite.

## Fichiers concernés

- `src/core/shadertoy/types.ts`
- `src/core/shadertoy/adapter.ts`
- `src/scenario/ShadertoyScenario.tsx`

## Comportement attendu

- `ShadertoyAdapterOptions` accepte `pointer?: Pointer`.
- L'adaptateur s'abonne au pointeur pour mémoriser le point du dernier clic et l'instant du clic (un clic peut survenir entre deux frames).
- `updateFrame` écrit `iMouse` (`vec4`) :
    - `xy` : position courante en pixels, origine en bas à gauche, négative quand le bouton n'est pas enfoncé ;
    - `zw` : point du dernier clic en pixels ;
    - signe de `z` : positif si le bouton est enfoncé, négatif sinon ;
    - signe de `w` : positif seulement à la frame où le clic a commencé, négatif sinon.
- Conversion depuis le repère D-27 : `scale = min(largeur, hauteur) / 2`, puis `x_pixels = x * scale + largeur / 2` et `y_pixels = y * scale + hauteur / 2`.
- Sans pointeur injecté, `iMouse` vaut `(0, 0, 0, 0)`.
- `reset()` efface la mémoire du clic.
- `dispose()` désabonne l'écoute du pointeur.
- Le scénario passe le même `Pointer` à l'adaptateur et à `<GlazeCanvas>`, appelle `dispose()` au démontage, et le shader par défaut affiche un repère à la position du pointeur (visible seulement quand `iMouse.z > 0`).

## Tests

Aucun : phase de prototypage (AGENTS.md).

## Interdits

- Ne pas modifier le pipeline ni `Pointer`.
- Ne pas ajouter de buffers, d'`iChannel` ni de `Common` (tâche 012).
- Ne pas ajouter `iChannelResolution`, `iChannelTime` ou des uniforms de type tableau.
- Ne pas exposer d'événements bruts au consumer (D-19).

## Vérification

`vp check` doit passer. Expliquer le diff en termes simples et signaler tout mot nouveau pour le glossaire.
