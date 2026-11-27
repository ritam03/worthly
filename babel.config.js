// Default Expo preset, plus inline-import so Drizzle's generated migrations can `import` .sql
// files as strings (https://orm.drizzle.team/docs/get-started/expo-new).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
