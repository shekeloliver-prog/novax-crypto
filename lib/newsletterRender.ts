import type { DigestData } from "./newsletter";
import type { Ticker } from "./binance";
import { COINS } from "./coins";

// ---------- helpers ----------

const COIN_NAMES = new Map(COINS.map((c) => [c.symbol, c.name]));

const GREEN = "#0f9d6b";
const RED = "#d64545";
const GREEN_BG = "#e7f8f0";
const RED_BG = "#fdecec";
const INK = "#171b21";
const MUTED = "#5b6472";
const FAINT = "#8b95a5";
const LINE = "#e8eaee";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// RSS links come from third parties, so only plain web links are allowed.
function safeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? esc(url) : "#";
}

function formatUsdCompact(value: number): string {
  if (value >= 1e12) return "$" + (value / 1e12).toFixed(2) + "T";
  if (value >= 1e9) return "$" + (value / 1e9).toFixed(2) + "B";
  return "$" + value.toLocaleString("en-US");
}

function formatPrice(value: number): string {
  if (value >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (value >= 1) return value.toFixed(2);
  return value.toFixed(4);
}

function signed(pct: number, digits = 2): string {
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(digits)}%`;
}

function changeColor(pct: number): string {
  return pct >= 0 ? GREEN : RED;
}

function fearGreedColor(classification: string): string {
  const c = classification.toLowerCase();
  if (c.includes("extreme fear")) return "#d64545";
  if (c.includes("fear")) return "#e07b1f";
  if (c.includes("extreme greed")) return "#0b8a5d";
  if (c.includes("greed")) return "#0f9d6b";
  return "#c78a0a";
}

function pill(pct: number): string {
  const up = pct >= 0;
  return `<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:${up ? GREEN_BG : RED_BG};color:${up ? GREEN : RED};font-weight:700;font-size:12px;">${signed(pct)}</span>`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function timeAgo(publishedAt: number, nowMs: number): string {
  if (!publishedAt) return "";
  const minutes = Math.max(0, Math.round((nowMs - publishedAt) / 60_000));
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function button(label: string, href: string, kind: "dark" | "gold" | "ghost" = "dark"): string {
  const styles = {
    dark: `background:${INK};color:#ffffff;`,
    gold: "background:#f0b429;color:#171b21;",
    ghost: `background:#ffffff;color:${INK};border:1px solid ${LINE};`,
  }[kind];
  return `<a href="${safeUrl(href)}" style="display:inline-block;${styles}text-decoration:none;font-size:13px;font-weight:700;padding:10px 16px;border-radius:8px;margin:0 8px 8px 0;">${label}</a>`;
}

function section(emoji: string, title: string, inner: string, subtitle?: string): string {
  return `
    <tr><td style="padding:26px 24px 0;">
      <div style="border-top:1px solid ${LINE};padding-top:22px;">
        <div style="font-size:18px;font-weight:800;color:${INK};line-height:1.3;">${emoji}&nbsp; ${title}</div>
        ${subtitle ? `<div style="font-size:12px;color:${FAINT};margin-top:3px;">${subtitle}</div>` : ""}
        <div style="margin-top:14px;">${inner}</div>
      </div>
    </td></tr>`;
}

// ---------- narrative ----------

export function describeMood(d: DigestData): { emoji: string; label: string } {
  const c = d.marketCapChange24h;
  if (c >= 3) return { emoji: "🚀", label: "Strong rally" };
  if (c >= 1) return { emoji: "📈", label: "Green day" };
  if (c > -1) return { emoji: "🌊", label: "Calm waters" };
  if (c > -3) return { emoji: "📉", label: "Red day" };
  return { emoji: "🩸", label: "Heavy selling" };
}

function headline(d: DigestData): string {
  const mood = describeMood(d);
  const c = d.marketCapChange24h;
  return `${mood.emoji} ${mood.label}: crypto ${c >= 0 ? "up" : "down"} ${Math.abs(c).toFixed(1)}% today`;
}

function buildSummary(d: DigestData): string {
  const parts: string[] = [];
  const c = d.marketCapChange24h;
  parts.push(
    `The whole crypto market is worth ${formatUsdCompact(d.totalMarketCapUsd)}, ${c >= 0 ? "up" : "down"} ${Math.abs(c).toFixed(2)}% over the last 24 hours.`
  );
  const btc = d.snapshot.find((t) => t.symbol === "BTC");
  if (btc) parts.push(`Bitcoin is trading at $${formatPrice(btc.lastPrice)} (${signed(btc.priceChangePercent)}).`);
  if (d.breadth) {
    parts.push(`${d.breadth.up} of the ${d.breadth.up + d.breadth.down} coins we track are green.`);
  }
  if (d.altcoinMomentum) {
    parts.push(
      d.altcoinMomentum.leading === "Altcoins"
        ? "Altcoins are outperforming Bitcoin."
        : "Bitcoin is outperforming most altcoins."
    );
  }
  if (d.fearGreed) {
    parts.push(`Market sentiment reads ${d.fearGreed.classification} (${d.fearGreed.value}/100).`);
  }
  return parts.join(" ");
}

export function buildDigestSubject(d: DigestData): string {
  const mood = describeMood(d);
  const parts = [`NovaX Digest ${mood.emoji} Crypto ${signed(d.marketCapChange24h, 1)}`];
  const btc = d.snapshot.find((t) => t.symbol === "BTC");
  if (btc) parts.push(`BTC $${formatPrice(btc.lastPrice)}`);
  if (d.fearGreed) parts.push(`Fear & Greed ${d.fearGreed.value}`);
  return parts.join(" · ");
}

// ---------- sections ----------

function statTile(label: string, value: string, sub: string, subColor = MUTED): string {
  return `
    <td width="50%" valign="top" style="padding:0 6px 12px;">
      <div style="background:#f7f8fa;border:1px solid ${LINE};border-radius:12px;padding:14px;">
        <div style="font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:${FAINT};font-weight:700;">${label}</div>
        <div style="font-size:21px;font-weight:800;color:${INK};margin-top:4px;line-height:1.2;">${value}</div>
        <div style="font-size:12px;color:${subColor};font-weight:600;margin-top:3px;">${sub}</div>
      </div>
    </td>`;
}

function statsSection(d: DigestData): string {
  const btc = d.snapshot.find((t) => t.symbol === "BTC");
  const tiles: string[] = [
    statTile("Market cap", formatUsdCompact(d.totalMarketCapUsd), `${signed(d.marketCapChange24h)} / 24h`, changeColor(d.marketCapChange24h)),
  ];
  tiles.push(
    btc
      ? statTile("Bitcoin", `$${formatPrice(btc.lastPrice)}`, `${signed(btc.priceChangePercent)} / 24h`, changeColor(btc.priceChangePercent))
      : statTile("BTC dominance", `${d.dominance[0]?.pct.toFixed(1) ?? "—"}%`, "of the total market")
  );
  tiles.push(
    d.fearGreed
      ? statTile("Fear &amp; Greed", String(d.fearGreed.value), esc(d.fearGreed.classification), fearGreedColor(d.fearGreed.classification))
      : statTile("BTC dominance", `${d.dominance[0]?.pct.toFixed(1) ?? "—"}%`, "of the total market")
  );
  tiles.push(
    d.breadth
      ? statTile("Coins green", `${d.breadth.up}/${d.breadth.up + d.breadth.down}`, `avg ${signed(d.breadth.avgChange)}`, changeColor(d.breadth.avgChange))
      : statTile("ETH dominance", `${d.dominance.find((x) => x.symbol === "ETH")?.pct.toFixed(1) ?? "—"}%`, "of the total market")
  );

  return `
    <tr><td style="padding:22px 18px 0;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>${tiles[0]}${tiles[1]}</tr>
        <tr>${tiles[2]}${tiles[3]}</tr>
      </table>
    </td></tr>`;
}

function fearGreedSection(d: DigestData): string {
  if (!d.fearGreed) return "";
  const fg = d.fearGreed;
  const color = fearGreedColor(fg.classification);
  const zones = ["#d64545", "#e07b1f", "#e6b422", "#34c38f", "#0b8a5d"];
  const activeZone = Math.min(4, Math.floor(fg.value / 20));
  const zoneCells = zones
    .map(
      (z, i) =>
        `<td style="height:12px;background:${z};opacity:${i === activeZone ? "1" : "0.25"};${i === 0 ? "border-radius:6px 0 0 6px;" : ""}${i === zones.length - 1 ? "border-radius:0 6px 6px 0;" : ""}"></td>`
    )
    .join("");

  const chip = (label: string, p: { value: number; classification: string } | null) =>
    p
      ? `<td width="33%" valign="top" style="padding:0 4px;"><div style="background:#f7f8fa;border-radius:10px;padding:10px;text-align:center;">
           <div style="font-size:11px;color:${FAINT};font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">${label}</div>
           <div style="font-size:18px;font-weight:800;color:${fearGreedColor(p.classification)};margin-top:2px;">${p.value}</div>
           <div style="font-size:11px;color:${MUTED};">${esc(p.classification)}</div>
         </div></td>`
      : `<td width="33%"></td>`;

  const trend =
    fg.yesterday == null
      ? ""
      : fg.value > fg.yesterday.value
        ? `Sentiment is warming up (${fg.yesterday.value} yesterday).`
        : fg.value < fg.yesterday.value
          ? `Sentiment is cooling off (${fg.yesterday.value} yesterday).`
          : "Sentiment is unchanged from yesterday.";

  const inner = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:10px;"><tr>${zoneCells}</tr></table>
    <div style="font-size:14px;color:${INK};margin-bottom:12px;">
      <span style="font-weight:800;font-size:26px;color:${color};">${fg.value}</span>
      <span style="color:${color};font-weight:700;">&nbsp;${esc(fg.classification)}</span>
      ${trend ? `<span style="color:${MUTED};font-size:13px;">&nbsp;&middot; ${trend}</span>` : ""}
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
      ${chip("Yesterday", fg.yesterday)}${chip("Week ago", fg.lastWeek)}${chip("Month ago", fg.lastMonth)}
    </tr></table>
    <div style="font-size:12px;color:${FAINT};margin-top:10px;">0 = extreme fear, 100 = extreme greed. Extreme readings can signal a turning point, but they are not predictions.</div>`;
  return section("😨", "Fear &amp; Greed Index", inner, "How emotional is the market right now?");
}

function marketMoodSection(d: DigestData): string {
  const blocks: string[] = [];
  if (d.breadth) {
    const total = d.breadth.up + d.breadth.down;
    const upPct = Math.round((d.breadth.up / total) * 100);
    blocks.push(`
      <div style="font-size:13px;color:${MUTED};margin-bottom:6px;"><strong style="color:${INK};">Market breadth</strong> &mdash; ${d.breadth.up} up, ${d.breadth.down} down</div>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:16px;"><tr>
        <td width="${Math.max(upPct, 1)}%" style="height:12px;background:#34c38f;border-radius:6px 0 0 6px;"></td>
        <td width="${Math.max(100 - upPct, 1)}%" style="height:12px;background:#ef7676;border-radius:0 6px 6px 0;"></td>
      </tr></table>`);
  }
  if (d.altcoinMomentum) {
    const m = d.altcoinMomentum;
    blocks.push(`
      <div style="font-size:13px;color:${MUTED};margin-bottom:6px;"><strong style="color:${INK};">Altcoin momentum</strong> &mdash; ${m.pct}% of altcoins are beating Bitcoin (${m.leading} leading)</div>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
        <td width="${Math.max(100 - m.pct, 1)}%" style="height:12px;background:#f0b429;border-radius:6px 0 0 6px;"></td>
        <td width="${Math.max(m.pct, 1)}%" style="height:12px;background:#60a5fa;border-radius:0 6px 6px 0;"></td>
      </tr></table>
      <div style="font-size:11px;color:${FAINT};margin-top:5px;"><span style="color:#c78a0a;">&#9632;</span> Bitcoin leads &nbsp; <span style="color:#3b82f6;">&#9632;</span> Altcoins lead</div>`);
  }
  if (blocks.length === 0) return "";
  return section("🌡️", "Market Mood", blocks.join(""));
}

