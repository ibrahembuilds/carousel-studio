"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarClock, ChevronLeft, ChevronRight, Loader2, PenLine, Trash2 } from "lucide-react";
import { SocialPublisher } from "@/components/SocialPublisher";
import { SlidePreview } from "@/components/SlidePreview";
import { createClient } from "@/lib/supabase/client";
import { getPlatform, PLATFORMS } from "@/lib/templates/platforms";
import { publishingDraftKey } from "@/lib/socialCopy";
import { projectDataSchema } from "@/lib/templates/schema";
import type { ProjectRow } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

type Project = Pick<ProjectRow, "id" | "title" | "platform">;
type Scheduled = {
  id: string;
  project_id: string | null;
  platforms: string[];
  caption: string | null;
  scheduled_at: string;
  status: string;
};

const input =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const linkedinMessages: Record<string, string> = {
  connected: "LinkedIn connected. Review your carousel and caption before publishing.",
  cancelled: "LinkedIn connection cancelled.",
  expired: "The LinkedIn connection request expired. Connect again.",
  failed: "LinkedIn could not connect. Check the app’s LinkedIn authorization settings.",
  unavailable: "Direct LinkedIn publishing is unavailable. You can download a PDF and post it on LinkedIn.",
};

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PublishPage() {
  const params = useSearchParams();
  const requestedProject = params.get("project") ?? "";
  const linkedinStatus = params.get("linkedin");
  const carryCaption = params.has("caption") || Boolean(linkedinStatus);
  const [projects, setProjects] = useState<Project[]>([]);
  const [posts, setPosts] = useState<Scheduled[]>([]);
  const [projectId, setProjectId] = useState(requestedProject);
  const [project, setProject] = useState<ProjectRow | null>(null);
  const [destination, setDestination] = useState("instagram");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(Boolean(requestedProject));
  const [error, setError] = useState("");
  const [calendarStatus, setCalendarStatus] = useState("");
  const [carryForward, setCarryForward] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  async function refresh() {
    const supabase = createClient();
    const [{ data: p, error: projectError }, { data: s, error: scheduleError }] = await Promise.all([
      supabase.from("projects").select("id, title, platform").order("updated_at", { ascending: false }),
      supabase.from("scheduled_posts").select("*").order("scheduled_at"),
    ]);
    if (projectError || scheduleError) setError("Some publishing data could not be loaded. Refresh the page to try again.");
    setProjects(p ?? []);
    setPosts((s as Scheduled[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (carryCaption && !requestedProject) {
      try {
        const draft = sessionStorage.getItem(publishingDraftKey(""));
        if (draft !== null) { setCaption(draft); setCarryForward(draft); }
      } catch { /* Browser storage is optional. */ }
    }
  }, [carryCaption, requestedProject]);

  useEffect(() => {
    let active = true;
    if (!projectId) {
      setProject(null);
      setOpening(false);
      return;
    }
    setOpening(true);
    setProject(null);
    void createClient().from("projects").select("id, title, platform, width, height, data").eq("id", projectId).maybeSingle()
      .then(({ data, error: loadError }) => {
        if (!active) return;
        setOpening(false);
        const content = projectDataSchema.safeParse(data?.data);
        if (loadError || !data || !content.success) { setError("Could not open this carousel."); return; }
        setProject({ ...data, data: content.data });
        setDestination(linkedinStatus && projectId === requestedProject ? "linkedin" : getPlatform(data.platform).id);
        setPlatforms([getPlatform(data.platform).id]);
        let transferred = carryForward;
        if (carryCaption && projectId === requestedProject) {
          try { transferred = sessionStorage.getItem(publishingDraftKey(projectId)); } catch { /* Browser storage is optional. */ }
        }
        setCaption(transferred ?? content.data.caption ?? "");
      });
    return () => { active = false; };
  }, [projectId, requestedProject, linkedinStatus, carryCaption, carryForward]);

  async function schedule() {
    const selectedDate = new Date(when);
    if (!projectId || !platforms.length || Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
      setError("Select a carousel, a platform, and a future date.");
      return;
    }
    setBusy(true);
    setError("");
    setCalendarStatus("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in to add a calendar entry.");
      const { error: saveError } = await supabase.from("scheduled_posts").insert({
        user_id: user.id, project_id: projectId, platforms, caption, scheduled_at: selectedDate.toISOString(),
      });
      if (saveError) throw new Error(saveError.message);
      setWhen("");
      setMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
      await refresh();
      setCalendarStatus("Post plan added to the calendar.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not add this post plan.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError("");
    const { error: removeError } = await createClient().from("scheduled_posts").delete().eq("id", id);
    if (removeError) { setError("Could not remove this calendar entry."); return; }
    await refresh();
    setCalendarStatus("Calendar entry removed.");
  }

  const postsByDay = useMemo(() => {
    const map = new Map<string, Scheduled[]>();
    for (const post of posts) {
      const key = dayKey(new Date(post.scheduled_at));
      map.set(key, [...(map.get(key) ?? []), post]);
    }
    return map;
  }, [posts]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const leading = (first.getDay() + 6) % 7; // Monday-first
    const out: (Date | null)[] = Array(leading).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push(new Date(month.getFullYear(), month.getMonth(), d));
    }
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [month]);

  const todayKey = dayKey(new Date());
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const projectTitle = (id: string | null) =>
    projects.find((p) => p.id === id)?.title ?? "Untitled";

  return (
    <div className="studio-page studio-page-wide">
      <h1 className="text-2xl font-semibold">Publishing</h1>
      <p className="mt-1 text-sm text-neutral-400">Share a finished carousel or add it to your content calendar.</p>
      {linkedinStatus && linkedinMessages[linkedinStatus] && <p role="status" className="mt-3 text-sm">{linkedinMessages[linkedinStatus]}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
      <section className="mt-6 space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5 sm:p-6" aria-labelledby="publish-now-title">
        <h2 id="publish-now-title" className="font-semibold">Publish a carousel</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">Carousel
            <select aria-label="Carousel" className={input} value={projectId} disabled={loading || locked || busy} onChange={(event) => {
              setProjectId(event.target.value); setError("");
            }}><option value="">{loading ? "Loading carousels…" : "Select a carousel"}</option>
              {projects.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-sm">Destination
            <select aria-label="Destination" className={input} value={destination} disabled={opening || locked} onChange={(event) => setDestination(event.target.value)}>
              {PLATFORMS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
        {!loading && !projects.length && <p className="text-sm">Create a carousel to start publishing. <Link href="/templates" className="underline">Browse templates</Link></p>}
        {project?.data.slides[0] && <div className="flex items-center gap-3">
          <div className="shrink-0 overflow-hidden rounded-md" aria-hidden="true">
            <SlidePreview slide={project.data.slides[0]} width={project.width} height={project.height} displayWidth={48} />
          </div>
          <div><p className="text-sm font-medium">{project.title}</p><p className="text-xs text-neutral-400">{project.data.slides.length} slides</p>
            <Link className="text-xs underline" href={`/editor/${project.id}`}>Edit slides</Link></div>
        </div>}
        <label className="block space-y-1 text-sm">Caption
          <textarea aria-label="Caption" className={input} rows={6} maxLength={6000} value={caption} disabled={locked || opening} placeholder="Write a caption for this post"
            onChange={(event) => { setCaption(event.target.value); }} />
        </label>
        <Link className="inline-flex items-center gap-2 text-sm font-medium underline" href={projectId ? `/copywriter?project=${projectId}` : "/copywriter"}><PenLine size={15} /> Write a caption</Link>
        {opening && <p role="status" className="text-sm text-neutral-400">Opening carousel…</p>}
        {project && <SocialPublisher key={`${project.id}:${destination}`} project={project} platform={destination} caption={caption} setLocked={setLocked} />}
      </section>

      {/* Calendar */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="font-semibold">Content calendar · {monthLabel}</h2>
          <div className="flex items-center gap-1">
            <button
              aria-label="Previous month"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              aria-label="Go to current month"
              onClick={() => {
                const now = new Date();
                setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="rounded-md px-2.5 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              Today
            </button>
            <button
              aria-label="Next month"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid min-w-[630px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-neutral-800 bg-neutral-800">
          {WEEKDAYS.map((d) => (
            <div key={d} className="bg-neutral-900 px-2 py-1.5 text-center text-xs font-medium text-neutral-500">
              {d}
            </div>
          ))}
          {cells.map((date, i) => {
            const key = date ? dayKey(date) : `empty-${i}`;
            const dayPosts = date ? (postsByDay.get(key) ?? []) : [];
            return (
              <div
                key={key}
                className={cn(
                  "min-h-24 bg-neutral-950 p-1.5",
                  !date && "bg-neutral-950/50"
                )}
              >
                {date && (
                  <>
                    <div
                      className={cn(
                        "mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-xs",
                        key === todayKey ? "bg-indigo-600 font-semibold text-white" : "text-neutral-500"
                      )}
                    >
                      {date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {dayPosts.map((post) => (
                        <div
                          key={post.id}
                          className="group flex items-start justify-between gap-1 rounded-md bg-indigo-600/15 px-1.5 py-1 text-[11px] leading-tight text-indigo-200"
                          title={`${projectTitle(post.project_id)} / ${new Date(post.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} / ${post.platforms.join(", ")}`}
                        >
                          <span className="line-clamp-2">
                            {new Date(post.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{" "}
                            {projectTitle(post.project_id)}
                          </span>
                          <button
                            onClick={() => remove(post.id)}
                            aria-label={`Remove ${projectTitle(post.project_id)} from calendar`}
                            className="shrink-0 text-indigo-300 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
                            title="Remove"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule form */}
      <div className="mt-6 space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6">
        <h2 className="font-semibold">Plan a post</h2>
        <p className="text-sm text-neutral-400">Save a planned date for the carousel selected above. Publish it when you’re ready.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="publish-when" className="mb-1.5 block text-sm font-medium">When</label>
            <input id="publish-when" type="datetime-local" className={input} value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Platforms</label>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                aria-pressed={platforms.includes(p.id)}
                onClick={() =>
                  setPlatforms((cur) =>
                    cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]
                  )
                }
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm",
                  platforms.includes(p.id)
                    ? "border-indigo-500 bg-indigo-600/15 text-white"
                    : "border-neutral-700 text-neutral-400 hover:border-neutral-500"
                )}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={schedule}
          disabled={busy || locked || !project || platforms.length === 0 || !when}
          className="flex items-center gap-2 rounded-lg bg-[var(--studio-blue)] px-5 py-2.5 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)] disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={14} />}
          Add to calendar
        </button>
        {calendarStatus && <p role="status" className="text-sm text-emerald-500">{calendarStatus}</p>}
      </div>
    </div>
  );
}
