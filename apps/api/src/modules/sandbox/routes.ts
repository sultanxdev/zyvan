// ─────────────────────────────────────────────────────────────
// Zyvan API — Built-In Webhook Sandbox Inbox ("Webhook Inspector")
// Allows developers to spin up ephemeral webhook receiver URLs,
// configure status/latency responses, and inspect live HMAC headers.
// ─────────────────────────────────────────────────────────────

import crypto from 'node:crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { getPrismaClient } from '@zyvan/db';
import { CreateSandboxInboxSchema, UpdateSandboxInboxSchema } from '@zyvan/validation';
import { verifySignature } from '@zyvan/crypto';
import { config } from '../../config';

const managementRouter = Router();
const receiverRouter = Router();

function buildReceiverUrl(token: string, req: Request): string {
  const host = req.get('host');
  const proto = req.protocol || 'http';
  const base = config.betterAuthUrl || (host ? `${proto}://${host}` : `http://localhost:${config.port}`);
  return `${base.replace(/\/+$/, '')}/sandbox/${token}`;
}

/**
 * POST /v1/sandbox/inboxes
 * Create an ephemeral webhook receiver inbox (works with optional session/API key or anonymous docs tools).
 */
managementRouter.post('/inboxes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = CreateSandboxInboxSchema.parse(req.body || {});
    const prisma = getPrismaClient();
    const token = `sbx_${crypto.randomBytes(12).toString('hex')}`;
    const signingSecret = input.signingSecret ?? `whsec_sbx_${crypto.randomBytes(16).toString('hex')}`;
    const expiresAt = new Date(Date.now() + input.ttlHours * 60 * 60 * 1000);

    const inbox = await prisma.sandboxInbox.create({
      data: {
        token,
        organizationId: req.auth?.organizationId || null,
        projectId: req.auth?.projectId || null,
        name: input.name,
        responseStatus: input.responseStatus,
        responseDelayMs: input.responseDelayMs,
        responseBody: input.responseBody,
        signingSecret,
        expiresAt,
      },
    });

    res.status(201).json({
      data: {
        id: inbox.id,
        token: inbox.token,
        name: inbox.name,
        receiverUrl: buildReceiverUrl(inbox.token, req),
        responseStatus: inbox.responseStatus,
        responseDelayMs: inbox.responseDelayMs,
        responseBody: inbox.responseBody,
        signingSecret: inbox.signingSecret,
        expiresAt: inbox.expiresAt,
        createdAt: inbox.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /v1/sandbox/inboxes/:token
 * Fetch sandbox inbox config and captured HTTP requests.
 */
managementRouter.get('/inboxes/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = getPrismaClient();
    const token = req.params.token as string;
    const inbox = await prisma.sandboxInbox.findUnique({
      where: { token },
      include: {
        requests: {
          orderBy: { receivedAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!inbox || inbox.expiresAt < new Date()) {
      res.status(404).json({
        code: 'not_found',
        message: 'Sandbox inbox not found or expired',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({
      data: {
        id: inbox.id,
        token: inbox.token,
        name: inbox.name,
        receiverUrl: buildReceiverUrl(inbox.token, req),
        responseStatus: inbox.responseStatus,
        responseDelayMs: inbox.responseDelayMs,
        responseBody: inbox.responseBody,
        signingSecret: inbox.signingSecret,
        expiresAt: inbox.expiresAt,
        requests: inbox.requests,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /v1/sandbox/inboxes/:token
 * Configure simulated response code, delay ms, or body.
 */
managementRouter.patch('/inboxes/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = UpdateSandboxInboxSchema.parse(req.body || {});
    const prisma = getPrismaClient();
    const token = req.params.token as string;

    const existing = await prisma.sandboxInbox.findUnique({ where: { token } });
    if (!existing) {
      res.status(404).json({
        code: 'not_found',
        message: 'Sandbox inbox not found',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    const updated = await prisma.sandboxInbox.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.responseStatus !== undefined ? { responseStatus: input.responseStatus } : {}),
        ...(input.responseDelayMs !== undefined ? { responseDelayMs: input.responseDelayMs } : {}),
        ...(input.responseBody !== undefined ? { responseBody: input.responseBody } : {}),
        ...(input.signingSecret !== undefined ? { signingSecret: input.signingSecret } : {}),
      },
    });

    res.json({
      data: {
        ...updated,
        receiverUrl: buildReceiverUrl(updated.token, req),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /v1/sandbox/inboxes/:token/requests
 * Clear captured requests in a sandbox inbox.
 */
managementRouter.delete('/inboxes/:token/requests', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = getPrismaClient();
    const token = req.params.token as string;
    const inbox = await prisma.sandboxInbox.findUnique({ where: { token } });
    if (!inbox) {
      res.status(404).json({
        code: 'not_found',
        message: 'Sandbox inbox not found',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    await prisma.sandboxRequest.deleteMany({ where: { inboxId: inbox.id } });
    res.json({ message: 'Captured sandbox requests cleared' });
  } catch (err) {
    next(err);
  }
});

/**
 * ALL /sandbox/:token
 * Public webhook receiver endpoint capturing inbound webhook payloads and verifying Zyvan HMAC headers.
 */
receiverRouter.all('/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prisma = getPrismaClient();
    const token = req.params.token as string;

    const inbox = await prisma.sandboxInbox.findUnique({ where: { token } });
    if (!inbox || inbox.expiresAt < new Date()) {
      res.status(404).json({ error: 'Sandbox inbox not found or expired' });
      return;
    }

    const rawBody =
      typeof req.body === 'string'
        ? req.body
        : Buffer.isBuffer(req.body)
          ? req.body.toString('utf8')
          : JSON.stringify(req.body ?? {});

    const sigHeader = (req.headers['x-zyvan-signature'] as string | undefined) || null;
    const tsHeader = (req.headers['x-zyvan-timestamp'] as string | undefined) || null;

    let signatureVerified: boolean | null = null;
    if (inbox.signingSecret && sigHeader && tsHeader) {
      const tsNum = parseInt(tsHeader, 10);
      if (!Number.isNaN(tsNum)) {
        signatureVerified = verifySignature(inbox.signingSecret, rawBody, sigHeader, tsNum);
      }
    }

    await prisma.sandboxRequest.create({
      data: {
        inboxId: inbox.id,
        method: req.method,
        path: req.originalUrl,
        headers: req.headers as Record<string, string>,
        body: rawBody,
        query: req.query as Record<string, string>,
        signatureHeader: sigHeader,
        timestampHeader: tsHeader,
        signatureVerified,
        respondedStatus: inbox.responseStatus,
      },
    });

    if (inbox.responseDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(inbox.responseDelayMs, 10000)));
    }

    res.status(inbox.responseStatus);
    try {
      const parsed = JSON.parse(inbox.responseBody);
      res.json(parsed);
    } catch {
      res.type('text/plain').send(inbox.responseBody);
    }
  } catch (err) {
    next(err);
  }
});

export { managementRouter as sandboxManagementRoutes, receiverRouter as sandboxReceiverRoutes };
