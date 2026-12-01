// ─────────────────────────────────────────────────────────────
// Zyvan API — Express Application Entry Point
//
// Architecture:
//   Client → Express API (Auth/Validation/Idempotency)
//       → PostgreSQL (Source of Truth)
//       → RabbitMQ (Execution Layer)
//       → Workers (Delivery/Retry/DLQ)
// ─────────────────────────────────────────────────────────────

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { toNodeHandler } from 'better-auth/node';
import { auth } from '@zyvan/auth';
import { config, validateConfig } from './config';
import { logger } from './lib/logger';
import { connectRabbitMQ, disconnectRabbitMQ } from './lib/rabbitmq';
import { disconnectRedis } from './lib/redis';
import { metricsMiddleware, metricsRegistry, metricsAuthGuard } from './lib/metrics';
import { getOpenApiSpec } from './lib/openapi';
import { requestIdMiddleware } from './middleware/request-id';
import { createIpRateLimiter, createIdentityRateLimiter } from './middleware/rate-limit';
import { errorHandler } from './middleware/error-handler';
import { authenticate } from './middleware/authenticate';
import { requireSession } from './auth/guards';
import { healthRoutes } from './routes/health';
import { bootstrapRoutes } from './modules/bootstrap/routes';
import { authRoutes } from './modules/auth/routes';
import { organizationRoutes } from './modules/organizations/routes';
import { apiKeyRoutes } from './modules/api-keys/routes';
import { projectRoutes } from './modules/projects/routes';
import { tenantRoutes } from './modules/tenants/routes';
import { destinationRoutes } from './modules/destinations/routes';
import { eventRoutes } from './modules/events/routes';
import { deliveryRoutes } from './modules/deliveries/routes';
import { dlqRoutes } from './modules/dlq/routes';
import { replayRoutes } from './modules/replay/routes';
import { usageRoutes } from './modules/usage/routes';
import { auditLogRoutes } from './modules/audit-logs/routes';
import { billingRoutes, stripeWebhookHandler } from './modules/billing/routes';
import { sandboxManagementRoutes, sandboxReceiverRoutes } from './modules/sandbox/routes';
import { getPrismaClient, disconnectPrisma } from '@zyvan/db';
import { outboxReconciler } from './services/outbox-reconciler';

// ─── Validate Config ─────────────────────────────────────────

validateConfig();

// ─── Create Express App ──────────────────────────────────────

const app = express();

// ─── Global Middleware ───────────────────────────────────────

app.use(helmet());
app.use(
  cors({
    origin: Array.from(
      new Set([
        config.clientOrigin,
        config.docsOrigin,
        'http://localhost:3000',
        'http://localhost:3001',
      ])
    ),
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Project-Id',
      'X-Organization-Id',
      'X-Request-Id',
      'X-Tenant-Id',
      'Idempotency-Key',
    ],
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  })
);
app.use(cookieParser());
app.use(compression());

// Stripe webhook & Sandbox receiver must inspect raw request body bytes BEFORE express.json()
app.post('/v1/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), stripeWebhookHandler);
app.use('/sandbox', express.text({ type: '*/*', limit: '1mb' }), sandboxReceiverRoutes);

// Better Auth handler mounted before JSON body parser for raw webhook/stream compatibility
app.all(['/api/auth', '/api/auth/*'], toNodeHandler(auth));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestIdMiddleware);

// ─── Request Logging ─────────────────────────────────────────

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(
      {
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
      },
      `${req.method} ${req.path} ${res.statusCode} ${duration}ms`
    );
  });
  next();
});

app.use(metricsMiddleware);

// ─── Trust Proxy & Rate Limiting ──────────────────────────────
app.set('trust proxy', 1);

const ipRateLimit = createIpRateLimiter({
  skip: (req) =>
    req.path === '/health' ||
    req.path === '/ready' ||
    req.path === '/openapi.json' ||
    req.path === '/v1' ||
    req.path === '/metrics',
});
const identityRateLimit = createIdentityRateLimiter();
const authenticated = [authenticate, identityRateLimit];

app.use(ipRateLimit);

// ─── Routes ──────────────────────────────────────────────────

// Health & readiness (no auth required)
app.use('/', healthRoutes);

// OpenAPI 3.1 Specification (public developer contract)
app.get('/openapi.json', (req, res) => {
  const host = req.get('host');
  const proto = req.protocol || 'http';
  const serverUrl = host ? `${proto}://${host}` : config.betterAuthUrl;
  res.json(getOpenApiSpec(serverUrl));
});

