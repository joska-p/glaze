- Package manager: pnpm 12 (Vite+ `vp` orchestrates tasks).
- `vp check --fix` formats, lints and type-checks the workspace; `vp -C <package> <task>` runs a task in one package.
- Discuss in French. Write code, docs and specs in English.

## Working mode

- This is a prototype. Nothing is frozen: no external consumers, no stable API, no speculative
  contracts.
- The code is the source of truth. Docs describe the current shape and open questions; update them
  when they become wrong.
- Prefer small, reversible changes. Do not add abstractions for hypothetical needs.
- Keep comments self-contained. Do not reference external documents or ticket IDs (`D-xx`, issue
  numbers); explain the why in place.
- No tests by default during prototyping, unless explicitly asked.
- Run `vp check` after code changes.

## Docs

- `README.md` — what glaze is, how to run it, current status.
- `docs/ARCHITECTURE.md` — current modules, data flow, weak points, open questions.
- `docs/GLOSSARY.md` — domain vocabulary.
- `docs/notes/` — explorations and reference notes; non-normative.
- `docs/plans/` — multi-session execution plans; non-normative.
- `docs/conventions/` — generic coding conventions.
- `docs/archive/` — old v0 docs, for history only.
