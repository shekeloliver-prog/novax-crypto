"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Side = { name: string; startValue: number | null; value: number | null; pct: number | null };
type Duel = {
  id: number;
  status: "pending" | "active" | "finished" | "declined" | "cancelled";
  role: "challenger" | "opponent";
  durationHours: number;
  createdAt: string;
  startedAt: string | null;
  endsAt: string | null;
  you: Side;
  them: Side;
  result: "win" | "loss" | "draw" | null;
};

const DURATIONS = [
  { hours: 24, label: "24 hours" },
  { hours: 72, label: "3 days" },
  { hours: 168, label: "7 days" },
];

function formatPct(pct: number | null): string {
  if (pct == null) return "—";
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
}

function durationLabel(hours: number): string {
  return DURATIONS.find((d) => d.hours === hours)?.label ?? `${hours} hours`;
}

function timeLeft(endsAt: string | null, now: number): string {
  if (!endsAt) return "";
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return "Time's up. Settling…";
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

function ScoreRow({ duel, now }: { duel: Duel; now: number }) {
  const youLeading = (duel.you.pct ?? 0) > (duel.them.pct ?? 0);
  const themLeading = (duel.them.pct ?? 0) > (duel.you.pct ?? 0);
  const color = (leading: boolean, pct: number | null) =>
    pct == null ? "text-zinc-500" : leading ? "text-emerald-400" : "text-zinc-300";
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-md border border-zinc-800 p-3">
          <div className="text-xs text-zinc-500">You ({duel.you.name})</div>
          <div className={`text-xl font-bold ${color(youLeading, duel.you.pct)}`}>{formatPct(duel.you.pct)}</div>
        </div>
        <div className="rounded-md border border-zinc-800 p-3">
          <div className="text-xs text-zinc-500">{duel.them.name}</div>
          <div className={`text-xl font-bold ${color(themLeading, duel.them.pct)}`}>{formatPct(duel.them.pct)}</div>
        </div>
      </div>
      {duel.status === "active" && (
        <div className="text-xs text-zinc-500">
          {timeLeft(duel.endsAt, now)} · {durationLabel(duel.durationHours)} duel
        </div>
      )}
    </div>
  );
}

