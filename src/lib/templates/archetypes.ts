import type { Layer, Scene } from "../types";
import { clearBg, gradientBg, H, Itm, k, makeScene, Par, Shp, shade, Skn, Txt, W } from "./kit";

export interface Spec {
  title: string;
  sub: string;
  accent: string;
  /** sprite name, or "skin" for a Minecraft character */
  sprite: string;
  dur: number;
}
export type Arch = (s: Spec, v: number) => Scene;

type HeroOpts = { x: number; y: number; size: number; kfs: ReturnType<typeof k>; spin?: number; yaw?: number; sway?: number; pose?: "none" | "idle" | "walk" | "wave" };
/** Item sprite, or a lit + shadowed 3D render of the user's Minecraft skin (src "" = site/project skin). */
const hero = (s: Spec, o: HeroOpts): Layer =>
  s.sprite === "skin"
    ? Skn({ name: "Character", part: "full", x: o.x, y: o.y, width: Math.round(o.size * 0.56), height: o.size, view: "3d", yaw: o.yaw ?? -24, sway: o.sway ?? 20, pose: o.pose ?? "idle", rim: s.accent, keyframes: o.kfs })
    : Itm({ name: "Item", sprite: s.sprite, glow: s.accent, spin: o.spin ?? 0, x: o.x, y: o.y, width: o.size, height: o.size, keyframes: o.kfs });

/** Head variant used by popups / avatars / thumbnails (isometric 3D head of the user's skin). */
const headOr = (s: Spec, fallback: string, o: { x: number; y: number; size: number; kfs: ReturnType<typeof k>; name?: string; view?: "iso" | "3d" | "front" }): Layer =>
  s.sprite === "skin"
    ? Skn({ name: o.name ?? "Head", part: "head", x: o.x, y: o.y, width: o.size, height: o.size, view: o.view ?? "3d", yaw: -22, pitch: 10, sway: 16, pose: "idle", shadow: false, keyframes: o.kfs })
    : Itm({ name: o.name ?? "Item", sprite: fallback, glow: s.accent, x: o.x, y: o.y, width: o.size, height: o.size, keyframes: o.kfs });

/** Largest font size (≤ max) that keeps the title on one line inside boxW. */
const ADV: Record<string, number> = { "Press Start 2P": 1.04, "Russo One": 0.7, Cinzel: 0.8, Bungee: 0.76, Orbitron: 0.84, Silkscreen: 0.84, Anton: 0.52, Inter: 0.72, VT323: 0.45 };
const fit = (text: string, boxW: number, max: number, family: string, min = 26) =>
  Math.max(min, Math.min(max, Math.floor(boxW / (Math.max(1, text.length) * (ADV[family] ?? 0.7)))));

const fromSide = (v: number) => (v % 2 ? -700 : W + 700);

/** Hero item/character spinning above a halo with title + subtitle. */
export const showcase: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Par({ name: "Ambient", preset: "embers", burst: false, count: 40, width: W, height: H, color: s.accent, color2: "#ffffff", speed: 60, size: 5 }),
  Shp({ name: "Halo", shape: "ring", fill: "", stroke: s.accent, strokeWidth: 10, width: 720, height: 720, y: 470,
    keyframes: [...k("scale", [0, 0.2], [0.9, 1], [2.5, 1.08, "easeInOut"], [s.dur - 0.6, 1, "easeInOut"]), ...k("opacity", [0, 0], [0.5, 0.8, "linear"])] }),
  Shp({ name: "Glow", shape: "ellipse", fill: shade(s.accent, 0.5), width: 640, height: 640, y: 470, opacity: 0.35,
    keyframes: k("scale", [0, 0], [1, 1], [3, 1.15, "easeInOut"]) }),
  Par({ name: "Burst", preset: "sparks", count: 90, color: s.accent, color2: "#ffffff", y: 470, start: 0.55, speed: 460, gravity: 520, seed: v + 3 }),
  hero(s, { x: W / 2, y: 470, size: s.sprite === "skin" ? 640 : 520, spin: 0.22 + v * 0.1, sway: 30,
    kfs: [...k("scale", [0, 0], [0.7, 1.15, "spring"], [1.1, 1]), ...k("y", [0, 620], [0.9, 470, "spring"], [2.6, 450, "easeInOut"], [4.2, 480, "easeInOut"])] }),
  Txt({ text: s.title.toUpperCase(), y: 820, width: 1500, fontSize: fit(s.title, 1500, 92, v === 1 ? "Press Start 2P" : "Russo One"), fontFamily: v === 1 ? "Press Start 2P" : "Russo One", fill: "#fff", glow: s.accent, glowBlur: 30,
    keyframes: [...k("x", [0, fromSide(v)], [0.9, W / 2, "spring"]), ...k("opacity", [0, 0], [0.5, 1])] }),
  Txt({ text: s.sub, y: 920, width: 1400, fontSize: 38, fontStyle: "600", fill: s.accent, keyframes: k("opacity", [0.9, 0], [1.4, 1]) }),
]);

