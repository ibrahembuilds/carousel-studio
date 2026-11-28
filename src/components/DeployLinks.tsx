"use client";

import { useState } from "react";
import { ArrowUpRight, Copy } from "lucide-react";
import { deploymentLinks, repositoryUrl } from "@/lib/deploy-links";
import styles from "@/app/self-host.module.css";

export function DeployLinks({ initialRepository }: { initialRepository: string }) {
  const [repository, setRepository] = useState(initialRepository);
  const [status, setStatus] = useState("");
  const url = repositoryUrl(repository);
  const links = url && deploymentLinks(url);
  const buttons = links && `[![Deploy with Vercel](https://vercel.com/button)](${links.vercel})\n[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](${links.cloudflare})`;

  async function copyButtons() {
    if (!buttons) return;
    try {
      await navigator.clipboard.writeText(buttons);
      setStatus("README buttons copied.");
    } catch {
      setStatus("Select the Markdown below to copy the buttons.");
    }
  }

  return <section className={styles.linkBuilder} aria-labelledby="deploy-links-title">
    <h2 id="deploy-links-title">Get deploy buttons for your repository</h2>
    <label htmlFor="repository-url">Public GitHub or GitLab repository URL</label>
    <input id="repository-url" type="url" value={repository} placeholder="https://github.com/your-name/carousel-studio" onChange={(event) => { setStatus(""); setRepository(event.target.value); }} />
    {repository && !url && <p className={styles.status}>Enter the URL of the repository root.</p>}
    {links && <>
      <div className={styles.actions}>
        <a className={styles.primary} href={links.vercel} target="_blank" rel="noreferrer">Deploy with Vercel <ArrowUpRight size={16} /></a>
        <a className={styles.secondary} href={links.cloudflare} target="_blank" rel="noreferrer">Deploy to Cloudflare <ArrowUpRight size={16} /></a>
        <button className={styles.secondary} onClick={copyButtons}><Copy size={15} /> Copy README buttons</button>
      </div>
      <details><summary>View button Markdown</summary><textarea aria-label="Deploy button Markdown" value={buttons || ""} readOnly rows={4} /></details>
    </>}
    <span className={styles.status} role="status">{status}</span>
  </section>;
}
