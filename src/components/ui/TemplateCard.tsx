"use client";
import { motion } from "framer-motion";
import { Crown, Play } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { buildTemplateScene, TemplateMeta } from "@/lib/templates/catalog";
import { ScenePreview } from "../stage/ScenePreview";

export function TemplateCard({ t, width = 300, index = 0 }: { t: TemplateMeta; width?: number; index?: number }) {
  const scene = useMemo(() => buildTemplateScene(t), [t]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: (index % 6) * 0.04 }} whileHover={{ y: -4 }}
      className="group glass overflow-hidden rounded-2xl"
    >
      <Link href={`/studio?template=${t.id}`} className="block">
        <div className="relative">
          <ScenePreview scene={scene} width={width} play="hover" className="mx-auto" />
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:opacity-0">
            <Play />
          </div>
          {t.premium && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur">
              <Crown size={10} /> PRO
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 p-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{t.name}</div>
            <div className="text-xs text-zinc-500">{t.category} · {t.dur}s</div>
          </div>
          <span className="shrink-0 rounded-md bg-white/8 px-2 py-1 text-[11px] font-medium text-zinc-300 transition group-hover:bg-brand group-hover:text-white">Use</span>
        </div>
      </Link>
    </motion.div>
  );
}
