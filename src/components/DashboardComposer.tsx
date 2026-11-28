"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Link2, Sparkles } from "lucide-react";

export function DashboardComposer() {
  const router = useRouter();
  const [topic, setTopic] = useState("");

  function create() {
    const value = topic.trim();
    router.push(value ? `/new?topic=${encodeURIComponent(value)}` : "/new");
  }

  return (
    <section className="dashboard-composer" aria-label="Create a carousel">
      <div className="composer-field">
        <Sparkles size={18} aria-hidden="true" />
        <textarea
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") create();
          }}
          placeholder="What should people swipe through?"
          aria-label="Carousel topic"
          rows={3}
        />
      </div>
      <div className="composer-actions">
        <span><Link2 size={15} /> Paste an article or start with a rough idea</span>
        <button onClick={create}><span>Create carousel</span><ArrowUp size={17} /></button>
      </div>
    </section>
  );
}
