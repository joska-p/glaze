# Uniform injection — execution plan

**Status:** Phases 1 and 2 implemented on 2026-12-04. `vp check`, `pnpm knip` and `pnpm build`
pass. Browser smoke tests remain to be confirmed by hand.
**Audience:** implementation agents working one session at a time
**Scope:** refactor the uniform injection path; no new rendering features.

## Objective

Move frame environment uniforms out of the React facade and out of the shared `Uniforms` store.
The core runtime receives an environment record on every `render` call and injects it into each
pass. The React facade only builds a `FrameContext` and forwards it. Experiment-specific frame
uniforms are supplied before render through a `frameUniforms` callback.

This fixes the one-frame lag and makes the core usable without React.

## Success criteria

- `src/react/frameUniforms.ts` is deleted.
- `PipelineRuntime.render(ticksDue, environment)` is the only path for frame-varying uniforms.
- The engine never writes frame values into `Uniforms`.
- The Shadertoy adapter supplies its frame uniforms before render; no post-render uniform mutation
  remains.
- `iTime`, `iResolution` and the standard environment reflect the current frame, including the
  first.
- A collision between an environment name and a `Uniforms` entry throws a clear error.
- `vp check` passes; `pnpm knip` reports no new issue; the four scenarios are smoke-tested.
- `docs/ARCHITECTURE.md` and `docs/GLOSSARY.md` describe the new ownership.

## Non-goals

- Per-pass uniform scoping or a uniform declaration system.
- Multi-canvas sharing one provider or one set of controllers.
- Target-specific `uResolution` (it stays the drawing-buffer size).
- Matrix, array, `ivec` or `bvec` uniforms.
- Shadertoy channels, buffers, `Common`, cubemaps, sound or video.
- Automated tests (unless the user asks).
- Frame error handling or recovery.
- Making the provider optional or adding local fallbacks.

## Decisions already made

These are not open for re-litigation. If one cannot be implemented as written, stop and ask.

D1. **Two categories.** Experiment parameters live in `Uniforms` (observable, changes invalidate).
Frame environment values are per-render data (not stored, no notification).

D2. **Runtime injection.** `PipelineRuntime` receives the merged environment and uploads it after
the user store. Phase 2 adds a guard that throws on an environment/`Uniforms` collision, so the
upload order only matters as a fallback if the guard is bypassed.

D3. **Facade builds context.** `GlazeCanvas` snapshots `FrameInfo`, canvas size, view and pointer
into a `FrameContext` before rendering. The core does not read controllers.

D4. **Standard environment names.** `uResolution`, `uTime`, `uFrameDelta`, `uFrame`,
`uViewCenter`, `uViewZoom`, `uPointerPosition`, `uPointerPreviousPosition`, `uPointerPressed`.
`uFrameDelta` is the wall-clock delta between rendered frames, not the delta of `uTime`.
`uView*` and `uPointer*` are present only when the controller is active.

D5. **Custom frame uniforms.** `GlazeCanvas` accepts
`frameUniforms?: (context: FrameContext) => Record<string, UniformValue>`. It is called once per
rendered frame, before `runtime.render`, and its result is merged over the standard environment
(`{ ...standard, ...custom }`), the idiomatic defaults-then-overrides order. A custom value
therefore overrides a standard name. The standard names are the default layer, documented but not
protected.

D6. **Shadertoy names are adapter-owned.** The adapter maps `FrameContext` to `iTime`,
`iResolution`, `iDate`, etc. The core does not know Shadertoy.

D7. **`uResolution` stays screen-sized.** It is the drawing-buffer size, as today. Per-target
resolution is deferred.

D8. **One provider = one canvas.** Two canvases need two nested providers. Document this
limitation; do not design for shared controllers.

D9. **Post-render observation only.** `engine.subscribeFrame` remains for FPS and readouts. It
must not mutate uniforms.

D10. **Minimal surface.** The only new concepts are `FrameContext`, `createFrameEnvironment` and
the `frameUniforms` prop. No declaration system, no per-pass stores, no generic middleware.

