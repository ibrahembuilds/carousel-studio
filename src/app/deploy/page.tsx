import Link from "next/link";
import { headers } from "next/headers";
import { ArrowDownToLine, Cloud, Laptop, Triangle } from "lucide-react";
import { DeployLinks } from "@/components/DeployLinks";
import { StudioWordmark } from "@/components/StudioWordmark";
import { isLocalWorkspace } from "@/lib/workspace/mode";
import { repositoryUrl, studioRelease, studioRepository } from "@/lib/deploy-links";
import styles from "../self-host.module.css";

export default async function DeployPage({ searchParams }: { searchParams: Promise<{ repo?: string | string[] }> }) {
  const [requestHeaders, query] = await Promise.all([headers(), searchParams]);
  const local = isLocalWorkspace(requestHeaders.get("host"));
  const configured = repositoryUrl(process.env.STUDIO_REPOSITORY_URL || "") ?? studioRepository;
  const repository = (typeof query.repo === "string" && repositoryUrl(query.repo)) || configured;

  return <main className={styles.page}>
    <nav className={styles.nav} aria-label="Setup navigation"><StudioWordmark /><Link href="/connect">Connect your AI assistant</Link></nav>
    <header className={styles.intro}><h1>Run Carousel Studio</h1><p>Keep your projects on your laptop, or set up your own hosted workspace on Vercel or Cloudflare.</p></header>
    <div className={styles.cards}>
      <section><Laptop size={23} /><h2>On your laptop</h2><p>Extract the download. With Node.js 24 LTS or later installed, run <code>Start Studio.cmd</code> on Windows or <code>bash scripts/start-local.sh</code> on macOS and Linux. Studio saves projects and images to SQLite in the app folder.</p>
        <a className={styles.primary} href={local ? "/downloads/carousel-studio.zip" : studioRelease} download><ArrowDownToLine size={17} /> Download for your laptop</a></section>
      <section><Triangle size={23} /><h2>On Vercel</h2><p>The deploy button copies the source to your Git account and prompts you to add Neon Postgres through Vercel Marketplace. Choose your workspace password and encryption secret during setup.</p><a href="https://vercel.com/docs/deploy-button" target="_blank" rel="noreferrer">Vercel deploy guide</a></section>
      <section><Cloud size={23} /><h2>On Cloudflare</h2><p>The deploy button creates a Worker in your account. Enter your Neon connection string as <code>DATABASE_URL</code>, then set <code>STUDIO_PASSWORD</code> and <code>STUDIO_SECRET</code>.</p><a href="https://developers.cloudflare.com/workers/platform/deploy-buttons/" target="_blank" rel="noreferrer">Cloudflare deploy guide</a></section>
    </div>
    <DeployLinks initialRepository={repository} />
  </main>;
}
