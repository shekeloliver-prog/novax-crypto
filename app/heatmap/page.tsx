"use client";

import { useEffect, useMemo, useState } from "react";
import { COINS } from "@/lib/coins";
import type { Ticker } from "@/lib/binance";
import { formatPrice } from "@/lib/format";

type Filter = "all" | "popular" | "more";
type Sort = "default" | "gainers" | "losers";

const CATEGORY_BY_SYMBOL = new Map(COINS.map((c) => [c.symbol, c.category]));
const NAME_BY_SYMBOL = new Map(COINS.map((c) => [c.symbol, c.name]));

function tileStyle(pct: number): React.CSSProperties {
  const strength = Math.min(Math.abs(pct) / 10, 1);
  const alpha = 0.12 + strength * 0.68;
  return {
    backgroundColor: pct >= 0 ? `rgba(16, 185, 129, ${alpha})` : `rgba(239, 68, 68, ${alpha})`,
  };
}

export default function HeatmapPage() {
  const [tickers, setTickers] = useState<Ticker[]>([]);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("default");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/tickers");
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) {
          setTickers(data.tickers);
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }
    load();
    const id = setInterval(load, 15_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const stats = useMemo(() => {
    if (tickers.length === 0) return null;
    const up = tickers.filter((t) => t.priceChangePercent >= 0).length;
    const avg = tickers.reduce((s, t) => s + t.priceChangePercent, 0) / tickers.length;
    const sorted = [...tickers].sort((a, b) => b.priceChangePercent - a.priceChangePercent);
    return { up, down: tickers.length - up, avg, best: sorted[0], worst: sorted[sorted.length - 1] };
  }, [tickers]);

  const visible = useMemo(() => {
    const list = tickers.filter((t) => filter === "all" || CATEGORY_BY_SYMBOL.get(t.symbol) === filter);
    if (sort === "gainers") return [...list].sort((a, b) => b.priceChangePercent - a.priceChangePercent);
    if (sort === "losers") return [...list].sort((a, b) => a.priceChangePercent - b.priceChangePercent);
    return list;
  }, [tickers, filter, sort]);

  const pill = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer border ${
      active ? "bg-zinc-100 text-black border-zinc-100" : "border-zinc-800 text-zinc-400 hover:bg-zinc-900"
    }`;

  return (
    <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1400px] w-full mx-auto flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 mb-1">Market Heatmap</h1>
        <p className="text-sm text-zinc-500">
          Every tracked coin at a glance. Greener means up in the last 24 hours, redder means down.
        </p>
      </div>

      {error && tickers.length === 0 && (
        <div className="text-xs text-amber-500 border border-amber-500/30 bg-amber-500/10 rounded-lg px-3 py-2">
          Live data is temporarily unavailable.
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="border border-zinc-800 rounded-lg p-3">
            <div className="text-xs text-zinc-500">Market breadth</div>
            <div className="text-sm font-semibold mt-1">
              <span className="text-emerald-500">{stats.up} up</span>
              <span className="text-zinc-600"> · </span>
              <span className="text-red-500">{stats.down} down</span>
            </div>
          </div>
          <div className="border border-zinc-800 rounded-lg p-3">
            <div className="text-xs text-zinc-500">Average 24h change</div>
            <div className={`text-sm font-semibold mt-1 ${stats.avg >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {stats.avg >= 0 ? "+" : ""}
              {stats.avg.toFixed(2)}%
            </div>
          </div>
          <div className="border border-zinc-800 rounded-lg p-3">
            <div className="text-xs text-zinc-500">Top gainer</div>
            <div className="text-sm font-semibold mt-1 text-emerald-500">
              {stats.best.symbol} +{stats.best.priceChangePercent.toFixed(2)}%
            </div>
          </div>
          <div className="border border-zinc-800 rounded-lg p-3">
            <div className="text-xs text-zinc-500">Top loser</div>
            <div className="text-sm font-semibold mt-1 text-red-500">
              {stats.worst.symbol} {stats.worst.priceChangePercent.toFixed(2)}%
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button className={pill(filter === "all")} onClick={() => setFilter("all")}>
          All coins
        </button>
        <button className={pill(filter === "popular")} onClick={() => setFilter("popular")}>
          Popular
        </button>
        <button className={pill(filter === "more")} onClick={() => setFilter("more")}>
          More coins
        </button>
        <span className="mx-1 text-zinc-700">|</span>
        <button className={pill(sort === "default")} onClick={() => setSort("default")}>
          Default order
        </button>
        <button className={pill(sort === "gainers")} onClick={() => setSort("gainers")}>
          Top gainers
        </button>
        <button className={pill(sort === "losers")} onClick={() => setSort("losers")}>
          Top losers
        </button>
      </div>

      {tickers.length === 0 && !error ? (
        <p className="text-sm text-zinc-500">Loading the market…</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-1.5">
          {visible.map((t) => {
            const up = t.priceChangePercent >= 0;
            return (
              <div
                key={t.symbol}
                title={`${NAME_BY_SYMBOL.get(t.symbol) ?? t.symbol}: $${formatPrice(t.lastPrice)}`}
                style={tileStyle(t.priceChangePercent)}
                className="rounded-md p-2.5 flex flex-col gap-0.5 border border-black/20"
              >
                <span className="text-sm font-bold text-white">{t.symbol}</span>
                <span className="text-[11px] text-white/80">${formatPrice(t.lastPrice)}</span>
                <span className="text-xs font-semibold text-white">
                  {up ? "+" : ""}
                  {t.priceChangePercent.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-zinc-600">Live prices via Binance, refreshed every 15 seconds. Not financial advice.</p>
    </main>
  );
}
