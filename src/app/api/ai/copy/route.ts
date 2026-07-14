import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion, extractJson } from "@/lib/ai/openrouter";
import { logGeneration, resolveModel } from "@/lib/ai/routing";

export const maxDuration = 90;

const SCHEMA = {
  name: "social_copy",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["captions", "hooks", "hashtags"],
    properties: {
      captions: {
        type: "array",
        items: { type: "string" },
        description: "3 complete post captions, distinct angles",
      },
      hooks: {
        type: "array",
        items: { type: "string" },
        description: "5 scroll-stopping opening lines",
      },
      hashtags: { type: "array", items: { type: "string" } },
    },
  },
};

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = (await req.json()) as {
    topic: string;
    platform?: string;
    tone?: string;
    brandKitId?: string;
    model?: string;
  };
  if (!body.topic?.trim()) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  let brandVoice: string | null = null;
  if (body.brandKitId) {
    const { data: kit } = await supabase
      .from("brand_kits")
      .select("voice")
      .eq("id", body.brandKitId)
      .maybeSingle();
    brandVoice = kit?.voice ?? null;
  }

  const model = await resolveModel(supabase, user.id, "write", body.model);
  try {
    const result = await chatCompletion({
      model,
      messages: [
        {
          role: "system",
          content: [
            "You are an elite social media copywriter.",
            `Write for ${body.platform ?? "instagram"}.`,
            body.tone ? `Tone: ${body.tone}.` : "",
            brandVoice ? `Brand voice: ${brandVoice}` : "",
            "Produce 3 distinct full captions (different angles: story, tips, contrarian), 5 scroll-stopping hooks, and 10-15 relevant hashtags without the # symbol.",
            "Captions should be ready to paste: line breaks, a hook first line, and a call to action at the end. No hashtags inside captions.",
            "Respond ONLY with JSON matching the schema.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
        { role: "user", content: `Topic: ${body.topic}` },
      ],
      jsonSchema: { name: SCHEMA.name, schema: SCHEMA.schema as unknown as Record<string, unknown> },
    });
    const copy = extractJson<{ captions: string[]; hooks: string[]; hashtags: string[] }>(
      result.content
    );
    await logGeneration(supabase, user.id, "write", model, "success", result.usage);
    return NextResponse.json({ ...copy, model });
  } catch (e) {
    await logGeneration(supabase, user.id, "write", model, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
