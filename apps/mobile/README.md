# Peta Kajian — mobile app

Expo (SDK 58, expo-router) app for Android, part of the Peta Kajian monorepo.
Plan and task list: [`tasks/plan.md`](../../tasks/plan.md).

## Run

From the repo root, install once with `pnpm install`. Then from `apps/mobile`:

```bash
pnpm exec expo start --web   # quick check in the browser
pnpm android                 # development build on a device/emulator (expo run:android)
pnpm typecheck
pnpm test
```

Reanimated, Gesture Handler and NativeWind need a development build; Expo Go is not supported.

## Styling

NativeWind v4 + React Native Reusables (`components.json`, `src/lib/utils.ts`).
Colors come from `@peta-kajian/ui-tokens` through `tailwind.config.js`, so they
match the web app in light and dark mode.
