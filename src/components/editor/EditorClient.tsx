"use client";

import dynamic from "next/dynamic";
import type { ProjectRow } from "@/stores/editorStore";

// Konva touches window/canvas at import time, so this component skips SSR.
const EditorShell = dynamic(() => import("./EditorShell"), {
  ssr: false,
  loading: () => (
    <div className="editor-shell flex h-[100dvh] flex-col overflow-hidden bg-neutral-900" aria-label="Loading editor">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-neutral-800 bg-neutral-950 px-4">
        <div className="h-6 w-6 animate-pulse rounded bg-neutral-800" />
        <div className="h-4 w-44 animate-pulse rounded bg-neutral-800" />
        <div className="ml-auto h-8 w-24 animate-pulse rounded-lg bg-indigo-900/60" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-56 border-r border-neutral-800 bg-neutral-950 p-4 md:block">
          <div className="h-3 w-24 animate-pulse rounded bg-neutral-800" />
        </div>
        <div className="grid flex-1 place-items-center p-6">
          <div className="aspect-[4/5] h-[70%] max-h-[680px] animate-pulse rounded-sm bg-neutral-800" />
        </div>
        <div className="hidden w-64 border-l border-neutral-800 bg-neutral-950 p-4 lg:block">
          <div className="h-3 w-32 animate-pulse rounded bg-neutral-800" />
        </div>
      </div>
      <div className="h-24 shrink-0 border-t border-neutral-800 bg-neutral-950" />
    </div>
  ),
});

export type GuestControls = { save: () => void; busy: boolean };

export function EditorClient({ project, guest }: { project: ProjectRow; guest?: GuestControls }) {
  return <EditorShell project={project} guest={guest} />;
}
