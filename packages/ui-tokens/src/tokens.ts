/**
 * Design tokens shared by the web app (CSS variables, see ../tokens.css) and
 * the mobile app (NativeWind). Keys are CSS custom property names without
 * the leading `--`, so both platforms use the same names.
 *
 * Edit values here, then run `pnpm --filter @peta-kajian/ui-tokens generate`
 * to rewrite tokens.css. A test fails if the two drift apart.
 */

const lightColors = {
  // Abu-hijau netral untuk permukaan (warm sage-neutral)
  surface: '#f4f6f3',
  'surface-container-lowest': '#ffffff',
  'surface-container-low': '#eef1ed',
  'surface-container': '#e5eae4',
  'surface-container-high': '#dbe2da',

  'on-surface': '#141a16',
  'on-surface-variant': '#46524a',
  outline: '#6c7a70',

  'app-primary': '#126947',
  'on-primary': '#ffffff',
  'primary-container': '#15803d',
  'on-primary-container': '#d3ffd5',

  'secondary-color': '#4d5d53',
  'tertiary-color': '#48586d',
  'tertiary-container': '#607087',

  // shadcn/ui semantic colors
  background: '#f4f6f3',
  foreground: '#141a16',
  card: '#ffffff',
  'card-foreground': '#141a16',
  popover: '#ffffff',
  'popover-foreground': '#141a16',
  primary: '#126947',
  'primary-foreground': '#ffffff',
  secondary: '#eef1ed',
  'secondary-foreground': '#141a16',
  muted: '#eef1ed',
  'muted-foreground': '#46524a',
  accent: '#e4eee8',
  'accent-foreground': '#126947',
  destructive: '#d92d20',
  border: '#dfe5de',
  input: '#dfe5de',
  ring: '#126947',
  'chart-1': 'oklch(0.87 0 0)',
  'chart-2': 'oklch(0.556 0 0)',
  'chart-3': 'oklch(0.439 0 0)',
  'chart-4': 'oklch(0.371 0 0)',
  'chart-5': 'oklch(0.269 0 0)',
  sidebar: '#f4f6f3',
  'sidebar-foreground': '#141a16',
  'sidebar-primary': '#126947',
  'sidebar-primary-foreground': '#ffffff',
  'sidebar-accent': '#e4eee8',
  'sidebar-accent-foreground': '#126947',
  'sidebar-border': '#dfe5de',
  'sidebar-ring': '#126947',
} as const;

export type ColorToken = keyof typeof lightColors;

const darkColors: Record<ColorToken, string> = {
  // Hijau gelap pekat, bukan hitam murni, supaya tetap terasa hangat
  surface: '#0a1410',
  'surface-container-lowest': '#0f1d17',
  'surface-container-low': '#13251d',
  'surface-container': '#182e24',
  'surface-container-high': '#203b2f',

  'on-surface': '#ecf3ee',
  'on-surface-variant': '#9cb0a4',
  outline: '#62786b',

  'app-primary': '#10b981',
  'on-primary': '#ffffff',
  'primary-container': '#126947',
  'on-primary-container': '#dcfce7',

  'secondary-color': '#9cb0a4',
  'tertiary-color': '#cbd5e1',
  'tertiary-container': '#1e382c',

  background: '#0a1410',
  foreground: '#ecf3ee',
  card: '#0f1d17',
  'card-foreground': '#ecf3ee',
  popover: '#0f1d17',
  'popover-foreground': '#ecf3ee',
  primary: '#10b981',
  'primary-foreground': '#ffffff',
  secondary: '#13251d',
  'secondary-foreground': '#ecf3ee',
  muted: '#13251d',
  'muted-foreground': '#9cb0a4',
  accent: '#182e24',
  'accent-foreground': '#ecf3ee',
  destructive: '#ef4444',
  border: 'rgba(255, 255, 255, 0.1)',
  input: 'rgba(255, 255, 255, 0.14)',
  ring: '#10b981',
  'chart-1': 'oklch(0.87 0 0)',
  'chart-2': 'oklch(0.556 0 0)',
  'chart-3': 'oklch(0.439 0 0)',
  'chart-4': 'oklch(0.371 0 0)',
  'chart-5': 'oklch(0.269 0 0)',
  sidebar: '#0f1d17',
  'sidebar-foreground': '#ecf3ee',
  'sidebar-primary': '#10b981',
  'sidebar-primary-foreground': '#ffffff',
  'sidebar-accent': '#182e24',
  'sidebar-accent-foreground': '#ecf3ee',
  'sidebar-border': 'rgba(255, 255, 255, 0.1)',
  'sidebar-ring': '#10b981',
};

export const colors = { light: lightColors as Record<ColorToken, string>, dark: darkColors } as const;

export type ColorScheme = keyof typeof colors;

/** Base corner radius. Web derives sm…4xl from it (see globals.css @theme). */
export const radius = { base: '0.625rem', baseRem: 0.625 } as const;

/** Named spacing steps (Tailwind `--spacing-space-*`). */
export const spacing = {
  'space-xs': '0.25rem',
  'space-sm': '0.5rem',
  'space-md': '0.75rem',
  'space-lg': '1.25rem',
  'space-xl': '2rem',
} as const;

/** Font families. Web loads them via next/font; mobile via expo-font. */
export const fonts = {
  sans: 'Plus Jakarta Sans',
  serif: 'Lora',
} as const;

/**
 * Motion tokens, matching what the web UI already uses most
 * (duration-150/200/300, ease-out, and the one custom emphasized curve).
 * Durations are in milliseconds; easings are cubic-bezier control points.
 */
export const motion = {
  duration: { fast: 150, base: 200, slow: 300 },
  easing: {
    standard: [0, 0, 0.2, 1],
    emphasized: [0.25, 1, 0.5, 1],
  },
  /** Default spring for gestures and sheets (Reanimated `withSpring`). */
  spring: { damping: 20, stiffness: 220, mass: 1 },
} as const;
