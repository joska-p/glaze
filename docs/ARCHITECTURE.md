# Architecture

> Current snapshot, not a contract. Nothing is frozen: there are no external consumers yet. The code
> is the source of truth; update this file when the shape changes.

## Package layout

One package, with these folder boundaries:

- `src/core/` — no React.
- `src/react/` — thin React facade over the core.
- `src/scenarios/` — reference experiments that exercise the library.

## Core

### `core/time`

- `Clock` turns real time into simulated time (`elapsedSeconds`) and ticks due. It supports pause,
  speed (a global time scale), manual step, tick interval and reset. A safety cap
  (`MAX_TICKS_PER_FRAME = 8`) limits how many ticks one frame may run.
- `FrameScheduler` decides when to render. The presentation cadence is independent of the tick rate:
  as long as the clock is running, a frame is produced at every animation frame. Ticks only
  determine how many times `tick`-cadence passes run within that frame. A slow clock no longer cuts
  the frame rate. When the clock is frozen (paused, zero speed or `null`), frames are produced only
  on invalidation or manual ticks. Frames skipped while the clock is frozen reset the delta
  baseline, so the first frame after an idle period reports a zero delta.
- `FrameInfo` carries the timestamp, delta, elapsed time, ticks due and frame index to `onFrame`.

### `core/pipeline`

- `PipelineDescription` is pure data: `resources` (`id`, `width`, `height`, `wrap`) and `passes`
  (`id`, `cadence`, `fragmentShader`, optional `reads`, `target`).
- `PipelineRuntime` validates the description, compiles shaders and resources, owns WebGL programs,
  textures, framebuffers and the vertex array, and executes passes.
- Passes run in declared order. `init` passes run once at startup and after `reset()`, before
  everything else. A `frame` pass runs once per rendered frame. A `tick` pass runs `ticksDue` times
  at its position in the declared order.
- A pass that reads the resource it targets uses the hidden ping-pong: it reads the front texture
  and writes the back texture, then the two are swapped.
- `Uniforms` is an observable uniform store; changes trigger `onInvalidate`.
- Current constraints: RGBA8 textures, NEAREST filtering, `repeat`/`clamp` wrap, screen or resource
  target. These are implementation choices, not contracts.

### `core/view`

- `View` is a 2D transform (`center` + `zoom`) with `panBy`, `zoomAt`, `reset` and `subscribe`.
- Coordinate convention: origin at the canvas centre, `y` up, `[-1, 1]` on the smaller side; the
  other axis follows the aspect ratio.
- `coordinates` converts client/screen points to scene points.

### `core/pointer`

- `Pointer` stores the current and previous position in scene coordinates, the left-button
  `pressed` state, and subscriptions.
- `endFrame()` makes the current position become the previous position for the next frame, so a
  brush can draw the segment between two frames.
- It does not recognise gestures. Interpretation belongs to the experiment.

### `core/input`

- `InputManager` attaches one set of DOM listeners per canvas (`wheel`, `pointerdown`,
  `pointermove`, `pointerup`, `pointercancel`, `pointerleave`) and dispatches to named subscribers.
- It is used by the canvas for the pointer and by `CameraControls` for pan/zoom.

### `core/engine`

- `Engine` is what a mounted canvas owns: its element, `InputManager`, `PipelineRuntime`,
  `FrameScheduler`, and a `subscribeFrame` hook for frame observation.
- `EngineStore` is a small observable slot. The canvas publishes its engine on mount and clears it
  on unmount; consumers subscribe. `get` and `subscribe` have stable identities so React can read
  the store with `useSyncExternalStore`.

### `core/shadertoy`

- `createShadertoyAdapter` wraps a `mainImage` shader into a `PipelineDescription` and `Uniforms`.
- `updateFrame` writes `iResolution`, `iTime`, `iTimeDelta`, `iFrameRate`, `iFrame` and `iDate`.
- Current scope is a single image pass. `iMouse`, `iChannel0..3`, Shadertoy buffers A–D, `Common`,
  cubemaps, sound and video are not implemented yet.

