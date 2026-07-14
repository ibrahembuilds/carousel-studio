import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion } from "@/lib/ai/openrouter";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import { buildEditMessages, type EditAction } from "@/lib/ai/prompts";

export const maxDuration = 60;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = (await req.json()) as {
    action: EditAction;
    text: string;
    instruction?: string;
    model?: string;
  };
  if (!body.text?.trim()) {
    return NextResponse.json({ error: "Text is required" }, { status: 400 });
  }

  const model = await resolveModel(supabase, user.id, "edit", body.model);
  try {
    const result = await chatCompletion({
      model,
      messages: buildEditMessages(body),
      temperature: 0.7,
    });
    await logGeneration(supabase, user.id, "edit", model, "success", result.usage);
    return NextResponse.json({ text: result.content.trim(), model });
  } catch (e) {
    await logGeneration(supabase, user.id, "edit", model, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
