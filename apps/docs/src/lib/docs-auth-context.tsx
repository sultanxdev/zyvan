'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DOCS_BASE_PATH } from '@/lib/constants';

export interface DocsAccountUser {
  id: string;
  email: string;
  name: string;
  avatar?: string | null;
  role?: string;
}

export interface DocsOrganization {
  id: string;
  name: string;
  slug: string;
  role: string;
  plan: string;
}

export interface DocsProject {
  id: string;
  organizationId: string;
  name: string;
  slug?: string | null;
  plan: string;
  status: string;
}

interface DocsAuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;
  user: DocsAccountUser | null;
  organizations: DocsOrganization[];
  projects: DocsProject[];
  activeProject: DocsProject | null;
  setActiveProject: (projectId: string) => void;
  refreshSession: () => Promise<void>;
}

const DocsAuthContext = createContext<DocsAuthContextValue | undefined>(undefined);
const PROJECT_STORAGE_KEY = 'zyvan_docs_active_project_id';

export function DocsAuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [user, setUser] = useState<DocsAccountUser | null>(null);
  const [organizations, setOrganizations] = useState<DocsOrganization[]>([]);
  const [projects, setProjects] = useState<DocsProject[]>([]);
  const [activeProject, setActiveProjectState] = useState<DocsProject | null>(null);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${DOCS_BASE_PATH}/api/proxy/v1/auth/me`, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });

      if (res.status === 503) {
        setIsOffline(true);
        setUser(null);
        setOrganizations([]);
        setProjects([]);
        setActiveProjectState(null);
        return;
      }

      setIsOffline(false);

      if (!res.ok) {
        setUser(null);
        setOrganizations([]);
        setProjects([]);
        setActiveProjectState(null);
        return;
      }

      const json = (await res.json()) as {
        data?: {
          user?: DocsAccountUser;
          organizations?: DocsOrganization[];
          projects?: DocsProject[];
          activeProject?: DocsProject | null;
        };
      };

      const payload = json?.data;
      if (!payload?.user) {
        setUser(null);
        setOrganizations([]);
        setProjects([]);
        setActiveProjectState(null);
        return;
      }

      const projList = payload.projects || [];
      setUser(payload.user);
      setOrganizations(payload.organizations || []);
      setProjects(projList);

      let storedProjectId: string | null = null;
      try {
        storedProjectId = window.localStorage.getItem(PROJECT_STORAGE_KEY);
      } catch {
        // Ignore storage restrictions
      }

      const chosen =
        (storedProjectId && projList.find((p) => p.id === storedProjectId)) ||
        payload.activeProject ||
        projList[0] ||
        null;
      setActiveProjectState(chosen);
    } catch {
      setIsOffline(true);
      setUser(null);
      setOrganizations([]);
      setProjects([]);
      setActiveProjectState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setActiveProject = useCallback(
    (projectId: string) => {
      const match = projects.find((p) => p.id === projectId);
      if (!match) return;
      setActiveProjectState(match);
      try {
        window.localStorage.setItem(PROJECT_STORAGE_KEY, match.id);
      } catch {
        // Ignore storage errors
      }
    },
    [projects]
  );

  return (
    <DocsAuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: Boolean(user),
        isOffline,
        user,
        organizations,
        projects,
        activeProject,
        setActiveProject,
        refreshSession,
      }}
    >
      {children}
    </DocsAuthContext.Provider>
  );
}

export function useDocsAuth(): DocsAuthContextValue {
  const ctx = useContext(DocsAuthContext);
  if (!ctx) {
    throw new Error('useDocsAuth must be used inside DocsAuthProvider');
  }
  return ctx;
}
