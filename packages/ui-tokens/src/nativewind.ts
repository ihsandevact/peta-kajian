import { colors, type ColorScheme, type ColorToken } from './tokens.ts';

/**
 * Converts a token color to the space-separated HSL form React Native
 * Reusables expects in its CSS variables ("142 71% 25%", or "0 0% 100% / 0.1"
 * when the color has alpha), used as `hsl(var(--name))` in tailwind.config.js.
 *
 * Supports the formats the tokens use: #rgb/#rrggbb, rgba(), and grayscale
 * oklch() (chroma 0). Anything else throws so a new token format is noticed.
 */
export function toHslComponents(value: string): string {
  const { r, g, b, a } = parseColor(value.trim());
  const [h, s, l] = rgbToHsl(r, g, b);
  const base = `${round(h)} ${round(s)}% ${round(l)}%`;
  return a < 1 ? `${base} / ${round(a, 3)}` : base;
}

/** CSS custom properties (with leading `--`) for one scheme, in HSL form. */
export function nativeWindVars(scheme: ColorScheme): Record<`--${ColorToken}`, string> {
  return Object.fromEntries(
    Object.entries(colors[scheme]).map(([name, value]) => [`--${name}`, toHslComponents(value)]),
  ) as Record<`--${ColorToken}`, string>;
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(value: string): Rgba {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((d) => d + d).join('') : hex[1];
    return {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
      a: 1,
    };
  }

  const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value);
  if (rgba) {
    return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a: rgba[4] === undefined ? 1 : Number(rgba[4]) };
  }

  const oklch = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/i.exec(value);
  if (oklch) {
    const lightness = Number(oklch[1]);
    const chroma = Number(oklch[2]);
    if (chroma !== 0) throw new Error(`Only grayscale oklch() is supported, got ${value}`);
    // For chroma 0, linear sRGB = L^3 on every channel.
    const channel = encodeSrgb(lightness ** 3) * 255;
    return { r: channel, g: channel, b: channel, a: 1 };
  }

  throw new Error(`Unsupported color format: ${value}`);
}

function encodeSrgb(linear: number): number {
  const v = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.min(1, Math.max(0, v));
}

function rgbToHsl(r255: number, g255: number, b255: number): [number, number, number] {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function round(n: number, digits = 1): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}
