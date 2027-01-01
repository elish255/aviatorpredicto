import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

function supabaseUrl(): string {
  return process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"] ?? requiredEnv("SUPABASE_URL");
}

export function getAdminClient(): SupabaseClient {
  return createClient(supabaseUrl(), requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getCallerClient(accessToken: string): SupabaseClient {
  return createClient(supabaseUrl(), requiredEnv("SUPABASE_PUBLISHABLE_KEY"), {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getCallerUser(accessToken: string): Promise<User> {
  const { data, error } = await getAdminClient().auth.getUser(accessToken);
  if (error || !data.user) throw new Error("Tafadhali ingia tena kwenye akaunti yako.");
  return data.user;
}

export async function requireAdmin(accessToken: string): Promise<User> {
  const user = await getCallerUser(accessToken);
  const { data, error } = await getCallerClient(accessToken).rpc("has_role", {
    _user_id: user.id,
    _role: "admin",
  });
  if (error || data !== true) throw new Error("Huna ruhusa ya kufungua admin panel.");
  return user;
}
