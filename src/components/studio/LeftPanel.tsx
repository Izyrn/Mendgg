"use client";
import clsx from "clsx";
import { Circle, Eye, EyeOff, GripVertical, ImageIcon, Lock, LockOpen, Sparkles, Square, Star, Trash2, Triangle, Type, Upload, User } from "lucide-react";
import { useRef, useState } from "react";
import { selectScene, useStudio } from "@/lib/store";
import { SPRITE_NAMES, spriteUrl } from "@/lib/sprites";
import { defaultSkinUrl } from "@/lib/skin";
import type { ParticlePreset, ShapeKind } from "@/lib/types";

type Tab = "layers" | "elements" | "assets";

const drag = (e: React.DragEvent, data: object) => e.dataTransfer.setData("application/mendgg", JSON.stringify(data));
const readFile = (f: File) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(f); });

export function LeftPanel() {
  const [tab, setTab] = useState<Tab>("layers");
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-line glass-strong">
      <div className="flex border-b border-line text-xs font-medium">
        {(["layers", "elements", "assets"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={clsx("flex-1 py-2.5 capitalize", tab === t ? "border-b-2 border-brand text-white" : "text-zinc-500 hover:text-zinc-300")}>{t}</button>
        ))}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
        {tab === "layers" && <Layers />}
        {tab === "elements" && <Elements />}
        {tab === "assets" && <Assets />}
      </div>
    </aside>
  );
}

