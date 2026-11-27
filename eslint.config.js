// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/*',
      '.expo/*',
      'coverage/*',
      '.bundle-check/*',
      'android/*',
      'ios/*',
      'src/db/migrations/*',
      'supabase/functions/**',
    ],
  },
]);
