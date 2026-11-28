import { PLATFORMS, type Platform } from "./platforms";
import { PLAYBOOK_IDS, PLAYBOOKS, type PlaybookId } from "./playbooks";
import { fitFontSize } from "./mapCopy";
import type { ImageLayer, Layer, Palette, ShapeLayer, Slide, Template, TextLayer } from "./schema";

type Page = { headline: string; body: string; kicker: string };
type Edition = {
  title: string;
  description: string;
  image: string;
  platform: string;
  palette: Palette;
  pages: [Page, Page, Page, Page, Page];
};

export const EDITIONS: Record<PlaybookId, Edition> = {
  inquiries: {
    title: "The proposal they can say yes to",
    description: "Show a buyer the problem you understand, how you work, and what they can send you today.",
    image: "/samples/editorial/proposal.webp",
    platform: "linkedin",
    palette: { bg: "#f2eee4", primary: "#202432", text: "#202432", accent: "#2846cb", muted: "#4b5161" },
    pages: [
      { kicker: "THE PROPOSAL", headline: "Make the next yes easy.", body: "A proposal buyers can forward without you in the room." },
      { kicker: "THE PROBLEM", headline: "They have to sell it twice.", body: "Your contact understood the call. The person signing the budget probably missed it. Give them a one-line reason to care." },
      { kicker: "THE METHOD", headline: "Start with the finish line.", body: "Write the first useful thing they’ll have in their hands. Then put the price, date and decision on the same page." },
      { kicker: "WHAT THAT LOOKS LIKE", headline: "Make the scope tangible.", body: "For example, “One homepage audit, five annotated fixes, delivered by Friday.” A buyer can tell exactly what they’ll get." },
      { kicker: "NEXT MOVE", headline: "Got a proposal in draft?", body: "Reply SCOPE and I’ll share the one-page brief." },
    ],
  },
  saves: {
    title: "A 48-hour carry-on",
    description: "Give someone a short checklist they can pull up at the moment they need it.",
    image: "/samples/editorial/carry.webp",
    platform: "instagram",
    palette: { bg: "#e9e5d5", primary: "#263e36", text: "#263e36", accent: "#ecca76", muted: "#46584e" },
    pages: [
      { kicker: "THE FIELD GUIDE", headline: "A 48-hour carry-on", body: "Three packing decisions for a weekend away." },
      { kicker: "STEP ONE", headline: "Wear the bulky layers.", body: "Travel in the shoes and jacket that take up the most space. Pack a lighter layer for changes in weather." },
      { kicker: "STEP TWO", headline: "Pack one repeat outfit.", body: "Take a spare top, underwear and socks. Reuse the trousers you’re wearing, and roll the top around the socks." },
      { kicker: "STEP THREE", headline: "Make a door pocket.", body: "Keep keys, charger and travel documents together in the bag’s top pocket. Check it once before you leave." },
      { kicker: "TRIP CHECKLIST", headline: "Ready for the weekend.", body: "Save this for the night before your next trip." },
    ],
  },
  clicks: {
    title: "A cup for the commute",
    description: "Demonstrate one use, answer a buyer’s question, and give them a reason to visit the product page.",
    image: "/samples/editorial/mug.webp",
    platform: "instagram",
    palette: { bg: "#faf1d6", primary: "#25251f", text: "#25251f", accent: "#f1bd4e", muted: "#524d3e" },
    pages: [
      { kicker: "THE PRODUCT DEMO", headline: "Coffee for\nthe walk.", body: "A look at what matters in a commuter cup." },
      { kicker: "THE MORNING TEST", headline: "Start with the lid.", body: "If you hold a bag in one hand, check that you can open the lid with the other and tell when it has closed." },
      { kicker: "THE FIT TEST", headline: "Measure the narrow part.", body: "Compare the base to your cup holder or bag sleeve. A wide body can still fit if the base tapers." },
      { kicker: "AFTER THE LAST SIP", headline: "Check the parts you wash.", body: "Look for a lid you can take apart and a rim you can reach with a sponge. Those details matter every day." },
      { kicker: "BEFORE YOU BUY", headline: "See the measurements.", body: "Open the size and care guide in the caption." },
    ],
  },
};

