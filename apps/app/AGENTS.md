<!-- intent-skills:start -->
## Skill Loading

Before editing files for a substantial task:
- Run `pnpm dlx @tanstack/intent@latest list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm dlx @tanstack/intent@latest load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# app — TanStack Start dashboard

Blank TanStack Start app inside the **harbor** monorepo. Two top-level route
areas: a protected dashboard at `/` and a public `/login`.

## Stack & Integrations

- **TanStack Start** — full-stack React framework (SSR + server functions), `tanstackStart()` Vite plugin.
- **TanStack Router** — file-based, type-safe routing (`src/routes/`, generated `src/routeTree.gen.ts`).
- **TanStack Query** — server-state cache, SSR-integrated via `@tanstack/react-router-ssr-query` (`src/router.tsx`).
- **TanStack Form** — validated forms via `useAppForm` (`src/hooks/demo.form.ts`, `src/components/demo.FormComponents.tsx`).
- **TanStack Hotkeys** — `@tanstack/react-hotkeys`; `HotkeysProvider` in `src/routes/__root.tsx`, `useHotkeys` in the dashboard.
- **TanStack CLI** — scaffolded the project (command below).
- **TanStack Intent** — skill-loading guidance (the intent-skills block above).
- **Better Auth** — email + password auth, cookie plugin for TanStack Start (`src/lib/auth.ts`).
- **shadcn/ui** (new-york, zinc) + **Tailwind CSS v4**, **TanStack Table** (demo), **Faker** (demo data).
- **React 19**, **Vite 8**, **TypeScript**, **Zod v4**, **pnpm** workspace.

## Scaffolding — exact commands used

Scaffolded with the TanStack CLI in a scratch dir, then merged into `apps/app`:

```bash
npx @tanstack/cli@latest create my-tanstack-app --agent --package-manager pnpm \
  --tailwind --add-ons form,shadcn,table,tanstack-query,better-auth
```

> Note: the CLI reported `--tailwind` as deprecated/ignored (Tailwind is on by
> default in current TanStack Start scaffolds). Package renamed `my-tanstack-app` → `app`.

Follow-up TanStack Intent commands (run from `apps/app`):

```bash
npx @tanstack/intent@latest install   # wrote the intent-skills block in this file
npx @tanstack/intent@latest list      # lists locally available skills
# Load a skill before edits, e.g. the route-protection pattern used here:
pnpm dlx @tanstack/intent@latest load "@tanstack/router-core#router-core/auth-and-guards"
```

## Routes

- `src/routes/__root.tsx` — document shell, `HotkeysProvider`, devtools.
- `src/routes/_dashboard.tsx` — **pathless protected layout**. `beforeLoad` calls the
  `fetchSession` server fn; unauthenticated → `throw redirect({ to: '/login', search: { redirect } })`.
- `src/routes/_dashboard/index.tsx` — dashboard home at `/`. Demos TanStack Query (metrics)
  + TanStack Hotkeys (`Mod+R` refresh, `Esc` sign out).
- `src/routes/login.tsx` — **public**. TanStack Form + Better Auth sign in / sign up,
  redirect-back via `?redirect` search param, `validateSearch` with Zod.
- `src/routes/api/auth/$.ts` — Better Auth request handler (GET/POST).
- `src/routes/demo/*` — CLI-generated demos (form, table, query, better-auth) kept as references.

## Auth architecture

- `src/lib/auth.ts` — `betterAuth({ emailAndPassword, plugins: [tanstackStartCookies()] })`.
- `src/lib/auth-client.ts` — `createAuthClient()` (React), used in components.
- `src/lib/session.ts` — `fetchSession` server fn: reads cookies via `getRequest().headers`,
  calls `auth.api.getSession`. Safe to call in `beforeLoad` (runs on SSR + client nav).

**Gotcha (from the auth-and-guards skill):** a `beforeLoad` guard protects the route UI
only, **not** server functions. Any `createServerFn` touching private data needs its own
auth check / middleware — the RPC endpoint is reachable independently of the route.

## Environment variables

`.env.local` (git-ignored — `.env` is in `.gitignore`):

```bash
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=   # generate: pnpm dlx @better-auth/cli secret
```

Set `BETTER_AUTH_SECRET` before running — auth signing fails without it.

## Known gotchas / next steps

- **No database configured.** Better Auth currently uses an in-memory Kysely SQLite adapter
  (dev only — sessions/users reset on restart). For persistence add a `database` to
  `src/lib/auth.ts` and run its migrations. The monorepo `backend` uses Postgres + Drizzle;
  a shared DB / auth service is the natural next step.
- Run `pnpm generate-routes` (or start `pnpm dev`) after adding/removing route files.
- `src/routeTree.gen.ts` is generated — do not edit by hand (marked read-only in `.vscode`).

## Commands (run from `apps/app`, or via turbo at repo root)

```bash
pnpm dev              # vite dev on :3000
pnpm build            # vite build
pnpm generate-routes  # tsr generate
pnpm check-types      # tsc --noEmit
```

## Deployment

TanStack Start builds a Nitro server (`dist/server`) + client assets. Deploy targets
(Node/Docker, Vercel, Netlify, Cloudflare, Bun) via the `start-core/deployment` skill.
Provide `BETTER_AUTH_URL` + `BETTER_AUTH_SECRET` and a real database in production.

