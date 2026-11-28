import { redirect } from "next/navigation";
import { createClient, requestWorkspaceIsLocal } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import type { NavItem } from "@/components/NavLinks";
import { databaseSchemaReady } from "@/lib/supabase/readiness";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Projects", icon: "projects" },
  { href: "/new", label: "Create", icon: "create" },
  { href: "/templates", label: "Templates", icon: "templates" },
  { href: "/copywriter", label: "Social writer", icon: "writing" },
  { href: "/brand", label: "Brand kits", icon: "brand" },
  { href: "/publish", label: "Publishing", icon: "publish" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await requestWorkspaceIsLocal()) return <AppShell local email="" items={NAV}>{children}</AppShell>;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!(await databaseSchemaReady())) redirect("/setup?reason=schema");

  return <AppShell email={user.email ?? "Signed in"} items={NAV}>{children}</AppShell>;
}
