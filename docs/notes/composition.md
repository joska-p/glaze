# Composition note — 2026-12-02

This is an exploration note, not a decision or a contract. The previous French version is kept in
[the archive](../archive/2026-12-02-v0/08-constat-composition.fr.md).

## Symptom

`GlazeControllers` mixes two kinds of things:

- controllers: `view`, `pointer`, `clock`, `uniforms`;
- mutable registries: `canvasRef`, `inputManagerRef`.

The registries exist so `CameraControls` can find the canvas and the input manager. They are not
controllers. The context is therefore not really a "controller context".

## Current friction

- `GlazeCanvas` and `CameraControls` are siblings. The canvas writes the input manager registry in
  an effect; `CameraControls` reads it in another effect. This works because of mount/effect order,
  not because of a declarative dependency.
- `useGlaze` throws without a provider, although the previous docs described local fallbacks. The
  canvas is effectively coupled to the provider today.
- The provider creates controllers; the canvas wires them, owns the runtime and scheduler, injects
  frame uniforms and cleans up. The split is not obvious.
- Two camera-control styles coexist: `FractalScenario` uses `pan`/`zoom` through `onMount`;
  `ConwayScenario` uses `CameraControls`.
- `GlazeCanvas` exposes `onMount`, `onBeforeFrame` and `onRuntimeReady`. It is not clear which of
  these are part of the facade and which are temporary escape hatches.
- Frame uniforms (`uResolution`, `uView*`, `uPointer*`) are injected by the React facade. That
  policy could belong to the core runtime.

## Questions

- Should there be a provider at all? Should experiments create their own controllers?
- Should `CameraControls` receive the canvas explicitly instead of reading a registry?
- Who owns the WebGL context, runtime and scheduler lifecycle?
- Should frame uniform injection move to the core?
- Is multi-canvas a goal, or explicitly out of scope?
- Which callbacks should the React surface keep?

## Working assumptions (provisional)

- The core is currently free of React.
- Controllers are currently created outside the canvas.
- Interactions currently belong to the experiment.
- The render loop is currently usable without React.
