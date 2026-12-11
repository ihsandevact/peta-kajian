import { colors, motion } from '@peta-kajian/ui-tokens';
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';

/** React Navigation themes built from the shared tokens (same colors as the web app). */
export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: colors.light.background,
      border: colors.light.border,
      card: colors.light.card,
      notification: colors.light.destructive,
      primary: colors.light.primary,
      text: colors.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: colors.dark.background,
      border: colors.dark.border,
      card: colors.dark.card,
      notification: colors.dark.destructive,
      primary: colors.dark.primary,
      text: colors.dark.foreground,
    },
  },
};

export { colors, motion };
