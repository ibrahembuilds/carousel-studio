"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, FileText, LayoutPanelTop, ListOrdered, Sparkles } from "lucide-react";
import styles from "./SampleCarousel.module.css";

const ideas = [
  { label: "Weekend hiking", text: "A weekend hiking guide for first-time hikers" },
  { label: "Brand positioning", text: "How independent consultants can position and package their services" },
];
const outlines = [
  { label: "Weekend hiking", text: "Take the scenic route\nPick a short loop\nPack the essentials\nLeave room for daylight" },
  { label: "Brand positioning", text: "Make your offer clear\nChoose one audience\nName the outcome\nShow a result" },
];

function CoverSpread() {
  return <div className={styles.spread} aria-hidden="true">
    <div className={`${styles.card} ${styles.first}`}><small>Consulting playbook</small><strong>The value<br />of focus.</strong></div>
    <div className={`${styles.card} ${styles.second}`}><small>Trail journal</small><strong>Pick a<br />short loop.</strong><Image src="/samples/trail-map.webp" alt="" width={780} height={520} /></div>
    <div className={`${styles.card} ${styles.cover}`}><Image src="/samples/weekend-trail.webp" alt="" fill sizes="(max-width: 600px) 162px, 260px" loading="eager" /><small>Weekend field notes</small><strong>Take the<br /><em>scenic route.</em></strong></div>
    <div className={`${styles.card} ${styles.fourth}`}><small>Trail checklist</small><strong>Pack the<br /><em>essentials.</em></strong><p>Water • Map • Wind layer</p></div>
    <div className={`${styles.card} ${styles.last}`}><Image src="/samples/consulting/slide-4.webp" alt="" width={720} height={900} /></div>
  </div>;
}

export function SampleCarousel() {
  const [mode, setMode] = useState<"topic" | "outline">("topic");
  const [topic, setTopic] = useState("");
  const [outline, setOutline] = useState("");
  const [platform, setPlatform] = useState("linkedin");
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const isOutline = mode === "outline";
  const value = isOutline ? outline : topic;
  const update = isOutline ? setOutline : setTopic;

  async function submit(event: FormEvent<HTMLFormElement>) {
    const lines = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length || (isOutline && lines.length > 20)) {
      event.preventDefault();
      setError(!lines.length ? "Enter a topic or choose an example below." : "Use up to 20 lines, one for each slide.");
      field.current?.focus();
      return;
    }
    if (!isOutline) return;
    event.preventDefault();
    setOpening(true);
    try {
      const { createGuestDraft, writeGuestDraft } = await import("@/lib/guestDraft");
      const project = createGuestDraft(lines, platform);
      writeGuestDraft(project);
      location.assign(`/try?draft=${project.id}`);
    } catch {
      setOpening(false);
      setError("Could not open this draft. Allow browser storage and try again.");
    }
  }

  return <>
    <section className={styles.hero} aria-labelledby="intro-title">
      <div>
        <p className={styles.kicker}><Sparkles size={14} aria-hidden="true" /> For LinkedIn, Instagram &amp; TikTok</p>
        <h1 id="intro-title">A simpler way to make <span>social carousels.</span></h1>
      </div>
      <div className={styles.pitch}>
        <p>Bring a topic or paste an outline. Edit every slide, apply your brand, and get your next post ready to share.</p>
        <div className={styles.actions}>
          <Link href="/try" className={styles.primary}>Open editor <ArrowRight size={16} /></Link>
          <a href="#composer" className={styles.secondary}><LayoutPanelTop size={16} /> Start from a topic</a>
        </div>
        <small><Check size={14} /> Try editing and exporting without an account.</small>
      </div>
    </section>

    <section className={styles.stage} aria-label="Carousel creator">
      <CoverSpread />
      <form action="/start" method="get" id="composer" className={styles.form} onSubmit={submit}>
        <div className={styles.tabs} role="group" aria-label="Starting material">
          <button type="button" aria-pressed={!isOutline} onClick={() => {setMode("topic"); setError("");}}><Sparkles size={14} /> AI topic</button>
          <button type="button" aria-pressed={isOutline} onClick={() => {setMode("outline"); setError("");}}><FileText size={14} /> My outline</button>
        </div>
        <label htmlFor="topic">{isOutline ? "Paste your outline" : "What is your carousel about?"}</label>
        <textarea ref={field} id="topic" name="topic" value={value} rows={isOutline ? 4 : 2}
          maxLength={isOutline ? 4000 : 350} required aria-describedby="composer-hint"
          placeholder={isOutline ? "One line per slide" : "e.g. A field guide to your first weekend hike"}
          onChange={event => {update(event.target.value); setError("");}} />
        <div className={styles.tools}>
          <div className={styles.selects}>
            <label><span className="sr-only">Platform</span><select name="platform" value={platform} onChange={e => setPlatform(e.target.value)}>
              <option value="linkedin">LinkedIn · 4:5</option><option value="instagram">Instagram · 4:5</option><option value="tiktok">TikTok · 9:16</option>
            </select></label>
            {!isOutline && <label><span className="sr-only">Story format</span><select name="framework" defaultValue="explainer">
              <option value="explainer">Explainer</option><option value="hpsc">Step by step</option><option value="listicle">List of tips</option>
            </select></label>}
          </div>
          <button className={styles.primary} disabled={opening}>{isOutline ? (opening ? "Opening…" : "Make slides") : "Continue with AI"} <ArrowRight size={15} /></button>
        </div>
        <p id="composer-hint" className={styles.hint}>{isOutline ? "Each line becomes an editable slide on this device." : "Sign in to generate a draft with AI."}</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
      <div className={styles.suggestions}><ListOrdered size={14} /> Try an example
        {(isOutline ? outlines : ideas).map(idea => <button key={idea.label} onClick={() => {update(idea.text); setError(""); field.current?.focus();}}>{idea.label}</button>)}
      </div>
    </section>
  </>;
}
