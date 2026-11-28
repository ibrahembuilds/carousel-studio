import { fitFontSize } from "./mapCopy";
import { showEdition } from "./editorial";
import type { Slide, Template } from "./schema";

const stories: Record<string, [string, string, string, string, string, string]> = {
  business: ["Make client handoffs easier", "Write down the decisions", "In one shared note, record what was decided, who owns it, and what happens next.", "Try it at your next handoff", "Save this checklist for your next project.", "A simple system for keeping projects moving."],
  education: ["Build a 20-minute study routine", "Start with one question", "Write a question you want to answer. Study for 15 minutes, then explain the answer in your own words.", "Try it tonight", "Save this routine for your next study session.", "A short practice you can repeat every day."],
  marketing: ["Give your launch one clear message", "Name the change", "Lead with what the customer can do after using your product. Give one example they can picture.", "Review your launch draft", "Underline the strongest benefit and use it as your opening line.", "A practical exercise for your next announcement."],
  fitness: ["Make walking a daily habit", "Pick a time you already know", "Step outside after lunch. Start with ten minutes on a route you know well.", "Plan your first walk", "Pick a time and put it on your calendar.", "Start with a route that fits your day."],
  finance: ["Find room in your weekly budget", "Check recurring expenses", "Review one month of subscriptions and flag the ones you no longer use.", "Try a 10-minute budget review", "Save this checklist for your next payday.", "A small review for everyday spending."],
  fashion: ["Plan three outfits from one jacket", "Start with the base layer", "Pair it with a plain tee for the day, then swap in a collared shirt for dinner.", "Build a look from your closet", "Save this idea before planning next week’s outfits.", "A simple way to get more wear from a favorite piece."],
  technology: ["Give your inbox a reset", "Create one rule", "Send receipts to a separate folder so messages that need a reply stay visible.", "Try it with your next receipt", "Save this workflow for your next inbox clean-up.", "One small automation for a calmer inbox."],
  creator: ["Turn a rough note into a post", "Find the useful detail", "Underline one tip someone can use today and explain how you learned it.", "Pick a note to revisit", "Save this prompt for your next writing session.", "An easy starting point for a short post."],
};

export function templateExample(template: Template): Slide[] {
  if (template.playbook) return showEdition(template, template.playbook);
  if (template.id.includes("premium-business")) return template.slides;
  const [hook, point, detail, close, cta, intro] = stories[template.category] ?? stories.creator;
  return template.slides.map((slide, index) => ({
    ...slide,
    layers: slide.layers.map((layer) => {
      if (layer.type !== "text") return layer;
      const values: Record<string, string> = index === 0
        ? { headline: hook, body: intro, kicker: "QUICK GUIDE" }
        : index === template.slides.length - 1
          ? { headline: close, cta }
          : { headline: point, body: detail, kicker: "01" };
      const text = layer.slot === "pagenum" ? `${index + 1}/${template.slides.length}` : values[layer.slot ?? ""];
      if (!text) return layer;
      const updated = { ...layer, text };
      return { ...updated, fontSize: fitFontSize(updated) };
    }),
  }));
}
