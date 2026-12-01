// Re-export unified SSRF-safe webhook HTTP delivery client from @zyvan/crypto
import { sendSignedWebhook } from '@zyvan/crypto';
import type { WebhookRequest, WebhookResult } from '@zyvan/crypto';

export type { WebhookRequest, WebhookResult };

export async function sendWebhook(req: WebhookRequest): Promise<WebhookResult> {
  return sendSignedWebhook(req);
}
