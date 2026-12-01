import type { Context, MiddlewareHandler } from 'hono';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
  resetAt: number;
}

export interface SlidingWindowOptions {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}

export interface RateLimitRuleOptions {
  limit: number;
  windowMs: number;
  keyPrefix: string;
  trustProxy?: boolean;
  limiter?: SlidingWindowRateLimiter;
  skip?: (c: Context) => boolean;
}

interface NodeEnvIncoming {
  incoming?: {
    socket?: {
      remoteAddress?: unknown;
    };
  };
}

export function parsePositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function extractClientIp(c: Context, opts?: { trustProxy?: boolean }): string {
  const trustProxy = opts?.trustProxy ?? process.env.TRUST_PROXY !== 'false';
  if (trustProxy) {
    const cfIp = c.req.header('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;

    const forwarded = c.req.header('x-forwarded-for');
    if (forwarded) {
      const firstIp = forwarded.split(',')[0]?.trim();
      if (firstIp) return firstIp;
    }
  }

  const remote = (c.env as NodeEnvIncoming | undefined)?.incoming?.socket?.remoteAddress;
  if (typeof remote === 'string') {
    const trimmed = remote.trim();
    if (trimmed) return trimmed;
  }
  return '127.0.0.1';
}

export class SlidingWindowRateLimiter {
  readonly limit: number;
  readonly windowMs: number;
  readonly maxKeys: number;
  private readonly entries = new Map<string, number[]>();

  constructor(options: SlidingWindowOptions) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.maxKeys = options.maxKeys ?? 10_000;
  }

  private pruneKey(key: string, now: number): number[] | undefined {
    const cutoff = now - this.windowMs;
    let timestamps = this.entries.get(key);
    if (!timestamps) return undefined;
    let firstValid = 0;
    while (firstValid < timestamps.length && timestamps[firstValid] <= cutoff) {
      firstValid += 1;
    }
    if (firstValid > 0) {
      timestamps = timestamps.slice(firstValid);
    }
    this.entries.delete(key);
    if (timestamps.length > 0) {
      this.entries.set(key, timestamps);
      return timestamps;
    }
    return undefined;
  }

  check(key: string, now = Date.now()): RateLimitResult {
    return this.checkKeys([key], now);
  }

  checkKeys(keys: readonly string[], now = Date.now()): RateLimitResult {
    const uniqueKeys = [...new Set(keys.filter(Boolean))];
    if (this.limit <= 0 || uniqueKeys.length === 0) {
      return {
        allowed: true,
        limit: Math.max(0, this.limit),
        remaining: Math.max(0, this.limit),
        retryAfterSec: 0,
        resetAt: now + this.windowMs,
      };
    }

    let blockedResetAt = 0;
    const snapshots = uniqueKeys.map(key => ({ key, timestamps: this.pruneKey(key, now) }));
    for (const { timestamps } of snapshots) {
      if (timestamps && timestamps.length >= this.limit) {
        const resetAt = timestamps[0] + this.windowMs;
        if (resetAt > blockedResetAt) blockedResetAt = resetAt;
      }
    }

    if (blockedResetAt > 0) {
      const retryAfterSec = Math.max(1, Math.ceil((blockedResetAt - now) / 1000));
      return {
        allowed: false,
        limit: this.limit,
        remaining: 0,
        retryAfterSec,
        resetAt: blockedResetAt,
      };
    }

    let minRemaining = this.limit;
    let earliestResetAt = now + this.windowMs;
    for (const { key, timestamps } of snapshots) {
      const updated = timestamps ? [...timestamps, now] : [now];
      this.entries.delete(key);
      this.entries.set(key, updated);
      const rem = Math.max(0, this.limit - updated.length);
      if (rem < minRemaining) minRemaining = rem;
      const oldestReset = updated[0] + this.windowMs;
      if (oldestReset < earliestResetAt) earliestResetAt = oldestReset;
    }

    if (this.entries.size > this.maxKeys) {
      this.evictStale(now);
    }

    return {
      allowed: true,
      limit: this.limit,
      remaining: minRemaining,
      retryAfterSec: 0,
      resetAt: earliestResetAt,
    };
  }

  reset(): void {
    this.entries.clear();
  }

  private evictStale(now: number): void {
    const cutoff = now - this.windowMs;
    for (const [entryKey, timestamps] of this.entries) {
      let firstValid = 0;
      while (firstValid < timestamps.length && timestamps[firstValid] <= cutoff) {
        firstValid += 1;
      }
      if (firstValid >= timestamps.length) {
        this.entries.delete(entryKey);
      } else if (firstValid > 0) {
        this.entries.set(entryKey, timestamps.slice(firstValid));
      }
    }

    while (this.entries.size > this.maxKeys) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }
}

export function createRateLimitMiddleware(options: RateLimitRuleOptions): MiddlewareHandler {
  const limiter =
    options.limiter ??
    new SlidingWindowRateLimiter({
      limit: options.limit,
      windowMs: options.windowMs,
    });

  return async (c, next) => {
    if (options.limit <= 0 || options.skip?.(c)) {
      await next();
      return;
    }

    const ip = extractClientIp(c, { trustProxy: options.trustProxy });
    const result = limiter.check(`${options.keyPrefix}:${ip}`);

    c.header('X-RateLimit-Limit', String(result.limit));
    c.header('X-RateLimit-Remaining', String(result.remaining));
    c.header('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));

    if (!result.allowed) {
      c.header('Retry-After', String(result.retryAfterSec));
      return c.json({ error: 'rate_limited', retryAfterSec: result.retryAfterSec }, 429);
    }

    await next();
  };
}
