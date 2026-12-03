# Handoff

Temporary working note. Delete it once the session's work is committed and the next topic starts.

**Date:** 2026-12-02
**Branch:** `master`
**State:** the session's work is committed on `master` (see `git log -1`). The working tree should be
clean.

## Where things stand

The session's topic was **runtime ownership**: clarify who owns the canvas, input manager, WebGL
runtime and frame scheduler, and remove the implicit provider/canvas coupling.

The chosen model:

- **The canvas owns the GPU surface** (`HTMLCanvasElement`, `InputManager`, `PipelineRuntime`,
  `FrameScheduler`).
- **The provider owns the controllers** (`View`, `Pointer`, `Clock`, `Uniforms`) and an empty
  `EngineStore`.
- **The store is the handshake**: the canvas publishes its engine when mounted and clears it
  when unmounted; controls read it through `useEngine()`.

This resolves three weak points listed in `docs/ARCHITECTURE.md`: the provider/canvas split, the
`canvasRef`/`inputManagerRef` registries mixed into `GlazeControllers`, and the mount-order
dependency in `CameraControls`.

## What changed

Added:

- `src/core/engine/EngineStore.ts` — `Engine` interface and `EngineStore` observable slot.
  `get` and `subscribe` are arrow properties with stable identity, so React can read it with
  `useSyncExternalStore`.
- `src/react/GlazeContext.ts` now carries `GlazeContextValue | null`:
  `{ controllers: GlazeControllers; engineStore: EngineStore }`.

Modified:

- `src/react/types.ts` — `GlazeControllers` no longer carries `canvasRef`/`inputManagerRef`; added
  `GlazeContextValue`; removed the `onRuntimeReady` prop from `GlazeCanvasProps`.
- `src/react/GlazeProvider.tsx` — creates the controllers and the store, exposes both through a
  **single** `GlazeContext.Provider`. The store is memoized separately so controller overrides do
  not recreate it.
- `src/react/GlazeCanvas.tsx` — uses a local `canvasRef`; creates `InputManager` only after a
  successful WebGL2 context (fixes a leak on failure); publishes the engine in the store; clears
  it on cleanup; disposes the input manager on runtime/scheduler creation failure.
- `src/react/hooks.ts` — internal `useGlazeContext()`; `useGlaze()` returns controllers;
  `useEngineStore()` returns the store; new public `useEngine()`.
- `src/react/CameraControls.tsx` — reads `useEngine()` instead of the old refs. No longer depends on
  mount or effect order.
- `src/scenario/ConwayScenario.tsx` — `Clock` and `Uniforms` are created once with `useState(() =>
  ...)`; `Reset` calls `engine?.runtime.reset()` from `Controls` (inside the provider); removed
  `onRuntimeReady` usage.
- `docs/ARCHITECTURE.md` — new `core/engine` section, updated React facade, frame flow and open
  questions.
- `docs/GLOSSARY.md` — added **Engine** and **Engine store**, updated **Provider**.

## Decisions and rationale

- **Two contexts were collapsed into one.** The first implementation used `GlazeContext` for
  controllers and a separate engine context for the store. It was unnecessary: both values are stable
  and created by the same provider. The separation now lives in the `GlazeContextValue` type. The
  original problem was mutable refs inside `GlazeControllers`, not the shared context.
- **`onRuntimeReady` was removed.** `useEngine()` gives access to the runtime and canvas
  declaratively. `onMount` and `onBeforeFrame` remain for now.
- **`useState(() => new ...)` for controllers in scenarios.** A `new Clock()` created in JSX has a
  new identity on every render; the provider's memo invalidates, `GlazeCanvas`'s effect dependencies
  change, and the whole engine is torn down and rebuilt (shaders recompiled, clock and uniforms
  reset). This is not just a perf issue: it loses state.

## Verification

- `vp check --fix` passes (32 files, no warnings, lint or type errors).
- `vp build` passes.
- No automated tests were added, per the prototype policy in `AGENTS.md`.

## Gotchas for the next agent

- `useEngine()` must be called **under** a `<GlazeProvider>`. `ConwayScenario` renders the provider
  itself, so the hook lives in `Controls`, not in `ConwayScenario`.
- The engine is `null` until `GlazeCanvas`'s effect runs. Controls must handle the null case; that is
  the point of the store.
- Never create controllers inline in JSX (`clock={new Clock()}`, `view={new View()}`). Use
  `useState(() => ...)` or another stable identity.
- `GlazeCanvas`'s main effect depends on `pipeline`, `uniforms`, `clock`, `view`, `pointer` and the
  store. Any new identity among them rebuilds the engine.
- `FractalScenario` and `ShadertoyScenario` still create their `View`/adapter inline. They work today
  because they only re-render on error, but the bug is latent.

## Suggested next steps, in order

1. **Stabilize the remaining scenarios** with the same `useState` pattern: `FractalScenario`'s
   `View`, `ShadertoyScenario`'s adapter. The user explicitly deferred this ("pas tout de suite").
2. **Provider optional / local fallbacks.** `useGlaze` still throws without a provider; the docs call
   this an implementation gap.
3. **Move frame uniform injection to the core.** `uResolution`, `uView*` and `uPointer*` are still
   applied by `src/react/frameUniforms.ts` before `runtime.render`.
4. **Unify camera controls.** `FractalScenario` still uses `pan`/`zoom` + `onMount`; `ConwayScenario`
   uses `CameraControls`. Decide on one style.
5. **Decide the fate of `onMount` and `onBeforeFrame`.** They are now redundant with `useEngine`.
6. Shadertoy features (`iMouse`, channels, buffers, `Common`, cubemaps, sound, video).

## First commands

```sh
cd /workspace/glaze
git status
git diff
vp check
vp build
```

Then read `docs/ARCHITECTURE.md` and the "Current weak points" / "Open questions" sections. They
describe the current shape and what remains open.
