"use client";
import { useEffect } from "react";
import { SiteSkinPanel } from "@/components/skin/SiteSkinPanel";
import { SkinStill, SkinViewer } from "@/components/skin/SkinViewer";
import { Navbar } from "@/components/ui/Navbar";
import { useSkin } from "@/lib/skinStore";

const STILLS = [
  { label: "Front", view: "front" as const },
  { label: "Side", view: "side" as const },
  { label: "Isometric", view: "iso" as const },
  { label: "3D", view: "3d" as const },
];

export default function SkinLab() {
  const { skin, hydrate } = useSkin();
  useEffect(hydrate, [hydrate]);
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 py-10">
        <h1 className="text-3xl font-black">Skin Lab</h1>
        <p className="mt-1 max-w-2xl text-zinc-400">
          Upload a Minecraft skin (64×64, 64×32 or HD) or a head PNG. Steve / Alex arms are detected automatically and the skin is
          used by every character template. Drag the model to rotate it, and download transparent PNG renders.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[360px_1fr]">
          <div className="glass h-fit rounded-2xl p-4"><SiteSkinPanel /></div>
          <div className="glass flex justify-center rounded-2xl p-5">
            <SkinViewer spec={skin} width={420} />
          </div>
        </div>

        <h2 className="mt-12 text-xl font-bold">Full skin renders</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {STILLS.map((s) => (
            <div key={s.label} className="glass rounded-2xl p-3 text-center">
              <div className="checker mx-auto overflow-hidden rounded-xl">
                <SkinStill spec={skin} width={220} height={260} opts={{ part: "full", view: s.view, yaw: -28, pitch: 10, light: true, shadow: true, rim: "#9fd8ff" }} />
              </div>
              <div className="mt-2 text-xs text-zinc-400">{s.label}</div>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-bold">Head renders</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {STILLS.map((s) => (
            <div key={s.label} className="glass rounded-2xl p-3 text-center">
              <div className="checker mx-auto overflow-hidden rounded-xl">
                <SkinStill spec={skin} width={220} height={200} opts={{ part: "head", view: s.view, yaw: -28, pitch: 10, light: true, shadow: false, rim: "#9fd8ff" }} />
              </div>
              <div className="mt-2 text-xs text-zinc-400">{s.label}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
