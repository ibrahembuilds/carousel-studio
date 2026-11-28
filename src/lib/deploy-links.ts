export const studioRepository = "https://github.com/ibrahembuilds/carousel-studio";
export const studioRelease = `${studioRepository}/releases/latest/download/carousel-studio.zip`;

export function repositoryUrl(value: string) {
  const match = /^https:\/\/(github\.com|gitlab\.com)\/([a-z\d_.-]+(?:\/[a-z\d_.-]+)+)\/?$/i.exec(value.trim());
  if (!match) return null;
  const parts = match[2].replace(/\.git$/i, "").split("/");
  if (parts.some((part) => !/^[a-z\d_-][a-z\d_.-]*$/i.test(part))) return null;
  if (match[1].toLowerCase() === "github.com" && parts.length !== 2) return null;
  return `https://${match[1].toLowerCase()}/${parts.join("/")}`;
}

export function deploymentLinks(repository: string) {
  const vercel = new URL("https://vercel.com/new/clone");
  vercel.search = new URLSearchParams({
    "repository-url": repository, "project-name": "carousel-studio", "repository-name": "carousel-studio",
    env: "STUDIO_PASSWORD,STUDIO_SECRET",
    envDescription: "Choose a random workspace password of at least 24 characters and a separate random 32-character key for encrypting API keys.",
    products: JSON.stringify([{ type: "integration", integrationSlug: "neon", productSlug: "neon", protocol: "storage" }]),
  }).toString();
  const cloudflare = new URL("https://deploy.workers.cloudflare.com/");
  cloudflare.searchParams.set("url", repository);
  return { vercel: vercel.href, cloudflare: cloudflare.href };
}
