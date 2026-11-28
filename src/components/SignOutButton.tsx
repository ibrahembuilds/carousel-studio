"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isPortableWorkspace } from "@/lib/workspace/mode";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        if (isPortableWorkspace()) {
          await fetch("/api/workspace/session", { method: "DELETE" });
          window.location.assign("/login");
          return;
        }
        await createClient().auth.signOut();
        router.push("/login");
        router.refresh();
      }}
      className="account-signout"
      title="Sign out"
    >
      <LogOut size={15} /> <span>Sign out</span>
    </button>
  );
}
