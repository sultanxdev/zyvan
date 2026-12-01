// ─────────────────────────────────────────────────────────────
// Zyvan API — User Authentication Service
// Multi-tenant user signup, login, and demo authentication backed by
// Better Auth sessions, scrypt credential accounts, and workspace onboarding.
// ─────────────────────────────────────────────────────────────

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getPrismaClient } from '@zyvan/db';
import { auth, ensureUserWorkspace, hashPassword, verifyPassword } from '@zyvan/auth';
import type { SignupInput, LoginInput } from '@zyvan/validation';
import { config } from '../../config';
import { logger } from '../../lib/logger';

export interface AuthSessionResponse {
  user: {
    id: string;
    email: string;
    name: string;
    avatar: string | null;
    role: string;
    createdAt: Date;
  };
  token: string;
  project: {
    id: string;
    name: string;
    plan: string;
    status: string;
  };
  organization?: {
    id: string;
    name: string;
  };
  apiKey?: {
    id: string;
    key: string;
    keyPrefix: string;
    name: string;
  };
  /** Internal Set-Cookie headers emitted by Better Auth; stripped before JSON response */
  setCookies?: string[];
}

export interface UserTokenPayload {
  userId: string;
  email: string;
  projectId: string;
}

/**
 * Generate a signed JWT token (retained for legacy API integrations/tests).
 */
export function signUserToken(payload: UserTokenPayload): string {
  const secret = config.jwtSecret || config.betterAuthSecret;
  return jwt.sign(payload, secret, {
    expiresIn: '7d',
    issuer: 'zyvan-api',
  });
}

/**
 * Verify and decode a JWT token.
 */
export function verifyUserToken(token: string): UserTokenPayload | null {
  try {
    const secret = config.jwtSecret || config.betterAuthSecret;
    return jwt.verify(token, secret, {
      issuer: 'zyvan-api',
    }) as UserTokenPayload;
  } catch {
    return null;
  }
}

async function verifyCredentialPassword(storedHash: string, password: string): Promise<boolean> {
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    return bcrypt.compare(password, storedHash);
  }
  return verifyPassword({ hash: storedHash, password });
}

async function issueBetterAuthCookies(email: string, password: string): Promise<string[]> {
  try {
    const res = await auth.api.signInEmail({
      body: { email: email.toLowerCase(), password },
      asResponse: true,
    });
    const setCookies = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.();
    if (Array.isArray(setCookies) && setCookies.length > 0) {
      return setCookies;
    }
    const single = res.headers.get('set-cookie');
    return single ? [single] : [];
  } catch (err) {
    logger.warn({ err, email }, 'Unable to mint Better Auth session cookie via internal API');
    return [];
  }
}

/**
 * Register a new user account with Better Auth credential hash, workspace onboarding, and real HTTP-only cookies.
 */
