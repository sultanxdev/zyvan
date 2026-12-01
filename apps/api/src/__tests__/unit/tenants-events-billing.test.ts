import { describe, it, expect } from 'vitest';
import { matchesEventTypeSubscription } from '../../modules/events/service';
import { PLANS, getPlanDefinition } from '../../modules/billing/plans';

describe('SaaS Feature Contracts: Subscriptions & Billing Plans', () => {
  describe('matchesEventTypeSubscription', () => {
    it('matches all events when subscription array is empty or wildcard *', () => {
      expect(matchesEventTypeSubscription('invoice.paid', [])).toBe(true);
      expect(matchesEventTypeSubscription('order.created', ['*'])).toBe(true);
    });

    it('matches exact event types and prefix wildcards', () => {
      expect(matchesEventTypeSubscription('invoice.paid', ['invoice.paid'])).toBe(true);
      expect(matchesEventTypeSubscription('invoice.payment_failed', ['invoice.*'])).toBe(true);
      expect(matchesEventTypeSubscription('order.created', ['invoice.*'])).toBe(false);
      expect(matchesEventTypeSubscription('invoicing.started', ['invoice.*'])).toBe(false);
    });
  });

  describe('Billing Plan Definitions', () => {
    it('defines developer, scale, and enterprise quotas consistently', () => {
      expect(PLANS.developer.monthlyDeliveries).toBe(100_000);
      expect(PLANS.developer.maxDestinations).toBe(10);
      expect(PLANS.scale.monthlyDeliveries).toBe(2_500_000);
      expect(PLANS.scale.maxDestinations).toBeNull();
      expect(getPlanDefinition('unknown').id).toBe('developer');
      expect(getPlanDefinition('scale').id).toBe('scale');
    });
  });
});
