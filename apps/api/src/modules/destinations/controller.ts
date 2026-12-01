// ─────────────────────────────────────────────────────────────
// Zyvan API — Destination Controller
// HTTP request parsing, validation, and response formatting
// Scoped to Organization for multi-tenant isolation.
// ─────────────────────────────────────────────────────────────

import { Request, Response, NextFunction } from 'express';
import {
  CreateDestinationSchema,
  UpdateDestinationSchema,
  RotateSecretSchema,
} from '@zyvan/validation';
import { getPrismaClient } from '@zyvan/db';
import * as destinationService from './service';

export async function createDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const parsed = CreateDestinationSchema.parse(req.body);

    let projectId =
      parsed.projectId ||
      (req.body.projectId as string) ||
      (req.auth as any).projectId ||
      (req.headers['x-project-id'] as string);

    if (!projectId) {
      const prisma = getPrismaClient();
      const firstProject = await prisma.project.findFirst({
        where: { organizationId: orgId },
        orderBy: { createdAt: 'asc' },
      });
      projectId = firstProject?.id;
    }

    if (!projectId) {
      res.status(400).json({
        code: 'invalid_request',
        message: 'A project is required before creating a destination',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    const destination = await destinationService.createDestination(
      orgId,
      projectId,
      parsed.url,
      parsed.secret,
      parsed.retryPolicy,
      parsed.rateLimit,
      {
        name: parsed.name,
        eventTypes: parsed.eventTypes,
        tenantId: parsed.tenantId,
        concurrencyLimit: parsed.concurrencyLimit,
        actorUserId: req.auth?.userId,
      }
    );

    res.status(201).json({ data: destination });
  } catch (err: any) {
    if (err.code === 'not_found') {
      res.status(404).json({
        code: 'not_found',
        message: err.message,
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    if (err.code === 'invalid_request') {
      res.status(400).json({
        code: 'invalid_request',
        message: err.message,
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    next(err);
  }
}

export async function listDestinations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.query.projectId as string) || (req.auth as any).projectId;
    const destinations = await destinationService.listDestinations(orgId, projectId);
    res.json({ data: destinations });
  } catch (err) {
    next(err);
  }
}

export async function getDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const destination = await destinationService.getDestination(req.params.id as string, orgId);

    if (!destination) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ data: destination });
  } catch (err) {
    next(err);
  }
}

export async function updateDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const parsed = UpdateDestinationSchema.parse(req.body);
    const destination = await destinationService.updateDestination(
      req.params.id as string,
      orgId,
      parsed
    );

    if (!destination) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ data: destination });
  } catch (err: any) {
    if (err.code === 'invalid_request') {
      res.status(400).json({
        code: 'invalid_request',
        message: err.message,
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    next(err);
  }
}

export async function pauseDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const destination = await destinationService.pauseDestination(req.params.id as string, orgId);

    if (!destination) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ data: destination, message: 'Destination paused' });
  } catch (err) {
    next(err);
  }
}

export async function resumeDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const destination = await destinationService.resumeDestination(req.params.id as string, orgId);

    if (!destination) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ data: destination, message: 'Destination resumed' });
  } catch (err) {
    next(err);
  }
}

export async function deleteDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const deleted = await destinationService.deleteDestination(
      req.params.id as string,
      orgId,
      req.auth?.userId
    );

    if (!deleted) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ message: 'Destination deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function rotateDestinationSecret(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const parsed = RotateSecretSchema.parse(req.body || {});
    const rotated = await destinationService.rotateDestinationSecret(
      req.params.id as string,
      orgId,
      parsed.secret,
      req.auth?.userId
    );

    if (!rotated) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({
      data: rotated,
      message: 'Signing secret rotated. Store this secret safely — it is not displayed again.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /v1/destinations/:id/test
 * Perform a real SSRF-validated signed webhook ping against the destination URL.
 */
export async function testDestination(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const result = await destinationService.sendTestPing(req.params.id as string, orgId);

    if (!result) {
      res.status(404).json({
        code: 'not_found',
        message: 'Destination not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }

    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}
