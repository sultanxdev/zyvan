// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Plan-Based Retention Cleanup Job
// Periodically prunes expired historical events whose dead-letter
// items are resolved/dismissed or nonexistent, respecting each
// organization's plan retention window (7d / 30d / 90d).
// ─────────────────────────────────────────────────────────────

import { getPrismaClient } from '@zyvan/db';

const PLAN_RETENTION_DAYS: Record<string, number> = {
  developer: 7,
  scale: 30,
  enterprise: 90,
};

export async function runRetentionPass(logger: any): Promise<number> {
  const prisma = getPrismaClient();
  let totalPruned = 0;

  try {
    const orgs = await prisma.organization.findMany({
      select: { id: true, plan: true },
    });

    for (const org of orgs) {
      const days = PLAN_RETENTION_DAYS[org.plan] ?? 7;
      const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      // Remove only closed dead-letter references on aged events so FK Restrict never blocks cleanup
      await prisma.deadLetter.deleteMany({
        where: {
          organizationId: org.id,
          status: { in: ['resolved', 'dismissed'] },
          event: { createdAt: { lt: cutoff } },
        },
      });

      const deleted = await prisma.event.deleteMany({
        where: {
          organizationId: org.id,
          createdAt: { lt: cutoff },
          deadLetters: { none: {} },
        },
      });

      totalPruned += deleted.count;
    }

    // Also prune expired ephemeral sandbox inboxes
    await prisma.sandboxInbox.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    if (totalPruned > 0) {
      logger.info({ prunedEvents: totalPruned }, 'Retention cleanup pass completed');
    }
  } catch (err) {
    logger.warn({ err }, 'Retention cleanup pass skipped or failed');
  }

  return totalPruned;
}

export function startRetentionScheduler(logger: any, intervalMs = 6 * 60 * 60 * 1000): NodeJS.Timeout {
  const timer = setInterval(() => {
    void runRetentionPass(logger);
  }, intervalMs);
  timer.unref?.();
  return timer;
}
