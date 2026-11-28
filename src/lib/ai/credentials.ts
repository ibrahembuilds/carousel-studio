import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { workspaceDirectory } from "@/lib/workspace/disk";
import { isPortableWorkspace } from "@/lib/workspace/mode";
import { requestWorkspaceIsLocal } from "@/lib/supabase/server";
import { workspaceStore } from "@/lib/workspace/store";
import { AI_PROVIDERS, type Provider } from "./providers";

const collection = "provider_keys";

export async function canStoreProviderKeys() {
  return isPortableWorkspace() || await requestWorkspaceIsLocal();
}

function encryptionKey() {
  if (isPortableWorkspace()) {
    const secret = process.env.STUDIO_SECRET;
    if (!secret || secret.length < 24) throw new Error("Set STUDIO_SECRET before saving provider keys in your deployment.");
    return createHash("sha256").update("carousel-provider-keys\0").update(secret).digest();
  }
  const directory = workspaceDirectory();
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const file = path.join(directory, ".provider-key");
  try { writeFileSync(file, randomBytes(32), { flag: "wx", mode: 0o600 }); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
  return readFileSync(file);
}

export async function providerKey(provider: Provider) {
  if (await canStoreProviderKeys()) {
    const record = await (await workspaceStore()).get(collection, provider);
    if (typeof record?.encrypted === "string") {
      const value = Buffer.from(record.encrypted, "base64url");
      const decrypt = createDecipheriv("aes-256-gcm", encryptionKey(), value.subarray(0, 12));
      decrypt.setAAD(Buffer.from(provider));
      decrypt.setAuthTag(value.subarray(12, 28));
      return Buffer.concat([decrypt.update(value.subarray(28)), decrypt.final()]).toString("utf8");
    }
  }
  return process.env[AI_PROVIDERS[provider].keyName]?.trim() || null;
}

export async function storeProviderKey(provider: Provider, key: string | null) {
  if (!(await canStoreProviderKeys())) throw new Error("Set provider keys in your hosting environment.");
  const workspace = await workspaceStore();
  if (key === null) return workspace.remove(collection, provider);
  const iv = randomBytes(12);
  const encrypt = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  encrypt.setAAD(Buffer.from(provider));
  const encoded = Buffer.concat([encrypt.update(key, "utf8"), encrypt.final()]);
  const encrypted = Buffer.concat([iv, encrypt.getAuthTag(), encoded]).toString("base64url");
  await workspace.write(collection, provider, { encrypted }, "replace");
}
