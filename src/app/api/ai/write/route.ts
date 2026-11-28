import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractJson } from "@/lib/ai/openrouter";
import { chatCompletion } from "@/lib/ai/gateway";
import { researchTopic } from "@/lib/ai/tavily";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import {
  buildWriterMessages,
  COPY_JSON_SCHEMA,
} from "@/lib/ai/prompts";
import type { CarouselCopy } from "@/lib/templates/schema";
import { getPlaybookId } from "@/lib/templates/playbooks";

export const maxDuration = 120;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Enter what your carousel is about." }, { status: 400 });
  }
  const {
    topic,
    frameworkId = "hpsc",
    slideCount = 6,
    platform = "instagram",
    model: override,
    brandKitId,
    research = false,
    visualStyle = "mixed",
    language = "English",
    creatorType = "Personal brand",
    contentGoal = "Explain and teach",
    tone = "Clear and confident",
    templateId,
    goal,
    audience,
    desiredAction,
  } = body as {
    topic: string;
    frameworkId?: string;
    slideCount?: number;
    platform?: string;
    model?: string;
    brandKitId?: string;
    research?: boolean;
    visualStyle?: "mixed" | "icons" | "infographic" | "images" | "brand" | "emoji" | "minimal";
    language?: string;
    creatorType?: string;
    contentGoal?: string;
    tone?: string;
    templateId?: string;
    goal?: string;
    audience?: string;
    desiredAction?: string;
  };

  if (typeof topic !== "string" || !topic.trim() || topic.length > 2000 || !Number.isInteger(slideCount)) {
    return NextResponse.json({ error: "Enter a topic or brief of up to 2,000 characters and a valid slide count." }, { status: 400 });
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
    try {
      researchNotes = await researchTopic(topic);
      await logGeneration(supabase, user.id, "research", "tavily", "success");
    } catch (e) {
      await logGeneration(supabase, user.id, "research", "tavily", "error", undefined, String(e));
      return NextResponse.json({ error: e instanceof Error ? e.message : "Could not research this topic." }, { status: 502 });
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
        visualStyle,
        language,
        creatorType,
        contentGoal,
        tone,
        templateId,
        goal: getPlaybookId(goal),
        audience: typeof audience === "string" ? audience.trim().slice(0, 180) : undefined,
        desiredAction: typeof desiredAction === "string" ? desiredAction.trim().slice(0, 260) : undefined,
      }),
      jsonSchema: { name: COPY_JSON_SCHEMA.name, schema: COPY_JSON_SCHEMA.schema as unknown as Record<string, unknown> },
    });

    const copy = extractJson<CarouselCopy>(result.content);
    if (!Array.isArray(copy.slides) || copy.slides.length !== Math.min(Math.max(slideCount, 3), 20) ||
        copy.slides.some((slide) => typeof slide?.headline !== "string" || !slide.headline.trim())) {
      throw new Error("The draft came back incomplete. Generate a new outline to try again.");
    }
    // normalize empty strings to undefined
    copy.slides = (copy.slides ?? []).map((s) => ({
      headline: s.headline,
      body: s.body || undefined,
      cta: s.cta || undefined,
      icon: s.icon || undefined,
      stat: s.stat || undefined,
      emoji: s.emoji || undefined,
      visualType: s.visualType || "none",
      visualPrompt: s.visualPrompt || undefined,
    }));
    const alternatives = Array.isArray(copy.hooks)
      ? copy.hooks.filter((hook) => typeof hook === "string" && hook.trim()).map((hook) => hook.trim().slice(0, 150))
      : [];
    copy.hooks = [...new Set([copy.slides[0].headline, ...alternatives])].slice(0, 3);

    await logGeneration(supabase, user.id, "write", writeModel, "success", result.usage);
    return NextResponse.json({ copy, model: writeModel });
  } catch (e) {
    await logGeneration(supabase, user.id, "write", writeModel, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
