import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { projectDataSchema } from "@/lib/templates/schema";
import { EditorClient } from "@/components/editor/EditorClient";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, title, platform, width, height, data")
    .eq("id", projectId)
    .maybeSingle();

  if (!project) notFound();

  const parsed = projectDataSchema.safeParse(project.data);

  return (
    <EditorClient
      project={{
        id: project.id,
        title: project.title,
        platform: project.platform,
        width: project.width,
        height: project.height,
        data: parsed.success ? parsed.data : { slides: [] },
      }}
    />
  );
}
