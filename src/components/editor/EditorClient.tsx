"use client";

import dynamic from "next/dynamic";
import type { ProjectRow } from "@/stores/editorStore";

// Konva touches window/canvas at import time — must skip SSR.
const EditorShell = dynamic(() => import("./EditorShell"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center bg-neutral-900 text-neutral-400">
      Loading editor…
    </div>
  ),
});

export function EditorClient({ project }: { project: ProjectRow }) {
  return <EditorShell project={project} />;
}
