// ─────────────────────────────────────────────────────────────
// @zyvan/queue — Failure Classification & Exponential Backoff
// Shared retry policy math across API, Worker, and integration tests.
// ─────────────────────────────────────────────────────────────

import { MAX_RETRY_ATTEMPTS } from './topology';

export interface RetryPolicy {
  maxAttempts: number;
  baseDelay: number; // seconds
  maxDelay: number;  // seconds
}

const DEFAULT_POLICY: RetryPolicy = {
  maxAttempts: MAX_RETRY_ATTEMPTS,
  baseDelay: 1,
  maxDelay: 3600,
};

/**
 * Classify whether a failure outcome is retryable.
 *
 * Retryable: 5xx, timeout, network error, 429
 * Terminal: 4xx (except 429)
 */
export function classifyFailure(
  outcome: 'failed' | 'timeout' | 'error',
  statusCode: number | null
): 'retryable' | 'terminal' {
  if (outcome === 'timeout' || outcome === 'error') return 'retryable';
  if (statusCode === null) return 'retryable';
  if (statusCode === 429) return 'retryable';
  if (statusCode >= 500) return 'retryable';
  if (statusCode >= 400 && statusCode < 500) return 'terminal';
  return 'retryable';
}

/**
 * Determine if we should retry based on attempt count and maxAttempts.
 */
export function shouldRetry(
  attemptCount: number,
  policy: Partial<RetryPolicy> = {}
): boolean {
  const maxAttempts = policy.maxAttempts || DEFAULT_POLICY.maxAttempts;
  return attemptCount < maxAttempts;
}

/**
 * Calculate backoff delay in milliseconds using exponential backoff + jitter.
 */
export function calculateBackoff(
  attemptNumber: number,
  policy: Partial<RetryPolicy> = {}
): number {
  const baseDelay = policy.baseDelay || DEFAULT_POLICY.baseDelay;
  const maxDelay = policy.maxDelay || DEFAULT_POLICY.maxDelay;
  const exponentialDelay = baseDelay * Math.pow(2, attemptNumber - 1);
  const jitter = Math.random() * baseDelay;
  const delaySeconds = Math.min(exponentialDelay + jitter, maxDelay);
  return Math.round(delaySeconds * 1000);
}

/**
 * Parse a retry policy from a destination's JSON config,
 * falling back to defaults for missing fields.
 */
export function parseRetryPolicy(raw: any): RetryPolicy {
  return {
    maxAttempts: raw?.maxAttempts || DEFAULT_POLICY.maxAttempts,
    baseDelay: raw?.baseDelay || DEFAULT_POLICY.baseDelay,
    maxDelay: raw?.maxDelay || DEFAULT_POLICY.maxDelay,
  };
}
