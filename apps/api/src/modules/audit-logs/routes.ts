// ─────────────────────────────────────────────────────────────
// Zyvan API — Audit Logs Controller & Routes
// Exposes cursor-paginated security & administrative audit logs
// strictly scoped to the caller's organization.
// ─────────────────────────────────────────────────────────────

import { Router, Request, Response, NextFunction } from 'express';
import { getPrismaClient } from '@zyvan/db';
import { authorize } from '../../middleware/authorize';

export async function listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const paramOrgId = req.params.id;
    if (paramOrgId && paramOrgId !== orgId) {
      res.status(403).json({
        code: 'authorization_denied',
        message: 'Cannot access audit logs for another organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    const prisma = getPrismaClient();
    const limit = Math.min(Math.max(parseInt((req.query.limit as string) || '50', 10) || 50, 1), 100);
    const cursor = (req.query.cursor as string) || undefined;
    const action = (req.query.action as string) || undefined;
    const resourceType = (req.query.resourceType as string) || undefined;

    const where: Record<string, unknown> = { organizationId: orgId };
    if (action) where.action = action;
    if (resourceType) where.resourceType = resourceType;

    const rows = await prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    if (hasMore) rows.pop();

    res.json({
      data: rows,
      pagination: {
        nextCursor: hasMore ? rows[rows.length - 1].id : null,
        hasMore,
      },
    });
  } catch (err) {
    next(err);
  }
}

const router = Router();
router.get('/', authorize('audit_logs:read'), listAuditLogs);

export { router as auditLogRoutes };
