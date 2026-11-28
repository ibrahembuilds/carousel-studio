"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SlidePreview } from "@/components/SlidePreview";
import { EDITIONS, EDITORIAL_TEMPLATES, showEdition } from "@/lib/templates/editorial";
import { getPlatform } from "@/lib/templates/platforms";
import { PLAYBOOK_IDS, PLAYBOOKS, slideBeat, type PlaybookId } from "@/lib/templates/playbooks";
import type { Template } from "@/lib/templates/schema";
import styles from "./TemplateGallery.module.css";

const stageColors: Record<PlaybookId, string> = { inquiries: "#dbe1f4", saves: "#d9dfce", clicks: "#efdfb6" };

export function EditionGallery({ workspace, onUse, busy }: {
  workspace: boolean; onUse?: (template: Template) => void; busy: boolean;
}) {
  const [goal, setGoal] = useState<PlaybookId>("inquiries");
  const [current, setCurrent] = useState(0);
  const [displayWidth, setDisplayWidth] = useState(302);
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const edition = EDITIONS[goal];
  const template = EDITORIAL_TEMPLATES.find((item) => item.platform === edition.platform && item.playbook === goal)!;
  const slides = showEdition(template, goal);
  const next = (current + 1) % slides.length;
  const platform = getPlatform(template.platform);
  const step = (direction: number) => setCurrent((index) => Math.max(0, Math.min(slides.length - 1, index + direction)));
  const Heading = workspace ? "h2" : "h1";
  const EditionTitle = workspace ? "h3" : "h2";

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setDisplayWidth(Math.floor(Math.min(320, entry.contentRect.width * (entry.contentRect.width < 380 ? .73 : .56))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <section className={styles.editions} aria-labelledby="edition-title">
    <div className={styles.heroCopy}>
      <Heading id="edition-title">Give every<br className={styles.desktopBreak} /> slide a job.</Heading>
      <p className={styles.intro}>Choose what you want readers to do. See the slides that get them there.</p>
      <div className={styles.goals} role="group" aria-label="Carousel goal">
        {PLAYBOOK_IDS.map((id) => <button type="button" key={id} aria-pressed={goal === id} onClick={() => { setGoal(id); setCurrent(0); }}>
          <span>{PLAYBOOKS[id].name}</span>
          {goal === id ? <ArrowDownRight size={17} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
        </button>)}
      </div>
      <div className={styles.summary}>
        <p className={styles.eyebrow}>{template.name} <span>·</span> {platform.name}</p>
        <EditionTitle>{edition.title}</EditionTitle>
        <p>{edition.description}</p>
      </div>
      <div className={styles.heroActions}>
        {workspace && onUse
          ? <button type="button" disabled={busy} className={styles.primary} onClick={() => onUse(template)}>{busy ? "Opening…" : "Edit example"} <ArrowUpRight size={16} /></button>
          : <Link className={styles.primary} href={`/try?template=${template.id}`}>Edit example <ArrowUpRight size={16} /></Link>}
        <Link className={styles.secondary} href={`/new?template=${template.id}&goal=${goal}`}>Write my version <ArrowRight size={15} /></Link>
      </div>
    </div>

    <div className={styles.reader} aria-label="Carousel preview" onKeyDown={(event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }}>
      <div className={styles.readerTop}>
        <span>{platform.name} / {slides.length} slides</span>
        <div className={styles.readerArrows}>
          <button type="button" aria-label="Previous slide" disabled={current === 0} onClick={() => step(-1)}><ArrowLeft size={17} /></button>
          <button type="button" aria-label="Next slide" disabled={current === slides.length - 1} onClick={() => step(1)}><ArrowRight size={17} /></button>
        </div>
      </div>
      <div ref={stage} className={styles.stage} style={{ "--edition-stage": stageColors[goal] } as CSSProperties}
        onPointerDown={(event) => { if (event.pointerType === "touch") pointer.current = { x: event.clientX, y: event.clientY }; }}
        onPointerCancel={() => { pointer.current = null; }}
        onPointerUp={(event) => {
          const start = pointer.current;
          pointer.current = null;
          if (!start || Math.abs(start.y - event.clientY) > 55) return;
          const distance = event.clientX - start.x;
          if (Math.abs(distance) > 45) step(distance < 0 ? 1 : -1);
        }}>
        <div className={styles.spread}>
          <div className={styles.behind} aria-hidden="true">
            <SlidePreview slide={slides[next]} width={template.width} height={template.height} displayWidth={Math.round(displayWidth * .83)} />
          </div>
          <div className={styles.sheet} aria-hidden="true">
            <SlidePreview slide={slides[current]} width={template.width} height={template.height} displayWidth={displayWidth} />
          </div>
        </div>
      </div>
      <div className={styles.beats} role="group" aria-label="Story structure">
        {slides.map((slide, index) => <button type="button" key={slide.id} aria-pressed={index === current}
          onClick={() => setCurrent(index)} aria-label={`Slide ${index + 1}, ${slideBeat(goal, index, slides.length)}`}>
          <span>{String(index + 1).padStart(2, "0")}</span><strong>{slideBeat(goal, index, slides.length)}</strong>
        </button>)}
      </div>
      <p className="sr-only" aria-live="polite">
        {slideBeat(goal, current, slides.length)}. {edition.pages[current].headline} {edition.pages[current].body}
      </p>
    </div>
  </section>;
}
