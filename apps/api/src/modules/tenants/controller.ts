// ─────────────────────────────────────────────────────────────
// Zyvan API — Tenants Controller
// HTTP handlers for project-scoped end-customer tenant CRUD.
// ─────────────────────────────────────────────────────────────

import { Request, Response, NextFunction } from 'express';
import { CreateTenantSchema, UpdateTenantSchema } from '@zyvan/validation';
import * as tenantService from './service';

export async function createTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.auth as any).projectId || (req.headers['x-project-id'] as string);
    const parsed = CreateTenantSchema.parse(req.body);
    const tenant = await tenantService.createTenant(orgId, parsed, req.auth?.userId, projectId);
    res.status(201).json({ data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function listTenants(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.query.projectId as string) || (req.auth as any).projectId;
    const tenants = await tenantService.listTenants(orgId, projectId);
    res.json({ data: tenants });
  } catch (err) {
    next(err);
  }
}

export async function getTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.query.projectId as string) || (req.auth as any).projectId;
    const tenant = await tenantService.getTenant(req.params.id as string, orgId, projectId);
    if (!tenant) {
      res.status(404).json({
        code: 'not_found',
        message: 'Tenant not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    res.json({ data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function updateTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.query.projectId as string) || (req.auth as any).projectId;
    const parsed = UpdateTenantSchema.parse(req.body);
    const tenant = await tenantService.updateTenant(
      req.params.id as string,
      orgId,
      parsed,
      req.auth?.userId,
      projectId
    );
    if (!tenant) {
      res.status(404).json({
        code: 'not_found',
        message: 'Tenant not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    res.json({ data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function deleteTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orgId = req.auth!.organizationId;
    const projectId = (req.query.projectId as string) || (req.auth as any).projectId;
    const deleted = await tenantService.deleteTenant(
      req.params.id as string,
      orgId,
      req.auth?.userId,
      projectId
    );
    if (!deleted) {
      res.status(404).json({
        code: 'not_found',
        message: 'Tenant not found in this organization',
        request_id: req.requestId || 'unknown',
        details: {},
      });
      return;
    }
    res.json({ message: 'Tenant deleted successfully' });
  } catch (err) {
    next(err);
  }
}
