import { neon } from "@neondatabase/serverless";
import type { Entry, WorkspaceStore } from "./store";

let ready: Promise<WorkspaceStore> | undefined;

export function postgresStore(): Promise<WorkspaceStore> {
  return ready ??= openPostgres().catch((error) => { ready = undefined; throw error; });
}

async function openPostgres(): Promise<WorkspaceStore> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("Connect a Neon database and set DATABASE_URL.");
  const sql = neon(url);
  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(180531823)`,
    sql`CREATE TABLE IF NOT EXISTS carousel_records (
      collection TEXT NOT NULL,
      key TEXT NOT NULL,
      value JSONB NOT NULL,
      PRIMARY KEY (collection, key)
    )`,
    sql`CREATE TABLE IF NOT EXISTS carousel_images (
      key TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      bytes BYTEA NOT NULL
    )`,
  ]);
  return {
    async list(collection) {
      return await sql`SELECT key, value FROM carousel_records WHERE collection = ${collection}` as Entry[];
    },
    async get(collection, key) {
      const [record] = await sql`SELECT value FROM carousel_records WHERE collection = ${collection} AND key = ${key}`;
      return record?.value ?? null;
    },
    async write(collection, key, value, mode) {
      const raw = JSON.stringify(value);
      const result = mode === "ignore"
        ? await sql`INSERT INTO carousel_records VALUES (${collection}, ${key}, ${raw}::jsonb) ON CONFLICT DO NOTHING RETURNING key`
        : await sql`INSERT INTO carousel_records VALUES (${collection}, ${key}, ${raw}::jsonb)
          ON CONFLICT (collection, key) DO UPDATE SET value = EXCLUDED.value RETURNING key`;
      return result.length > 0;
    },
    async patch(collection, key, changes) {
      const [record] = await sql`UPDATE carousel_records SET value = value || ${JSON.stringify(changes)}::jsonb
        WHERE collection = ${collection} AND key = ${key} RETURNING value`;
      return record?.value ?? null;
    },
    async remove(collection, key) {
      await sql.transaction([
        sql`DELETE FROM carousel_records WHERE collection = ${collection} AND key = ${key}`,
        ...(collection === "projects" ? [
          sql`UPDATE carousel_records SET value = jsonb_set(value, '{project_id}', 'null'::jsonb)
            WHERE collection = 'scheduled_posts' AND value->>'project_id' = ${key}`,
        ] : []),
      ]);
    },
    async getImage(key) {
      const [image] = await sql`SELECT mime, encode(bytes, 'base64') AS base64 FROM carousel_images WHERE key = ${key}`;
      return image ? { mime: image.mime, bytes: new Uint8Array(Buffer.from(image.base64, "base64")) } : null;
    },
    async addImage(key, mime, bytes) {
      const result = await sql`INSERT INTO carousel_images VALUES (${key}, ${mime}, decode(${Buffer.from(bytes).toString("base64")}, 'base64'))
        ON CONFLICT DO NOTHING RETURNING key`;
      return result.length > 0;
    },
  };
}
