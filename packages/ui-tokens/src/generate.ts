// Rewrites ../tokens.css from src/tokens.ts. Run: pnpm --filter @peta-kajian/ui-tokens generate
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderTokensCss } from './css.ts';

const target = fileURLToPath(new URL('../tokens.css', import.meta.url));
writeFileSync(target, renderTokensCss());
console.log(`Wrote ${target}`);
