import { mkdirSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";

export const workspaceDirectory = () => path.resolve(process.env.STUDIO_DATA_DIR || ".studio-data");

let database: DatabaseSync | undefined;

export function openWorkspace() {
  if (database) return database;
  const sqlite = process.getBuiltinModule?.("node:sqlite") as typeof import("node:sqlite") | undefined;
  if (!sqlite) throw new Error("Local storage requires Node.js 22.13 or later.");
  const folder = workspaceDirectory();
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const opened = new sqlite.DatabaseSync(path.join(folder, "workspace.sqlite"));
  try {
    opened.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS workspace_records (
        collection TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (collection, key)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS workspace_images (
        key TEXT PRIMARY KEY NOT NULL,
        mime TEXT NOT NULL,
        bytes BLOB NOT NULL
      ) STRICT;
    `);
  } catch (error) {
    opened.close();
    throw error;
  }
  return database = opened;
}
