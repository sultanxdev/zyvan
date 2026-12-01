// ─────────────────────────────────────────────────────────────
// Zyvan Auth Package — Exports
// ─────────────────────────────────────────────────────────────

export { auth } from './auth';
export type { Auth } from './auth';
export { ROLES, VALID_ROLES, isValidRole } from './roles';
export type { Role } from './roles';
export { hasPermission, assertPermission, getRolePermissions } from './permissions';
export type { PermissionStatement } from './permissions';
export { getSessionFromHeaders } from './session';
export { getOrganizationMembership, listUserOrganizations } from './organization';
export type { OrgMembership } from './organization';
export { logAuditEvent } from './audit';
export type { AuditLogParams } from './audit';
export { ensureUserWorkspace } from './onboarding';
export type { OnboardingResult } from './onboarding';
export { hashPassword, verifyPassword } from 'better-auth/crypto';
