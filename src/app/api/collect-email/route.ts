import { put, list } from "@vercel/blob";

export async function POST(req: Request) {
  const { email } = await req.json();

  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Invalid email address." }, { status: 400 });
  }

  // Load existing emails, add new one, save back
  const existing = await loadEmails();
  if (existing.includes(email)) {
    return Response.json({ ok: true, message: "Already subscribed." });
  }

  existing.push(email);

  await put("emails.json", JSON.stringify(existing, null, 2), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/json",
  });

  return Response.json({ ok: true });
}

export async function GET() {
  const emails = await loadEmails();
  return Response.json({ emails, count: emails.length });
}

async function loadEmails(): Promise<string[]> {
  try {
    const { blobs } = await list({ prefix: "emails.json" });
    if (blobs.length === 0) return [];
    const res = await fetch(blobs[0].url, { cache: "no-store" });
    return await res.json();
  } catch {
    return [];
  }
}
