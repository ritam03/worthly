/**
 * Minimal WebCrypto for React Native, backed by expo-crypto. Supabase's PKCE sign-in (Google)
 * hashes its one-time verifier with crypto.subtle.digest('SHA-256'); without it Supabase falls
 * back to the weaker "plain" method. Import this before creating the Supabase client.
 */
import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';

const ALGORITHMS: Record<string, CryptoDigestAlgorithm> = {
  'SHA-1': CryptoDigestAlgorithm.SHA1,
  'SHA-256': CryptoDigestAlgorithm.SHA256,
  'SHA-384': CryptoDigestAlgorithm.SHA384,
  'SHA-512': CryptoDigestAlgorithm.SHA512,
};

type DigestOnlySubtle = {
  digest: (algorithm: string | { name: string }, data: BufferSource) => Promise<ArrayBuffer>;
};

export function installWebCrypto(target: { crypto?: unknown } = globalThis): void {
  const cryptoObject = (target.crypto ?? {}) as {
    getRandomValues?: typeof getRandomValues;
    subtle?: DigestOnlySubtle;
  };
  if (!cryptoObject.getRandomValues) cryptoObject.getRandomValues = getRandomValues;
  if (!cryptoObject.subtle) {
    cryptoObject.subtle = {
      digest: (algorithm, data) => {
        const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
        const mapped = ALGORITHMS[name.toUpperCase()];
        if (!mapped) return Promise.reject(new Error(`Unsupported digest: ${name}`));
        return digest(mapped, data);
      },
    };
  }
  if (!target.crypto) {
    Object.defineProperty(target, 'crypto', { value: cryptoObject, configurable: true });
  }
}

installWebCrypto();
