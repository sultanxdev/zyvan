import { createAuthClient } from 'better-auth/react';
import { organizationClient } from 'better-auth/client/plugins';

function getAuthBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/proxy/api/auth`;
  }
  const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:4000';
  return `${backendUrl.replace(/\/+$/, '')}/api/auth`;
}

export const authClient = createAuthClient({
  baseURL: getAuthBaseUrl(),
  plugins: [organizationClient()],
  fetchOptions: {
    credentials: 'include',
  },
});

export const {
  signIn,
  signOut,
  signUp,
  useSession,
  organization,
} = authClient;
