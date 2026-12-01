// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Destination Circuit Breaker
// Tracks consecutive failed deliveries in Redis and auto-pauses
// persistently broken destinations while notifying org owners/admins.
// ─────────────────────────────────────────────────────────────

import { getPrismaClient } from '@zyvan/db';
import { sendEmail, buildCircuitBreakerAlertEmail } from '@zyvan/email';
import { getRedisClient } from '../lib/redis';

export const CIRCUIT_BREAKER_THRESHOLD = 100;
const CB_TTL_SECONDS = 24 * 60 * 60;

export async function recordDestinationSuccess(destinationId: string): Promise<void> {
  try {
    const redis = getRedisClient();
    if (!redis || redis.status !== 'ready') return;
    await redis.del(`zyvan:cb:failures:${destinationId}`);
  } catch {
    // Non-fatal
  }
}

export async function recordDestinationFailure(params: {
  destinationId: string;
  destinationUrl: string;
  organizationId: string;
  organizationName: string;
  logger: any;
}): Promise<boolean> {
  try {
    const redis = getRedisClient();
    if (!redis || redis.status !== 'ready') return false;

    const key = `zyvan:cb:failures:${params.destinationId}`;
    const count = await redis.incr(key);
    await redis.expire(key, CB_TTL_SECONDS);

    if (count < CIRCUIT_BREAKER_THRESHOLD) {
      return false;
    }

    const prisma = getPrismaClient();
    await prisma.destination.update({
      where: { id: params.destinationId },
      data: {
        active: false,
        disabledReason: 'circuit_breaker_open',
      },
    });
    await redis.del(key);

    params.logger.warn(
      { destinationId: params.destinationId, consecutiveFailures: count },
      'Circuit breaker tripped — destination automatically paused'
    );

    // Notify org owners & admins (best-effort)
    const admins = await prisma.member.findMany({
      where: {
        organizationId: params.organizationId,
        role: { in: ['owner', 'admin'] },
      },
      include: { user: { select: { email: true } } },
    });

    const recipients = admins.map((m) => m.user.email).filter(Boolean);
    if (recipients.length > 0) {
      const content = buildCircuitBreakerAlertEmail({
        organizationName: params.organizationName,
        destinationUrl: params.destinationUrl,
        consecutiveFailures: count,
      });
      await sendEmail({ to: recipients, ...content });
    }

    return true;
  } catch {
    return false;
  }
}
