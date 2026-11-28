type Point = { t: number; v: number };

// A dependency-free SVG line chart of the account's total value over time.
export function EquityCurve({ history, startingBalance }: { history: Point[]; startingBalance: number }) {
  if (history.length < 2) {
    return (
      <div className="border border-zinc-800 rounded-lg p-4">
        <div className="text-sm font-medium text-zinc-300 mb-1">Portfolio Value Over Time</div>
        <p className="text-xs text-zinc-500">
          Your chart starts building as you keep this page open and come back. Check in again in a few minutes.
        </p>
      </div>
    );
  }

  const W = 600;
  const H = 160;
  const PAD = 6;

  const minT = history[0].t;
  const maxT = history[history.length - 1].t;
  const values = history.map((p) => p.v);
  const lo = Math.min(...values, startingBalance);
  const hi = Math.max(...values, startingBalance);
  const range = hi - lo || 1;

  const x = (t: number) => PAD + ((t - minT) / (maxT - minT || 1)) * (W - PAD * 2);
  const y = (v: number) => H - PAD - ((v - lo) / range) * (H - PAD * 2);

  const path = history.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = history[history.length - 1].v;
  const up = last >= startingBalance;
  const color = up ? "#10b981" : "#ef4444";
  const baseline = y(startingBalance);
  const fmt = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });

  return (
    <div className="border border-zinc-800 rounded-lg p-4">
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-sm font-medium text-zinc-300">Portfolio Value Over Time</span>
        <span className="text-xs text-zinc-500">last 7 days</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-40" role="img" aria-label="Portfolio value over time">
        <line x1={PAD} x2={W - PAD} y1={baseline} y2={baseline} stroke="#52525b" strokeDasharray="4 4" strokeWidth="1" />
        <path d={`${path} L${x(maxT).toFixed(1)},${H - PAD} L${x(minT).toFixed(1)},${H - PAD} Z`} fill={color} opacity="0.12" />
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
        <span>Low {fmt(Math.min(...values))}</span>
        <span>Dashed line = starting balance {fmt(startingBalance)}</span>
        <span>High {fmt(Math.max(...values))}</span>
      </div>
    </div>
  );
}