/** Small glass pop-up panel with icon, title and subtitle (Item Popup, Product Tag, Pixel Button...). */
export const popup: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Par({ name: "Pop", preset: "pixels", count: 40, y: 540, start: 0.25, color: s.accent, color2: "#fff", speed: 360, size: 9, gravity: 700 }),
  Shp({ name: "Panel", shape: "rect", glass: true, radius: 28, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 2, width: 1000, height: 300, y: 540,
    keyframes: k("scale", [0, 0], [0.45, 1.06, "spring"], [0.7, 1], [s.dur - 0.5, 1], [s.dur, 0, "easeIn"]) }),
  headOr(s, s.sprite, { x: 650, y: 540, size: 200, view: "3d", name: "Icon",
    kfs: k("scale", [0, 0], [0.6, 1.1, "spring"], [0.9, 1], [s.dur - 0.5, 1], [s.dur, 0, "easeIn"]) }),
  Txt({ text: s.title, x: 1090, y: 500, width: 620, align: "left", fontSize: fit(s.title, 620, 60, "Silkscreen"), fontFamily: "Silkscreen", fill: "#fff", typewriter: true,
    keyframes: k("opacity", [0.5, 0], [0.7, 1]) }),
  Txt({ text: s.sub, x: 1090, y: 585, width: 620, align: "left", fontSize: 30, fontStyle: "600", fill: s.accent, keyframes: k("opacity", [1.1, 0], [1.4, 1]) }),
]);

/** Side info card with stat bars: Item Detail, Boss Info, Character Stats, Quest Panel, Inventory... */
export const card: Arch = (s, v) => {
  const right = v % 2 === 0;
  const cx = right ? 1330 : 590;
  const hx = right ? 560 : 1360;
  const stats = ["POWER", "SPEED", "DEFENSE", "MAGIC"];
  return makeScene(s.title, s.dur, gradientBg(s.accent), [
    hero(s, { x: hx, y: 560, size: s.sprite === "skin" ? 760 : 560, spin: 0.15,
      kfs: [...k("opacity", [0, 0], [0.6, 1]), ...k("y", [0, 640], [0.9, 560, "spring"]), ...k("scale", [0, 0.6], [1, 1, "spring"])] }),
    Shp({ name: "Card", shape: "rect", glass: true, radius: 32, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 2, width: 780, height: 780, x: cx, y: 540,
      keyframes: k("x", [0, right ? 2500 : -600], [0.8, cx, "spring"]) }),
    Txt({ text: s.title.toUpperCase(), x: cx, y: 270, width: 680, fontSize: fit(s.title, 680, 54, "Russo One"), fontFamily: "Russo One", fill: "#fff", glow: s.accent, glowBlur: 20,
      keyframes: k("opacity", [0.7, 0], [1, 1]) }),
    Txt({ text: s.sub, x: cx, y: 340, width: 680, fontSize: 28, fontStyle: "600", fill: s.accent, keyframes: k("opacity", [0.9, 0], [1.2, 1]) }),
    Shp({ name: "Divider", shape: "rect", fill: s.accent, width: 0, height: 4, x: cx, y: 392,
      keyframes: k("width", [1, 0], [1.5, 620, "easeOut"]) }),
    ...stats.flatMap((st, i): Layer[] => {
      const y = 470 + i * 100;
      return [
        Txt({ text: st, x: cx - 200, y, width: 240, align: "left", fontSize: 28, fontFamily: "Orbitron", fill: "#cfd3ff", keyframes: k("opacity", [1.2 + i * 0.15, 0], [1.5 + i * 0.15, 1]) }),
        Shp({ name: `${st} track`, shape: "rect", radius: 10, fill: "#ffffff", opacity: 0.12, width: 340, height: 22, x: cx + 120, y }),
        Shp({ name: `${st} fill`, shape: "rect", radius: 10, fill: s.accent, width: 0, height: 22, x: cx + 120, y,
          keyframes: [...k("width", [1.3 + i * 0.15, 0], [2 + i * 0.15, 120 + ((i * 53 + v * 37) % 220), "easeOut"]), ...k("x", [1.3 + i * 0.15, cx - 50], [2 + i * 0.15, cx - 50 + (120 + ((i * 53 + v * 37) % 220)) / 2, "easeOut"])] }),
      ];
    }),
  ]);
};

