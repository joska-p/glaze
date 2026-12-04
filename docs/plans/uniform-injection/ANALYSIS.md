# Uniform injection — Phase 0 analysis

**Status:** Phase 0 complete. Decisions A–D were arbitrated on 2026-12-04 and are recorded in the
plan's decision log. Awaiting the go-ahead for Phase 1. No source file was modified.

This file is the evidence for Phase 1. The plan's decisions are already made; this report only
confirms that the code matches them and lists the exact edits. Line numbers are a snapshot taken
during Phase 0 and will move once Phase 1 starts.

## 1. Current flow

### 1.1 Two categories in one store

Today the same `Uniforms` store holds two kinds of values:

- **Experiment parameters** (`uGridSize`, `uBrushRadius`): set by controls or at construction,
  observable, and their changes invalidate the scheduler.
- **Frame environment values** (`uResolution`, `uView*`, `uPointer*`, `iTime`, `iResolution`,
  `uTime`, `uRealElapsed`, `uTickFlash`): written every frame with `notify: false`, never meant to
  be observed.

The Shadertoy scenario goes further: the adapter's `Uniforms` is also the provider's store
(`src/scenarios/shadertoy/Scenario.tsx:17`), so frame values and any experiment values share one
object. This is the coupling the plan removes.

### 1.2 Who writes which uniform

| Uniform(s)                                                            | Written by                      | File:line                                                                               | Timing                                                   |
| --------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `uResolution`                                                         | React facade                    | `src/react/frameUniforms.ts:26` (called at `GlazeCanvas.tsx:95`)                        | before `runtime.render`, current frame                   |
| `uViewCenter`, `uViewZoom`                                            | React facade                    | `src/react/frameUniforms.ts:29-30`                                                      | before render, only when `view` is active                |
| `uPointerPosition`, `uPointerPreviousPosition`, `uPointerPressed`     | React facade                    | `src/react/frameUniforms.ts:34-36`                                                      | before render, only when `pointer` is active             |
| `iResolution`, `iTime`, `iTimeDelta`, `iFrameRate`, `iFrame`, `iDate` | Shadertoy adapter `updateFrame` | `src/core/shadertoy/adapter.ts:83-93`, called at `src/scenarios/shadertoy/Scene.tsx:37` | after `runtime.render`; frame N renders frame N-1 values |
| `uTime`, `uRealElapsed`, `uTickFlash`                                 | SpeedLab `Scene`                | `src/scenarios/speedlab/Scene.tsx:144-151`                                              | after `runtime.render`; frame N renders frame N-1 values |
| `uBrushRadius`                                                        | Conway `Controls`               | `src/scenarios/conway/Controls.tsx:21`                                                  | on slider interaction; notifies, then invalidates        |
| `uGridSize`                                                           | Conway `Scenario`               | `src/scenarios/conway/Scenario.tsx:19`                                                  | once at construction, static                             |
| `uCounter`                                                            | runtime sampler binding         | `src/scenarios/speedlab/Scene.tsx:108,115`, bound in `PipelineRuntime.ts:121`           | per draw, outside the uniform store                      |

## 2. Call sites

| API                     | Definition                                                                                    | Call sites                                                                                                                                        | Notes                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `applyFrameUniforms`    | `src/react/frameUniforms.ts:19`                                                               | `src/react/GlazeCanvas.tsx:95`                                                                                                                    | Only call site. Writes frame values with `notify: false`.                 |
| `uniforms.set`          | `src/core/pipeline/Uniforms.ts:21`                                                            | `src/scenarios/conway/Controls.tsx:21`                                                                                                            | Experiment parameter (`uBrushRadius`).                                    |
| `uniforms.setMany`      | `src/core/pipeline/Uniforms.ts:28`                                                            | `src/react/frameUniforms.ts:39`, `src/core/shadertoy/adapter.ts:83`, `src/scenarios/speedlab/Scene.tsx:144`                                       | All three are frame values and all pass `{ notify: false }`.              |
| `engine.subscribeFrame` | `src/react/GlazeCanvas.tsx:74-79`, exposed by `Engine` at `src/core/engine/EngineStore.ts:18` | `src/react/useFps.ts:25`, `src/scenarios/shadertoy/Scene.tsx:29`, `src/scenarios/speedlab/Scene.tsx:138`, `src/scenarios/speedlab/Readout.tsx:45` | `useFps` and `Readout` are read-only; Shadertoy and SpeedLab mutate.      |
| `adapter.updateFrame`   | `src/core/shadertoy/adapter.ts:80`                                                            | `src/scenarios/shadertoy/Scene.tsx:37`                                                                                                            | Only call site.                                                           |
| `runtime.render`        | `src/core/pipeline/PipelineRuntime.ts:80`                                                     | `src/react/GlazeCanvas.tsx:102`                                                                                                                   | Only call site. `runtime.reset()` is separate (`conway/Controls.tsx:25`). |

