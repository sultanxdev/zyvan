// ─────────────────────────────────────────────────────────────
// Zyvan API — Tenant Routes
// Real project-scoped end-customer tenant CRUD for per-customer
// routing, concurrency, and rate isolation.
// ─────────────────────────────────────────────────────────────

import { Router } from 'express';
import { authorize } from '../../middleware/authorize';
import * as controller from './controller';

const router = Router();

router.post('/', authorize('tenants:manage'), controller.createTenant);
router.get('/', authorize('tenants:read'), controller.listTenants);
router.get('/:id', authorize('tenants:read'), controller.getTenant);
router.patch('/:id', authorize('tenants:manage'), controller.updateTenant);
router.delete('/:id', authorize('tenants:manage'), controller.deleteTenant);

export { router as tenantRoutes };
