"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FilePlus2, Loader2, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TemplateGallery } from "@/components/TemplateGallery";
import { templateExample } from "@/lib/templates/examples";
import type { Template } from "@/lib/templates/schema";

export default function TemplatesPage() {
  const router = useRouter();
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function openEditor(template?: Template) {
    setCreating(template?.id ?? "blank");
    setError("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in again to save a project.");
      const { data: project, error: saveError } = await supabase.from("projects").insert({
        user_id: user.id,
        title: template ? `${template.name} example` : "Untitled carousel",
        platform: template?.platform ?? "instagram",
        width: template?.width ?? 1080,
        height: template?.height ?? 1350,
        template_id: template?.id,
        data: { slides: template ? templateExample(template) : [{ id: crypto.randomUUID(), background: "#ffffff", layers: [] }] },
      }).select("id").single();
      if (saveError) throw new Error(saveError.message);
      router.push(`/editor/${project.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not open the editor.");
    } finally {
      setCreating(null);
    }
  }

  return (
    <div className="studio-page studio-page-wide">
      <h1 className="text-2xl font-semibold">Templates</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Start from a designed layout. Every element stays editable.
      </p>

      <div className="template-start-grid">
        <Link href="/new" className="template-start-card ai"><Sparkles size={22} /><span><strong>Design with AI</strong><small>Describe the carousel and get a complete visual draft.</small></span><ArrowRight size={17} /></Link>
        <button onClick={() => openEditor()} disabled={creating !== null} className="template-start-card"><FilePlus2 size={22} /><span><strong>Blank canvas</strong><small>Start with one clean slide and build freely.</small></span>{creating === "blank" ? <Loader2 className="animate-spin" size={17} /> : <ArrowRight size={17} />}</button>
      </div>

      <TemplateGallery workspace onUse={openEditor} busy={creating !== null} error={error} />
    </div>
  );
}