function moverRows(list: Ticker[]): string {
  return list
    .map(
      (t, i) => `
      <tr>
        <td width="26" style="padding:9px 0;border-top:1px solid #f0f1f3;color:${FAINT};font-size:12px;font-weight:700;">${i + 1}</td>
        <td style="padding:9px 0;border-top:1px solid #f0f1f3;">
          <span style="color:${INK};font-weight:700;">${esc(t.symbol)}</span>
          <span style="color:${FAINT};font-size:12px;">&nbsp;${esc(COIN_NAMES.get(t.symbol) ?? "")}</span>
        </td>
        <td align="right" style="padding:9px 8px 9px 0;border-top:1px solid #f0f1f3;color:${MUTED};font-size:13px;">$${formatPrice(t.lastPrice)}</td>
        <td align="right" style="padding:9px 0;border-top:1px solid #f0f1f3;">${pill(t.priceChangePercent)}</td>
      </tr>`
    )
    .join("");
}

function moversSection(d: DigestData): string {
  if (d.gainers.length === 0) return "";
  const inner = `
    <div style="font-size:13px;font-weight:800;color:${GREEN};text-transform:uppercase;letter-spacing:0.05em;margin-bottom:2px;">Top gainers</div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:20px;">${moverRows(d.gainers)}</table>
    <div style="font-size:13px;font-weight:800;color:${RED};text-transform:uppercase;letter-spacing:0.05em;margin-bottom:2px;">Top losers</div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">${moverRows(d.losers)}</table>
    ${d.moversChartImageUrl ? `<img src="${esc(d.moversChartImageUrl)}" alt="Biggest movers over the last 24 hours" width="100%" style="display:block;border-radius:10px;margin-top:16px;border:1px solid ${LINE};" />` : ""}`;
  return section("🚀", "Biggest Movers", inner, `Across all ${d.snapshot.length} coins tracked on NovaX, last 24 hours`);
}

