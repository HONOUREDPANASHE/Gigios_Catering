type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();
let globalBucket: Bucket = { count: 0, reset: 0 };

const WINDOW_MS = 10 * 60 * 1000;
const PER_IP = 20;
const GLOBAL_MAX = 80;

export function rateLimit(ip: string): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const now = Date.now();
  if (buckets.size > 5000) buckets.clear();
  const key = ip.slice(0, 64) || "unknown";
  const current = buckets.get(key);
  if (!current || current.reset < now) {
    buckets.set(key, { count: 1, reset: now + WINDOW_MS });
  } else {
    current.count += 1;
    if (current.count > PER_IP) {
      return {
        ok: false,
        retryAfterSeconds: Math.max(1, Math.ceil((current.reset - now) / 1000)),
      };
    }
  }

  if (globalBucket.reset < now) {
    globalBucket = { count: 1, reset: now + WINDOW_MS };
  } else {
    globalBucket.count += 1;
    if (globalBucket.count > GLOBAL_MAX) {
      return {
        ok: false,
        retryAfterSeconds: Math.max(1, Math.ceil((globalBucket.reset - now) / 1000)),
      };
    }
  }
  return { ok: true };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "local";
}
