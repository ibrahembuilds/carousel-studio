import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { WorkspacePasswordForm } from "@/components/WorkspacePasswordForm";
import { authDestination } from "@/lib/authDestination";
import { isPortableWorkspace } from "@/lib/workspace/mode";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (isPortableWorkspace()) return <WorkspacePasswordForm next={authDestination((await searchParams).next ?? null)} />;
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
