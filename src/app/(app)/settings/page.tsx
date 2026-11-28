"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Brush, CheckCircle2, Compass, Palette, Search, ShieldCheck, Sparkles } from "lucide-react";
import { ThemeControls } from "@/components/ThemeControls";
import { ModelRoutingCard } from "@/components/ModelRoutingCard";
import { SignatureCard } from "@/components/SignatureCard";
import { isLocalWorkspace } from "@/lib/workspace/mode";

export default function SettingsPage() {
  const [local, setLocal] = useState(false);
  useEffect(() => { setLocal(isLocalWorkspace(window.location.host)); }, []);

  function restartOnboarding() {
    localStorage.removeItem("carousel-onboarding-complete");
    document.cookie = "carousel_onboarded=; path=/; max-age=0";
  }

  return <div className="settings-page">
    <header className="settings-heading"><span>Workspace</span><h1>Settings</h1><p>Make the studio feel like yours. The creative engine handles the rest.</p></header>
    <div className="settings-grid">
      <section className="settings-card settings-appearance"><div className="settings-icon"><Brush size={19} /></div><div><h2>Appearance</h2><p>Choose how the whole workspace looks on this device.</p></div><ThemeControls /></section>
      <section className="settings-card"><div className="settings-icon"><Palette size={19} /></div><div className="settings-copy"><h2>Brand identity</h2><p>Keep colors, typography, logo, and writing voice consistent across every carousel.</p></div><Link href="/brand" className="settings-link">Open brand kit <ArrowRight size={15} /></Link></section>
      <section className="settings-card"><div className="settings-icon"><Compass size={19} /></div><div className="settings-copy"><h2>First-run tour</h2><p>Run the guided setup again or show it to a teammate using the studio for the first time.</p></div><Link href="/onboarding" onClick={restartOnboarding} className="settings-link">Restart onboarding <ArrowRight size={15} /></Link></section>
      <section className="settings-card"><div className="settings-icon"><ShieldCheck size={19} /></div><div className="settings-copy"><h2>Workspace storage</h2><p>{local ? "Projects, images and workspace settings save to this computer." : "Projects save to your account and remain editable after export."}</p></div>{local ? <Link href="/setup" className="settings-link">View data folder <ArrowRight size={15} /></Link> : <span className="settings-ready"><CheckCircle2 size={15} /> Ready</span>}</section>
      <SignatureCard />
      <ModelRoutingCard />
      <section className="settings-card"><div className="settings-icon"><Sparkles size={19} /></div><div className="settings-copy"><h2>Connect your AI assistant</h2><p>Use Claude, ChatGPT or Codex to draft carousels through MCP.</p></div><Link href="/connect" className="settings-link">MCP setup <ArrowRight size={15} /></Link></section>
    </div>
    <section className="settings-capabilities"><div><Sparkles size={18} /><span><strong>Creation</strong><small>Copy, icons, data stories, and editable layouts</small></span></div><div><Search size={18} /><span><strong>Research</strong><small>Optional current-source checks when enabled</small></span></div><div><Palette size={18} /><span><strong>Design</strong><small>Templates, blank canvas, and brand presets</small></span></div></section>
  </div>;
}
