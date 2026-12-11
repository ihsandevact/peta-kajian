import { colors, radius, spacing, type ColorScheme } from './tokens.ts';

const HEADER =
  '/* Generated from src/tokens.ts by `pnpm --filter @peta-kajian/ui-tokens generate`. Do not edit by hand. */';

function block(selector: string, lines: string[]): string {
  return `${selector} {\n${lines.map((l) => `  ${l}`).join('\n')}\n}`;
}

function colorLines(scheme: ColorScheme): string[] {
  return Object.entries(colors[scheme]).map(([name, value]) => `--${name}: ${value};`);
}

/** CSS for the web app: spacing theme, light colors on :root, dark colors on .dark. */
export function renderTokensCss(): string {
  const theme = block(
    '@theme',
    Object.entries(spacing).map(([name, value]) => `--spacing-${name}: ${value};`),
  );
  const light = block(':root', ['color-scheme: light;', ...colorLines('light'), `--radius: ${radius.base};`]);
  const dark = block('.dark', ['color-scheme: dark;', ...colorLines('dark')]);
  return [HEADER, theme, light, dark].join('\n\n') + '\n';
}