`engine.uniforms` is also read directly by `src/scenarios/speedlab/Readout.tsx:31,52-53` (through
`useUniforms`) and written by `src/scenarios/speedlab/Scene.tsx:144`; Conway uses `useUniforms` for
its experiment parameter.

## 3. One-frame lag

The exact order inside `GlazeCanvas.onFrame` today:

```ts
applyFrameUniforms({ ... });          // GlazeCanvas.tsx:95-101
runtime.render(frame.ticksDue);       // GlazeCanvas.tsx:102
pointer?.endFrame();                  // GlazeCanvas.tsx:103
for (const listener of frameListeners) {
    listener(frame);                  // GlazeCanvas.tsx:104-106
}
```

Consequences:

- `uResolution`, `uView*` and `uPointer*` are written before `runtime.render`, so they are current.
- The Shadertoy adapter (`iResolution`, `iTime`, `iTimeDelta`, `iFrameRate`, `iFrame`, `iDate`) and
  SpeedLab (`uTime`, `uRealElapsed`, `uTickFlash`) write inside the listener loop, after
  `runtime.render`. Frame N therefore renders with the values computed for frame N-1.
- On the very first frame the store contains none of those names, so WebGL keeps the uniforms at
  their default value `0`. For Shadertoy this means `iResolution = (0, 0, 0)` and
  `fragCoord / iResolution.xy` is invalid: the first frame is not a correct image. `iFrameRate` and
  `iDate` are also zero on the first frame. SpeedLab starts with `uTime = 0`,
  `uRealElapsed = 0` and `uTickFlash = 0`, which is visually plausible but stale.
- On resize, Shadertoy's `iResolution` also lags one frame: the listener reads
  `engine.canvas.width/height` after the render that already used the old size.
- `pointer.endFrame()` after the render is correct: the environment must see the current and
  previous pointer positions, and `endFrame()` must not run before the render.

The lag is therefore real and limited to the adapter-owned Shadertoy values and the SpeedLab
values. `uResolution`, `uView*` and `uPointer*` do not lag today; the refactor must keep them
current while moving them into the environment. Phase 1 fixes both: Shadertoy supplies its values
before render, and SpeedLab is migrated to `frameUniforms`.

## 4. Phase 1 change map

Line references are to the Phase 0 snapshot. The plan's 1.1 step 4 omits `executeInitPasses`, but it
also calls `executePass`; it must receive the environment too or the code will not type-check.

