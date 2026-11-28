# Legacy migrations (archive — do not run)

These SQL files were applied by hand in the Supabase SQL Editor before the
project used the Supabase CLI. Production has no migration history for them,
several share the same version prefix (which the CLI rejects), and some also
change data (e.g. deleting placeholder venues).

Their combined effect is captured in `../migrations/20261128000000_baseline.sql`,
a schema-only dump of production taken on 2026-11-28. New changes go in
`../migrations/` as CLI migrations (`pnpm exec supabase migration new <name>`).

Kept only for history.