/** Big bouncing 3D-style title (Chrome Fantasy, Bouncy Minecraft, Documentary titles...). */
export const title: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Par({ name: "Ambient", preset: v === 1 ? "snow" : "embers", burst: false, count: 60, width: W, height: H, color: s.accent, color2: "#fff", speed: 90, size: 5 }),
  Txt({ name: "Shadow", text: s.title, y: 560, width: 1700, fontSize: fit(s.title, 1700, 190, v === 0 ? "Press Start 2P" : v === 1 ? "Cinzel" : "Bungee"), fontFamily: v === 0 ? "Press Start 2P" : v === 1 ? "Cinzel" : "Bungee", fill: shade(s.accent, 0.35), stroke: shade(s.accent, 0.2), strokeWidth: 14,
    keyframes: [...k("y", [0, -300], [0.8, 580, "bounce"]), ...k("opacity", [0, 0], [0.2, 1, "linear"])] }),
  Txt({ text: s.title, y: 540, width: 1700, fontSize: fit(s.title, 1700, 190, v === 0 ? "Press Start 2P" : v === 1 ? "Cinzel" : "Bungee"), fontFamily: v === 0 ? "Press Start 2P" : v === 1 ? "Cinzel" : "Bungee", fill: "#ffffff", stroke: s.accent, strokeWidth: 6, glow: s.accent, glowBlur: 40,
    keyframes: [...k("y", [0, -320], [0.8, 540, "bounce"]), ...k("scale", [0.8, 1.15], [1.1, 1, "spring"]), ...k("opacity", [0, 0], [0.2, 1, "linear"])] }),
  Par({ name: "Impact", preset: "sparks", y: 600, start: 0.8, count: 70, color: s.accent, color2: "#fff", speed: 520, gravity: 600, seed: 9 }),
  Txt({ text: s.sub, y: 720, width: 1500, fontSize: 46, fontStyle: "600", fill: s.accent, keyframes: k("opacity", [1.2, 0], [1.8, 1]) }),
]);

/** RGB-split glitch title. */
export const glitch: Arch = (s) => {
  const jit = (amp: number) => k("x", [0, W / 2], [0.8, W / 2], [0.86, W / 2 + amp, "hold"], [0.92, W / 2 - amp, "hold"], [0.98, W / 2 + amp / 2, "hold"], [1.05, W / 2, "hold"], [2.6, W / 2], [2.66, W / 2 - amp, "hold"], [2.72, W / 2, "hold"]);
  const t = (name: string, fill: string, amp: number, op: number) =>
    Txt({ name, text: s.title, width: 1700, fontSize: fit(s.title, 1700, 170, "Orbitron"), fontFamily: "Orbitron", fill, opacity: op, keyframes: [...jit(amp), ...k("opacity", [0, 0], [0.3, op, "linear"])] });
  return makeScene(s.title, s.dur, gradientBg(s.accent), [
    t("Cyan", "#00f0ff", 22, 0.85), t("Magenta", "#ff2d8a", -22, 0.85), t("White", "#ffffff", 0, 1),
    Shp({ name: "Scan", shape: "rect", fill: "#ffffff", opacity: 0.08, width: W, height: 8, x: W / 2, y: 0, keyframes: k("y", [0, 0], [s.dur, H, "linear"]) }),
    Txt({ text: s.sub, y: 720, width: 1400, fontSize: 40, fontFamily: "VT323", fill: s.accent, typewriter: true, keyframes: k("opacity", [0.8, 0], [0.9, 1]) }),
  ]);
};

