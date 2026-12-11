// Colors come from @peta-kajian/ui-tokens, the same source as the web app's
// tokens.css. They are emitted as CSS variables in HSL form (the format React
// Native Reusables expects) and used as hsl(var(--name)).
// Tailwind loads this file through jiti, so requiring the TypeScript package works.
const { hairlineWidth } = require('nativewind/theme');
const plugin = require('tailwindcss/plugin');
const { nativeWindVars, radius } = require('@peta-kajian/ui-tokens');

const color = (name) => `hsl(var(--${name}))`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  // Tailwind v3 also purges @layer base rules whose classes it cannot find in
  // `content`. Nothing in the source writes "dark" (NativeWind toggles it), so
  // without this the .dark:root color variables would be dropped.
  safelist: ['dark'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // shadcn / React Native Reusables names
        border: color('border'),
        input: color('input'),
        ring: color('ring'),
        background: color('background'),
        foreground: color('foreground'),
        primary: { DEFAULT: color('primary'), foreground: color('primary-foreground') },
        secondary: { DEFAULT: color('secondary'), foreground: color('secondary-foreground') },
        // The tokens have no destructive-foreground; white text, as on the web.
        destructive: { DEFAULT: color('destructive'), foreground: color('primary-foreground') },
        muted: { DEFAULT: color('muted'), foreground: color('muted-foreground') },
        accent: { DEFAULT: color('accent'), foreground: color('accent-foreground') },
        popover: { DEFAULT: color('popover'), foreground: color('popover-foreground') },
        card: { DEFAULT: color('card'), foreground: color('card-foreground') },
        // App surface names used by the web UI (globals.css @theme)
        surface: {
          DEFAULT: color('surface'),
          'container-lowest': color('surface-container-lowest'),
          'container-low': color('surface-container-low'),
          container: color('surface-container'),
          'container-high': color('surface-container-high'),
        },
        'on-surface': { DEFAULT: color('on-surface'), variant: color('on-surface-variant') },
        outline: color('outline'),
        'primary-container': { DEFAULT: color('primary-container'), foreground: color('on-primary-container') },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      borderWidth: {
        hairline: hairlineWidth(),
      },
    },
  },
  future: {
    hoverOnlyWhenSupported: true,
  },
  plugins: [
    require('tailwindcss-animate'),
    plugin(({ addBase }) => {
      addBase({
        ':root': { ...nativeWindVars('light'), '--radius': radius.base },
        '.dark:root': nativeWindVars('dark'),
      });
    }),
  ],
};
