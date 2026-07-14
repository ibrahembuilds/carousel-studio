import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateImage } from "@/lib/ai/openrouter";
import { logGeneration, resolveModel } from "@/lib/ai/routing";
import { buildImagePrompt } from "@/lib/ai/prompts";
import { uid } from "@/lib/utils";

export const maxDuration = 120;

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = (await req.json()) as {
    prompt: string;
    model?: string;
    style?: string;
    brandColors?: string[];
  };
  if (!body.prompt?.trim()) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const model = await resolveModel(supabase, user.id, "image", body.model);
  try {
    const { dataUrl, usage } = await generateImage({
      model,
      prompt: buildImagePrompt({
        prompt: body.prompt,
        style: body.style,
        brandColors: body.brandColors,
      }),
    });

    // dataUrl: data:image/png;base64,....
    const match = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/s);
    if (!match) throw new Error("Unexpected image format from model");
    const [, mime, b64] = match;
    const ext = mime.split("/")[1] ?? "png";
    const path = `${user.id}/${uid("img")}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("generated-images")
      .upload(path, Buffer.from(b64, "base64"), { contentType: mime });
    if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

    const {
      data: { publicUrl },
    } = supabase.storage.from("generated-images").getPublicUrl(path);

    await logGeneration(supabase, user.id, "image", model, "success", usage);
    return NextResponse.json({ url: publicUrl, model });
  } catch (e) {
    await logGeneration(supabase, user.id, "image", model, "error", undefined, String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
