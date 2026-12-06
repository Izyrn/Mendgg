"use client";
import { Search } from "lucide-react";
import clsx from "clsx";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteSkinPanel } from "@/components/skin/SiteSkinPanel";
import { Navbar } from "@/components/ui/Navbar";
import { TemplateCard } from "@/components/ui/TemplateCard";
import { CATEGORIES, TEMPLATES } from "@/lib/templates/catalog";

function Library() {
  const params = useSearchParams();
  const [cat, setCat] = useState<string>(params.get("category") ?? "All");
  const [q, setQ] = useState("");
  const [pro, setPro] = useState(false);

  const list = useMemo(
    () => TEMPLATES.filter((t) => (cat === "All" || t.category === cat) && (!pro || t.premium) && t.name.toLowerCase().includes(q.toLowerCase())),
    [cat, q, pro],
  );

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <h1 className="text-3xl font-black">Templates</h1>
      <p className="mt-1 text-zinc-400">{TEMPLATES.length} editable animation templates. Hover to preview, click to open in Studio.</p>

      <div className="glass mt-6 grid gap-4 rounded-2xl p-4 md:grid-cols-[380px_1fr] md:items-center">
        <SiteSkinPanel compact />
        <div className="text-sm text-zinc-400">
          <div className="font-semibold text-white">Preview every template with your own skin</div>
          Upload your Minecraft skin (or a head) and all character, boss, POV and thumbnail templates below re-render live with it.
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="glass flex items-center gap-2 rounded-xl px-3 py-2">
          <Search size={15} className="text-zinc-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates…" className="w-56 bg-transparent text-sm outline-none" />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-400">
          <input type="checkbox" checked={pro} onChange={(e) => setPro(e.target.checked)} /> Pro only
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCat(c)}
            className={clsx("rounded-full px-4 py-1.5 text-sm transition", cat === c ? "btn-primary font-semibold" : "glass text-zinc-300 hover:bg-white/10")}>
            {c}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((t, i) => <TemplateCard key={t.id} t={t} index={i} width={290} />)}
      </div>
      {!list.length && <p className="py-20 text-center text-zinc-500">No templates match your filters.</p>}
    </main>
  );
}

export default function TemplatesPage() {
  return (
    <div className="bg-aurora min-h-screen">
      <Navbar />
      <Suspense><Library /></Suspense>
    </div>
  );
}
