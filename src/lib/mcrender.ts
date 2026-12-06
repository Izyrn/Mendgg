// Dedicated Minecraft character renderer (Canvas2D, no WebGL).
//
// Under orthographic projection every face of a Minecraft box is a parallelogram, so each face is
// drawn with an *exact* affine texture transform — this gives true 3D with pixel-perfect,
// nearest-neighbour texels. Lighting (key light + rim light) is baked per face into a small
// cache so interactive rotation stays fast. Shared with Remotion → relative imports only.
import type { LoadedSkin } from "./mcskin";
import type { SkinPose, SkinView } from "./types";

type V = [number, number, number];

export interface PoseAngles {
  rArm: number; lArm: number; rLeg: number; lLeg: number;
  /** right-arm raise (rotation about Z, degrees) */
  wave: number;
  headYaw: number; headPitch: number;
}

export interface RenderOpts {
  part: "full" | "head";
  view: SkinView;
  /** degrees — used by the "3d" view */
  yaw?: number;
  pitch?: number;
  width: number;
  height: number;
  pose?: PoseAngles;
  light?: boolean;
  shadow?: boolean;
  /** rim-light colour; "" disables */
  rim?: string;
  /** draw hat / jacket / sleeves / pants */
  overlay?: boolean;
}

const ZERO: PoseAngles = { rArm: 0, lArm: 0, rLeg: 0, lLeg: 0, wave: 0, headYaw: 0, headPitch: 0 };

/** Procedural pose at time t (seconds). */
export function poseAt(pose: SkinPose, t: number): PoseAngles {
  if (pose === "none") return ZERO;
  const idle = { ...ZERO, rArm: Math.sin(t * 2) * 3, lArm: -Math.sin(t * 2) * 3, headYaw: Math.sin(t * 1.1) * 7, headPitch: Math.sin(t * 0.9) * 2.5 };
  if (pose === "idle") return idle;
  if (pose === "walk") {
    const s = Math.sin(t * 6) * 32;
    return { ...idle, rArm: s, lArm: -s, rLeg: -s, lLeg: s, headYaw: 0, headPitch: 0 };
  }
  return { ...idle, wave: -(128 + Math.sin(t * 9) * 16), rArm: 0 };
}

const rad = (d: number) => (d * Math.PI) / 180;
const rotX = (p: V, a: number): V => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const rotY = (p: V, a: number): V => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotZ = (p: V, a: number): V => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const norm = (v: V): V => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

interface Box { c: V; h: V; tu: number; tv: number; w: number; hh: number; d: number; overlay: boolean; whole?: boolean }
interface Part { pivot: V; rx: number; ry: number; rz: number; boxes: Box[] }

function buildParts(skin: LoadedSkin, o: RenderOpts, pose: PoseAngles): Part[] {
  const ov = o.overlay !== false;
  const mk = (c: V, h: V, base: [number, number], over: [number, number], w: number, hh: number, d: number, infl: number): Box[] => {
    const b: Box[] = [{ c, h, tu: base[0], tv: base[1], w, hh, d, overlay: false }];
    if (ov) b.push({ c, h: [h[0] + infl, h[1] + infl, h[2] + infl], tu: over[0], tv: over[1], w, hh, d, overlay: true });
    return b;
  };
  const headPart: Part = {
    pivot: [0, 24, 0], rx: rad(pose.headPitch), ry: rad(pose.headYaw), rz: 0,
    boxes: skin.headTex && o.part === "head"
      ? [{ c: [0, 28, 0], h: [4, 4, 4], tu: 0, tv: 0, w: 8, hh: 8, d: 8, overlay: false, whole: true }]
      : mk([0, 28, 0], [4, 4, 4], [0, 0], [32, 0], 8, 8, 8, 0.5),
  };
  if (o.part === "head") return [headPart];

  const aw = skin.model === "alex" ? 3 : 4;
  const ax = 4 + aw / 2;
  return [
    { pivot: [-2, 12, 0], rx: rad(pose.rLeg), ry: 0, rz: 0, boxes: mk([-2, 6, 0], [2, 6, 2], [0, 16], [0, 32], 4, 12, 4, 0.25) },
    { pivot: [2, 12, 0], rx: rad(pose.lLeg), ry: 0, rz: 0, boxes: mk([2, 6, 0], [2, 6, 2], [16, 48], [0, 48], 4, 12, 4, 0.25) },
    { pivot: [0, 18, 0], rx: 0, ry: 0, rz: 0, boxes: mk([0, 18, 0], [4, 6, 2], [16, 16], [16, 32], 8, 12, 4, 0.25) },
    { pivot: [-ax, 22, 0], rx: rad(pose.rArm), ry: 0, rz: rad(pose.wave), boxes: mk([-ax, 18, 0], [aw / 2, 6, 2], [40, 16], [40, 32], aw, 12, 4, 0.25) },
    { pivot: [ax, 22, 0], rx: rad(pose.lArm), ry: 0, rz: 0, boxes: mk([ax, 18, 0], [aw / 2, 6, 2], [32, 48], [48, 48], aw, 12, 4, 0.25) },
    headPart,
  ];
}

