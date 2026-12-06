import { Suspense } from "react";
import { StudioApp } from "@/components/studio/StudioApp";

export const metadata = { title: "Studio — Mend.gg" };

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="grid h-screen place-items-center text-zinc-500">Loading studio…</div>}>
      <StudioApp />
    </Suspense>
  );
}
