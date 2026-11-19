import { config } from "@/chatbot/config";

// Simple per-IP limit to cap API spend from a single visitor or bot.
const hits = new Map<string, { count: number; resetAt: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) if (entry.resetAt < now) hits.delete(key);
}, 60_000).unref();

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

export function rateLimit(ip: string): { ok: true } | { ok: false; message: string } {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return { ok: true };
  }
  if (++entry.count > config.rateLimitPerMinute) {
    return { ok: false, message: "Too many messages. Please wait a minute and try again." };
  }
  return { ok: true };
}
