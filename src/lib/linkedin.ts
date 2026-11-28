import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";

export const linkedinCookie = "studio_linkedin";
export const linkedinStateCookie = "studio_linkedin_state";
export const linkedinScope = "openid profile w_member_social";
export const linkedinCallback = "/api/publish/linkedin/callback";

const connectionSchema = z.object({
  userId: z.string(), member: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string(), token: z.string().min(1), expiresAt: z.number(),
});
type Connection = z.infer<typeof connectionSchema>;

export function linkedinConfig() {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const secret = process.env.LINKEDIN_CLIENT_SECRET;
  return clientId && secret ? { clientId, secret } : null;
}

export function sealLinkedIn(connection: Connection, secret: string): string {
  const iv = randomBytes(12);
  const key = createHash("sha256").update(`carousel-studio-linkedin:${secret}`).digest();
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(connection), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

export function readLinkedIn(value: string | undefined, userId: string, secret: string): Connection | null {
  if (!value) return null;
  try {
    const packed = Buffer.from(value, "base64url");
    const key = createHash("sha256").update(`carousel-studio-linkedin:${secret}`).digest();
    const decipher = createDecipheriv("aes-256-gcm", key, packed.subarray(0, 12));
    decipher.setAuthTag(packed.subarray(12, 28));
    const decoded = Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]);
    const connection = connectionSchema.parse(JSON.parse(decoded.toString("utf8")));
    return connection.userId === userId && connection.expiresAt > Date.now() ? connection : null;
  } catch {
    return null;
  }
}

export async function connectLinkedIn(input: {
  code: string; redirectUri: string; clientId: string; secret: string; userId: string;
}): Promise<Connection> {
  const exchange = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code", code: input.code, redirect_uri: input.redirectUri,
      client_id: input.clientId, client_secret: input.secret,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!exchange.ok) throw new Error("LinkedIn could not authorize this connection.");
  const { access_token: token, expires_in: life } = await exchange.json();
  if (typeof token !== "string" || !Number.isFinite(life) || life <= 0) throw new Error("LinkedIn returned an invalid session.");
  const profile = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!profile.ok) throw new Error("LinkedIn could not verify the connected profile.");
  const { sub, name } = await profile.json();
  return connectionSchema.parse({
    userId: input.userId, member: sub, name: typeof name === "string" ? name.slice(0, 120) : "LinkedIn member",
    token, expiresAt: Date.now() + life * 1000,
  });
}

class LinkedInError extends Error {
  constructor(public status: number, step: string) {
    super(status === 401 ? "Your LinkedIn connection expired. Disconnect and connect again."
      : status === 403 ? "LinkedIn denied access. Check that the app has document publishing permission."
        : status === 429 ? "LinkedIn is limiting requests. Try again shortly."
          : `LinkedIn could not ${step} (${status}).`);
  }
}

export async function postLinkedInDocument(connection: Connection, pdf: ArrayBuffer, title: string, caption: string) {
  const author = `urn:li:person:${connection.member}`;
  const headers = {
    Authorization: `Bearer ${connection.token}`,
    "LinkedIn-Version": process.env.LINKEDIN_API_VERSION || "202609",
    "X-Restli-Protocol-Version": "2.0.0",
    "Content-Type": "application/json",
  };
  const base = "https://api.linkedin.com/rest";
  const signal = AbortSignal.timeout(52_000);
  const start = await fetch(`${base}/documents?action=initializeUpload`, {
    method: "POST", headers, signal, body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
  });
  if (!start.ok) throw new LinkedInError(start.status, "start the PDF upload");
  const { value } = await start.json();
  const uploadUrl = new URL(value.uploadUrl);
  if (uploadUrl.protocol !== "https:" || uploadUrl.port || uploadUrl.username || uploadUrl.password ||
      !["www.linkedin.com", "api.linkedin.com"].includes(uploadUrl.hostname) && !uploadUrl.hostname.endsWith(".licdn.com") ||
      typeof value.document !== "string" || !/^urn:li:document:[a-zA-Z0-9_-]+$/.test(value.document)) {
    throw new Error("LinkedIn returned an invalid upload destination.");
  }
  const upload = await fetch(uploadUrl, {
    method: "PUT", redirect: "error", signal, body: pdf,
    headers: { Authorization: headers.Authorization, "Content-Type": "application/pdf" },
  });
  if (!upload.ok) throw new LinkedInError(upload.status, "receive the PDF");
  let ready = false;
  for (let attempt = 0; attempt < 14; attempt++) {
    const asset = await fetch(`${base}/documents/${encodeURIComponent(value.document)}`, { headers, signal });
    if (!asset.ok) throw new LinkedInError(asset.status, "check the uploaded PDF");
    const state = (await asset.json()).status;
    if (state === "AVAILABLE") { ready = true; break; }
    if (state === "PROCESSING_FAILED") throw new Error("LinkedIn could not process the PDF. Try downloading and uploading it manually.");
    await new Promise((resolve) => setTimeout(resolve, 1800));
  }
  if (!ready) throw new Error("LinkedIn is still processing the PDF. Try again or download it to post manually.");
  let post: Response;
  try {
    post = await fetch(`${base}/posts`, {
      method: "POST", headers, signal,
      body: JSON.stringify({
        author, commentary: caption.replace(/[\\|{}@\[\]()<>*_~]/g, "\\$&"), visibility: "PUBLIC", lifecycleState: "PUBLISHED",
        distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
        content: { media: { title, id: value.document } }, isReshareDisabledByAuthor: false,
      }),
    });
  } catch {
    return { outcome: "unknown" as const };
  }
  if (post.status >= 500) return { outcome: "unknown" as const };
  if (!post.ok) throw new LinkedInError(post.status, "publish the post");
  const id = post.headers.get("x-restli-id");
  return { outcome: "published" as const, url: id && /^urn:li:(?:share|ugcPost):\d+$/.test(id) ? `https://www.linkedin.com/feed/update/${id}/` : null };
}
