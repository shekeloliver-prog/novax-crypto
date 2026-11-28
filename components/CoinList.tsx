"use client";

import { useState } from "react";
import { COINS } from "@/lib/coins";
import type { Ticker } from "@/lib/binance";
import { formatPrice } from "@/lib/format";
import { useWatchlist } from "@/lib/useWatchlist";

type CoinListProps = {
  selected: string;
  onSelect: (symbol: string) => void;
  tickers: Ticker[];
};

const POPULAR = COINS.filter((c) => c.category === "popular");
const MORE = COINS.filter((c) => c.category === "more");

function CoinRow({
  coin,
  ticker,
  isSelected,
  isStarred,
  onSelect,
  onToggleStar,
}: {
  coin: (typeof COINS)[number];
  ticker: Ticker | undefined;
  isSelected: boolean;
  isStarred: boolean;
  onSelect: (symbol: string) => void;
  onToggleStar: (symbol: string) => void;
}) {
  const isUp = (ticker?.priceChangePercent ?? 0) >= 0;
  return (
    <div
      className={`flex items-stretch border-b border-zinc-900 transition-colors ${
        isSelected ? "bg-zinc-800/70" : "hover:bg-zinc-900"
      }`}
    >
      <button
        type="button"
        onClick={() => onToggleStar(coin.symbol)}
        aria-label={isStarred ? `Remove ${coin.name} from watchlist` : `Add ${coin.name} to watchlist`}
        aria-pressed={isStarred}
        className={`pl-3 pr-1 text-base cursor-pointer ${isStarred ? "text-amber-400" : "text-zinc-700 hover:text-zinc-400"}`}
      >
        {isStarred ? "★" : "☆"}
      </button>
      <button
        type="button"
        onClick={() => onSelect(coin.symbol)}
        className="flex-1 flex items-center justify-between pl-2 pr-4 py-2.5 text-left cursor-pointer"
      >
        <div className="flex flex-col">
          <span className="text-sm font-medium text-zinc-100">{coin.symbol}</span>
          <span className="text-xs text-zinc-500">{coin.name}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-sm text-zinc-100">{ticker ? `$${formatPrice(ticker.lastPrice)}` : "···"}</span>
          {ticker && (
            <span className={`text-xs font-medium ${isUp ? "text-emerald-500" : "text-red-500"}`}>
              {isUp ? "+" : ""}
              {ticker.priceChangePercent.toFixed(2)}%
            </span>
          )}
        </div>
      </button>
    </div>
  );
}

export function CoinList({ selected, onSelect, tickers }: CoinListProps) {
  const [showMore, setShowMore] = useState(false);
  const { watchlist, toggle } = useWatchlist();
  const selectedIsMore = MORE.some((c) => c.symbol === selected);
  const starred = COINS.filter((c) => watchlist.includes(c.symbol));

  function renderRow(coin: (typeof COINS)[number], keyPrefix: string) {
    return (
      <CoinRow
        key={`${keyPrefix}-${coin.symbol}`}
        coin={coin}
        ticker={tickers.find((t) => t.symbol === coin.symbol)}
        isSelected={coin.symbol === selected}
        isStarred={watchlist.includes(coin.symbol)}
        onSelect={onSelect}
        onToggleStar={toggle}
      />
    );
  }

  return (
    <div className="flex flex-col border border-zinc-800 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-800 text-sm font-medium text-zinc-300">
        Markets <span className="text-xs font-normal text-zinc-500">· live</span>
      </div>
      <div className="overflow-y-auto max-h-[420px]">
        {starred.length > 0 && (
          <>
            <div className="px-4 pt-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-amber-500/80">
              ★ Watchlist
            </div>
            {starred.map((coin) => renderRow(coin, "star"))}
          </>
        )}

        <div className="px-4 pt-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
          Popular
        </div>
        {POPULAR.map((coin) => renderRow(coin, "pop"))}

        <button
          onClick={() => setShowMore((s) => !s)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-left border-b border-t border-zinc-900 bg-zinc-950/50 hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            More Coins <span className="text-zinc-600">({MORE.length})</span>
          </span>
          <span className="text-xs text-zinc-500">{showMore || selectedIsMore ? "Hide ▲" : "Show ▼"}</span>
        </button>

        {(showMore || selectedIsMore) && MORE.map((coin) => renderRow(coin, "more"))}
      </div>
    </div>
  );
}
