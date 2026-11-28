import { getPriceMap, valueUsers } from "@/lib/valuation";
import { finishDuel, getDuelsForUser, type DuelRow, type DuelStatus } from "@/lib/dbExtra";
import { grantAchievements } from "@/lib/achievementEngine";

export const DURATION_OPTIONS_HOURS = [24, 72, 168];

export type DuelSide = {
  name: string;
  startValue: number | null;
  value: number | null;
  pct: number | null;
};

export type DuelView = {
  id: number;
  status: DuelStatus;
  role: "challenger" | "opponent";
  durationHours: number;
  createdAt: string;
  startedAt: string | null;
  endsAt: string | null;
  you: DuelSide;
  them: DuelSide;
  result: "win" | "loss" | "draw" | null;
};

function pctChange(start: number | null, current: number | null): number | null {
  if (start == null || current == null) return null;
  if (!(start > 0)) return 0;
  return ((current - start) / start) * 100;
}

function nameOf(name: string | null, id: number): string {
  return name ?? `Trader${id}`;
}

// Settles any active duel whose time is up, using the live prices at the
// moment it is first noticed. Safe to call repeatedly.
async function settleExpiredDuels(duels: DuelRow[]): Promise<boolean> {
  const now = Date.now();
  const expired = duels.filter((d) => d.status === "active" && d.ends_at && new Date(d.ends_at).getTime() <= now);
  if (expired.length === 0) return false;

  let changed = false;
  try {
    const priceMap = await getPriceMap();
    const ids = [...new Set(expired.flatMap((d) => [d.challenger_id, d.opponent_id]))];
    const values = await valueUsers(ids, priceMap);

    for (const d of expired) {
      const cEnd = values.get(d.challenger_id) ?? 0;
      const oEnd = values.get(d.opponent_id) ?? 0;
      const cPct = pctChange(Number(d.challenger_start), cEnd) ?? 0;
      const oPct = pctChange(Number(d.opponent_start), oEnd) ?? 0;
      const winnerId = Math.abs(cPct - oPct) < 1e-9 ? null : cPct > oPct ? d.challenger_id : d.opponent_id;

      if (await finishDuel(d.id, cEnd, oEnd, winnerId)) {
        changed = true;
        await grantAchievements(d.challenger_id, winnerId === d.challenger_id ? ["duelist", "duel_winner"] : ["duelist"]);
        await grantAchievements(d.opponent_id, winnerId === d.opponent_id ? ["duelist", "duel_winner"] : ["duelist"]);
      }
    }
  } catch (err) {
    console.error("settling duels failed:", err);
  }
  return changed;
}

export async function loadDuelViews(userId: number): Promise<DuelView[]> {
  let duels = await getDuelsForUser(userId);
  if (await settleExpiredDuels(duels)) duels = await getDuelsForUser(userId);

  const activeIds = [
    ...new Set(duels.filter((d) => d.status === "active").flatMap((d) => [d.challenger_id, d.opponent_id])),
  ];
  let liveValues = new Map<number, number>();
  if (activeIds.length > 0) {
    try {
      liveValues = await valueUsers(activeIds, await getPriceMap());
    } catch {
      // Show the duel without live numbers until prices are back.
    }
  }

  return duels.map((d) => {
    const isChallenger = d.challenger_id === userId;
    const yourId = isChallenger ? d.challenger_id : d.opponent_id;
    const theirId = isChallenger ? d.opponent_id : d.challenger_id;

    const startOf = (forChallenger: boolean) => {
      const raw = forChallenger ? d.challenger_start : d.opponent_start;
      return raw == null ? null : Number(raw);
    };
    const currentOf = (forChallenger: boolean, id: number) => {
      if (d.status === "finished") {
        const raw = forChallenger ? d.challenger_end : d.opponent_end;
        return raw == null ? null : Number(raw);
      }
      if (d.status === "active") return liveValues.get(id) ?? null;
      return null;
    };

    const youStart = startOf(isChallenger);
    const themStart = startOf(!isChallenger);
    const youValue = currentOf(isChallenger, yourId);
    const themValue = currentOf(!isChallenger, theirId);

    const you: DuelSide = {
      name: nameOf(isChallenger ? d.challenger_name : d.opponent_name, yourId),
      startValue: youStart,
      value: youValue,
      pct: pctChange(youStart, youValue),
    };
    const them: DuelSide = {
      name: nameOf(isChallenger ? d.opponent_name : d.challenger_name, theirId),
      startValue: themStart,
      value: themValue,
      pct: pctChange(themStart, themValue),
    };

    let result: DuelView["result"] = null;
    if (d.status === "finished") {
      result = d.winner_id == null ? "draw" : d.winner_id === userId ? "win" : "loss";
    }

    return {
      id: d.id,
      status: d.status,
      role: isChallenger ? "challenger" : "opponent",
      durationHours: d.duration_hours,
      createdAt: new Date(d.created_at).toISOString(),
      startedAt: d.started_at ? new Date(d.started_at).toISOString() : null,
      endsAt: d.ends_at ? new Date(d.ends_at).toISOString() : null,
      you,
      them,
      result,
    };
  });
}
