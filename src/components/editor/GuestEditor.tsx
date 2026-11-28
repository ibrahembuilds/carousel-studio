"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EditorClient } from "./EditorClient";
import { createGuestDraft, createGuestExample, readGuestDraft, writeGuestDraft } from "@/lib/guestDraft";
import { createClient } from "@/lib/supabase/client";
import { useEditorStore, type ProjectRow } from "@/stores/editorStore";
import { readImportFragment } from "@/lib/templates/import";

export function GuestEditor({ draftId, templateId, resume }: { draftId?: string; templateId?: string; resume: boolean }) {
  const [project, setProject] = useState<ProjectRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  const resumed = useRef(false);

  useEffect(() => {
    try {
      const imported = !draftId && readImportFragment(location.hash);
      let draft = imported || (draftId || !templateId ? readGuestDraft(draftId) : createGuestExample(templateId));
      if (!draft && draftId) {
        setError("This draft is stored in the browser where you created it.");
        return;
      }
      if (!draft) {
        draft = createGuestDraft();
      }
      if (!draftId) writeGuestDraft(draft);
      setProject(draft);
      if (!draftId) history.replaceState(history.state, "", `/try?draft=${draft.id}`);
    } catch {
      setError(location.hash.startsWith("#carousel=") ? "This carousel link could not be opened. Ask the assistant for a fresh link."
        : "The editor needs browser storage to keep your draft on this device.");
    }
  }, [draftId, templateId]);

  const save = useCallback(async () => {
    if (!project || saving.current) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const current = useEditorStore.getState();
      const draft = current.projectId === project.id ? { ...project, title: current.title, data: { ...project.data, slides: current.slides } } : project;
      writeGuestDraft(draft);
      const pendingKey = `carousel-studio:save:${draft.id}`;
      const copyId = localStorage.getItem(pendingKey) || crypto.randomUUID();
      localStorage.setItem(pendingKey, copyId);
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) {
        const next = `/try?draft=${draft.id}&resume=1`;
        location.assign(`/signup?${new URLSearchParams({ next })}`);
        return;
      }
      const { error: insertError } = await client.from("projects").insert({
        ...draft, id: copyId, user_id: user.id,
      });
      if (insertError) {
        if (insertError.code !== "23505") throw insertError;
        const { data } = await client.from("projects").select("id").eq("id", copyId).maybeSingle();
        if (!data) { localStorage.removeItem(pendingKey); throw new Error("Please try saving this copy again."); }
      }
      localStorage.removeItem(pendingKey);
      location.assign(`/editor/${copyId}`);
    } catch (err) {
      setError(err && typeof err === "object" && "message" in err ? String(err.message) : "Could not save to your workspace. Your local draft is still here.");
      saving.current = false;
      setBusy(false);
    }
  }, [project]);

  useEffect(() => {
    if (!resume || !project || resumed.current) return;
    resumed.current = true;
    if (localStorage.getItem(`carousel-studio:save:${project.id}`)) void save();
  }, [project, resume, save]);

  if (!project) return <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
    <p role="status">{error || "Opening your editor…"}</p>
    {error && <Link className="underline" href="/">Back to Carousel Studio</Link>}
  </main>;
  return <>
    {error && <div role="alert" className="fixed inset-x-4 top-16 z-50 mx-auto w-fit rounded-lg bg-red-950 px-4 py-3 text-sm text-white">{error}</div>}
    <EditorClient project={project} guest={{ save, busy }} />
  </>;
}
