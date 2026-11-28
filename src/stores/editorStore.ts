import { create } from "zustand";
import type { Layer, ProjectData, Slide } from "@/lib/templates/schema";
import { uid, clamp } from "@/lib/utils";

const HISTORY_LIMIT = 50;

export type ProjectRow = {
  id: string;
  title: string;
  platform: string;
  width: number;
  height: number;
  data: ProjectData;
};

type SaveState = "idle" | "saving" | "saved" | "error";

type EditorState = {
  projectId: string | null;
  title: string;
  platform: string;
  width: number;
  height: number;
  slides: Slide[];
  current: number;
  selectedId: string | null;
  editingTextId: string | null;
  past: Slide[][];
  future: Slide[][];
  dirty: boolean;
  saveState: SaveState;

  load: (p: ProjectRow) => void;
  setTitle: (t: string) => void;
  select: (id: string | null) => void;
  setEditingText: (id: string | null) => void;
  setCurrent: (i: number) => void;
  setSaveState: (s: SaveState) => void;
  markSaved: () => void;

  updateLayer: (id: string, patch: Partial<Layer>) => void;
  addLayer: (layer: Layer, slideId?: string) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (id: string, dir: "up" | "down" | "top" | "bottom") => void;
  setSlideBackground: (color: string) => void;

  addSlide: () => void;
  duplicateSlide: (i: number) => void;
  removeSlide: (i: number) => void;
  moveSlide: (i: number, dir: -1 | 1) => void;

  undo: () => void;
  redo: () => void;
};

function snapshot(slides: Slide[]): Slide[] {
  return structuredClone(slides);
}

export const useEditorStore = create<EditorState>((set, get) => {
  // wraps a mutation so it records history and marks dirty
  const commit = (mutate: (slides: Slide[]) => Slide[]) => {
    const { slides, past } = get();
    const prev = snapshot(slides);
    const next = mutate(snapshot(slides));
    set({
      slides: next,
      past: [...past.slice(-HISTORY_LIMIT + 1), prev],
      future: [],
      dirty: true,
    });
  };

  const mapCurrent = (slides: Slide[], fn: (s: Slide) => Slide): Slide[] => {
    const i = get().current;
    return slides.map((s, idx) => (idx === i ? fn(s) : s));
  };

  return {
    projectId: null,
    title: "",
    platform: "instagram",
    width: 1080,
    height: 1350,
    slides: [],
    current: 0,
    selectedId: null,
    editingTextId: null,
    past: [],
    future: [],
    dirty: false,
    saveState: "idle",

    load: (p) =>
      set({
        projectId: p.id,
        title: p.title,
        platform: p.platform,
        width: p.width,
        height: p.height,
        slides: p.data.slides ?? [],
        current: 0,
        selectedId: null,
        editingTextId: null,
        past: [],
        future: [],
        dirty: false,
        saveState: "idle",
      }),

    setTitle: (t) => set({ title: t, dirty: true }),
    select: (id) => set({ selectedId: id }),
    setEditingText: (id) => set({ editingTextId: id }),
    setCurrent: (i) =>
      set({ current: clamp(i, 0, Math.max(0, get().slides.length - 1)), selectedId: null, editingTextId: null }),
    setSaveState: (s) => set({ saveState: s }),
    markSaved: () => set({ dirty: false, saveState: "saved" }),

    updateLayer: (id, patch) =>
      commit((slides) =>
        mapCurrent(slides, (s) => ({
          ...s,
          layers: s.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)),
        }))
      ),

    addLayer: (layer, slideId = get().slides[get().current]?.id) => {
      if (!get().slides.some((slide) => slide.id === slideId)) return;
      commit((slides) =>
        slides.map((slide) => slide.id === slideId ? { ...slide, layers: [...slide.layers, layer] } : slide)
      );
      if (get().slides[get().current]?.id === slideId) set({ selectedId: layer.id });
    },

    removeLayer: (id) => {
      commit((slides) =>
        mapCurrent(slides, (s) => ({ ...s, layers: s.layers.filter((l) => l.id !== id) }))
      );
      if (get().selectedId === id) set({ selectedId: null });
    },

    duplicateLayer: (id) => {
      const newId = uid("l");
      commit((slides) =>
        mapCurrent(slides, (s) => {
          const src = s.layers.find((l) => l.id === id);
          if (!src) return s;
          const copy = { ...structuredClone(src), id: newId, x: src.x + 30, y: src.y + 30 };
          return { ...s, layers: [...s.layers, copy] };
        })
      );
      set({ selectedId: newId });
    },

    moveLayer: (id, dir) =>
      commit((slides) =>
        mapCurrent(slides, (s) => {
          const idx = s.layers.findIndex((l) => l.id === id);
          if (idx === -1) return s;
          const layers = [...s.layers];
          const [layer] = layers.splice(idx, 1);
          const target =
            dir === "top" ? layers.length
            : dir === "bottom" ? 0
            : dir === "up" ? Math.min(layers.length, idx + 1)
            : Math.max(0, idx - 1);
          layers.splice(target, 0, layer);
          return { ...s, layers };
        })
      ),

    setSlideBackground: (color) =>
      commit((slides) => mapCurrent(slides, (s) => ({ ...s, background: color }))),

    addSlide: () => {
      const { slides, current, width } = get();
      const bg = slides[current]?.background ?? "#ffffff";
      commit((all) => {
        const blank: Slide = {
          id: uid("s"),
          background: bg,
          layers: [
            {
              id: uid("l"),
              name: "Text",
              type: "text",
              text: "New slide",
              x: Math.round(width * 0.1),
              y: 200,
              width: Math.round(width * 0.8),
              height: 200,
              rotation: 0,
              opacity: 1,
              locked: false,
              fontFamily: "Inter",
              fontSize: 64,
              fontStyle: "bold",
              fill: bg === "#ffffff" ? "#0f172a" : "#ffffff",
              align: "left",
              lineHeight: 1.2,
            },
          ],
        };
        const next = [...all];
        next.splice(current + 1, 0, blank);
        return next;
      });
      set({ current: Math.min(current + 1, get().slides.length - 1) });
    },

    duplicateSlide: (i) => {
      commit((all) => {
        const copy: Slide = {
          ...structuredClone(all[i]),
          id: uid("s"),
          layers: all[i].layers.map((l) => ({ ...structuredClone(l), id: uid("l") })),
        };
        const next = [...all];
        next.splice(i + 1, 0, copy);
        return next;
      });
      set({ current: i + 1 });
    },

    removeSlide: (i) => {
      if (get().slides.length <= 1) return;
      commit((all) => all.filter((_, idx) => idx !== i));
      set({ current: clamp(get().current, 0, get().slides.length - 1), selectedId: null });
    },

    moveSlide: (i, dir) => {
      const j = i + dir;
      if (j < 0 || j >= get().slides.length) return;
      commit((all) => {
        const next = [...all];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      });
      set({ current: j });
    },

    undo: () => {
      const { past, future, slides } = get();
      if (past.length === 0) return;
      const prev = past[past.length - 1];
      set({
        slides: prev,
        past: past.slice(0, -1),
        future: [snapshot(slides), ...future].slice(0, HISTORY_LIMIT),
        dirty: true,
        selectedId: null,
      });
    },

    redo: () => {
      const { past, future, slides } = get();
      if (future.length === 0) return;
      const [next, ...rest] = future;
      set({
        slides: next,
        past: [...past.slice(-HISTORY_LIMIT + 1), snapshot(slides)],
        future: rest,
        dirty: true,
        selectedId: null,
      });
    },
  };
});
