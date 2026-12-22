// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Sandbox Inbox Resource
// Provision ephemeral webhook receiver URLs for testing payloads,
// simulated HTTP error codes, latency, and HMAC signature headers.
// ─────────────────────────────────────────────────────────────

import { Resource } from './base';
import type {
  SandboxInbox,
  CreateSandboxInboxInput,
  UpdateSandboxInboxInput,
} from './types';

export class SandboxResource extends Resource {
  /**
   * Provision a new ephemeral sandbox webhook receiver inbox.
   */
  public async create(input?: CreateSandboxInboxInput): Promise<SandboxInbox> {
    const res = await this.httpPost<{ data: SandboxInbox }>('/v1/sandbox/inboxes', input ?? {});
    return res.data;
  }

  /**
   * Fetch sandbox inbox configuration and captured incoming HTTP requests.
   */
  public async get(token: string): Promise<SandboxInbox> {
    if (!token?.trim()) {
      throw new Error('Sandbox inbox token is required');
    }
    const res = await this.httpGet<{ data: SandboxInbox }>(
      `/v1/sandbox/inboxes/${encodeURIComponent(token.trim())}`
    );
    return res.data;
  }

  /**
   * Update simulated HTTP response status, delay (0–10000ms), or body for an inbox.
   */
  public async update(token: string, input: UpdateSandboxInboxInput): Promise<SandboxInbox> {
    if (!token?.trim()) {
      throw new Error('Sandbox inbox token is required');
    }
    const res = await this.httpPatch<{ data: SandboxInbox }>(
      `/v1/sandbox/inboxes/${encodeURIComponent(token.trim())}`,
      input ?? {}
    );
    return res.data;
  }

  /**
   * Clear all captured requests from a sandbox inbox.
   */
  public async clearRequests(token: string): Promise<void> {
    if (!token?.trim()) {
      throw new Error('Sandbox inbox token is required');
    }
    await this.httpDelete(`/v1/sandbox/inboxes/${encodeURIComponent(token.trim())}/requests`);
  }
}
