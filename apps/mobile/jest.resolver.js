// Jest resolver for Reanimated 4 + Worklets under pnpm.
//
// Unit tests have no native worklet runtime. Reanimated and Worklets ship Jest
// resolvers that load JS (non-.native) files for the modules that need the
// runtime, but they detect their own files with
// `basedir.includes('react-native-worklets')`. Under pnpm every folder name
// carries peer versions (e.g. ".../react-native-reanimated@4.7.1_react-native-
// worklets@0.13.0_.../" or ".../react-native-css-interop@0.2.7_react-native-
// worklets@0.13.0_.../"), so the stock check matched NativeWind and all of
// Reanimated and loaded their DOM implementations.
//
// Same rules as react-native-reanimated@4.7.1/jest/resolver.js, but each
// package is matched by its real node_modules directory.

// Copied from react-native-reanimated@4.7.1/jest/resolver.js (WEB_ONLY_IN_JEST).
const REANIMATED_WEB_ONLY = new Set([
  'initializers',
  'mutables',
  'mappers',
  'ConfigHelper',
  'UpdateLayoutAnimations',
  'useAnimatedRef',
  'useAnimatedStyle',
  'WorkletEventHandler',
  'JSPropsUpdater',
  'updateProps',
  'util',
  'css/component/AnimatedComponent',
]);

const inPackage = (dir, name) => new RegExp(`[\\\\/]node_modules[\\\\/]${name}[\\\\/]`).test(dir);
const withoutNative = (options) => ({
  ...options,
  extensions: options.extensions?.filter((ext) => !ext.includes('native')),
});

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
  if (inPackage(options.basedir, 'react-native-reanimated') && request.startsWith('.')) {
    const basename = request.split('/').pop();
    const webOnly = [...REANIMATED_WEB_ONLY].some((entry) =>
      entry.includes('/') ? request.endsWith(entry) : basename === entry,
    );
    if (webOnly) return options.defaultResolver(request, withoutNative(options));
  }

  if (
    inPackage(options.basedir, 'react-native-worklets') ||
    request === 'react-native-worklets' ||
    request.startsWith('react-native-worklets/')
  ) {
    return options.defaultResolver(request, withoutNative(options));
  }

  return options.defaultResolver(request, options);
};