/** Logo reveal with expanding ring + light sweep. */
export const logo: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Shp({ name: "Ring A", shape: "ring", fill: "", stroke: s.accent, strokeWidth: 6, width: 400, height: 400,
    keyframes: [...k("scale", [0, 0.1], [1.2, 3.2, "easeOut"]), ...k("opacity", [0, 1], [1.4, 0, "linear"])] }),
  Shp({ name: "Ring B", shape: "ring", fill: "", stroke: "#fff", strokeWidth: 3, width: 400, height: 400,
    keyframes: [...k("scale", [0.2, 0.1], [1.5, 2.4, "easeOut"]), ...k("opacity", [0.2, 1], [1.6, 0, "linear"])] }),
  hero({ ...s, sprite: s.sprite === "skin" ? "crown" : s.sprite }, { x: W / 2, y: 410, size: 300, spin: v === 1 ? 0.4 : 0,
    kfs: [...k("scale", [0, 0], [0.9, 1.2, "spring"], [1.2, 1]), ...k("rotation", [0, -40], [1, 0, "spring"])] }),
  Txt({ text: s.title.toUpperCase(), y: 700, width: 1700, fontSize: fit(s.title, 1700, 130, "Cinzel"), fontFamily: "Cinzel", fill: "#fff", glow: s.accent, glowBlur: 30,
    keyframes: [...k("scale", [0.7, 0.6], [1.5, 1, "spring"]), ...k("opacity", [0.7, 0], [1.1, 1])] }),
  Shp({ name: "Sweep", shape: "rect", fill: "#ffffff", opacity: 0.35, width: 120, height: 700, rotation: 20, y: 540,
    keyframes: [...k("x", [1.4, -200], [2.4, W + 200, "easeInOut"])] }),
  Txt({ text: s.sub, y: 810, width: 1500, fontSize: 36, fontStyle: "600", fill: s.accent, keyframes: k("opacity", [1.6, 0], [2.1, 1]) }),
]);

/** Transition wipes on a transparent background (drop-in overlays). */
export const wipe: Arch = (s, v) => {
  const n = 5;
  const layers: Layer[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = i * 0.12;
    const y = 120 + i * 210;
    if (v === 0) {
      for (const [e, op] of [[0, 1], [0.07, 0.4], [0.14, 0.18]] as const) {
        layers.push(Shp({ name: `Ball ${i + 1}${e ? " echo" : ""}`, shape: "ellipse", fill: i % 2 ? s.accent : shade(s.accent, 0.6), width: 700, height: 700, y, opacity: op,
          keyframes: [...k("x", [t0 + e, -500, "quintInOut"], [t0 + e + 0.9, W / 2, "quintInOut"], [t0 + e + 1.1, W / 2, "linear"], [t0 + e + 2, W + 500, "quintInOut"]), ...k("scale", [t0 + e, 0.5], [t0 + e + 0.9, 1.6, "quintInOut"], [t0 + e + 2, 0.5, "quintInOut"])] }));
      }
    } else if (v === 1) {
      layers.push(Shp({ name: `Bar ${i + 1}`, shape: "rect", fill: i % 2 ? s.accent : shade(s.accent, 0.6), width: W + 100, height: 230, y: 108 + i * 216,
        keyframes: k("x", [t0, -W], [t0 + 0.7, W / 2, "easeInOut"], [t0 + 1.2, W / 2, "linear"], [t0 + 1.9, W * 1.6, "easeInOut"]) }));
    } else {
      layers.push(Shp({ name: `Disc ${i + 1}`, shape: "ring", fill: "", stroke: i % 2 ? s.accent : "#fff", strokeWidth: 60 - i * 8, width: 600, height: 600,
        keyframes: [...k("scale", [t0, 0], [t0 + 1.2, 5 - i * 0.4, "easeOut"]), ...k("opacity", [t0, 1], [t0 + 1.4, 0, "linear"])] }));
    }
  }
  return makeScene(s.title, s.dur, clearBg(), layers);
};

