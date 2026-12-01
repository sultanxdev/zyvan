'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ArrowLeft01Icon, Mail01Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : '/reset-password';
      const clientAny = authClient as unknown as {
        forgetPassword?: (opts: { email: string; redirectTo: string }) => Promise<{ error?: { message?: string } }>;
        requestPasswordReset?: (opts: { email: string; redirectTo: string }) => Promise<{ error?: { message?: string } }>;
      };
      const fn = clientAny.requestPasswordReset || clientAny.forgetPassword;
      if (fn) {
        const res = await fn({ email, redirectTo });
        if (res?.error) {
          throw new Error(res.error.message || 'Unable to send password reset email');
        }
      }
      setSent(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to send password reset email');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 bg-background relative">
      <div className="absolute top-6 left-6">
        <Link href="/login" className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground">
          <Icon icon={ArrowLeft01Icon} size={16} />
          <span>Back to Sign In</span>
        </Link>
      </div>

      <div className="w-full max-w-md bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
          <p className="text-xs text-muted-foreground">
            Enter your account email and we will send a recovery link.
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <Icon icon={CheckmarkCircle02Icon} size={16} className="text-emerald-600" />
              <span>Recovery link dispatched</span>
            </div>
            <p>
              If an account exists for <strong>{email}</strong>, check your inbox (or API logs in local development) for the password reset link.
            </p>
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
                WORK EMAIL
              </label>
              <div className="relative">
                <Icon icon={Mail01Icon} size={16} className="absolute left-3 top-2.5 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="developer@company.com"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono"
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-10 bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-semibold">
              {submitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
