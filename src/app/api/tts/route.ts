import { rateLimitByIP } from "@/lib/rate-limit";
import { put, list } from "@vercel/blob";

async function hashKey(text: string, voice: string): Promise<string> {
  const data = new TextEncoder().encode(`${voice}:${text}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getCached(key: string): Promise<string | null> {
  const { blobs } = await list({ prefix: `tts-cache/${key}` });
  return blobs.length > 0 ? blobs[0].downloadUrl : null;
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const limited = rateLimitByIP(req, "tts", { windowMs: 60_000, max: 30 });
  if (limited) return limited;

  let body: { text?: unknown; voice?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { text, voice = "alloy" } = body as { text?: string; voice?: string };

  if (!text || typeof text !== "string") {
    return Response.json({ error: "No text provided" }, { status: 400 });
  }

  // Check cache
  const cacheKey = await hashKey(text, voice);
  const cachedUrl = await getCached(cacheKey);
  if (cachedUrl) {
    const cached = await fetch(cachedUrl);
    return new Response(cached.body, {
      headers: { "Content-Type": "audio/mpeg" },
    });
  }

  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "tts-1",
      input: text,
      voice,
      response_format: "mp3",
    }),
  });

  if (!response.ok) {
    return Response.json(
      { error: "TTS generation failed" },
      { status: response.status }
    );
  }

  // Store in cache
  const audioBuffer = await response.arrayBuffer();
  await put(`tts-cache/${cacheKey}.mp3`, audioBuffer, {
    access: "private",
    addRandomSuffix: false,
    contentType: "audio/mpeg",
  });

  return new Response(audioBuffer, {
    headers: { "Content-Type": "audio/mpeg" },
  });
}