function trendingSection(d: DigestData): string {
  if (d.trending.length === 0) return "";
  const rows = d.trending
    .map(
      (t, i) => `
      <tr>
        <td width="26" style="padding:9px 0;border-top:1px solid #f0f1f3;color:${FAINT};font-size:12px;font-weight:700;">${i + 1}</td>
        <td style="padding:9px 0;border-top:1px solid #f0f1f3;color:${INK};font-weight:700;">${esc(t.name)} <span style="color:${FAINT};font-weight:400;font-size:12px;">${esc(t.symbol)}</span></td>
        <td align="right" style="padding:9px 0;border-top:1px solid #f0f1f3;">${t.changePct == null ? "" : pill(t.changePct)}</td>
      </tr>`
    )
    .join("");
  return section("🔥", "Trending Searches", `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}</table>`, "What people are looking up on CoinGecko right now");
}

function snapshotSection(d: DigestData): string {
  if (d.snapshot.length === 0) return "";
  const rows = d.snapshot
    .slice(0, 10)
    .map(
      (t) => `
      <tr>
        <td style="padding:8px 0;border-top:1px solid #f0f1f3;color:${INK};font-weight:700;">${esc(t.symbol)} <span style="color:${FAINT};font-weight:400;font-size:12px;">${esc(COIN_NAMES.get(t.symbol) ?? "")}</span></td>
        <td align="right" style="padding:8px 0;border-top:1px solid #f0f1f3;color:${INK};">$${formatPrice(t.lastPrice)}</td>
        <td align="right" style="padding:8px 0 8px 10px;border-top:1px solid #f0f1f3;color:${changeColor(t.priceChangePercent)};font-weight:700;">${signed(t.priceChangePercent)}</td>
      </tr>`
    )
    .join("");
  return section(
    "💹",
    "Market Snapshot",
    `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td style="padding:0 0 6px;color:${FAINT};font-size:12px;">Asset</td>
        <td align="right" style="padding:0 0 6px;color:${FAINT};font-size:12px;">Price</td>
        <td align="right" style="padding:0 0 6px 10px;color:${FAINT};font-size:12px;">24H</td>
      </tr>${rows}</table>`
  );
}

