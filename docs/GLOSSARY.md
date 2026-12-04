# Glossary

The glossary defines the vocabulary used in code, comments and discussions. Keep definitions short
and free of implementation details.

| Term                      | Definition                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Glaze**                 | The GPU rendering toolkit.                                                                               |
| **Consumer**              | Code that uses glaze: an experiment, its UI or a facade. Owns experiment-specific logic.                 |
| **Controller**            | Object created outside the canvas and shared with it, such as `View`, `Pointer`, `Clock` or `Uniforms`.  |
| **Engine**                | What a mounted canvas owns: its element, input manager, pipeline runtime and frame scheduler.            |
| **Engine store**          | Observable slot that publishes the current engine from the canvas to the controls.                       |
| **Clock**                 | Time source. Turns real time into simulated time (`uTime`) and ticks due, applying `speed` and pause.    |
| **Tick**                  | One discrete simulation step.                                                                            |
| **Simulated time**        | The time seen by shaders (`uTime`, matching Shadertoy's `iTime`). Scaled by `speed`, it can run faster,  |
|                           | slower or be paused independently of real time.                                                          |
| **Tick interval**         | Duration between two ticks.                                                                              |
| **Ticks due**             | Integer number of ticks to run for the current frame.                                                    |
| **Frame**                 | One rendered output. May happen with or without ticks.                                                   |
| **Frame scheduler**       | Decides when to render: on invalidation or when ticks are due.                                           |
| **Render gate**           | The "render only when necessary" behaviour, carried by the frame scheduler.                              |
| **Invalidate**            | Mark that a frame should be produced.                                                                    |
| **Pass**                  | A shader that writes to a target: the screen or a resource.                                              |
| **Cadence**               | When a pass runs: `init`, `tick` or `frame`.                                                             |
| **Target**                | Destination of a pass: the screen or a resource.                                                         |
| **Resource**              | Texture or framebuffer, with or without feedback.                                                        |
| **Wrap**                  | Border behaviour of a resource: `repeat` (torus) or `clamp` (repeat the edge).                           |
| **Pipeline**              | Graph of passes described as data.                                                                       |
| **Blit**                  | Copy or draw a texture to a target, usually with a full-screen quad.                                     |
| **Ping-pong**             | Two alternating textures: read one, write the other.                                                     |
| **Front / back buffer**   | The two textures of a ping-pong resource.                                                                |
| **Brush pass**            | Experiment-written pass that injects pointer data into a state texture.                                  |
| **Uniform**               | Value passed to a shader.                                                                                |
| **Experiment uniform**    | Observable experiment parameter stored in `Uniforms`; changing it invalidates the frame.                 |
| **Frame environment**     | Per-render uniform values (resolution, time, frame index, view, pointer) built from the frame context;   |
|                           | not stored and never notifies.                                                                           |
| **Binding**               | Explicit link between a sampler uniform and a resource read by a pass.                                   |
| **Texture unit**          | Numbered GPU slot where a texture is bound during a draw.                                                |
| **Control**               | Parameter descriptor (type, bounds, default) that a UI can render.                                       |
| **Pointer**               | Controller with current and previous position in scene coordinates, left-button state and subscriptions. |
| **Previous position**     | Pointer position at the previous frame, used for continuous strokes.                                     |
| **View**                  | 2D zoom and pan transform.                                                                               |
| **Adapter**               | Compatibility layer, for example Shadertoy.                                                              |
| **Facade**                | Thin React layer over the core.                                                                          |
| **Provider**              | React component that creates and shares controllers, and owns the empty engine store.                    |
| **Description / Runtime** | The description says what; the runtime executes it.                                                      |
| **Experiment**            | A PG_LAB experience built with glaze.                                                                    |
| **iMouse**                | Shadertoy pointer uniform: `xy` position, `zw` last click, signs encoding button state.                  |
| **Shadertoy channel**     | Input `iChannel0..3` of a Shadertoy pass.                                                                |
| **Shadertoy buffer**      | Intermediate resource A–D of a Shadertoy project.                                                        |
| **Common**                | Shared code block prefixed to each Shadertoy pass.                                                       |
