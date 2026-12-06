"use client";
import { Diamond, Trash2, Copy } from "lucide-react";
import clsx from "clsx";
import { ReactNode } from "react";
import { resolveLayer } from "@/lib/animate";
import { FONTS } from "@/lib/fonts";
import { selectScene, useStudio } from "@/lib/store";
import { SPRITE_NAMES } from "@/lib/sprites";
import { parseSkinFile, SkinError } from "@/lib/mcskin";
import { useState } from "react";
import type { SkinLayer } from "@/lib/types";
import { AnimProp, EASINGS, Easing, Layer } from "@/lib/types";

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center gap-2 py-1"><span className="w-16 shrink-0 text-[11px] text-zinc-500">{label}</span><div className="flex min-w-0 flex-1 items-center gap-1.5">{children}</div></div>
);
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="border-b border-line px-3 py-3"><div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">{title}</div>{children}</div>
);

export function Inspector() {
  const scene = useStudio(selectScene);
  const s = useStudio();
  const layer = scene.layers.find((l) => l.id === s.selectedId);

  return (
    <aside className="scroll-thin w-72 shrink-0 overflow-y-auto border-l border-line glass-strong">
      {layer ? <LayerInspector layer={layer} /> : <SceneInspector />}
    </aside>
  );
}

function SceneInspector() {
  const scene = useStudio(selectScene);
  const { patchScene } = useStudio();
  const bg = scene.background;
  const set = (p: Partial<typeof bg>) => patchScene({ background: { ...bg, ...p } });
  return (
    <>
      <Group title="Background">
        <Row label="Type">
          <select className="field" value={bg.kind} onChange={(e) => set({ kind: e.target.value as typeof bg.kind })}>
            <option value="gradient">Gradient</option><option value="solid">Solid</option><option value="image">Image</option><option value="transparent">Transparent</option>
          </select>
        </Row>
        {bg.kind !== "transparent" && <Row label="Colors"><input type="color" value={bg.a} onChange={(e) => set({ a: e.target.value })} />{bg.kind === "gradient" && <input type="color" value={bg.b} onChange={(e) => set({ b: e.target.value })} />}</Row>}
        {bg.kind === "gradient" && <Row label="Angle"><input type="range" min={0} max={360} value={bg.angle} onChange={(e) => set({ angle: Number(e.target.value) })} className="flex-1" /></Row>}
        {bg.kind === "image" && (
          <Row label="Image"><input type="file" accept="image/*" className="text-[11px]" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => set({ src: r.result as string }); r.readAsDataURL(f); } }} /></Row>
        )}
        <Row label="Grid"><input type="checkbox" checked={bg.grid} onChange={(e) => set({ grid: e.target.checked })} /></Row>
      </Group>
      <p className="p-4 text-xs text-zinc-500">Select a layer on the canvas or in the timeline to edit its properties and keyframes.</p>
    </>
  );
}

function Num({ layer, prop, label, step = 1 }: { layer: Layer; prop: AnimProp; label: string; step?: number }) {
  const { time, updateLayerAt, toggleKeyframe } = useStudio();
  const v = resolveLayer(layer, time)[prop];
  const has = layer.keyframes.some((k) => k.prop === prop && Math.abs(k.t - time) < 1 / 120);
  const animated = layer.keyframes.some((k) => k.prop === prop);
  return (
    <Row label={label}>
      <input type="number" step={step} className="field" value={Number(v.toFixed(2))} onChange={(e) => updateLayerAt(layer.id, { [prop]: Number(e.target.value) })} />
      <button title={has ? "Remove keyframe" : "Add keyframe at playhead"} onClick={() => toggleKeyframe(layer.id, prop)}
        className={clsx("shrink-0 rounded p-1 hover:bg-white/10", has ? "text-amber-300" : animated ? "text-amber-300/50" : "text-zinc-600")}>
        <Diamond size={13} fill={has ? "currentColor" : "none"} />
      </button>
    </Row>
  );
}

