"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SEED_TEMPLATES } from "@/lib/templates/seeds";
import { buildProjectFromTemplate } from "@/lib/templates/mapCopy";
import { PLATFORMS } from "@/lib/templates/platforms";
import { SlidePreview } from "@/components/SlidePreview";
import { cn } from "@/lib/utils";

export default function TemplatesPage() {
  const router = useRouter();
  const [platform, setPlatform] = useState<string>("all");
  const [creating, setCreating] = useState<string | null>(null);

  const templates =
    platform === "all"
      ? SEED_TEMPLATES
      : SEED_TEMPLATES.filter((t) => t.platform === platform);

  async function useTemplate(templateId: string) {
    setCreating(templateId);
    const template = SEED_TEMPLATES.find((t) => t.id === templateId)!;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        user_id: user.id,
        title: `${template.name} carousel`,
        platform: template.platform,
        width: template.width,
        height: template.height,
        template_id: template.id,
        data: buildProjectFromTemplate(template),
      })
      .select("id")
      .single();
    setCreating(null);
    if (!error && project) router.push(`/editor/${project.id}`);
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Templates</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Start from a designed layout — every element stays editable.
      </p>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {[{ id: "all", name: "All" }, ...PLATFORMS].map((p) => (
          <button
            key={p.id}
            onClick={() => setPlatform(p.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm",
              platform === p.id
                ? "border-indigo-500 bg-indigo-600/15 text-white"
                : "border-neutral-700 text-neutral-400 hover:border-neutral-500"
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {templates.map((t) => (
          <div
            key={t.id}
            className="group overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/60 transition hover:border-neutral-600"
          >
            <div className="flex h-52 items-center justify-center overflow-hidden bg-neutral-900">
              <SlidePreview
                slide={t.slides[0]}
                width={t.width}
                height={t.height}
                displayWidth={150}
              />
            </div>
            <div className="border-t border-neutral-800 p-3">
              <div className="text-sm font-medium">{t.name}</div>
              <div className="mt-0.5 text-xs text-neutral-500">
                {t.platform} · {t.width}×{t.height} · {t.category}
              </div>
              <button
                onClick={() => useTemplate(t.id)}
                disabled={creating !== null}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-neutral-800 py-1.5 text-sm text-neutral-200 hover:bg-indigo-600 hover:text-white disabled:opacity-50"
              >
                {creating === t.id && <Loader2 size={13} className="animate-spin" />}
                Use template
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
