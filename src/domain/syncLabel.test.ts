import { syncLabel, syncShortLabel } from './syncLabel';

describe('syncLabel', () => {
  it('describes each state with an icon and words', () => {
    expect(syncLabel('synced', 0, 0).title).toBe('All changes saved to the cloud');
    expect(syncLabel('pending', 1, 0).title).toBe('1 change waiting to sync');
    expect(syncLabel('pending', 3, 0).title).toBe('3 changes waiting to sync');
    expect(syncLabel('offline', 2, 0).detail).toBe(
      '2 changes saved on this phone. They sync when you are back online.',
    );
    expect(syncLabel('offline', 0, 0).detail).toMatch(/Everything still works/);
    expect(syncLabel('attention', 0, 1).title).toBe('1 change needs attention');
    expect(syncLabel('attention', 0, 2).title).toBe('2 changes need attention');
    for (const badge of [
      'synced',
      'pending',
      'syncing',
      'attention',
      'offline',
      'local-only',
    ] as const) {
      expect(syncLabel(badge, 1, 1).icon).toBeTruthy();
    }
  });
});

describe('syncShortLabel', () => {
  it('keeps the badge short, with an icon for every state', () => {
    expect(syncShortLabel('synced', 0, 0)).toEqual({ icon: 'cloud-check-outline', text: 'Synced' });
    expect(syncShortLabel('pending', 3, 0).text).toBe('3 to sync');
    expect(syncShortLabel('offline', 2, 0)).toEqual({ icon: 'airplane', text: 'Offline · 2' });
    expect(syncShortLabel('offline', 0, 0).text).toBe('Offline');
    expect(syncShortLabel('attention', 0, 1).text).toBe('1 to check');
  });
});
