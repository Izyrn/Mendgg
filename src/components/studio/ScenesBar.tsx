"use client";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import { selectScene, useStudio } from "@/lib/store";

export function ScenesBar() {
  const { project, sceneIndex, setSceneIndex, addScene, duplicateScene, removeScene, moveScene, patchScene } = useStudio();
  const scene = useStudio(selectScene);
  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-t border-line glass-strong px-3">
      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Scenes</span>
      <div className="scroll-thin flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {project.scenes.map((s, i) => (
          <button key={s.id} onClick={() => setSceneIndex(i)}
            className={clsx("shrink-0 rounded-md px-3 py-1 text-xs", i === sceneIndex ? "bg-brand/30 ring-1 ring-brand/60" : "bg-white/5 text-zinc-400 hover:bg-white/10")}>
            {i + 1}. {s.name} <span className="text-zinc-500">{s.duration}s</span>
          </button>
        ))}
      </div>
      <input value={scene.name} onChange={(e) => patchScene({ name: e.target.value })} className="field !w-32" />
      <label className="flex items-center gap-1 text-xs text-zinc-500">Len
        <input type="number" min={0.5} max={120} step={0.5} value={scene.duration} onChange={(e) => patchScene({ duration: Math.max(0.5, Number(e.target.value)) })} className="field !w-16" />s
      </label>
      <button title="Move left" onClick={() => moveScene(-1)} className="rounded p-1.5 hover:bg-white/8"><ChevronLeft size={14} /></button>
      <button title="Move right" onClick={() => moveScene(1)} className="rounded p-1.5 hover:bg-white/8"><ChevronRight size={14} /></button>
      <button title="Duplicate scene" onClick={duplicateScene} className="rounded p-1.5 hover:bg-white/8"><Copy size={14} /></button>
      <button title="Delete scene" onClick={removeScene} className="rounded p-1.5 hover:bg-white/8 hover:text-red-400"><Trash2 size={14} /></button>
      <button title="Add scene" onClick={addScene} className="rounded bg-brand/30 p-1.5 hover:bg-brand/50"><Plus size={14} /></button>
    </div>
  );
}
