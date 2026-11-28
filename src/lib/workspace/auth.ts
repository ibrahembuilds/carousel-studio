import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const workspaceCookie = "carousel_workspace";
export const sessionSeconds = 7 * 24 * 60 * 60;

export function workspacePassword() {
  const password = process.env.STUDIO_PASSWORD;
  return password && password.length >= 24 ? password : undefined;
}

function sign(value: string, scope: string) {
  const password = workspacePassword();
  if (!password) return "";
  return createHmac("sha256", process.env.STUDIO_SECRET || password)
    .update(`carousel-studio:${scope}:`).update(password).update("\0").update(value).digest("base64url");
}

function matches(a: string, b: string) {
  return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function checkPassword(value: string) {
  const password = workspacePassword();
  return Boolean(password && matches(sign(value, "password"), sign(password, "password")));
}

export function mintWorkspaceSession() {
  const value = `${Date.now() + sessionSeconds * 1000}.${randomBytes(24).toString("base64url")}`;
  return `${value}.${sign(value, "session")}`;
}

export function hasWorkspaceSession(cookie?: string | null) {
  if (!cookie || !workspacePassword()) return false;
  const match = /^(\d{13})\.([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{43})$/.exec(cookie);
  return Boolean(match && Number(match[1]) > Date.now() && matches(sign(`${match[1]}.${match[2]}`, "session"), match[3]));
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  return origin === workspaceOrigin(request);
}

export function workspaceOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // Next.js can normalize loopback request URLs to localhost internally.
  if (host && /^(?:[a-z\d.-]+|\[[a-f\d:]+\])(?::\d+)?$/i.test(host)) {
    url.port = "";
    url.host = host;
  }
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded === "https" || forwarded === "http") url.protocol = `${forwarded}:`;
  return url.origin;
}
