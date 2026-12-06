"use client";
// NOTE: shared by the Next.js app AND the Remotion bundle → use relative imports only.
import Konva from "konva";
import React, { forwardRef, useEffect, useRef, useState } from "react";
import { Ellipse, Group, Image as KImage, Layer as KLayer, Line, Rect, Shape, Stage, Star, Text, Transformer } from "react-konva";
import useImage from "use-image";
import { useLoadedSkin } from "./useLoadedSkin";
import { resolveLayer } from "../../lib/animate";
import { ensureFonts } from "../../lib/fonts";
import { defaultSkinSpec } from "../../lib/mcskin";
import { poseAt, renderMc } from "../../lib/mcrender";
import { particlesAt } from "../../lib/particles";
import { spriteUrl } from "../../lib/sprites";
import type { Layer, ParticleLayer, Scene, SkinLayer, SkinSpec, TextLayer } from "../../lib/types";

export interface SceneStageProps {
  scene: Scene;
  /** scene time in seconds */
  t: number;
  /** project size in px */
  width: number;
  height: number;
  /** on-screen pixels per project pixel */
  displayScale: number;
  /** skin used by every character layer without its own override (null → built-in default) */
  skin?: SkinSpec | null;
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** called when the user drags / transforms a layer (values are in project space) */
  onChange?: (id: string, patch: Partial<Record<"x" | "y" | "scale" | "rotation", number>>) => void;
}

function useFontsReady() {
  const [n, setN] = useState(0);
  useEffect(() => { ensureFonts().then(() => setN((v) => v + 1)); }, []);
  return n;
}

const ctx2d = (c: unknown) => (c as { _context: CanvasRenderingContext2D })._context;

function bgProps(scene: Scene, w: number, h: number) {
  const b = scene.background;
  if (b.kind === "transparent") return null;
  if (b.kind === "solid") return { fill: b.a };
  const a = (b.angle * Math.PI) / 180;
  const cx = w / 2, cy = h / 2, r = Math.hypot(w, h) / 2;
  return {
    fillLinearGradientStartPoint: { x: cx - Math.cos(a) * r, y: cy - Math.sin(a) * r },
    fillLinearGradientEndPoint: { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r },
    fillLinearGradientColorStops: [0, b.a, 1, b.b],
  };
}

/** Draws a canvas/image with smoothing OFF so pixel art stays razor sharp at any scale. */
function PixelImage({ image, w, h }: { image: CanvasImageSource | undefined; w: number; h: number }) {
  if (!image) return null;
  return (
    <Shape listening={false} width={w} height={h}
      sceneFunc={(ctx) => {
        const c = ctx2d(ctx);
        const prev = c.imageSmoothingEnabled;
        c.imageSmoothingEnabled = false;
        c.drawImage(image, 0, 0, w, h);
        c.imageSmoothingEnabled = prev;
      }} />
  );
}

function ImageNode({ src, w, h }: { src: string; w: number; h: number }) {
  const [img] = useImage(src, "anonymous");
  return img ? <KImage image={img} width={w} height={h} /> : null;
}

function ItemNode({ sprite, w, h, glow, spin, t }: { sprite: string; w: number; h: number; glow: string; spin: number; t: number }) {
  const [img] = useImage(spriteUrl(sprite));
  if (!img) return null;
  const sx = spin ? Math.cos(t * spin * Math.PI * 2) : 1;
  const k = Math.abs(sx) < 0.04 ? 0.04 * Math.sign(sx || 1) : sx;
  return (
    <Group x={w / 2} y={h / 2} scaleX={k}>
      {glow && <Ellipse x={0} y={0} radiusX={w * 0.42} radiusY={h * 0.42} fillRadialGradientEndRadius={w * 0.5}
        fillRadialGradientColorStops={[0, glow + "66", 1, glow + "00"]} listening={false} />}
      <Group x={-w / 2} y={-h / 2} shadowColor={glow || "#000"} shadowBlur={glow ? 36 : 20} shadowOpacity={glow ? 0.8 : 0.45} shadowOffsetY={glow ? 0 : 10}>
        <PixelImage image={img} w={w} h={h} />
      </Group>
    </Group>
  );
}

