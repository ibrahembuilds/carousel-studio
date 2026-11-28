import Link from "next/link";
import { ArrowRight, Layers3, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProjectsGrid } from "@/components/ProjectsGrid";
import styles from "@/components/Workspace.module.css";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, title, platform, width, height, data, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <section className={styles.library} aria-labelledby="project-library-title">
      <header className={styles.heading}>
        <h1 id="project-library-title">Your projects</h1>
        <Link href="/new" className={styles.create}><Plus size={17} aria-hidden="true" /> New carousel</Link>
      </header>
      {error ? (
        <p className={styles.message} role="alert">Your projects couldn’t be loaded. Refresh the page to try again.</p>
      ) : projects?.length ? (
        <ProjectsGrid projects={projects} />
      ) : (
        <div className={styles.empty}>
          <Layers3 size={32} strokeWidth={1.5} aria-hidden="true" />
          <h2>Your first carousel starts here</h2>
          <p>Start with an idea or choose a template. Your saved work will appear here.</p>
          <Link href="/templates">Browse templates <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      )}
    </section>
  );
}
