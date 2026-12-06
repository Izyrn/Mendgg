import type {
  AnimProp, Background, Easing, ImageLayer, ItemLayer, Keyframe, Layer, ParticleLayer, Project, Scene,
  ShapeLayer, SkinLayer, TextLayer,
} from "../types";

export const W = 1920;
export const H = 1080;

let counter = 0;
export const uid = (p = "id") => `${p}_${(counter++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;

type Pt = [number, number, Easing?];
/** Build keyframes: k("y", [0, 500], [0.8, 300, "backOut"]) */
export const k = (prop: AnimProp, ...pts: Pt[]): Keyframe[] =>
  pts.map(([t, value, easing]) => ({ id: uid("kf"), prop, t, value, easing: easing ?? "expoOut" }));

const base = (name: string) => ({
  id: uid("l"), name, x: W / 2, y: H / 2, width: 400, height: 120, rotation: 0, opacity: 1, scale: 1,
  visible: true, locked: false, start: 0, end: 999, keyframes: [] as Keyframe[],
});

export const Txt = (o: Partial<TextLayer>): TextLayer => ({
  ...base(o.text?.slice(0, 18) ?? "Text"),
  type: "text", text: "Text", fontFamily: "Inter", fontSize: 96, fontStyle: "900", fill: "#ffffff",
  stroke: "", strokeWidth: 0, align: "center", glow: "", glowBlur: 0, typewriter: false, countTo: 0, ...o,
});
export const Shp = (o: Partial<ShapeLayer>): ShapeLayer => ({
  ...base("Shape"), type: "shape", shape: "rect", fill: "#ffffff", stroke: "", strokeWidth: 0, radius: 0, glass: false, ...o,
});
export const Img = (o: Partial<ImageLayer>): ImageLayer => ({ ...base("Image"), type: "image", src: "", ...o });
export const Par = (o: Partial<ParticleLayer>): ParticleLayer => ({
  ...base("Particles"), type: "particles", preset: "sparks", count: 80, color: "#ffd23f", color2: "#ffffff",
  seed: 1, size: 7, speed: 400, gravity: 500, burst: true, width: 100, height: 100, ...o,
});
export const Skn = (o: Partial<SkinLayer>): SkinLayer => ({
  ...base("Skin"), type: "skin", src: "", model: "steve", part: "full", view: "3d", yaw: -22, pitch: 8, spin: 0, sway: 0,
  pose: "idle", light: true, shadow: true, rim: "#9fd8ff", overlay: true, ...o,
});
export const Itm = (o: Partial<ItemLayer>): ItemLayer => ({
  ...base("Item"), type: "item", sprite: "diamond", glow: "", spin: 0, width: 400, height: 400, ...o,
});

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = c((n >> 16) & 255), g = c((n >> 8) & 255), b = c(n & 255);
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export const gradientBg = (accent: string): Background => ({
  kind: "gradient", a: "#08080f", b: shade(accent, 0.28), angle: 135, src: "", grid: true,
});
export const clearBg = (): Background => ({ kind: "transparent", a: "#000000", b: "#000000", angle: 0, src: "", grid: false });

export function makeScene(name: string, duration: number, background: Background, layers: Layer[]): Scene {
  return {
    id: uid("sc"), name, duration, background,
    layers: layers.map((l) => ({ ...l, end: Math.min(l.end, duration) })),
  };
}

export function makeProject(name: string, scenes: Scene[], templateId?: string): Project {
  return { id: uid("p"), name, width: W, height: H, fps: 60, scenes, assets: [], templateId, updatedAt: Date.now() };
}

export const blankProject = (): Project =>
  makeProject("Untitled project", [makeScene("Scene 1", 5, gradientBg("#7c5cff"), [])]);
