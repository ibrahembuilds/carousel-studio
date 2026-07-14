// Supabase renamed the browser-safe key from "anon" (JWT) to "publishable"
// (sb_publishable_...). Accept either env var name.
export function supabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
}

export function supabaseKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    ""
  );
}

export function supabaseConfigured(): boolean {
  return supabaseUrl().startsWith("http") && supabaseKey().length > 20;
}
