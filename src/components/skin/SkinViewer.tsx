"use client";
import clsx from "clsx";
import { Download, RotateCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { defaultSkinSpec } from "@/lib/mcskin";
import { poseAt, renderMc, RenderOpts } from "@/lib/mcrender";
import type { SkinPose, SkinSpec, SkinView } from "@/lib/types";
import { useLoadedSkin } from "../stage/useLoadedSkin";

const VIEWS: { id: SkinView; label: string }[] = [
  { id: "front", label: "Front" }, { id: "side", label: "Side" }, { id: "iso", label: "Isometric" }, { id: "3d", label: "3D" },
];
const POSES: SkinPose[] = ["none", "idle", "walk", "wave"];

const Seg = <T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) => (
  <div className="inline-flex rounded-lg bg-white/5 p-0.5 text-xs">
    {items.map((i) => (
      <button key={i.id} onClick={() => onChange(i.id)} className={clsx("rounded-md px-2.5 py-1 capitalize transition", value === i.id ? "btn-primary font-semibold" : "text-zinc-400 hover:text-white")}>{i.label}</button>
    ))}
  </div>
);

/** One static render (used for the Front / Side / Isometric / 3D gallery). */
export function SkinStill({ spec, opts, width, height, className }: { spec: SkinSpec | null; opts: Omit<RenderOpts, "width" | "height">; width: number; height: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const loaded = useLoadedSkin(spec ?? defaultSkinSpec());
  const dpr = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const key = JSON.stringify(opts);
  useEffect(() => {
    if (!loaded || !ref.current) return;
    renderMc(loaded, { ...opts, width: width * dpr, height: height * dpr }, ref.current);
  }, [loaded, key, width, height, dpr]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className={className} style={{ width, height }} />;
}

interface Props {
  spec: SkinSpec | null;
  /** CSS pixel width of the canvas */
  width?: number;
  controls?: boolean;
  initialPart?: "full" | "head";
  initialView?: SkinView;
  className?: string;
}

/** Interactive renderer: drag to rotate, switch Full/Head and Front/Side/Isometric/3D, change pose, download a transparent PNG. */
export function SkinViewer({ spec, width = 360, controls = true, initialPart = "full", initialView = "3d", className }: Props) {
  const eff = useMemo(() => spec ?? defaultSkinSpec(), [spec]);
  const loaded = useLoadedSkin(eff);
  const [part, setPart] = useState<"full" | "head">(initialPart);
  const [view, setView] = useState<SkinView>(initialView);
  const [yaw, setYaw] = useState(-28);
  const [pitch, setPitch] = useState(10);
  const [auto, setAuto] = useState(true);
  const [pose, setPose] = useState<SkinPose>("idle");
  const [light, setLight] = useState(true);
  const [shadow, setShadow] = useState(true);
  const [overlay, setOverlay] = useState(true);
  const cv = useRef<HTMLCanvasElement>(null);
  const state = useRef({ yaw, pitch });
  state.current = { yaw, pitch };
  const height = Math.round(part === "full" ? width * 1.12 : width * 0.9);
  const animated = (auto && view === "3d") || pose === "walk" || pose === "wave" || pose === "idle";

  const opts = (w: number, h: number, t: number, y: number): RenderOpts => ({
    part, view, yaw: y, pitch: state.current.pitch, width: w, height: h,
    pose: poseAt(pose, t), light, shadow, rim: "#9fd8ff", overlay,
  });

  // render loop (only runs while something is animating)
  useEffect(() => {
    if (!loaded || !cv.current) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    const t0 = performance.now();
    let y = state.current.yaw;
    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      if (auto && view === "3d") y = state.current.yaw + t * 28;
      renderMc(loaded, opts(width * dpr, height * dpr, t, y), cv.current!);
      if (animated) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [loaded, part, view, yaw, pitch, auto, pose, light, shadow, overlay, width, height]); // eslint-disable-line react-hooks/exhaustive-deps

  const drag = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; setAuto(false); if (view !== "3d" && view !== "iso") setView("3d"); };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setYaw((v) => v + (e.clientX - drag.current!.x) * 0.9);
    setPitch((v) => Math.max(-65, Math.min(65, v + (e.clientY - drag.current!.y) * 0.5)));
    drag.current = { x: e.clientX, y: e.clientY };
  };

  const download = () => {
    if (!loaded) return;
    const size = 1536;
    const c = renderMc(loaded, opts(size, Math.round(size * (height / width)), 0, yaw));
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `${eff.name || "skin"}-${part}-${view}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  };

  return (
    <div className={className}>
      <div className="checker relative overflow-hidden rounded-2xl" style={{ width, height }}>
        <canvas ref={cv} style={{ width, height, touchAction: "none", cursor: "grab" }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} />
        {!loaded && <div className="absolute inset-0 grid place-items-center text-xs text-zinc-500">Loading skin…</div>}
      </div>
      {controls && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Seg items={[{ id: "full", label: "Full skin" }, { id: "head", label: "Head" }]} value={part} onChange={setPart} />
            <Seg items={VIEWS} value={view} onChange={(v) => { setView(v); if (v === "3d") setAuto(true); }} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Seg items={POSES.map((p) => ({ id: p, label: p === "none" ? "static" : p }))} value={pose} onChange={setPose} />
            <button onClick={() => setAuto((a) => !a)} title="Auto-rotate" className={clsx("rounded-lg p-1.5", auto ? "bg-brand/40" : "bg-white/5")}><RotateCw size={13} /></button>
            {([["Light", light, setLight], ["Shadow", shadow, setShadow], ["Layers", overlay, setOverlay]] as const).map(([l, v, set]) => (
              <label key={l} className="flex cursor-pointer items-center gap-1 text-zinc-400"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} />{l}</label>
            ))}
            <button onClick={download} className="ml-auto flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1.5 hover:bg-white/12"><Download size={13} /> PNG</button>
          </div>
        </div>
      )}
    </div>
  );
}
