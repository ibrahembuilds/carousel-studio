import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StudioWordmark } from "@/components/StudioWordmark";
import { TemplateGallery } from "@/components/TemplateGallery";
import styles from "@/components/TemplateGallery.module.css";
import { requestWorkspaceIsLocal } from "@/lib/supabase/server";

export default async function ExamplesPage() {
  const local = await requestWorkspaceIsLocal();
  return <div className={styles.publicPage}>
    <div className={styles.publicContent}>
      <header className={styles.publicHeader}>
        <StudioWordmark /><Link href={local ? "/dashboard" : "/login"}>{local ? "Your projects" : "Sign in"} <ArrowUpRight size={15} /></Link>
      </header>
      <main><TemplateGallery /></main>
    </div>
  </div>;
}
