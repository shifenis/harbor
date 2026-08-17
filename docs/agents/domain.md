# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Layout: multi-context

This is a pnpm monorepo (`apps/*`, `packages/*`). Each package gets its own `CONTEXT.md` + `docs/adr/` when created. A root `CONTEXT-MAP.md` will point at each.

Contexts:
- `apps/app` — frontend (Vite/TanStack)
- `apps/backend` — NestJS backend
- `apps/web` — marketing/web (currently empty scaffold)
- `packages/contracts` — shared Zod schemas/DTOs
- `packages/env` — typed env validation (`@t3-oss/env-core`)
- `packages/eslint-config` — shared lint config
- `packages/ui` — shared component library

None of these files exist yet. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates `CONTEXT-MAP.md` and each context's `CONTEXT.md` lazily when terms or decisions actually get resolved.

## Before exploring, read these

- **`CONTEXT-MAP.md`** at the repo root, if it exists — read each linked `CONTEXT.md` relevant to the topic.
- **`docs/adr/`** at root — system-wide decisions.
- **`<context>/docs/adr/`** (e.g. `apps/backend/docs/adr/`) — context-scoped decisions.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in the relevant context's `CONTEXT.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders) — but worth reopening because…_
