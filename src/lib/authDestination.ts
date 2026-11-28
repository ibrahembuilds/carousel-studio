// Auth redirects can come from links, OAuth callbacks, or email confirmation.
export function authDestination(value: string | null, fallback = "/dashboard"): string {
  if (!value?.startsWith("/")) return fallback;
  try {
    const base = "https://studio.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