export async function signup(input: SignupInput): Promise<AuthSessionResponse> {
  const prisma = getPrismaClient();
  const normalizedEmail = input.email.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    const err = new Error('An account with this email address already exists');
    (err as any).code = 'conflict';
    (err as any).statusCode = 409;
    throw err;
  }

  const passwordHash = await hashPassword(input.password);
  const userId = uuidv4();
  const accountId = uuidv4();

  const user = await prisma.$transaction(async (tx: any) => {
    const createdUser = await tx.user.create({
      data: {
        id: userId,
        email: normalizedEmail,
        name: input.name,
        image: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(normalizedEmail)}`,
        emailVerified: true,
      },
    });

    await tx.account.create({
      data: {
        id: accountId,
        accountId: userId,
        providerId: 'credential',
        userId: createdUser.id,
        password: passwordHash,
      },
    });

    return createdUser;
  });

  const onboarding = await ensureUserWorkspace({
    userId: user.id,
    name: input.name,
    email: normalizedEmail,
  });

  const setCookies = await issueBetterAuthCookies(normalizedEmail, input.password);
  const token = signUserToken({
    userId: user.id,
    email: user.email,
    projectId: onboarding.projectId,
  });

  logger.info({ userId: user.id, organizationId: onboarding.organizationId }, 'User registered successfully');

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.image,
      role: 'owner',
      createdAt: user.createdAt,
    },
    token,
    organization: {
      id: onboarding.organizationId,
      name: onboarding.organizationName,
    },
    project: {
      id: onboarding.projectId,
      name: onboarding.projectName,
      plan: 'developer',
      status: 'active',
    },
    apiKey: onboarding.defaultApiKey,
    setCookies,
  };
}

/**
 * Authenticate an existing user with email and password, ensuring workspace readiness and Better Auth session cookies.
 */
export async function login(input: LoginInput): Promise<AuthSessionResponse> {
  const prisma = getPrismaClient();
  const normalizedEmail = input.email.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      accounts: { where: { providerId: 'credential' } },
      members: {
        include: {
          organization: {
            include: {
              projects: { orderBy: { createdAt: 'asc' } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!user || user.accounts.length === 0 || !user.accounts[0].password) {
    const err = new Error('Invalid email or password');
    (err as any).code = 'authentication_failed';
    (err as any).statusCode = 401;
    throw err;
  }

  const validPassword = await verifyCredentialPassword(user.accounts[0].password, input.password);
  if (!validPassword) {
    const err = new Error('Invalid email or password');
    (err as any).code = 'authentication_failed';
    (err as any).statusCode = 401;
    throw err;
  }

  // Transparently upgrade legacy bcrypt passwords to Better Auth scrypt hash
  if (user.accounts[0].password.startsWith('$2')) {
    const scryptHash = await hashPassword(input.password);
    await prisma.account.update({
      where: { id: user.accounts[0].id },
      data: { password: scryptHash },
    });
  }

  const onboarding = await ensureUserWorkspace({
    userId: user.id,
    name: user.name,
    email: user.email,
  });

  const activeProject =
    user.members[0]?.organization?.projects[0] || {
      id: onboarding.projectId,
      name: onboarding.projectName,
      plan: 'developer',
      status: 'active',
    };

  const setCookies = await issueBetterAuthCookies(normalizedEmail, input.password);
  const token = signUserToken({
    userId: user.id,
    email: user.email,
    projectId: activeProject.id,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.image,
      role: user.members[0]?.role || 'owner',
      createdAt: user.createdAt,
    },
    token,
    organization: {
      id: onboarding.organizationId,
      name: onboarding.organizationName,
    },
    project: {
      id: activeProject.id,
      name: activeProject.name,
      plan: activeProject.plan,
      status: activeProject.status,
    },
    setCookies,
  };
}

/**
 * Instant demo login for portfolio reviewers and local testing.
 */
export async function demoLogin(): Promise<AuthSessionResponse> {
  const prisma = getPrismaClient();
  const demoEmail = 'developer@zyvan.dev';

  const user = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  if (!user) {
    return signup({
      name: 'Zyvan Developer',
      email: demoEmail,
      password: 'zyvan_secure_2026',
    });
  }

  return login({
    email: demoEmail,
    password: 'zyvan_secure_2026',
  });
}

/**
 * Fetch current authenticated user profile and all accessible projects.
 */
export async function getCurrentUser(userId: string, currentProjectId?: string) {
  const prisma = getPrismaClient();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      members: {
        include: {
          organization: {
            include: {
              projects: { orderBy: { createdAt: 'asc' } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!user) {
    return null;
  }

  const organizations = user.members.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
    slug: m.organization.slug,
    role: m.role,
    plan: m.organization.plan,
  }));

  const allProjects = user.members.flatMap((m) => m.organization.projects);
  const activeProject = currentProjectId
    ? allProjects.find((p) => p.id === currentProjectId) || allProjects[0]
    : allProjects[0];

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.image,
      role: user.members[0]?.role || 'member',
      createdAt: user.createdAt,
    },
    activeProject: activeProject || null,
    organizations,
    projects: allProjects.map((p) => ({
      id: p.id,
      organizationId: p.organizationId,
      name: p.name,
      slug: p.slug,
      plan: p.plan,
      status: p.status,
    })),
  };
}
