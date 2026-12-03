# Handoff

Temporary working note. Delete it once the session's work is committed and the next topic starts.

**Date:** 2026-12-03
**Branch:** `main`
**State:** the paused-render fix is committed (`ff8fdfb`). The working tree removes the scheduler
mode; not committed yet.

## Where things stand

The scheduler now only renders on invalidation or a due tick. The previous pause fix already stopped
automatic frames while the clock was frozen; the `continuous`/`on-demand` mode was removed on top of
it because `on-demand` was the only behaviour left in use. A slow clock now caps the frame rate.

## What changed

- `src/core/time/Clock.ts` — added `isRunning` (`!paused && speed > 0`).
- `src/core/time/FrameScheduler.ts` — renders only when dirty or ticks are due; the `mode` option,
  `setMode` and `currentMode` are gone. Frames skipped while the clock is frozen reset the delta
  baseline so the first frame after idle reports `deltaSeconds = 0`.
- `src/react/GlazeCanvas.tsx`, `src/react/types.ts`, `src/scenarios/fractal/Scene.tsx` — removed the
  `mode` prop and its plumbing; the fractal now relies on `clock = null` alone.
- `src/react/useFps.ts` — falls back to `0` after an idle timeout (max 1 s, 4× the update interval)
  instead of staying frozen on the last FPS sample.
- `src/scenarios/fractal/Scene.tsx`, `src/scenarios/shadertoy/Scene.tsx` — removed the
  `console.log('render')` debug leftovers.
- `docs/ARCHITECTURE.md` — updated scheduler semantics, FPS behaviour, scenario descriptions,
  stale camera-control weak point, and `src/scenarios/` path.
- `README.md` — `src/scenarios/` path.

## Decisions and rationale

- **Pause stops idle frames, not interaction.** The archived v0 decisions said “pause = 0 tick but
  frames continue” so the Conway brush could paint while paused. Invalidation already covers that:
  pointer, view, uniform, reset and resize all call `invalidate()`. Idle redraw was pure waste.
- **The scheduler has one rendering rule.** Rendering on invalidation or a due tick covers every
  scenario; `continuous` only differed when presentation should run faster than the tick rate, which
  no scenario needs yet. Dropping it keeps the tick rate as the single time base.
- **`null` clock drives no automatic frames.** Consumers that animate without a clock must invalidate
  explicitly.
- **FPS drops to zero by timeout.** `useFps` only received samples on frames, so without new frames
  it stayed at the last value. The timer makes the readout honest for pauses and idle periods.

## Verification

- `vp check --fix` passes (42 files, no warnings, lint or type errors).
- `vp build` passes.
- Scheduler behaviour checked with a throwaway Node script: 0 renders while paused, manual step
  still renders once, resume delta is 0, tick deltas keep the tick interval.
- No automated tests were added, per the prototype policy in `AGENTS.md`.

## Gotchas for the next agent

- The scheduler frames follow the render gate only. With a `null`, paused or slow clock, a scenario
  that wants more frames must call `invalidate()` (directly or through a controller/reset).
- Never create controllers inline in JSX (`clock={new Clock()}`, `view={new View()}`). Use
  `useState(() => ...)` or another stable identity.
- `useEngine()` must be called under a `<GlazeProvider>`; the engine is `null` until the canvas
  effect runs.
- `GlazeCanvas`'s main effect depends on `pipeline`, `uniforms`, `clock`, `view`, `pointer` and the
  store. Any new identity among them rebuilds the engine.
- Hovering the Conway canvas while paused still invalidates on every pointer move, even without a
  pressed button. The brush output does not change in that case; this is a minor remaining waste.

## Suggested next steps, in order

1. **Provider optional / local fallbacks.** `useGlaze` still throws without a provider.
2. **Move frame uniform injection to the core.** `uResolution`, `uView*` and `uPointer*` are still
   applied by `src/react/frameUniforms.ts` before `runtime.render`.
3. **Decide the fate of `onMount` and `onBeforeFrame`.** `onMount` is unused by the scenarios;
   `onBeforeFrame` still updates the Shadertoy frame uniforms.
4. **Shadertoy features** (`iMouse`, channels, buffers, `Common`, cubemaps, sound, video).
5. Optional: only invalidate on pointer moves that can change output (hover vs pressed).

## First commands

```sh
cd /workspace/glaze
git status
git diff
vp check
vp build
```
