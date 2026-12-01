import { getRetryTier, MAX_RETRY_ATTEMPTS, RETRY_TIERS } from '@zyvan/queue';
export { getRetryTier, MAX_RETRY_ATTEMPTS, RETRY_TIERS };
export interface RetryPolicy {
    maxAttempts: number;
    baseDelay: number;
    maxDelay: number;
}
/**
 * Classify whether a failure outcome is retryable.
 *
 * Retryable: 5xx, timeout, network error, 429
 * Terminal: 4xx (except 429), invalid request
 */
export declare function classifyFailure(outcome: 'failed' | 'timeout' | 'error', statusCode: number | null): 'retryable' | 'terminal';
/**
 * Determine if we should retry based on attempt count and max.
 */
export declare function shouldRetry(attemptCount: number, policy?: Partial<RetryPolicy>): boolean;
/**
 * Calculate the delay before the next retry attempt.
 * Uses exponential backoff with jitter.
 *
 * delay = min(baseDelay * 2^attempt + jitter, maxDelay)
 * jitter = random(0, baseDelay)
 */
export declare function calculateBackoff(attemptNumber: number, policy?: Partial<RetryPolicy>): number;
/**
 * Parse a retry policy from a destination's JSON config,
 * falling back to defaults for missing fields.
 */
export declare function parseRetryPolicy(raw: any): RetryPolicy;
//# sourceMappingURL=retry-service.d.ts.map