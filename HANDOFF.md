# Handoff

Temporary working note. Delete it once the session's work is committed and the next topic starts.

**Date:** 2026-12-03
**Branch:** `main`
**State:** the pause/redraw fix is in the working tree, not committed yet. Latest commit: `4b90a77`
(add `Fps`).

## Where things stand

The session fixed idle rendering while the clock is paused. Conway and Shadertoy used to redraw
every animation frame in `continuous` mode even with `ticksDue = 0`. The scheduler now treats a
frozen clock as a reason not to render; invalidations and due ticks still produce frames.

## What changed

- `src/core/time/Clock.ts` — added `isRunning` (`!paused && speed > 0`).
- `src/core/time/FrameScheduler.ts` — `continuous` renders only while the clock advances. A frozen
  clock (paused, zero speed or `null`) falls back to the render gate: dirty or ticks due. Skipped
  frames reset the delta baseline so the first frame after idle reports `deltaSeconds = 0`.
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
- **`null` clock no longer drives continuous frames.** A frozen clock means no automatic frames;
  consumers that animate without a clock must invalidate explicitly.
- **FPS drops to zero by timeout.** `useFps` only received samples on frames, so without new frames
  it stayed at the last value. The timer makes the readout honest for pauses and on-demand idle.

## Verification

- `vp check --fix` passes (42 files, no warnings, lint or type errors).
- `vp build` passes.
- Scheduler behaviour checked with a throwaway Node script: 0 renders while paused, manual step
  still renders once, resume delta is 0, on-demand tick deltas keep the tick interval.
- No automated tests were added, per the prototype policy in `AGENTS.md`.

## Gotchas for the next agent

- `continuous` now depends on `clock.isRunning`. With a `null` or paused clock, a scenario that
  wants frames must call `invalidate()` (directly or through a controller/reset).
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
