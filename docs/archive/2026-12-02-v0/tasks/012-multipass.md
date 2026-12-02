# Tâche 012 — Multipass, `iChannel0..3` et `Common`

## Objectif

Étendre l'adaptateur Shadertoy aux buffers A–D, aux canaux par passe et au bloc `Common`, avec feedback via le ping-pong du pipeline, puis le montrer dans le scénario Shadertoy.

## Décisions liées

- D-43 : contrat de la tranche 5.
- D-40 : ressources, liaisons `reads`, cible obligatoire, ping-pong caché.
- D-41 : bords `repeat` et `clamp`.
- D-15 : ping-pong caché.
- D-20 : ordre des passes dans la description.

## Fichiers concernés

- `src/core/shadertoy/types.ts`
- `src/core/shadertoy/adapter.ts`
- `src/scenario/ShadertoyScenario.tsx`

## Comportement attendu

- `ShadertoyBufferOptions` accepte `fragmentShader`, `channels`, `width`, `height`, `wrap?` (défaut `'clamp'`).
- `ShadertoyAdapterOptions` accepte `buffers?: Partial<Record<'a' | 'b' | 'c' | 'd', ShadertoyBufferOptions>>`, `channels?` (canaux de l'Image), `common?: string` et `resources?: readonly ResourceDescription[]`.
- Les buffers déclarés deviennent des ressources `shadertoy-buffer-a`…`-d` et des passes en cadence `frame`, exécutées dans l'ordre `a → b → c → d` avant l'Image.
- Chaque passe Image ou buffer déclare `iChannel0..3` seulement pour les canaux non nuls, liés à `{ buffer }` ou `{ resource }`.
- Un buffer peut se lire lui-même : le ping-pong du pipeline fournit l'état précédent (D-15).
- `common` est préfixé au source de chaque passe, après les déclarations d'uniforms.
- Le scénario de démonstration utilise au moins un buffer avec feedback et une Image qui lit ce buffer via `iChannel0`.

## Tests

Aucun : phase de prototypage (AGENTS.md).

## Interdits

- Pas de cubemap, son, vidéo ni image par URL.
- Pas d'`iChannelResolution`, d'`iChannelTime` ni d'uniforms de type tableau.
- Ne pas modifier le pipeline ni ses types.
- Ne pas ajouter de mécanisme de résolution dynamique des buffers.

## Vérification

`vp check` doit passer. Expliquer le diff en termes simples et signaler tout mot nouveau pour le glossaire.
