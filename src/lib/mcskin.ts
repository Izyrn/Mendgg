// Minecraft skin pipeline. Shared with the Remotion bundle → relative imports only.
import type { SkinModel, SkinSpec } from "./types";

export class SkinError extends Error {}

export const MAX_SKIN_BYTES = 4 * 1024 * 1024;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => rej(new SkinError("That file could not be read as an image."));
    i.src = src;
  });
}

export const readAsDataURL = (f: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(new SkinError("Could not read the file."));
    r.readAsDataURL(f);
  });

const canvasOf = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  return [c, g] as const;
};

/** Valid skin sizes: 64x64, 64x32 and HD multiples (128x128, 128x64 …). */
export function checkSkinSize(w: number, h: number) {
  if (w < 64 || w % 64 !== 0 || w > 1024 || (h !== w && h !== w / 2))
    throw new SkinError(`Skins must be 64×64 or 64×32 (HD multiples allowed). This image is ${w}×${h}.`);
}

/** Alex ("slim") skins leave the 4th arm column transparent; Steve skins use it. */
function detectModel(g: CanvasRenderingContext2D, f: number): SkinModel {
  const areas: [number, number, number, number][] = [
    [50, 16, 2, 4], [54, 20, 2, 12], // right arm: top + front/back edge columns
    [42, 48, 2, 4], [46, 52, 2, 12], // left arm
  ];
  for (const [x, y, w, h] of areas) {
    const d = g.getImageData(x * f, y * f, w * f, h * f).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] !== 0) return "steve";
  }
  return "alex";
}

/**
 * Validate + normalise an uploaded skin.
 *  • accepts 64x64, 64x32 and HD multiples
 *  • 64x32 legacy skins are expanded to 64x64 (left limbs mirrored from the right)
 *  • detects Steve vs Alex arms (override with `model`)
 *  • keeps per-pixel alpha so hat / jacket / sleeve / pants layers stay transparent
 */
export async function parseSkinURL(src: string, model?: SkinModel | "auto", name?: string): Promise<SkinSpec> {
  const img = await loadImage(src);
  const w = img.naturalWidth, h = img.naturalHeight;
  checkSkinSize(w, h);
  const f = w / 64;
  const legacy = h === w / 2;

  const [raw, rg] = canvasOf(w, h);
  rg.drawImage(img, 0, 0);
  const detected: SkinModel = legacy ? "steve" : detectModel(rg, f);

  const [out, g] = canvasOf(64 * f, 64 * f);
  g.drawImage(raw, 0, 0);

  if (legacy) {
    // Mojang's "notch transparency hack": a legacy hat area with no transparency is discarded.
    const hat = rg.getImageData(32 * f, 0, 32 * f, 16 * f).data;
    let hasTransparency = false;
    for (let i = 3; i < hat.length; i += 4) if (hat[i] < 128) { hasTransparency = true; break; }
    if (!hasTransparency) g.clearRect(32 * f, 0, 32 * f, 16 * f);

    // mirror right arm → left arm slot, right leg → left leg slot
    const flip = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number) => {
      g.save();
      g.translate((dx + sw) * f, dy * f);
      g.scale(-1, 1);
      g.drawImage(raw, sx * f, sy * f, sw * f, sh * f, 0, 0, sw * f, sh * f);
      g.restore();
    };
    const mirror = (tu: number, tv: number, nu: number, nv: number) => {
      const d = 4, bw = 4, bh = 12;
      flip(tu + d, tv, bw, d, nu + d, nv); // top
      flip(tu + d + bw, tv, bw, d, nu + d + bw, nv); // bottom
      flip(tu + d, tv + d, bw, bh, nu + d, nv + d); // front
      flip(tu + 2 * d + bw, tv + d, bw, bh, nu + 2 * d + bw, nv + d); // back
      flip(tu + d + bw, tv + d, d, bh, nu, nv + d); // old left → new right
      flip(tu, tv + d, d, bh, nu + d + bw, nv + d); // old right → new left
    };
    mirror(40, 16, 32, 48); // arm
    mirror(0, 16, 16, 48); // leg
  }

  const m = !model || model === "auto" ? detected : model;
  return { url: out.toDataURL("image/png"), model: m, name };
}

