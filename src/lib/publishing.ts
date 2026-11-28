export const MAX_LINKEDIN_PDF_BYTES = 4_000_000;

export const SOCIAL_DESTINATIONS: Record<string, { url: string; instructions: string }> = {
  instagram: { url: "https://www.instagram.com/", instructions: "Create a post, select multiple photos, and add the numbered slides in order." },
  linkedin: { url: "https://www.linkedin.com/feed/", instructions: "Start a post and attach the PDF as a document." },
  x: { url: "https://x.com/compose/post", instructions: "Start a post and attach up to four slides in order." },
  tiktok: { url: "https://www.tiktok.com/", instructions: "In the TikTok app, create a photo post and select the numbered slides in order." },
  facebook: { url: "https://www.facebook.com/", instructions: "Create a photo post and add the numbered slides in order." },
  pinterest: { url: "https://www.pinterest.com/pin-creation-tool/", instructions: "Create a Pin with the cover. Add the other slides as separate Pins if needed." },
};
