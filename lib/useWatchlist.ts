"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "novax_watchlist";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

function parse(raw: string): string[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

// Favorite coins, saved in this browser only.
export function useWatchlist() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const watchlist = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback((symbol: string) => {
    const current = parse(getSnapshot());
    const next = current.includes(symbol) ? current.filter((s) => s !== symbol) : [...current, symbol];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable (private mode); the star just won't stick
    }
    listeners.forEach((l) => l());
  }, []);

  return { watchlist, toggle };
}
