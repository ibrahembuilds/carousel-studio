import { randomUUID } from "node:crypto";
import { z } from "zod";
import { projectDataSchema } from "@/lib/templates/schema";
import { workspaceStore } from "./store";
import { isPortableWorkspace, localApiPath, localUserId } from "./mode";

const uuid = z.string().uuid();
const stamp = z.string().datetime();
const task = z.enum(["write", "research", "image", "edit"]);
const base = { id: uuid, user_id: uuid, created_at: stamp };
const collections = {
  projects: z.object({
    ...base, title: z.string().max(500), platform: z.string().max(40),
    width: z.number().int().positive().max(4800), height: z.number().int().positive().max(4800),
    template_id: z.string().nullish(), data: projectDataSchema, updated_at: stamp,
  }),
  brand_kits: z.object({
    ...base, name: z.string().max(200), colors: z.array(z.string().max(24)).max(40),
    fonts: z.record(z.string(), z.string()), logo_url: z.string().nullish(), voice: z.string().nullish(),
  }),
  scheduled_posts: z.object({
    ...base, project_id: uuid.nullable(), platforms: z.array(z.string()), caption: z.string().nullish(),
    scheduled_at: stamp, status: z.string(),
  }),
  model_routing: z.object({ user_id: uuid, task, model: z.string().max(180) }),
  profiles: z.object({ id: uuid, signature: z.object({
    name: z.string().optional(), handle: z.string().optional(), tagline: z.string().optional(), logoUrl: z.string().nullish(),
  }).nullable() }),
  generations: z.object({
    ...base, task, model: z.string(), status: z.enum(["success", "error"]),
    prompt_tokens: z.number().nullish(), completion_tokens: z.number().nullish(), error: z.string().nullish(),
  }),
};

type Collection = keyof typeof collections;
type Row = Record<string, unknown>;
const MAX_IMAGE_BYTES = isPortableWorkspace() ? 4_000_000 : 20 * 1024 * 1024;
const MAX_RECORD_BYTES = isPortableWorkspace() ? 4_000_000 : 8 * 1024 * 1024;
const requestFields = new Set(["select", "order", "limit", "on_conflict"]);

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

class RequestError extends Error {
  constructor(message: string, readonly status = 400, readonly code = "LOCAL_STORAGE") { super(message); }
}

// Limit the local transport to the collections and query operations the app uses.
async function records(request: Request, collection: Collection, url: URL) {
  const schema = collections[collection];
  const columns = Object.keys(schema.shape);
  const filters = [...url.searchParams].filter(([field]) => !requestFields.has(field));
  if (filters.some(([field, value]) => !columns.includes(field) || !value.startsWith("eq."))) {
    throw new RequestError("Unsupported workspace filter.");
  }
  const projection = url.searchParams.get("select");
  const selected = projection && projection !== "*" ? projection.split(",") : columns;
  if (selected.some((field) => !columns.includes(field))) throw new RequestError("Unknown workspace field.");
  const [sort, direction] = url.searchParams.get("order")?.split(".") ?? [];
  if (sort && (!columns.includes(sort) || !["asc", "desc"].includes(direction))) throw new RequestError("Unsupported workspace order.");
  const method = request.method;
  const readOnly = method === "GET" || method === "HEAD";
  if (["PATCH", "DELETE"].includes(method) && !filters.length) throw new RequestError("Choose a record to change.");
  let input: Row = {};
  if (method === "POST" || method === "PATCH") {
    if (Number(request.headers.get("content-length")) > MAX_RECORD_BYTES) throw new RequestError("This project is too large.", 413);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > MAX_RECORD_BYTES) throw new RequestError("This project is too large.", 413);
    const row = z.record(z.string(), z.unknown()).safeParse(JSON.parse(raw));
    if (!row.success) throw new RequestError("Invalid workspace record.");
    input = row.data;
  }
  const store = await workspaceStore();
  if (collection === "profiles" && (readOnly || method === "PATCH")) {
    await store.write(collection, localUserId, { id: localUserId, signature: null }, "ignore");
  }
  const matching = async () => (await store.list(collection)).filter(({ value }) =>
    filters.every(([field, expected]) => String(value[field]) === expected.slice(3)));
  const validate = (row: Row) => {
    const result = schema.safeParse(row);
    if (!result.success) throw new RequestError("This workspace record contains an invalid value.");
    return result.data;
  };
  const prefer = request.headers.get("prefer") ?? "";
  let rows: Row[] = [];
  if (readOnly) {
    rows = (await matching()).map(({ value }) => value);
  } else if (method === "POST") {
    const now = new Date().toISOString();
    const candidate = validate({
      id: collection === "profiles" ? localUserId : input.id ?? randomUUID(),
      created_at: now, updated_at: now, status: "scheduled", ...input, user_id: localUserId,
    });
    const key = "id" in candidate ? candidate.id : candidate.task;
    const added = await store.write(collection, key, candidate, prefer.includes("merge-duplicates") ? "replace" : "ignore");
    if (!added && !prefer.includes("ignore-duplicates")) throw new RequestError("That record already exists.", 409, "23505");
    if (added) rows.push(candidate);
  } else if (method === "PATCH") {
    for (const { key, value } of await matching()) {
      const next = validate({ ...value, ...input, id: value.id, user_id: localUserId });
      const changes = Object.fromEntries(Object.entries(next).filter(([field]) =>
        Object.hasOwn(input, field) && !["id", "user_id", "task"].includes(field)));
      const patched = await store.patch(collection, key, changes);
      if (patched) rows.push(patched);
    }
  } else if (method === "DELETE") {
    for (const { key } of await matching()) await store.remove(collection, key);
  } else {
    throw new RequestError("Unsupported workspace operation.", 405);
  }
  if (sort) rows.sort((a, b) => String(a[sort] ?? "").localeCompare(String(b[sort] ?? "")) * (direction === "desc" ? -1 : 1));
  const count = rows.length;
  const limit = url.searchParams.get("limit");
  if (limit !== null) rows = rows.slice(0, Math.max(0, Number(limit)));
  const headers = { "Cache-Control": "no-store", "Content-Range": rows.length ? `0-${rows.length - 1}/${count}` : `*/${count}` };
  if (method === "HEAD" || (!readOnly && !prefer.includes("return=representation"))) {
    return new Response(null, { status: method === "HEAD" ? 200 : 204, headers });
  }
  const projected = rows.map((row) => Object.fromEntries(selected.map((field) => [field, row[field] ?? null])));
  if (request.headers.get("accept")?.includes("application/vnd.pgrst.object+json")) {
    if (projected.length !== 1) return json({ message: `The result contains ${projected.length} rows`, details: `Results contain ${projected.length} rows`, code: "PGRST116" }, 406);
    return Response.json(projected[0], { headers });
  }
  return Response.json(projected, { headers });
}

