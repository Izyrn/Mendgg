"use client";
import { create } from "zustand";
import { valueAt } from "./animate";
import { H, Img, Itm, makeScene, gradientBg, Par, Shp, Skn, Txt, uid, W } from "./templates/kit";
import type { AnimProp, Easing, Keyframe, Layer, ParticlePreset, Project, Scene, ShapeKind } from "./types";
import { blankProject } from "./templates/kit";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const EPS = 1 / 120;

interface State {
  project: Project;
  sceneIndex: number;
  selectedId: string | null;
  selectedKf: string | null;
  time: number;
  playing: boolean;
  past: Project[];
  future: Project[];
  lastKey: string;
  lastAt: number;

  load: (p: Project) => void;
  setTime: (t: number) => void;
  setPlaying: (p: boolean) => void;
  select: (id: string | null) => void;
  selectKf: (id: string | null) => void;
  setSceneIndex: (i: number) => void;

  /** low level mutation with undo history; same `key` within 600ms coalesces into one undo step */
  mutate: (fn: (p: Project) => void, key?: string) => void;
  undo: () => void;
  redo: () => void;

  updateLayer: (id: string, patch: Partial<Layer>, key?: string) => void;
  /** Animated props are auto-keyed at the playhead; others change the base value. */
  updateLayerAt: (id: string, patch: Partial<Record<AnimProp, number>> & Partial<Layer>) => void;
  toggleKeyframe: (id: string, prop: AnimProp) => void;
  moveKeyframe: (layerId: string, kfId: string, t: number) => void;
  patchKeyframe: (layerId: string, kfId: string, patch: Partial<Keyframe>) => void;
  deleteKeyframe: (layerId: string, kfId: string) => void;

  addLayer: (l: Layer) => void;
  addText: () => void;
  addShape: (shape: ShapeKind) => void;
  addParticles: (preset: ParticlePreset) => void;
  addItem: (sprite: string) => void;
  addSkin: (src?: string, part?: "head" | "full") => void;
  addImage: (src: string, name?: string) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (from: number, to: number) => void;

  addScene: () => void;
  duplicateScene: () => void;
  removeScene: () => void;
  moveScene: (dir: -1 | 1) => void;
  patchScene: (patch: Partial<Scene>) => void;
  setName: (n: string) => void;
  addAsset: (name: string, kind: "image" | "skin", src: string) => void;
}

