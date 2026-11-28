import { NextRequest, NextResponse } from "next/server";
import { checkPassword, hasWorkspaceSession, mintWorkspaceSession, sameOrigin, sessionSeconds, workspaceCookie, workspaceOrigin, workspacePassword } from "@/lib/workspace/auth";
import { isPortableWorkspace } from "@/lib/workspace/mode";

function options(request: NextRequest) {
  return { httpOnly: true, secure: workspaceOrigin(request).startsWith("https:"), sameSite: "lax" as const, path: "/" };
}

export function GET(request: NextRequest) {
  const signedIn = isPortableWorkspace() && sameOrigin(request) && hasWorkspaceSession(request.cookies.get(workspaceCookie)?.value);
  return new Response(null, { status: signedIn ? 204 : 401, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isPortableWorkspace() || !sameOrigin(request)) return new Response(null, { status: 403 });
  if (!workspacePassword()) return NextResponse.json({ error: "Set STUDIO_PASSWORD to a generated password of at least 24 characters." }, { status: 503 });
  const data = await request.json().catch(() => null);
  if (typeof data?.password !== "string" || data.password.length > 1024 || !checkPassword(data.password)) {
    return NextResponse.json({ error: "That password did not open this workspace." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(workspaceCookie, mintWorkspaceSession(), { ...options(request), maxAge: sessionSeconds });
  return response;
}

export function DELETE(request: NextRequest) {
  if (!isPortableWorkspace() || !sameOrigin(request)) return new Response(null, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(workspaceCookie, "", { ...options(request), maxAge: 0 });
  return response;
}
