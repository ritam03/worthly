import { Appearance } from 'react-native';

jest.mock('expo-sqlite/localStorage/install', () => ({}));

/**
 * Build tools load the root layout outside the phone too (the first EAS build failed there:
 * "Appearance.setColorScheme is not a function"). Applying the theme must never throw.
 */
describe('theme preference', () => {
  it('does nothing where Appearance cannot set the scheme', () => {
    const original = Appearance.setColorScheme;
    // Simulate the web/server build environment
    (Appearance as { setColorScheme?: unknown }).setColorScheme = undefined;
    const { applyStoredTheme } = jest.requireActual('./themePreference');
    expect(() => applyStoredTheme()).not.toThrow();
    Appearance.setColorScheme = original;
  });

  it('applies the chosen scheme on the phone', () => {
    const spy = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    const { useThemePreference } = jest.requireActual('./themePreference');
    useThemePreference.getState().setPreference('dark');
    expect(spy).toHaveBeenLastCalledWith('dark');
    useThemePreference.getState().setPreference('system');
    expect(spy).toHaveBeenLastCalledWith('unspecified');
    spy.mockRestore();
  });
});
