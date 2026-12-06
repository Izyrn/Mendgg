"use client";
import type Konva from "konva";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Pause, Play, Redo2, SkipBack, Undo2 } from "lucide-react";
import { Logo } from "../ui/Navbar";
import { getProject, saveProject } from "@/lib/projects";
import { useSkin } from "@/lib/skinStore";
import { selectScene, useStudio } from "@/lib/store";
import { blankProject } from "@/lib/templates/kit";
import { getTemplate, projectFromTemplate } from "@/lib/templates/catalog";
import { ExportDialog } from "./ExportDialog";
import { Inspector } from "./Inspector";
import { LeftPanel } from "./LeftPanel";
import { Timeline } from "./Timeline";
import { ScenesBar } from "./ScenesBar";

const SceneStage = dynamic(() => import("../stage/SceneStage").then((m) => m.SceneStage), { ssr: false });

export const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;

export function StudioApp() {
  const params = useSearchParams();
  const s = useStudio();
  const scene = useStudio(selectScene);
  const { project, time, playing, selectedId } = s;
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<Konva.Stage | null>(null);
  const [box, setBox] = useState({ w: 800, h: 450 });
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState<"saved" | "error" | "">("");
  const ready = useRef(false);

  // ── load project from ?project= / ?template= ──
  useEffect(() => {
    const pid = params.get("project"), tid = params.get("template");
    const p = (pid && getProject(pid)) || (tid && getTemplate(tid) && projectFromTemplate(getTemplate(tid)!)) || blankProject();
    useSkin.getState().hydrate();
    const site = useSkin.getState().skin ?? (() => { try { return JSON.parse(localStorage.getItem("mendgg.skin.v2") || "null"); } catch { return null; } })();
    if (!p.skin && site) p.skin = site;
    s.load(p);
    if (tid) s.setTime(p.scenes[0].duration * 0.6); // land on a frame where the template is fully visible
    ready.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── debounced autosave ──
  useEffect(() => {
    if (!ready.current) return;
    const id = setTimeout(() => setSaved(saveProject(project) ? "saved" : "error"), 600);
    return () => clearTimeout(id);
  }, [project]);

  // ── fit the stage into the available area ──
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth - 32, h: el.clientHeight - 32 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const displayScale = Math.max(0.05, Math.min(box.w / project.width, box.h / project.height));

  // ── playback loop ──
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const st = useStudio.getState();
      const next = st.time + (now - last) / 1000;
      last = now;
      const dur = st.project.scenes[st.sceneIndex].duration;
      if (next >= dur) { st.setTime(dur); st.setPlaying(false); return; }
      st.setTime(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // ── keyboard shortcuts ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const st = useStudio.getState();
      if (e.code === "Space") { e.preventDefault(); st.setPlaying(!st.playing); }
      else if ((e.key === "Delete" || e.key === "Backspace") && st.selectedId) st.removeLayer(st.selectedId);
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? st.redo() : st.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); st.redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && st.selectedId) { e.preventDefault(); st.duplicateLayer(st.selectedId); }
      else if (e.key === "ArrowLeft") st.setTime(st.time - 1 / st.project.fps);
      else if (e.key === "ArrowRight") st.setTime(st.time + 1 / st.project.fps);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── drop assets from the left panel onto the canvas ──
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/mendgg");
    if (!raw) return;
    const d = JSON.parse(raw) as { kind: string; value: string; part?: "head" | "full" };
    const st = useStudio.getState();
    if (d.kind === "item") st.addItem(d.value);
    else if (d.kind === "skin") st.addSkin(d.value, d.part);
    else if (d.kind === "image") st.addImage(d.value);
    else if (d.kind === "text") st.addText();
    else if (d.kind === "particles") st.addParticles(d.value as never);
    else if (d.kind === "shape") st.addShape(d.value as never);
    const rect = e.currentTarget.getBoundingClientRect();
    const id = useStudio.getState().selectedId;
    if (id) st.updateLayer(id, { x: (e.clientX - rect.left) / displayScale, y: (e.clientY - rect.top) / displayScale });
  }, [displayScale]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-ink text-sm">
      {/* top bar */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line glass-strong px-3">
        <Logo />
        <span className="mx-1 h-5 w-px bg-line" />
        <input value={project.name} onChange={(e) => s.setName(e.target.value)} className="w-56 rounded-md bg-transparent px-2 py-1 font-medium outline-none hover:bg-white/5 focus:bg-white/8" />
        <span className="text-xs text-zinc-500">{saved === "saved" ? "Saved" : saved === "error" ? "⚠ Storage full — export or remove large assets" : ""}</span>
        <div className="ml-auto flex items-center gap-1">
          <button title="Undo (Ctrl+Z)" onClick={s.undo} className="rounded-md p-2 hover:bg-white/8 disabled:opacity-30" disabled={!s.past.length}><Undo2 size={16} /></button>
          <button title="Redo (Ctrl+Y)" onClick={s.redo} className="rounded-md p-2 hover:bg-white/8 disabled:opacity-30" disabled={!s.future.length}><Redo2 size={16} /></button>
          <Link href="/dashboard" className="rounded-md px-3 py-1.5 text-zinc-400 hover:bg-white/8">Dashboard</Link>
          <button onClick={() => setExporting(true)} className="btn-primary flex items-center gap-2 rounded-lg px-4 py-1.5 font-semibold"><Download size={15} /> Export</button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <LeftPanel />

        {/* canvas */}
        <section className="flex min-w-0 flex-1 flex-col">
          <div ref={wrap} className="flex min-h-0 flex-1 items-center justify-center bg-[#0a0a12] p-4">
            <div
              onDrop={onDrop} onDragOver={(e) => e.preventDefault()}
              className={scene.background.kind === "transparent" ? "checker shadow-2xl" : "shadow-2xl"}
              style={{ width: project.width * displayScale, height: project.height * displayScale }}
            >
              <SceneStage
                ref={stage} scene={scene} t={time} width={project.width} height={project.height} displayScale={displayScale}
                skin={project.skin ?? null} interactive={!playing} selectedId={selectedId} onSelect={s.select}
                onChange={(id, patch) => s.updateLayerAt(id, patch)}
              />
            </div>
          </div>

          {/* transport */}
          <div className="flex h-11 shrink-0 items-center justify-center gap-3 border-y border-line glass-strong">
            <button title="To start" onClick={() => { s.setPlaying(false); s.setTime(0); }} className="rounded-md p-2 hover:bg-white/8"><SkipBack size={16} /></button>
            <button title="Play / pause (Space)" onClick={() => s.setPlaying(!playing)} className="grid h-8 w-8 place-items-center rounded-full btn-primary">{playing ? <Pause size={15} /> : <Play size={15} />}</button>
            <span className="w-32 font-mono text-xs text-zinc-300">{fmt(time)} / {fmt(scene.duration)}</span>
            <span className="text-xs text-zinc-500">{project.fps} FPS · {project.width}×{project.height}</span>
          </div>

          <Timeline />
          <ScenesBar />
        </section>

        <Inspector />
      </div>

      {exporting && <ExportDialog onClose={() => setExporting(false)} stageRef={stage} />}
    </div>
  );
}
