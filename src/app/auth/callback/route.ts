import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authDestination } from "@/lib/authDestination";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = authDestination(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return new NextResponse(null, { status: 303, headers: { Location: next } });
  }
  const query = new URLSearchParams({ error: "Could not sign you in", next });
  return new NextResponse(null, { status: 303, headers: { Location: `/login?${query}` } });
}
