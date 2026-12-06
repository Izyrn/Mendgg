/** Minecraft skin helpers: composite a front-facing head or full body from a 64x64 skin atlas. */

type Rect = [number, number, number, number]; // sx, sy, sw, sh
const SCALE = 16;

// [source rect, destination x, destination y] on a 16x32 pixel body canvas
const BODY: [Rect, number, number][] = [
  [[8, 8, 8, 8], 4, 0], // head
  [[20, 20, 8, 12], 4, 8], // torso
  [[44, 20, 4, 12], 0, 8], // right arm
  [[36, 52, 4, 12], 12, 8], // left arm (64x64 skins)
  [[4, 20, 4, 12], 4, 20], // right leg
  [[20, 52, 4, 12], 8, 20], // left leg
];
const OVERLAY: [Rect, number, number][] = [
  [[40, 8, 8, 8], 4, 0], // hat
  [[20, 36, 8, 12], 4, 8], // jacket
  [[44, 36, 4, 12], 0, 8],
  [[52, 52, 4, 12], 12, 8],
  [[4, 36, 4, 12], 4, 20],
  [[4, 52, 4, 12], 8, 20],
];

let defaultSkin: string | null = null;
/** A neutral built-in skin so templates work with no upload. */
export function defaultSkinUrl(): string {
  if (typeof document === "undefined") return "";
  if (defaultSkin) return defaultSkin;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const f = (col: string, r: Rect) => { g.fillStyle = col; g.fillRect(...r); };
  f("#b98560", [0, 0, 64, 64]);
  f("#6b4a2b", [8, 0, 16, 8]); // hair top
  f("#6b4a2b", [8, 8, 8, 3]); // fringe
  f("#ffffff", [10, 12, 2, 1]); f("#ffffff", [14, 12, 2, 1]);
  f("#4b3fb8", [11, 12, 1, 1]); f("#4b3fb8", [14, 12, 1, 1]);
  f("#8a4b3a", [11, 15, 4, 1]);
  f("#18b8c8", [16, 16, 24, 16]); // torso + arms band
  f("#18b8c8", [40, 16, 16, 16]);
  f("#18b8c8", [32, 48, 16, 16]);
  f("#3d3a9e", [0, 16, 16, 16]); // legs
  f("#3d3a9e", [16, 48, 16, 16]);
  f("#b98560", [44, 20, 4, 12]); f("#b98560", [36, 52, 4, 12]);
  defaultSkin = c.toDataURL();
  return defaultSkin;
}

export function composeSkin(img: HTMLImageElement, part: "head" | "full"): HTMLCanvasElement {
  const out = document.createElement("canvas");
  const g = out.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const legacy = img.height <= 32; // 64x32 skins have no separate left limbs / overlays
  const blit = ([sx, sy, sw, sh]: Rect, dx: number, dy: number) =>
    g.drawImage(img, sx, sy, sw, sh, dx * SCALE, dy * SCALE, sw * SCALE, sh * SCALE);

  if (part === "head") {
    out.width = out.height = 8 * SCALE;
    blit([8, 8, 8, 8], 0, 0);
    blit([40, 8, 8, 8], 0, 0);
    return out;
  }
  out.width = 16 * SCALE;
  out.height = 32 * SCALE;
  for (const [rect, dx, dy] of BODY) {
    // legacy skins mirror the right limbs onto the left
    const r: Rect = legacy && rect[1] === 52 ? (rect[0] === 36 ? [44, 20, 4, 12] : [4, 20, 4, 12]) : rect;
    blit(r, dx, dy);
  }
  if (legacy) blit([40, 8, 8, 8], 4, 0);
  else OVERLAY.forEach(([rect, dx, dy]) => blit(rect, dx, dy));
  return out;
}
