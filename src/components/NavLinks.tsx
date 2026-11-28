"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CirclePlus,
  FolderOpen,
  LayoutTemplate,
  PenLine,
  Send,
  Settings,
  SwatchBook,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./Workspace.module.css";

const ICONS = {
  brand: SwatchBook,
  create: CirclePlus,
  projects: FolderOpen,
  publish: Send,
  settings: Settings,
  templates: LayoutTemplate,
  writing: PenLine,
} satisfies Record<string, LucideIcon>;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="studio-nav flex-1" aria-label="Studio">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = ICONS[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn("studio-nav-link", active && "active", item.icon === "settings" && styles.settingsLink)}
          >
            <Icon size={15} aria-hidden="true" /> {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