## React facade

- `GlazeProvider` creates default `View`, `Pointer`, `Clock` and `Uniforms`, accepts overrides,
  accepts `null` to disable a controller, and exposes them together with an empty `EngineStore`
  through a single `GlazeContext` value.
- `GlazeCanvas` reads the context, owns the engine, creates the WebGL2 context, `InputManager`,
  `PipelineRuntime` and `FrameScheduler`, wires pointer events, injects frame uniforms, observes
  resizes, publishes the engine in the store and cleans up.
- `CameraControls` reads the published engine through `useEngine` and wires pan and zoom on its
  `InputManager`. It no longer depends on mount or effect order.
- `Fps` and `useFps` provide a throttled, smoothed FPS readout for debugging, subscribed through
  the engine rather than `onBeforeFrame`. When no frame arrives for a while, the readout falls back
  to zero instead of staying frozen on the last value.
- Hooks: `useGlaze`, `useView`, `usePointer`, `useClock`, `useUniforms`, `useEngine`, `useFps`.

### Current weak points

- **Provider is currently required.** `useGlaze` throws without a provider, although the previous
  docs described local fallbacks. This is an implementation gap, not a settled design.
- **Escape hatches.** `GlazeCanvas` still exposes `onMount` and `onBeforeFrame`. Their long-term role
  is unclear now that `useEngine` gives access to the canvas and runtime. `onBeforeFrame` still
  updates the Shadertoy frame uniforms; `onMount` is unused by the scenarios.
- **Frame uniform policy in React.** `uResolution`, `uView*` and `uPointer*` are injected by the
  facade. It is not obvious that this belongs in React rather than in the core runtime.

## Scenarios

- `ConwayScenario` — R-pentomino cellular automaton. Init, tick and frame passes, a brush pass, a
  tick interval of 8 per second, pause/step/reset controls. Pausing stops idle frames; brush and
  view interactions still invalidate.
- `FractalScenario` — Mandelbrot viewer. Clock and pointer disabled, so it renders only when the view
  invalidates; pan/zoom through `CameraControls`.
- `ShadertoyScenario` — default `mainImage` shader through the adapter, with clock pause and reset.
  Pausing stops idle frames and freezes `iTime`.
- `SpeedLabScenario` — reference lab for the two time knobs. A tick pass increments a counter
  texture, a frame pass pulses from the simulated time (`uTime`), and a wall-clock ring gives the
  real-time reference. Controls: pause, step, tick interval and speed. The scheduler renders at a
  fixed presentation cadence whenever the clock is running, so slow motion stays fluid.

## Frame flow

1. `GlazeCanvas` creates the WebGL context, `InputManager`, `PipelineRuntime` (which compiles the
   description) and `FrameScheduler`, then publishes the engine in the store.
2. `FrameScheduler.start()` schedules an animation frame.
3. On each animation frame, the clock returns the ticks due. The scheduler renders at every
   animation frame while the clock is running; when the clock is frozen it renders only on
   invalidation or manual ticks.
4. `GlazeCanvas` writes frame uniforms, calls `runtime.render(ticksDue)`, then `pointer.endFrame()`.
5. The runtime runs `init` passes if needed, then the declared passes in order; a `tick` pass
   repeats `ticksDue` times. A feedback pass swaps its ping-pong textures.

## Open questions

- What should the React surface be: provider + canvas + hooks, a single component, or primitives?
- Who creates controllers, and who owns their lifecycle? How do we keep identities stable without
  forcing a provider?
- Should frame uniform injection live in the core runtime?
- Do we still need `onMount` and `onBeforeFrame` now that `useEngine` exposes the canvas and runtime?
- Is multi-canvas a goal, or explicitly out of scope? If so, how does one provider choose between
  several engines?
- When do we add `iMouse`, Shadertoy channels/buffers/`Common`, cubemaps, sound or video?
- Does object manipulation or hit-testing belong in the core, or in an experiment?
