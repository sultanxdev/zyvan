// ─────────────────────────────────────────────────────────────
// Zyvan SDK — API Keys Resource
// Manages project-scoped machine API keys for server-side access.
// ─────────────────────────────────────────────────────────────

import { Resource } from './base';
import type { ApiKey, CreateApiKeyInput, CreatedApiKey } from './types';

export class ApiKeysResource extends Resource {
  /**
   * List API keys configured for the active project (prefixes only; raw secrets are never returned).
   *
   * @throws {AuthenticationError} If the API key is invalid
   * @throws {AuthorizationError} If lacking 'api-keys:manage' scope
   */
  public async list(): Promise<ApiKey[]> {
    const res = await this.httpGet<{ data: ApiKey[] }>('/v1/api-keys');
    return res.data;
  }

  /**
   * Create a new scoped API key. The returned `rawKey` is shown only once.
   *
   * @throws {ValidationError} If name or scopes are invalid
   * @throws {AuthenticationError} If the API key is invalid
   * @throws {AuthorizationError} If lacking 'api-keys:manage' scope
   */
  public async create(input: CreateApiKeyInput): Promise<CreatedApiKey> {
    if (!input?.name?.trim()) {
      throw new Error('API key name is required');
    }
    if (!Array.isArray(input.scopes) || input.scopes.length === 0) {
      throw new Error('At least one API key scope is required');
    }

    const res = await this.httpPost<{ data: CreatedApiKey }>('/v1/api-keys', input);
    return res.data;
  }

  /**
   * Immediately revoke an API key.
   *
   * @throws {NotFoundError} If the API key does not exist
   * @throws {AuthenticationError} If the API key is invalid
   * @throws {AuthorizationError} If lacking 'api-keys:manage' scope
   */
  public async revoke(id: string): Promise<void> {
    if (!id?.trim()) {
      throw new Error('API key ID is required');
    }
    await this.httpDelete(`/v1/api-keys/${encodeURIComponent(id.trim())}`);
  }
}