/** Minecraft character / head, rendered by the dedicated 3D skin renderer. */
function SkinNode({ layer, w, h, t, skin, quality }: { layer: SkinLayer; w: number; h: number; t: number; skin: SkinSpec | null | undefined; quality: number }) {
  const spec: SkinSpec = layer.src ? { url: layer.src, model: layer.model } : skin && skin.url ? skin : defaultSkinSpec();
  const loaded = useLoadedSkin(spec);
  const buf = useRef<HTMLCanvasElement | null>(null);
  const lastKey = useRef("");
  if (!loaded) return null;

  const tt = Math.max(0, t - layer.start);
  const yaw = layer.yaw + layer.spin * 360 * tt + Math.sin(tt * 1.35) * layer.sway;
  const px = Math.min(2048, Math.max(48, Math.round(Math.max(w, h) * quality)));
  const cw = Math.round((w / Math.max(w, h)) * px), ch = Math.round((h / Math.max(w, h)) * px);
  const pose = layer.part === "full" ? poseAt(layer.pose, tt) : poseAt(layer.pose === "walk" ? "idle" : layer.pose, tt);

  return (
    <Shape listening={false} width={w} height={h}
      sceneFunc={(ctx) => {
        const key = [loaded.key.length, cw, ch, layer.view, layer.part, yaw.toFixed(2), layer.pitch, layer.light, layer.shadow, layer.rim, layer.overlay,
          pose.rArm.toFixed(1), pose.lArm.toFixed(1), pose.rLeg.toFixed(1), pose.wave.toFixed(1), pose.headYaw.toFixed(1), pose.headPitch.toFixed(1), loaded.model].join("|");
        if (!buf.current || key !== lastKey.current) {
          buf.current = renderMc(loaded, {
            part: layer.part, view: layer.view, yaw, pitch: layer.pitch, width: cw, height: ch, pose,
            light: layer.light, shadow: layer.shadow, rim: layer.rim, overlay: layer.overlay,
          }, buf.current ?? undefined);
          lastKey.current = key;
        }
        const c = ctx2d(ctx);
        c.imageSmoothingEnabled = true;
        c.drawImage(buf.current, 0, 0, w, h);
      }} />
  );
}

