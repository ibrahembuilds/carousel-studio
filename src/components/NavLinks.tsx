"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-0.5">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
              active
                ? "bg-indigo-600/15 font-medium text-indigo-200"
                : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
            )}
          >
            <item.icon size={15} /> {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
