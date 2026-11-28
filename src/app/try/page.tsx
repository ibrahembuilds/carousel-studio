import { GuestEditor } from "@/components/editor/GuestEditor";

export default async function TryPage({ searchParams }: {
  searchParams: Promise<{ draft?: string; resume?: string; template?: string }>;
}) {
  const { draft, resume, template } = await searchParams;
  return <GuestEditor draftId={draft} templateId={template} resume={resume === "1"} />;
}
