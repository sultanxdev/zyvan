// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Usage Analytics Resource
// Fetches aggregated delivery throughput, percentiles, and DLQ counts.
// ─────────────────────────────────────────────────────────────

import { Resource } from './base';
import type { UsageFilterInput, UsageSummary } from './types';

export class UsageResource extends Resource {
  public async get(filters?: UsageFilterInput): Promise<UsageSummary> {
    const query: Record<string, string | undefined> = {};
    if (filters?.projectId) query.projectId = filters.projectId.trim();
    if (filters?.from) query.from = filters.from;
    if (filters?.to) query.to = filters.to;
    if (filters?.interval) query.interval = filters.interval;

    const res = await this.httpGet<{ data: UsageSummary }>('/v1/usage', { query });
    return res.data;
  }
}
