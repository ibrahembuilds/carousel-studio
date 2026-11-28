import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  connectLinkedIn, linkedinCallback, linkedinConfig, linkedinCookie, linkedinScope, linkedinStateCookie,
  postLinkedInDocument, readLinkedIn, sealLinkedIn,
} from "@/lib/linkedin";
import { MAX_LINKEDIN_PDF_BYTES } from "@/lib/publishing";
import { workspaceOrigin } from "@/lib/workspace/auth";

export const maxDuration = 60;
type Context = { params: Promise<{ action: string }> };
const uuid = z.string().uuid();
const stateSchema = z.object({ nonce: z.string(), userId: uuid, project: uuid.optional() });

function browserOrigin(request: NextRequest) {
  return process.env.LINKEDIN_REDIRECT_ORIGIN ? new URL(process.env.LINKEDIN_REDIRECT_ORIGIN).origin : workspaceOrigin(request);
}

function cookieOptions(request: NextRequest, maxAge: number) {
  return { httpOnly: true, sameSite: "lax" as const, secure: browserOrigin(request).startsWith("https:"), path: "/api/publish/linkedin", maxAge };
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function workspace(request: NextRequest, status: string, project?: string) {
  const target = new URL("/publish", browserOrigin(request));
  if (project) target.searchParams.set("project", project);
  target.searchParams.set("linkedin", status);
  return NextResponse.redirect(target);
}

export async function GET(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const config = linkedinConfig();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "Sign in to connect LinkedIn." }, 401);
  if (action === "status") {
    const connection = config && readLinkedIn(request.cookies.get(linkedinCookie)?.value, user.id, config.secret);
    return json({ configured: Boolean(config), account: connection ? connection.name : null });
  }
  if (!config) return workspace(request, "unavailable");
  const redirectUri = new URL(linkedinCallback, browserOrigin(request)).href;
  if (action === "connect") {
    const wanted = uuid.safeParse(request.nextUrl.searchParams.get("project"));
    const project = wanted.success ? wanted.data : undefined;
    const nonce = randomBytes(32).toString("base64url");
    const auth = new URL("https://www.linkedin.com/oauth/v2/authorization");
    auth.search = new URLSearchParams({
      response_type: "code", client_id: config.clientId, redirect_uri: redirectUri,
      state: nonce, scope: linkedinScope,
    }).toString();
    const response = NextResponse.redirect(auth);
    response.cookies.set(linkedinStateCookie, JSON.stringify({ nonce, userId: user.id, project }), cookieOptions(request, 600));
    return response;
  }
  if (action === "callback") {
    let state: z.infer<typeof stateSchema> | undefined;
    try { state = stateSchema.parse(JSON.parse(request.cookies.get(linkedinStateCookie)?.value ?? "")); }
    catch { return workspace(request, "expired"); }
    const code = request.nextUrl.searchParams.get("code");
    const nonce = request.nextUrl.searchParams.get("state");
    const valid = state.userId === user.id && state.nonce === nonce;
    if (!valid) return workspace(request, "expired");
    let response = workspace(request, "cancelled", state.project);
    if (code) {
      try {
        const connection = await connectLinkedIn({ ...config, code, redirectUri, userId: user.id });
        response = workspace(request, "connected", state.project);
        const tokenCookie = sealLinkedIn(connection, config.secret);
        if (tokenCookie.length > 3700) throw new Error("LinkedIn session exceeds cookie capacity.");
        response.cookies.set(linkedinCookie, tokenCookie, cookieOptions(request, Math.floor((connection.expiresAt - Date.now()) / 1000)));
      } catch {
        response = workspace(request, "failed", state.project);
      }
    }
    response.cookies.set(linkedinStateCookie, "", cookieOptions(request, 0));
    return response;
  }
  return json({ error: "Unknown publishing action." }, 404);
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if ((await params).action !== "status" || request.headers.get("origin") !== browserOrigin(request)) return json({ error: "Invalid request." }, 403);
  const response = json({ account: null });
  response.cookies.set(linkedinCookie, "", cookieOptions(request, 0));
  response.cookies.set(linkedinStateCookie, "", cookieOptions(request, 0));
  return response;
}

export async function POST(request: NextRequest, { params }: Context) {
  if ((await params).action !== "post" || request.headers.get("origin") !== browserOrigin(request)) return json({ error: "Invalid request." }, 403);
  const config = linkedinConfig();
  if (!config) return json({ error: "Direct LinkedIn publishing is unavailable. Download the PDF to post it." }, 503);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const connection = user && readLinkedIn(request.cookies.get(linkedinCookie)?.value, user.id, config.secret);
  if (!connection) return json({ error: "Connect LinkedIn before publishing." }, 401);
  if (Number(request.headers.get("content-length")) > MAX_LINKEDIN_PDF_BYTES + 20_000) return json({ error: "This PDF is too large to publish from Studio." }, 413);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const project = uuid.safeParse(form?.get("project"));
  const caption = z.string().trim().max(3000).safeParse(form?.get("caption"));
  if (!project.success || !caption.success || !(file instanceof File) || file.type !== "application/pdf" || file.size > MAX_LINKEDIN_PDF_BYTES ||
      await file.slice(0, 5).text() !== "%PDF-") return json({ error: "Select a carousel and enter a caption of up to 3,000 characters." }, 400);
  const { data, error } = await supabase.from("projects").select("title").eq("id", project.data).eq("user_id", user.id).maybeSingle();
  if (error || !data) return json({ error: "The carousel could not be opened." }, 404);
  try {
    const title = data.title.trim().slice(0, 100) || "Carousel";
    return json(await postLinkedInDocument(connection, await file.arrayBuffer(), title, caption.data.replace(/\r\n?/g, "\n")));
  } catch (error) {
    return json({ error: error instanceof Error && error.name !== "TimeoutError" && !(error instanceof TypeError)
      ? error.message : "LinkedIn could not prepare the PDF. Try again or download it to post manually." }, 502);
  }
}
