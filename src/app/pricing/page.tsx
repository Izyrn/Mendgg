"use client";
import { Check } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Navbar } from "@/components/ui/Navbar";

const PLANS = [
  { name: "Free", monthly: 0, desc: "Try the studio", features: ["Free templates", "1080p · 30 FPS", "MP4 & WebM export", "3 projects", "Watermark"], cta: "Start free" },
  { name: "Creator", monthly: 12, desc: "For weekly uploaders", features: ["All templates incl. Pro", "1080p · 60 FPS", "Transparent WebM + MOV", "Unlimited projects", "No watermark", "Custom fonts"], cta: "Go Creator", featured: true },
  { name: "Studio", monthly: 29, desc: "Teams & channels", features: ["Everything in Creator", "4K · 60 FPS", "Priority render queue", "Brand kits", "Shared workspaces", "Commercial licence"], cta: "Go Studio" },
];

const FAQ = [
  ["Can I export with a transparent background?", "Yes — Transparent MOV (ProRes 4444) and WebM (VP8/VP9 alpha) keep the alpha channel from scenes with a transparent background."],
  ["How are videos rendered?", "Exports render server-side with Remotion and FFmpeg so the output matches the editor frame for frame."],
  ["Is Minecraft content allowed?", "Yes. Skins and item icons you upload are yours; this is an unofficial tool and not affiliated with Mojang or Microsoft."],
];

export default function Pricing() {
  const [yearly, setYearly] = useState(true);
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-14">
        <div className="text-center">
          <h1 className="text-4xl font-black">Simple pricing</h1>
          <p className="mt-2 text-zinc-400">Start free. Upgrade when you need 60 FPS, 4K and transparency.</p>
          <div className="glass mx-auto mt-6 inline-flex rounded-full p-1 text-sm">
            {[["Monthly", false], ["Yearly −20%", true]].map(([l, y]) => (
              <button key={String(l)} onClick={() => setYearly(y as boolean)} className={clsx("rounded-full px-4 py-1.5", yearly === y ? "btn-primary font-semibold" : "text-zinc-400")}>{l as string}</button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={clsx("glass relative rounded-3xl p-7", p.featured && "ring-2 ring-brand shadow-2xl shadow-brand/20")}>
              {p.featured && <span className="btn-primary absolute -top-3 left-6 rounded-full px-3 py-0.5 text-xs font-bold">Most popular</span>}
              <h2 className="text-lg font-bold">{p.name}</h2>
              <p className="text-sm text-zinc-500">{p.desc}</p>
              <div className="mt-5 text-4xl font-black">${yearly ? Math.round(p.monthly * 0.8) : p.monthly}<span className="text-base font-medium text-zinc-500"> /mo</span></div>
              <ul className="mt-6 space-y-2.5 text-sm">
                {p.features.map((f) => <li key={f} className="flex gap-2 text-zinc-300"><Check size={16} className="mt-0.5 shrink-0 text-mint" />{f}</li>)}
              </ul>
              {/* TODO: wire to Stripe Checkout (see README) */}
              <Link href="/studio" className={clsx("mt-7 block rounded-xl py-2.5 text-center text-sm font-semibold", p.featured ? "btn-primary" : "glass hover:bg-white/10")}>{p.cta}</Link>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-16 max-w-2xl space-y-3">
          <h2 className="mb-4 text-center text-2xl font-bold">FAQ</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="glass rounded-xl p-4"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-sm text-zinc-400">{a}</p></details>
          ))}
        </div>
      </main>
    </div>
  );
}
