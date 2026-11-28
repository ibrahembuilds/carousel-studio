"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { NavLinks, type NavItem } from "@/components/NavLinks";
import { SignOutButton } from "@/components/SignOutButton";
import { ShellThemeToggle } from "@/components/ThemeControls";

export function AppShell({
  email,
  local = false,
  items,
  children,
}: {
  email: string;
  local?: boolean;
  items: NavItem[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const name = local ? "Local workspace" : email.split("@")[0].split(/[._-]/).map((part) => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ") || "Creator";
  const initial = name.charAt(0).toUpperCase();

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <div className="app-shell min-h-[100dvh] bg-neutral-950 text-neutral-100">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <header className="app-mobile-header">
        <Link href="/dashboard" className="studio-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
          <span>Carousel<span>Studio</span></span>
        </Link>
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="mobile-menu-button"
        >
          <Menu size={20} />
        </button>
      </header>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-neutral-950/55 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`app-sidebar ${open ? "is-open" : ""}`}
        aria-label="Workspace navigation"
      >
        <div className="sidebar-brand-row">
          <Link href="/dashboard" onClick={() => setOpen(false)} className="studio-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
            <span>Carousel<span>Studio</span></span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <NavLinks items={items} onNavigate={() => setOpen(false)} />

        <div className="sidebar-account">
          <div className="account-avatar" aria-hidden="true">{initial}</div>
          <div className="account-copy"><strong>{name}</strong><span title={local ? undefined : email}>{local ? "Stored on this computer" : email}</span></div>
          {!local && <SignOutButton />}
        </div>
      </aside>

      <div className="shell-utility"><ShellThemeToggle /><div className="utility-avatar" title={local ? name : email}>{initial}</div></div>
      <main id="main-content" className="app-main">
        {children}
      </main>
    </div>
  );
}
