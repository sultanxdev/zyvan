"use strict";
// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Destination Rate Limiter
//
// True sliding-window rate limiter using atomic Redis Sorted Sets:
// Evaluates exact requests within the preceding 1000ms window.
// Prevents boundary burst overflows against downstream webhook endpoints.
// ─────────────────────────────────────────────────────────────
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_RATE_LIMIT_PER_SEC = void 0;
exports.checkRateLimit = checkRateLimit;
const crypto_1 = __importDefault(require("crypto"));
const redis_1 = require("../lib/redis");
const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local windowStart = tonumber(ARGV[1])
local now = tonumber(ARGV[2])
local member = ARGV[3]
local windowMs = tonumber(ARGV[4])
local maxLimit = tonumber(ARGV[5])

-- Purge elements outside the sliding window
redis.call('ZREMRANGEBYSCORE', key, '-inf', windowStart)

-- Count elements currently in window
local currentCount = redis.call('ZCARD', key)

if currentCount < maxLimit then
  redis.call('ZADD', key, now, member)
  redis.call('PEXPIRE', key, windowMs * 2)
  return { 1, currentCount + 1 }
else
  return { 0, currentCount }
end
`;
exports.DEFAULT_RATE_LIMIT_PER_SEC = 50;
/**
 * Check if the destination has capacity within the sliding 1-second window.
 */
async function checkRateLimit(destinationId, limitPerSecond = exports.DEFAULT_RATE_LIMIT_PER_SEC) {
    const redis = (0, redis_1.getRedisClient)();
    if (!redis) {
        // If Redis is not available, fail open
        return { allowed: true, currentCount: 0 };
    }
    const rateKey = `dest:${destinationId}:rate:sliding`;
    const now = Date.now();
    const windowMs = 1000;
    const windowStart = now - windowMs;
    const member = `${now}:${crypto_1.default.randomUUID().slice(0, 8)}`;
    try {
        const [allowedNum, currentCount] = (await redis.eval(SLIDING_WINDOW_LUA, 1, rateKey, windowStart, now, member, windowMs, limitPerSecond));
        return {
            allowed: allowedNum === 1,
            currentCount,
        };
    }
    catch {
        // On Redis error, fail open
        return { allowed: true, currentCount: 0 };
    }
}
//# sourceMappingURL=destination-rate-limiter.js.map