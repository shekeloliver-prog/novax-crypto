"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type AchievementRow = {
  key: string;
  name: string;
  emoji: string;
  description: string;
  unlocked: boolean;
  unlockedAt: string | null;
};

type Data = {
  achievements: AchievementRow[];
  tradeCount: number;
  duelWins: number;
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
};

export default function AchievementsPage() {
  const [data, setData] = useState<Data | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/achievements");
        if (res.status === 401) {
          setSignedIn(false);
          return;
        }
        if (!res.ok) throw new Error();
        setData(await res.json());
        setSignedIn(true);
      } catch {
        setError(true);
      }
    }
    load();
  }, []);

  if (error) {
    return <main className="flex-1 px-4 py-16 text-center text-sm text-zinc-500">Couldn&apos;t load your badges.</main>;
  }

  if (signedIn === false) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-16 text-center">
        <div className="w-full max-w-sm border border-zinc-800 rounded-lg p-6 flex flex-col gap-3">
          <h1 className="text-lg font-semibold text-zinc-100">Badges &amp; Levels</h1>
          <p className="text-sm text-zinc-400">Sign in to see your badges and level.</p>
          <Link href="/trade" className="rounded-md bg-amber-500 text-black font-medium py-2 text-sm hover:bg-amber-400">
            Go to Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (!data) {
    return <main className="flex-1 px-4 py-16 text-center text-sm text-zinc-500">Loading…</main>;
  }

  const unlockedCount = data.achievements.filter((a) => a.unlocked).length;

  return (
    <main className="flex-1 px-4 sm:px-6 py-8 max-w-[900px] w-full mx-auto flex flex-col gap-5">
      <div className="border border-zinc-800 rounded-lg p-5 flex flex-col gap-3 bg-gradient-to-br from-zinc-900 to-emerald-950/30">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-zinc-500 uppercase tracking-wide">Your level</div>
            <div className="text-3xl font-bold text-zinc-100">Level {data.level}</div>
          </div>
          <div className="text-right text-xs text-zinc-400">
            <div>{data.xp} XP total</div>
            <div>
              {data.tradeCount} {data.tradeCount === 1 ? "trade" : "trades"} · {data.duelWins} duel {data.duelWins === 1 ? "win" : "wins"}
            </div>
          </div>
        </div>
        <div>
          <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${(data.xpIntoLevel / data.xpForNext) * 100}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">
            {data.xpIntoLevel} / {data.xpForNext} XP to level {data.level + 1}
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          Earn XP from badges (100 each), every trade (5), and duel wins (150).
        </p>
      </div>

      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold text-zinc-100">Badges</h1>
        <span className="text-xs text-zinc-500">
          {unlockedCount} / {data.achievements.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {data.achievements.map((a) => (
          <div
            key={a.key}
            className={`rounded-lg border p-4 flex items-start gap-3 ${
              a.unlocked ? "border-emerald-500/40 bg-emerald-500/5" : "border-zinc-800 opacity-60"
            }`}
          >
            <div className={`text-3xl ${a.unlocked ? "" : "grayscale"}`}>{a.emoji}</div>
            <div>
              <div className="text-sm font-semibold text-zinc-100">{a.name}</div>
              <div className="text-xs text-zinc-400 mt-0.5">{a.description}</div>
              <div className="text-[11px] mt-1.5 text-zinc-500">
                {a.unlocked && a.unlockedAt
                  ? `Unlocked ${new Date(a.unlockedAt).toLocaleDateString()}`
                  : "Locked"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
