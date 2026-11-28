// Digest content sourced from free, no-key public sources:
// CoinGecko (market dominance + trending coins), alternative.me (Fear & Greed
// Index + history), Frankfurter (fiat exchange rates), public RSS feeds (news),
// QuickChart (chart images), our own Binance/Coinbase ticker feed (market
// snapshot, gainers/losers, altcoin momentum), and NovaX's own database
// (leaderboard + duels). Every optional section degrades to "missing" instead
// of failing the whole email.

import Parser from "rss-parser";
import { fetchAllTickers, type Ticker } from "./binance";
import { ensureSchema, getLeaderboardUsers, STARTING_CASH_BALANCE } from "./db";
import { ensureExtraSchema, getActiveDuelCount } from "./dbExtra";
import { pickQuiz, pickTip, pickWord, type GlossaryTerm } from "./newsletterContent";
import type { QuizQuestion } from "./quiz";

export { renderDigestEmailHtml, renderDigestEmailText, buildDigestSubject } from "./newsletterRender";

const rssParser = new Parser();
const NEWS_FEEDS = [
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" },
  { url: "https://cointelegraph.com/rss", source: "CoinTelegraph" },
];

export type DominanceEntry = { symbol: string; pct: number };
export type NewsEntry = { title: string; url: string; source: string; snippet: string; publishedAt: number };
export type FearGreedPoint = { value: number; classification: string };
export type FearGreed = FearGreedPoint & {
  yesterday: FearGreedPoint | null;
  lastWeek: FearGreedPoint | null;
  lastMonth: FearGreedPoint | null;
};
export type TrendingCoin = { name: string; symbol: string; changePct: number | null };
export type AltcoinMomentum = { pct: number; leading: "Bitcoin" | "Altcoins" };
export type Breadth = { up: number; down: number; avgChange: number };
export type FiatRates = { date: string; rates: { code: string; perUsd: number }[] };
export type ArenaData = {
  totalPlayers: number;
  activeDuels: number;
  top: { name: string; gainPct: number }[];
};

export type DigestData = {
  generatedAt: string;
  dominance: DominanceEntry[];
  totalMarketCapUsd: number;
  marketCapChange24h: number;
  news: NewsEntry[];
  chartImageUrl: string;
  moversChartImageUrl: string | null;
  fearGreed: FearGreed | null;
  trending: TrendingCoin[];
  snapshot: Ticker[];
  altcoinMomentum: AltcoinMomentum | null;
  breadth: Breadth | null;
  gainers: Ticker[];
  losers: Ticker[];
  fiat: FiatRates | null;
  arena: ArenaData | null;
  wordOfTheDay: GlossaryTerm;
  tipOfTheDay: string;
  quizOfTheDay: QuizQuestion;
};

export async function fetchDominance(): Promise<{
  dominance: DominanceEntry[];
  totalMarketCapUsd: number;
  marketCapChange24h: number;
}> {
  const res = await fetch("https://api.coingecko.com/api/v3/global", { cache: "no-store" });
  if (!res.ok) throw new Error("CoinGecko global API error " + res.status);
  const json = await res.json();
  const pctMap = json.data.market_cap_percentage as Record<string, number>;
  const dominance = Object.entries(pctMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([symbol, pct]) => ({ symbol: symbol.toUpperCase(), pct }));
  return {
    dominance,
    totalMarketCapUsd: json.data.total_market_cap.usd,
    marketCapChange24h: json.data.market_cap_change_percentage_24h_usd,
  };
}

export async function fetchFearGreed(): Promise<FearGreed> {
  // 31 entries, newest first: [0] today, [1] yesterday, [7] last week, [30] last month.
  const res = await fetch("https://api.alternative.me/fng/?limit=31", { cache: "no-store" });
  if (!res.ok) throw new Error("Fear & Greed API error " + res.status);
  const json = await res.json();
  const entries: { value: string; value_classification: string }[] = json.data ?? [];
  const point = (i: number): FearGreedPoint | null => {
    const e = entries[i];
    return e ? { value: Number(e.value), classification: e.value_classification } : null;
  };
  const now = point(0);
  if (!now) throw new Error("Fear & Greed API returned no data");
  return { ...now, yesterday: point(1), lastWeek: point(7), lastMonth: point(30) };
}

