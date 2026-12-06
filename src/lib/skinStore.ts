"use client";
import { useEffect } from "react";
import { create } from "zustand";
import { defaultSkinSpec } from "./mcskin";
import type { SkinSpec } from "./types";

const KEY = "mendgg.skin.v2";

interface SkinState {
  /** the visitor's uploaded skin; null until they upload one */
  skin: SkinSpec | null;
  hydrated: boolean;
  /** last persistence problem (e.g. storage quota) */
  warning: string;
  hydrate: () => void;
  set: (s: SkinSpec | null) => void;
}

export const useSkin = create<SkinState>((set, get) => ({
  skin: null,
  hydrated: false,
  warning: "",
  hydrate: () => {
    if (get().hydrated) return;
    let skin: SkinSpec | null = null;
    try { skin = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { /* corrupt entry */ }
    set({ skin, hydrated: true });
  },
  // every preview subscribes to this store → uploading a skin updates all cards instantly
  set: (skin) => {
    let warning = "";
    try {
      if (skin) localStorage.setItem(KEY, JSON.stringify(skin)); else localStorage.removeItem(KEY);
    } catch {
      warning = "Browser storage is full — your skin works this session but won't be remembered.";
    }
    set({ skin, warning });
  },
}));

/** The skin every preview should use: the visitor's, falling back to the built-in sample. */
export function useSiteSkin(): SkinSpec {
  const skin = useSkin((s) => s.skin);
  const hydrate = useSkin((s) => s.hydrate);
  useEffect(hydrate, [hydrate]); // load the saved skin on any page that shows previews
  return skin ?? defaultSkinSpec();
}
