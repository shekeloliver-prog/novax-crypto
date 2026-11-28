import { NextResponse } from "next/server";
import {
  buildDigest,
  buildDigestSubject,
  renderDigestEmailHtml,
  renderDigestEmailText,
} from "@/lib/newsletter";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendDigestEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Look at the digest without sending it to subscribers or touching the
// "last sent" timer. Needs the same CRON_SECRET as the send route:
//   /api/newsletter/preview?secret=...                      -> the email, in the browser
//   /api/newsletter/preview?secret=...&format=text          -> the plain-text version
//   /api/newsletter/preview?secret=...&send_to=you@mail.com -> send ONE test copy to that address
export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const baseUrl = process.env.PUBLIC_BASE_URL ?? url.origin;
  const unsubscribeUrl = `${baseUrl}/subscribe`;

  try {
    const digest = await buildDigest();
    const html = renderDigestEmailHtml(digest, unsubscribeUrl, baseUrl);
    const text = renderDigestEmailText(digest, unsubscribeUrl, baseUrl);

    const sendTo = url.searchParams.get("send_to");
    if (sendTo) {
      if (!EMAIL_RE.test(sendTo)) {
        return NextResponse.json({ error: "send_to must be a valid email address." }, { status: 400 });
      }
      await sendDigestEmail(sendTo, buildDigestSubject(digest), html, { text, unsubscribeUrl });
      return NextResponse.json({ sent: true, to: sendTo, subject: buildDigestSubject(digest) });
    }

    if (url.searchParams.get("format") === "text") {
      return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Couldn't build the digest." },
      { status: 502 }
    );
  }
}
