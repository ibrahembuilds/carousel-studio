"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, MoreHorizontal, Trash2 } from "lucide-react";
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

export function ProjectsGrid({ projects, limit }: { projects: Project[]; limit?: number }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function remove(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    const { error: failure } = await createClient().from("projects").delete().eq("id", id);
    if (failure) { setError(failure.message); return; }
    setError("");
    router.refresh();
  }

  if (projects.length === 0) {
    return (
      <div className="project-empty">
        <p className="text-neutral-400">No carousels yet.</p>
        <p className="mt-1 text-sm text-neutral-600">
          Create your first one with <Link href="/new" className="text-indigo-400 hover:underline">AI</Link> or
          start from a <Link href="/templates" className="text-indigo-400 hover:underline">template</Link>.
        </p>
      </div>
    );
  }

  return (
    <>
    {error && <p className="mb-3 text-sm text-red-500" role="alert">{error}</p>}
    <div className="projects-grid">
      {projects.slice(0, limit).map((p) => {
        const cover = p.data?.slides?.[0];
        return (
          <article key={p.id} className="project-card">
            <Link href={`/editor/${p.id}`} className="project-preview">
              <div>
                {cover ? (
                  <SlidePreview slide={cover} width={p.width} height={p.height} displayWidth={230} />
                ) : (
                  <span className="text-xs text-neutral-600">Empty</span>
                )}
              </div>
            </Link>
            <div className="project-meta">
              <Link href={`/editor/${p.id}`} className="min-w-0">
                <strong>{p.title}</strong>
                <span>{p.platform} · {p.data?.slides?.length ?? 0} slides</span>
                <span>Edited {new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(p.updated_at))}</span>
              </Link>
              <div className="project-actions">
                <Link href={`/editor/${p.id}`} aria-label={`Open ${p.title}`}><ArrowUpRight size={15} /></Link>
                <button onClick={() => remove(p.id, p.title)} aria-label={`Delete ${p.title}`} title="Delete"><Trash2 size={14} /><MoreHorizontal size={15} /></button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
    </>
  );
}