D11. **SpeedLab kept as the frame-uniform lab.** The scenario is not deleted. It is migrated in
Phase 1.3 and becomes the place to prototype frame uniforms: the ring keeps `uTime`, `uRealElapsed`
and `uTickFlash`, and the readout exposes the frame delta and frame index behind `uFrameDelta` and
`uFrame`, alongside clock and real time. No post-render mutation remains.

## Invariants

- `src/core/` must not import React.
- `Uniforms` must not receive frame values.
- `frameUniforms` runs before `runtime.render`; `pointer.endFrame()` runs after it.
- The merged environment is the source of truth for uniform values; standard names are documented
  defaults, not protected.
- Existing visuals must not change except for the lag fix.
- New code and comments in English; leave existing French comments and messages alone.

## Workflow

Phase 0 is a read-only analysis gate. Phase 1 implements in three checkpoints; each checkpoint
leaves the app working. Phase 2 adds the guard and updates docs. Do not skip Phase 0.

At the start of every session: read this file, `ANALYSIS.md`, and the files listed for the next
checkpoint. At the end: update `## Progress`, record any decision in `## Decision log`, and state
the next checkpoint.

---

## Phase 0 — Analysis (read-only)

**Goal:** confirm the current flow and produce a concrete change map. Do not modify source code.

**Read:**

- `src/core/pipeline/PipelineRuntime.ts`
- `src/core/pipeline/CompiledPassProgram.ts`
- `src/core/pipeline/Uniforms.ts`
- `src/core/pipeline/types.ts`
- `src/core/engine/EngineStore.ts`
- `src/core/time/FrameScheduler.ts`, `src/core/time/types.ts`
- `src/core/shadertoy/adapter.ts`, `src/core/shadertoy/types.ts`
- `src/react/GlazeCanvas.tsx`, `src/react/frameUniforms.ts`, `src/react/types.ts`,
  `src/react/hooks.ts`, `src/react/GlazeProvider.tsx`
- `src/scenarios/shadertoy/Scene.tsx`, `src/scenarios/shadertoy/Scenario.tsx`
- `src/scenarios/conway/Scene.tsx`, `src/scenarios/conway/Controls.tsx`
- `src/scenarios/fractal/Scene.tsx`
- `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md`

**Write:** fill the existing template `docs/plans/uniform-injection/ANALYSIS.md`, with:

1. Current flow: who writes which uniform, in which order.
2. Call-site table for `applyFrameUniforms`, `uniforms.set`, `uniforms.setMany`,
   `subscribeFrame`, adapter `updateFrame`, `runtime.render`.
3. Confirmation of the one-frame lag: exact call order in `GlazeCanvas.onFrame`.
4. Per-file change list for Phase 1, with the concrete edit expected.
5. Risks and unknowns (effect dependencies, `Readout` coupling, adapter state, `knip`).
6. Any question not answered by `## Decisions already made`, with options and a recommendation.
7. The sentence: "No source file was modified in Phase 0."

**Completion criterion:** every file in the Phase 1 change list has a concrete edit; every risk is
resolved or escalated; `ANALYSIS.md` exists and is complete.

**Gate:** the user validates `ANALYSIS.md` before Phase 1 starts.

---

## Phase 1 — Implementation

Do the checkpoints in order. After each, run `vp check` and smoke-test the affected scenario. If a
checkpoint cannot be completed without a new decision, stop and ask.

### Checkpoint 1.1 — Core plumbing (additive)

**Goal:** the runtime can accept and upload a frame environment, without changing any current
behavior.

**Steps:**

1. Add `FrameContext` to `src/core/engine/types.ts` (see Appendix A).
2. Add `createFrameEnvironment` to `src/core/engine/frameUniforms.ts` (see Appendix A).
3. Change `PipelineRuntime.render(ticksDue: number, environment: Record<string, UniformValue> = {})`.
4. Thread `environment` through `executeInitPasses`, `executeFrameAndTickPasses` and `executePass`.
5. Change `CompiledPassProgram.draw(uniforms, environment, samplerBindings)` and upload the
   environment after the user store.
