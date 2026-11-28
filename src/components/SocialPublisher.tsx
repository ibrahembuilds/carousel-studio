"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Download, ExternalLink, Loader2, Share2 } from "lucide-react";
import { getPlatform } from "@/lib/templates/platforms";
import { MAX_LINKEDIN_PDF_BYTES, SOCIAL_DESTINATIONS } from "@/lib/publishing";
import { publishingDraftKey } from "@/lib/socialCopy";
import type { ProjectRow } from "@/stores/editorStore";

const secondary = "inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-3 py-2 text-sm font-medium hover:border-indigo-400 disabled:opacity-50";
const primary = "inline-flex items-center gap-2 rounded-lg bg-[var(--studio-blue)] px-3 py-2 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)] disabled:opacity-50";
const linkedinEndpoint = "/api/publish/linkedin";

export function SocialPublisher({ project, platform, caption, setLocked }: {
  project: ProjectRow; platform: string; caption: string; setLocked: (locked: boolean) => void;
}) {
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [shareSupported, setShareSupported] = useState(false);
  const [linkedIn, setLinkedIn] = useState<{ configured: boolean; account: string | null } | null>(null);
  const [post, setPost] = useState<{ outcome: "published" | "unknown"; url?: string | null } | null>(null);
  const running = useRef(false);
  const confirm = useRef<HTMLDialogElement>(null);
  const destination = SOCIAL_DESTINATIONS[platform] ?? SOCIAL_DESTINATIONS.instagram;
  const isLinkedIn = platform === "linkedin";
  const platformName = getPlatform(platform).name;

  useEffect(() => {
    setShareSupported(typeof navigator.share === "function" && typeof navigator.canShare === "function");
  }, []);
  useEffect(() => {
    if (!isLinkedIn) return;
    const task = new AbortController();
    void fetch(`${linkedinEndpoint}/status`, { signal: task.signal })
      .then(async (res) => { if (res.ok) setLinkedIn(await res.json()); })
      .catch(() => undefined);
    return () => task.abort();
  }, [isLinkedIn]);

  async function run(message: string, action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setLocked(true);
    setProgress(message);
    setError("");
    setNotice("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "This action failed. Try again."); }
    finally { setProgress(""); setLocked(false); running.current = false; }
  }

  const render = { width: project.width, height: project.height, slides: project.data.slides, pixelRatio: 1 };
  const unavailable = !render.slides.length || Boolean(progress);

  async function download() {
    await run("Preparing download…", async () => {
      const { carouselPdf, carouselShareImages, downloadBlob, safeName } = await import("@/lib/export/exporters");
      await document.fonts.ready;
      const name = safeName(project.title);
      if (isLinkedIn) {
        downloadBlob(await carouselPdf({ ...render, compact: true }), `${name}.pdf`);
        setNotice("PDF downloaded.");
        return;
      }
      const images = await carouselShareImages({ ...render, title: project.title });
      if (images.length === 1) downloadBlob(images[0], images[0].name);
      else {
        const { default: JSZip } = await import("jszip");
        const archive = new JSZip();
        for (const image of images) archive.file(image.name, image);
        downloadBlob(await archive.generateAsync({ type: "blob" }), `${name}.zip`);
      }
      setNotice(images.length === 1 ? "Slide downloaded." : "Slides downloaded. Unzip the file before uploading.");
    });
  }

  async function prepareShare() {
    await run("Preparing slides to share…", async () => {
      const { carouselPdf, carouselShareImages, safeName } = await import("@/lib/export/exporters");
      await document.fonts.ready;
      const ready = isLinkedIn
        ? [new File([await carouselPdf({ ...render, compact: true })], `${safeName(project.title)}.pdf`, { type: "application/pdf" })]
        : await carouselShareImages({ ...render, title: project.title });
      if (!navigator.canShare({ files: ready })) throw new Error("This device cannot share these files. Download them to upload in the social app.");
      setFiles(ready);
      setNotice("Slides are ready to share.");
    });
  }

  async function nativeShare() {
    setError("");
    setNotice("");
    try {
      const payload = { files, text: caption.trim() };
      await navigator.share(navigator.canShare(payload) ? payload : { files });
      setNotice("Slides sent to the selected app.");
    } catch (failure) {
      if (!(failure instanceof DOMException) || failure.name !== "AbortError") setError("Could not share the slides. Download them to upload instead.");
    }
  }

  async function directPublish() {
    confirm.current?.close();
    await run("Preparing LinkedIn PDF…", async () => {
      const { carouselPdf } = await import("@/lib/export/exporters");
      await document.fonts.ready;
      let file = await carouselPdf({ ...render, compact: true });
      if (file.size > MAX_LINKEDIN_PDF_BYTES) file = await carouselPdf({ ...render, compact: true, pixelRatio: 0.7 });
      if (file.size > MAX_LINKEDIN_PDF_BYTES) throw new Error("This PDF exceeds the direct upload limit. Download it and upload it on LinkedIn.");
      const data = new FormData();
      data.set("project", project.id);
      data.set("caption", caption);
      data.set("file", file, "carousel.pdf");
      setProgress("Uploading and publishing to LinkedIn…");
      try {
        const response = await fetch(`${linkedinEndpoint}/post`, { method: "POST", body: data });
        const result = await response.json();
        if (!response.ok) {
          if (result.error) { setError(result.error); return; }
          setPost({ outcome: "unknown" });
          return;
        }
        setPost(result);
      } catch {
        setPost({ outcome: "unknown" });
      }
    });
  }

  return <div className="space-y-4">
    {render.slides.length > getPlatform(platform).maxSlides && <p className="text-sm text-amber-500">
      This project has {render.slides.length} slides. {platformName} supports up to {getPlatform(platform).maxSlides} in this format.
    </p>}
    {isLinkedIn && linkedIn?.configured && <div className="rounded-xl border border-neutral-800 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm">{linkedIn.account ? `Connected as ${linkedIn.account}` : "Connect your LinkedIn profile to publish from Studio."}</span>
        {!linkedIn.account && <a className={secondary}
          onClick={() => { try { sessionStorage.setItem(publishingDraftKey(project.id), caption); } catch { /* The carousel stays saved in the workspace. */ } }}
          href={`${linkedinEndpoint}/connect?project=${project.id}`}>Connect LinkedIn</a>}
        {linkedIn.account && <button type="button" className={secondary} disabled={Boolean(progress)} onClick={() => void run("Disconnecting…", async () => {
          const response = await fetch(`${linkedinEndpoint}/status`, { method: "DELETE" });
          if (!response.ok) throw new Error("Could not disconnect LinkedIn.");
          setLinkedIn({ configured: true, account: null });
        })}>Disconnect</button>}
      </div>
      {linkedIn.account && !post && <button type="button" className={`${primary} mt-3`} disabled={unavailable || caption.trim().length > 3000}
        onClick={() => confirm.current?.showModal()}>Publish to LinkedIn</button>}
      {linkedIn.account && caption.trim().length > 3000 && <p className="mt-2 text-sm text-red-400">Shorten your caption to 3,000 characters for LinkedIn.</p>}
      {post?.outcome === "published" && <p role="status" className="mt-2 text-sm text-emerald-500">Published to LinkedIn.
        {post.url && <> <a href={post.url} target="_blank" rel="noopener noreferrer" className="underline">View post</a></>}</p>}
      {post?.outcome === "unknown" && <p role="alert" className="mt-2 text-sm text-amber-500">Check your LinkedIn profile for this post before publishing again. LinkedIn did not confirm the result.</p>}
    </div>}
    <div>
      <p className="mb-3 text-sm text-neutral-400">{destination.instructions}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} disabled={unavailable} onClick={download}>
          <Download size={15} />{isLinkedIn ? "Download PDF" : "Download slides"}</button>
        <button type="button" className={secondary} disabled={!caption.trim()} onClick={() => void run("Copying caption…", async () => {
          try { await navigator.clipboard.writeText(caption); setNotice("Caption copied."); }
          catch { throw new Error("Select and copy the caption from the text box."); }
        })}><Copy size={15} />Copy caption</button>
        {shareSupported && <button type="button" className={secondary} disabled={unavailable}
          onClick={files.length > 0 ? nativeShare : prepareShare}><Share2 size={15} />{files.length > 0 ? "Share with an app" : "Prepare to share"}</button>}
        <a href={destination.url} target="_blank" rel="noopener noreferrer" className={secondary}>Open {platformName} <ExternalLink size={14} /></a>
      </div>
    </div>
    {progress && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 size={15} className="animate-spin" />{progress}</p>}
    {notice && <p role="status" className="text-sm text-emerald-500">{notice}</p>}
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    <dialog ref={confirm} aria-labelledby="linkedin-confirm-title" className="fixed inset-0 m-auto w-[min(92vw,460px)] rounded-xl border border-neutral-700 bg-[var(--studio-surface)] p-5 text-[var(--studio-ink)] shadow-2xl backdrop:bg-black/70">
      <h3 id="linkedin-confirm-title" className="text-lg font-semibold">Publish this carousel to LinkedIn?</h3>
      <p className="mt-2 text-sm text-neutral-400">“{project.title}” will be posted publicly by {linkedIn?.account}.</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className={secondary} onClick={() => confirm.current?.close()}>Cancel</button>
        <button type="button" className={primary} onClick={directPublish}>Publish now</button>
      </div>
    </dialog>
  </div>;
}
