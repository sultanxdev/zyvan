// ─────────────────────────────────────────────────────────────
// Zyvan Auth — Better Auth Server Instance
// Configured with Prisma Adapter, Organization Plugin,
// Email/Password, Google OAuth, GitHub OAuth, Email Hooks,
// and automatic OAuth workspace onboarding.
// ─────────────────────────────────────────────────────────────

import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { organization } from 'better-auth/plugins';
import { getPrismaClient } from '@zyvan/db';
import { getEnv } from '@zyvan/config';
import { logger } from '@zyvan/logger';
import {
  sendEmail,
  buildVerificationEmail,
  buildPasswordResetEmail,
  buildInvitationEmail,
} from '@zyvan/email';
import { ensureUserWorkspace } from './onboarding';

const env = getEnv();
const prisma = getPrismaClient();

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    async sendResetPassword({ user, url }) {
      const resetUrl = url.replace(env.BETTER_AUTH_URL, env.CLIENT_ORIGIN);
      const emailContent = buildPasswordResetEmail(resetUrl, user.name);
      await sendEmail({
        to: user.email,
        ...emailContent,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    async sendVerificationEmail({ user, url }) {
      const emailContent = buildVerificationEmail(url, user.name);
      await sendEmail({
        to: user.email,
        ...emailContent,
      });
    },
  },
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID || '',
      clientSecret: env.GITHUB_CLIENT_SECRET || '',
      enabled: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    },
    google: {
      clientId: env.GOOGLE_CLIENT_ID || '',
      clientSecret: env.GOOGLE_CLIENT_SECRET || '',
      enabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    },
  },
  plugins: [
    organization({
      allowUserToCreateOrganization: true,
      creatorRole: 'owner',
      async sendInvitationEmail(data) {
        const inviteUrl = `${env.CLIENT_ORIGIN}/accept-invite?id=${encodeURIComponent(data.id)}`;
        const emailContent = buildInvitationEmail({
          inviteUrl,
          organizationName: data.organization.name,
          inviterName: data.inviter.user.name || data.inviter.user.email,
          role: data.role,
        });
        await sendEmail({
          to: data.email,
          ...emailContent,
        });
      },
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            await ensureUserWorkspace({
              userId: user.id,
              name: user.name || user.email.split('@')[0],
              email: user.email,
            });
          } catch (err) {
            logger.error({ err, userId: user.id }, 'Failed to auto-provision workspace after user signup');
          }
        },
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes cache
    },
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === 'production',
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
    },
  },
  trustedOrigins: Array.from(
    new Set([
      env.CLIENT_ORIGIN,
      env.DOCS_ORIGIN,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3001',
    ])
  ),
});

export type Auth = typeof auth;
