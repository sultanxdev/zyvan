// ─────────────────────────────────────────────────────────────
// Zyvan API — Billing Routes & Stripe Webhook Handler
// ─────────────────────────────────────────────────────────────

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireSession, requirePermission } from '../../auth/guards';
import { config } from '../../config';
import { PLANS } from './plans';
import * as billingService from './service';

const CheckoutSchema = z.object({
  billingCycle: z.enum(['monthly', 'annual']).optional().default('monthly'),
});

const router = Router();

/** Public plan catalog */
router.get('/plans', (_req: Request, res: Response) => {
  res.json({ data: Object.values(PLANS) });
});

/** Organization billing summary & current monthly usage */
router.get(
  '/subscription',
  requireSession,
  requirePermission('organizations', 'read'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await billingService.getBillingSummary(req.auth!.organizationId);
      res.json({ data: summary });
    } catch (err) {
      next(err);
    }
  }
);

/** Create Stripe Checkout session */
router.post(
  '/checkout',
  requireSession,
  requirePermission('organizations', 'update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = CheckoutSchema.parse(req.body || {});
      const returnUrl = config.clientOrigin || 'http://localhost:3000';
      const session = await billingService.createCheckoutSession(
        req.auth!.organizationId,
        parsed.billingCycle,
        returnUrl
      );
      res.json({ data: session });
    } catch (err) {
      next(err);
    }
  }
);

/** Create Stripe Billing Portal session */
router.post(
  '/portal',
  requireSession,
  requirePermission('organizations', 'update'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const returnUrl = config.clientOrigin || 'http://localhost:3000';
      const portal = await billingService.createPortalSession(req.auth!.organizationId, returnUrl);
      res.json({ data: portal });
    } catch (err) {
      next(err);
    }
  }
);

export async function stripeWebhookHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = req.headers['stripe-signature'] as string | undefined;
    await billingService.processStripeWebhook(rawBody, sig);
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
}

export { router as billingRoutes };
