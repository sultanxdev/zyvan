import { describe, it, expect } from 'vitest';
import { getOpenApiSpec } from '../../lib/openapi';

describe('OpenAPI 3.1 Specification Contract', () => {
  it('generates valid OpenAPI 3.1 schema with all core v1 endpoints', () => {
    const spec = getOpenApiSpec('https://api.zyvan.dev');
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.servers[0].url).toBe('https://api.zyvan.dev');

    const expectedPaths = [
      '/health',
      '/ready',
      '/openapi.json',
      '/v1/projects',
      '/v1/tenants',
      '/v1/destinations',
      '/v1/destinations/{id}/test',
      '/v1/destinations/{id}/rotate-secret',
      '/v1/events',
      '/v1/events/{id}',
      '/v1/dead-letters',
      '/v1/dead-letters/summary',
      '/v1/dead-letters/{id}/replay',
      '/v1/usage',
      '/v1/audit-logs',
      '/v1/billing/plans',
      '/v1/sandbox/inboxes',
    ];

    for (const p of expectedPaths) {
      expect(spec.paths).toHaveProperty(p);
    }
  });
});
