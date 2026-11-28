import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const root = fileURLToPath(new URL("../", import.meta.url));
const zip = new JSZip();
const archive = zip.folder("carousel-studio");
const entries = [".dev.vars.example", ".env.example", ".gitignore", "DEPLOYMENT.md", "README.md", "Start Studio.cmd",
  "next.config.ts", "open-next.config.ts", "package.json", "package-lock.json", "postcss.config.mjs", "tsconfig.json", "wrangler.jsonc",
  "public", "scripts", "src", "supabase"];

async function include(entry) {
  const absolute = join(root, entry);
  const parts = await readdir(absolute, { withFileTypes: true }).catch((error) => {
    if (error.code !== "ENOTDIR") throw error;
    return null;
  });
  if (!parts) {
    archive.file(entry, await readFile(absolute));
    return;
  }
  for (const part of parts) {
    if (!part.isFile() && !part.isDirectory()) continue;
    if (part.name.startsWith(".") || part.name === "downloads") continue;
    await include(`${entry}/${part.name}`);
  }
}

for (const entry of entries) await include(entry);
const license = await readFile(join(root, "LICENSE")).catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return null;
});
if (license) archive.file("LICENSE", license);
const bytes = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
const output = join(root, "public", "downloads", "carousel-studio.zip");
await mkdir(dirname(output), { recursive: true });
await writeFile(output, bytes);
console.log(`Created ${basename(output)} (${bytes.length.toLocaleString()} bytes).`);
