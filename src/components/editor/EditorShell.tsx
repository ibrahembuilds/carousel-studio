"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useEditorStore, type ProjectRow } from "@/stores/editorStore";
import { CanvasStage } from "./CanvasStage";
import { LayersPanel } from "./LayersPanel";
import { PropertiesPanel } from "./PropertiesPanel";
import { Toolbar } from "./Toolbar";
import { SlideStrip } from "./SlideStrip";
import { ExportDialog } from "./ExportDialog";
import type { GuestControls } from "./EditorClient";
import { writeGuestDraft } from "@/lib/guestDraft";
import { isLocalWorkspace } from "@/lib/workspace/mode";

export default function EditorShell({ project, guest }: { project: ProjectRow; guest?: GuestControls }) {
  const load = useEditorStore((s) => s.load);
  const slides = useEditorStore((s) => s.slides);
  const title = useEditorStore((s) => s.title);
  const dirty = useEditorStore((s) => s.dirty);
  const projectId = useEditorStore((s) => s.projectId);
  const setSaveState = useEditorStore((s) => s.setSaveState);
  const markSaved = useEditorStore((s) => s.markSaved);
  const [showExport, setShowExport] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"layers" | "properties" | null>(null);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    load(project);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const browserDraft = Boolean(guest);
  useEffect(() => {
    if (!browserDraft) return;
    return useEditorStore.subscribe((next, previous) => {
      if (next.projectId !== project.id || !next.dirty || (next.slides === previous.slides && next.title === previous.title)) return;
      try {
        writeGuestDraft({ ...project, title: next.title, data: { ...project.data, slides: next.slides } });
        next.markSaved();
      } catch {
        next.setSaveState("error");
      }
    });
  }, [browserDraft, project]);

  // Serialize updates so an older save cannot finish after a newer one.
  useEffect(() => {
    if (browserDraft || !dirty || projectId !== project.id) return;
    const t = setTimeout(() => {
      saveQueue.current = saveQueue.current.then(async () => {
        const current = useEditorStore.getState();
        if (current.projectId !== projectId || current.slides !== slides || current.title !== title) return;
        setSaveState("saving");
        try {
          const supabase = createClient();
          const { data, error } = await supabase.from("projects").update({
            title, data: { ...project.data, slides }, updated_at: new Date().toISOString(),
          }).eq("id", projectId).select("id").maybeSingle();
          if (error || !data) throw new Error("The project could not be saved.");
          const now = useEditorStore.getState();
          if (now.projectId === projectId && now.slides === slides && now.title === title) markSaved();
        } catch {
          if (useEditorStore.getState().projectId === projectId) setSaveState("error");
        }
      });
    }, isLocalWorkspace(window.location.host) ? 450 : 1200);
    return () => clearTimeout(t);
  }, [slides, title, dirty, projectId, project.id, project.data, browserDraft, saveAttempt, setSaveState, markSaved]);

  useEffect(() => {
    if (!dirty || projectId !== project.id) return;
    function leaving(event: BeforeUnloadEvent) {
      if (useEditorStore.getState().dirty) event.preventDefault();
    }
    window.addEventListener("beforeunload", leaving);
    return () => window.removeEventListener("beforeunload", leaving);
  }, [dirty, project.id, projectId]);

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
    <div className="editor-shell flex h-[100dvh] flex-col overflow-hidden bg-neutral-900 text-neutral-100">
      <Toolbar onExport={() => setShowExport(true)} onRetrySave={() => setSaveAttempt((attempt) => attempt + 1)} guest={guest} />
      {project.data.visualNotice && <p role="status" className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">{project.data.visualNotice}</p>}
      <div className="editor-workspace relative flex min-h-0 flex-1">
        {mobilePanel && (
          <button
            type="button"
            aria-label="Close editor panel"
            className="editor-panel-scrim"
            onClick={() => setMobilePanel(null)}
          />
        )}
        <div className={`editor-layers-wrap ${mobilePanel === "layers" ? "is-open" : ""}`}>
          <button type="button" aria-label="Close layers panel" className="editor-panel-close" onClick={() => setMobilePanel(null)}><X size={16} /></button>
          <LayersPanel />
        </div>
        <CanvasStage />
        <div className={`editor-properties-wrap ${mobilePanel === "properties" ? "is-open" : ""}`}>
          <button type="button" aria-label="Close properties panel" className="editor-panel-close" onClick={() => setMobilePanel(null)}><X size={16} /></button>
          <PropertiesPanel allowAI={!browserDraft} />
        </div>
        <div className="editor-mobile-dock" aria-label="Editor panels">
          <button type="button" onClick={() => setMobilePanel((value) => value === "layers" ? null : "layers")}>Layers</button>
          <button type="button" onClick={() => setMobilePanel((value) => value === "properties" ? null : "properties")}>Properties</button>
        </div>
      </div>
      <SlideStrip />
      {showExport && <ExportDialog onClose={() => setShowExport(false)} />}
    </div>
  );
}
