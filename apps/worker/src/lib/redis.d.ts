import Redis from 'ioredis';
export declare function getRedisClient(): Redis | null;
export declare function setRedisClientForTesting(client: any): void;
export declare function disconnectRedis(): Promise<void>;
//# sourceMappingURL=redis.d.ts.map