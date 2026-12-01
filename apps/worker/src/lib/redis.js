"use strict";
// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Redis Client Manager
// Singleton Redis connection using ioredis for distributed
// concurrency slots and destination rate limiting.
// ─────────────────────────────────────────────────────────────
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisClient = getRedisClient;
exports.setRedisClientForTesting = setRedisClientForTesting;
exports.disconnectRedis = disconnectRedis;
const ioredis_1 = __importDefault(require("ioredis"));
let redisClient = null;
function getRedisClient() {
    if (!redisClient) {
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        try {
            redisClient = new ioredis_1.default(redisUrl, {
                maxRetriesPerRequest: 1,
                enableOfflineQueue: false,
                lazyConnect: false,
                retryStrategy: (times) => {
                    if (times > 3)
                        return null; // Stop retrying after 3 attempts
                    return Math.min(times * 100, 1000);
                },
            });
            redisClient.on('error', (_err) => {
                // Log suppressed to prevent noise when Redis is optionally inactive
            });
        }
        catch {
            redisClient = null;
        }
    }
    return redisClient;
}
function setRedisClientForTesting(client) {
    redisClient = client;
}
async function disconnectRedis() {
    if (redisClient) {
        try {
            await redisClient.quit();
        }
        catch {
            redisClient.disconnect();
        }
        redisClient = null;
    }
}
//# sourceMappingURL=redis.js.map