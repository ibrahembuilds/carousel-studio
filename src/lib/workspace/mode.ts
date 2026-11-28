export function isLocalWorkspace(host: string | null | undefined): boolean {
  return !["cloud", "postgres"].includes(process.env.NEXT_PUBLIC_STUDIO_STORAGE ?? "") &&
    /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host ?? "");
}

export const isPortableWorkspace = () => process.env.NEXT_PUBLIC_STUDIO_STORAGE === "postgres";
export const localUserId = "00000000-0000-4000-8000-000000000001";
export const localApiPath = "/api/local-workspace";

export function workspaceAssetUrl(url: string): string {
  const pathname = new URL(url).pathname;
  return pathname.startsWith(`${localApiPath}/`) ? pathname : url;
}
