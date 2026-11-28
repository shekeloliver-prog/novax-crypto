// Shared by the newsletter routes: the CRON_SECRET can be sent as a Bearer
// token (Vercel Cron does this automatically) or as ?secret=... in the URL so
// it can be tested straight from a browser.
export function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = req.headers.get("authorization");
  const secretParam = new URL(req.url).searchParams.get("secret");
  return auth === `Bearer ${secret}` || secretParam === secret;
}