6. Keep `GlazeCanvas` unchanged: it still calls `render(frame.ticksDue)`.

**Completion criterion:** `vp check` passes; all four scenarios behave exactly as before; no
facade file changed.

**Note:** `createFrameEnvironment` is unused until 1.2. Do not run `pnpm knip` at this checkpoint.

### Checkpoint 1.2 — Facade switch

**Goal:** the standard environment comes from the core; React no longer injects uniforms.

**Steps:**

1. In `GlazeCanvas.onFrame`, build the `FrameContext` from `frame`, `canvas.width/height`, `view`
   and `pointer`.
2. Build `environment = { ...createFrameEnvironment(context), ...custom }`, where `custom` is
   `frameUniformsRef.current?.(context) ?? {}`; a custom key overrides a standard one.
3. Call `runtime.render(frame.ticksDue, environment)`.
4. Keep `pointer.endFrame()` and the post-render listener loop after the render.
5. Remove the `applyFrameUniforms` import and call; delete `src/react/frameUniforms.ts`.
6. Add the `frameUniforms` prop to `GlazeCanvasProps` and read it with `useLatest`.
7. Update the effect dependency list only if necessary; `frameUniforms` must not recreate the
   engine.

**Completion criterion:** `vp check` passes; Conway and Fractal render correctly; Shadertoy and
SpeedLab still render (their custom uniforms may lag one frame until 1.3); no reference to
`applyFrameUniforms` remains.

### Checkpoint 1.3 — Experiment migration (lag fix)

**Goal:** all frame-varying uniforms are supplied before render; no post-render mutation remains;
SpeedLab becomes the frame-uniform prototyping lab.

**Steps:**

1. Shadertoy adapter: remove the `Uniforms` store, the `uniforms` option and
   `ShadertoyFrameInput`; expose `frameUniforms(context: FrameContext): Record<string, UniformValue>`;
   keep the frame-rate window state and `reset()`. Compute `iResolution`, `iTime`, `iTimeDelta`,
   `iFrameRate`, `iFrame`, `iDate`.
2. Shadertoy `Scenario.tsx`: stop passing `uniforms={adapter.uniforms}`.
3. Shadertoy `Scene.tsx`: remove `useEngine`, the `useEffect` and `engine.subscribeFrame`; pass
   `frameUniforms={adapter.frameUniforms}` to `GlazeCanvas`.
4. SpeedLab `Scene.tsx`: remove `useEngine`, the `useEffect` and `engine.subscribeFrame`; pass a
   stable `frameUniforms` callback returning `uRealElapsed` and `uTickFlash`. `uTime` now comes
   from the standard environment.
5. SpeedLab `Readout.tsx`: stop reading `uTime`/`uRealElapsed` from `Uniforms`; read
   `frame.elapsedSeconds` for clock time, compute real elapsed from a component-level origin ref,
   and display `frame.deltaSeconds` and `frame.frameIndex` so the standard environment is
   observable. Keep `tickCount`.
6. Remove `Uniforms.setMany` now that no caller remains.
7. Search the repo for `subscribeFrame` mutations; only read-only observers should remain.

**Completion criterion:** `iTime`, `iResolution` and the standard environment reflect the current
frame, including the first; the Shadertoy first frame has a non-zero `iResolution`; `vp check`
passes; the four scenarios smoke-tested.

### Phase 1 completion

- `pnpm knip` reports no new issue.
- No frame values are written into `Uniforms`.
- No post-render uniform mutation remains.
- `Uniforms.setMany` is removed.
- The four scenarios are visually unchanged except for the corrected one-frame timing and the
  readout's added environment values.

---

## Phase 2 — Contracts and cleanup

**Goal:** make misuse loud and align the docs.

**Steps:**

