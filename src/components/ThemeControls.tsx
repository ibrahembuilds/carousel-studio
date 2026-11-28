"use client";

import { useEffect, useState } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export type ThemeChoice = "light" | "dark" | "system";

function applyTheme(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.dataset.themeChoice = choice;
}

export function ThemeControls() {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    const saved = (localStorage.getItem("carousel-theme") as ThemeChoice | null) ?? "system";
    setChoice(saved); applyTheme(saved);
    const media = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => saved === "system" && applyTheme("system");
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const options = [
    { id: "light" as const, label: "Light", icon: Sun },
    { id: "dark" as const, label: "Dark", icon: Moon },
    { id: "system" as const, label: "System", icon: Laptop },
  ];

  return <div className="theme-choice" aria-label="Color theme">{options.map(({ id, label, icon: Icon }) => <button key={id} aria-pressed={choice === id} onClick={() => { setChoice(id); localStorage.setItem("carousel-theme", id); applyTheme(id); }} className={cn(choice === id && "active")}><Icon size={17} /><span>{label}</span></button>)}</div>;
}

export function ShellThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("carousel-theme", next ? "dark" : "light");
    applyTheme(next ? "dark" : "light");
  }

  return (
    <button className="shell-theme-toggle" onClick={toggle} aria-label={`Switch to ${dark ? "light" : "dark"} mode`} title={`Switch to ${dark ? "light" : "dark"} mode`}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
