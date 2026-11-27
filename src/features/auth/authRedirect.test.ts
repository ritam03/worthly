import { authRedirectUrl } from './authService';

// jest.mock calls are hoisted above imports, so the Constants mock reads this object lazily.
const mockConfig: { hostUri?: string } = {};
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConfig;
    },
  },
}));
jest.mock('expo-linking', () => ({
  createURL: (path: string, { scheme }: { scheme: string }) => `${scheme}://${path}`,
}));
jest.mock('expo-web-browser', () => ({}));
jest.mock('@/db/client', () => ({ db: {} }));
jest.mock('@/lib/supabase', () => ({ getSupabase: () => null }));
jest.mock('@/features/sync-status/syncService', () => ({}));

describe('authRedirectUrl', () => {
  it('returns to Expo Go (exp://) while the app is loaded from the dev server', () => {
    mockConfig.hostUri = '192.168.1.5:8081';
    expect(authRedirectUrl()).toBe('exp://192.168.1.5:8081/--/auth-callback');
  });

  it("uses the app's own scheme in a real build", () => {
    mockConfig.hostUri = undefined;
    expect(authRedirectUrl()).toBe('worthly://auth-callback');
  });
});
