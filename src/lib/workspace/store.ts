import { openWorkspace } from "./disk";

export type Entry = { key: string; value: Record<string, unknown> };
export type ImageAsset = { mime: string; bytes: Uint8Array<ArrayBuffer> };
type WriteMode = "replace" | "ignore";

export interface WorkspaceStore {
  list(collection: string): Promise<Entry[]>;
  get(collection: string, key: string): Promise<Entry["value"] | null>;
  write(collection: string, key: string, value: Entry["value"], mode: WriteMode): Promise<boolean>;
  patch(collection: string, key: string, changes: Entry["value"]): Promise<Entry["value"] | null>;
  remove(collection: string, key: string): Promise<void>;
  getImage(key: string): Promise<ImageAsset | null>;
  addImage(key: string, mime: string, bytes: Uint8Array): Promise<boolean>;
}

function unpack(row: unknown): Entry["value"] | null {
  if (!row) return null;
  return JSON.parse((row as { value: string }).value);
}

const disk: WorkspaceStore = {
  async list(collection) {
    const query = openWorkspace().prepare("SELECT key, value FROM workspace_records WHERE collection = ?");
    const rows = query.all(collection) as { key: string; value: string }[];
    return rows.map((entry) => ({ key: entry.key, value: JSON.parse(entry.value) }));
  },
  async get(collection, key) {
    return unpack(openWorkspace().prepare("SELECT value FROM workspace_records WHERE collection = ? AND key = ?").get(collection, key));
  },
  async write(collection, key, value, mode) {
    const action = mode === "ignore" ? "DO NOTHING" : "DO UPDATE SET value = excluded.value";
    return Boolean(openWorkspace().prepare(
      `INSERT INTO workspace_records VALUES (?, ?, ?) ON CONFLICT(collection, key) ${action}`,
    ).run(collection, key, JSON.stringify(value)).changes);
  },
  async patch(collection, key, changes) {
    const db = openWorkspace();
    // A shallow field update preserves other settings and replaces whole slide snapshots.
    const args = Object.entries(changes).flatMap(([field, value]) => [`$.${field}`, JSON.stringify(value)]);
    if (!args.length) return disk.get(collection, key);
    const fields = Object.keys(changes).map(() => "?, json(?)").join(", ");
    return unpack(db.prepare(
      `UPDATE workspace_records SET value = json_set(value, ${fields}) WHERE collection = ? AND key = ? RETURNING value`,
    ).get(...args, collection, key));
  },
  async remove(collection, key) {
    const db = openWorkspace();
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("DELETE FROM workspace_records WHERE collection = ? AND key = ?").run(collection, key);
      if (collection === "projects") db.prepare(
        "UPDATE workspace_records SET value = json_set(value, '$.project_id', NULL) WHERE collection = 'scheduled_posts' AND json_extract(value, '$.project_id') = ?",
      ).run(key);
      db.exec("COMMIT");
    } catch (failure) {
      db.exec("ROLLBACK");
      throw failure;
    }
  },
  async getImage(key) {
    return (openWorkspace().prepare("SELECT mime, bytes FROM workspace_images WHERE key = ?").get(key) as ImageAsset | undefined) ?? null;
  },
  async addImage(key, mime, bytes) {
    return Boolean(openWorkspace().prepare("INSERT OR IGNORE INTO workspace_images VALUES (?, ?, ?)").run(key, mime, bytes).changes);
  },
};

export function workspaceStore(): Promise<WorkspaceStore> {
  if (process.env.NEXT_PUBLIC_STUDIO_STORAGE !== "postgres") return Promise.resolve(disk);
  return import("./postgres").then(({ postgresStore }) => postgresStore());
}
