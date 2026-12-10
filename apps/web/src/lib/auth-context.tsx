'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from './auth-client';
import { apiClient, OrganizationInfo, ProjectRecord } from './api-client';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  provider: 'google' | 'github' | 'email';
  role?: string;
  createdAt: string;
}

export interface ProjectInfo {
  id: string;
  organizationId?: string;
  name: string;
  slug?: string | null;
  plan: string;
  status: 'active' | 'disabled';
}

export type { OrganizationInfo };

interface AuthContextType {
  user: User | null;
  organization: OrganizationInfo | null;
  organizations: OrganizationInfo[];
  project: ProjectInfo | null;
  projects: ProjectInfo[];
  isLoading: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithGitHub: () => Promise<void>;
  loginWithDemo: () => Promise<void>;
  logout: () => Promise<void>;
  switchOrganization: (organizationId: string) => Promise<void>;
  createOrganization: (name: string, slug: string) => Promise<OrganizationInfo>;
  switchProject: (project: ProjectInfo) => void;
  refreshProjects: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapProjects(records: ProjectRecord[]): ProjectInfo[] {
  return records.map((p) => ({
    id: p.id,
    organizationId: p.organizationId,
    name: p.name,
    slug: p.slug,
    plan: p.plan,
    status: p.status,
  }));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<OrganizationInfo | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationInfo[]>([]);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const syncWorkspace = useCallback(async (preferredOrgId?: string) => {
    const orgs = await apiClient.listOrganizations();
    setOrganizations(orgs);

    if (orgs.length === 0) {
      setOrganization(null);
      setProjects([]);
      setProject(null);
      apiClient.setOrganizationId(null);
      apiClient.setProjectId(null);
      return;
    }

    const storedOrgId =
      preferredOrgId ||
      (typeof window !== 'undefined' ? localStorage.getItem('zyvan_active_org_id') : null);
    const activeOrg = orgs.find((o) => o.id === storedOrgId) || orgs[0];
    setOrganization(activeOrg);
    apiClient.setOrganizationId(activeOrg.id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('zyvan_active_org_id', activeOrg.id);
    }

    const projList = mapProjects(await apiClient.listProjects());
    setProjects(projList);

    const storedProjId =
      typeof window !== 'undefined' ? localStorage.getItem('zyvan_active_project_id') : null;
    const activeProj = projList.find((p) => p.id === storedProjId) || projList[0] || null;
    setProject(activeProj);
    apiClient.setProjectId(activeProj?.id || null);
    if (typeof window !== 'undefined' && activeProj) {
      localStorage.setItem('zyvan_active_project_id', activeProj.id);
    }
  }, []);

  const refreshProjects = useCallback(async () => {
    if (!organization) return;
    const projList = mapProjects(await apiClient.listProjects());
    setProjects(projList);
    setProject((prev) => {
      const match = (prev && projList.find((p) => p.id === prev.id)) || projList[0] || null;
      apiClient.setProjectId(match?.id || null);
      if (typeof window !== 'undefined' && match) {
        localStorage.setItem('zyvan_active_project_id', match.id);
      }
      return match;
    });
  }, [organization]);

  const refreshSession = useCallback(async () => {
    try {
      const sessionRes = await authClient.getSession();
      if (sessionRes?.data?.user) {
        const u = sessionRes.data.user;
        const resolvedUser: User = {
          id: u.id,
          name: u.name || u.email.split('@')[0],
          email: u.email,
          avatar:
            u.image ||
            `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(u.email)}`,
          provider: 'email',
          createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
        };
        setUser(resolvedUser);
        await syncWorkspace((sessionRes.data.session as any)?.activeOrganizationId);
        return;
      }

      // Secondary cookie session check via /v1/me
      const meRes = await fetch('/api/proxy/v1/me', {
        credentials: 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });

      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          data?: {
            user?: { id: string; name: string; email: string; avatar?: string; image?: string; createdAt?: string };
            role?: string;
            organization?: { id?: string };
          };
        };
        const u = meJson?.data?.user;
        if (u) {
          setUser({
            id: u.id,
            name: u.name,
            email: u.email,
            avatar:
              u.avatar ||
              u.image ||
              `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(u.email)}`,
            provider: 'email',
            role: meJson.data?.role,
            createdAt: u.createdAt || new Date().toISOString(),
          });
          await syncWorkspace(meJson.data?.organization?.id);
          return;
        }
      }

      // Signed out / no valid session
      setUser(null);
      setOrganization(null);
      setOrganizations([]);
      setProject(null);
      setProjects([]);
      apiClient.setOrganizationId(null);
      apiClient.setProjectId(null);
    } catch {
      // Network/offline: do not fabricate a fake authenticated user
      setUser(null);
    }
  }, [syncWorkspace]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await refreshSession();
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshSession]);

  const loginWithEmail = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const { error } = await authClient.signIn.email({ email, password: pass });
      if (error) {
        throw new Error(error.message || 'Invalid email or password');
      }
      await refreshSession();
    } finally {
      setIsLoading(false);
    }
  };

  const signupWithEmail = async (name: string, email: string, pass: string) => {
    setIsLoading(true);
    try {
      const { error } = await authClient.signUp.email({ name, email, password: pass });
      if (error) {
        throw new Error(error.message || 'Registration failed');
      }
      await refreshSession();
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    const callbackURL =
      typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : '/dashboard';
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL,
    });
    if (error) {
      throw new Error(error.message || 'Google sign-in failed');
    }
  };

  const loginWithGitHub = async () => {
    const callbackURL =
      typeof window !== 'undefined' ? `${window.location.origin}/dashboard` : '/dashboard';
    const { error } = await authClient.signIn.social({
      provider: 'github',
      callbackURL,
    });
    if (error) {
      throw new Error(error.message || 'GitHub sign-in failed');
    }
  };

  const loginWithDemo = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/proxy/v1/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: AbortSignal.timeout(8000),
      });

      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: { token?: string };
      };
      if (!res.ok) {
        throw new Error(body?.message || 'Demo login failed. Check API and database connectivity.');
      }

      if (body?.data?.token) {
        apiClient.setAuthToken(body.data.token);
      }

      await refreshSession();
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authClient.signOut();
    } catch {
      // ignore
    }
    setUser(null);
    setOrganization(null);
    setOrganizations([]);
    setProject(null);
    setProjects([]);
    apiClient.setAuthToken(null);
    apiClient.setOrganizationId(null);
    apiClient.setProjectId(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('zyvan_active_org_id');
      localStorage.removeItem('zyvan_active_project_id');
    }
    router.push('/login');
  };

  const switchOrganization = async (orgId: string) => {
    try {
      await authClient.organization.setActive({ organizationId: orgId });
    } catch {
      // continue even if active org sync relies on header
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('zyvan_active_project_id');
    }
    await syncWorkspace(orgId);
  };

  const createOrganization = async (name: string, slug: string): Promise<OrganizationInfo> => {
    let created: OrganizationInfo;
    try {
      const res = await authClient.organization.create({ name, slug });
      if (res?.data) {
        created = {
          id: (res.data as any).id,
          name: (res.data as any).name,
          slug: (res.data as any).slug,
          role: 'owner',
        };
      } else {
        created = await apiClient.createOrganization({ name, slug });
      }
    } catch {
      created = await apiClient.createOrganization({ name, slug });
    }

    await syncWorkspace(created.id);
    return created;
  };

  const switchProject = (newProject: ProjectInfo) => {
    setProject(newProject);
    apiClient.setProjectId(newProject.id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('zyvan_active_project_id', newProject.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        organizations,
        project,
        projects,
        isLoading,
        loginWithEmail,
        signupWithEmail,
        loginWithGoogle,
        loginWithGitHub,
        loginWithDemo,
        logout,
        switchOrganization,
        createOrganization,
        switchProject,
        refreshProjects,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
