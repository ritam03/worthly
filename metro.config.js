// Default Expo Metro config, plus `.sql` as a source file for Drizzle migrations.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('sql');

module.exports = config;
