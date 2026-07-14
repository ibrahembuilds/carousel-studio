import Link from "next/link";
import {
  Layers,
  PenLine,
  Route,
  Send,
  Sparkles,
  SwatchBook,
} from "lucide-react";

const FEATURES = [
  {
    icon: PenLine,
    title: "AI Writer with real frameworks",
    text: "Hook → Problem → Solution → CTA, AIDA, PAS, BAB. Copy engineered for saves and shares, not random slides.",
  },
  {
    icon: Route,
    title: "Every model, one key",
    text: "Powered by OpenRouter: Claude, GPT, Gemini, and image models like Nano Banana. Auto-routed per task, override anytime.",
  },
  {
    icon: Layers,
    title: "Fully editable canvas",
    text: "Everything the AI makes is yours to change — drag, resize, layers, fonts, colors, undo/redo. No locked designs.",
  },
  {
    icon: SwatchBook,
    title: "Brand kit memory",
    text: "Your colors, fonts, logo, and voice are applied to every generation automatically.",
  },
  {
    icon: Sparkles,
    title: "AI editing on any layer",
    text: "Select text and make it shorter, punchier, or translated. Select an image and regenerate it in place.",
  },
  {
    icon: Send,
    title: "Export anywhere",
    text: "PNG, JPG, PDF, editable PPTX, or a zip of every slide — rendered at up to 3x resolution.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-lg font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-8 w-8 rounded-lg" />
          Carousel Studio
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm text-neutral-300 hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Get started free
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-4xl px-6 pb-20 pt-24 text-center">
        <p className="mb-5 inline-block rounded-full border border-indigo-500/40 bg-indigo-500/10 px-4 py-1 text-sm text-indigo-300">
          Free & open — no pricing tiers, bring your OpenRouter key
        </p>
        <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-6xl">
          Create viral, editable social media carousels{" "}
          <span className="text-indigo-400">in minutes</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-400">
          The AI creative studio that writes, designs, and exports
          carousels for Instagram, LinkedIn, X, and TikTok — using any AI model,
          routed automatically for the job.
        </p>
        <div className="mt-9 flex justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-500"
          >
            Start creating →
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-neutral-700 px-6 py-3 font-medium text-neutral-200 hover:border-neutral-500"
          >
            Sign in
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 md:grid-cols-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6"
          >
            <f.icon size={22} className="mb-3 text-indigo-400" />
            <h3 className="mb-1.5 font-semibold text-white">{f.title}</h3>
            <p className="text-sm leading-relaxed text-neutral-400">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-neutral-900 py-8 text-center text-sm text-neutral-600">
        Carousel Studio — AI carousels, fully editable, no lock-in.
      </footer>
    </main>
  );
}