1. Add a collision guard in `PipelineRuntime.render`: for each key in `environment`, if
   `this.uniforms.get(name) !== undefined`, throw an error naming the uniform and pointing to
   `frameUniforms`. Run it once per render; the environment has fewer than twelve keys.
2. Update `docs/ARCHITECTURE.md`:
    - `core/pipeline`: `render` takes an environment; `Uniforms` is experiment parameters.
    - `core/engine`: `FrameContext`, `createFrameEnvironment`.
    - React facade: builds the context, accepts `frameUniforms`, no `applyFrameUniforms`.
    - Frame flow: build context → merge environment → render → `endFrame` → observe.
    - Shadertoy adapter: `frameUniforms`, no store.
    - SpeedLab: the frame-uniform prototyping lab; `frameUniforms` for custom values, readout
      reading frame data.
    - Document the standard names as defaults that `frameUniforms` can override, and
      `uFrameDelta` as the render delta.
    - Remove the weak point "Frame uniform policy in React".
    - Document "one provider = one canvas" and the deferred per-pass scoping.
    - Remove the open question about frame uniform injection.
3. Update `docs/GLOSSARY.md`: add **Frame environment** and **Experiment uniform**; keep
   definitions short. Adjust **Uniform** if needed.
4. Update `README.md`: the reference experiments are Conway, Fractal, Shadertoy and the SpeedLab
   frame-uniform prototyping lab.
5. Run the final checklist in `docs/conventions/08-decisions-and-checklist.md` §14.
6. Run `vp check`, `pnpm knip`, and the four scenario smoke tests.

**Completion criterion:** the guard throws on a deliberate collision; docs match the code;
`vp check` and `pnpm knip` pass; the four scenarios smoke-tested.

---

## Decision protocol

If a choice is not covered by `## Decisions already made`:

1. Stop before changing code.
2. Ask the user with: the question, two or three concrete options, a recommendation, and the
   consequence of each.
3. Wait for the answer.
4. Record it in `## Decision log` with the date and the reason.

Do not silently expand scope. If a file outside the current checkpoint needs a change, ask first.
If a scenario breaks, report the exact symptom and stop; do not restore the old injection path as a
workaround.

## Session handoff

- Start: read `PLAN.md`, `ANALYSIS.md`, then the files of the next checkpoint.
- End: update `## Progress` (checked steps, next checkpoint), add any decision to the log, and leave
  the working tree in a state where `vp check` passes.
- The user starts the next session with: "Read `docs/plans/uniform-injection/PLAN.md` and continue
  at the next unchecked step."

## Optional skills

- `domain-modeling` for the glossary update in Phase 2.
- `knip` docs if `pnpm knip` reports a finding.
- `codebase-design` only if Phase 0 exposes a module-boundary question this plan does not answer.

Comment cleanup is out of scope.

## Progress

- [x] Phase 0 — Analysis report written; decisions recorded; awaiting validation
- [x] Phase 1.1 — Core plumbing
- [x] Phase 1.2 — Facade switch
- [x] Phase 1.3 — Experiment migration
- [x] Phase 1 — Completion checks (`vp check`, `pnpm knip`, `pnpm build`)
- [x] Phase 2 — Guard and docs

Session 2026-12-04: Phases 1 and 2 are implemented. The four scenarios were not smoke-tested in a
browser (none available in this environment); Conway, Fractal, Shadertoy and SpeedLab still need a
manual visual check, including the Shadertoy first frame and the SpeedLab readout.

## Decision log

| Date       | Decision                                                                                       | Reason                                          |
| ---------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 2026-12-04 | Plan accepted with D1–D10                                                                      | Initial design discussion                       |
| 2026-12-04 | D5 revised: `frameUniforms` overrides standard names; standard names documented, not protected | Consumer flexibility; protection can come later |
| 2026-12-04 | D4 revised: `uTimeDelta` renamed `uFrameDelta`                                                 | Self-documenting: render delta, not ΔuTime      |
| 2026-12-04 | D11: SpeedLab kept as the frame-uniform lab                                                    | Prototyping surface; keeps lag coverage         |
| 2026-12-04 | `Uniforms.setMany` removed                                                                     | No caller remains after the migration           |

