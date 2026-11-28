import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { ensureExtraSchema, getAchievements, getDuelWins, getTradeStats } from "@/lib/dbExtra";
import { getSessionUserId } from "@/lib/auth";
import {
  ACHIEVEMENTS,
  levelInfo,
  XP_PER_ACHIEVEMENT,
  XP_PER_DUEL_WIN,
  XP_PER_TRADE,
} from "@/lib/achievements";
import { evaluateTradeAchievements } from "@/lib/achievementEngine";

export const runtime = "nodejs";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  try {
    await ensureSchema();
    await ensureExtraSchema();

    // Also awards badges for trades made before achievements existed.
    await evaluateTradeAchievements(userId);

    const [unlocked, stats, duelWins] = await Promise.all([
      getAchievements(userId),
      getTradeStats(userId),
      getDuelWins(userId),
    ]);
    const unlockedAt = new Map(unlocked.map((u) => [u.key, u.unlockedAt]));

    const xp =
      unlocked.length * XP_PER_ACHIEVEMENT + stats.tradeCount * XP_PER_TRADE + duelWins * XP_PER_DUEL_WIN;

    return NextResponse.json({
      achievements: ACHIEVEMENTS.map((a) => ({
        ...a,
        unlocked: unlockedAt.has(a.key),
        unlockedAt: unlockedAt.get(a.key) ?? null,
      })),
      tradeCount: stats.tradeCount,
      duelWins,
      xp,
      ...levelInfo(xp),
    });
  } catch (err) {
    console.error("achievements fetch failed:", err);
    return NextResponse.json({ error: "Failed to load achievements." }, { status: 502 });
  }
}
