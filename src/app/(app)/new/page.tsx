"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, Loader2, SlidersHorizontal } from "lucide-react";
import { SlidePreview } from "@/components/SlidePreview";
import { createClient } from "@/lib/supabase/client";
import { buildProjectFromTemplate, type Signature } from "@/lib/templates/mapCopy";
import { getPlatform, PLATFORMS } from "@/lib/templates/platforms";
import { getTemplate, SEED_TEMPLATES } from "@/lib/templates/seeds";
import { templateExample } from "@/lib/templates/examples";
import { getPlaybookId, PLAYBOOK_IDS, PLAYBOOKS, slideBeat, type PlaybookId } from "@/lib/templates/playbooks";
import { formatCaption } from "@/lib/socialCopy";
import type { CarouselCopy, ProjectData, Template } from "@/lib/templates/schema";
import styles from "./creator.module.css";

type BrandKit = { id: string; name: string; colors: string[]; logo_url: string | null };
type ProjectDraft = {
  id: string; user_id: string; title: string; platform: string; width: number; height: number;
  template_id: string; data: ProjectData;
};

const formats = [
  { id: "explainer", name: "Explainer" }, { id: "hpsc", name: "Step by step" },
  { id: "listicle", name: "List of tips" }, { id: "bab", name: "Before and after" },
  { id: "aida", name: "Product story" },
];
const languages = ["English", "Arabic", "Spanish", "French", "German", "Portuguese", "Turkish", "Malay", "Indonesian", "Hindi"];

async function generateVisuals(
  copy: CarouselCopy, template: Template, brand: BrandKit | undefined, visualStyle: string,
  report: (message: string) => void,
) {
  if (visualStyle === "minimal") return { visualUrls: {}, failure: "" };
  const premium = template.id.includes("premium-business");
  const editorial = template.playbook;
  const targets = copy.slides.map((slide, index) => ({ slide, index })).filter(({ slide, index }) =>
    index < copy.slides.length - 1 && (index > 0 || premium || editorial) &&
    (slide.visualType === "image" || (visualStyle === "icons" && slide.visualType === "icon")),
  ).slice(0, editorial && visualStyle === "mixed" ? 2 : undefined);
  const visualUrls: Record<number, string> = {};
  let failure = "";

  for (const [position, { slide, index }] of targets.entries()) {
    report(`Generating visual ${position + 1} of ${targets.length}…`);
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: (slide.visualPrompt || slide.headline).slice(0, 2000), brandColors: brand?.colors,
          kind: slide.visualType === "icon" ? "icon" : premium || editorial ? "photo" : "illustration",
          style: slide.visualType === "icon" ? undefined : editorial
            ? "Editorial photograph with one believable subject, tactile materials, directional daylight, and a centered composition that crops horizontally."
            : premium ? "Editorial business photography with a clear subject and directional lighting." : undefined,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.url) throw new Error(result.error || "Image generation returned no file.");
      visualUrls[index] = result.url;
    } catch (error) {
      failure = error instanceof Error ? error.message : "Image generation failed.";
      break;
    }
  }
  return { visualUrls, failure };
}

