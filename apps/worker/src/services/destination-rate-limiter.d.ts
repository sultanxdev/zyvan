export interface RateLimitResult {
    allowed: boolean;
    currentCount: number;
}
export declare const DEFAULT_RATE_LIMIT_PER_SEC = 50;
/**
 * Check if the destination has capacity within the sliding 1-second window.
 */
export declare function checkRateLimit(destinationId: string, limitPerSecond?: number): Promise<RateLimitResult>;
//# sourceMappingURL=destination-rate-limiter.d.ts.map