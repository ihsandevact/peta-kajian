import { describe, expect, it } from 'vitest';
import { colors, nativeWindVars, toHslComponents } from '../index.ts';

describe('toHslComponents', () => {
  it('converts hex colors', () => {
    expect(toHslComponents('#ffffff')).toBe('0 0% 100%');
    expect(toHslComponents('#000')).toBe('0 0% 0%');
    expect(toHslComponents('#126947')).toBe('156.6 70.7% 24.1%');
    expect(toHslComponents('#10b981')).toBe('160.1 84.1% 39.4%');
  });

  it('keeps alpha from rgba()', () => {
    expect(toHslComponents('rgba(255, 255, 255, 0.1)')).toBe('0 0% 100% / 0.1');
    expect(toHslComponents('rgba(255, 255, 255, 0.14)')).toBe('0 0% 100% / 0.14');
  });

  it('converts grayscale oklch()', () => {
    // oklch(0.556 0 0) is about #737373 (45.1%); the exact conversion gives 45.2%.
    expect(toHslComponents('oklch(0.556 0 0)')).toBe('0 0% 45.2%');
  });

  it('rejects formats it cannot convert', () => {
    expect(() => toHslComponents('oklch(0.6 0.1 150)')).toThrow('grayscale');
    expect(() => toHslComponents('hsl(1 2% 3%)')).toThrow('Unsupported');
  });
});

describe('nativeWindVars', () => {
  it('covers every color token in both schemes', () => {
    for (const scheme of ['light', 'dark'] as const) {
      const vars = nativeWindVars(scheme);
      expect(Object.keys(vars).sort()).toEqual(Object.keys(colors[scheme]).map((k) => `--${k}`).sort());
    }
    expect(nativeWindVars('light')['--primary']).toBe('156.6 70.7% 24.1%');
    expect(nativeWindVars('dark')['--border']).toBe('0 0% 100% / 0.1');
  });
});
