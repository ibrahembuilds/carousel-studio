"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ProjectData } from "@/lib/templates/schema";
import { SlidePreview } from "./SlidePreview";

type Project = {
  id: string;
  title: string;
  platform: string;
  width: number;
  height: number;
  data: ProjectData;
  updated_at: string;
};

export function ProjectsGrid({ projects }: { projects: Project[] }) {
  const router = useRouter();

  async function remove(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await createClient().from("projects").delete().eq("id", id);
    router.refresh();
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-800 py-20 text-center">
        <p className="text-neutral-400">No carousels yet.</p>
        <p className="mt-1 text-sm text-neutral-600">
          Create your first one with <Link href="/new" className="text-indigo-400 hover:underline">AI</Link> or
          start from a <Link href="/templates" className="text-indigo-400 hover:underline">template</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {projects.map((p) => {
        const cover = p.data?.slides?.[0];
        return (
          <div
            key={p.id}
            className="group overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900/60 transition hover:border-neutral-600"
          >
            <Link href={`/editor/${p.id}`} className="block">
              <div className="flex h-44 items-center justify-center overflow-hidden bg-neutral-900">
                {cover ? (
                  <SlidePreview slide={cover} width={p.width} height={p.height} displayWidth={140} />
                ) : (
                  <span className="text-xs text-neutral-600">Empty</span>
                )}
              </div>
            </Link>
            <div className="flex items-center justify-between gap-2 border-t border-neutral-800 px-3 py-2.5">
              <Link href={`/editor/${p.id}`} className="min-w-0">
                <div className="truncate text-sm font-medium text-neutral-100">{p.title}</div>
                <div className="text-xs text-neutral-500">
                  {p.platform} · {p.data?.slides?.length ?? 0} slides
                </div>
              </Link>
              <button
                onClick={() => remove(p.id, p.title)}
                className="hidden shrink-0 text-neutral-500 hover:text-red-400 group-hover:block"
                title="Delete"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
