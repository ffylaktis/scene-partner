const requests = new Map<string, number[]>();

/**
 * Simple in-memory sliding-window rate limiter.
 * Returns null if allowed, or a Response if rate-limited.
 */
export function rateLimit(
  key: string,
  { windowMs = 60_000, max = 10 }: { windowMs?: number; max?: number } = {}
): Response | null {
  const now = Date.now();
  const timestamps = requests.get(key) ?? [];

  // Remove expired entries
  const valid = timestamps.filter((t) => now - t < windowMs);

  if (valid.length >= max) {
    return Response.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(windowMs / 1000)) } }
    );
  }

  valid.push(now);
  requests.set(key, valid);
  return null;
}

function getClientIP(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Rate limit by client IP. Returns null if allowed, or a 429 Response. */
export function rateLimitByIP(
  req: Request,
  route: string,
  opts?: { windowMs?: number; max?: number }
): Response | null {
  const ip = getClientIP(req);
  return rateLimit(`${route}:${ip}`, opts);
}
