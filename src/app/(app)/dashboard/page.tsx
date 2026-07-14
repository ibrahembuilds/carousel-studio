import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProjectsGrid } from "@/components/ProjectsGrid";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, title, platform, width, height, data, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Your carousels</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {projects?.length ?? 0} project{(projects?.length ?? 0) === 1 ? "" : "s"}
          </p>
        </div>
        <Link
          href="/new"
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <Plus size={15} /> New carousel
        </Link>
      </div>

      <ProjectsGrid projects={projects ?? []} />
    </div>
  );
}