interface FaceDef { n: V; corners: (h: V) => [V, V, V, V]; uv: (w: number, hh: number, d: number) => [number, number, number, number] }
const FACES: FaceDef[] = [
  { n: [0, 0, 1], corners: ([x, y, z]) => [[-x, y, z], [x, y, z], [x, -y, z], [-x, -y, z]], uv: (w, h, d) => [d, d, w, h] }, // front
  { n: [0, 0, -1], corners: ([x, y, z]) => [[x, y, -z], [-x, y, -z], [-x, -y, -z], [x, -y, -z]], uv: (w, h, d) => [2 * d + w, d, w, h] }, // back
  { n: [-1, 0, 0], corners: ([x, y, z]) => [[-x, y, -z], [-x, y, z], [-x, -y, z], [-x, -y, -z]], uv: (w, h, d) => [0, d, d, h] }, // right
  { n: [1, 0, 0], corners: ([x, y, z]) => [[x, y, z], [x, y, -z], [x, -y, -z], [x, -y, z]], uv: (w, h, d) => [d + w, d, d, h] }, // left
  { n: [0, 1, 0], corners: ([x, y, z]) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], uv: (w, _h, d) => [d, 0, w, d] }, // top
  { n: [0, -1, 0], corners: ([x, y, z]) => [[-x, -y, z], [x, -y, z], [x, -y, -z], [-x, -y, -z]], uv: (w, _h, d) => [d + w, 0, w, d] }, // bottom
];

const LIGHT = norm([-0.45, 0.7, 0.55]);
const RIM = norm([0.8, 0.25, -0.55]);
const SHADE_STEPS = 14;

function faceCanvas(skin: LoadedSkin, src: HTMLCanvasElement, srcKey: string, r: [number, number, number, number], k: number, shadeQ: number, rimQ: number, rim: string) {
  const key = `${srcKey}|${r.join(",")}|${k}|${shadeQ}|${rimQ}|${rim}`;
  const hit = skin.cache.get(key);
  if (hit) return hit;
  if (skin.cache.size > 4000) skin.cache.clear();
  const c = document.createElement("canvas");
  c.width = Math.max(1, r[2] * k);
  c.height = Math.max(1, r[3] * k);
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false; // nearest-neighbour: keep every texel crisp
  g.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-atop"; // shading never touches transparent texels
  const shade = 0.5 + (shadeQ / SHADE_STEPS) * 0.7;
  if (shade < 0.995) { g.fillStyle = `rgba(6,8,24,${(1 - shade) * 0.92})`; g.fillRect(0, 0, c.width, c.height); }
  else if (shade > 1.005) { g.fillStyle = `rgba(255,255,255,${(shade - 1) * 0.5})`; g.fillRect(0, 0, c.width, c.height); }
  if (rimQ > 0 && rim) { g.globalAlpha = Math.min(0.34, rimQ * 0.08); g.fillStyle = rim; g.fillRect(0, 0, c.width, c.height); }
  skin.cache.set(key, c);
  return c;
}

export const VIEW_PRESETS: Record<SkinView, { yaw: number; pitch: number }> = {
  front: { yaw: 0, pitch: 0 },
  side: { yaw: 90, pitch: 0 },
  iso: { yaw: -45, pitch: 30 },
  "3d": { yaw: -25, pitch: 8 },
};

