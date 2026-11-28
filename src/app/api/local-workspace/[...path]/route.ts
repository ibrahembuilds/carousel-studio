import { localApiPath, isLocalWorkspace, isPortableWorkspace } from "@/lib/workspace/mode";
import { hasWorkspaceSession, sameOrigin, workspaceCookie } from "@/lib/workspace/auth";
import type { NextRequest } from "next/server";
import { localTransport } from "@/lib/workspace/transport";

function handle(request: NextRequest) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  if (isPortableWorkspace()) {
    if (!hasWorkspaceSession(request.cookies.get(workspaceCookie)?.value)) return new Response(null, { status: 401 });
  } else if (!isLocalWorkspace(host) || !isLocalWorkspace(url.host)) return new Response(null, { status: 404 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const asset = request.method === "GET" && url.pathname.startsWith(`${localApiPath}/storage/v1/object/public/`);
  if (!asset && request.headers.get("x-studio-local") !== "1") return new Response(null, { status: 403 });
  return localTransport(request);
}

export const GET = handle;
export const HEAD = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
