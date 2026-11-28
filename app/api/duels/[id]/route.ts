import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { activateDuel, closePendingDuel, ensureExtraSchema, getDuelById } from "@/lib/dbExtra";
import { getSessionUserId } from "@/lib/auth";
import { getPriceMap, valueUsers } from "@/lib/valuation";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Unknown duel." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action !== "accept" && action !== "decline" && action !== "cancel") {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  try {
    await ensureSchema();
    await ensureExtraSchema();

    const duel = await getDuelById(id);
    if (!duel || (duel.challenger_id !== userId && duel.opponent_id !== userId)) {
      return NextResponse.json({ error: "Unknown duel." }, { status: 404 });
    }
    if (duel.status !== "pending") {
      return NextResponse.json({ error: "That challenge is no longer pending." }, { status: 409 });
    }

    if (action === "cancel") {
      if (duel.challenger_id !== userId) {
        return NextResponse.json({ error: "Only the challenger can cancel." }, { status: 403 });
      }
      await closePendingDuel(id, "cancelled");
      return NextResponse.json({ ok: true });
    }

    if (duel.opponent_id !== userId) {
      return NextResponse.json({ error: "Only the challenged player can respond." }, { status: 403 });
    }

    if (action === "decline") {
      await closePendingDuel(id, "declined");
      return NextResponse.json({ ok: true });
    }

    const values = await valueUsers([duel.challenger_id, duel.opponent_id], await getPriceMap());
    const started = await activateDuel(id, values.get(duel.challenger_id) ?? 0, values.get(duel.opponent_id) ?? 0);
    if (!started) return NextResponse.json({ error: "That challenge is no longer pending." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("duel action failed:", err);
    const message = err instanceof Error && err.message.startsWith("Live prices") ? err.message : "Something went wrong.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
