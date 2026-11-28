// expo/metro-config detects the pnpm workspace on its own (SDK 52+), so no
// watchFolders / nodeModulesPaths overrides are needed here.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem: 16 keeps rem-based sizes identical to the web app (React Native Reusables setup).
module.exports = withNativeWind(config, { input: './src/global.css', inlineRem: 16 });
