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
- `render(ticksDue, environment)` uploads the environment after the `Uniforms` entries on each draw.
  The environment is per-render data: it is not stored and never notifies. An environment key that
  also exists in `Uniforms` throws, because the two categories must not mix.
- `Uniforms` is an observable store for experiment parameters; changes trigger `onInvalidate`. It
  must not receive frame values.
- Uniforms are global to the runtime: there is no per-pass scoping. Deferred until an experiment
  needs it.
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

- `FrameContext` is the per-frame snapshot the facade builds before a render: `FrameInfo` plus the
  drawing-buffer size and optional `view`/`pointer` snapshots. The core never reads controllers.
- `createFrameEnvironment(context)` turns that snapshot into the standard environment:
  `uResolution`, `uTime`, `uFrameDelta`, `uFrame`, plus `uView*` and `uPointer*` when the controller
  is active. `uResolution` is the drawing-buffer size; `uFrameDelta` is the wall-clock delta between
  rendered frames, not the delta of `uTime`.
- `Engine` is what a mounted canvas owns: its element, `InputManager`, `PipelineRuntime`,
  `FrameScheduler`, and a `subscribeFrame` hook for frame observation.
- `EngineStore` is a small observable slot. The canvas publishes its engine on mount and clears it
  on unmount; consumers subscribe. `get` and `subscribe` have stable identities so React can read
  the store with `useSyncExternalStore`.

### `core/shadertoy`

- `createShadertoyAdapter` wraps a `mainImage` shader into a `PipelineDescription` and exposes
  `frameUniforms(context)`.
- `frameUniforms` computes `iResolution`, `iTime`, `iTimeDelta`, `iFrameRate`, `iFrame` and `iDate`
  before the render. The adapter no longer owns a `Uniforms` store.
- Current scope is a single image pass. `iMouse`, `iChannel0..3`, Shadertoy buffers A–D, `Common`,
  cubemaps, sound and video are not implemented yet.

## React facade

- `GlazeProvider` creates default `View`, `Pointer`, `Clock` and `Uniforms`, accepts overrides,
  accepts `null` to disable a controller, and exposes them together with an empty `EngineStore`
  through a single `GlazeContext` value.
- `GlazeCanvas` reads the context, owns the engine, creates the WebGL2 context, `InputManager`,
  `PipelineRuntime` and `FrameScheduler`, wires pointer events, observes resizes, publishes the
  engine in the store and cleans up. Before each render it builds a `FrameContext`, merges the
  standard environment with the optional `frameUniforms` result and passes it to `runtime.render`.
- `GlazeCanvas` accepts `frameUniforms?: (context: FrameContext) => Record<string, UniformValue>`.
  It is called once per rendered frame before the render, and its result overrides the standard
  names. It only computes values from the context; it must not mutate controllers or `Uniforms`.
- One provider owns one canvas. Two canvases need two nested providers; sharing controllers across
  canvases is not supported.
- `CameraControls` reads the published engine through `useEngine` and wires pan and zoom on its
  `InputManager`. It no longer depends on mount or effect order.
- `Fps` and `useFps` provide a throttled, smoothed FPS readout for debugging, subscribed through
  the engine rather than `onBeforeFrame`. When no frame arrives for a while, the readout falls back
  to zero instead of staying frozen on the last value.
- Hooks: `useGlazeControllers`, `useView`, `usePointer`, `useClock`, `useUniforms`, `useEngine`,
  `useFps`.

### Current weak points

- **Provider is currently required.** `useGlazeControllers` throws without a provider, although the
  previous docs described local fallbacks. This is an implementation gap, not a settled design.

## Scenarios

- `ConwayScenario` — R-pentomino cellular automaton. Init, tick and frame passes, a brush pass, a
  tick interval of 8 per second, pause/step/reset controls. Pausing stops idle frames; brush and
  view interactions still invalidate.
- `FractalScenario` — Mandelbrot viewer. Clock and pointer disabled, so it renders only when the view
  invalidates; pan/zoom through `CameraControls`.
- `ShadertoyScenario` — default `mainImage` shader through the adapter, with clock pause and reset.
  Pausing stops idle frames and freezes `iTime`.
- `SpeedLabScenario` — frame-uniform prototyping lab and reference lab for the two time knobs. A
  tick pass increments a counter texture, a frame pass pulses from the standard `uTime`, and a
  wall-clock ring gives the real-time reference. `frameUniforms` supplies `uRealElapsed` and
  `uTickFlash` before the render. The readout observes frame data (`elapsedSeconds`,
  `deltaSeconds`, `frameIndex`) without writing uniforms. Controls: pause, step, tick interval and
  speed. The scheduler renders at a fixed presentation cadence whenever the clock is running, so
  slow motion stays fluid.

## Frame flow

1. `GlazeCanvas` creates the WebGL context, `InputManager`, `PipelineRuntime` (which compiles the
   description) and `FrameScheduler`, then publishes the engine in the store.
2. `FrameScheduler.start()` schedules an animation frame.
3. On each animation frame, the clock returns the ticks due. The scheduler renders at every
   animation frame while the clock is running; when the clock is frozen it renders only on
   invalidation or manual ticks.
4. `GlazeCanvas` builds the `FrameContext` from the frame, the drawing-buffer size and the active
   `view`/`pointer` snapshots, merges `createFrameEnvironment(context)` with the `frameUniforms`
   result, and calls `runtime.render(ticksDue, environment)`.
5. `pointer.endFrame()` advances the previous position. Frame listeners then observe the frame
   read-only.
6. The runtime runs `init` passes if needed, then the declared passes in order; a `tick` pass
   repeats `ticksDue` times. A feedback pass swaps its ping-pong textures.

## Open questions

- What should the React surface be: provider + canvas + hooks, a single component, or primitives?
- Who creates controllers, and who owns their lifecycle? How do we keep identities stable without
  forcing a provider?
- Do we still need `onMount` and `onBeforeFrame` now that `useEngine` exposes the canvas and runtime?
- Is multi-canvas a goal, or explicitly out of scope? If so, how does one provider choose between
  several engines?
- When do we add `iMouse`, Shadertoy channels/buffers/`Common`, cubemaps, sound or video?
- Does object manipulation or hit-testing belong in the core, or in an experiment?
