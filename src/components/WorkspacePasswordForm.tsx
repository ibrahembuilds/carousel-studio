"use client";

import { useState, type FormEvent } from "react";

export function WorkspacePasswordForm({ next }: { next: string }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/workspace/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      window.location.assign(next);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not open your workspace.");
      setBusy(false);
    }
  }
  return <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 px-6">
    <h1 className="text-3xl font-semibold">Open your workspace</h1>
    <p>Enter the password set for this deployment.</p>
    <form className="grid gap-3" onSubmit={submit}>
      <label className="grid gap-2">Workspace password
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-[var(--studio-line)] px-3 py-2" />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white">{busy ? "Opening…" : "Open workspace"}</button>
    </form>
  </main>;
}