export async function fetchTrendingCoins(limit = 5): Promise<TrendingCoin[]> {
  const res = await fetch("https://api.coingecko.com/api/v3/search/trending", { cache: "no-store" });
  if (!res.ok) throw new Error("CoinGecko trending API error " + res.status);
  const json = await res.json();
  type TrendingApiCoin = {
    item: { name: string; symbol: string; data?: { price_change_percentage_24h?: { usd?: number } } };
  };
  return ((json.coins ?? []) as TrendingApiCoin[]).slice(0, limit).map(({ item }) => ({
    name: item.name,
    symbol: (item.symbol ?? "").toUpperCase(),
    changePct: item.data?.price_change_percentage_24h?.usd ?? null,
  }));
}

const FIAT_CODES = ["ILS", "EUR", "GBP", "JPY"];

export async function fetchFiatRates(): Promise<FiatRates> {
  const res = await fetch(`https://api.frankfurter.app/latest?from=USD&to=${FIAT_CODES.join(",")}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Frankfurter API error " + res.status);
  const json: { date: string; rates: Record<string, number> } = await res.json();
  const rates = FIAT_CODES.filter((c) => typeof json.rates?.[c] === "number").map((code) => ({
    code,
    perUsd: json.rates[code],
  }));
  if (rates.length === 0) throw new Error("Frankfurter API returned no rates");
  return { date: json.date, rates };
}

// Top paper traders and live duel count from NovaX's own database.
export async function fetchArena(snapshot: Ticker[]): Promise<ArenaData | null> {
  if (snapshot.length === 0) return null;
  const priceMap = new Map(snapshot.map((t) => [t.symbol, t.lastPrice]));

  await ensureSchema();
  const users = await getLeaderboardUsers();

  const ranked: { name: string; gainPct: number }[] = [];
  for (const u of users) {
    if (u.holdings.length === 0 && u.cashBalance === STARTING_CASH_BALANCE) continue; // hasn't played yet
    let total = u.cashBalance;
    let complete = true;
    for (const h of u.holdings) {
      const price = priceMap.get(h.symbol);
      if (price == null) {
        complete = false;
        break;
      }
      total += h.quantity * price;
    }
    if (!complete) continue;
    ranked.push({
      name: u.displayName ?? `Trader${u.id}`,
      gainPct: ((total - STARTING_CASH_BALANCE) / STARTING_CASH_BALANCE) * 100,
    });
  }
  ranked.sort((a, b) => b.gainPct - a.gainPct);

  let activeDuels = 0;
  try {
    await ensureExtraSchema();
    activeDuels = await getActiveDuelCount();
  } catch {
    // the duels table is optional for the email
  }

  return { totalPlayers: users.length, activeDuels, top: ranked.slice(0, 5) };
}

export function computeAltcoinMomentum(snapshot: Ticker[]): AltcoinMomentum | null {
  const btc = snapshot.find((t) => t.symbol === "BTC");
  const others = snapshot.filter((t) => t.symbol !== "BTC");
  if (!btc || others.length === 0) return null;
  const outperforming = others.filter((t) => t.priceChangePercent > btc.priceChangePercent).length;
  const pct = Math.round((outperforming / others.length) * 100);
  return { pct, leading: pct >= 50 ? "Altcoins" : "Bitcoin" };
}

export function computeBreadth(snapshot: Ticker[]): Breadth | null {
  if (snapshot.length === 0) return null;
  const up = snapshot.filter((t) => t.priceChangePercent >= 0).length;
  const avgChange = snapshot.reduce((s, t) => s + t.priceChangePercent, 0) / snapshot.length;
  return { up, down: snapshot.length - up, avgChange };
}

export async function fetchNews(limit = 6): Promise<NewsEntry[]> {
  const perFeed = await Promise.allSettled(
    NEWS_FEEDS.map(async (feed): Promise<NewsEntry[]> => {
      const parsed = await rssParser.parseURL(feed.url);
      return (parsed.items ?? []).map((item) => ({
        title: item.title ?? "",
        url: item.link ?? "",
        source: feed.source,
        publishedAt: item.pubDate ? new Date(item.pubDate).getTime() : 0,
        snippet: (item.contentSnippet ?? "").replace(/\s+/g, " ").trim().slice(0, 160),
      }));
    })
  );

  const items: NewsEntry[] = [];
  for (const result of perFeed) {
    if (result.status === "fulfilled") items.push(...result.value);
  }

  return items
    .filter((item) => item.title && item.url)
    .sort((a, b) => b.publishedAt - a.publishedAt)
    .slice(0, limit);
}

export function buildDominanceChartUrl(dominance: DominanceEntry[]): string {
  const others = Math.max(0, 100 - dominance.reduce((sum, d) => sum + d.pct, 0));
  const labels = [...dominance.map((d) => d.symbol), "Others"];
  const data = [...dominance.map((d) => Math.round(d.pct * 10) / 10), Math.round(others * 10) / 10];
  const config = {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: ["#F0B429", "#34D399", "#60A5FA", "#F472B6", "#A78BFA", "#FB923C", "#8B95A5"],
        },
      ],
    },
    options: {
      plugins: {
        legend: { position: "right", labels: { font: { size: 14 } } },
        title: { display: true, text: "Market Cap Dominance", font: { size: 18 } },
      },
    },
  };
  const encoded = encodeURIComponent(JSON.stringify(config));
  return `https://quickchart.io/chart?c=${encoded}&w=560&h=340&backgroundColor=white`;
}

export function buildMoversChartUrl(snapshot: Ticker[]): string | null {
  if (snapshot.length === 0) return null;
  const sorted = [...snapshot].sort((a, b) => b.priceChangePercent - a.priceChangePercent);
  // Four biggest gainers and four biggest losers, so the chart shows both ends.
  const picked = [...sorted.slice(0, 4), ...sorted.slice(-4)].filter(
    (t, i, arr) => arr.findIndex((x) => x.symbol === t.symbol) === i
  );
  const labels = picked.map((t) => t.symbol);
  const data = picked.map((t) => Math.round(t.priceChangePercent * 100) / 100);
  const colors = data.map((v) => (v >= 0 ? "#34D399" : "#F26D6D"));
  const config = {
    type: "bar",
    data: { labels, datasets: [{ data, backgroundColor: colors }] },
    options: {
      plugins: {
        legend: { display: false },
        title: { display: true, text: "Biggest Movers, 24H (%)", font: { size: 18 } },
      },
    },
  };
  const encoded = encodeURIComponent(JSON.stringify(config));
  return `https://quickchart.io/chart?c=${encoded}&w=560&h=320&backgroundColor=white`;
}

export async function buildDigest(now: Date = new Date()): Promise<DigestData> {
  const [{ dominance, totalMarketCapUsd, marketCapChange24h }, news, fearGreed, trending, snapshot, fiat] =
    await Promise.all([
      fetchDominance(),
      fetchNews(),
      fetchFearGreed().catch(() => null),
      fetchTrendingCoins().catch(() => []),
      fetchAllTickers().catch(() => []),
      fetchFiatRates().catch(() => null),
    ]);

  const arena = await fetchArena(snapshot).catch((err) => {
    console.error("digest arena section failed:", err);
    return null;
  });

  const byChange = [...snapshot].sort((a, b) => b.priceChangePercent - a.priceChangePercent);

  return {
    generatedAt: now.toISOString(),
    dominance,
    totalMarketCapUsd,
    marketCapChange24h,
    news,
    chartImageUrl: buildDominanceChartUrl(dominance),
    moversChartImageUrl: buildMoversChartUrl(snapshot),
    fearGreed,
    trending,
    snapshot,
    altcoinMomentum: computeAltcoinMomentum(snapshot),
    breadth: computeBreadth(snapshot),
    gainers: byChange.slice(0, 5),
    losers: byChange.slice(-5).reverse(),
    fiat,
    arena,
    wordOfTheDay: pickWord(now),
    tipOfTheDay: pickTip(now),
    quizOfTheDay: pickQuiz(now),
  };
}
