"use client";

import { useEffect, useRef, useState } from "react";
import { AtSign, Check, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uid } from "@/lib/utils";
import { workspaceAssetUrl } from "@/lib/workspace/mode";

type SignatureValue = { name: string; handle: string; tagline: string; logoUrl: string };

const EMPTY: SignatureValue = { name: "", handle: "", tagline: "Follow for more tips", logoUrl: "" };

export function SignatureCard() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState<SignatureValue>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient().from("profiles").select("signature").maybeSingle().then(({ data, error: readError }) => {
      if (readError) return; // column may not exist yet; save surfaces the fix
      const sig = data?.signature as Partial<SignatureValue> | null;
      if (sig) setValue({ ...EMPTY, ...sig, logoUrl: sig.logoUrl ?? "" });
    });
  }, []);

  async function uploadLogo(file: File) {
    setUploading(true); setError(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setUploading(false); return; }
    const ext = file.name.split(".").pop() || "png";
    const path = `${user.id}/signature/${uid("sig")}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("brand-assets").upload(path, file);
    if (uploadError) setError(uploadError.message);
    else {
      const { data: { publicUrl } } = supabase.storage.from("brand-assets").getPublicUrl(path);
      setValue((v) => ({ ...v, logoUrl: workspaceAssetUrl(publicUrl) }));
    }
    setUploading(false);
  }

  async function save() {
    setBusy(true); setError(null); setSaved(false);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return; }
    const handle = value.handle.trim() ? (value.handle.trim().startsWith("@") ? value.handle.trim() : `@${value.handle.trim()}`) : "";
    const { error: writeError } = await supabase
      .from("profiles")
      .update({ signature: { ...value, handle } })
      .eq("id", user.id);
    if (writeError) {
      setError(
        writeError.message.includes("signature")
          ? "Your database is missing the signature column. Run supabase/migrations/0002_signature.sql in the Supabase SQL editor, then save again."
          : writeError.message
      );
    } else {
      setValue((v) => ({ ...v, handle }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setBusy(false);
  }

  return (
    <section className="settings-card settings-routing">
      <div className="settings-icon"><AtSign size={19} /></div>
      <div className="settings-copy">
        <h2>Signature</h2>
        <p>Your logo and social handle, placed on every AI carousel — small header on each slide plus a follow block on the closing slide.</p>
        {error && <p className="routing-error">{error}</p>}
        <div className="signature-grid">
          <label>
            <strong>Display name</strong>
            <input value={value.name} placeholder="e.g. Richard Sanchez" onChange={(e) => setValue((v) => ({ ...v, name: e.target.value }))} />
          </label>
          <label>
            <strong>Social handle</strong>
            <input value={value.handle} placeholder="@yourhandle" onChange={(e) => setValue((v) => ({ ...v, handle: e.target.value }))} />
          </label>
          <label>
            <strong>Closing line</strong>
            <input value={value.tagline} placeholder="Follow for more tips" onChange={(e) => setValue((v) => ({ ...v, tagline: e.target.value }))} />
          </label>
          <div className="signature-logo-row">
            <strong>Logo / photo</strong>
            <div>
              {value.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={value.logoUrl} alt="Signature logo" />
              ) : (
                <span className="signature-logo-empty"><AtSign size={15} /></span>
              )}
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? "Uploading..." : value.logoUrl ? "Replace" : "Upload"}
              </button>
              {value.logoUrl && (
                <button type="button" onClick={() => setValue((v) => ({ ...v, logoUrl: "" }))}>Remove</button>
              )}
              <input
                aria-label="Upload signature logo"
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ""; }}
              />
            </div>
          </div>
        </div>
        <button className="signature-save" onClick={save} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : null}
          {saved ? "Saved" : "Save signature"}
        </button>
      </div>
    </section>
  );
}