function editionSlides(id: PlaybookId, width: number, height: number, maxSlides: number): Slide[] {
  const edition = EDITIONS[id];
  const p = edition.palette;
  const guide = id === "saves";
  const demo = id === "clicks";
  const scale = Math.min(width / 1080, height / 1260);
  const font = guide ? "Georgia" : demo ? "Arial Black" : "Arial";
  const coords = (x: number, y: number, w: number, h: number) => ({
    x: Math.round(width * x), y: Math.round(height * y),
    width: Math.round(width * w), height: Math.round(height * h),
    opacity: 1, rotation: 0, locked: false,
  });
  const type = (slot: TextLayer["slot"], content: string, x: number, y: number, w: number, h: number,
    size: number, fill: string, display = false): TextLayer => ({
    ...coords(x, y, w, h), id: slot ?? "detail", type: "text", name: slot === "cta" ? "Call to action" : slot ?? "Text",
    slot, text: content, fill, fontSize: Math.round(size * scale), fontFamily: display ? font : slot === "kicker" || slot === "pagenum" ? "Courier New" : "Arial",
    fontStyle: display && guide ? "normal" : slot === "body" ? "normal" : "bold", align: "left", lineHeight: display ? 1.03 : 1.22,
  });
  const rect = (id: string, fill: string, x: number, y: number, w: number, h: number, name = id): ShapeLayer => ({
    ...coords(x, y, w, h), id, type: "shape", name, shape: "rect", fill, strokeWidth: 0, cornerRadius: 0,
  });
  const total = Math.min(edition.pages.length, maxSlides);
  const number = (index: number, fill: string) => type("pagenum",
    `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, .075, .937, .28, .04, 27, fill);

  return edition.pages.map((page, index) => {
    let background = p.bg;
    let layers: Layer[];
    if (index === 0) {
      background = guide ? p.primary : demo ? p.accent : p.bg;
      const coverInk = guide ? p.bg : p.text;
      const photoFill = guide ? "#456157" : demo ? "#d9ac45" : "#ccd4e5";
      const photograph = guide ? rect("photo", photoFill, .07, .14, .86, .466, "Visual zone cover photograph")
        : demo ? rect("photo", photoFill, .52, .142, .41, .748, "Visual zone cover photograph")
          : rect("photo", photoFill, .07, .467, .86, .425, "Visual zone cover photograph");
      const headline = guide ? type("headline", page.headline, .075, .646, .85, .167, 97, coverInk, true)
        : demo ? type("headline", page.headline, .075, .23, .41, .36, 82, coverInk, true)
          : type("headline", page.headline, .07, .146, .855, .227, 98, coverInk, true);
      const body = guide ? type("body", page.body, .078, .808, .82, .11, 39, coverInk)
        : demo ? type("body", page.body, .075, .625, .38, .214, 40, coverInk)
          : type("body", page.body, .075, .379, .78, .077, 38, coverInk);
      layers = [
        rect("cover-rule", guide ? p.accent : p.primary, .07, .104, .86, .003),
        photograph,
        type("kicker", page.kicker, .075, .059, .85, .045, 29, guide ? p.accent : p.text),
        headline,
        body,
        number(index, coverInk),
      ];
    } else if (index === 4) {
      background = guide ? p.accent : demo ? p.primary : p.accent;
      const ink = guide ? p.primary : p.bg;
      layers = [
        type("kicker", page.kicker, .075, .08, .8, .04, 29, ink),
        rect("cta-rule", ink, .075, .15, .85, .003),
        type("headline", page.headline, .075, .245, .84, .36, guide ? 111 : 99, ink, true),
        rect("cta-mark", guide ? p.primary : p.bg, .075, .667, .075, .008),
        type("cta", page.body, .075, .708, .8, .15, 52, ink),
        number(total - 1, ink),
      ];
    } else {
      const reverse = index === 2;
      background = reverse ? p.primary : p.bg;
      const ink = reverse ? p.bg : p.text;
      const mark = reverse && !guide && !demo ? "#91a5ff" : guide || demo ? p.accent : p.primary;
      const x = reverse ? .19 : .075;
      layers = [
        rect("content-rule", mark, .075, .125, .85, .003),
        ...(reverse ? [rect("side-mark", mark, .075, .264, .012, .49)] : []),
        type("kicker", page.kicker, .075, .075, .83, .053, 31, ink),
        type("headline", page.headline, x, index === 3 ? .185 : .245, .925 - x, .251, guide ? 100 : 91, ink, true),
        type("body", page.body, x, index === 3 ? .45 : .60, .88 - x, index === 3 ? .28 : .26, 48, ink),
        ...(index === 3 ? [rect("proof-rule", mark, .075, .798, .27, .007)] : []),
        number(index, ink),
      ];
    }
    const slideId = `${id}-${index + 1}`;
    return { id: slideId, background, layers: layers.map((layer) => ({ ...layer, id: `${slideId}-${layer.id}` })) };
  }).filter((_, index) => total === edition.pages.length || index !== edition.pages.length - 2);
}

export const EDITORIAL_TEMPLATES: Template[] = PLAYBOOK_IDS.flatMap((id) => PLATFORMS.map((platform: Platform) => ({
  id: `studio-${id}-${platform.id}`,
  name: PLAYBOOKS[id].template,
  category: "editorial",
  playbook: id,
  platform: platform.id,
  width: platform.width,
  height: platform.height,
  palette: EDITIONS[id].palette,
  slides: editionSlides(id, platform.width, platform.height, platform.maxSlides),
})));

export function showEdition(template: Template, id: PlaybookId): Slide[] {
  const edition = EDITIONS[id];
  return template.slides.map((slide) => ({
    ...slide,
    layers: slide.layers.map((layer): Layer => {
      if (layer.type === "text") return { ...layer, fontSize: fitFontSize(layer) };
      if (layer.type !== "shape" || !layer.name.startsWith("Visual zone")) return layer;
      const photo: ImageLayer = { ...layer, type: "image", name: "Editorial photograph", src: edition.image };
      return photo;
    }),
  }));
}
