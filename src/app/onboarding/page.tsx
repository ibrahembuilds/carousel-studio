"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, FilePlus2, LayoutTemplate, Loader2, PenLine, Route, Sparkles, SwatchBook } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const input =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // quick brand kit
  const [brandName, setBrandName] = useState("My brand");
  const [colors, setColors] = useState(["#6366f1", "#0f172a", "#f8fafc"]);
  const [voice, setVoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [brandSaved, setBrandSaved] = useState(false);

  function finish(path: string) {
    localStorage.setItem("carousel-onboarding-complete", "true");
    document.cookie = "carousel_onboarded=true; path=/; max-age=31536000; samesite=lax";
    router.push(path);
  }

  async function saveBrand() {
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("brand_kits").insert({
        user_id: user.id,
        name: brandName,
        colors,
        voice: voice || null,
      });
      setBrandSaved(true);
    }
    setBusy(false);
    setStep(3);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-10 text-neutral-100">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2 text-lg font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-xl" />
          Carousel Studio
        </div>

        <div className="mb-6 flex justify-center gap-1.5">
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 w-10 rounded-full",
                step >= i ? "bg-indigo-500" : "bg-neutral-800"
              )}
            />
          ))}
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6">
          {step === 1 && (
            <div className="text-center">
              <h1 className="text-2xl font-semibold">Welcome 👋</h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-neutral-400">
                In the next 60 seconds you&apos;ll set up your brand, and then the AI
                will write and design your first carousel. Every slide stays fully editable.
              </p>
              <div className="mt-6 space-y-3 text-left text-sm">
                {[
                  { icon: SwatchBook, text: "Add your brand colors & voice (used in every design)" },
                  { icon: PenLine, text: "AI writes slides, captions & hashtags with proven frameworks" },
                  { icon: Route, text: "A complete first draft with editable icons and visuals" },
                ].map((f) => (
                  <div key={f.text} className="flex items-center gap-3 rounded-xl border border-neutral-800 p-3">
                    <f.icon size={17} className="shrink-0 text-indigo-400" />
                    <span className="text-neutral-300">{f.text}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setStep(2)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Set up my brand <ArrowRight size={15} />
              </button>
              <button
                onClick={() => finish("/dashboard")}
                className="mt-2 w-full py-2 text-sm text-neutral-500 hover:text-neutral-300"
              >
                Skip for now
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-semibold">Your brand</h2>
              <p className="mt-1 text-sm text-neutral-500">
                You can change all of this later in Brand kit.
              </p>
              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Brand name</label>
                  <input className={input} value={brandName} onChange={(e) => setBrandName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Colors</label>
                  <div className="flex gap-2">
                    {colors.map((c, i) => (
                      <input
                        key={i}
                        type="color"
                        value={c}
                        onChange={(e) => {
                          const next = [...colors];
                          next[i] = e.target.value;
                          setColors(next);
                        }}
                        className="h-10 w-14 cursor-pointer rounded-lg border border-neutral-700 bg-transparent"
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">The first color becomes your accent.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Brand voice (optional)</label>
                  <textarea
                    className={cn(input, "h-20 resize-none")}
                    placeholder="e.g. Friendly expert. Short sentences. Speaks to freelancers. No hype."
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                  />
                </div>
              </div>
              <button
                onClick={saveBrand}
                disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {busy && <Loader2 size={15} className="animate-spin" />}
                Save & continue <ArrowRight size={15} />
              </button>
              <button
                onClick={() => setStep(3)}
                className="mt-2 w-full py-2 text-sm text-neutral-500 hover:text-neutral-300"
              >
                Skip this step
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15">
                <Check size={22} className="text-emerald-400" />
              </div>
              <h2 className="mt-4 text-xl font-semibold">
                {brandSaved ? "Brand saved. You're ready!" : "You're ready!"}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-400">
                Let&apos;s make your first carousel. Pick a platform and a template, tell
                the AI your topic, and edit anything you like.
              </p>
              <div className="mt-6 grid gap-2 text-left">
                <button onClick={() => finish("/new")} className="onboarding-path primary"><Sparkles size={18} /><span><strong>Create with AI</strong><small>Turn one idea into a complete carousel</small></span><ArrowRight size={15} /></button>
                <button onClick={() => finish("/templates")} className="onboarding-path"><LayoutTemplate size={18} /><span><strong>Choose a template</strong><small>Start from a designed visual direction</small></span><ArrowRight size={15} /></button>
                <button onClick={() => finish("/templates?start=blank")} className="onboarding-path"><FilePlus2 size={18} /><span><strong>Start from scratch</strong><small>Open a clean, editable canvas</small></span><ArrowRight size={15} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
