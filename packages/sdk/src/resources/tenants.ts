// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Tenants Resource
// Manages project-scoped end-customer tenants for per-tenant
// webhook routing, rate limiting, and concurrency isolation.
// ─────────────────────────────────────────────────────────────

import { Resource } from './base';
import type {
  Tenant,
  CreateTenantInput,
  UpdateTenantInput,
  TenantListInput,
} from './types';

export class TenantsResource extends Resource {
  public async create(input: CreateTenantInput): Promise<Tenant> {
    if (!input?.externalId || !input?.name) {
      throw new Error('Tenant externalId and name are required');
    }

    const res = await this.httpPost<{ data: Tenant }>('/v1/tenants', input, {
      projectId: input.projectId?.trim(),
    });
    return res.data;
  }

  public async list(filters?: TenantListInput): Promise<Tenant[]> {
    const query: Record<string, string | undefined> = {};
    if (filters?.projectId) {
      query.projectId = filters.projectId.trim();
    }
    const res = await this.httpGet<{ data: Tenant[] }>('/v1/tenants', { query });
    return res.data;
  }

  public async get(idOrExternalId: string): Promise<Tenant> {
    if (!idOrExternalId?.trim()) {
      throw new Error('Tenant identifier is required');
    }
    const res = await this.httpGet<{ data: Tenant }>(
      `/v1/tenants/${encodeURIComponent(idOrExternalId.trim())}`
    );
    return res.data;
  }

  public async update(idOrExternalId: string, input: UpdateTenantInput): Promise<Tenant> {
    if (!idOrExternalId?.trim()) {
      throw new Error('Tenant identifier is required');
    }
    const res = await this.httpPatch<{ data: Tenant }>(
      `/v1/tenants/${encodeURIComponent(idOrExternalId.trim())}`,
      input
    );
    return res.data;
  }

  public async delete(idOrExternalId: string): Promise<void> {
    if (!idOrExternalId?.trim()) {
      throw new Error('Tenant identifier is required');
    }
    await this.httpDelete(`/v1/tenants/${encodeURIComponent(idOrExternalId.trim())}`);
  }
}
