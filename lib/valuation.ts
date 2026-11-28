import { fetchAllTickers } from "@/lib/binance";
import { getCashAndHoldings } from "@/lib/dbExtra";

export async function getPriceMap(): Promise<Map<string, number>> {
  const tickers = await fetchAllTickers();
  return new Map(tickers.map((t) => [t.symbol, t.lastPrice]));
}

// Total portfolio value (cash + holdings at the given prices) for each user.
// Throws if a price needed for a held coin is missing, so a temporary data
// outage can never record a wrong value (for example, in a duel).
export async function valueUsers(userIds: number[], priceMap: Map<string, number>): Promise<Map<number, number>> {
  const data = await getCashAndHoldings(userIds);
  const values = new Map<number, number>();
  for (const id of userIds) {
    const entry = data.get(id);
    if (!entry) throw new Error("Account not found.");
    let total = entry.cash;
    for (const h of entry.holdings) {
      const price = priceMap.get(h.symbol);
      if (price == null) throw new Error("Live prices are temporarily unavailable. Try again in a moment.");
      total += h.quantity * price;
    }
    values.set(id, total);
  }
  return values;
}