/** Glass shatter / physics shards / impact bursts on transparent background. */
export const shatter: Arch = (s, v) => {
  const shards: Layer[] = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (i % 3) * 0.2;
    const d = 420 + ((i * 97) % 520);
    const x1 = W / 2 + Math.cos(a) * d, y0 = H / 2 + Math.sin(a) * d * 0.5;
    const size = 90 + ((i * 53) % 120);
    shards.push(Shp({ name: `Shard ${i + 1}`, shape: "tri", glass: true, fill: "#bfe9ff", stroke: "#ffffff", strokeWidth: 2, width: size, height: size * 1.2,
      rotation: (i * 47) % 360,
      keyframes: [
        ...k("x", [0.45, W / 2], [2.2, x1, "easeOut"]),
        ...k("y", [0.45, H / 2], [1.1, y0, "easeOut"], [2.3, y0 + 700 + (i % 5) * 80, "easeIn"]),
        ...k("rotation", [0.45, (i * 47) % 360], [2.3, (i * 47) % 360 + (i % 2 ? 540 : -540), "linear"]),
        ...k("opacity", [0, 0], [0.45, 0, "hold"], [0.46, 1, "hold"], [2, 1, "linear"], [2.5, 0, "linear"]),
      ] }));
  }
  return makeScene(s.title, s.dur, clearBg(), [
    Shp({ name: "Flash", shape: "rect", fill: "#ffffff", width: W, height: H, keyframes: k("opacity", [0.4, 0], [0.45, v === 2 ? 0.9 : 0.7, "linear"], [0.9, 0, "easeOut"]) }),
    Shp({ name: "Shockwave", shape: "ring", fill: "", stroke: s.accent, strokeWidth: 18, width: 300, height: 300,
      keyframes: [...k("scale", [0.45, 0.1], [1.6, 7, "easeOut"]), ...k("opacity", [0.45, 1], [1.6, 0, "linear"])] }),
    ...shards,
    Par({ name: "Dust", preset: "sparks", count: 110, y: H / 2, start: 0.45, color: s.accent, color2: "#ffffff", speed: 700, gravity: 800, seed: 21 + v }),
  ]);
};

/** Falling items / confetti rain. */
export const falling: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  ...Array.from({ length: 14 }, (_, i) =>
    s.sprite === "skin"
      ? Skn({ name: `Head ${i + 1}`, part: "head", view: "3d", pitch: 10, pose: "none", shadow: false, width: 140, height: 140, x: 140 + ((i * 137) % 1640), y: 0, rotation: 0,
          keyframes: [...k("y", [i * 0.18, -200], [i * 0.18 + 2.2, H + 200, "easeIn"]), ...k("rotation", [i * 0.18, -30], [i * 0.18 + 2.2, 30 + (i % 3) * 40, "linear"])] })
      : Itm({ name: `Item ${i + 1}`, sprite: ["diamond", "emerald", "coin", "heart", "star", "sword"][(i + v) % 6], width: 150, height: 150, x: 140 + ((i * 137) % 1640),
          keyframes: [...k("y", [i * 0.18, -200], [i * 0.18 + 2.2, H + 200, "easeIn"]), ...k("rotation", [i * 0.18, -30], [i * 0.18 + 2.2, 30 + (i % 3) * 40, "linear"])] })),
  Txt({ text: s.title.toUpperCase(), y: 540, width: 1500, fontSize: fit(s.title, 1500, 110, "Bungee"), fontFamily: "Bungee", fill: "#fff", glow: s.accent, glowBlur: 30, keyframes: k("scale", [0.6, 0], [1.2, 1, "spring"]) }),
]);