export async function parseSkinFile(file: File, model?: SkinModel | "auto"): Promise<SkinSpec> {
  if (file.type && file.type !== "image/png") throw new SkinError("Minecraft skins must be PNG files.");
  if (file.size > MAX_SKIN_BYTES) throw new SkinError("That file is too large for a skin (max 4 MB).");
  return parseSkinURL(await readAsDataURL(file), model, file.name.replace(/\.png$/i, ""));
}

/**
 * Head upload. Accepts either a full skin (the head + hat is extracted) or a square head image
 * (8×8, 16×16 … 1024×1024). Returns a single front-face PNG with transparency preserved.
 */
export async function parseHeadFile(file: File): Promise<string> {
  if (file.type && file.type !== "image/png") throw new SkinError("Head images must be PNG files.");
  if (file.size > MAX_SKIN_BYTES) throw new SkinError("That file is too large (max 4 MB).");
  const img = await loadImage(await readAsDataURL(file));
  const w = img.naturalWidth, h = img.naturalHeight;
  if (w >= 64 && w % 64 === 0 && (h === w || h === w / 2)) {
    const f = w / 64;
    const [c, g] = canvasOf(8 * f, 8 * f);
    g.drawImage(img, 8 * f, 8 * f, 8 * f, 8 * f, 0, 0, 8 * f, 8 * f);
    g.drawImage(img, 40 * f, 8 * f, 8 * f, 8 * f, 0, 0, 8 * f, 8 * f);
    return c.toDataURL("image/png");
  }
  if (w !== h || w < 8 || w > 1024 || (w & (w - 1)) !== 0)
    throw new SkinError(`Heads must be square (8×8, 16×16, 32×32 …) or a full skin. This image is ${w}×${h}.`);
  const [c, g] = canvasOf(w, h);
  g.drawImage(img, 0, 0);
  return c.toDataURL("image/png");
}

// ───────────────────────── built-in default skin ─────────────────────────
// Original artwork (not a Mojang skin). Only used until the user uploads their own.

function hash(x: number, y: number) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

