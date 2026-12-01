"use strict";
// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Retry Service
//
// Classifies failures, calculates exponential backoff with
// jitter, and determines whether to retry or move to DLQ.
//
// Strategy:
//   5xx / timeout / network → retryable
//   4xx (except 429)        → terminal
//   429                     → retryable (rate limited)
//
// Backoff: min(baseDelay * 2^attempt + jitter, maxDelay)
// ─────────────────────────────────────────────────────────────
Object.defineProperty(exports, "__esModule", { value: true });
exports.RETRY_TIERS = exports.MAX_RETRY_ATTEMPTS = exports.getRetryTier = void 0;
exports.classifyFailure = classifyFailure;
exports.shouldRetry = shouldRetry;
exports.calculateBackoff = calculateBackoff;
exports.parseRetryPolicy = parseRetryPolicy;
const queue_1 = require("@zyvan/queue");
Object.defineProperty(exports, "getRetryTier", { enumerable: true, get: function () { return queue_1.getRetryTier; } });
Object.defineProperty(exports, "MAX_RETRY_ATTEMPTS", { enumerable: true, get: function () { return queue_1.MAX_RETRY_ATTEMPTS; } });
Object.defineProperty(exports, "RETRY_TIERS", { enumerable: true, get: function () { return queue_1.RETRY_TIERS; } });
const DEFAULT_POLICY = {
    maxAttempts: queue_1.MAX_RETRY_ATTEMPTS,
    baseDelay: 1,
    maxDelay: 3600,
};
/**
 * Classify whether a failure outcome is retryable.
 *
 * Retryable: 5xx, timeout, network error, 429
 * Terminal: 4xx (except 429), invalid request
 */
function classifyFailure(outcome, statusCode) {
    // Timeout and network errors are always retryable
    if (outcome === 'timeout' || outcome === 'error') {
        return 'retryable';
    }
    // No status code → network failure → retryable
    if (statusCode === null) {
        return 'retryable';
    }
    // 429 Too Many Requests → retryable
    if (statusCode === 429) {
        return 'retryable';
    }
    // 5xx → retryable
    if (statusCode >= 500) {
        return 'retryable';
    }
    // 4xx (except 429) → terminal — don't blindly retry
    if (statusCode >= 400 && statusCode < 500) {
        return 'terminal';
    }
    return 'retryable';
}
/**
 * Determine if we should retry based on attempt count and max.
 */
function shouldRetry(attemptCount, policy = {}) {
    const maxAttempts = policy.maxAttempts || DEFAULT_POLICY.maxAttempts;
    return attemptCount < maxAttempts;
}
/**
 * Calculate the delay before the next retry attempt.
 * Uses exponential backoff with jitter.
 *
 * delay = min(baseDelay * 2^attempt + jitter, maxDelay)
 * jitter = random(0, baseDelay)
 */
function calculateBackoff(attemptNumber, policy = {}) {
    const baseDelay = policy.baseDelay || DEFAULT_POLICY.baseDelay;
    const maxDelay = policy.maxDelay || DEFAULT_POLICY.maxDelay;
    // Exponential: baseDelay * 2^attempt
    const exponentialDelay = baseDelay * Math.pow(2, attemptNumber - 1);
    // Add jitter: random between 0 and baseDelay
    const jitter = Math.random() * baseDelay;
    // Cap at maxDelay
    const delaySeconds = Math.min(exponentialDelay + jitter, maxDelay);
    // Return milliseconds
    return Math.round(delaySeconds * 1000);
}
/**
 * Parse a retry policy from a destination's JSON config,
 * falling back to defaults for missing fields.
 */
function parseRetryPolicy(raw) {
    return {
        maxAttempts: raw?.maxAttempts || DEFAULT_POLICY.maxAttempts,
        baseDelay: raw?.baseDelay || DEFAULT_POLICY.baseDelay,
        maxDelay: raw?.maxDelay || DEFAULT_POLICY.maxDelay,
    };
}
//# sourceMappingURL=retry-service.js.map