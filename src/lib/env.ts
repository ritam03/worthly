import { z } from 'zod';

/**
 * Public app config. EXPO_PUBLIC_* values are inlined into the app at build time, so they must
 * be read with these exact `process.env.NAME` expressions. They are public by design: Row Level
 * Security protects the data (ARCHITECTURE.md section 8). Never put a secret here.
 */
const schema = z.object({
  supabaseUrl: z.url(),
  supabasePublishableKey: z.string().min(20),
});

export type AppEnv = z.infer<typeof schema>;

/** The config, or null when `.env` is missing or invalid (the app then runs local-only). */
export function readEnv(
  source = {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  },
): AppEnv | null {
  const parsed = schema.safeParse(source);
  return parsed.success ? parsed.data : null;
}
