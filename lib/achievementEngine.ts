import { STARTING_CASH_BALANCE } from "@/lib/db";
import { COINS } from "@/lib/coins";
import { ACHIEVEMENTS, type Achievement } from "@/lib/achievements";
import { getCashAndHoldings, getTradeStats, unlockAchievements } from "@/lib/dbExtra";
import { getPriceMap, valueUsers } from "@/lib/valuation";

const MORE_SYMBOLS = new Set(COINS.filter((c) => c.category === "more").map((c) => c.symbol));

function toAchievements(keys: string[]): Achievement[] {
  return keys.map((k) => ACHIEVEMENTS.find((a) => a.key === k)).filter((a): a is Achievement => a != null);
}

// Checks everything that can be derived from a user's trades and portfolio,
// and returns only the achievements that were newly unlocked by this call.
export async function evaluateTradeAchievements(userId: number): Promise<Achievement[]> {
  const keys: string[] = [];

  const stats = await getTradeStats(userId);
  if (stats.tradeCount >= 1) keys.push("first_trade");
  if (stats.tradeCount >= 10) keys.push("ten_trades");
  if (stats.tradeCount >= 50) keys.push("fifty_trades");
  if (stats.symbols.some((s) => MORE_SYMBOLS.has(s))) keys.push("explorer");

  try {
    const [data, priceMap] = await Promise.all([getCashAndHoldings([userId]), getPriceMap()]);
    const heldCount = data.get(userId)?.holdings.length ?? 0;
    if (heldCount >= 5) keys.push("diversified");

    const total = (await valueUsers([userId], priceMap)).get(userId) ?? 0;
    const gainPct = ((total - STARTING_CASH_BALANCE) / STARTING_CASH_BALANCE) * 100;
    if (gainPct >= 5) keys.push("in_the_green");
    if (gainPct >= 10) keys.push("double_digits");
    if (total >= 10_000) keys.push("big_money");
  } catch {
    // Price-based badges are simply checked again next time.
  }

  return toAchievements(await unlockAchievements(userId, keys));
}

export async function grantAchievements(userId: number, keys: string[]): Promise<Achievement[]> {
  return toAchievements(await unlockAchievements(userId, keys));
}
