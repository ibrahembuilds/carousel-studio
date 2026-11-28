import { createClient } from "@/lib/supabase/server";

export async function databaseSchemaReady(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}
