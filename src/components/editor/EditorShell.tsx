"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useEditorStore, type ProjectRow } from "@/stores/editorStore";
import { CanvasStage } from "./CanvasStage";
import { LayersPanel } from "./LayersPanel";
import { PropertiesPanel } from "./PropertiesPanel";
import { Toolbar } from "./Toolbar";
import { SlideStrip } from "./SlideStrip";
import { ExportDialog } from "./ExportDialog";

export default function EditorShell({ project }: { project: ProjectRow }) {
  const load = useEditorStore((s) => s.load);
  const slides = useEditorStore((s) => s.slides);
  const title = useEditorStore((s) => s.title);
  const dirty = useEditorStore((s) => s.dirty);
  const projectId = useEditorStore((s) => s.projectId);
  const setSaveState = useEditorStore((s) => s.setSaveState);
  const markSaved = useEditorStore((s) => s.markSaved);
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    load(project);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // debounced autosave
  useEffect(() => {
    if (!dirty || !projectId) return;
    const t = setTimeout(async () => {
      setSaveState("saving");
      const supabase = createClient();
      const { error } = await supabase
        .from("projects")
        .update({
          title,
          data: { slides },
          updated_at: new Date().toISOString(),
        })
        .eq("id", projectId);
      if (error) {
        setSaveState("error");
        return;
      }
      // only clear "dirty" if nothing changed while the request was in flight
      const now = useEditorStore.getState();
      if (now.slides === slides && now.title === title) markSaved();
      else setSaveState("saved");
    }, 1200);
    return () => clearTimeout(t);
  }, [slides, title, dirty, projectId, setSaveState, markSaved]);

  // keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }
      const s = useEditorStore.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        s.undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")
      ) {
        e.preventDefault();
        s.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (s.selectedId) s.duplicateLayer(s.selectedId);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (s.selectedId) {
          e.preventDefault();
          s.removeLayer(s.selectedId);
        }
      } else if (e.key === "Escape") {
        s.select(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-neutral-900 text-neutral-100">
      <Toolbar onExport={() => setShowExport(true)} />
      <div className="flex min-h-0 flex-1">
        <LayersPanel />
        <CanvasStage />
        <PropertiesPanel />
      </div>
      <SlideStrip />
      {showExport && <ExportDialog onClose={() => setShowExport(false)} />}
    </div>
  );
}
