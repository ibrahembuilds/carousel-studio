import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listModels } from "@/lib/ai/openrouter";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  try {
    const models = await listModels();
    return NextResponse.json({ models });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
