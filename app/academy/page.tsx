"use client";

import { useState } from "react";
import Link from "next/link";
import { QUIZ } from "@/lib/quiz";
import type { Achievement } from "@/lib/achievements";

type Result = { score: number; total: number; signedIn: boolean; unlocked: Achievement[] };

export default function AcademyPage() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const question = QUIZ[index];
  const revealed = picked !== null;

  function handlePick(option: number) {
    if (revealed) return;
    setPicked(option);
  }

  async function submit(finalAnswers: number[]) {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/academy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't grade your quiz.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error — try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (picked === null) return;
    if (index + 1 < QUIZ.length) {
      setAnswers([...answers, picked]);
      setPicked(null);
      setIndex(index + 1);
      return;
    }
    // On the last question the answer stays selected until grading succeeds,
    // so a network error can simply be retried.
    submit([...answers, picked]);
  }

  function handleRestart() {
    setStarted(true);
    setIndex(0);
    setAnswers([]);
    setPicked(null);
    setResult(null);
    setError("");
  }

  if (result) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <main className="flex-1 px-4 sm:px-6 py-8 max-w-[640px] w-full mx-auto flex flex-col gap-4">
        <div className="border border-zinc-800 rounded-lg p-6 text-center flex flex-col gap-3">
          <div className="text-5xl">{pct === 100 ? "🧠" : pct >= 70 ? "🎓" : "📚"}</div>
          <h1 className="text-xl font-semibold text-zinc-100">
            You scored {result.score} / {result.total}
          </h1>
          <p className="text-sm text-zinc-400">
            {pct === 100
              ? "Perfect! You really know your crypto basics."
              : pct >= 70
                ? "Nice work. You've got a solid grasp of the basics."
                : "Good start. Read the explanations and try again to beat your score."}
          </p>

          {result.unlocked.length > 0 && (
            <div className="border border-emerald-500/30 bg-emerald-500/10 rounded-lg p-3 text-sm text-emerald-300">
              {result.unlocked.map((a) => (
                <div key={a.key}>
                  {a.emoji} Badge unlocked: <strong>{a.name}</strong>
                </div>
              ))}
            </div>
          )}
          {!result.signedIn && (
            <p className="text-xs text-zinc-500">
              <Link href="/trade" className="underline hover:text-zinc-300">
                Sign in
              </Link>{" "}
              before you take the quiz to earn badges for your score.
            </p>
          )}

          <div className="flex justify-center gap-2 mt-2">
            <button
              onClick={handleRestart}
              className="rounded-md bg-zinc-100 text-black font-medium px-4 py-2 text-sm hover:bg-white cursor-pointer"
            >
              Try again
            </button>
            <Link
              href="/trade"
              className="rounded-md border border-zinc-800 text-zinc-300 px-4 py-2 text-sm hover:bg-zinc-900"
            >
              Start trading
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="flex-1 px-4 sm:px-6 py-8 max-w-[640px] w-full mx-auto flex flex-col gap-4">
        <div className="border border-zinc-800 rounded-lg p-6 flex flex-col gap-3">
          <div className="text-4xl">🎓</div>
          <h1 className="text-xl font-semibold text-zinc-100">Crypto Academy</h1>
          <p className="text-sm text-zinc-400">
            {QUIZ.length} questions on the basics: blockchains, wallets, trading terms, and staying safe. After each
            answer you&apos;ll see why it&apos;s right. Score 70% for the Scholar badge, or ace it for Quiz Master.
          </p>
          <button
            onClick={() => setStarted(true)}
            className="self-start rounded-md bg-emerald-500 text-black font-semibold px-5 py-2 text-sm hover:bg-emerald-400 cursor-pointer"
          >
            Start the quiz
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 sm:px-6 py-8 max-w-[640px] w-full mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>
          Question {index + 1} of {QUIZ.length}
        </span>
        <span>Crypto Academy</span>
      </div>
      <div className="h-1 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all"
          style={{ width: `${((index + (revealed ? 1 : 0)) / QUIZ.length) * 100}%` }}
        />
      </div>

      <div className="border border-zinc-800 rounded-lg p-5 flex flex-col gap-4">
        <h2 className="text-base font-semibold text-zinc-100">{question.question}</h2>
        <div className="flex flex-col gap-2">
          {question.options.map((option, i) => {
            const isAnswer = i === question.answer;
            const isPicked = i === picked;
            let style = "border-zinc-800 text-zinc-300 hover:bg-zinc-900";
            if (revealed && isAnswer) style = "border-emerald-500 bg-emerald-500/10 text-emerald-200";
            else if (revealed && isPicked) style = "border-red-500 bg-red-500/10 text-red-200";
            else if (revealed) style = "border-zinc-900 text-zinc-600";
            return (
              <button
                key={option}
                onClick={() => handlePick(i)}
                disabled={revealed}
                className={`text-left rounded-md border px-3 py-2.5 text-sm cursor-pointer disabled:cursor-default ${style}`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {revealed && (
          <div className="text-sm text-zinc-300 border-t border-zinc-800 pt-3">
            <strong className={picked === question.answer ? "text-emerald-400" : "text-red-400"}>
              {picked === question.answer ? "Correct! " : "Not quite. "}
            </strong>
            {question.explanation}
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}

        {revealed && (
          <button
            onClick={handleNext}
            disabled={submitting}
            className="self-start rounded-md bg-zinc-100 text-black font-medium px-4 py-2 text-sm hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            {index + 1 < QUIZ.length ? "Next question" : submitting ? "Grading…" : "See my score"}
          </button>
        )}
      </div>
    </main>
  );
}
