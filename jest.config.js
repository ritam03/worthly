/**
 * Jest config. Same as the jest-expo preset, except the code is compiled with the React Compiler,
 * exactly like the app (app.json `experiments.reactCompiler`). Without it, tests can pass while
 * the compiled app behaves differently (a stale `useLiveData` read slipped through this way).
 */
const expoPreset = require('jest-expo/jest-preset');

/** jest-expo's key for JS/TS files: the regex source `\.[jt]sx?$`. */
const JS = String.raw`\.[jt]sx?$`;
const [babelJest, babelOptions] = expoPreset.transform[JS];

module.exports = {
  preset: 'jest-expo',
  globalSetup: '<rootDir>/jest.global-setup.js',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
  // Screen tests render real screens on a real database; the first one in a cold run (and on CI
  // runners) can pass Jest's 5 s default while files are still being compiled.
  testTimeout: 15000,
  transform: {
    ...expoPreset.transform,
    [JS]: [
      babelJest,
      { ...babelOptions, caller: { ...babelOptions.caller, supportsReactCompiler: true } },
    ],
  },
};