export default function NewCarouselPage() {
  const router = useRouter();
  const params = useSearchParams();
  const requestedTemplate = getTemplate(params.get("template") ?? params.get("templateId") ?? "");
  const initialGoal = getPlaybookId(params.get("goal")) ?? requestedTemplate?.playbook ?? "inquiries";
  const [platformId, setPlatformId] = useState(() => requestedTemplate?.platform ?? getPlatform(params.get("platform") ?? "").id);
  const [templateId, setTemplateId] = useState(() => requestedTemplate?.id ?? "");
  const [goal, setGoal] = useState<PlaybookId>(initialGoal);
  const [framework, setFramework] = useState(() => formats.find(f => f.id === params.get("framework"))?.id ?? PLAYBOOKS[initialGoal].framework);
  const [topic, setTopic] = useState(() => (params.get("topic") ?? "").slice(0, 2000));
  const [audience, setAudience] = useState("");
  const [desiredAction, setDesiredAction] = useState("");
  const [length, setLength] = useState(5);
  const [language, setLanguage] = useState("English");
  const [visualStyle, setVisualStyle] = useState("mixed");
  const [brandId, setBrandId] = useState("");
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<ProjectDraft | null>(null);
  const [outline, setOutline] = useState<CarouselCopy | null>(null);
  const [edited, setEdited] = useState(false);
  const submitting = useRef(false);

  const platform = getPlatform(platformId);
  const themes = SEED_TEMPLATES.filter(item => item.platform === platform.id);
  const template = themes.find(item => item.id === templateId) ?? themes.find(item => item.playbook === goal) ?? themes[0];
  const maxLength = Math.min(12, platform.maxSlides);
  const slideCount = Math.min(length, maxLength);
  const brand = brandKits.find(kit => kit.id === brandId);

  useEffect(() => {
    let active = true;
    const db = createClient();
    db.from("brand_kits").select("id, name, colors, logo_url").order("name").then(({ data }) => {
      if (active) setBrandKits((data as BrandKit[]) ?? []);
    });
    db.from("profiles").select("signature").maybeSingle().then(({ data }) => {
      if (active && data?.signature) setSignature(data.signature as Signature);
    });
    return () => { active = false; };
  }, []);

  async function write(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || !topic.trim() || !template) return;
    submitting.current = true;
    setError("");
    setProgress("Writing your outline…");
    try {
      const res = await fetch("/api/ai/write", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(), platform: platform.id, frameworkId: framework, slideCount,
          templateId: template.id, brandKitId: brand?.id, visualStyle, language, goal,
          audience: audience.trim(), desiredAction: desiredAction.trim(), contentGoal: PLAYBOOKS[goal].name,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Could not write an outline.");
      const copy: CarouselCopy = result.copy;
      if (!copy?.slides?.length) throw new Error("No slides were returned. Try writing the outline again.");
      setEdited(false);
      setOutline(copy);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not write an outline.");
    } finally {
      setProgress("");
      submitting.current = false;
    }
  }

  function editSlide(index: number, key: "headline" | "body" | "cta", value: string) {
    setOutline((copy) => copy && ({
      ...copy,
      slides: copy.slides.map((slide, position) => position === index ? { ...slide, [key]: value } : slide),
    }));
    setEdited(true);
  }

  async function finish(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || !outline || !template) return;
    if (outline.slides.some((slide) => !slide.headline.trim()) || !outline.slides.at(-1)?.cta?.trim()) {
      setError("Give each slide a headline and enter one closing action.");
      return;
    }
    submitting.current = true;
    setError("");
    setProgress(pending ? "Saving your carousel…" : "Laying out your slides…");
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) throw new Error("Your session has ended. Sign in to create a carousel.");
      let draft = pending;

      if (!draft) {
        const copy: CarouselCopy = edited ? {
          ...outline,
          caption: formatCaption(outline.slides[0].headline,
            outline.slides.slice(0, 3).flatMap((slide) => slide.body ? [slide.body] : []), outline.slides.at(-1)?.cta ?? ""),
        } : outline;
        const { visualUrls, failure } = await generateVisuals(copy, template, brand, visualStyle, setProgress);
        const data = buildProjectFromTemplate(template, copy, brand && { colors: brand.colors, logoUrl: brand.logo_url }, { visualUrls, signature, language });
        if (failure) data.visualNotice = `Some visuals could not be generated. Use Generate visual to add them. ${failure}`;
        draft = {
          id: crypto.randomUUID(), user_id: user.id, title: copy.title || topic.trim().slice(0, 60),
          platform: platform.id, template_id: template.id, width: template.width, height: template.height,
          data,
        };
        setPending(draft);
      }

      if (draft.user_id !== user.id) throw new Error("Sign in to the account that created this draft.");
      setProgress("Saving your carousel…");
      // Reuse the project ID if a save succeeded but its response was lost.
      const { error: saveError } = await db.from("projects").upsert(draft, { onConflict: "id", ignoreDuplicates: true });
      if (saveError) throw new Error(saveError.message);
      setProgress("Opening editor…");
      router.push(`/editor/${draft.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setProgress("");
      submitting.current = false;
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.phase}>{outline ? "02 / Review the outline" : "01 / Set the brief"}</p>
        <h1>{outline ? "Make the story yours." : "Start with the next move."}</h1>
        <p>{outline ? "Check the hook, examples and closing action before creating the slides." : "Pick one action for your reader, then give the writer a useful detail to work with."}</p>
      </header>
      {outline ? <form className={styles.form} onSubmit={finish} aria-busy={Boolean(progress)}>
        <fieldset className={styles.inputs} disabled={Boolean(progress || pending)}>
          <ol className={styles.review}>
            {outline.slides.map((slide, index) => {
              const closing = index === outline.slides.length - 1;
              return <li key={index} className={styles.reviewSlide}>
                <div className={styles.reviewBeat}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {slideBeat(goal, index, outline.slides.length)}
                </div>
                <div className={styles.reviewFields}>
                  <label>Headline<input required maxLength={150} value={slide.headline}
                    aria-label={`Slide ${index + 1} headline`} onChange={(event) => editSlide(index, "headline", event.target.value)} /></label>
                  {index === 0 && outline.hooks && outline.hooks.length > 1 && <div className={styles.hooks} role="group" aria-label="Cover options">
                    {outline.hooks.map((hook) => <button type="button" key={hook} aria-pressed={slide.headline === hook}
                      onClick={() => editSlide(index, "headline", hook)}>{hook}</button>)}
                  </div>}
                  <label>{closing ? "Call to action" : index === 0 ? "Cover promise" : "Slide copy"}
                    <textarea required={closing} rows={2} maxLength={420} value={closing ? slide.cta ?? "" : slide.body ?? ""}
                      aria-label={closing ? "Closing action" : `Slide ${index + 1} copy`}
                      onChange={(event) => editSlide(index, closing ? "cta" : "body", event.target.value)} />
                  </label>
                </div>
              </li>;
            })}
          </ol>
        </fieldset>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <span className={styles.summary}>{slideCount} slides · {template.name}</span>
          <div className={styles.buttons}>
            {!progress && <button className={styles.edit} type="button" onClick={() => {
              if (pending) setPending(null);
              else setOutline(null);
              setError("");
            }}>{pending ? "Edit outline" : "Back to brief"}</button>}
            <button type="submit" className={styles.primary} disabled={Boolean(progress)}>
              {progress ? <Loader2 size={16} className="animate-spin" /> : null}
              {progress || (pending ? "Retry save" : "Create slides")}
              {!progress && <ArrowRight size={16} />}
            </button>
          </div>
        </div>
        <span className="sr-only" role="status">{progress}</span>
      </form> : <form onSubmit={write} className={styles.form} aria-busy={Boolean(progress)}>
        <fieldset disabled={Boolean(progress || pending)} className={styles.inputs}>
          <div className={styles.goalGroup} role="group" aria-label="Carousel goal">
            {PLAYBOOK_IDS.map((id) => <button type="button" key={id} aria-pressed={goal === id} onClick={() => {
              setGoal(id); setFramework(PLAYBOOKS[id].framework); setTemplateId("");
            }}>{PLAYBOOKS[id].name}</button>)}
          </div>
          <label className={styles.topic}>
            <span>What’s your carousel about?</span>
            <textarea required maxLength={2000} value={topic} rows={4}
              placeholder="e.g. I design homepages for independent shops. Show what my audit covers, with a real example of a fix."
              onChange={event => setTopic(event.target.value)}
              onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") event.currentTarget.form?.requestSubmit(); }}
            />
          </label>
          <div className={styles.pair}>
            <label>Who is it for?<input maxLength={180} placeholder="e.g. Store owners preparing a launch"
              value={audience} onChange={(event) => setAudience(event.target.value)} /></label>
            <label>What should they do next?<input maxLength={260} placeholder={PLAYBOOKS[goal].exampleAction}
              value={desiredAction} onChange={(event) => setDesiredAction(event.target.value)} /></label>
          </div>
          <div className={styles.pair}>
            <label>Platform<select aria-label="Platform" value={platform.id} onChange={event => { setPlatformId(event.target.value); setTemplateId(""); }}>
              {PLATFORMS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            <label>Story format<select aria-label="Story format" value={framework} onChange={event => setFramework(event.target.value)}>
              {formats.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
          </div>
          <label className="mt-4 flex! items-center gap-2">
            <input type="checkbox" className="w-auto! accent-blue-600" checked={visualStyle !== "minimal"}
              onChange={(event) => setVisualStyle(event.target.checked ? "mixed" : "minimal")} />
            Generate images and icons
          </label>
          <details className={styles.options}>
            <summary><SlidersHorizontal size={16} /> More options <ChevronDown size={15} className={styles.chevron} /></summary>
            <div className={styles.detailBody}>
              <div className={styles.pair}>
                <label>Template<select aria-label="Template" value={template?.id ?? ""} onChange={event => setTemplateId(event.target.value)}>
                  {themes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select></label>
                <label>Slides<select aria-label="Slides" value={slideCount} onChange={event => setLength(Number(event.target.value))}>
                  {Array.from({ length: maxLength - 2 }, (_, i) => <option key={i + 3} value={i + 3}>{i + 3}</option>)}
                </select></label>
                <label>Brand kit<select aria-label="Brand kit" value={brandId} onChange={event => setBrandId(event.target.value)}>
                  <option value="">Template colors</option>
                  {brandKits.map(kit => <option key={kit.id} value={kit.id}>{kit.name}</option>)}
                </select></label>
                <label>Language<select aria-label="Language" value={language} onChange={event => setLanguage(event.target.value)}>
                  {languages.map(item => <option key={item}>{item}</option>)}
                </select></label>
                <label>Visuals<select aria-label="Visuals" value={visualStyle} onChange={event => setVisualStyle(event.target.value)}>
                  <option value="mixed">Automatic</option><option value="images">Generated images</option>
                  <option value="icons">Icons</option><option value="infographic">Infographics</option>
                  <option value="minimal">Text only</option>
                </select></label>
              </div>
              {template && <div className={styles.preview} aria-label="Template preview">
                <SlidePreview slide={templateExample(template)[0]} width={template.width} height={template.height} displayWidth={110} />
              </div>}
            </div>
            <Link className={styles.manage} href="/brand">Manage brand kits <ArrowRight size={13} /></Link>
          </details>
        </fieldset>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <span className={styles.summary}>{slideCount} slides · {template?.name}</span>
          <div className={styles.buttons}>
            <button type="submit" className={styles.primary} disabled={Boolean(progress) || !topic.trim()}>
              {progress ? <Loader2 size={16} className="animate-spin" /> : null}
              {progress || "Write outline"}
              {!progress && <ArrowRight size={16} />}
            </button>
          </div>
        </div>
        <span className="sr-only" role="status">{progress}</span>
      </form>}
    </div>
  );
}
