import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const adapter = join(root, "node_modules", "@opennextjs", "cloudflare");
const manifest = JSON.parse(readFileSync(join(adapter, "package.json"), "utf8"));
const cli = join(adapter, manifest.bin["opennextjs-cloudflare"]);
const [command, ...args] = process.argv.slice(2);
const env = { ...process.env, NEXT_PUBLIC_STUDIO_STORAGE: "postgres" };

function run(adapterArgs) {
  const result = spawnSync(process.execPath, [cli, ...adapterArgs], { cwd: root, env, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(["build"]);
if (command) run([command, ...args]);
