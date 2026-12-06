import type Konva from "konva";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { SceneStage } from "../src/components/stage/SceneStage";
import { ensureFonts } from "../src/lib/fonts";
import { defaultSkinSpec, loadSkin } from "../src/lib/mcskin";
import { spriteUrl } from "../src/lib/sprites";
import type { Project } from "../src/lib/types";

export type MainProps = {
  project: Project;
  /** output pixel size (e.g. 3840x2160); the scene is scaled from project.width */
  width: number;
  height: number;
  fps: number;
};

const loadImage = (src: string) =>
  new Promise<void>((res) => {
    if (!src) return res();
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = i.onerror = () => res();
    i.src = src;
  });

/**
 * Renders the same Konva scene graph as the editor, frame by frame.
 * Every frame is a pure function of (project, frame) so renders are deterministic.
 */
export const Main: React.FC<MainProps> = ({ project, width }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = useRef<Konva.Stage | null>(null);

  // 1) block the first frame until fonts + every image/sprite/skin is decoded
  const [ready, setReady] = useState(false);
  const preload = useMemo(() => delayRender("assets"), []);
  useEffect(() => {
    const srcs = new Set<string>();
    const skins = [project.skin ?? defaultSkinSpec(), ...project.scenes.flatMap((s) => s.layers.flatMap((l) => (l.type === "skin" && l.src ? [{ url: l.src, model: l.model }] : [])))];
    for (const s of project.scenes) {
      if (s.background.src) srcs.add(s.background.src);
      for (const l of s.layers) {
        if (l.type === "image") srcs.add(l.src);
        if (l.type === "item") srcs.add(spriteUrl(l.sprite));
      }
    }
    Promise.all([ensureFonts(), ...[...srcs].map(loadImage), ...skins.map((k) => loadSkin(k))])
      .then(() => { setReady(true); continueRender(preload); })
      .catch((e) => cancelRender(e));
  }, [project, preload]);

  // 2) pick scene + local time for this frame
  const t = frame / fps;
  let acc = 0;
  let sceneIdx = project.scenes.length - 1;
  for (let i = 0; i < project.scenes.length; i++) {
    if (t < acc + project.scenes[i].duration - 1e-9) { sceneIdx = i; break; }
    acc += project.scenes[i].duration;
  }
  const scene = project.scenes[sceneIdx];
  const local = Math.min(Math.max(0, t - acc), scene.duration - 1e-6);

  // 3) hold each frame until Konva has actually painted it
  const handle = useMemo(() => delayRender(`frame ${frame}`), [frame]);
  useEffect(() => {
    if (!ready) return;
    const id = requestAnimationFrame(() => {
      stage.current?.draw();
      continueRender(handle);
    });
    return () => cancelAnimationFrame(id);
  }, [handle, ready, local]);

  return (
    <AbsoluteFill style={{ background: "transparent" }}>
      {ready && (
        <SceneStage
          ref={stage}
          scene={scene}
          t={local}
          width={project.width}
          height={project.height}
          displayScale={width / project.width}
          skin={project.skin ?? null}
        />
      )}
    </AbsoluteFill>
  );
};
