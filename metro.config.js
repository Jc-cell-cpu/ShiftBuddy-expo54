const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Customize transformer
config.transformer.babelTransformerPath = require.resolve(
  "react-native-svg-transformer"
);

// Customize resolver
config.resolver.assetExts = config.resolver.assetExts.filter(
  (ext) => ext !== "svg"
);

// Ensure custom source extensions are included without duplication
const extraSourceExts = ["svg", "cjs", "mjs", "ts", "tsx"];
config.resolver.sourceExts = Array.from(
  new Set([...config.resolver.sourceExts, ...extraSourceExts])
);

// Maintain alias setup
config.resolver.alias = {
  ...(config.resolver.alias || {}),
  "@": path.resolve(__dirname),
  "engine.io-parser/build/esm/decodePacket.browser.js": require.resolve(
    "engine.io-parser"
  ),
};

module.exports = config;
