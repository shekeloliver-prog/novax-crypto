import { ImageResponse } from "next/og";

export const dynamic = "force-static";

// The preview card shown when a NovaX link is shared (Google, WhatsApp,
// Discord, X, iMessage...).
export function GET() {
  const pill = (text: string) => (
    <div
      style={{
        display: "flex",
        padding: "10px 22px",
        borderRadius: 999,
        border: "2px solid #3f3f46",
        color: "#d4d4d8",
        fontSize: 28,
      }}
    >
      {text}
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 80px",
          background: "linear-gradient(135deg, #09090b 0%, #052e22 100%)",
          color: "#f4f4f5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 22,
              background: "#10b981",
              color: "#000",
              fontSize: 64,
              fontWeight: 800,
            }}
          >
            N
          </div>
          <div style={{ display: "flex", marginLeft: 28, fontSize: 84, fontWeight: 800 }}>NovaX</div>
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>
          Live crypto prices, paper trading and 1v1 trading duels
        </div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 30, color: "#a1a1aa" }}>
          Practice with free pretend money. No real funds involved.
        </div>
        <div style={{ display: "flex", marginTop: 40, gap: 16 }}>
          {pill("117 coins")}
          {pill("Leaderboard")}
          {pill("Crypto quiz")}
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
