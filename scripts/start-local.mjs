import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const next = join(root, "node_modules", "next", "dist", "bin", "next");
const nodeMajor = Number(process.versions.node.split(".")[0]);
const port = process.argv[2] ?? "3000";
if (nodeMajor < 24 || !/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  console.error("Studio needs Node.js 24 LTS or later and a valid port (default 3000).");
  process.exit(1);
}

function run(command, args, extraOptions = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", ...extraOptions });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(next)) {
  const embeddedNpm = join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (process.platform === "win32" && existsSync(embeddedNpm)) run(process.execPath, [embeddedNpm, "ci"]);
  else run("npm", ["ci"], { shell: process.platform === "win32" });
}
if (!existsSync(join(root, "public", "downloads", "carousel-studio.zip"))) {
  run(process.execPath, ["scripts/package-local.mjs"]);
}
console.log(`Open http://127.0.0.1:${port}/dashboard to get started.`);
run(process.execPath, [next, "dev", "--webpack", "--hostname", "127.0.0.1", "--port", port], {
  env: { ...process.env, NEXT_PUBLIC_STUDIO_STORAGE: "local" },
});
