// ─────────────────────────────────────────────────────────────
// Zyvan API — Configuration
// Centralized config loaded from environment variables and aligned with @zyvan/config.
// ─────────────────────────────────────────────────────────────

import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root cleanly regardless of build/runtime cwd
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const DEV_PEPPER = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2';
const DEV_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const DEV_AUTH_SECRET = 'zyvan_dev_better_auth_secret_99887766554433221100aabbccddeeff';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

export const config = {
  // Application
  env: nodeEnv,
  port: parseInt(process.env.PORT || '4000', 10),

  // Database
  databaseUrl: process.env.DATABASE_URL || (isProd ? '' : 'postgresql://zyvan:zyvan_secret@localhost:5432/zyvan_dev'),

  // Queue (RabbitMQ)
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // Better Auth & Origins
  betterAuthSecret: process.env.BETTER_AUTH_SECRET || (isProd ? '' : DEV_AUTH_SECRET),
  betterAuthUrl: process.env.BETTER_AUTH_URL || 'http://localhost:4000',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  docsOrigin: process.env.DOCS_ORIGIN || 'http://localhost:3001',

  // Security
  apiKeyPepper: process.env.API_KEY_PEPPER || (isProd ? '' : DEV_PEPPER),
  encryptionKey: process.env.ENCRYPTION_KEY || (isProd ? '' : DEV_ENCRYPTION_KEY),
  hmacKeyVersion: process.env.HMAC_KEY_VERSION || 'v1',
  /** Legacy compatibility fallback — defaults cleanly to BETTER_AUTH_SECRET */
  jwtSecret: process.env.JWT_SECRET || process.env.BETTER_AUTH_SECRET || (isProd ? '' : DEV_AUTH_SECRET),

  // Email & Billing (Optional)
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Zyvan <noreply@zyvan.dev>',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 1025,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  stripeScalePriceId: process.env.STRIPE_SCALE_PRICE_ID || '',
  stripeScaleAnnualPriceId: process.env.STRIPE_SCALE_ANNUAL_PRICE_ID || '',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
} as const;

// Validate required config at startup without requiring legacy JWT_SECRET
export function validateConfig(): void {
  const required: Array<{ key: keyof typeof config; name: string }> = [
    { key: 'databaseUrl', name: 'DATABASE_URL' },
    { key: 'betterAuthSecret', name: 'BETTER_AUTH_SECRET' },
    { key: 'apiKeyPepper', name: 'API_KEY_PEPPER' },
    { key: 'encryptionKey', name: 'ENCRYPTION_KEY' },
  ];

  const missing = required.filter(({ key }) => !config[key]);

  if (missing.length > 0) {
    const names = missing.map((m) => m.name).join(', ');
    throw new Error(`Missing required environment variables: ${names}`);
  }

  if (config.env === 'production' && !/^[a-fA-F0-9]{64}$/.test(config.encryptionKey)) {
    throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes) in production');
  }
}
