import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatCompletion, extractJson } from "@/lib/ai/openrouter";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import {
  buildResearchMessages,
  buildWriterMessages,
  COPY_JSON_SCHEMA,
} from "@/lib/ai/prompts";
import type { CarouselCopy } from "@/lib/templates/schema";

export const maxDuration = 120;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  const {
    topic,
    frameworkId = "hpsc",
    slideCount = 6,
    platform = "instagram",
    model: override,
    brandKitId,
    research = false,
  } = body as {
    topic: string;
    frameworkId?: string;
    slideCount?: number;
    platform?: string;
    model?: string;
    brandKitId?: string;
    research?: boolean;
  };

  if (!topic?.trim()) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }

  let brandVoice: string | null = null;
  if (brandKitId) {
    const { data: kit } = await supabase
      .from("brand_kits")
      .select("voice")
      .eq("id", brandKitId)
      .maybeSingle();
    brandVoice = kit?.voice ?? null;
  }

  // Optional research pass with a web-aware model.
  let researchNotes: string | null = null;
  if (research) {
    const researchModel = await resolveModel(supabase, user.id, "research");
    try {
      const r = await chatCompletion({
        model: researchModel,
        messages: buildResearchMessages(topic),
        temperature: 0.3,
      });
      researchNotes = r.content;
      await logGeneration(supabase, user.id, "research", researchModel, "success", r.usage);
    } catch (e) {
      await logGeneration(supabase, user.id, "research", researchModel, "error", undefined, String(e));
      // research is best-effort; the writer continues without it
    }
  }

  const writeModel = await resolveModel(supabase, user.id, "write", override);
  try {
    const result = await chatCompletion({
      model: writeModel,
      messages: buildWriterMessages({
        topic,
        frameworkId,
        slideCount: Math.min(Math.max(slideCount, 3), 20),
        platform,
        brandVoice,
        research: researchNotes,
      }),
      jsonSchema: { name: COPY_JSON_SCHEMA.name, schema: COPY_JSON_SCHEMA.schema as unknown as Record<string, unknown> },
    });

    const copy = extractJson<CarouselCopy>(result.content);
    // normalize empty strings to undefined
    copy.slides = (copy.slides ?? []).map((s) => ({
      headline: s.headline,
      body: s.body || undefined,
      cta: s.cta || undefined,
    }));

    await logGeneration(supabase, user.id, "write", writeModel, "success", result.usage);
    return NextResponse.json({ copy, model: writeModel });
  } catch (e) {
    await logGeneration(supabase, user.id, "write", writeModel, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
