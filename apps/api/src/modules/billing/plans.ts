// ─────────────────────────────────────────────────────────────
// Zyvan Billing Plans & Quotas
// ─────────────────────────────────────────────────────────────

export type PlanId = 'developer' | 'scale' | 'enterprise';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  description: string;
  priceMonthlyUsd: number | null;
  priceAnnualUsd: number | null;
  monthlyDeliveries: number | null; // null = unlimited / custom
  maxDestinations: number | null;
  maxRetries: number;
  retentionDays: number;
  features: string[];
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  developer: {
    id: 'developer',
    name: 'Developer',
    description: 'For prototyping and personal webhook workflows',
    priceMonthlyUsd: 0,
    priceAnnualUsd: 0,
    monthlyDeliveries: 100_000,
    maxDestinations: 10,
    maxRetries: 3,
    retentionDays: 7,
    features: [
      'Up to 100,000 deliveries / month',
      '10 active destinations',
      '3-tier automatic retries',
      '7-day delivery log & payload retention',
      'HMAC-SHA256 signing & SSRF protection',
    ],
  },
  scale: {
    id: 'scale',
    name: 'Scale',
    description: 'For production SaaS teams shipping webhooks to customers',
    priceMonthlyUsd: 49,
    priceAnnualUsd: 39,
    monthlyDeliveries: 2_500_000,
    maxDestinations: null,
    maxRetries: 5,
    retentionDays: 30,
    features: [
      'Up to 2,500,000 deliveries / month',
      'Unlimited destinations & customer tenants',
      '5-tier exponential backoff retries',
      '30-day searchable logs & bulk DLQ replay',
      'Team RBAC roles & audit log retention',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Dedicated throughput, custom SLAs, and compliance controls',
    priceMonthlyUsd: null,
    priceAnnualUsd: null,
    monthlyDeliveries: null,
    maxDestinations: null,
    maxRetries: 8,
    retentionDays: 90,
    features: [
      'Custom delivery throughput & dedicated queues',
      '90-day+ compliance retention',
      'Custom SLA & static egress IPs',
      'Priority engineering support',
    ],
  },
};

export function getPlanDefinition(planId?: string | null): PlanDefinition {
  if (planId === 'scale' || planId === 'enterprise' || planId === 'developer') {
    return PLANS[planId];
  }
  return PLANS.developer;
}
