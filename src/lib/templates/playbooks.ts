export const PLAYBOOKS = {
  inquiries: {
    name: "Get inquiries",
    template: "The Proposal",
    framework: "hpsc",
    direction: "Name a situation the buyer recognizes, show how the work is done, and invite one specific reply. If the brief supplies no client results, show an example of the method.",
    exampleAction: "Reply SCOPE for the brief",
    beats: ["Hook", "Problem", "Method", "Proof", "Reply"],
  },
  saves: {
    name: "Earn saves",
    template: "The Field Guide",
    framework: "listicle",
    direction: "Promise a concrete checklist or method. Give readers something they can use at the moment the problem happens. End with one reason to save it.",
    exampleAction: "Save for your next trip",
    beats: ["Hook", "First step", "Second step", "Third step", "Save"],
  },
  clicks: {
    name: "Drive clicks",
    template: "The Product Demo",
    framework: "aida",
    direction: "Start with a situation the product solves. Show the product in use, answer a buying question, and give one reason to visit the supplied destination. Keep any supplied URL in the caption and specify where to go on the slide.",
    exampleAction: "See the full product guide in the caption",
    beats: ["Hook", "Use case", "Demo", "Buying question", "Visit"],
  },
} as const;

export type PlaybookId = keyof typeof PLAYBOOKS;
export const PLAYBOOK_IDS = Object.keys(PLAYBOOKS) as PlaybookId[];

export function getPlaybookId(value: string | null | undefined): PlaybookId | undefined {
  return PLAYBOOK_IDS.find((id) => id === value);
}

export function slideBeat(playbook: PlaybookId | undefined, index: number, total: number): string {
  if (index === 0) return "Hook";
  const beats = playbook ? PLAYBOOKS[playbook].beats : null;
  if (index === total - 1) return beats?.at(-1) ?? "Call to action";
  return beats?.[Math.min(index, beats.length - 2)] ?? `Point ${index}`;
}
