'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';

function AcceptInviteInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshSession } = useAuth();
  const invitationId = searchParams.get('id') || '';
  const [status, setStatus] = useState<'idle' | 'accepting' | 'accepted' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleAccept = async () => {
    if (!invitationId) {
      setError('Missing invitation ID in URL.');
      setStatus('error');
      return;
    }
    setStatus('accepting');
    setError(null);
    try {
      const { error: invErr } = await authClient.organization.acceptInvitation({ invitationId });
      if (invErr) {
        throw new Error(invErr.message || 'Unable to accept invitation. Ensure you are signed in.');
      }
      await refreshSession();
      setStatus('accepted');
      setTimeout(() => router.push('/dashboard'), 1200);
    } catch (err: any) {
      setStatus('error');
      setError(err?.message || 'Invitation acceptance failed');
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5 text-center">
      <h1 className="text-xl font-bold tracking-tight">Organization Invitation</h1>
      <p className="text-xs text-muted-foreground">
        Accept this invitation to join the shared Zyvan workspace and manage webhook pipelines.
      </p>

      {status === 'accepted' ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-900 flex items-center justify-center gap-2">
          <Icon icon={CheckmarkCircle02Icon} size={16} className="text-emerald-600" />
          <span>Joined organization! Opening console...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-mono">
              {error}
            </div>
          )}
          <Button
            onClick={handleAccept}
            disabled={status === 'accepting'}
            className="w-full h-10 bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-semibold"
          >
            {status === 'accepting' ? 'Joining Workspace...' : 'Accept Workspace Invitation'}
          </Button>
          <p className="text-xs text-muted-foreground">
            Need to sign in first?{' '}
            <Link href="/login" className="text-foreground font-semibold underline">
              Sign in
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-background">
      <Suspense fallback={<div className="text-xs font-mono">Loading invitation...</div>}>
        <AcceptInviteInner />
      </Suspense>
    </div>
  );
}