## Appendix A — Target shapes

These are the intended shapes. Adapt names to the surrounding code, but keep the responsibilities.

```ts
// src/core/engine/types.ts
import type { FrameInfo } from '../time/types.ts';
import type { Point2D } from '../view/types.ts';

export interface FrameContext extends FrameInfo {
    readonly width: number;
    readonly height: number;
    readonly view: { readonly center: Point2D; readonly zoom: number } | null;
    readonly pointer: {
        readonly position: Point2D;
        readonly previousPosition: Point2D;
        readonly pressed: boolean;
    } | null;
}
```

```ts
// src/core/engine/frameUniforms.ts
import type { UniformValue } from '../pipeline/types.ts';
import type { FrameContext } from './types.ts';

export function createFrameEnvironment(context: FrameContext): Record<string, UniformValue> {
    const environment: Record<string, UniformValue> = {
        uResolution: [context.width, context.height],
        uTime: context.elapsedSeconds,
        uFrameDelta: context.deltaSeconds,
        uFrame: context.frameIndex,
    };

    if (context.view) {
        environment.uViewCenter = [context.view.center.x, context.view.center.y];
        environment.uViewZoom = context.view.zoom;
    }

    if (context.pointer) {
        environment.uPointerPosition = [context.pointer.position.x, context.pointer.position.y];
        environment.uPointerPreviousPosition = [
            context.pointer.previousPosition.x,
            context.pointer.previousPosition.y,
        ];
        environment.uPointerPressed = context.pointer.pressed ? 1 : 0;
    }

    return environment;
}
```

```ts
// PipelineRuntime
render(ticksDue: number, environment: Record<string, UniformValue> = {}): void {
    // ...
}
```

```ts
// CompiledPassProgram.draw
draw(
    uniforms: Uniforms,
    environment: Record<string, UniformValue>,
    samplerBindings: readonly SamplerBinding[],
): void {
    this.gl.useProgram(this.program);

    for (const [name, value] of uniforms.entries()) {
        const target = this.activeUniforms.get(name);
        if (target) {
            uploadUniformValue(this.gl, target, value);
        }
    }

    for (const [name, value] of Object.entries(environment)) {
        const target = this.activeUniforms.get(name);
        if (target) {
            uploadUniformValue(this.gl, target, value);
        }
    }

    for (const binding of samplerBindings) {
        const target = this.activeUniforms.get(binding.uniform);
        if (target) {
            this.gl.uniform1i(target.location, binding.unit);
        }
    }

    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
}
```

```tsx
// GlazeCanvas.onFrame
const context: FrameContext = {
    ...frame,
    width: canvas.width,
    height: canvas.height,
    view: view ? { center: { x: view.center.x, y: view.center.y }, zoom: view.zoom } : null,
    pointer: pointer
        ? {
              position: { x: pointer.position.x, y: pointer.position.y },
              previousPosition: {
                  x: pointer.previousPosition.x,
                  y: pointer.previousPosition.y,
              },
              pressed: pointer.pressed,
          }
        : null,
};

const environment = {
    ...createFrameEnvironment(context),
    ...(frameUniformsRef.current?.(context) ?? {}),
};

runtime.render(frame.ticksDue, environment);
pointer?.endFrame();

for (const listener of frameListeners) {
    listener(frame);
}
```

```ts
// src/react/types.ts
export interface GlazeCanvasProps {
    readonly pipeline: PipelineDescription;
    readonly frameUniforms?: (context: FrameContext) => Record<string, UniformValue>;
    readonly onError?: (error: Error) => void;
    readonly className?: string;
    readonly style?: CSSProperties;
}
```

```ts
// src/core/shadertoy/types.ts
export interface ShadertoyAdapter {
    readonly description: PipelineDescription;
    frameUniforms: (context: FrameContext) => Record<string, UniformValue>;
    reset: () => void;
}
```
