"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { authDestination } from "@/lib/authDestination";
import { StudioWordmark } from "@/components/StudioWordmark";
import styles from "./AuthForm.module.css";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const params = useSearchParams();
  const signup = mode === "signup";
  const next = authDestination(params.get("next"), signup ? "/new" : "/dashboard");
  const target = new URL(next, "https://studio.invalid");
  const topic = target.pathname === "/start" ? target.searchParams.get("topic") : null;
  const switchPath = signup ? "/login" : "/signup";
  const switchHref = params.has("next") ? `${switchPath}?next=${encodeURIComponent(next)}` : switchPath;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error"));
  const [notice, setNotice] = useState<string | null>(null);

  function callbackUrl() {
    const url = new URL("/auth/callback", location.origin);
    url.searchParams.set("next", next);
    return url.toString();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const auth = createClient().auth;
      if (signup) {
        const { data, error } = await auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl() } });
        if (error) throw error;
        if (!data.session) {
          setNotice("Check your email. Open the confirmation link to continue.");
          return;
        }
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError(null);
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google", options: { redirectTo: callbackUrl() },
      });
      if (error) throw error;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <StudioWordmark />
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        {topic && <aside className={styles.brief}><strong>Your carousel topic</strong><p>{topic}</p></aside>}
        <form onSubmit={submit}>
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" name="email" autoComplete="email" type="email" spellCheck={false} required
            value={email} onChange={event => setEmail(event.target.value)} />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" name="password" autoComplete={signup ? "new-password" : "current-password"}
            type="password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} />
          {error && <p role="alert" className={styles.error}>{error}</p>}
          {notice && <p role="status" className={styles.notice}>{notice}</p>}
          <button className={styles.primary} disabled={busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            {signup ? "Create account" : "Sign in"} <ArrowRight size={15} />
          </button>
        </form>
        <div className={styles.or}>or</div>
        <button className={styles.google} type="button" onClick={google} disabled={busy}>Continue with Google</button>
        <p className={styles.switch}>{signup ? "Already have an account?" : "New to Carousel Studio?"} <Link href={switchHref}>{signup ? "Sign in" : "Create an account"}</Link></p>
      </div>
    </main>
  );
}
