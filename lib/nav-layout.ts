"use client";

import { useEffect, useState } from "react";

export type NavLayoutMode = "sidebar" | "navbar";

const STORAGE_KEY = "samajam-nav-layout";
const EVENT_NAME = "samajam-nav-layout-change";

export function getNavLayout(): NavLayoutMode {
  if (typeof window === "undefined") return "sidebar";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === "navbar" ? "navbar" : "sidebar";
}

export function setNavLayout(mode: NavLayoutMode): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, mode);
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function useNavLayout(): [NavLayoutMode, (mode: NavLayoutMode) => void] {
  const [mode, setMode] = useState<NavLayoutMode>(() => getNavLayout());

  useEffect(() => {
    const sync = () => setMode(getNavLayout());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return [mode, setNavLayout];
}
