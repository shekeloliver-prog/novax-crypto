import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { ensureExtraSchema } from "@/lib/dbExtra";
import { getSessionUserId } from "@/lib/auth";
import { QUIZ } from "@/lib/quiz";
import { grantAchievements } from "@/lib/achievementEngine";

export const runtime = "nodejs";

// Grades the quiz on the server and, for signed-in players, awards badges.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const answers: unknown = body?.answers;
  if (!Array.isArray(answers) || answers.length !== QUIZ.length) {
    return NextResponse.json({ error: "Invalid answers." }, { status: 400 });
  }

  const score = QUIZ.reduce((sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0), 0);
  const total = QUIZ.length;

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ score, total, signedIn: false, unlocked: [] });

  try {
    await ensureSchema();
    await ensureExtraSchema();
    const keys: string[] = [];
    if (score / total >= 0.7) keys.push("scholar");
    if (score === total) keys.push("quiz_master");
    const unlocked = await grantAchievements(userId, keys);
    return NextResponse.json({ score, total, signedIn: true, unlocked });
  } catch (err) {
    console.error("academy award failed:", err);
    return NextResponse.json({ score, total, signedIn: true, unlocked: [] });
  }
}