/** Render a skin to a canvas. Pass `out` to reuse a canvas between frames. */
export function renderMc(skin: LoadedSkin, o: RenderOpts, out?: HTMLCanvasElement): HTMLCanvasElement {
  const W = Math.max(2, Math.round(o.width)), H = Math.max(2, Math.round(o.height));
  const cv = out ?? document.createElement("canvas");
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);

  const preset = VIEW_PRESETS[o.view];
  const yawD = o.view === "3d" ? o.yaw ?? preset.yaw : o.view === "iso" ? preset.yaw + (o.yaw ?? 0) : preset.yaw;
  const pitchD = o.view === "3d" ? o.pitch ?? preset.pitch : o.view === "iso" ? preset.pitch : preset.pitch;
  const yaw = rad(yawD), pitch = rad(pitchD);
  const flat = (o.view === "front" || o.view === "side") && !o.pose?.wave;
  const full = o.part === "full";
  const f = skin.f;

  // ── fit & pixel-snap ──
  const aw = skin.model === "alex" ? 3 : 4;
  const halfW = full ? (o.view === "front" ? 4 + aw + 0.5 : o.view === "side" ? 5.5 : 10.5) : flat ? 4.8 : 6.8;
  const halfH = full ? (flat ? 17 : 19.5) : flat ? 4.8 : 6.2;
  const centerY = full ? 16 : 28;
  let s = Math.min((W * 0.96) / (2 * halfW), (H * 0.96) / (2 * halfH));
  if (flat) { const ts = Math.max(1, Math.floor(s / f)); s = ts * f; } // integer texel size → razor-sharp pixels
  const cx = flat ? Math.round(W / 2) : W / 2;
  const cy = flat ? Math.round(H / 2) : H / 2;
  const k = Math.max(1, Math.ceil(s / f));

  // ── ground shadow ──
  if (o.shadow) {
    const gy = cy - ((full ? 0 : 20.5) - centerY) * s;
    const rx = (full ? 9.5 : 6) * s;
    const ry = rx * (0.16 + 0.34 * Math.abs(Math.sin(pitch)));
    g.save();
    g.translate(cx, gy);
    g.scale(1, ry / rx);
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grd.addColorStop(0, "rgba(0,0,0,0.55)");
    grd.addColorStop(0.55, "rgba(0,0,0,0.28)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  const pose = o.pose ?? ZERO;
  const parts = buildParts(skin, o, pose);
  const useLight = o.light !== false;
  const rim = o.rim ?? "";

  const global = (p: V): V => rotX(rotY(p, yaw), pitch);
  const place = (p: V, part: Part): V => {
    let q = sub(p, part.pivot);
    if (part.rz) q = rotZ(q, part.rz);
    if (part.rx) q = rotX(q, part.rx);
    if (part.ry) q = rotY(q, part.ry);
    return global(add(q, part.pivot));
  };
  const placeN = (n: V, part: Part): V => {
    let q = n;
    if (part.rz) q = rotZ(q, part.rz);
    if (part.rx) q = rotX(q, part.rx);
    if (part.ry) q = rotY(q, part.ry);
    return global(q);
  };
  const toScreen = (p: V): [number, number] => [cx + p[0] * s, cy - (p[1] - centerY) * s];

  interface Draw { depth: number; order: number; z: number; canvas: HTMLCanvasElement; p: [[number, number], [number, number], [number, number], [number, number]] }
  const draws: Draw[] = [];

  for (const part of parts) {
    const partZ = place(part.boxes[0].c, part)[2];
    for (const b of part.boxes) {
      const src = b.whole ? skin.headTex! : skin.tex;
      const srcKey = b.whole ? "H" : "T";
      for (const fd of FACES) {
        const n = placeN(fd.n, part);
        if (n[2] <= 0.002) continue; // back-face cull
        const cs = fd.corners(b.h).map((q) => place(add(b.c, q), part)) as [V, V, V, V];
        const fz = (cs[0][2] + cs[2][2]) / 2;
        let rgn: [number, number, number, number];
        if (b.whole) { rgn = [0, 0, src.width, src.height]; }
        else { const uv = fd.uv(b.w, b.hh, b.d); rgn = [(b.tu + uv[0]) * f, (b.tv + uv[1]) * f, uv[2] * f, uv[3] * f]; }
        const shade = useLight ? 0.55 + 0.75 * Math.max(0, dot(n, LIGHT)) : 1;
        const shadeQ = Math.max(0, Math.min(SHADE_STEPS, Math.round(((shade - 0.5) / 0.7) * SHADE_STEPS)));
        const rimI = rim ? Math.pow(1 - Math.min(1, n[2]), 2) * Math.max(0, dot(n, RIM)) : 0;
        const rimQ = Math.min(5, Math.round(rimI * 7));
        const canvas = faceCanvas(skin, src, srcKey, rgn, b.whole ? Math.max(1, Math.ceil((8 * s) / src.width)) : k, shadeQ, rimQ, rim);
        let pts = cs.map(toScreen) as Draw["p"];
        if (!flat) {
          const mx = (pts[0][0] + pts[2][0]) / 2, my = (pts[0][1] + pts[2][1]) / 2;
          pts = pts.map(([x, y]) => {
            const dx = x - mx, dy = y - my, l = Math.hypot(dx, dy) || 1;
            return [x + (dx / l) * 0.45, y + (dy / l) * 0.45];
          }) as Draw["p"];
        }
        draws.push({ depth: partZ, order: b.overlay ? 1 : 0, z: fz, canvas, p: pts });
      }
    }
  }

  draws.sort((a, b) => a.depth - b.depth || a.order - b.order || a.z - b.z);
  g.imageSmoothingEnabled = !flat;
  g.imageSmoothingQuality = "high";
  for (const d of draws) {
    const [tl, tr, , bl] = d.p;
    const cw = d.canvas.width, ch = d.canvas.height;
    g.setTransform((tr[0] - tl[0]) / cw, (tr[1] - tl[1]) / cw, (bl[0] - tl[0]) / ch, (bl[1] - tl[1]) / ch, tl[0], tl[1]);
    g.drawImage(d.canvas, 0, 0);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return cv;
}
