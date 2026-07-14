"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { FONTS } from "@/lib/templates/schema";
import { uid, cn } from "@/lib/utils";

type Kit = {
  id?: string;
  name: string;
  colors: string[];
  fonts: { heading: string; body: string };
  logo_url: string | null;
  voice: string | null;
};

const EMPTY: Kit = {
  name: "My brand",
  colors: ["#6366f1", "#0f172a", "#f8fafc"],
  fonts: { heading: "Inter", body: "Inter" },
  logo_url: null,
  voice: "",
};

const input =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";
const label = "mb-1.5 block text-sm font-medium";

export default function BrandPage() {
  const [kits, setKits] = useState<(Kit & { id: string })[]>([]);
  const [kit, setKit] = useState<Kit>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    const { data } = await createClient()
      .from("brand_kits")
      .select("id, name, colors, fonts, logo_url, voice")
      .order("created_at");
    setKits((data as (Kit & { id: string })[]) ?? []);
    setLoaded(true);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const row = { ...kit, user_id: user.id };
    if (kit.id) {
      await supabase.from("brand_kits").update(row).eq("id", kit.id);
    } else {
      const { data } = await supabase.from("brand_kits").insert(row).select("id").single();
      if (data) setKit({ ...kit, id: data.id });
    }
    await refresh();
    setBusy(false);
  }

  async function remove(id: string) {
    if (!confirm("Delete this brand kit?")) return;
    await createClient().from("brand_kits").delete().eq("id", id);
    if (kit.id === id) setKit(EMPTY);
    await refresh();
  }

  async function uploadLogo(file: File) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const ext = file.name.split(".").pop() || "png";
    const path = `${user.id}/logos/${uid("logo")}.${ext}`;
    const { error } = await supabase.storage.from("brand-assets").upload(path, file);
    if (error) return alert(error.message);
    const {
      data: { publicUrl },
    } = supabase.storage.from("brand-assets").getPublicUrl(path);
    setKit((k) => ({ ...k, logo_url: publicUrl }));
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Brand kit</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Your colors, fonts, logo, and voice — applied to every AI generation.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {kits.map((k) => (
          <div key={k.id} className="flex items-center">
            <button
              onClick={() => setKit(k)}
              className={cn(
                "rounded-l-lg border px-3.5 py-1.5 text-sm",
                kit.id === k.id
                  ? "border-indigo-500 bg-indigo-600/15 text-white"
                  : "border-neutral-700 text-neutral-300 hover:border-neutral-500"
              )}
            >
              {k.name}
            </button>
            <button
              onClick={() => remove(k.id)}
              className="rounded-r-lg border border-l-0 border-neutral-700 px-2 py-[7px] text-neutral-500 hover:text-red-400"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        <button
          onClick={() => setKit(EMPTY)}
          className="flex items-center gap-1 rounded-lg border border-dashed border-neutral-700 px-3.5 py-1.5 text-sm text-neutral-400 hover:border-neutral-500"
        >
          <Plus size={13} /> New kit
        </button>
      </div>

      {loaded && (
        <div className="mt-6 space-y-5 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6">
          <div>
            <span className={label}>Name</span>
            <input className={input} value={kit.name} onChange={(e) => setKit({ ...kit, name: e.target.value })} />
          </div>

          <div>
            <span className={label}>Colors</span>
            <div className="flex flex-wrap items-center gap-2">
              {kit.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input
                    type="color"
                    value={c}
                    onChange={(e) => {
                      const colors = [...kit.colors];
                      colors[i] = e.target.value;
                      setKit({ ...kit, colors });
                    }}
                    className="h-9 w-12 cursor-pointer rounded border border-neutral-700 bg-transparent"
                  />
                  <button
                    onClick={() => setKit({ ...kit, colors: kit.colors.filter((_, j) => j !== i) })}
                    className="text-neutral-600 hover:text-red-400"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <button
                onClick={() => setKit({ ...kit, colors: [...kit.colors, "#888888"] })}
                className="flex h-9 w-9 items-center justify-center rounded border border-dashed border-neutral-700 text-neutral-500 hover:border-neutral-500"
              >
                <Plus size={14} />
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-500">The first color is used as your accent.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <span className={label}>Heading font</span>
              <select
                className={input}
                value={kit.fonts.heading}
                onChange={(e) => setKit({ ...kit, fonts: { ...kit.fonts, heading: e.target.value } })}
              >
                {FONTS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <span className={label}>Body font</span>
              <select
                className={input}
                value={kit.fonts.body}
                onChange={(e) => setKit({ ...kit, fonts: { ...kit.fonts, body: e.target.value } })}
              >
                {FONTS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className={label}>Logo</span>
            <div className="flex items-center gap-3">
              {kit.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={kit.logo_url} alt="logo" className="h-12 w-12 rounded-lg border border-neutral-700 object-contain" />
              )}
              <button
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-neutral-700 px-3.5 py-2 text-sm text-neutral-300 hover:border-neutral-500"
              >
                {kit.logo_url ? "Replace logo" : "Upload logo"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadLogo(f);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          <div>
            <span className={label}>Brand voice</span>
            <textarea
              className={cn(input, "h-24 resize-none")}
              placeholder="e.g. Confident but friendly. Short sentences. No jargon. Speaks to solo founders."
              value={kit.voice ?? ""}
              onChange={(e) => setKit({ ...kit, voice: e.target.value })}
            />
            <p className="mt-1 text-xs text-neutral-500">Injected into every AI writing prompt.</p>
          </div>

          <button
            onClick={save}
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            {kit.id ? "Save changes" : "Create brand kit"}
          </button>
        </div>
      )}
    </div>
  );
}
