/** Procedural 16x16 pixel-art item icons (original art, drawn in code). */
type Px = (x: number, y: number, c: string, w?: number, h?: number) => void;
type Row = [number, number, number]; // y, x0, x1

const rows = (p: Px, c: string, rs: Row[]) => rs.forEach(([y, a, b]) => p(a, y, c, b - a + 1, 1));

const gem = (hi: string, mid: string, lo: string) => (p: Px) => {
  const body: Row[] = [[3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 4, 11], [9, 5, 10], [10, 6, 9], [11, 7, 8]];
  rows(p, mid, body);
  rows(p, hi, [[3, 5, 8], [4, 4, 6], [5, 3, 5]]);
  rows(p, lo, [[8, 9, 11], [9, 8, 10], [10, 8, 9], [11, 7, 8]]);
  p(7, 5, "#ffffff", 2, 1);
};

export const SPRITES: Record<string, (p: Px) => void> = {
  sword: (p) => {
    for (let i = 0; i < 8; i++) { p(6 + i, 9 - i, "#e9f2f8"); p(5 + i, 9 - i, "#9db3c4"); }
    for (let i = 0; i < 5; i++) p(3 + i, 8 + i, "#d9a521");
    p(3, 12, "#7a4a1c"); p(2, 13, "#7a4a1c"); p(1, 14, "#5a3510");
  },
  pickaxe: (p) => {
    for (let i = 0; i < 9; i++) { p(3 + i, 13 - i, "#7a4a1c"); p(4 + i, 13 - i, "#5a3510"); }
    rows(p, "#b8c4cc", [[2, 7, 11], [3, 6, 7], [3, 11, 12], [4, 12, 13], [5, 13, 14], [6, 14, 14]]);
    rows(p, "#e9f2f8", [[2, 8, 10]]);
  },
  diamond: gem("#c8fbff", "#3fd8e8", "#1b8fa8"),
  emerald: gem("#b6ffc9", "#2fcf62", "#13863a"),
  apple: (p) => {
    rows(p, "#d62828", [[4, 4, 7], [4, 9, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 5, 6], [11, 9, 10]]);
    rows(p, "#ff6b6b", [[5, 4, 5], [6, 4, 4]]);
    p(8, 1, "#5a3510", 1, 3); p(9, 2, "#3aa63a", 3, 1); p(10, 1, "#3aa63a", 2, 1);
  },
  potion: (p) => {
    rows(p, "#cfe8f5", [[2, 6, 9], [3, 7, 8], [4, 7, 8]]);
    p(6, 1, "#7a4a1c", 4, 1);
    rows(p, "#e63fb0", [[7, 5, 10], [8, 4, 11], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11], [13, 5, 10]]);
    rows(p, "#ff9ae0", [[8, 5, 6], [9, 4, 5]]);
    rows(p, "#cfe8f5", [[6, 5, 5], [7, 4, 4], [8, 3, 3]]);
  },
  heart: (p) => {
    rows(p, "#e8334a", [[4, 3, 6], [4, 9, 12], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 3, 12], [9, 4, 11], [10, 5, 10], [11, 6, 9], [12, 7, 8]]);
    rows(p, "#ff8c9a", [[5, 3, 4], [6, 3, 3]]);
  },
  star: (p) => {
    rows(p, "#ffd23f", [[2, 7, 8], [3, 7, 8], [4, 6, 9], [5, 1, 14], [6, 3, 12], [7, 4, 11], [8, 5, 10], [9, 5, 10], [10, 4, 5], [10, 10, 11], [11, 3, 4], [11, 11, 12]]);
    rows(p, "#fff3b0", [[5, 4, 6], [4, 7, 7]]);
  },
  shield: (p) => {
    rows(p, "#8a94a0", [[2, 3, 12], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 4, 11], [8, 4, 11], [9, 5, 10], [10, 5, 10], [11, 6, 9], [12, 7, 8]]);
    rows(p, "#3b6fd6", [[3, 4, 11], [4, 4, 11], [5, 4, 11], [6, 4, 11], [7, 5, 10], [8, 5, 10], [9, 6, 9], [10, 6, 9], [11, 7, 8]]);
    p(7, 3, "#ffd23f", 2, 6);
  },
  crown: (p) => {
    rows(p, "#ffc933", [[5, 2, 3], [5, 7, 8], [5, 12, 13], [6, 2, 4], [6, 6, 9], [6, 11, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13]]);
    p(4, 8, "#e63fb0", 2, 1); p(9, 5, "#3fd8e8", 1, 1); p(7, 9, "#d62828", 2, 1); p(11, 9, "#3fd8e8", 1, 1);
    rows(p, "#b8861b", [[11, 2, 13]]);
  },
  coin: (p) => {
    rows(p, "#ffcb2e", [[3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10]]);
    rows(p, "#b8861b", [[6, 7, 8], [7, 7, 8], [8, 7, 8], [9, 7, 8]]);
    rows(p, "#fff0a0", [[4, 5, 7], [5, 4, 5]]);
  },
  block: (p) => {
    rows(p, "#5fb34a", [[3, 2, 13], [4, 1, 14], [5, 1, 14]]);
    rows(p, "#8a5a2b", [[6, 1, 14], [7, 1, 14], [8, 1, 14], [9, 1, 14], [10, 1, 14], [11, 1, 14], [12, 2, 13]]);
    p(2, 5, "#49923a", 1, 1); p(7, 5, "#6a4520", 2, 1); p(9, 9, "#6a4520", 2, 1); p(11, 4, "#6a4520", 2, 1);
  },
};

export const SPRITE_NAMES = Object.keys(SPRITES);
const cache = new Map<string, string>();

/** Native 16x16 data URL — the stage draws it with smoothing off so every pixel stays sharp at any size. */
export function spriteUrl(name: string): string {
  if (typeof document === "undefined") return "";
  const hit = cache.get(name);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d")!;
  const draw = SPRITES[name] ?? SPRITES.block;
  const px: Px = (x, y, col, w = 1, h = 1) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  draw(px);
  const url = c.toDataURL();
  cache.set(name, url);
  return url;
}
