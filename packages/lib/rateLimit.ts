import { type LimitOptions, Ratelimit, type RatelimitResponse } from "@unkey/ratelimit";
import { isIpInBanListString } from "./getIP";
import logger from "./logger";

const log = logger.getSubLogger({ prefix: ["RateLimit"] });

export { type RatelimitResponse };

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export const API_KEY_RATE_LIMIT = 30;

const LIMITS = {
  core: { limit: 10, duration: MINUTE },
  instantMeeting: { limit: 1, duration: 10 * MINUTE },
  common: { limit: 200, duration: MINUTE },
  forcedSlowMode: { limit: 1, duration: MINUTE / 2 },
  api: { limit: API_KEY_RATE_LIMIT, duration: MINUTE },
  ai: { limit: 20, duration: DAY },
  sms: { limit: 50, duration: 5 * MINUTE },
  smsMonth: { limit: 250, duration: 30 * DAY },
};

type RateLimitingType = keyof typeof LIMITS;

export type RateLimitHelper = {
  rateLimitingType?: RateLimitingType;
  identifier: string;
  opts?: LimitOptions;
  /**
   * Using a callback instead of a regular return to provide headers even
   * when the rate limit is reached and an error is thrown.
   **/
  onRateLimiterResponse?: (response: RatelimitResponse) => void;
};

const MAX_WINDOWS_BEFORE_CLEANUP = 10_000;
// ponytail: counters live in this process and reset on restart, which is enough for one container.
// Running several needs shared counters: set UNKEY_ROOT_KEY.
const windows = new Map<string, { used: number; reset: number }>();

function limitInMemory(type: RateLimitingType, identifier: string, cost = 1): RatelimitResponse {
  const { limit, duration } = LIMITS[type];
  const now = Date.now();
  const key = `${type}:${identifier}`;
  let current = windows.get(key);

  if (!current || current.reset <= now) {
    if (windows.size >= MAX_WINDOWS_BEFORE_CLEANUP) {
      windows.forEach((window, windowKey) => {
        if (window.reset <= now) windows.delete(windowKey);
      });
    }
    current = { used: 0, reset: now + duration };
    windows.set(key, current);
  }

  current.used += cost;
  return {
    success: current.used <= limit,
    limit,
    remaining: Math.max(0, limit - current.used),
    reset: current.reset,
  };
}

export function rateLimiter() {
  const { UNKEY_ROOT_KEY, NEXT_PUBLIC_IS_E2E } = process.env;

  return async ({
    rateLimitingType = "core",
    identifier,
    opts,
  }: RateLimitHelper): Promise<RatelimitResponse> => {
    const type = isIpInBanListString(identifier) ? "forcedSlowMode" : rateLimitingType;

    if (!UNKEY_ROOT_KEY) {
      // E2E runs sign up and book far more than 10 times a minute from a single IP
      if (NEXT_PUBLIC_IS_E2E) return { success: true, limit: 10, remaining: 999, reset: 0 };
      return limitInMemory(type, identifier, opts?.cost);
    }

    return new Ratelimit({
      rootKey: UNKEY_ROOT_KEY,
      namespace: type,
      ...LIMITS[type],
      timeout: {
        fallback: { success: true, limit: 10, remaining: 999, reset: 0 },
        ms: 5000,
      },
      onError: (err, failedIdentifier) => {
        log.error("Unkey rate limiter encountered unknown error", {
          error: err.message,
          stack: err.stack,
          identifier: failedIdentifier,
          timestamp: new Date().toISOString(),
        });
        return { success: true, limit: 10, remaining: 999, reset: 0 };
      },
    }).limit(identifier, opts);
  };
}
