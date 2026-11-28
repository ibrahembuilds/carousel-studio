import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractJson } from "@/lib/ai/openrouter";
import { chatCompletion } from "@/lib/ai/gateway";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import { z } from "zod";
import { getPlatform } from "@/lib/templates/platforms";
import { formatCaption, socialCopySchema } from "@/lib/socialCopy";

export const maxDuration = 90;

const SCHEMA = {
  name: "social_copy",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["drafts", "hashtags"],
    properties: {
      drafts: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["angle", "hook", "flow", "cta"],
          properties: {
            angle: { type: "string" },
            hook: { type: "string" },
            flow: { type: "array", items: { type: "string" } },
            cta: { type: "string" },
          },
        },
      },
      hashtags: { type: "array", items: { type: "string" } },
    },
  },
};

const requestSchema = z.object({
  topic: z.string().trim().min(1).max(6000),
  platform: z.string().optional(),
  tone: z.string().trim().max(50).optional(),
  goal: z.string().trim().max(250).optional(),
  brandKitId: z.string().uuid().optional(),
  model: z.string().trim().max(160).optional(),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const request = requestSchema.safeParse(await req.json().catch(() => null));
  if (!request.success) {
    return NextResponse.json({ error: "Enter a topic or draft of up to 6,000 characters and check the writing options." }, { status: 400 });
  }
  const body = request.data;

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
            `Write for ${getPlatform(body.platform ?? "").name}.`,
            body.tone ? `Tone: ${body.tone}.` : "",
            brandVoice ? `Brand voice: ${brandVoice}` : "",
            "Produce 3 caption drafts with distinct angles, each with a short angle label, a specific hook, 2–4 short paragraphs that build on each other, and one clear call to action. Show a concrete action, objection or example from the brief. Keep the same desired action across angles. Preserve supplied facts and avoid invented metrics, quotes, customer results, and personal experiences.",
            "Make the copy ready to post, with no section labels inside the copy. Offer up to 8 relevant hashtags separately.",
            "Respond ONLY with JSON matching the schema.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
        { role: "user", content: `Topic or draft:\n${body.topic}\n\nDesired action: ${body.goal || "Choose one relevant next step."}` },
      ],
      jsonSchema: { name: SCHEMA.name, schema: SCHEMA.schema as unknown as Record<string, unknown> },
    });
    const copy = socialCopySchema.parse(extractJson(result.content));
    await logGeneration(supabase, user.id, "write", model, "success", result.usage);
    return NextResponse.json({
      ...copy, model,
      captions: copy.drafts.map(({ hook, flow, cta }) => formatCaption(hook, flow, cta)),
      hooks: copy.drafts.map(({ hook }) => hook),
    });
  } catch (e) {
    await logGeneration(supabase, user.id, "write", model, "error", undefined, String(e));
    return NextResponse.json({ error: e instanceof z.ZodError ? "The AI returned an incomplete draft. Try generating again." : (e instanceof Error ? e.message : "Writing failed.") }, { status: 500 });
  }
}