function Layers() {
  const scene = useStudio(selectScene);
  const { selectedId, select, updateLayer, removeLayer, moveLayer } = useStudio();
  const [over, setOver] = useState<number | null>(null);
  // display top layer first
  const items = scene.layers.map((l, i) => ({ l, i })).reverse();
  if (!items.length) return <p className="p-3 text-xs text-zinc-500">No layers yet. Add some from the Elements tab.</p>;
  return (
    <ul className="space-y-1">
      {items.map(({ l, i }) => (
        <li key={l.id} draggable
          onDragStart={(e) => e.dataTransfer.setData("text/layer", String(i))}
          onDragOver={(e) => { e.preventDefault(); setOver(i); }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => { const from = Number(e.dataTransfer.getData("text/layer")); setOver(null); if (!Number.isNaN(from) && e.dataTransfer.types.includes("text/layer")) moveLayer(from, i); }}
          onClick={() => select(l.id)}
          className={clsx("group flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs", selectedId === l.id ? "bg-brand/25 ring-1 ring-brand/60" : "hover:bg-white/5", over === i && "outline outline-1 outline-brand2")}>
          <GripVertical size={12} className="shrink-0 cursor-grab text-zinc-600" />
          <span className="min-w-0 flex-1 truncate">{l.name}</span>
          <span className="text-[10px] uppercase text-zinc-600">{l.type}</span>
          <button onClick={(e) => { e.stopPropagation(); updateLayer(l.id, { visible: !l.visible }); }} className="text-zinc-500 hover:text-white">{l.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button>
          <button onClick={(e) => { e.stopPropagation(); updateLayer(l.id, { locked: !l.locked }); }} className="text-zinc-500 hover:text-white">{l.locked ? <Lock size={13} /> : <LockOpen size={13} />}</button>
          <button onClick={(e) => { e.stopPropagation(); removeLayer(l.id); }} className="hidden text-zinc-500 hover:text-red-400 group-hover:block"><Trash2 size={13} /></button>
        </li>
      ))}
    </ul>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mb-4"><div className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">{title}</div>{children}</div>
);
const Tile = ({ onClick, data, children, label }: { onClick: () => void; data: object; children: React.ReactNode; label: string }) => (
  <button draggable onDragStart={(e) => drag(e, data)} onClick={onClick} title={label}
    className="glass grid aspect-square place-items-center rounded-lg text-zinc-300 transition hover:bg-brand/25">{children}</button>
);

function Elements() {
  const st = useStudio();
  const shapes: [ShapeKind, React.ReactNode][] = [["rect", <Square size={18} key="r" />], ["ellipse", <Circle size={18} key="e" />], ["ring", <Circle size={18} strokeWidth={3} key="g" />], ["star", <Star size={18} key="s" />], ["tri", <Triangle size={18} key="t" />]];
  const particles: ParticlePreset[] = ["sparks", "confetti", "embers", "snow", "bubbles", "pixels"];
  return (
    <>
      <Section title="Text">
        <div className="grid grid-cols-4 gap-1.5"><Tile label="Text" data={{ kind: "text" }} onClick={st.addText}><Type size={18} /></Tile></div>
      </Section>
      <Section title="Shapes">
        <div className="grid grid-cols-4 gap-1.5">{shapes.map(([s, ic]) => <Tile key={s} label={s} data={{ kind: "shape", value: s }} onClick={() => st.addShape(s)}>{ic}</Tile>)}</div>
      </Section>
      <Section title="Particles">
        <div className="grid grid-cols-3 gap-1.5">
          {particles.map((p) => (
            <button key={p} draggable onDragStart={(e) => drag(e, { kind: "particles", value: p })} onClick={() => st.addParticles(p)}
              className="glass flex items-center justify-center gap-1 rounded-lg py-3 text-[11px] capitalize hover:bg-brand/25"><Sparkles size={11} />{p}</button>
          ))}
        </div>
      </Section>
      <Section title="Item icons">
        <div className="grid grid-cols-4 gap-1.5">
          {SPRITE_NAMES.map((n) => (
            <Tile key={n} label={n} data={{ kind: "item", value: n }} onClick={() => st.addItem(n)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={spriteUrl(n)} alt={n} className="h-8 w-8" style={{ imageRendering: "pixelated" }} />
            </Tile>
          ))}
        </div>
      </Section>
      <Section title="Minecraft skin">
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={() => st.addSkin("", "full")} className="glass flex items-center justify-center gap-1.5 rounded-lg py-3 text-xs hover:bg-brand/25"><User size={13} />Full body</button>
          <button onClick={() => st.addSkin("", "head")} className="glass flex items-center justify-center gap-1.5 rounded-lg py-3 text-xs hover:bg-brand/25"><User size={13} />Head</button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-zinc-600">Upload a 64×64 skin in Assets, then add it from there.</p>
      </Section>
    </>
  );
}

function Assets() {
  const { project, addAsset, addImage, addSkin } = useStudio();
  const imgIn = useRef<HTMLInputElement>(null), skinIn = useRef<HTMLInputElement>(null);
  const upload = async (files: FileList | null, kind: "image" | "skin") => {
    for (const f of Array.from(files ?? [])) addAsset(f.name, kind, await readFile(f));
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5">
        <button onClick={() => imgIn.current?.click()} className="glass flex items-center justify-center gap-1.5 rounded-lg py-3 text-xs hover:bg-brand/25"><Upload size={13} />Image</button>
        <button onClick={() => skinIn.current?.click()} className="glass flex items-center justify-center gap-1.5 rounded-lg py-3 text-xs hover:bg-brand/25"><User size={13} />Skin</button>
      </div>
      <input ref={imgIn} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files, "image"); e.target.value = ""; }} />
      <input ref={skinIn} type="file" accept="image/png" multiple hidden onChange={(e) => { upload(e.target.files, "skin"); e.target.value = ""; }} />
      <div className="mt-3 space-y-2">
        {project.assets.length === 0 && <p className="p-2 text-xs text-zinc-500">Upload images, logos or Minecraft skins (PNG). Click or drag onto the canvas to use.</p>}
        {project.assets.map((a) => (
          <div key={a.id} draggable onDragStart={(e) => drag(e, { kind: a.kind, value: a.src })}
            className="glass flex items-center gap-2 rounded-lg p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.src || defaultSkinUrl()} alt={a.name} className="h-10 w-10 rounded bg-black/30 object-contain" style={{ imageRendering: "pixelated" }} />
            <div className="min-w-0 flex-1"><div className="truncate text-xs">{a.name}</div><div className="text-[10px] uppercase text-zinc-500">{a.kind}</div></div>
            {a.kind === "skin" ? (
              <div className="flex gap-1">
                <button onClick={() => addSkin(a.src, "full")} className="rounded bg-white/8 px-1.5 py-1 text-[10px] hover:bg-brand/40">Body</button>
                <button onClick={() => addSkin(a.src, "head")} className="rounded bg-white/8 px-1.5 py-1 text-[10px] hover:bg-brand/40">Head</button>
              </div>
            ) : (
              <button onClick={() => addImage(a.src, a.name)} className="rounded bg-white/8 p-1.5 hover:bg-brand/40"><ImageIcon size={12} /></button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
