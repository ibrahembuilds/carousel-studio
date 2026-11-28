"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { FONTS } from "@/lib/templates/schema";
import { uid, cn } from "@/lib/utils";
import { workspaceAssetUrl } from "@/lib/workspace/mode";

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
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    const { data, error } = await createClient()
      .from("brand_kits")
      .select("id, name, colors, fonts, logo_url, voice")
      .order("created_at");
    if (error) { setNotice(error.message); setLoaded(true); return; }
    const nextKits = (data as (Kit & { id: string })[]) ?? [];
    setKits(nextKits);
    if (!loaded && nextKits.length > 0) setKit(nextKits[0]);
    setLoaded(true);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    setBusy(true);
    setNotice("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return; }
    const row = { ...kit, user_id: user.id };
    const result = kit.id
      ? await supabase.from("brand_kits").update(row).eq("id", kit.id).select("id").single()
      : await supabase.from("brand_kits").insert(row).select("id").single();
    if (result.error) { setNotice(result.error.message); setBusy(false); return; }
    if (result.data) setKit({ ...kit, id: result.data.id });
    setNotice("Brand kit saved.");
    await refresh();
    setBusy(false);
  }

  async function remove(id: string) {
    if (!confirm("Delete this brand kit?")) return;
    const { error } = await createClient().from("brand_kits").delete().eq("id", id);
    if (error) { setNotice(error.message); return; }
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
    setKit((k) => ({ ...k, logo_url: workspaceAssetUrl(publicUrl) }));
  }

  return (
    <div className="studio-page">
      <h1 className="text-2xl font-semibold">Brand kit</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Your colors, fonts, logo, and voice, applied to every AI generation.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {kits.map((k) => (
          <div key={k.id} className="flex items-center">
            <button
              onClick={() => setKit(k)}
              className={cn(
                "brand-kit-tab rounded-l-lg border px-3.5 py-1.5 text-sm",
                kit.id === k.id
                  ? "border-indigo-500 bg-indigo-600/15 text-white"
                  : "border-neutral-700 text-neutral-300 hover:border-neutral-500"
              )}
            >
              {k.name}
            </button>
            <button
              onClick={() => remove(k.id)}
              aria-label={`Delete ${k.name} brand kit`}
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
          {notice && <p role="status" className="text-sm">{notice}</p>}
          <div>
            <span className={label}>Name</span>
            <input aria-label="Brand kit name" className={input} value={kit.name} onChange={(e) => setKit({ ...kit, name: e.target.value })} />
          </div>

          <div>
            <span className={label}>Colors</span>
            <div className="flex flex-wrap items-center gap-2">
              {kit.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input
                    aria-label={`Brand color ${i + 1}`}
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
                    aria-label={`Remove brand color ${i + 1}`}
                    onClick={() => setKit({ ...kit, colors: kit.colors.filter((_, j) => j !== i) })}
                    className="text-neutral-600 hover:text-red-400"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <button
                aria-label="Add brand color"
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
                aria-label="Heading font"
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
                aria-label="Body font"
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
                <img src={kit.logo_url} alt={`${kit.name} logo`} width={48} height={48} className="h-12 w-12 rounded-lg border border-neutral-700 object-contain" />
              )}
              <button
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-neutral-700 px-3.5 py-2 text-sm text-neutral-300 hover:border-neutral-500"
              >
                {kit.logo_url ? "Replace logo" : "Upload logo"}
              </button>
              <input
                aria-label="Upload brand logo"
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
              aria-label="Brand voice"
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
