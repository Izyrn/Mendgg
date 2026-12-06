import { useEffect, useState } from "react";
import { LoadedSkin, loadSkin, peekSkin } from "../../lib/mcskin";
import type { SkinSpec } from "../../lib/types";

/** Decode a skin spec once and share it; returns null until ready. Synchronous when already cached. */
export function useLoadedSkin(spec: SkinSpec): LoadedSkin | null {
  const [, force] = useState(0);
  const cur = peekSkin(spec);
  useEffect(() => {
    if (cur || !spec.url) return;
    let on = true;
    loadSkin(spec).then(() => on && force((n) => n + 1)).catch(() => undefined);
    return () => { on = false; };
  }, [spec.url, spec.model, spec.head, cur]); // eslint-disable-line react-hooks/exhaustive-deps
  return cur;
}