| File                                       | Expected edit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/engine/types.ts` (new)           | Add `FrameContext extends FrameInfo` with `width`, `height`, `view` (`center: Point2D`, `zoom`) or `null`, and `pointer` (`position`, `previousPosition`, `pressed`) or `null`. Type-only imports from `../time/types.ts` and `../view/types.ts`. English doc comment: per-frame data the facade snapshots before a render; the core never reads controllers.                                                                                                                                                                                                                                                                                                                                                              |
| `src/core/engine/frameUniforms.ts` (new)   | Add `createFrameEnvironment(context): Record<string, UniformValue>`. Always: `uResolution: [width, height]`, `uTime: elapsedSeconds`, `uFrameDelta: deltaSeconds`, `uFrame: frameIndex`. If `view`: `uViewCenter: [center.x, center.y]`, `uViewZoom: zoom`. If `pointer`: `uPointerPosition`, `uPointerPreviousPosition`, `uPointerPressed: pressed ? 1 : 0`. English doc comment; state that `uResolution` is the drawing-buffer size.                                                                                                                                                                                                                                                                                    |
| `src/core/pipeline/PipelineRuntime.ts`     | Import `UniformValue`. Change `render(ticksDue, environment: Record<string, UniformValue> = {})`. Thread `environment` through `executeInitPasses(environment)`, `executeFrameAndTickPasses(ticksDue, environment)` and `executePass(pass, environment)`. Call `pass.program.draw(this.uniforms, environment, pass.samplerBindings)`. Phase 2 adds the collision guard at the top of `render`.                                                                                                                                                                                                                                                                                                                             |
| `src/core/pipeline/CompiledPassProgram.ts` | Change `draw(uniforms, environment, samplerBindings)`. Upload `uniforms.entries()` first, then `Object.entries(environment)`, then the sampler bindings. `uploadUniformValue` already handles numbers and 2/3/4-tuples with int/float selection.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/react/GlazeCanvas.tsx`                | Remove the `applyFrameUniforms` import and call. Add `createFrameEnvironment` and `FrameContext`. Destructure `frameUniforms` and hold it with `useLatest`. In `onFrame`, build the context from `...frame`, `canvas.width/height`, a copied `view` snapshot and a copied `pointer` snapshot; build `environment = { ...createFrameEnvironment(context), ...(frameUniformsRef.current?.(context) ?? {}) }` so a custom key overrides a standard one; call `runtime.render(frame.ticksDue, environment)`. Keep `pointer?.endFrame()` and the listener loop after the render. Keep `uniforms` in the destructure for the runtime constructor. Do not add the raw `frameUniforms` prop to the effect deps; the ref is stable. |
| `src/react/types.ts`                       | Add `frameUniforms?: (context: FrameContext) => Record<string, UniformValue>` to `GlazeCanvasProps`. Type-only imports for `FrameContext` and `UniformValue`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/react/frameUniforms.ts` (delete)      | Delete the file after removing its import and call. The `FrameUniforms` interface disappears with it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/core/shadertoy/types.ts`              | Remove the `Uniforms` import, `ShadertoyAdapterOptions.uniforms` and `ShadertoyFrameInput`. `ShadertoyAdapter` becomes `{ description, frameUniforms: (context: FrameContext) => Record<string, UniformValue>, reset }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/core/shadertoy/adapter.ts`            | Remove the `Uniforms` import, the `const uniforms = options.uniforms ?? new Uniforms()` line and the `uniforms` option. Replace `updateFrame(input)` with `frameUniforms(context)`: compute the frame rate from `context.deltaSeconds`, return `iResolution: [context.width, context.height, 1]`, `iTime: context.elapsedSeconds`, `iTimeDelta: context.deltaSeconds`, `iFrameRate`, `iFrame: context.frameIndex`, `iDate: computeDateVector(new Date())`. Keep the window state, `updateFrameRate` and `reset()`. Return `{ description, frameUniforms, reset }`. `ShadertoyFrameInput.now` had no caller; `new Date()` becomes internal.                                                                                 |
| `src/scenarios/shadertoy/Scenario.tsx`     | Remove `uniforms={adapter.uniforms}` from `<GlazeProvider>`. Keep `view={null}`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/scenarios/shadertoy/Scene.tsx`        | Remove `useEffect`, `useEngine`, `ShadertoyFrameInput` and the `engine.subscribeFrame` effect. Keep `useState` for the error overlay. Pass `frameUniforms={adapter.frameUniforms}` to `<GlazeCanvas>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/scenarios/speedlab/Scene.tsx`         | Remove `useEffect`, `useEngine` and the `engine.subscribeFrame` effect. Keep `useRef` for the real-time origin and `useState` for the error. Add a stable `frameUniforms` callback returning `uRealElapsed` (from `context.timestampMilliseconds` and the ref origin) and `uTickFlash` (`context.ticksDue > 0 ? 1 : 0`). Pass it to `<GlazeCanvas>`. Stop writing `uTime`; the standard environment supplies it. New comments in English.                                                                                                                                                                                                                                                                                  |
| `src/scenarios/speedlab/Readout.tsx`       | Remove `useUniforms`, the `Uniforms` import and `readSeconds`. Keep `useEngine`. Add a component-level `realTimeOriginRef` so an engine recreation does not reset the origin. Set the origin on the first observed frame. Sample `elapsedSeconds`, `frameDelta` and `frameIndex` from the frame, and `realElapsedSeconds` from the origin; keep `tickCount`. Display the added environment values so the lab is a useful prototyping surface.                                                                                                                                                                                                                                                                              |

No edit is expected in these files, but they were checked:

| File                                                             | Why it does not change                                                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `src/core/pipeline/types.ts`, `src/core/pipeline/Uniforms.ts`    | `UniformValue` already covers every environment value. `Uniforms.setMany` is removed in 1.3, after its last caller disappears. |
| `src/core/time/FrameScheduler.ts`, `src/core/time/types.ts`      | `FrameInfo` already carries timestamp, delta, elapsed, ticks due and frame index.                                              |
| `src/core/engine/EngineStore.ts`                                 | `Engine` and `subscribeFrame` stay; only read-only observers remain.                                                           |
| `src/react/hooks.ts`, `src/react/useFps.ts`, `src/react/Fps.tsx` | `useUniforms` stays for Conway; FPS is already a read-only frame observer.                                                     |
| `src/react/GlazeProvider.tsx`, `src/react/useLatest.ts`          | The provider still creates a default `Uniforms`; `useLatest` already has the needed shape.                                     |
| `src/react/CameraControls.tsx`                                   | Reads the engine and the view, never frame uniforms.                                                                           |
| `src/scenarios/conway/*`                                         | Already uses the standard names for `uResolution`/`uView*`/`uPointer*`; `uGridSize`/`uBrushRadius` stay experiment parameters. |
| `src/scenarios/fractal/*`                                        | Already uses `uResolution`/`uView*`; no frame values in the store.                                                             |
| `src/scenarios/shadertoy/Controls.tsx`                           | Still calls `adapter.reset`; no uniform access.                                                                                |
| `src/scenarios/speedlab/Scenario.tsx`, `Controls.tsx`            | Provider and controls unchanged; the "uTime" label stays accurate.                                                             |
| `src/scenarios/registry.ts`                                      | The SpeedLab entry stays; the scenario is migrated, not removed.                                                               |

## 5. Risks and unknowns

1. **Effect dependency risk in `GlazeCanvas`.** Resolved: `frameUniforms` is read through `useLatest`
   and must not be added raw to the effect dependency list. A new callback identity would otherwise
   recreate the runtime and the scheduler on every parent render.
2. **SpeedLab migration.** Resolved as C1: the scenario is kept and migrated. `Scene` and `Readout`
   each keep a component-level origin ref; they observe the same commit today, so the worst case is
   a one-frame offset. If that becomes visible, share one origin from `speedlab/Scenario.tsx`.
3. **Adapter state.** Resolved: the frame-rate window stays closure state. `frameUniforms` is called
   once per rendered frame, the same cadence as the old `updateFrame` listener, and `reset()` keeps
   its meaning.
4. **`knip`.** Baseline is clean (`pnpm knip` reports nothing; `vp check` passes). At checkpoint 1.1
   `createFrameEnvironment` is intentionally unused, so do not run `knip` there. At 1.2 and 1.3 it is
   used, and after deleting `src/react/frameUniforms.ts` and `ShadertoyFrameInput` no unused export
   remains. `Uniforms.setMany` is deleted in 1.3 once its last caller is gone.
5. **Init passes need the environment.** The plan's original 1.1 step 4 omitted
   `executeInitPasses`, which also calls `executePass`. The plan now threads the environment through
   it as well. No current init pass uses frame values (Conway's seed uses `uGridSize`), so this
   changes no visual.
6. **Tuple typing.** `uResolution: [width, height]` and `iResolution: [width, height, 1]` are
   contextually typed by `UniformValue`; a local `tsc` check confirmed the inferred tuple type. No
   cast should be needed.
7. **First-frame Shadertoy resolution.** Resolved: `syncCanvasDrawingBuffer` runs before
   `scheduler.start()` and clamps to at least 1, so the first `FrameContext` has a non-zero
   `width`/`height` and `iResolution` is correct on the first frame.
8. **Custom vs standard collision.** Resolved as A3: `{ ...standard, ...custom }` lets a consumer
   override a standard name. The standard names are documented as defaults, not protected. Phase 2's
   guard still covers only environment vs `Uniforms`.
9. **`uFrameDelta` semantics.** Resolved as B3: the name itself states that the value is the
   wall-clock delta between rendered frames, not the delta of `uTime`. No documentation caveat is
   needed for the name to be unambiguous.
10. **Guard throw inside the animation-frame loop.** Phase 2's guard throws from
    `PipelineRuntime.render`, which is called by `GlazeCanvas.onFrame` without a `try`/`catch`. The
    exception escapes the requestAnimationFrame callback and the scheduler does not reschedule. This
    is acceptable for a deliberate programming error and matches the non-goal "frame error handling
    or recovery"; do not add recovery.
11. **`frameUniforms` purity.** A callback that mutates `Uniforms` or a controller would invalidate
    during the render. The docs should state that `frameUniforms` only computes values from the
    context. No code guard is planned.
12. **Snapshot depth.** The `FrameContext` should own its points, not share the `Point2D` objects
    with the controllers. The plan's Appendix A copies them (`{ x, y }`) so a consumer that retains
    the context cannot observe later controller mutations. No behavioural change.
13. **`frameUniforms` prop changes do not invalidate.** Intended: frame uniforms are per-render data,
    not observable parameters. Consumers that need an interactive value should use `Uniforms`.
    Document this rather than adding invalidation on every callback identity change.
14. **SpeedLab origin after engine recreation.** `Scene` and `Readout` must keep their origins in
    component refs. A local variable inside the effect would reset on engine recreation while the
    ring continued, producing a visible jump.
15. **Docs drift.** `docs/ARCHITECTURE.md` still says the adapter owns `Uniforms` and that
    `GlazeCanvas` injects frame uniforms; Phase 2 updates it. The same file mentions a `useGlaze`
    hook that no longer exists (`useGlazeControllers`); fix that opportunistically in Phase 2.
16. **First-frame values.** `deltaSeconds` is 0 and `frameIndex` is 0 on the first rendered frame;
    `uTime` is 0 when the clock starts. This is expected and matches the old first-frame defaults,
    except for `iResolution`, `iFrameRate` and `iDate`, which are now correct on the first frame.
17. **StrictMode double mount.** Existing behaviour: the adapter's frame-rate window and the clock
    survive a canvas remount. No new risk from the environment path.

## 6. Decisions resolved

All four questions were arbitrated on 2026-12-04. The plan's decision log records the outcomes.

### Decision A — Custom vs standard name collision → A3

A custom `frameUniforms` value overrides a standard environment name (`{ ...standard, ...custom }`).
This is the idiomatic defaults-then-overrides order: the standard environment is the default layer
and `frameUniforms` is the explicit per-frame override. The Phase 2 guard stays: an environment key
that also exists in `Uniforms` throws, because `Uniforms` is the experiment-parameter layer and a
frame name there is a category error.

### Decision B — `uTimeDelta` semantics → B3

The standard name is `uFrameDelta`, mapped to `deltaSeconds`. The name states the meaning: wall-clock
delta between rendered frames, not the delta of `uTime`. Shadertoy keeps `iTimeDelta`, also from
`deltaSeconds`.

### Decision C — SpeedLab real-time origin → C1

The scenario is kept and migrated. `Scene` and `Readout` each keep a component-level origin ref,
initialized on the first frame they observe. In the current tree both subscribe in the same commit,
so they agree; the worst case is a one-frame (~16 ms) offset. If it becomes visible, share one
origin object from `speedlab/Scenario.tsx`.

### Decision D — `Uniforms.setMany` → removed

`setMany` is deleted in Phase 1.3, after the facade helper, the adapter store and the SpeedLab
listener stop calling it. The store keeps `get`, `set`, `entries`, `subscribe` and the rest.

## 7. Statement

No source file was modified in Phase 0.

## Appendix — Starting points verified

| Starting point from the template                                                                                         | Verdict                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `GlazeCanvas.onFrame` calls `applyFrameUniforms` before `runtime.render`, then `pointer.endFrame()`, then the listeners. | Confirmed at `GlazeCanvas.tsx:95-106`.                                                                        |
| Shadertoy and SpeedLab write time uniforms inside `subscribeFrame`, after the render.                                    | Confirmed: `shadertoy/Scene.tsx:29-38` and `speedlab/Scene.tsx:138-153`.                                      |
| `src/react/frameUniforms.ts` contains the React-owned injection policy.                                                  | Confirmed: it writes `uResolution`, `uView*` and `uPointer*` with `notify: false`.                            |
| `CompiledPassProgram.draw` uploads every `Uniforms` entry that matches an active uniform.                                | Confirmed at `CompiledPassProgram.ts:193-198`.                                                                |
| `Readout` reads `uTime` and `uRealElapsed` from `useUniforms()`.                                                         | Confirmed at `Readout.tsx:31,52-53`.                                                                          |
| The Shadertoy adapter owns a `Uniforms` store and exposes `updateFrame`.                                                 | Confirmed at `adapter.ts:46,80-107`; the same store is passed to the provider at `shadertoy/Scenario.tsx:17`. |
