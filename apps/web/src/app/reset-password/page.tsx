'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { LockKeyIcon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('Missing password reset token in URL.');
      return;
    }
    setSubmitting(true);
    try {
      const { error: resetErr } = await authClient.resetPassword({
        newPassword,
        token,
      });
      if (resetErr) {
        throw new Error(resetErr.message || 'Invalid or expired reset token');
      }
      setDone(true);
      setTimeout(() => router.push('/login'), 1500);
    } catch (err: any) {
      setError(err?.message || 'Password reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Choose a new password</h1>
        <p className="text-xs text-muted-foreground">Must be at least 8 characters long.</p>
      </div>

      {done ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-900 flex items-center gap-2">
          <Icon icon={CheckmarkCircle02Icon} size={16} className="text-emerald-600" />
          <span>Password updated! Redirecting to sign in...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-mono">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono font-semibold text-zinc-700 mb-1.5">
              NEW PASSWORD
            </label>
            <div className="relative">
              <Icon icon={LockKeyIcon} size={16} className="absolute left-3 top-2.5 text-zinc-400" />
              <input
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono"
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full h-10 bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-semibold">
            {submitting ? 'Updating Password...' : 'Update Password'}
          </Button>
        </form>
      )}

      <div className="text-center text-xs text-muted-foreground">
        <Link href="/login" className="underline hover:text-foreground">
          Return to sign in
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-background">
      <Suspense fallback={<div className="text-xs font-mono">Loading reset form...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