function imageMime(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (/^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6))) return "image/gif";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (/^ftypavi[fs]$/.test(bytes.toString("ascii", 4, 12))) return "image/avif";
  return null;
}

async function images(request: Request, pieces: string[]) {
  const publicImage = pieces[0] === "public";
  const [bucket, user, ...name] = publicImage ? pieces.slice(1) : pieces;
  if (!["brand-assets", "generated-images"].includes(bucket) || user !== localUserId || !name.length ||
      name.some((piece) => !/^[a-zA-Z0-9_.-]+$/.test(piece) || piece === ".." || piece === ".")) {
    throw new RequestError("Image not found.", 404);
  }
  const id = [user, ...name].join("/");
  const key = `${bucket}/${id}`;
  const store = await workspaceStore();
  if (request.method === "GET" && publicImage) {
    const image = await store.getImage(key);
    if (!image) throw new RequestError("Image not found.", 404);
    return new Response(image.bytes, { headers: {
      "Content-Type": image.mime, "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin",
    } });
  }
  if (request.method !== "POST" || publicImage) throw new RequestError("Unsupported image operation.", 405);
  const sizeMessage = `Choose an image under ${isPortableWorkspace() ? 4 : 20} MB.`;
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 8192) throw new RequestError(sizeMessage, 413);
  const multipart = request.headers.get("content-type")?.startsWith("multipart/form-data");
  const file = multipart ? [...(await request.formData()).values()].find((value) => value instanceof Blob) : null;
  const bytes = Buffer.from(await (file || request).arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new RequestError(sizeMessage, 413);
  const mime = imageMime(bytes);
  if (!mime) throw new RequestError("Choose a PNG, JPEG, WebP, GIF or AVIF image.", 415);
  if (!(await store.addImage(key, mime, bytes))) throw new RequestError("That image already exists.", 409);
  return json({ Key: key, Id: id }, 201);
}

export async function localTransport(request: Request) {
  try {
    const url = new URL(request.url);
    const parts = url.pathname.slice(localApiPath.length).split("/").filter(Boolean).map(decodeURIComponent);
    const [service, version, table, ...remaining] = parts;
    if (service === "storage" && version === "v1" && table === "object") return await images(request, remaining);
    if (service === "rest" && version === "v1" && Object.hasOwn(collections, table) && !remaining.length) {
      return await records(request, table as Collection, url);
    }
    return json({ message: "Workspace route not found." }, 404);
  } catch (error) {
    if (error instanceof RequestError) return json({ message: error.message, code: error.code }, error.status);
    if (error instanceof SyntaxError) return json({ message: "Invalid workspace data." }, 400);
    console.error("Workspace storage operation failed:", error instanceof Error ? error.name : "Unknown error");
    return json({ message: "Could not access workspace storage. Check your storage settings." }, 500);
  }
}
