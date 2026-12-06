import type { ParticleLayer } from "./types";

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Particle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  rot: number;
  color: string;
  /** velocity (px/s) — used for spark streaks */
  vx: number;
  vy: number;
}

/**
 * Deterministic particle simulation: positions are a pure function of time, so
 * scrubbing, playback and Remotion frame rendering always agree.
 * `t` is seconds since the layer's clip start.
 */
export function particlesAt(l: ParticleLayer, w: number, h: number, t: number): Particle[] {
  const out: Particle[] = [];
  if (t < 0) return out;
  for (let i = 0; i < l.count; i++) {
    const r = mulberry32(l.seed * 7919 + i * 104729);
    const colour = r() > 0.5 ? l.color : l.color2;
    const size = l.size * (0.5 + r());
    if (l.burst) {
      const ang = r() * Math.PI * 2;
      const sp = l.speed * (0.35 + r() * 0.9);
      const life = 0.9 + r() * 1.4;
      if (t > life) continue;
      const ease = 1 - Math.pow(t / life, 2);
      out.push({
        x: w / 2 + Math.cos(ang) * sp * t,
        y: h / 2 + Math.sin(ang) * sp * t + 0.5 * l.gravity * t * t,
        size: size * (1 - (t / life) * 0.55),
        alpha: Math.max(0, ease),
        rot: (ang + t * 6 * (r() - 0.5)) * 57.3,
        color: colour,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp + l.gravity * t,
      });
    } else {
      const dir = l.preset === "embers" || l.preset === "bubbles" ? -1 : 1;
      const spd = l.speed * (0.4 + r() * 0.8);
      const x0 = r() * w;
      const y0 = r() * h;
      const sway = Math.sin(t * (1 + r() * 2) + r() * 6) * 24;
      const y = (((y0 + dir * spd * t) % h) + h) % h;
      const edge = Math.min(y, h - y) / (h * 0.15);
      const tw = 0.65 + 0.35 * Math.sin(t * (2 + r() * 4) + r() * 6.28);
      out.push({ x: x0 + sway, y, size, alpha: Math.min(1, edge) * (0.5 + r() * 0.5) * tw, rot: t * 90 * r(), color: colour, vx: 0, vy: dir * spd });
    }
  }
  return out;
}
