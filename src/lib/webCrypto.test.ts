import { installWebCrypto } from './webCrypto';

jest.mock('expo-crypto', () => {
  const { createHash, getRandomValues } = jest.requireActual('node:crypto');
  return {
    CryptoDigestAlgorithm: {
      SHA1: 'SHA-1',
      SHA256: 'SHA-256',
      SHA384: 'SHA-384',
      SHA512: 'SHA-512',
    },
    getRandomValues: (array: Uint8Array) => getRandomValues(array),
    digest: async (algorithm: string, data: Uint8Array) => {
      const hash = createHash(algorithm.replace('-', '').toLowerCase())
        .update(Buffer.from(data))
        .digest();
      return hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength);
    },
  };
});

describe('installWebCrypto', () => {
  it('adds subtle.digest(SHA-256) where the platform has none', async () => {
    const target: { crypto?: any } = {};
    installWebCrypto(target);
    const hash = await target.crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc'));
    const hex = Buffer.from(new Uint8Array(hash)).toString('hex');
    expect(hex).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(typeof target.crypto.getRandomValues).toBe('function');
  });

  it('keeps an existing implementation', () => {
    const subtle = { digest: jest.fn() };
    const target = { crypto: { subtle, getRandomValues: jest.fn() } };
    installWebCrypto(target);
    expect(target.crypto.subtle).toBe(subtle);
  });

  it('rejects unknown algorithms', async () => {
    const target: { crypto?: any } = {};
    installWebCrypto(target);
    await expect(target.crypto.subtle.digest('MD5', new Uint8Array())).rejects.toThrow(
      'Unsupported',
    );
  });
});
