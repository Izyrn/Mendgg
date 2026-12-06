"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useSiteSkin } from "../../lib/skinStore";
import type { Scene, SkinSpec } from "../../lib/types";

const SceneStage = dynamic(() => import("./SceneStage").then((m) => m.SceneStage), { ssr: false });

interface Props {
  scene: Scene;
  width?: number; // display width in px
  w?: number; // project width
  h?: number;
  /** "hover" plays only while hovered; "always" loops continuously; "still" renders a single frame */
  play?: "hover" | "always" | "still";
  className?: string;
  /** skin override (e.g. a project's own skin). Defaults to the visitor's uploaded skin. */
  skin?: SkinSpec | null;
}

/** Lazily mounted live preview: only renders canvases while scrolled into view. */
export function ScenePreview({ scene, width = 320, w = 1920, h = 1080, play = "hover", className, skin }: Props) {
  const siteSkin = useSiteSkin();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const still = scene.duration * 0.62;
  const [t, setT] = useState(still);
  const active = play === "always" || (play === "hover" && hover);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !active) { setT(still); return; }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      setT(((now - t0) / 1000) % scene.duration);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [visible, active, scene.duration, still]);

  const bgTransparent = scene.background.kind === "transparent";
  return (
    <div ref={box} className={className} style={{ width, height: (width * h) / w }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className={bgTransparent ? "checker h-full w-full overflow-hidden" : "h-full w-full overflow-hidden"}>
        {visible && <SceneStage scene={scene} t={t} width={w} height={h} displayScale={width / w} skin={skin ?? siteSkin} />}
      </div>
    </div>
  );
}
