import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import {
  countOpenDuels,
  createDuel,
  ensureExtraSchema,
  findUsersByDisplayName,
  openDuelExistsBetween,
} from "@/lib/dbExtra";
import { getSessionUserId } from "@/lib/auth";
import { DURATION_OPTIONS_HOURS, loadDuelViews } from "@/lib/duels";

export const runtime = "nodejs";

const MAX_OPEN_DUELS = 5;

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  try {
    await ensureSchema();
    await ensureExtraSchema();
    return NextResponse.json({ duels: await loadDuelViews(userId) });
  } catch (err) {
    console.error("duels fetch failed:", err);
    return NextResponse.json({ error: "Failed to load duels." }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const opponentName = typeof body?.opponentName === "string" ? body.opponentName.trim() : "";
  const durationHours = Number(body?.durationHours);

  if (opponentName.length < 2) {
    return NextResponse.json({ error: "Enter the display name of the player you want to challenge." }, { status: 400 });
  }
  if (!DURATION_OPTIONS_HOURS.includes(durationHours)) {
    return NextResponse.json({ error: "Pick a duel length." }, { status: 400 });
  }

  try {
    await ensureSchema();
    await ensureExtraSchema();

    const matches = await findUsersByDisplayName(opponentName);
    if (matches.length === 0) {
      return NextResponse.json({ error: `No player named "${opponentName}" was found.` }, { status: 404 });
    }
    if (matches.length > 1) {
      return NextResponse.json(
        { error: "More than one player has that name, so it can't be used for a challenge yet." },
        { status: 409 }
      );
    }

    const opponentId = matches[0].id;
    if (opponentId === userId) {
      return NextResponse.json({ error: "You can't duel yourself." }, { status: 400 });
    }
    if (await openDuelExistsBetween(userId, opponentId)) {
      return NextResponse.json({ error: "You already have an open duel with that player." }, { status: 409 });
    }
    if ((await countOpenDuels(userId)) >= MAX_OPEN_DUELS || (await countOpenDuels(opponentId)) >= MAX_OPEN_DUELS) {
      return NextResponse.json(
        { error: `Each player can have at most ${MAX_OPEN_DUELS} open duels at a time.` },
        { status: 409 }
      );
    }

    const id = await createDuel(userId, opponentId, durationHours);
    return NextResponse.json({ id });
  } catch (err) {
    console.error("duel create failed:", err);
    return NextResponse.json({ error: "Couldn't send that challenge." }, { status: 502 });
  }
}
