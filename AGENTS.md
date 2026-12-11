# Peta Kajian monorepo

Turborepo + pnpm workspaces.

- `apps/web` — Next.js app (web + Portal Admin). Before touching it, read `apps/web/AGENTS.md`: this Next.js version has breaking changes; its docs live in `apps/web/node_modules/next/dist/docs/`.
- `packages/*` — shared packages (added incrementally, see `tasks/plan.md`).
- `supabase/migrations` — database migrations (Supabase CLI, run from the repo root).

Commands (from the repo root): `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm typecheck`.
Scope to one package with `pnpm turbo run <task> --filter=web`.