export default function DuelsPage() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [duels, setDuels] = useState<Duel[]>([]);
  const [loadError, setLoadError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const [opponentName, setOpponentName] = useState("");
  const [hours, setHours] = useState(24);
  const [sending, setSending] = useState(false);
  const [formMessage, setFormMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  async function loadDuels() {
    try {
      const res = await fetch("/api/duels");
      if (res.status === 401) {
        setSignedIn(false);
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      setDuels(data.duels);
      setSignedIn(true);
      setLoadError("");
    } catch {
      setLoadError("Couldn't load your duels. Retrying…");
    }
  }

  useEffect(() => {
    async function loadInitial() {
      await loadDuels();
    }
    loadInitial();
    const id = setInterval(() => {
      loadDuels();
      setNow(Date.now());
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    async function loadSuggestions() {
      try {
        const res = await fetch("/api/leaderboard");
        if (!res.ok) return;
        const data = await res.json();
        const names: string[] = data.leaders.filter((l: { isYou: boolean }) => !l.isYou).map((l: { displayName: string }) => l.displayName);
        setSuggestions(names);
      } catch {
        // suggestions are optional
      }
    }
    loadSuggestions();
  }, []);

  async function handleChallenge(e: React.FormEvent) {
    e.preventDefault();
    setFormMessage(null);
    setSending(true);
    try {
      const res = await fetch("/api/duels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponentName, durationHours: hours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMessage({ ok: false, text: data.error ?? "Couldn't send that challenge." });
        return;
      }
      setFormMessage({ ok: true, text: `Challenge sent to ${opponentName.trim()}! They'll see it on this page.` });
      setOpponentName("");
      await loadDuels();
    } catch {
      setFormMessage({ ok: false, text: "Network error — try again." });
    } finally {
      setSending(false);
    }
  }

  async function handleAction(id: number, action: "accept" | "decline" | "cancel") {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/duels/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) setActionError(data.error ?? "Something went wrong.");
      await loadDuels();
    } catch {
      setActionError("Network error — try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (signedIn === null) {
    return <main className="flex-1 px-4 py-16 text-center text-sm text-zinc-500">{loadError || "Loading…"}</main>;
  }

  if (!signedIn) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-16 text-center">
        <div className="w-full max-w-sm border border-zinc-800 rounded-lg p-6 flex flex-col gap-3">
          <div className="text-4xl">⚔️</div>
          <h1 className="text-lg font-semibold text-zinc-100">Trading Duels</h1>
          <p className="text-sm text-zinc-400">
            Challenge another player to a head-to-head. Whoever grows their portfolio the most during the duel wins.
            Sign in to play.
          </p>
          <Link href="/trade" className="rounded-md bg-amber-500 text-black font-medium py-2 text-sm hover:bg-amber-400">
            Go to Sign In
          </Link>
        </div>
      </main>
    );
  }

  const incoming = duels.filter((d) => d.status === "pending" && d.role === "opponent");
  const outgoing = duels.filter((d) => d.status === "pending" && d.role === "challenger");
  const active = duels.filter((d) => d.status === "active");
  const finished = duels.filter((d) => d.status === "finished");
  const wins = finished.filter((d) => d.result === "win").length;
  const losses = finished.filter((d) => d.result === "loss").length;

  return (
    <main className="flex-1 px-4 sm:px-6 py-8 max-w-[760px] w-full mx-auto flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100 mb-1">⚔️ Trading Duels</h1>
          <p className="text-sm text-zinc-500">
            Both players start the clock at the same moment. Whoever grows their total portfolio value by the bigger
            percentage by the end wins.
          </p>
        </div>
        <div className="text-right text-xs text-zinc-400 shrink-0">
          <div className="text-zinc-100 text-sm font-semibold">
            {wins}W · {losses}L
          </div>
          <div>your record</div>
        </div>
      </div>

      {loadError && <div className="text-xs text-amber-500">{loadError}</div>}
      {actionError && <div className="text-xs text-red-500">{actionError}</div>}

      <form onSubmit={handleChallenge} className="border border-zinc-800 rounded-lg p-4 flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-zinc-100">Challenge a player</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            list="duel-suggestions"
            value={opponentName}
            onChange={(e) => setOpponentName(e.target.value)}
            placeholder="Their display name"
            className="flex-1 rounded-md bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-600"
          />
          <datalist id="duel-suggestions">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <select
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="rounded-md bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-600"
          >
            {DURATIONS.map((d) => (
              <option key={d.hours} value={d.hours}>
                {d.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={sending}
            className="rounded-md bg-emerald-500 text-black font-semibold px-4 py-2 text-sm hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            {sending ? "Sending…" : "Send challenge"}
          </button>
        </div>
        {formMessage && (
          <p className={`text-xs ${formMessage.ok ? "text-emerald-500" : "text-red-500"}`}>{formMessage.text}</p>
        )}
        <p className="text-xs text-zinc-600">
          Tip: names on the leaderboard appear as suggestions. You can have up to 5 open duels at a time.
        </p>
      </form>

      {incoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Challenges for you</h2>
          {incoming.map((d) => (
            <div key={d.id} className="border border-amber-500/40 bg-amber-500/5 rounded-lg p-4 flex flex-col gap-3">
              <div className="text-sm text-zinc-200">
                <strong>{d.them.name}</strong> challenged you to a <strong>{durationLabel(d.durationHours)}</strong> duel.
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleAction(d.id, "accept")}
                  disabled={busyId === d.id}
                  className="rounded-md bg-emerald-500 text-black font-semibold px-4 py-1.5 text-sm hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleAction(d.id, "decline")}
                  disabled={busyId === d.id}
                  className="rounded-md border border-zinc-700 text-zinc-300 px-4 py-1.5 text-sm hover:bg-zinc-900 disabled:opacity-50 cursor-pointer"
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {outgoing.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Waiting for a reply</h2>
          {outgoing.map((d) => (
            <div key={d.id} className="border border-zinc-800 rounded-lg p-4 flex items-center justify-between gap-3">
              <div className="text-sm text-zinc-300">
                Challenged <strong>{d.them.name}</strong> to a {durationLabel(d.durationHours)} duel.
              </div>
              <button
                onClick={() => handleAction(d.id, "cancel")}
                disabled={busyId === d.id}
                className="rounded-md border border-zinc-800 text-zinc-400 px-3 py-1 text-xs hover:bg-zinc-900 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-zinc-100">Live duels</h2>
        {active.length === 0 ? (
          <p className="text-sm text-zinc-500">No duels in progress. Challenge someone above!</p>
        ) : (
          active.map((d) => (
            <div key={d.id} className="border border-emerald-500/30 rounded-lg p-4">
              <ScoreRow duel={d} now={now} />
            </div>
          ))
        )}
      </section>

      {finished.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Past duels</h2>
          {finished.map((d) => (
            <div key={d.id} className="border border-zinc-800 rounded-lg p-4 flex flex-col gap-3">
              <div
                className={`text-sm font-semibold ${
                  d.result === "win" ? "text-emerald-400" : d.result === "loss" ? "text-red-400" : "text-zinc-300"
                }`}
              >
                {d.result === "win" ? "🏆 You won" : d.result === "loss" ? "You lost" : "🤝 Draw"} against {d.them.name}
              </div>
              <ScoreRow duel={d} now={now} />
            </div>
          ))}
        </section>
      )}

      <p className="text-xs text-zinc-600">
        A duel ends at its deadline, and the final scores are locked in with the live prices the first time either
        player opens this page after time is up. Paper trading only, no real money.
      </p>
    </main>
  );
}