/** Social post / tweet / comment card with avatar and typed text. */
export const social: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Shp({ name: "Card", shape: "rect", glass: true, radius: 36, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 2, width: 1200, height: 460, y: 500,
    keyframes: k("scale", [0, 0.6], [0.6, 1, "spring"], [s.dur - 0.5, 1], [s.dur, 0, "easeIn"]) }),
  Skn({ name: "Avatar", part: "head", view: "3d", pitch: 10, sway: 12, shadow: false, width: 150, height: 150, x: 460, y: 410, keyframes: k("scale", [0.3, 0], [0.8, 1, "spring"]) }),
  Txt({ text: "Creator Name", x: 960, y: 385, width: 560, align: "left", fontSize: 44, fill: "#fff", keyframes: k("opacity", [0.6, 0], [0.9, 1]) }),
  Txt({ text: "@handle  ·  now", x: 960, y: 440, width: 560, align: "left", fontSize: 28, fontStyle: "600", fill: "#9aa0c8", keyframes: k("opacity", [0.7, 0], [1, 1]) }),
  Txt({ text: s.sub, x: 1000, y: 540, width: 960, align: "left", fontSize: 44, fontStyle: "600", fill: "#fff", typewriter: true, keyframes: k("opacity", [1, 0], [1.1, 1]) }),
  Txt({ text: "♥ #   ↻ 1.2K   💬 340", x: 1000, y: 660, width: 900, align: "left", fontSize: 32, fill: s.accent, countTo: 24800 * (v + 1), keyframes: k("opacity", [2, 0], [2.3, 1]) }),
]);

/** Subscriber / milestone counter with progress bar. */
export const milestone: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Par({ name: "Confetti", preset: "confetti", count: 120, y: 420, start: s.dur - 2.2, color: s.accent, color2: "#ffd23f", speed: 700, gravity: 900, size: 12, seed: 5 }),
  Txt({ text: s.title.toUpperCase(), y: 250, width: 1500, fontSize: fit(s.title, 1500, 56, "Orbitron"), fontFamily: "Orbitron", fill: s.accent, keyframes: k("opacity", [0, 0], [0.5, 1]) }),
  Txt({ text: "#", y: 470, width: 1600, fontSize: 280, fontFamily: "Russo One", fill: "#fff", glow: s.accent, glowBlur: 40, countTo: [1000, 100000, 1000000][v % 3], keyframes: k("scale", [0, 0.7], [0.8, 1, "spring"]) }),
  Shp({ name: "Track", shape: "rect", radius: 18, fill: "#ffffff", opacity: 0.12, width: 1200, height: 36, y: 700 }),
  Shp({ name: "Gem bar", shape: "rect", radius: 18, fill: s.accent, width: 0, height: 36, x: 360, y: 700,
    keyframes: [...k("width", [0.4, 0], [s.dur - 2.4, 1200, "easeInOut"]), ...k("x", [0.4, 360], [s.dur - 2.4, 960, "easeInOut"])] }),
  Txt({ text: s.sub, y: 800, width: 1400, fontSize: 40, fontStyle: "600", fill: "#cfd3ff", keyframes: k("opacity", [1, 0], [1.5, 1]) }),
]);

