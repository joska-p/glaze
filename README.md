# glaze

A small WebGL2 rendering toolkit for creative coding, built for the PG_LAB personal lab.

**Status: prototype.** There are no external consumers and no stable API. The code is the source
of truth. Expect the shape to change as experiments teach us what the toolkit should be.

## Context

PG_LAB is a personal creative-coding lab. The author explores generative art, data visualization,
simulations and visual tools. There is no external audience or public deployment.

glaze is the GPU rendering layer for that lab. Success means the environment disappears: experiments
load fast, switching ideas is instant, and the code stays understandable. The reference experiments
are Conway (a cellular automaton), Fractal (a Mandelbrot viewer), Shadertoy (an adapter smoke test)
and the SpeedLab frame-uniform prototyping lab.

## Run

```sh
vp install
vp dev
vp check
pnpm knip
```

`vp dev` serves the current scenario (see `src/main.ts`). `vp check` formats, lints and type-checks
the workspace. `pnpm knip` finds unused files, exports and dependencies.

## What is here

- `src/core/` — React-free core: clock and frame scheduler, pipeline runtime, 2D view, pointer,
  input manager, Shadertoy adapter.
- `src/react/` — thin React facade: provider, canvas, camera controls, hooks.
- `src/scenarios/` — reference experiments: Conway, Fractal, Shadertoy and the SpeedLab
  frame-uniform prototyping lab.

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — current modules, data flow, weak points, open
  questions.
- [docs/GLOSSARY.md](docs/GLOSSARY.md) — domain vocabulary.
- [docs/notes/](docs/notes/) — explorations and reference notes; non-normative.
- [docs/conventions/](docs/conventions/) — generic coding conventions.
- [docs/archive/](docs/archive/) — old v0 docs, kept for history only.

## Working mode

Prototype first. Nothing is frozen. Prefer small, reversible changes; do not add abstractions for
hypothetical needs. Tests are optional during prototyping. When a choice becomes expensive to
reverse, describe it in `ARCHITECTURE.md` or `docs/notes/`, not in a speculative contract.
