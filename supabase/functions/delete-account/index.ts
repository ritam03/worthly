// Worthly: delete-account Edge Function (US-A6, SYNC_AND_SECURITY.md section 11).
// Runs on Supabase (Deno), the only place the service-role key exists. It verifies the caller's
// access token, then deletes that user; every table cascades from auth.users, so all of the
// user's rows go with it. It never accepts a user id from the request body.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/** Service key: legacy SUPABASE_SERVICE_ROLE_KEY, or the default of the newer SUPABASE_SECRET_KEYS. */
function serviceKey(): string | undefined {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    return keys.default ?? Object.values(keys)[0];
  } catch {
    return undefined;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'missing_token' });

  const url = Deno.env.get('SUPABASE_URL');
  const key = serviceKey();
  if (!url || !key) return json(500, { error: 'server_not_configured' });

  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Ask the auth server who this token belongs to (works with any JWT signing key type).
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json(401, { error: 'invalid_token' });

  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
  if (deleteError) {
    console.error('delete-account failed', deleteError.status, deleteError.code);
    return json(500, { error: 'delete_failed' });
  }
  return json(200, { deleted: true });
});
