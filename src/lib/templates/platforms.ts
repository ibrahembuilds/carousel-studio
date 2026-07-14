export type Platform = {
  id: string;
  name: string;
  width: number;
  height: number;
  maxSlides: number;
};

export const PLATFORMS: Platform[] = [
  { id: "instagram", name: "Instagram", width: 1080, height: 1350, maxSlides: 20 },
  { id: "linkedin", name: "LinkedIn", width: 1080, height: 1350, maxSlides: 20 },
  { id: "x", name: "X / Twitter", width: 1600, height: 900, maxSlides: 4 },
  { id: "tiktok", name: "TikTok", width: 1080, height: 1920, maxSlides: 35 },
  { id: "facebook", name: "Facebook", width: 1080, height: 1350, maxSlides: 10 },
  { id: "pinterest", name: "Pinterest", width: 1000, height: 1500, maxSlides: 5 },
];

export function getPlatform(id: string): Platform {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
}
