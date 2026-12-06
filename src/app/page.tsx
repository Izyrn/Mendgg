"use client";
import { motion } from "framer-motion";
import { ArrowRight, Film, Layers, Sparkles, Wand2, Zap, Image as ImageIcon } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SiteSkinPanel } from "@/components/skin/SiteSkinPanel";
import { ScenePreview } from "@/components/stage/ScenePreview";
import { Navbar } from "@/components/ui/Navbar";
import { TemplateCard } from "@/components/ui/TemplateCard";
import { buildTemplateScene, CATEGORIES, getTemplate, TEMPLATES } from "@/lib/templates/catalog";

const FEATURES = [
  { icon: Layers, title: "Real timeline", text: "Layer clips, drag to retime, keyframe every property with easing curves." },
  { icon: Wand2, title: "Template library", text: `${TEMPLATES.length}+ animation templates across ${CATEGORIES.length} categories, fully editable.` },
  { icon: ImageIcon, title: "Skins & item icons", text: "Drop in any Minecraft skin, pixel item icons, fonts, particles and backgrounds." },
  { icon: Film, title: "Pro exports", text: "MP4, WebM and transparent ProRes MOV up to 4K at 60 FPS via Remotion + FFmpeg." },
  { icon: Zap, title: "Live preview", text: "Canvas editor with instant playback — what you see is what Remotion renders." },
  { icon: Sparkles, title: "Deterministic FX", text: "Particles and physics shards are pure functions of time, so scrubbing is exact." },
];

export default function Home() {
  const hero = useMemo(() => buildTemplateScene(getTemplate("character-introduction")!), []);
  const featured = TEMPLATES.filter((_, i) => i % 7 === 0).slice(0, 8);
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5">
        <section className="grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /> Motion graphics for Minecraft &amp; gaming creators
            </span>
            <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight md:text-6xl">
              Edit motion graphics <span className="grad-text">in your browser.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-zinc-400">
              Pick a template, swap the skin, item and text, tweak keyframes on a real timeline — then export 4K, 60 FPS video with transparency.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/studio" className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold">Start creating <ArrowRight size={16} /></Link>
              <Link href="/templates" className="glass rounded-xl px-6 py-3 font-semibold hover:bg-white/10">Browse templates</Link>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}
            className="glass overflow-hidden rounded-3xl p-2 shadow-2xl shadow-brand/20">
            <ScenePreview scene={hero} width={620} play="always" className="mx-auto max-w-full overflow-hidden rounded-2xl" />
          </motion.div>
        </section>

        <section className="glass grid items-center gap-5 rounded-2xl p-5 md:grid-cols-[380px_1fr]">
          <SiteSkinPanel compact />
          <div>
            <h2 className="text-xl font-bold">Try it with your own skin</h2>
            <p className="mt-1 text-sm text-zinc-400">Drop your Minecraft skin PNG — every character template on the site re-renders with your skin in 3D, instantly.</p>
          </div>
        </section>

        <section className="py-8">
          <h2 className="text-2xl font-bold">Browse by category</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link key={c} href={`/templates?category=${encodeURIComponent(c)}`} className="glass rounded-full px-4 py-2 text-sm text-zinc-300 transition hover:bg-brand/30 hover:text-white">
                {c} <span className="text-zinc-500">{TEMPLATES.filter((t) => t.category === c).length}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="py-10">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl font-bold">Featured templates</h2>
            <Link href="/templates" className="text-sm text-brand2 hover:underline">View all →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((t, i) => <TemplateCard key={t.id} t={t} index={i} width={290} />)}
          </div>
        </section>

        <section className="grid gap-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="glass rounded-2xl p-6">
              <f.icon className="text-brand2" size={22} />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-zinc-400">{f.text}</p>
            </motion.div>
          ))}
        </section>

        <footer className="border-t border-line py-8 text-center text-xs text-zinc-500">
          Mend.gg · Not affiliated with Mojang, Microsoft or Roblox. Minecraft is a trademark of Mojang AB.
        </footer>
      </main>
    </div>
  );
}
