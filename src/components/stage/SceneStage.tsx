"use client";
// NOTE: shared by the Next.js app AND the Remotion bundle → use relative imports only.
import Konva from "konva";
import React, { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { Ellipse, Group, Image as KImage, Layer as KLayer, Rect, Shape, Stage, Star, Text, Transformer, Line } from "react-konva";
import useImage from "use-image";
import { resolveLayer } from "../../lib/animate";
import { ensureFonts } from "../../lib/fonts";
import { particlesAt } from "../../lib/particles";
import { composeSkin, defaultSkinUrl } from "../../lib/skin";
import { spriteUrl } from "../../lib/sprites";
import type { Layer, ParticleLayer, Scene, SkinLayer, TextLayer } from "../../lib/types";

export interface SceneStageProps {
  scene: Scene;
  /** scene time in seconds */
  t: number;
  /** project size in px */
  width: number;
  height: number;
  /** on-screen pixels per project pixel */
  displayScale: number;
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

function SkinNode({ layer, w, h }: { layer: SkinLayer; w: number; h: number }) {
  const [img] = useImage(layer.src || defaultSkinUrl(), "anonymous");
  const canvas = useMemo(() => (img ? composeSkin(img, layer.part) : null), [img, layer.part]);
  if (!canvas) return null;
  return <KImage image={canvas} width={w} height={h} />;
}

function ImageNode({ src, w, h }: { src: string; w: number; h: number }) {
  const [img] = useImage(src, "anonymous");
  return img ? <KImage image={img} width={w} height={h} /> : null;
}

function ItemNode({ sprite, w, h, glow, spin, t }: { sprite: string; w: number; h: number; glow: string; spin: number; t: number }) {
  const [img] = useImage(spriteUrl(sprite));
  if (!img) return null;
  const sx = spin ? Math.cos(t * spin * Math.PI * 2) : 1;
  return (
    <Group x={w / 2} y={h / 2} scaleX={Math.abs(sx) < 0.04 ? 0.04 * Math.sign(sx || 1) : sx}>
      <KImage image={img} x={-w / 2} y={-h / 2} width={w} height={h} shadowColor={glow || undefined} shadowBlur={glow ? 40 : 0} shadowOpacity={0.9} />
    </Group>
  );
}

function ParticleNode({ layer, w, h, t }: { layer: ParticleLayer; w: number; h: number; t: number }) {
  return (
    <Shape
      listening={false}
      width={w}
      height={h}
      sceneFunc={(ctx) => {
        const c = (ctx as unknown as { _context: CanvasRenderingContext2D })._context;
        const ps = particlesAt(layer, w, h, t - layer.start);
        for (const p of ps) {
          c.save();
          c.globalAlpha *= Math.max(0, p.alpha);
          c.translate(p.x, p.y);
          c.fillStyle = p.color;
          c.strokeStyle = p.color;
          const s = p.size;
          if (layer.preset === "confetti" || layer.preset === "pixels") {
            c.rotate((p.rot * Math.PI) / 180);
            c.fillRect(-s / 2, -s / 2, s, layer.preset === "confetti" ? s * 1.8 : s);
          } else if (layer.preset === "bubbles") {
            c.lineWidth = 2; c.beginPath(); c.arc(0, 0, s * 1.4, 0, Math.PI * 2); c.stroke();
          } else {
            c.shadowColor = p.color; c.shadowBlur = s * 2;
            c.beginPath(); c.arc(0, 0, s, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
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

function LayerNode({ layer, t, interactive, onSelect, onChange }: { layer: Layer; t: number; interactive: boolean; onSelect?: (id: string | null) => void; onChange?: SceneStageProps["onChange"] }) {
  const r = resolveLayer(layer, t);
  if (!r.visible) return null;
  const w = Math.max(0, r.width), h = Math.max(0, r.height);
  let body: React.ReactNode = null;

  switch (layer.type) {
    case "text":
      body = (
        <Text
          text={textFor(layer, t)} width={w} height={h} align={layer.align} verticalAlign="middle"
          fontFamily={layer.fontFamily} fontSize={layer.fontSize} fontStyle={layer.fontStyle}
          fill={layer.fill} stroke={layer.stroke || undefined} strokeWidth={layer.strokeWidth} fillAfterStrokeEnabled
          shadowColor={layer.glow || undefined} shadowBlur={layer.glowBlur} shadowOpacity={layer.glow ? 0.9 : 0}
        />
      );
      break;
    case "shape": {
      const glass = layer.glass
        ? { fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: w, y: h }, fillLinearGradientColorStops: [0, "rgba(255,255,255,0.22)", 1, "rgba(255,255,255,0.05)"], stroke: "rgba(255,255,255,0.35)", shadowColor: "#000", shadowBlur: 40, shadowOpacity: 0.35 }
        : { fill: layer.fill || undefined };
      const common = { stroke: layer.stroke || undefined, strokeWidth: layer.strokeWidth, ...glass };
      if (layer.glass) common.strokeWidth = Math.max(1.5, layer.strokeWidth);
      if (layer.shape === "rect") body = <Rect width={w} height={h} cornerRadius={layer.radius} {...common} />;
      else if (layer.shape === "ellipse" || layer.shape === "ring") body = <Ellipse x={w / 2} y={h / 2} radiusX={w / 2} radiusY={h / 2} {...common} fill={layer.shape === "ring" ? undefined : common.fill} />;
      else if (layer.shape === "star") body = <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={w * 0.22} outerRadius={w / 2} {...common} />;
      else body = <Line closed points={[w / 2, 0, w, h, 0, h]} {...common} />;
      break;
    }
    case "image": body = layer.src ? <ImageNode src={layer.src} w={w} h={h} /> : null; break;
    case "skin": body = <SkinNode layer={layer} w={w} h={h} />; break;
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
  { scene, t, width, height, displayScale, interactive = false, selectedId, onSelect, onChange }, ref,
) {
  useFontsReady();
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const bg = bgProps(scene, width, height);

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
            const c = (ctx as unknown as { _context: CanvasRenderingContext2D })._context;
            c.strokeStyle = "rgba(255,255,255,0.045)"; c.lineWidth = 2; c.beginPath();
            for (let x = 0; x <= width; x += 60) { c.moveTo(x, 0); c.lineTo(x, height); }
            for (let y = 0; y <= height; y += 60) { c.moveTo(0, y); c.lineTo(width, y); }
            c.stroke();
          }} />
        )}
        {scene.background.kind === "image" && scene.background.src && <ImageNode src={scene.background.src} w={width} h={height} />}
        {scene.layers.map((l) => (
          <LayerNode key={l.id} layer={l} t={t} interactive={interactive} onSelect={onSelect} onChange={onChange} />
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