function dominanceSection(d: DigestData): string {
  const rows = d.dominance
    .map(
      (x) => `
      <tr>
        <td style="padding:6px 0;color:${INK};font-weight:700;">${esc(x.symbol)}</td>
        <td align="right" style="padding:6px 0;color:${MUTED};">${x.pct.toFixed(1)}%</td>
      </tr>`
    )
    .join("");
  return section(
    "🥧",
    "Market Cap Dominance",
    `<img src="${esc(d.chartImageUrl)}" alt="Market cap dominance chart" width="100%" style="display:block;border-radius:10px;margin-bottom:12px;border:1px solid ${LINE};" />
     <table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}</table>`,
    "Who owns the biggest slices of the crypto pie"
  );
}

function fiatSection(d: DigestData): string {
  if (!d.fiat) return "";
  const flags: Record<string, string> = { ILS: "🇮🇱", EUR: "🇪🇺", GBP: "🇬🇧", JPY: "🇯🇵" };
  const names: Record<string, string> = { ILS: "Israeli Shekel", EUR: "Euro", GBP: "British Pound", JPY: "Japanese Yen" };
  const rows = d.fiat.rates
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 0;border-top:1px solid #f0f1f3;color:${INK};font-weight:700;">${flags[r.code] ?? ""} ${esc(r.code)} <span style="color:${FAINT};font-weight:400;font-size:12px;">${esc(names[r.code] ?? "")}</span></td>
        <td align="right" style="padding:8px 0;border-top:1px solid #f0f1f3;color:${INK};">$1 = ${r.perUsd.toLocaleString("en-US", { maximumFractionDigits: r.perUsd >= 50 ? 1 : 3 })} ${esc(r.code)}</td>
      </tr>`
    )
    .join("");
  return section(
    "💱",
    "Dollar Check",
    `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}</table>
     <div style="font-size:12px;color:${FAINT};margin-top:8px;">European Central Bank reference rates, ${esc(d.fiat.date)}.</div>`
  );
}

function arenaSection(d: DigestData, baseUrl: string): string {
  const ctas = `${button("View leaderboard", `${baseUrl}/leaderboard`, "gold")}${button("Challenge someone ⚔️", `${baseUrl}/duels`, "dark")}`;
  if (!d.arena) {
    return section("🏟️", "The NovaX Arena", `<p style="margin:0 0 12px;font-size:14px;color:${MUTED};line-height:1.55;">Trade with $8,750 of pretend cash at real live prices, climb the leaderboard, and challenge friends to 1v1 duels.</p>${ctas}`);
  }
  const medals = ["🥇", "🥈", "🥉", "4.", "5."];
  const rows = d.arena.top
    .map(
      (p, i) => `
      <tr>
        <td width="34" style="padding:9px 0;border-top:1px solid #f0f1f3;font-size:16px;">${medals[i] ?? ""}</td>
        <td style="padding:9px 0;border-top:1px solid #f0f1f3;color:${INK};font-weight:700;">${esc(p.name)}</td>
        <td align="right" style="padding:9px 0;border-top:1px solid #f0f1f3;">${pill(p.gainPct)}</td>
      </tr>`
    )
    .join("");
  const stats = `<div style="font-size:13px;color:${MUTED};margin:12px 0 14px;">👥 <strong style="color:${INK};">${d.arena.totalPlayers}</strong> ${d.arena.totalPlayers === 1 ? "player" : "players"} &nbsp;·&nbsp; ⚔️ <strong style="color:${INK};">${d.arena.activeDuels}</strong> ${d.arena.activeDuels === 1 ? "duel" : "duels"} live right now</div>`;
  const body =
    d.arena.top.length > 0
      ? `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}</table>${stats}${ctas}`
      : `<p style="margin:0 0 4px;font-size:14px;color:${MUTED};line-height:1.55;">Nobody has made a trade yet, so the top spot is wide open. Be the first name on the board!</p>${stats}${ctas}`;
  return section("🏟️", "The NovaX Arena", body, "Top paper traders, ranked by % gain since signup");
}

function learnSection(d: DigestData, baseUrl: string): string {
  const q = d.quizOfTheDay;
  const letters = ["A", "B", "C", "D", "E"];
  const options = q.options
    .map(
      (o, i) => `
      <tr><td style="padding:4px 0;">
        <div style="border:1px solid ${LINE};border-radius:8px;padding:9px 12px;font-size:14px;color:${INK};"><strong style="color:${FAINT};">${letters[i]}</strong>&nbsp; ${esc(o)}</div>
      </td></tr>`
    )
    .join("");
  const inner = `
    <div style="background:#fff8e6;border-left:4px solid #f0b429;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
      <div style="font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:#a16f00;font-weight:800;">📖 Word of the day</div>
      <div style="font-size:18px;font-weight:800;color:${INK};margin:4px 0;">${esc(d.wordOfTheDay.term)}</div>
      <div style="font-size:14px;color:${MUTED};line-height:1.55;">${esc(d.wordOfTheDay.meaning)}</div>
    </div>

    <div style="font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:${FAINT};font-weight:800;margin-bottom:6px;">🧠 Quick quiz</div>
    <div style="font-size:15px;font-weight:700;color:${INK};margin-bottom:8px;line-height:1.4;">${esc(q.question)}</div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">${options}</table>
    <div style="background:#e7f8f0;border-radius:8px;padding:12px 14px;margin:12px 0 14px;font-size:13px;color:#0b6b49;line-height:1.5;">
      <strong>Answer: ${letters[q.answer]}) ${esc(q.options[q.answer])}.</strong> ${esc(q.explanation)}
    </div>
    ${button("Take the full 12-question quiz →", `${baseUrl}/academy`, "ghost")}

    <div style="background:#eef4ff;border-radius:10px;padding:14px 16px;margin-top:8px;">
      <div style="font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:#2f5fd0;font-weight:800;">💡 Tip of the day</div>
      <div style="font-size:14px;color:#25324d;margin-top:4px;line-height:1.55;">${esc(d.tipOfTheDay)}</div>
    </div>`;
  return section("🎓", "Crypto Class", inner, "A minute of learning, free with every issue");
}

function newsSection(d: DigestData): string {
  if (d.news.length === 0) return "";
  const nowMs = new Date(d.generatedAt).getTime();
  const cards = d.news
    .map((n) => {
      const ago = timeAgo(n.publishedAt, nowMs);
      return `
      <tr><td style="padding:14px 0;border-top:1px solid #f0f1f3;">
        <div style="font-size:11px;color:${FAINT};font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">${esc(n.source)}${ago ? ` &middot; ${ago}` : ""}</div>
        <a href="${safeUrl(n.url)}" style="color:${INK};font-weight:800;text-decoration:none;font-size:16px;line-height:1.35;">${esc(n.title)}</a>
        ${n.snippet ? `<p style="margin:6px 0 8px;color:${MUTED};font-size:13px;line-height:1.55;">${esc(n.snippet)}${n.snippet.length >= 160 ? "…" : ""}</p>` : ""}
        <a href="${safeUrl(n.url)}" style="color:#2f5fd0;font-size:13px;font-weight:700;text-decoration:none;">Read the story →</a>
      </td></tr>`;
    })
    .join("");
  return section("📰", "Top Headlines", `<table width="100%" cellpadding="0" cellspacing="0" role="presentation">${cards}</table>`, "Fresh from CoinDesk and CoinTelegraph");
}

function tryItSection(baseUrl: string): string {
  const inner = `
    <p style="margin:0 0 14px;font-size:14px;color:${MUTED};line-height:1.55;">NovaX is more than a price dashboard. Jump in:</p>
    ${button("🔥 Market heatmap", `${baseUrl}/heatmap`, "ghost")}${button("⚔️ Trading duels", `${baseUrl}/duels`, "ghost")}
    ${button("🏅 Badges &amp; levels", `${baseUrl}/achievements`, "ghost")}${button("🎓 Crypto Academy", `${baseUrl}/academy`, "ghost")}
    ${button("💱 Currency converter", `${baseUrl}/currency`, "ghost")}`;
  return section("✨", "Try This On NovaX", inner);
}

// ---------- full email ----------

export function renderDigestEmailHtml(digest: DigestData, unsubscribeUrl: string, baseUrl: string): string {
  const site = baseUrl.replace(/\/+$/, "");
  const summary = buildSummary(digest);
  const head = headline(digest);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${esc(head)}</title>
</head>
<body style="margin:0;padding:0;background:#eceef2;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#eceef2;">${esc(head)}. ${esc(summary)}${"&nbsp;&zwnj;".repeat(40)}</div>
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" bgcolor="#eceef2" style="background:#eceef2;">
    <tr><td align="center" style="padding:16px 8px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" bgcolor="#ffffff" style="max-width:620px;background:#ffffff;border-radius:16px;overflow:hidden;">

        <tr>
          <td bgcolor="#0b0e13" style="background:#0b0e13;padding:28px 24px 26px;">
            <div style="white-space:nowrap;"><span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;background:#10b981;color:#000;font-weight:800;border-radius:7px;font-size:15px;">N</span>
              <span style="color:#ffffff;font-weight:800;font-size:18px;vertical-align:middle;margin-left:8px;">NovaX</span>
              <span style="color:#8b95a5;font-size:13px;vertical-align:middle;margin-left:6px;">Crypto Digest</span></div>
            <div style="color:#8b95a5;font-size:12px;margin-top:8px;">${esc(formatDate(digest.generatedAt))}</div>
            <div style="color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;margin-top:18px;">${esc(head)}</div>
            <div style="color:#b4bcc8;font-size:14px;line-height:1.6;margin-top:10px;">${esc(summary)}</div>
            <div style="margin-top:18px;">${button("Open NovaX →", site, "gold")}${button("Practice trading", `${site}/trade`, "ghost")}</div>
          </td>
        </tr>

        ${statsSection(digest)}
        ${fearGreedSection(digest)}
        ${marketMoodSection(digest)}
        ${moversSection(digest)}
        ${trendingSection(digest)}
        ${snapshotSection(digest)}
        ${dominanceSection(digest)}
        ${fiatSection(digest)}
        ${arenaSection(digest, site)}
        ${learnSection(digest, site)}
        ${newsSection(digest)}
        ${tryItSection(site)}

        <tr><td style="padding:28px 24px 8px;"></td></tr>
        <tr>
          <td bgcolor="#f7f8fa" style="background:#f7f8fa;padding:20px 24px;color:${FAINT};font-size:12px;line-height:1.7;">
            <div style="margin-bottom:8px;">
              <a href="${safeUrl(site)}" style="color:${MUTED};">NovaX</a> &nbsp;·&nbsp;
              <a href="${safeUrl(site + "/about")}" style="color:${MUTED};">About</a> &nbsp;·&nbsp;
              <a href="${safeUrl(site + "/privacy")}" style="color:${MUTED};">Privacy</a> &nbsp;·&nbsp;
              <a href="${safeUrl(site + "/terms")}" style="color:${MUTED};">Terms</a>
            </div>
            Market data via CoinGecko, alternative.me, Binance &amp; Coinbase. Exchange rates via the European Central Bank. News via CoinDesk &amp; CoinTelegraph.<br />
            Trading on NovaX is simulated with play money. Nothing here is financial advice.<br />
            You're getting this because you subscribed to the NovaX Crypto Digest. <a href="${safeUrl(unsubscribeUrl)}" style="color:${MUTED};">Unsubscribe</a>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// Plain-text twin of the email, for clients that don't show HTML and to
// help the message look like a real newsletter to spam filters.
export function renderDigestEmailText(digest: DigestData, unsubscribeUrl: string, baseUrl: string): string {
  const site = baseUrl.replace(/\/+$/, "");
  const lines: string[] = [];
  const hr = "------------------------------------------------";

  lines.push(`NOVAX CRYPTO DIGEST - ${formatDate(digest.generatedAt)}`, "", headline(digest), "", buildSummary(digest), "");

  if (digest.fearGreed) {
    const fg = digest.fearGreed;
    lines.push(hr, "FEAR & GREED INDEX", `${fg.value}/100 - ${fg.classification}`);
    if (fg.yesterday) lines.push(`Yesterday: ${fg.yesterday.value} (${fg.yesterday.classification})`);
    if (fg.lastWeek) lines.push(`Last week: ${fg.lastWeek.value} (${fg.lastWeek.classification})`);
    if (fg.lastMonth) lines.push(`Last month: ${fg.lastMonth.value} (${fg.lastMonth.classification})`);
    lines.push("");
  }

  if (digest.gainers.length > 0) {
    lines.push(hr, "TOP GAINERS (24H)");
    for (const t of digest.gainers) lines.push(`${t.symbol.padEnd(6)} $${formatPrice(t.lastPrice).padEnd(10)} ${signed(t.priceChangePercent)}`);
    lines.push("", "TOP LOSERS (24H)");
    for (const t of digest.losers) lines.push(`${t.symbol.padEnd(6)} $${formatPrice(t.lastPrice).padEnd(10)} ${signed(t.priceChangePercent)}`);
    lines.push("");
  }

  if (digest.trending.length > 0) {
    lines.push(hr, "TRENDING SEARCHES");
    for (const t of digest.trending) lines.push(`${t.name} (${t.symbol})${t.changePct == null ? "" : " " + signed(t.changePct, 1)}`);
    lines.push("");
  }

  if (digest.fiat) {
    lines.push(hr, "DOLLAR CHECK");
    for (const r of digest.fiat.rates) lines.push(`$1 = ${r.perUsd.toLocaleString("en-US", { maximumFractionDigits: 3 })} ${r.code}`);
    lines.push("");
  }

  if (digest.arena) {
    lines.push(hr, "THE NOVAX ARENA", `${digest.arena.totalPlayers} players, ${digest.arena.activeDuels} duels live`);
    digest.arena.top.forEach((p, i) => lines.push(`${i + 1}. ${p.name} ${signed(p.gainPct)}`));
    lines.push(`Leaderboard: ${site}/leaderboard`, `Challenge someone: ${site}/duels`, "");
  }

  const q = digest.quizOfTheDay;
  lines.push(hr, "CRYPTO CLASS", `Word of the day - ${digest.wordOfTheDay.term}: ${digest.wordOfTheDay.meaning}`, "", `Quick quiz: ${q.question}`);
  q.options.forEach((o, i) => lines.push(`  ${"ABCDE"[i]}) ${o}`));
  lines.push(`Answer: ${"ABCDE"[q.answer]}) ${q.options[q.answer]}. ${q.explanation}`, "", `Tip: ${digest.tipOfTheDay}`, `Full quiz: ${site}/academy`, "");

  if (digest.news.length > 0) {
    lines.push(hr, "TOP HEADLINES");
    for (const n of digest.news) lines.push(`* ${n.title} (${n.source})`, `  ${n.url}`);
    lines.push("");
  }

  lines.push(hr, `Open NovaX: ${site}`, "Trading on NovaX is simulated with play money. Nothing here is financial advice.", `Unsubscribe: ${unsubscribeUrl}`);
  return lines.join("\n");
}
