"use client";
import clsx from "clsx";
import { useRef, useState } from "react";
import { selectScene, useStudio } from "@/lib/store";

const LABEL_W = 160;
const ROW_H = 28;
const snap = (v: number) => Math.round(v * 20) / 20;

type Drag =
  | { kind: "scrub" }
  | { kind: "clip"; id: string; mode: "move" | "l" | "r"; x0: number; start: number; end: number }
  | { kind: "kf"; layer: string; id: string; x0: number; t: number };

export function Timeline() {
  const scene = useStudio(selectScene);
  const { time, setTime, selectedId, select, selectKf, selectedKf, updateLayer, moveKeyframe, setPlaying } = useStudio();
  const [pps, setPps] = useState(120); // pixels per second
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const width = scene.duration * pps + 80;

  const timeAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.max(0, Math.min(scene.duration, (clientX - r.left - LABEL_W + ref.current!.scrollLeft) / pps));
  };

  const begin = (d: Drag) => (e: React.PointerEvent) => {
    e.stopPropagation();
    drag.current = d;
    const move = (ev: PointerEvent) => {
      const c = drag.current;
      if (!c) return;
      if (c.kind === "scrub") return setTime(timeAt(ev.clientX));
      const dt = (ev.clientX - c.x0) / pps;
      if (c.kind === "clip") {
        if (c.mode === "move") {
          const len = c.end - c.start;
          const s = Math.max(0, Math.min(scene.duration - len, snap(c.start + dt)));
          updateLayer(c.id, { start: s, end: s + len }, `clip:${c.id}`);
        } else if (c.mode === "l") updateLayer(c.id, { start: Math.max(0, Math.min(c.end - 0.1, snap(c.start + dt))) }, `clip:${c.id}`);
        else updateLayer(c.id, { end: Math.min(scene.duration, Math.max(c.start + 0.1, snap(c.end + dt))) }, `clip:${c.id}`);
      } else moveKeyframe(c.layer, c.id, snap(c.t + dt));
    };
    const up = () => { drag.current = null; window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const ticks = Array.from({ length: Math.ceil(scene.duration) + 1 }, (_, i) => i);

  return (
    <div className="flex h-56 shrink-0 flex-col border-t border-line bg-[#0b0b14]">
      <div className="flex h-7 shrink-0 items-center justify-between border-b border-line px-3 text-[11px] text-zinc-500">
        <span>Timeline · drag clips to retime · ◆ keyframes are draggable</span>
        <label className="flex items-center gap-2">Zoom<input type="range" min={40} max={320} value={pps} onChange={(e) => setPps(Number(e.target.value))} /></label>
      </div>
      <div ref={ref} className="scroll-thin relative min-h-0 flex-1 overflow-auto">
        <div style={{ width: width + LABEL_W, minHeight: "100%" }} className="relative">
          {/* ruler */}
          <div className="sticky top-0 z-20 flex h-6 border-b border-line bg-[#0b0b14]" onPointerDown={(e) => { setPlaying(false); setTime(timeAt(e.clientX)); begin({ kind: "scrub" })(e); }}>
            <div className="sticky left-0 z-30 shrink-0 border-r border-line bg-[#0b0b14]" style={{ width: LABEL_W }} />
            <div className="relative flex-1 cursor-col-resize">
              {ticks.map((s) => (
                <div key={s} className="absolute top-0 h-full border-l border-line pl-1 text-[10px] text-zinc-500" style={{ left: s * pps }}>{s}s</div>
              ))}
            </div>
          </div>

          {/* rows (top layer first, like the layers panel) */}
          {[...scene.layers].reverse().map((l) => (
            <div key={l.id} className={clsx("flex border-b border-white/[0.03]", selectedId === l.id && "bg-brand/10")} style={{ height: ROW_H }} onClick={() => select(l.id)}>
              <div className="sticky left-0 z-10 flex shrink-0 items-center truncate border-r border-line bg-[#0b0b14] px-2 text-[11px] text-zinc-400" style={{ width: LABEL_W }}>{l.name}</div>
              <div className="relative flex-1">
                <div
                  onPointerDown={(ev) => { select(l.id); begin({ kind: "clip", id: l.id, mode: "move", x0: ev.clientX, start: l.start, end: l.end })(ev); }}
                  className={clsx("absolute top-[4px] h-5 cursor-grab rounded-md border text-[10px]", selectedId === l.id ? "border-brand bg-brand/40" : "border-white/15 bg-white/10")}
                  style={{ left: l.start * pps, width: Math.max(8, (l.end - l.start) * pps) }}
                >
                  <div className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize rounded-l-md bg-white/30"
                    onPointerDown={(ev) => begin({ kind: "clip", id: l.id, mode: "l", x0: ev.clientX, start: l.start, end: l.end })(ev)} />
                  <div className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize rounded-r-md bg-white/30"
                    onPointerDown={(ev) => begin({ kind: "clip", id: l.id, mode: "r", x0: ev.clientX, start: l.start, end: l.end })(ev)} />
                  {l.keyframes.map((kf) => (
                    <div key={kf.id} title={`${kf.prop} @ ${kf.t.toFixed(2)}s · ${kf.easing}`}
                      onPointerDown={(ev) => { select(l.id); selectKf(kf.id); begin({ kind: "kf", layer: l.id, id: kf.id, x0: ev.clientX, t: kf.t })(ev); }}
                      className={clsx("absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 cursor-ew-resize", selectedKf === kf.id ? "bg-brand2" : "bg-amber-300")}
                      style={{ left: (kf.t - l.start) * pps }} />
                  ))}
                </div>
              </div>
            </div>
          ))}

          {/* playhead */}
          <div className="pointer-events-none absolute top-0 z-20 h-full w-px bg-brand2" style={{ left: LABEL_W + time * pps }}>
            <div className="absolute -left-1.5 top-0 h-3 w-3 rotate-45 bg-brand2" />
          </div>
        </div>
      </div>
    </div>
  );
}
