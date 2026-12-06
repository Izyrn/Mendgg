"use client";
import type Konva from "konva";
import clsx from "clsx";
import { Loader2, X } from "lucide-react";
import { RefObject, useRef, useState } from "react";
import { download, recordDraftWebM, requestServerExport } from "@/lib/exporter";
import { recordExport } from "@/lib/projects";
import { useStudio } from "@/lib/store";
import type { ExportFormat, ExportResolution } from "@/lib/types";

const FORMATS: { id: ExportFormat; label: string; sub: string }[] = [
  { id: "mp4", label: "MP4", sub: "H.264 · best compatibility" },
  { id: "webm", label: "WebM", sub: "VP8 · supports transparency" },
  { id: "mov", label: "MOV (transparent)", sub: "ProRes 4444 + alpha" },
];

export function ExportDialog({ onClose, stageRef }: { onClose: () => void; stageRef: RefObject<Konva.Stage | null> }) {
  const project = useStudio((s) => s.project);
  const [format, setFormat] = useState<ExportFormat>("mp4");
  const [resolution, setResolution] = useState<ExportResolution>("1080p");
  const [fps, setFps] = useState<24 | 30 | 60>(60);
  const [busy, setBusy] = useState<"" | "server" | "draft">("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const staticHost = !!process.env.NEXT_PUBLIC_STATIC;
  const abort = useRef<AbortController | null>(null);

  const total = project.scenes.reduce((a, s) => a + s.duration, 0);
  const hasAlpha = project.scenes.some((s) => s.background.kind === "transparent");
  const fileBase = project.name.replace(/[^\w-]+/g, "_") || "export";

  const serverExport = async () => {
    setBusy("server"); setError("");
    abort.current = new AbortController();
    try {
      const blob = await requestServerExport({ project, format, resolution, fps }, abort.current.signal);
      download(blob, `${fileBase}-${resolution}-${fps}fps.${format}`);
      recordExport({ project: project.name, format, resolution, fps });
      onClose();
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally { setBusy(""); }
  };

  const draftExport = async () => {
    if (!stageRef.current) return;
    setBusy("draft"); setError(""); setProgress(0);
    try {
      const blob = await recordDraftWebM(stageRef.current, setProgress);
      download(blob, `${fileBase}-draft.webm`);
      recordExport({ project: project.name, format: "webm", resolution: "draft", fps: 60 });
    } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  };

  const Opt = <T extends string | number>({ v, cur, set, children }: { v: T; cur: T; set: (v: T) => void; children: React.ReactNode }) => (
    <button onClick={() => set(v)} className={clsx("rounded-lg px-3 py-2 text-xs font-medium", cur === v ? "btn-primary" : "bg-white/5 text-zinc-400 hover:bg-white/10")}>{children}</button>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-strong w-full max-w-lg rounded-2xl p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Export video</h2>
          <button onClick={onClose} className="rounded p-1 hover:bg-white/10"><X size={16} /></button>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase text-zinc-500">Format</div>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map((f) => (
                <button key={f.id} onClick={() => setFormat(f.id)} className={clsx("rounded-xl p-3 text-left", format === f.id ? "ring-2 ring-brand bg-brand/15" : "bg-white/5 hover:bg-white/10")}>
                  <div className="text-xs font-semibold">{f.label}</div><div className="mt-0.5 text-[10px] text-zinc-500">{f.sub}</div>
                </button>
              ))}
            </div>
            {(format === "mov" || format === "webm") && !hasAlpha && <p className="mt-1.5 text-[11px] text-amber-300/80">No scene uses a transparent background, so the output will be opaque. Set Background → Transparent on a scene.</p>}
          </div>
          <div className="flex gap-6">
            <div><div className="mb-1.5 text-[11px] font-bold uppercase text-zinc-500">Resolution</div>
              <div className="flex gap-1.5">{(["1080p", "1440p", "4k"] as const).map((r) => <Opt key={r} v={r} cur={resolution} set={setResolution}>{r === "4k" ? "4K" : r}</Opt>)}</div></div>
            <div><div className="mb-1.5 text-[11px] font-bold uppercase text-zinc-500">Frame rate</div>
              <div className="flex gap-1.5">{([24, 30, 60] as const).map((f) => <Opt key={f} v={f} cur={fps} set={setFps}>{f} FPS</Opt>)}</div></div>
          </div>
          <p className="text-xs text-zinc-500">{project.scenes.length} scene(s) · {total.toFixed(1)}s · {Math.round(total * fps)} frames</p>
          {staticHost && <p className="rounded-lg bg-amber-500/10 p-3 text-xs text-amber-200">This static demo has no render server. Use Quick draft (WebM) here, or run the app locally / on a Node host for MP4, 4K and transparent MOV.</p>}
          {error && <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
        </div>

        <div className="mt-6 flex gap-2">
          <button onClick={serverExport} disabled={!!busy || staticHost} className="btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 font-semibold disabled:opacity-60">
            {busy === "server" ? <><Loader2 size={15} className="animate-spin" /> Rendering with Remotion…</> : "Render & download"}
          </button>
          <button onClick={draftExport} disabled={!!busy} title="Real-time recording of the current scene at preview resolution" className="rounded-xl bg-white/8 px-4 text-xs hover:bg-white/12 disabled:opacity-60">
            {busy === "draft" ? `${Math.round(progress * 100)}%` : "Quick draft (WebM)"}
          </button>
        </div>
        {busy === "server" && <button onClick={() => abort.current?.abort()} className="mt-2 w-full text-xs text-zinc-500 hover:text-zinc-300">Cancel</button>}
      </div>
    </div>
  );
}
