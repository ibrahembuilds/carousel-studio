import { z } from "zod";
import { timingSafeEqual } from "node:crypto";
import { buildImportedProject, carouselImport } from "@/lib/templates/import";
import { PLATFORMS } from "@/lib/templates/platforms";
import { PLAYBOOKS } from "@/lib/templates/playbooks";
import { isLocalWorkspace, isPortableWorkspace, localUserId } from "@/lib/workspace/mode";
import { sameOrigin, workspaceOrigin } from "@/lib/workspace/auth";
import { workspaceStore } from "@/lib/workspace/store";

const draftInput = {
  type: "object", additionalProperties: false, required: ["title", "platform", "slides"],
  properties: {
    title: { type: "string", maxLength: 100 },
    platform: { type: "string", enum: PLATFORMS.map((platform) => platform.id) },
    goal: { type: "string", enum: Object.keys(PLAYBOOKS) },
    caption: { type: "string", maxLength: 2000 },
    slides: { type: "array", minItems: 3, maxItems: 12, items: {
      type: "object", additionalProperties: false, required: ["headline"],
      properties: { headline: { type: "string", maxLength: 135 }, body: { type: "string", maxLength: 350 }, cta: { type: "string", maxLength: 260 } },
    } },
  },
};

const tools = [
  { name: "list_carousel_formats", description: "List Carousel Studio platform IDs, slide limits and goals.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: "prepare_carousel", description: "Turn finished copy into an editable Carousel Studio draft link. Write all slides first and include one CTA on the final slide. Return the supplied editor link to the user. This tool formats text and leaves image generation to the assistant or Studio editor.",
    inputSchema: draftInput, annotations: { readOnlyHint: true } },
];
const saveTool = {
  name: "save_carousel", description: "Save a complete editable carousel to the user's private Carousel Studio workspace. Ask before saving and give the user the editor link.",
  inputSchema: draftInput, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
};
const rpc = z.object({ jsonrpc: z.literal("2.0"), id: z.union([z.string(), z.number()]).optional(), method: z.string(),
  params: z.record(z.string(), z.unknown()).optional() });
const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];

function canSave(request: Request) {
  if (isLocalWorkspace(request.headers.get("host")) && isLocalWorkspace(new URL(request.url).host)) return true;
  if (!isPortableWorkspace()) return false;
  const expected = process.env.STUDIO_MCP_TOKEN;
  const actual = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!expected || expected.length < 24 || !actual) return false;
  const given = Buffer.from(actual);
  const target = Buffer.from(expected);
  return given.length === target.length && timingSafeEqual(given, target);
}

function response(id: string | number | null, outcome: { result: unknown } | { error: { code: number; message: string } }) {
  return Response.json({ jsonrpc: "2.0", id, ...outcome }, { headers: { "Cache-Control": "no-store" } });
}

function result(value: object) {
  return { structuredContent: value, content: [{ type: "text", text: JSON.stringify(value) }] };
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length")) > 40_000) return new Response(null, { status: 413 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 40_000) return new Response(null, { status: 413 });
  let data: unknown;
  try { data = JSON.parse(raw); }
  catch { return response(null, { error: { code: -32700, message: "Invalid JSON." } }); }
  const message = rpc.safeParse(data);
  if (!message.success) return response(null, { error: { code: -32600, message: "Invalid MCP request." } });
  const { id, method, params } = message.data;
  if (id === undefined) return new Response(null, { status: 202 });
  const origin = workspaceOrigin(request);
  if (method === "initialize") return response(id, { result: {
    protocolVersion: versions.find((version) => version === params?.protocolVersion) ?? versions[0],
    capabilities: { tools: {} }, serverInfo: { name: "carousel-studio", version: "1.0.0" },
  } });
  if (method === "ping") return response(id, { result: {} });
  if (method === "tools/list") return response(id, { result: { tools: canSave(request) ? [...tools, saveTool] : tools } });
  if (method !== "tools/call") return response(id, { error: { code: -32601, message: "Method not supported." } });
  if (params?.name === "list_carousel_formats") return response(id, { result: result({
    platforms: PLATFORMS, goals: Object.entries(PLAYBOOKS).map(([id, goal]) => ({ id, name: goal.name, beats: goal.beats })),
  }) });
  const save = params?.name === saveTool.name;
  if ((save && !canSave(request)) || (!save && params?.name !== "prepare_carousel")) {
    return response(id, { error: { code: -32602, message: "Tool unavailable for this connection." } });
  }
  const input = carouselImport.safeParse(params?.arguments);
  if (!input.success) return response(id, { result: { ...result({ error: input.error.issues[0]?.message }), isError: true } });
  try {
    if (save) {
      const project = buildImportedProject(input.data);
      const stamp = new Date().toISOString();
      await (await workspaceStore()).write("projects", project.id, { ...project,
        user_id: localUserId, created_at: stamp, updated_at: stamp }, "ignore");
      return response(id, { result: result({ title: project.title, editorUrl: `${origin}/editor/${project.id}` }) });
    }
    const fragment = Buffer.from(JSON.stringify(input.data)).toString("base64url");
    return response(id, { result: result({ title: input.data.title, editorUrl: `${origin}/try#carousel=${fragment}` }) });
  } catch {
    return response(id, { result: { ...result({ error: "Could not save this carousel." }), isError: true } });
  }
}

export function GET() { return new Response(null, { status: 405, headers: { Allow: "POST" } }); }
