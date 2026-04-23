import { getDb } from "@/lib/db";
import { rateLimitByIP } from "@/lib/rate-limit";
import { timingSafeEqual } from "crypto";

export async function POST(req: Request) {
  const limited = rateLimitByIP(req, "collect-email", { windowMs: 60_000, max: 5 });
  if (limited) return limited;

  let body: { email?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { email } = body;

  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Invalid email address." }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const sql = getDb();
  const result = await sql`
    INSERT INTO emails (email, ip_address) VALUES (${email}, ${ip})
    ON CONFLICT (email) DO NOTHING
    RETURNING email
  `;

  if (result.length === 0) {
    return Response.json({ ok: true, message: "Already subscribed." });
  }

  return Response.json({ ok: true });
}

export async function GET(req: Request) {
  const secret = req.headers.get("x-admin-secret");
  const expected = process.env.ADMIN_SECRET;
  if (
    !secret ||
    !expected ||
    secret.length !== expected.length ||
    !timingSafeEqual(Buffer.from(secret), Buffer.from(expected))
  ) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sql = getDb();
  const rows = await sql`SELECT email, created_at FROM emails WHERE unsubscribed = FALSE ORDER BY created_at DESC`;
  const emails = rows.map((r) => r.email);
  return Response.json({ emails, count: emails.length });
}
