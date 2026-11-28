import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listModels } from "@/lib/ai/gateway";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  try {
    return NextResponse.json(await listModels());
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