/** Search bar / UI motion graphics. */
export const search: Arch = (s) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Shp({ name: "Bar", shape: "rect", glass: true, radius: 60, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 2, width: 1300, height: 120, y: 330,
    keyframes: k("scale", [0, 0.2], [0.6, 1, "spring"]) }),
  Shp({ name: "Lens", shape: "ring", fill: "", stroke: "#fff", strokeWidth: 8, width: 44, height: 44, x: 370, y: 326 }),
  Txt({ text: s.sub, x: 1010, y: 330, width: 1000, align: "left", fontSize: 44, fontStyle: "600", fill: "#fff", typewriter: true, keyframes: k("opacity", [0.8, 0], [0.9, 1]) }),
  Shp({ name: "Cursor", shape: "rect", fill: s.accent, width: 4, height: 60, x: 1540, y: 330, keyframes: k("opacity", [0.8, 1, "hold"], [1.1, 0, "hold"], [1.4, 1, "hold"], [1.7, 0, "hold"], [2, 1, "hold"], [2.3, 0, "hold"]) }),
  ...[0, 1, 2].flatMap((i): Layer[] => [
    Shp({ name: `Result ${i + 1}`, shape: "rect", glass: true, radius: 26, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 1, width: 1300, height: 140, y: 530 + i * 170,
      keyframes: [...k("x", [2.2 + i * 0.2, W / 2 + 900], [2.8 + i * 0.2, W / 2, "spring"]), ...k("opacity", [2.2 + i * 0.2, 0], [2.5 + i * 0.2, 1])] }),
    Txt({ text: `${s.title} — result ${i + 1}`, x: 760, y: 530 + i * 170, width: 700, align: "left", fontSize: 36, fill: "#fff", keyframes: k("opacity", [2.6 + i * 0.2, 0], [3 + i * 0.2, 1]) }),
  ]),
]);

/** Documentary comparison / connection lines. */
export const docu: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  Txt({ text: s.title.toUpperCase(), y: 150, width: 1600, fontSize: fit(s.title, 1600, 64, "Cinzel"), fontFamily: "Cinzel", fill: "#fff", keyframes: k("opacity", [0, 0], [0.6, 1]) }),
  ...[-1, 1].flatMap((d): Layer[] => [
    Shp({ name: d < 0 ? "Left card" : "Right card", shape: "rect", glass: true, radius: 30, fill: "#ffffff", stroke: "#ffffff", strokeWidth: 2, width: 520, height: 520, x: W / 2 + d * 600, y: 560,
      keyframes: k("scale", [0.4, 0], [1, 1, "spring"]) }),
    Itm({ name: "Subject", sprite: d < 0 ? "sword" : "shield", width: 300, height: 300, x: W / 2 + d * 600, y: 520, glow: s.accent, keyframes: k("scale", [0.9, 0], [1.4, 1, "spring"]) }),
    Txt({ text: d < 0 ? "OPTION A" : "OPTION B", x: W / 2 + d * 600, y: 750, width: 480, fontSize: 38, fontFamily: "Orbitron", fill: "#fff", keyframes: k("opacity", [1.3, 0], [1.6, 1]) }),
  ]),
  Shp({ name: "Connector", shape: "rect", fill: s.accent, width: 0, height: 8, y: 560, keyframes: k("width", [1.6, 0], [2.6, 480, "easeInOut"]) }),
  Shp({ name: "Badge", shape: "ellipse", fill: s.accent, width: 120, height: 120, y: 560, keyframes: k("scale", [2.5, 0], [2.9, 1, "spring"]) }),
  Txt({ text: v === 1 ? "→" : "VS", y: 560, width: 120, fontSize: 48, fontFamily: "Russo One", fill: "#000", keyframes: k("scale", [2.7, 0], [3.1, 1, "spring"]) }),
  Txt({ text: s.sub, y: 920, width: 1500, fontSize: 36, fontStyle: "600", fill: "#cfd3ff", keyframes: k("opacity", [3, 0], [3.5, 1]) }),
]);

