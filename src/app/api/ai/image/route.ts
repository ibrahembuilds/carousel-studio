import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateImage } from "@/lib/ai/gateway";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import { buildImagePrompt } from "@/lib/ai/prompts";
import { uid } from "@/lib/utils";
import { z } from "zod";
import { workspaceAssetUrl } from "@/lib/workspace/mode";

export const maxDuration = 120;

const requestSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  model: z.string().trim().max(160).optional(),
  style: z.string().trim().max(400).optional(),
  brandColors: z.array(z.string().max(24)).max(12).optional(),
  kind: z.enum(["photo", "icon", "illustration"]).optional(),
});

const styles = {
  photo: "Editorial photograph, natural light and a clear focal point.",
  icon: "A single bold icon in a square tile, centered, with a simple silhouette, plain solid background and ample padding. Readable at small sizes.",
  illustration: "Editorial illustration with a clear focal point. Use simple shapes and an uncluttered composition.",
};

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const request = requestSchema.safeParse(await req.json().catch(() => null));
  if (!request.success) {
    return NextResponse.json({ error: "Enter a visual description of up to 2,000 characters." }, { status: 400 });
  }
  const body = request.data;

  const model = await resolveModel(supabase, user.id, "image", body.model);
  try {
    const { dataUrl, usage } = await generateImage({
      model,
      prompt: buildImagePrompt({
        prompt: body.prompt,
        style: [body.kind && styles[body.kind], body.style].filter(Boolean).join(" "),
        brandColors: body.brandColors,
      }),
    });

    // dataUrl: data:image/png;base64,....
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/s);
    if (!match) throw new Error("Unexpected image format from model");
    const [, mime, b64] = match;
    const ext = mime.split("/")[1];
    const path = `${user.id}/${uid("img")}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("generated-images")
      .upload(path, Buffer.from(b64, "base64"), { contentType: mime });
    if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

    const {
      data: { publicUrl },
    } = supabase.storage.from("generated-images").getPublicUrl(path);

    await logGeneration(supabase, user.id, "image", model, "success", usage);
    return NextResponse.json({ url: workspaceAssetUrl(publicUrl), model });
  } catch (e) {
    await logGeneration(supabase, user.id, "image", model, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
