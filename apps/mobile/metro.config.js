// The shared validation and formatting code lives in ../../packages/shared (outside this app).
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../../packages/shared");
config.watchFolders = [shared];
// Resolve every package (including zod used by shared) from this app's own node_modules
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
module.exports = config;
