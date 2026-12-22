# `@zyvan/sdk`

Official zero-dependency TypeScript & Node.js client SDK for [Zyvan](https://zyvan.dev) webhook delivery infrastructure.

## Installation

```bash
pnpm add @zyvan/sdk
# or
npm install @zyvan/sdk
```

## Quickstart

```ts
import { ZyvanClient, webhooks, WebhookVerificationError } from '@zyvan/sdk';

const zyvan = new ZyvanClient({
  apiKey: process.env.ZYVAN_API_KEY!,
  baseUrl: process.env.ZYVAN_API_URL || 'https://api.zyvan.dev',
  projectId: process.env.ZYVAN_PROJECT_ID,
});

// Send an idempotent event
const receipt = await zyvan.events.send({
  type: 'invoice.paid',
  tenantId: 'cust_acme',
  idempotencyKey: 'inv_1024_paid',
  payload: { invoiceId: 'inv_1024', amountCents: 4900, currency: 'USD' },
});
console.log(receipt.event_id, receipt.status);

// Verify incoming webhooks over exact raw bytes
export function verifyInbound(rawBody: string | Buffer, headers: Headers) {
  try {
    return webhooks.constructEvent({
      payload: rawBody,
      headers,
      secret: process.env.ZYVAN_WEBHOOK_SECRET!,
      toleranceSec: 300,
    });
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      throw new Error(`Invalid signature: ${err.code}`);
    }
    throw err;
  }
}
```

## Resources

| Resource | Methods |
| :--- | :--- |
| `zyvan.events` | `send`, `list`, `get`, `replay` |
| `zyvan.destinations` | `create`, `list`, `get`, `update`, `delete`, `pause`, `resume`, `test`, `rotateSecret` |
| `zyvan.deliveries` | `list` |
| `zyvan.deadLetters` | `list`, `getSummary`, `get`, `replay`, `replayBulk`, `dismiss`, `dismissBulk`, `resolve`, `resolveBulk` |
| `zyvan.tenants` | `create`, `list`, `get`, `update`, `delete` |
| `zyvan.projects` | `list`, `get`, `create`, `update` |
| `zyvan.apiKeys` | `list`, `create`, `revoke` |
| `zyvan.usage` | `get` |
| `zyvan.sandbox` | `create`, `get`, `update`, `clearRequests` |
| `webhooks` | `verify`, `verifyOrThrow`, `constructEvent` |

## License

MIT
