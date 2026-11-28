import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { colors, renderTokensCss } from '../index.ts';

describe('ui-tokens', () => {
  it('tokens.css is up to date with src/tokens.ts', () => {
    const committed = readFileSync(fileURLToPath(new URL('../../tokens.css', import.meta.url)), 'utf8');
    // Normalise line endings so a CRLF checkout does not fail the check.
    expect(committed.replace(/\r\n/g, '\n')).toBe(renderTokensCss());
  });

  it('light and dark define the same color tokens', () => {
    expect(Object.keys(colors.dark).sort()).toEqual(Object.keys(colors.light).sort());
  });
});
