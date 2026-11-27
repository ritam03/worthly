/* global jest */
// Native Expo modules are not available in Jest (Node). Back them with Node equivalents.
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));
