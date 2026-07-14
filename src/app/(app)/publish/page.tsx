"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS } from "@/lib/templates/platforms";
import { cn } from "@/lib/utils";

type Project = { id: string; title: string };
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

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PublishPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [posts, setPosts] = useState<Scheduled[]>([]);
  const [projectId, setProjectId] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  async function refresh() {
    const supabase = createClient();
    const [{ data: p }, { data: s }] = await Promise.all([
      supabase.from("projects").select("id, title").order("updated_at", { ascending: false }),
      supabase.from("scheduled_posts").select("*").order("scheduled_at"),
    ]);
    setProjects(p ?? []);
    setPosts((s as Scheduled[]) ?? []);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function schedule() {
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("scheduled_posts").insert({
      user_id: user.id,
      project_id: projectId || null,
      platforms,
      caption,
      scheduled_at: new Date(when).toISOString(),
    });
    setCaption("");
    setWhen("");
    setPlatforms([]);
    await refresh();
    setBusy(false);
  }

  async function remove(id: string) {
    await createClient().from("scheduled_posts").delete().eq("id", id);
    await refresh();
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
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="text-2xl font-semibold">Content calendar</h1>
      <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        Direct auto-publishing to social platforms is <strong>coming soon</strong> — for
        now this is your planning calendar; export the carousel and post manually.
      </div>

      {/* Calendar */}
      <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="font-semibold">{monthLabel}</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
              className="rounded-md px-2.5 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              Today
            </button>
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-neutral-800 bg-neutral-800">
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
                          title={`${projectTitle(post.project_id)} — ${new Date(post.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — ${post.platforms.join(", ")}`}
                        >
                          <span className="line-clamp-2">
                            {new Date(post.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{" "}
                            {projectTitle(post.project_id)}
                          </span>
                          <button
                            onClick={() => remove(post.id)}
                            className="hidden shrink-0 text-indigo-300 hover:text-red-400 group-hover:block"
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
        <h2 className="font-semibold">Schedule a post</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Carousel</label>
            <select className={input} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Select a carousel…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">When</label>
            <input type="datetime-local" className={input} value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Platforms</label>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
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
        <div>
          <label className="mb-1.5 block text-sm font-medium">Caption</label>
          <textarea
            className={cn(input, "h-20 resize-none")}
            placeholder="Tip: generate one in the Copywriter and paste it here"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>
        <button
          onClick={schedule}
          disabled={busy || !projectId || platforms.length === 0 || !when}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={14} />}
          Add to calendar
        </button>
      </div>
    </div>
  );
}