function ParticleNode({ layer, w, h, t }: { layer: ParticleLayer; w: number; h: number; t: number }) {
  return (
    <Shape
      listening={false}
      width={w}
      height={h}
      sceneFunc={(ctx) => {
        const c = ctx2d(ctx);
        const ps = particlesAt(layer, w, h, t - layer.start);
        const additive = layer.preset === "sparks" || layer.preset === "embers" || layer.preset === "snow";
        c.save();
        if (additive) c.globalCompositeOperation = "lighter";
        for (const p of ps) {
          c.save();
          c.globalAlpha *= Math.max(0, Math.min(1, p.alpha));
          c.translate(p.x, p.y);
          const s = p.size;
          c.fillStyle = p.color;
          c.strokeStyle = p.color;
          if (layer.preset === "confetti" || layer.preset === "pixels") {
            c.rotate((p.rot * Math.PI) / 180);
            c.fillRect(-s / 2, -s / 2, s, layer.preset === "confetti" ? s * 1.8 : s);
          } else if (layer.preset === "bubbles") {
            c.lineWidth = 2;
            c.beginPath(); c.arc(0, 0, s * 1.4, 0, Math.PI * 2); c.stroke();
            c.globalAlpha *= 0.35; c.beginPath(); c.arc(-s * 0.4, -s * 0.4, s * 0.35, 0, Math.PI * 2); c.fill();
          } else {
            if (layer.preset === "sparks" && layer.burst) {
              // motion streak along the velocity vector
              const len = Math.min(70, Math.hypot(p.vx, p.vy) * 0.045);
              const a = Math.atan2(p.vy, p.vx);
              c.rotate(a);
              const g = c.createLinearGradient(-len, 0, 0, 0);
              g.addColorStop(0, "rgba(255,255,255,0)");
              g.addColorStop(1, p.color);
              c.fillStyle = g;
              c.fillRect(-len, -s * 0.45, len, s * 0.9);
              c.rotate(-a);
            }
            // soft glow core
            const rg = c.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
            rg.addColorStop(0, p.color);
            rg.addColorStop(0.35, p.color);
            rg.addColorStop(1, "rgba(0,0,0,0)");
            c.fillStyle = rg;
            c.beginPath(); c.arc(0, 0, s * 2.4, 0, Math.PI * 2); c.fill();
            c.fillStyle = "#fff"; c.globalAlpha *= 0.85;
            c.beginPath(); c.arc(0, 0, s * 0.55, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
        c.restore();
      }}
    />
  );
}

function textFor(l: TextLayer, t: number): string {
  let s = l.text;
  const p = Math.max(0, Math.min(1, (t - l.start) / 1.8));
  if (l.countTo) {
    const e = 1 - Math.pow(1 - p, 3);
    s = s.replace("#", Math.round(l.countTo * e).toLocaleString("en-US"));
  }
  if (l.typewriter) {
    const q = Math.max(0, Math.min(1, (t - l.start - 0.2) / Math.max(0.6, s.length * 0.06)));
    s = s.slice(0, Math.round(s.length * q));
  }
  return s;
}

interface NodeProps {
  layer: Layer; t: number; interactive: boolean; quality: number; skin: SkinSpec | null | undefined;
  onSelect?: (id: string | null) => void; onChange?: SceneStageProps["onChange"];
}

function LayerNode({ layer, t, interactive, onSelect, onChange, quality, skin }: NodeProps) {
  const r = resolveLayer(layer, t);
  if (!r.visible) return null;
  const w = Math.max(0, r.width), h = Math.max(0, r.height);
  let body: React.ReactNode = null;

  switch (layer.type) {
    case "text": {
      const common = {
        text: textFor(layer, t), width: w, height: h, align: layer.align, verticalAlign: "middle" as const,
        fontFamily: layer.fontFamily, fontSize: layer.fontSize, fontStyle: layer.fontStyle, fill: layer.fill,
        stroke: layer.stroke || undefined, strokeWidth: layer.strokeWidth, fillAfterStrokeEnabled: true, lineJoin: "round" as const,
      };
      body = (
        <>
          {layer.glow && layer.glowBlur > 0 && (
            <Text {...common} listening={false} shadowColor={layer.glow} shadowBlur={layer.glowBlur * 2.6} shadowOpacity={0.6} />
          )}
          <Text {...common} shadowColor={layer.glow || undefined} shadowBlur={layer.glowBlur} shadowOpacity={layer.glow ? 0.95 : 0} />
        </>
      );
      break;
    }
    case "shape": {
      const glass = layer.glass
        ? {
            fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: w, y: h },
            fillLinearGradientColorStops: [0, "rgba(255,255,255,0.24)", 0.5, "rgba(255,255,255,0.09)", 1, "rgba(255,255,255,0.04)"],
            stroke: "rgba(255,255,255,0.38)", shadowColor: "#000", shadowBlur: 50, shadowOpacity: 0.4, shadowOffsetY: 14,
          }
        : { fill: layer.fill || undefined };
      const common = { stroke: layer.stroke || undefined, strokeWidth: layer.strokeWidth, ...glass };
      if (layer.glass) common.strokeWidth = Math.max(1.5, layer.strokeWidth);
      if (layer.shape === "rect") {
        body = (
          <>
            <Rect width={w} height={h} cornerRadius={layer.radius} {...common} />
            {layer.glass && (
              // specular top edge highlight
              <Rect x={2} y={2} width={Math.max(0, w - 4)} height={Math.min(h / 2, 90)} cornerRadius={[layer.radius, layer.radius, 0, 0]} listening={false}
                fillLinearGradientStartPoint={{ x: 0, y: 0 }} fillLinearGradientEndPoint={{ x: 0, y: Math.min(h / 2, 90) }}
                fillLinearGradientColorStops={[0, "rgba(255,255,255,0.16)", 1, "rgba(255,255,255,0)"]} />
            )}
          </>
        );
      } else if (layer.shape === "ellipse" || layer.shape === "ring")
        body = <Ellipse x={w / 2} y={h / 2} radiusX={w / 2} radiusY={h / 2} {...common} fill={layer.shape === "ring" ? undefined : common.fill} />;
      else if (layer.shape === "star") body = <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={w * 0.22} outerRadius={w / 2} {...common} />;
      else body = <Line closed points={[w / 2, 0, w, h, 0, h]} lineJoin="round" {...common} />;
      break;
    }
    case "image": body = layer.src ? <ImageNode src={layer.src} w={w} h={h} /> : null; break;
    case "skin": body = <SkinNode layer={layer} w={w} h={h} t={t} skin={skin} quality={quality * Math.max(1, r.scale)} />; break;
    case "item": body = <ItemNode sprite={layer.sprite} w={w} h={h} glow={layer.glow} spin={layer.spin} t={t - layer.start} />; break;
    case "particles": body = <ParticleNode layer={layer} w={w} h={h} t={t} />; break;
  }

  return (
    <Group
      id={layer.id}
      x={r.x} y={r.y} offsetX={w / 2} offsetY={h / 2}
      scaleX={r.scale} scaleY={r.scale} rotation={r.rotation} opacity={Math.max(0, Math.min(1, r.opacity))}
      width={w} height={h}
      listening={interactive && !layer.locked}
      draggable={interactive && !layer.locked}
      onMouseDown={(e) => { e.cancelBubble = true; onSelect?.(layer.id); }}
      onTap={() => onSelect?.(layer.id)}
      onDragEnd={(e) => onChange?.(layer.id, { x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target;
        onChange?.(layer.id, { scale: Math.abs(n.scaleX()), rotation: n.rotation(), x: n.x(), y: n.y() });
      }}
    >
      {/* transparent hit area so empty parts of a layer box are still grabbable */}
      {interactive && <Rect width={w} height={h} fill="rgba(0,0,0,0.001)" />}
      {body}
    </Group>
  );
}

/** Konva renderer for a single scene at time `t`. Pure function of props → identical output in the editor and in Remotion. */
export const SceneStage = forwardRef<Konva.Stage, SceneStageProps>(function SceneStage(
  { scene, t, width, height, displayScale, skin, interactive = false, selectedId, onSelect, onChange }, ref,
) {
  useFontsReady();
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const bg = bgProps(scene, width, height);
  // texture quality: on-screen px per project px (device-pixel aware, so 4K renders get 2x skins)
  const dpr = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const quality = displayScale * dpr;

  useEffect(() => {
    const tr = trRef.current, stage = stageRef.current;
    if (!tr || !stage) return;
    const node = interactive && selectedId ? stage.findOne("#" + selectedId) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  });

  return (
    <Stage
      ref={(s) => { stageRef.current = s; if (typeof ref === "function") ref(s); else if (ref) ref.current = s; }}
      width={width * displayScale} height={height * displayScale} scaleX={displayScale} scaleY={displayScale}
      onMouseDown={(e) => { if (interactive && e.target === e.target.getStage()) onSelect?.(null); }}
    >
      <KLayer listening={interactive}>
        {bg && <Rect width={width} height={height} listening={false} {...bg} />}
        {bg && scene.background.grid && (
          <Shape listening={false} sceneFunc={(ctx) => {
            const c = ctx2d(ctx);
            c.strokeStyle = "rgba(255,255,255,0.045)"; c.lineWidth = 2; c.beginPath();
            for (let x = 0; x <= width; x += 60) { c.moveTo(x, 0); c.lineTo(x, height); }
            for (let y = 0; y <= height; y += 60) { c.moveTo(0, y); c.lineTo(width, y); }
            c.stroke();
          }} />
        )}
        {bg && (
          // soft vignette gives every template depth
          <Rect width={width} height={height} listening={false}
            fillRadialGradientStartPoint={{ x: width / 2, y: height / 2 }} fillRadialGradientEndPoint={{ x: width / 2, y: height / 2 }}
            fillRadialGradientStartRadius={height * 0.35} fillRadialGradientEndRadius={Math.hypot(width, height) * 0.62}
            fillRadialGradientColorStops={[0, "rgba(0,0,0,0)", 1, "rgba(0,0,0,0.42)"]} />
        )}
        {scene.background.kind === "image" && scene.background.src && <ImageNode src={scene.background.src} w={width} h={height} />}
        {scene.layers.map((l) => (
          <LayerNode key={l.id} layer={l} t={t} interactive={interactive} onSelect={onSelect} onChange={onChange} quality={quality} skin={skin} />
        ))}
      </KLayer>
      {interactive && (
        <KLayer>
          <Transformer ref={trRef} rotateEnabled keepRatio enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
            borderStroke="#7c5cff" anchorStroke="#7c5cff" anchorFill="#fff" anchorSize={9} rotateAnchorOffset={28} />
        </KLayer>
      )}
    </Stage>
  );
});
