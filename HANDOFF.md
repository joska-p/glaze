# Handoff

Temporary working note. Delete it once the session's work is committed and the next topic starts.

**Date:** 2026-12-03
**Branch:** `main`
**State:** latest commit `1491de4` removes the frame scheduler mode. This handoff rewrite is in the
working tree.

## Where things stand

- The scheduler has a single rule: render when `invalidate()` was called or when ticks are due. The
  clock tick rate is therefore also the frame rate; a slow clock produces few frames.
- `FrameMode`, `setMode`, `currentMode` and the `<GlazeCanvas mode>` prop are gone.
- Usage of the clock API: Conway uses `tickIntervalSeconds` and `step()`; the controls use
  `togglePause()`; Shadertoy uses `elapsedSeconds` (`iTime`). `speed` and `tickCount` are unused, and
  `isPaused` is unread because the controls mirror pause in local React state.

## Open question

`tickIntervalSeconds` and `speed` both change the animation rate. Conceptually they differ: the tick
interval is the step size (how many ticks per second), while speed is a global time scale (it also
scales `elapsedSeconds`, hence `iTime`). With frames driven by ticks, that difference is invisible,
and slow motion via `speed` also drops the frame rate.

Decide whether:

- `speed` is a real feature (time scale independent from step size), which likely means decoupling
  presentation cadence from the tick rate again; or
- the tick interval is the only rate knob and `speed` leaves the core.

## Next step: build a scenario to decide

Add a small reference scenario (working name: speed lab) that makes the two knobs observable:

- a `tick` pass whose visible state advances once per tick (a counter texture is enough);
- a `frame` pass animated from `elapsedSeconds` (a pulse), so `iTime` is visible next to the counter;
- controls: pause, step, tick interval, speed.

What to observe:

1. Change the tick interval only: the counter changes rate, the pulse keeps real time.
2. Change speed only: the counter and the pulse change together, and so does the frame rate today.
3. Slow motion (`speed < 1`): note that fps drops, which is the concrete cost of tick-driven frames.

Optional, to feel what a presentation cadence would buy without touching the core: add a "smooth"
toggle that calls `scheduler.invalidate()` from a local rAF loop. Ticks still gate the `tick` pass,
but frames render every rAF. Compare slow motion with and without it.

After the experiment, record the decision in `docs/ARCHITECTURE.md` (and the glossary if `speed`
stays) and delete this file.

## Gotchas for the next agent

- Never create controllers inline in JSX (`clock={new Clock()}`, `view={new View()}`). Use
  `useState(() => ...)` or another stable identity.
- `useEngine()` must be called under a `<GlazeProvider>`; the engine is `null` until the canvas
  effect runs.
- `GlazeCanvas`'s main effect depends on `pipeline`, `uniforms`, `clock`, `view`, `pointer` and the
  store. Any new identity among them rebuilds the engine.
- `Clock` is not observable; controls that mirror pause use local React state. This is a known
  source-of-truth duplication, not a pattern to extend.
- Hovering the Conway canvas while paused still invalidates on every pointer move. The brush output
  does not change; minor remaining waste.
- `vp check --fix` adds `as const satisfies ScenarioEntryDefinition` to `DEFAULT_SCENARIO_ENTRY`,
  which narrows `id` to `"conway"`. `App.tsx` therefore types its state as `string`.

## First commands

```sh
cd /workspace/glaze
git status
vp check
vp build
```

## Progress: the speed lab exists

`src/scenarios/speedlab/` implements the scenario described above (registered as `speed lab` in the
scenario picker):

- `Scene.tsx` — a `tick` pass increments a 1x1 counter texture, a `frame` pass draws a disk pulsing
  from the clock time (`uElapsed`), a wall-clock ring (`uRealElapsed`) as real-time reference and a
  64-cell tape counting the ticks. Both times are injected through `onBeforeFrame` with
  `notify: false`.
- `Controls.tsx` — pause, step, tick interval (1..30 ticks/s), speed (0.1x..4x) and a `Smooth`
  toggle running a local `requestAnimationFrame` loop that invalidates the scheduler on every
  frame.
- `Readout.tsx` — throttled numeric panel: tick count, clock time, real time, plus the `Fps`
  widget.

The shaders were validated with `glslangValidator`; the scene still needs a human eye in a browser.
The decision (keep `speed` and decouple the presentation cadence, or drop `speed`) is still open.
