"use client";
import { useEffect } from "react";
import { useSkin } from "@/lib/skinStore";
import { SkinUploader } from "./SkinUploader";

/** Skin uploader bound to the site-wide store: every template preview updates the moment this changes. */
export function SiteSkinPanel({ compact }: { compact?: boolean }) {
  const { skin, set, hydrate, warning } = useSkin();
  useEffect(hydrate, [hydrate]);
  return (
    <>
      <SkinUploader value={skin} onChange={set} compact={compact} />
      {warning && <p className="mt-2 text-[11px] text-amber-300/80">{warning}</p>}
    </>
  );
}