export const useStudio = create<State>((set, get) => {
  const scene = () => get().project.scenes[get().sceneIndex];
  return {
    project: blankProject(),
    sceneIndex: 0,
    selectedId: null,
    selectedKf: null,
    time: 0,
    playing: false,
    past: [],
    future: [],
    lastKey: "",
    lastAt: 0,

    load: (p) => set({ project: p, sceneIndex: 0, selectedId: null, selectedKf: null, time: 0, playing: false, past: [], future: [] }),
    setTime: (t) => set({ time: Math.max(0, Math.min(t, scene().duration)) }),
    setPlaying: (playing) => set((s) => ({ playing, time: playing && s.time >= scene().duration - 0.01 ? 0 : s.time })),
    select: (selectedId) => set({ selectedId, selectedKf: null }),
    selectKf: (selectedKf) => set({ selectedKf }),
    setSceneIndex: (i) => set({ sceneIndex: i, selectedId: null, selectedKf: null, time: 0, playing: false }),

    mutate: (fn, key = "") => {
      const s = get();
      const now = Date.now();
      const coalesce = key && key === s.lastKey && now - s.lastAt < 600;
      const next = clone(s.project);
      fn(next);
      next.updatedAt = now;
      set({
        project: next,
        past: coalesce ? s.past : [...s.past.slice(-60), s.project],
        future: [],
        lastKey: key,
        lastAt: now,
      });
    },
    undo: () => {
      const { past, project, future } = get();
      if (!past.length) return;
      set({ project: past[past.length - 1], past: past.slice(0, -1), future: [project, ...future], lastKey: "" });
    },
    redo: () => {
      const { past, project, future } = get();
      if (!future.length) return;
      set({ project: future[0], future: future.slice(1), past: [...past, project], lastKey: "" });
    },

    updateLayer: (id, patch, key) =>
      get().mutate((p) => {
        const l = p.scenes[get().sceneIndex].layers.find((x) => x.id === id);
        if (l) Object.assign(l, patch);
      }, key ?? `u:${id}:${Object.keys(patch).join(",")}`),

    updateLayerAt: (id, patch) => {
      const t = get().time;
      get().mutate((p) => {
        const l = p.scenes[get().sceneIndex].layers.find((x) => x.id === id);
        if (!l) return;
        for (const [prop, val] of Object.entries(patch)) {
          const animated = l.keyframes.some((kf) => kf.prop === prop);
          if (animated && typeof val === "number") {
            const hit = l.keyframes.find((kf) => kf.prop === prop && Math.abs(kf.t - t) < EPS);
            if (hit) hit.value = val;
            else l.keyframes.push({ id: uid("kf"), prop: prop as AnimProp, t, value: val, easing: "easeOut" });
          } else (l as unknown as Record<string, unknown>)[prop] = val;
        }
      }, `a:${id}:${Object.keys(patch).join(",")}`);
    },

    toggleKeyframe: (id, prop) => {
      const t = get().time;
      get().mutate((p) => {
        const l = p.scenes[get().sceneIndex].layers.find((x) => x.id === id);
        if (!l) return;
        const hit = l.keyframes.find((kf) => kf.prop === prop && Math.abs(kf.t - t) < EPS);
        if (hit) l.keyframes = l.keyframes.filter((kf) => kf !== hit);
        else l.keyframes.push({ id: uid("kf"), prop, t, value: valueAt(l, prop, t), easing: "easeOut" as Easing });
      });
    },
    moveKeyframe: (layerId, kfId, t) =>
      get().mutate((p) => {
        const kf = p.scenes[get().sceneIndex].layers.find((x) => x.id === layerId)?.keyframes.find((x) => x.id === kfId);
        if (kf) kf.t = Math.max(0, Math.min(t, p.scenes[get().sceneIndex].duration));
      }, `kf:${kfId}`),
    patchKeyframe: (layerId, kfId, patch) =>
      get().mutate((p) => {
        const kf = p.scenes[get().sceneIndex].layers.find((x) => x.id === layerId)?.keyframes.find((x) => x.id === kfId);
        if (kf) Object.assign(kf, patch);
      }, `kfp:${kfId}`),
    deleteKeyframe: (layerId, kfId) => {
      get().mutate((p) => {
        const l = p.scenes[get().sceneIndex].layers.find((x) => x.id === layerId);
        if (l) l.keyframes = l.keyframes.filter((x) => x.id !== kfId);
      });
      set({ selectedKf: null });
    },

    addLayer: (l) => {
      const dur = scene().duration;
      get().mutate((p) => {
        l.start = Math.min(get().time, dur - 0.5);
        l.end = dur;
        p.scenes[get().sceneIndex].layers.push(l);
      });
      set({ selectedId: l.id });
    },
    addText: () => get().addLayer(Txt({ text: "Your text", fontSize: 110, glow: "#7c5cff", glowBlur: 24 })),
    addShape: (shape) =>
      get().addLayer(Shp({ name: shape[0].toUpperCase() + shape.slice(1), shape, width: 420, height: shape === "rect" ? 240 : 420, fill: shape === "ring" ? "" : "#7c5cff", stroke: shape === "ring" ? "#7c5cff" : "", strokeWidth: shape === "ring" ? 12 : 0, radius: shape === "rect" ? 24 : 0 })),
    addParticles: (preset) =>
      get().addLayer(Par({ name: `Particles · ${preset}`, preset, burst: preset === "sparks" || preset === "confetti" || preset === "pixels", width: preset === "snow" || preset === "embers" || preset === "bubbles" ? W : 100, height: preset === "snow" || preset === "embers" || preset === "bubbles" ? H : 100, speed: preset === "snow" ? 120 : 420 })),
    addItem: (sprite) => get().addLayer(Itm({ name: sprite, sprite, glow: "#7c5cff", width: 360, height: 360 })),
    addSkin: (src = "", part = "full") => get().addLayer(Skn({ src, part, view: part === "full" ? "3d" : "iso", width: part === "full" ? 340 : 300, height: part === "full" ? 600 : 300, name: part === "full" ? "Character" : "Head", shadow: part === "full" })),
    addImage: (src, name = "Image") => {
      const img = new Image();
      img.onload = () => {
        const r = Math.min(900 / img.width, 700 / img.height, 1);
        get().addLayer(Img({ src, name, width: img.width * r, height: img.height * r }));
      };
      img.src = src;
    },
    removeLayer: (id) => {
      get().mutate((p) => {
        const sc = p.scenes[get().sceneIndex];
        sc.layers = sc.layers.filter((l) => l.id !== id);
      });
      set({ selectedId: null });
    },
    duplicateLayer: (id) => {
      const l = scene().layers.find((x) => x.id === id);
      if (!l) return;
      const copy = clone(l);
      copy.id = uid("l");
      copy.name += " copy";
      copy.x += 40; copy.y += 40;
      copy.keyframes.forEach((kf) => (kf.id = uid("kf")));
      get().mutate((p) => p.scenes[get().sceneIndex].layers.push(copy));
      set({ selectedId: copy.id });
    },
    moveLayer: (from, to) =>
      get().mutate((p) => {
        const ls = p.scenes[get().sceneIndex].layers;
        if (to < 0 || to >= ls.length || from === to) return;
        const [m] = ls.splice(from, 1);
        ls.splice(to, 0, m);
      }),

    addScene: () => {
      get().mutate((p) => p.scenes.push(makeScene(`Scene ${p.scenes.length + 1}`, 5, gradientBg("#7c5cff"), [])));
      set({ sceneIndex: get().project.scenes.length - 1, selectedId: null, time: 0 });
    },
    duplicateScene: () => {
      const c = clone(scene());
      c.id = uid("sc"); c.name += " copy";
      c.layers.forEach((l) => { l.id = uid("l"); l.keyframes.forEach((kf) => (kf.id = uid("kf"))); });
      get().mutate((p) => p.scenes.splice(get().sceneIndex + 1, 0, c));
      set({ sceneIndex: get().sceneIndex + 1, selectedId: null });
    },
    removeScene: () => {
      if (get().project.scenes.length < 2) return;
      get().mutate((p) => p.scenes.splice(get().sceneIndex, 1));
      set({ sceneIndex: Math.max(0, get().sceneIndex - 1), selectedId: null, time: 0 });
    },
    moveScene: (dir) => {
      const i = get().sceneIndex, j = i + dir;
      if (j < 0 || j >= get().project.scenes.length) return;
      get().mutate((p) => { const [m] = p.scenes.splice(i, 1); p.scenes.splice(j, 0, m); });
      set({ sceneIndex: j });
    },
    patchScene: (patch) =>
      get().mutate((p) => Object.assign(p.scenes[get().sceneIndex], patch), `scene:${Object.keys(patch).join(",")}`),
    setName: (n) => get().mutate((p) => { p.name = n; }, "name"),
    addAsset: (name, kind, src) => get().mutate((p) => { p.assets.push({ id: uid("as"), name, kind, src }); }),
  };
});

export const selectScene = (s: State) => s.project.scenes[s.sceneIndex];
