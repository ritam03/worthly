import { readEnv } from './env';

describe('readEnv', () => {
  it('accepts a valid URL and key', () => {
    expect(
      readEnv({
        supabaseUrl: 'https://abc.supabase.co',
        supabasePublishableKey: 'sb_publishable_1234567890abc',
      }),
    ).toEqual({
      supabaseUrl: 'https://abc.supabase.co',
      supabasePublishableKey: 'sb_publishable_1234567890abc',
    });
  });

  it('returns null when values are missing or malformed', () => {
    expect(readEnv({ supabaseUrl: undefined, supabasePublishableKey: undefined })).toBeNull();
    expect(
      readEnv({ supabaseUrl: 'not a url', supabasePublishableKey: 'sb_publishable_1234567890abc' }),
    ).toBeNull();
    expect(
      readEnv({ supabaseUrl: 'https://abc.supabase.co', supabasePublishableKey: '' }),
    ).toBeNull();
  });
});
