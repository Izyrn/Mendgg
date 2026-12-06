"use client";
import { Copy, FilePlus2, Film, FolderOpen, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ScenePreview } from "@/components/stage/ScenePreview";
import { Navbar } from "@/components/ui/Navbar";
import { deleteProject, ExportRecord, listExports, listProjects, saveProject } from "@/lib/projects";
import type { Project } from "@/lib/types";
import { uid } from "@/lib/templates/kit";

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [exports, setExports] = useState<ExportRecord[]>([]);
  const refresh = () => { setProjects(listProjects()); setExports(listExports()); };
  useEffect(refresh, []);

  const duplicate = (p: Project) => {
    saveProject({ ...JSON.parse(JSON.stringify(p)), id: uid("p"), name: p.name + " copy", updatedAt: Date.now() });
    refresh();
  };

  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-black">Dashboard</h1>
            <p className="text-zinc-400">Projects are saved in this browser.</p>
          </div>
          <Link href="/studio" className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"><FilePlus2 size={16} /> New project</Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[["Projects", projects.length, FolderOpen], ["Scenes", projects.reduce((a, p) => a + p.scenes.length, 0), Film], ["Exports", exports.length, Film]].map(([l, v, I]) => {
            const Icon = I as typeof Film;
            return (
              <div key={l as string} className="glass flex items-center gap-4 rounded-2xl p-5">
                <Icon className="text-brand2" /><div><div className="text-2xl font-black">{v as number}</div><div className="text-xs text-zinc-500">{l as string}</div></div>
              </div>
            );
          })}
        </div>

        <h2 className="mt-10 text-xl font-bold">Your projects</h2>
        {!projects.length ? (
          <div className="glass mt-4 rounded-2xl p-10 text-center text-zinc-400">
            Nothing here yet. <Link className="text-brand2 underline" href="/templates">Start from a template</Link>.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((p) => (
              <div key={p.id} className="glass overflow-hidden rounded-2xl">
                <Link href={`/studio?project=${p.id}`}><ScenePreview scene={p.scenes[0]} width={290} play="hover" className="mx-auto" w={p.width} h={p.height} /></Link>
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-zinc-500">{p.scenes.length} scene{p.scenes.length > 1 && "s"} · {new Date(p.updatedAt).toLocaleDateString()}</div>
                  </div>
                  <div className="flex gap-1 text-zinc-400">
                    <button title="Duplicate" onClick={() => duplicate(p)} className="rounded p-1.5 hover:bg-white/10"><Copy size={14} /></button>
                    <button title="Delete" onClick={() => { if (confirm(`Delete "${p.name}"?`)) { deleteProject(p.id); refresh(); } }} className="rounded p-1.5 hover:bg-white/10 hover:text-red-400"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <h2 className="mt-10 text-xl font-bold">Recent exports</h2>
        <div className="glass mt-4 divide-y divide-line overflow-hidden rounded-2xl text-sm">
          {exports.length ? exports.map((e) => (
            <div key={e.id} className="flex justify-between px-4 py-3"><span>{e.project}</span><span className="text-zinc-500">{e.format.toUpperCase()} · {e.resolution} · {e.fps} FPS · {new Date(e.at).toLocaleString()}</span></div>
          )) : <div className="p-5 text-zinc-500">No exports yet.</div>}
        </div>
      </main>
    </div>
  );
}