function LayerInspector({ layer }: { layer: Layer }) {
  const { updateLayer, duplicateLayer, removeLayer, selectedKf, patchKeyframe, deleteKeyframe } = useStudio();
  const u = (patch: Partial<Layer>) => updateLayer(layer.id, patch);
  const L = layer as Layer & Record<string, never>;
  const kf = layer.keyframes.find((k) => k.id === selectedKf);

  return (
    <>
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <input className="field font-semibold" value={layer.name} onChange={(e) => u({ name: e.target.value })} />
        <button title="Duplicate (Ctrl+D)" onClick={() => duplicateLayer(layer.id)} className="rounded p-1.5 hover:bg-white/10"><Copy size={14} /></button>
        <button title="Delete" onClick={() => removeLayer(layer.id)} className="rounded p-1.5 hover:bg-white/10 hover:text-red-400"><Trash2 size={14} /></button>
      </div>

      {kf && (
        <Group title={`Keyframe · ${kf.prop} @ ${kf.t.toFixed(2)}s`}>
          <Row label="Easing">
            <select className="field" value={kf.easing} onChange={(e) => patchKeyframe(layer.id, kf.id, { easing: e.target.value as Easing })}>{EASINGS.map((e) => <option key={e}>{e}</option>)}</select>
          </Row>
          <Row label="Value"><input type="number" className="field" value={Number(kf.value.toFixed(2))} onChange={(e) => patchKeyframe(layer.id, kf.id, { value: Number(e.target.value) })} /></Row>
          <button onClick={() => deleteKeyframe(layer.id, kf.id)} className="mt-1 text-xs text-red-400 hover:underline">Delete keyframe</button>
        </Group>
      )}

      <Group title="Transform · ◆ = keyframe">
        <Num layer={layer} prop="x" label="X" />
        <Num layer={layer} prop="y" label="Y" />
        <Num layer={layer} prop="scale" label="Scale" step={0.05} />
        <Num layer={layer} prop="rotation" label="Rotation" />
        <Num layer={layer} prop="opacity" label="Opacity" step={0.05} />
        <Num layer={layer} prop="width" label="Width" />
        <Num layer={layer} prop="height" label="Height" />
      </Group>

      <Group title="Timing">
        <Row label="Start"><input type="number" step={0.05} className="field" value={layer.start} onChange={(e) => u({ start: Math.max(0, Number(e.target.value)) })} /></Row>
        <Row label="End"><input type="number" step={0.05} className="field" value={layer.end} onChange={(e) => u({ end: Math.max(layer.start + 0.05, Number(e.target.value)) })} /></Row>
      </Group>

      {layer.type === "text" && (
        <Group title="Text">
          <textarea className="field mb-1 h-16 resize-none" value={layer.text} onChange={(e) => u({ text: e.target.value } as Partial<Layer>)} />
          <Row label="Font">
            <select className="field" value={layer.fontFamily} onChange={(e) => u({ fontFamily: e.target.value } as Partial<Layer>)}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
          </Row>
          <Row label="Size"><input type="number" className="field" value={layer.fontSize} onChange={(e) => u({ fontSize: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Weight">
            <select className="field" value={layer.fontStyle} onChange={(e) => u({ fontStyle: e.target.value } as Partial<Layer>)}>{["400", "600", "800", "900", "italic 800"].map((w) => <option key={w}>{w}</option>)}</select>
          </Row>
          <Row label="Align">
            <select className="field" value={layer.align} onChange={(e) => u({ align: e.target.value } as Partial<Layer>)}><option>left</option><option>center</option><option>right</option></select>
          </Row>
          <Row label="Fill"><input type="color" value={layer.fill} onChange={(e) => u({ fill: e.target.value } as Partial<Layer>)} /></Row>
          <Row label="Outline"><input type="color" value={layer.stroke || "#000000"} onChange={(e) => u({ stroke: e.target.value } as Partial<Layer>)} /><input type="number" className="field" value={layer.strokeWidth} onChange={(e) => u({ strokeWidth: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Glow"><input type="color" value={layer.glow || "#000000"} onChange={(e) => u({ glow: e.target.value } as Partial<Layer>)} /><input type="number" className="field" value={layer.glowBlur} onChange={(e) => u({ glowBlur: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Typewriter"><input type="checkbox" checked={layer.typewriter} onChange={(e) => u({ typewriter: e.target.checked } as Partial<Layer>)} /></Row>
          <Row label="Count to"><input type="number" className="field" value={layer.countTo} onChange={(e) => u({ countTo: Number(e.target.value) } as Partial<Layer>)} /></Row>
          {layer.countTo > 0 && <p className="text-[10px] text-zinc-600">Use “#” in the text where the number should appear.</p>}
        </Group>
      )}

      {layer.type === "shape" && (
        <Group title="Shape">
          <Row label="Fill"><input type="color" value={layer.fill || "#000000"} onChange={(e) => u({ fill: e.target.value } as Partial<Layer>)} /></Row>
          <Row label="Stroke"><input type="color" value={layer.stroke || "#000000"} onChange={(e) => u({ stroke: e.target.value } as Partial<Layer>)} /><input type="number" className="field" value={layer.strokeWidth} onChange={(e) => u({ strokeWidth: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Radius"><input type="number" className="field" value={layer.radius} onChange={(e) => u({ radius: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Glass"><input type="checkbox" checked={layer.glass} onChange={(e) => u({ glass: e.target.checked } as Partial<Layer>)} /></Row>
        </Group>
      )}

      {layer.type === "particles" && (
        <Group title="Particles">
          <Row label="Preset"><select className="field" value={layer.preset} onChange={(e) => u({ preset: e.target.value } as Partial<Layer>)}>{["sparks", "confetti", "embers", "snow", "bubbles", "pixels"].map((p) => <option key={p}>{p}</option>)}</select></Row>
          <Row label="Colors"><input type="color" value={layer.color} onChange={(e) => u({ color: e.target.value } as Partial<Layer>)} /><input type="color" value={layer.color2} onChange={(e) => u({ color2: e.target.value } as Partial<Layer>)} /></Row>
          <Row label="Count"><input type="number" className="field" value={layer.count} onChange={(e) => u({ count: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Size"><input type="number" className="field" value={layer.size} onChange={(e) => u({ size: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Speed"><input type="number" className="field" value={layer.speed} onChange={(e) => u({ speed: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Gravity"><input type="number" className="field" value={layer.gravity} onChange={(e) => u({ gravity: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Seed"><input type="number" className="field" value={layer.seed} onChange={(e) => u({ seed: Number(e.target.value) } as Partial<Layer>)} /></Row>
          <Row label="Burst"><input type="checkbox" checked={layer.burst} onChange={(e) => u({ burst: e.target.checked } as Partial<Layer>)} /></Row>
        </Group>
      )}

      {layer.type === "item" && (
        <Group title="Item icon">
          <Row label="Sprite"><select className="field" value={layer.sprite} onChange={(e) => u({ sprite: e.target.value } as Partial<Layer>)}>{SPRITE_NAMES.map((n) => <option key={n}>{n}</option>)}</select></Row>
          <Row label="Glow"><input type="color" value={layer.glow || "#000000"} onChange={(e) => u({ glow: e.target.value } as Partial<Layer>)} /></Row>
          <Row label="Spin rev/s"><input type="number" step={0.05} className="field" value={layer.spin} onChange={(e) => u({ spin: Number(e.target.value) } as Partial<Layer>)} /></Row>
        </Group>
      )}

      {layer.type === "skin" && <SkinInspector layer={layer} u={u} />}
      {void L}
    </>
  );
}

function SkinInspector({ layer, u }: { layer: SkinLayer; u: (p: Partial<Layer>) => void }) {
  const [err, setErr] = useState("");
  const set = (p: Partial<SkinLayer>) => u(p as Partial<Layer>);
  const num = (k: "yaw" | "pitch" | "spin" | "sway", step = 1) => (
    <input type="number" step={step} className="field" value={layer[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} />
  );
  return (
    <Group title="Minecraft character">
      <Row label="Part"><select className="field" value={layer.part} onChange={(e) => set({ part: e.target.value as SkinLayer["part"] })}><option value="full">Full body</option><option value="head">Head</option></select></Row>
      <Row label="View"><select className="field" value={layer.view} onChange={(e) => set({ view: e.target.value as SkinLayer["view"] })}><option value="front">Front</option><option value="side">Side</option><option value="iso">Isometric</option><option value="3d">3D</option></select></Row>
      <Row label="Yaw">{num("yaw")}</Row>
      <Row label="Pitch">{num("pitch")}</Row>
      <Row label="Spin rev/s">{num("spin", 0.05)}</Row>
      <Row label="Sway °">{num("sway")}</Row>
      <Row label="Pose"><select className="field" value={layer.pose} onChange={(e) => set({ pose: e.target.value as SkinLayer["pose"] })}>{["none", "idle", "walk", "wave"].map((p) => <option key={p}>{p}</option>)}</select></Row>
      <Row label="Lighting"><input type="checkbox" checked={layer.light} onChange={(e) => set({ light: e.target.checked })} /></Row>
      <Row label="Shadow"><input type="checkbox" checked={layer.shadow} onChange={(e) => set({ shadow: e.target.checked })} /></Row>
      <Row label="Rim light"><input type="color" value={layer.rim || "#9fd8ff"} onChange={(e) => set({ rim: e.target.value })} /><label className="flex items-center gap-1 text-[11px] text-zinc-500"><input type="checkbox" checked={!!layer.rim} onChange={(e) => set({ rim: e.target.checked ? "#9fd8ff" : "" })} />on</label></Row>
      <Row label="Skin layers"><input type="checkbox" checked={layer.overlay} onChange={(e) => set({ overlay: e.target.checked })} /><span className="text-[10px] text-zinc-600">hat · jacket · sleeves · pants</span></Row>
      <Row label="Skin">
        {layer.src ? (
          <button className="text-[11px] text-brand2 hover:underline" onClick={() => set({ src: "" })}>Custom — use project skin</button>
        ) : <span className="text-[11px] text-zinc-500">Project skin</span>}
      </Row>
      <Row label="Override">
        <input type="file" accept="image/png" className="text-[11px]" onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = "";
          if (!f) return;
          try { const spec = await parseSkinFile(f); setErr(""); set({ src: spec.url, model: spec.model }); }
          catch (x) { setErr(x instanceof SkinError ? x.message : "Could not load skin"); }
        }} />
      </Row>
      {err && <p className="text-[11px] text-red-300">{err}</p>}
    </Group>
  );
}
