import { ANIM_PROPS, AnimProp, Easing, Keyframe, Layer } from "./types";

const c1 = 1.70158;
const c3 = c1 + 1;

export const EASE: Record<Easing, (p: number) => number> = {
  linear: (p) => p,
  easeIn: (p) => p * p * p,
  easeOut: (p) => 1 - Math.pow(1 - p, 3),
  easeInOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  backOut: (p) => 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2),
  bounce: (p) => {
    const n = 7.5625, d = 2.75;
    if (p < 1 / d) return n * p * p;
    if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
    if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
    return n * (p -= 2.625 / d) * p + 0.984375;
  },
  elastic: (p) =>
    p === 0 ? 0 : p === 1 ? 1 : Math.pow(2, -10 * p) * Math.sin(((p * 10 - 0.75) * (2 * Math.PI)) / 3) + 1,
  expoOut: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  spring: (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * Math.cos(p * Math.PI * 2.2)),
  quintInOut: (p) => (p < 0.5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2),
  hold: () => 0,
};

export function keyframesFor(layer: Layer, prop: AnimProp): Keyframe[] {
  return layer.keyframes.filter((k) => k.prop === prop).sort((a, b) => a.t - b.t);
}

function sample(ks: Keyframe[], t: number): number {
  if (t <= ks[0].t) return ks[0].value;
  const last = ks[ks.length - 1];
  if (t >= last.t) return last.value;
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i], b = ks[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t || 1e-6;
      const p = EASE[b.easing]((t - a.t) / span);
      return a.value + (b.value - a.value) * p;
    }
  }
  return last.value;
}

export interface Resolved {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  width: number;
  height: number;
  visible: boolean;
}

/** Evaluate every animatable property of a layer at scene time `t` (seconds). */
export function resolveLayer(layer: Layer, t: number): Resolved {
  const out: Resolved = {
    x: layer.x,
    y: layer.y,
    scale: layer.scale,
    rotation: layer.rotation,
    opacity: layer.opacity,
    width: layer.width,
    height: layer.height,
    visible: layer.visible && t >= layer.start && t < layer.end,
  };
  if (layer.keyframes.length) {
    for (const prop of ANIM_PROPS) {
      const ks = keyframesFor(layer, prop);
      if (ks.length) out[prop] = sample(ks, t);
    }
  }
  return out;
}

/** Current value of one prop (animated or static). */
export function valueAt(layer: Layer, prop: AnimProp, t: number): number {
  return resolveLayer(layer, t)[prop];
}
