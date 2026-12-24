/**
 * Zero-dependency sliding-window in-memory rate limiter for Node.js APIs.
 */
export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  allow(clientKey: string, now = Date.now()): { allowed: boolean; remaining: number; retryAfterMs: number } {
    const cutoff = now - this.windowMs;
    const timestamps = (this.hits.get(clientKey) ?? []).filter((t) => t > cutoff);

    if (timestamps.length >= this.maxRequests) {
      const retryAfterMs = Math.max(0, timestamps[0] + this.windowMs - now);
      this.hits.set(clientKey, timestamps);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    timestamps.push(now);
    this.hits.set(clientKey, timestamps);
    return {
      allowed: true,
      remaining: this.maxRequests - timestamps.length,
      retryAfterMs: 0,
    };
  }
}
