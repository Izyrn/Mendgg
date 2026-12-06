"use client";
import clsx from "clsx";
import { Loader2, Trash2, Upload, User } from "lucide-react";
import { useRef, useState } from "react";
import { loadImage, parseHeadFile, parseSkinFile, readAsDataURL, SkinError } from "@/lib/mcskin";
import type { SkinModel, SkinSpec } from "@/lib/types";
import { SkinViewer } from "./SkinViewer";

interface Props {
  /** current skin (null = built-in default) */
  value: SkinSpec | null;
  onChange: (s: SkinSpec | null) => void;
  /** smaller layout for side panels */
  compact?: boolean;
}

/**
 * Drop a skin PNG (64x64 / 64x32 / HD) or a head PNG anywhere on the zone.
 * The skin is validated, normalised, Steve/Alex-detected and shown instantly — no refresh needed.
 */
export function SkinUploader({ value, onChange, compact }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const skinIn = useRef<HTMLInputElement>(null);
  const headIn = useRef<HTMLInputElement>(null);

  const isSkinSize = (w: number, h: number) => w >= 64 && w % 64 === 0 && (h === w || h === w / 2);

  const handle = async (file: File | undefined, forceHead = false) => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      if (file.type && file.type !== "image/png") throw new SkinError("Please use a PNG file.");
      const img = await loadImage(await readAsDataURL(file));
      if (!forceHead && isSkinSize(img.naturalWidth, img.naturalHeight)) {
        const spec = await parseSkinFile(file, "auto");
        onChange({ ...spec, head: value?.head }); // keep a custom head if the user had one
      } else if (forceHead || (img.naturalWidth === img.naturalHeight && img.naturalWidth < 64)) {
        const head = await parseHeadFile(file);
        const base = value ?? (await import("@/lib/mcskin")).defaultSkinSpec();
        onChange({ ...base, head });
      } else {
        await parseSkinFile(file); // throws a precise size error
      }
    } catch (e) {
      setError(e instanceof SkinError ? e.message : "Could not load that file.");
    } finally { setBusy(false); }
  };

  const setModel = (m: SkinModel) => value && onChange({ ...value, model: m });

  return (
    <div className={clsx("space-y-3", compact ? "text-xs" : "text-sm")}>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files[0]); }}
        className={clsx("rounded-2xl border border-dashed p-3 transition", over ? "border-brand2 bg-brand/15" : "border-white/15 bg-white/[0.03]")}
      >
        <div className="flex items-center gap-3">
          <SkinViewer spec={value} width={compact ? 96 : 120} controls={false} initialPart="head" initialView="iso" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-semibold"><User size={14} className="text-brand2" />{value ? value.name || "Your skin" : "No skin uploaded"}</div>
            <p className="mt-0.5 text-zinc-500">{value ? "Used by every character template." : "Using the built-in sample. Drop your skin PNG here."}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button onClick={() => skinIn.current?.click()} className="btn-primary flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold">
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Skin
              </button>
              <button onClick={() => headIn.current?.click()} className="flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1.5 hover:bg-white/12"><Upload size={13} /> Head</button>
              {value && <button onClick={() => onChange(null)} title="Remove skin" className="rounded-lg bg-white/8 p-1.5 hover:bg-red-500/30"><Trash2 size={13} /></button>}
            </div>
          </div>
        </div>
        <input ref={skinIn} type="file" accept="image/png" hidden onChange={(e) => { handle(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={headIn} type="file" accept="image/png" hidden onChange={(e) => { handle(e.target.files?.[0], true); e.target.value = ""; }} />
      </div>

      {value && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-500">Arms</span>
          <div className="inline-flex rounded-lg bg-white/5 p-0.5">
            {(["steve", "alex"] as const).map((m) => (
              <button key={m} onClick={() => setModel(m)} className={clsx("rounded-md px-2.5 py-1 capitalize", value.model === m ? "btn-primary font-semibold" : "text-zinc-400")}>{m === "steve" ? "Steve" : "Alex (slim)"}</button>
            ))}
          </div>
          <span className="text-[10px] text-zinc-600">auto-detected: {value.model}</span>
          {value.head && <button onClick={() => onChange({ ...value, head: undefined })} className="text-[11px] text-brand2 hover:underline">Use head from skin</button>}
        </div>
      )}
      {error && <p className="rounded-lg bg-red-500/10 p-2.5 text-red-300">{error}</p>}
    </div>
  );
}
