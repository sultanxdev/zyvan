# `@zyvan/cli`

Official zero-dependency command-line interface for [Zyvan](https://zyvan.dev).

## Installation

```bash
pnpm add -g @zyvan/cli
# or
npm install -g @zyvan/cli
```

## Commands

```bash
# Save credentials to ~/.zyvan/config.json (0600 permissions)
zyvan login --api-key zyvan_live_... --base-url https://api.zyvan.dev --project <uuid>

# Inspect active CLI configuration (key masked)
zyvan whoami

# Trigger an idempotent event
zyvan trigger invoice.paid --tenant cust_acme --data '{"amount":4900}'

# Inspect or replay events
zyvan events list [--status delivered|retrying|dead_letter] [--limit 20]
zyvan events get <eventId>
zyvan events replay <eventId>

# Inspect or test destinations
zyvan destinations list
zyvan destinations test <destinationId>

# Triage the Dead-Letter Queue
zyvan dlq list [--status open|replaying|resolved|dismissed]
zyvan dlq summary
zyvan dlq replay <deadLetterId>
zyvan dlq dismiss <deadLetterId> [--reason "Duplicate test event"]
zyvan dlq resolve <deadLetterId> --note "Fixed downstream endpoint"

# Forward sandbox webhooks straight to localhost
zyvan listen --forward-to http://localhost:3000/api/webhooks [--interval-ms 1500]
```

## License

MIT
