"use client";

import { useEffect, useState } from "react";
import { COINS } from "@/lib/coins";
import type { Ticker } from "@/lib/binance";
import { formatPrice } from "@/lib/format";

const POPULAR_SYMBOLS = COINS.filter((c) => c.category === "popular").map((c) => c.symbol);
const REFRESH_MS = 20_000;

export function TickerTape() {
  const [tickers, setTickers] = useState<Ticker[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/tickers");
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setTickers(data.tickers);
      } catch {
        // the tape is decorative; stay quiet if prices can't load
      }
    }
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const items = POPULAR_SYMBOLS.map((symbol) => tickers.find((t) => t.symbol === symbol)).filter(
    (t): t is Ticker => t != null
  );
  if (items.length === 0) return <div className="h-8 border-b border-zinc-900 bg-zinc-950" aria-hidden="true" />;

  const renderItem = (t: Ticker, suffix: string) => {
    const up = t.priceChangePercent >= 0;
    return (
      <span key={`${t.symbol}-${suffix}`} className="inline-flex items-center gap-1.5 px-4 text-xs">
        <span className="font-semibold text-zinc-200">{t.symbol}</span>
        <span className="text-zinc-400">${formatPrice(t.lastPrice)}</span>
        <span className={up ? "text-emerald-500" : "text-red-500"}>
          {up ? "▲" : "▼"} {Math.abs(t.priceChangePercent).toFixed(2)}%
        </span>
      </span>
    );
  };

  return (
    <div
      className="h-8 border-b border-zinc-900 bg-zinc-950 overflow-hidden flex items-center"
      aria-label="Live prices"
    >
      <div className="novax-marquee flex whitespace-nowrap">
        <div className="flex shrink-0">{items.map((t) => renderItem(t, "a"))}</div>
        <div className="flex shrink-0" aria-hidden="true">
          {items.map((t) => renderItem(t, "b"))}
        </div>
      </div>
    </div>
  );
}
