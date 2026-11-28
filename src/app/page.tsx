import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SampleCarousel } from "@/components/SampleCarousel";
import { StudioWordmark } from "@/components/StudioWordmark";
import styles from "./landing.module.css";
import { requestWorkspaceIsLocal } from "@/lib/supabase/server";

export default async function LandingPage() {
  const local = await requestWorkspaceIsLocal();
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Primary navigation">
          <StudioWordmark />
          <div className={styles.navLinks}>
            <a href="#composer">Create</a>
            <Link href="/examples">Templates</Link>
            <a href="#how-it-works">How it works</a>
            <Link href={local ? "/dashboard" : "/login"}>{local ? "Your projects" : "Sign in"}</Link>
            <Link className={styles.signIn} href="/try">Open editor <ArrowUpRight size={15} /></Link>
          </div>
        </nav>
      </header>
      <main>
        <SampleCarousel />
        <section className={styles.process} id="how-it-works" aria-labelledby="process-title">
          <h2 id="process-title">How it works</h2>
          <ol>
            <li><h3>Start your carousel</h3><p><Link className="underline" href="/examples">Browse template examples</Link>, paste an outline, or {local ? "draft with AI" : "sign in to draft with AI"}.</p></li>
            <li><h3>Edit your slides</h3><p>Change the words, swap images, and adjust the layout in the editor.</p></li>
            <li><h3>Export your slides</h3><p>Download images for Instagram, a PDF for LinkedIn, or an editable PowerPoint.</p></li>
          </ol>
        </section>
      </main>
      <footer className={styles.footer}><StudioWordmark /><div className="flex flex-wrap gap-4"><Link href="/deploy">Run Studio</Link><Link href="/connect">Connect AI</Link><a href="#composer">Start a carousel ↑</a></div></footer>
    </div>
  );
}
