import { createClient } from "@/lib/supabase/server";

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const [{ data: generations }, { count: projectCount }] = await Promise.all([
    supabase
      .from("generations")
      .select("task, model, status, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("projects").select("id", { count: "exact", head: true }),
  ]);

  const rows = generations ?? [];
  const byTask = new Map<string, number>();
  const byModel = new Map<string, number>();
  let failures = 0;
  for (const g of rows) {
    byTask.set(g.task, (byTask.get(g.task) ?? 0) + 1);
    byModel.set(g.model, (byModel.get(g.model) ?? 0) + 1);
    if (g.status !== "success") failures++;
  }
  const topModels = [...byModel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Analytics</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Usage from your AI generation log. Social post performance tracking (views,
        saves, shares) arrives with direct publishing — coming soon.
      </p>

      <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 text-sm leading-relaxed text-neutral-300">
        You have <strong className="text-white">{projectCount ?? 0}</strong> carousels and{" "}
        <strong className="text-white">{rows.length}</strong> AI generations in your recent
        history
        {rows.length > 0 && (
          <>
            {" "}
            — {byTask.get("write") ?? 0} writing, {byTask.get("research") ?? 0} research,{" "}
            {byTask.get("image") ?? 0} image, and {byTask.get("edit") ?? 0} quick-edit calls,
            with {failures} failure{failures === 1 ? "" : "s"}
          </>
        )}
        .
      </div>

      {topModels.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-800">
          <table className="w-full text-sm">
            <thead className="bg-neutral-900 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5">Model</th>
                <th className="px-4 py-2.5 text-right">Generations</th>
              </tr>
            </thead>
            <tbody>
              {topModels.map(([model, count]) => (
                <tr key={model} className="border-t border-neutral-800">
                  <td className="px-4 py-2.5 font-mono text-xs text-neutral-300">{model}</td>
                  <td className="px-4 py-2.5 text-right text-neutral-300">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Recent activity</h2>
      <div className="mt-3 overflow-hidden rounded-2xl border border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-900 text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-2.5">When</th>
              <th className="px-4 py-2.5">Task</th>
              <th className="px-4 py-2.5">Model</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 25).map((g, i) => (
              <tr key={i} className="border-t border-neutral-800">
                <td className="px-4 py-2 text-neutral-400">
                  {new Date(g.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-2 text-neutral-300">{g.task}</td>
                <td className="px-4 py-2 font-mono text-xs text-neutral-300">{g.model}</td>
                <td className="px-4 py-2">
                  <span className={g.status === "success" ? "text-emerald-400" : "text-red-400"}>
                    {g.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-neutral-600">
                  No AI activity yet — generate your first carousel.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