/** Polaroid / thumbnail frames that sway in. */
export const thumb: Arch = (s, v) => makeScene(s.title, s.dur, gradientBg(s.accent), [
  ...[0, 1, 2].flatMap((i): Layer[] => {
    const x = 560 + i * 400, rot = (i - 1) * 7 + (v - 1) * 2;
    return [
      Shp({ name: `Polaroid ${i + 1}`, shape: "rect", radius: 10, fill: "#f4f1ea", width: 420, height: 520, x, y: 520, rotation: rot,
        keyframes: [...k("y", [i * 0.25, 1300], [i * 0.25 + 0.8, 520, "spring"]), ...k("rotation", [i * 0.25, rot + 25], [i * 0.25 + 0.8, rot, "spring"], [s.dur - 0.5, rot + 1.5, "easeInOut"])] }),
      Shp({ name: `Photo ${i + 1}`, shape: "rect", radius: 6, fill: shade(s.accent, 0.6), width: 360, height: 360, x, y: 480, rotation: rot,
        keyframes: [...k("y", [i * 0.25, 1260], [i * 0.25 + 0.8, 480, "spring"]), ...k("rotation", [i * 0.25, rot + 25], [i * 0.25 + 0.8, rot, "spring"], [s.dur - 0.5, rot + 1.5, "easeInOut"])] }),
      s.sprite === "skin"
        ? Skn({ name: `Subject ${i + 1}`, part: "head", view: "3d", pitch: 10, yaw: -26 + i * 14, sway: 8, pose: "idle", shadow: false, width: 280, height: 280, x, y: 480, keyframes: k("y", [i * 0.25, 1260], [i * 0.25 + 0.8, 480, "spring"]) })
        : Itm({ name: `Subject ${i + 1}`, sprite: s.sprite, width: 240, height: 240, x, y: 480, glow: s.accent, keyframes: k("y", [i * 0.25, 1260], [i * 0.25 + 0.8, 480, "spring"]) }),
    ];
  }),
  Txt({ text: s.title.toUpperCase(), y: 900, width: 1600, fontSize: fit(s.title, 1600, 80, "Anton"), fontFamily: "Anton", fill: "#fff", glow: s.accent, glowBlur: 24, keyframes: k("opacity", [1.1, 0], [1.5, 1]) }),
]);

/** Nether-portal style block-by-block build. */
export const portal: Arch = (s) => {
  const blocks: Layer[] = [];
  const cols = 4, rows = 5, bs = 120;
  const x0 = W / 2 - (cols * bs) / 2 + bs / 2, y0 = 200;
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r > 0 && r < rows - 1 && c > 0 && c < cols - 1) continue;
    blocks.push(Shp({ name: `Obsidian ${n + 1}`, shape: "rect", fill: n % 3 ? "#1b1030" : "#2b1a4a", stroke: "#0a0614", strokeWidth: 4, width: bs, height: bs, x: x0 + c * bs, y: y0 + r * bs + 100,
      keyframes: [...k("scale", [0.2 + n * 0.12, 0], [0.5 + n * 0.12, 1, "spring"]), ...k("y", [0.2 + n * 0.12, y0 + r * bs - 200], [0.5 + n * 0.12, y0 + r * bs + 100, "bounce"])] }));
    n++;
  }
  const t = 0.5 + n * 0.12;
  return makeScene(s.title, s.dur, gradientBg("#7a2fff"), [
    ...blocks,
    Shp({ name: "Portal", shape: "rect", fill: "#a24cff", opacity: 0.8, width: 240, height: 360, x: W / 2, y: 540 + 100 - 60,
      keyframes: [...k("opacity", [t, 0], [t + 0.5, 0.85, "linear"]), ...k("scale", [t, 0.2], [t + 0.8, 1, "spring"], [t + 2, 1.04, "easeInOut"])] }),
    Par({ name: "Portal motes", preset: "embers", burst: false, count: 50, width: 240, height: 360, y: 580, start: t, color: "#d6a8ff", color2: "#ff7ae0", speed: 120, size: 6 }),
    Txt({ text: s.title.toUpperCase(), y: 940, width: 1500, fontSize: fit(s.title, 1500, 64, "Press Start 2P"), fontFamily: "Press Start 2P", fill: "#fff", glow: "#a24cff", glowBlur: 28, keyframes: k("opacity", [t, 0], [t + 0.6, 1]) }),
  ]);
};

export const ARCHETYPES = { showcase, popup, card, title, glitch, logo, wipe, shatter, falling, social, milestone, search, docu, thumb, portal } as const;
export type ArchName = keyof typeof ARCHETYPES;