// Prometheus metrics (protected scraper endpoint)
app.get('/metrics', metricsAuthGuard, async (_req, res) => {
  res.setHeader('Content-Type', metricsRegistry.contentType);
  res.send(await metricsRegistry.metrics());
});

// Bootstrap (no auth — only works when zero projects exist)
app.use('/v1/bootstrap', bootstrapRoutes);

// User Authentication (signup, login, demo, me)
app.use('/v1/auth', authRoutes);

// API root info (no auth)
app.get('/v1', (_req, res) => {
  res.json({
    name: 'Zyvan API',
    version: '0.1.0',
    description: 'Reliable Webhook & Event Delivery Infrastructure',
  });
});

// Current authenticated user session & active organization
app.get('/v1/me', requireSession, identityRateLimit, (req, res) => {
  res.json({
    data: {
      user: req.currentUser,
      organization: req.organization,
      role: req.auth?.type === 'session' ? req.auth.role : null,
      permissions: req.auth?.type === 'session' ? req.auth.permissions : [],
    },
  });
});

// ─── Authenticated API v1 Routes ─────────────────────────────

app.use('/v1/organizations', organizationRoutes);
app.use('/v1/api-keys', authenticated, apiKeyRoutes);
app.use('/v1/projects', authenticated, projectRoutes);
app.use('/v1/tenants', authenticated, tenantRoutes);
app.use('/v1/destinations', authenticated, destinationRoutes);

// Event ingestion & query
app.use('/v1/events', authenticated, eventRoutes);

// Delivery listing (nested under destinations)
app.use('/v1/destinations', authenticated, deliveryRoutes);

// Dead Letter Queue
app.use('/v1/dead-letters', authenticated, dlqRoutes);

// Replay
app.use('/v1/events', authenticated, replayRoutes);

// Usage metrics & observability
app.use('/v1/usage', authenticated, usageRoutes);

// Audit Logs
app.use('/v1/audit-logs', authenticated, auditLogRoutes);

// Billing & Plan Quotas
app.use('/v1/billing', billingRoutes);

// Ephemeral Webhook Sandbox Inbox management
app.use('/v1/sandbox', sandboxManagementRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    code: 'not_found',
    message: 'The requested endpoint does not exist',
    request_id: _req.requestId || 'unknown',
    details: {},
  });
});

// ─── Error Handler ───────────────────────────────────────────

app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────

let server: any;

if (process.env.NODE_ENV !== 'test') {
  server = app.listen(config.port, async () => {
    logger.info(
      {
        port: config.port,
        env: config.env,
      },
      `🚀 Zyvan API running on port ${config.port} [${config.env}]`
    );

    // Initialize database connection (non-blocking — API serves health even without DB)
    try {
      const prisma = getPrismaClient();
      await prisma.$queryRaw`SELECT 1`;
      logger.info('✅ Database connected');
    } catch (err) {
      logger.warn({ err }, '⚠️  Database not available — start PostgreSQL and retry');
    }

    // Initialize RabbitMQ connection and start outbox reconciler
    try {
      await connectRabbitMQ();
      outboxReconciler.start();
    } catch (err) {
      logger.warn({ err }, '⚠️  RabbitMQ not available — start RabbitMQ and retry');
    }
  });
}

// ─── Graceful Shutdown ───────────────────────────────────────
// Stop accepting new requests → finish active → stop reconciler → close connections → exit

async function gracefulShutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Received shutdown signal, starting graceful shutdown...');

  const closeServer = (cb: () => void) => {
    if (server) {
      server.close(cb);
    } else {
      cb();
    }
  };

  closeServer(async () => {
    logger.info('HTTP server closed');

    // Stop outbox reconciler and release locks
    try {
      await outboxReconciler.stop();
    } catch (err) {
      logger.error({ err }, 'Error stopping outbox reconciler');
    }

    try {
      await disconnectPrisma();
      logger.info('Database connection closed');
    } catch (err) {
      logger.error({ err }, 'Error closing database connection');
    }

    // Close RabbitMQ connection
    try {
      await disconnectRabbitMQ();
    } catch (err) {
      logger.error({ err }, 'Error closing RabbitMQ connection');
    }

    // Close Redis connection
    try {
      await disconnectRedis();
      logger.info('Redis connection closed');
    } catch (err) {
      logger.error({ err }, 'Error closing Redis connection');
    }

    logger.info('Graceful shutdown complete');
    process.exit(0);
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export { app };
