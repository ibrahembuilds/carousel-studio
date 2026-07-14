import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  LayoutTemplate,
  PenLine,
  Plus,
  Send,
  Settings,
  SwatchBook,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/SignOutButton";
import { NavLinks } from "@/components/NavLinks";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/copywriter", label: "Copywriter", icon: PenLine },
  { href: "/brand", label: "Brand kit", icon: SwatchBook },
  { href: "/publish", label: "Publish", icon: Send },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen bg-neutral-950 text-neutral-100">
      <aside className="fixed inset-y-0 left-0 flex w-56 flex-col border-r border-neutral-800 bg-neutral-950 p-3">
        <Link href="/dashboard" className="mb-5 flex items-center gap-2 px-2 pt-1 font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-7 w-7 rounded-lg" />
          Carousel Studio
        </Link>

        <Link
          href="/new"
          className="mb-4 flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <Plus size={15} /> New carousel
        </Link>

        <NavLinks items={NAV} />

        <div className="border-t border-neutral-800 pt-2">
          <p className="truncate px-3 pb-1 text-xs text-neutral-500">{user.email}</p>
          <SignOutButton />
        </div>
      </aside>
      <main className="ml-56 min-h-screen flex-1">{children}</main>
    </div>
  );
}
