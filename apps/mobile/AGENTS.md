This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

This app lives in a pnpm + Turborepo monorepo (`apps/mobile`). Run these from `apps/mobile`:

```bash
pnpm exec expo install <package>  # ALWAYS use instead of pnpm add — resolves SDK-compatible versions
pnpm exec expo start              # start the dev server
pnpm typecheck                    # tsc --noEmit
pnpm test                         # jest (jest-expo)
pnpm exec expo-doctor             # diagnose dependency and config issues
pnpm exec expo install --fix      # fix incompatible package versions
```

Run typecheck and tests before declaring any task done.

## Monorepo notes

- pnpm uses isolated `node_modules`: a package the app's code (or Babel output) imports must be a direct dependency here. Example: `react-native-css-interop` is listed because NativeWind's JSX runtime imports it.
- Shared code comes from workspace packages: `@peta-kajian/ui-tokens` (colors/motion, same source as the web app), `@peta-kajian/domain`, `@peta-kajian/content`.
- Styling: NativeWind v4 (Tailwind v3) + React Native Reusables. Colors are CSS variables generated in `tailwind.config.js` from `@peta-kajian/ui-tokens`; never hard-code hex colors in components.
- `jest.resolver.js` exists because the stock Reanimated/Worklets Jest resolvers misdetect pnpm folder names; keep it when upgrading Reanimated (re-copy its web-only module list).

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