let defaultSpec: SkinSpec | null = null;
export function defaultSkinSpec(): SkinSpec {
  if (defaultSpec) return defaultSpec;
  if (typeof document === "undefined") return { url: "", model: "steve", name: "Default" }; // SSR stub (never rendered)
  const [c, g] = canvasOf(64, 64);
  const fill = (x: number, y: number, w: number, h: number, col: string, noise = 0.07) => {
    const [r, gg, b] = hex(col);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const k = 1 + (hash(i, j) - 0.5) * noise * 2;
      g.fillStyle = `rgb(${Math.min(255, r * k) | 0},${Math.min(255, gg * k) | 0},${Math.min(255, b * k) | 0})`;
      g.fillRect(i, j, 1, 1);
    }
  };
  const px = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const SKIN = "#b9805a", HAIR = "#2f2118", SHIRT = "#1fb0c4", SHIRT_D = "#15808f", PANTS = "#363b8f", SHOE = "#23242c";

  // head: right(0,8) front(8,8) left(16,8) back(24,8) top(8,0) bottom(16,0)
  fill(0, 8, 32, 8, SKIN); fill(8, 0, 16, 8, SKIN);
  fill(8, 0, 8, 8, HAIR); fill(0, 8, 8, 3, HAIR); fill(8, 8, 8, 2, HAIR); fill(16, 8, 8, 3, HAIR); fill(24, 8, 8, 8, HAIR);
  fill(11, 10, 2, 1, HAIR); fill(13, 10, 2, 1, HAIR); // fringe notches
  fill(0, 11, 2, 2, HAIR); fill(22, 11, 2, 2, HAIR);
  // face
  px(9, 11, "#f4f4f4"); px(10, 11, "#f4f4f4"); px(13, 11, "#f4f4f4"); px(14, 11, "#f4f4f4");
  px(10, 11, "#3a5fd0"); px(13, 11, "#3a5fd0");
  px(9, 10, "#1e140d"); px(10, 10, "#1e140d"); px(13, 10, "#1e140d"); px(14, 10, "#1e140d");
  px(11, 13, "#9d6a47"); px(12, 13, "#9d6a47");
  px(10, 14, "#7a3b34"); px(11, 14, "#7a3b34"); px(12, 14, "#7a3b34"); px(13, 14, "#7a3b34");
  // body: right(16,20,4) front(20,20,8) left(28,20,4) back(32,20,8) top(20,16,8x4) bottom(28,16,8x4)
  fill(16, 20, 24, 12, SHIRT); fill(20, 16, 16, 4, SHIRT);
  fill(20, 30, 8, 2, SHIRT_D); fill(32, 30, 8, 2, SHIRT_D);
  fill(22, 20, 4, 1, SHIRT_D); // collar
  px(23, 24, "#e9fbff"); px(24, 24, "#e9fbff"); px(23, 25, "#e9fbff"); px(24, 25, "#e9fbff"); // chest logo
  // arms (right at 40,16 · left at 32,48): short sleeve, bare forearm; faces occupy rows 4..15
  for (const [ox, oy] of [[40, 16], [32, 48]]) {
    fill(ox, oy, 16, 16, SHIRT);
    fill(ox, oy + 8, 16, 8, SKIN, 0.06); // forearm
    fill(ox + 8, oy, 4, 4, SKIN, 0.05); // hand (bottom face)
    fill(ox, oy + 7, 16, 1, SHIRT_D, 0.04); // sleeve hem
  }
  // legs (right at 0,16 · left at 16,48): pants then shoes
  for (const [ox, oy] of [[0, 16], [16, 48]]) {
    fill(ox, oy, 16, 16, PANTS);
    fill(ox, oy + 10, 16, 2, "#2a2e73", 0.04);
    fill(ox, oy + 12, 16, 4, SHOE, 0.05);
    fill(ox + 8, oy, 4, 4, SHOE, 0.05);
  }
  defaultSpec = { url: c.toDataURL("image/png"), model: "steve", name: "Default" };
  return defaultSpec;
}

// ───────────────────────── loaded (decoded) skin ─────────────────────────
export interface LoadedSkin {
  key: string;
  tex: HTMLCanvasElement;
  /** HD scale factor (1 for 64x64) */
  f: number;
  model: SkinModel;
  headTex?: HTMLCanvasElement;
  /** cache of pre-upscaled, pre-shaded face canvases */
  cache: Map<string, HTMLCanvasElement>;
}

const done = new Map<string, LoadedSkin>();
const pending = new Map<string, Promise<LoadedSkin>>();
const keyOf = (s: SkinSpec) => `${s.model}|${s.head ?? ""}|${s.url}`;

/** Synchronous lookup — returns the skin if it has already been decoded. */
export const peekSkin = (s: SkinSpec) => done.get(keyOf(s)) ?? null;

export function loadSkin(spec: SkinSpec): Promise<LoadedSkin> {
  const key = keyOf(spec);
  const hit = pending.get(key);
  if (hit) return hit;
  const p = (async () => {
    const img = await loadImage(spec.url);
    const [tex, g] = canvasOf(img.naturalWidth, img.naturalHeight);
    g.drawImage(img, 0, 0);
    let headTex: HTMLCanvasElement | undefined;
    if (spec.head) {
      const hi = await loadImage(spec.head);
      const [hc, hg] = canvasOf(hi.naturalWidth, hi.naturalHeight);
      hg.drawImage(hi, 0, 0);
      headTex = hc;
    }
    const s: LoadedSkin = { key, tex, f: tex.width / 64, model: spec.model, headTex, cache: new Map() };
    done.set(key, s);
    return s;
  })();
  pending.set(key, p);
  p.catch(() => pending.delete(key));
  return p;
}
