'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ShieldCheck, Key, ArrowLeft, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

async function computeHmacSha256Hex(secret: string, signedContent: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await window.crypto.subtle.sign('HMAC', key, enc.encode(signedContent));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function SignatureDebuggerPage() {
  const [secret, setSecret] = useState('whsec_demo_signing_secret_2026');
  const [timestamp, setTimestamp] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [payload, setPayload] = useState(
    JSON.stringify({ id: 'evt_01J9', type: 'invoice.paid', amount: 49900 }, null, 2)
  );
  const [signatureHeader, setSignatureHeader] = useState('');
  const [expectedHeader, setExpectedHeader] = useState('');
  const [matches, setMatches] = useState<boolean | null>(null);

  const recompute = useCallback(
    async (applyToHeader = false) => {
      if (!secret || !timestamp) return;
      const canonical = `${timestamp}.${payload}`;
      const hex = await computeHmacSha256Hex(secret, canonical);
      const formatted = `v1=${hex}`;
      setExpectedHeader(formatted);
      if (applyToHeader) {
        setSignatureHeader(formatted);
      }
    },
    [secret, timestamp, payload]
  );

  useEffect(() => {
    recompute(false);
  }, [recompute]);

  useEffect(() => {
    if (!signatureHeader.trim() || !expectedHeader) {
      setMatches(null);
      return;
    }
    setMatches(signatureHeader.trim() === expectedHeader.trim());
  }, [signatureHeader, expectedHeader]);

  const tsNum = Number(timestamp);
  const ageSeconds = Number.isFinite(tsNum) ? Math.abs(Math.floor(Date.now() / 1000) - tsNum) : null;

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[var(--t-text)] font-sans py-10 px-4 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--t-border)] pb-5">
          <div className="space-y-1">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Docs Home
            </Link>
            <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[var(--t-heading)] flex items-center gap-2.5">
              <ShieldCheck className="w-6 h-6 text-[var(--t-green)]" />
              HMAC Signature Debugger
            </h1>
            <p className="text-sm text-[var(--t-muted)]">
              100% client-side WebCrypto debugger verifying Zyvan <code className="font-mono text-[var(--t-green)]">X-Zyvan-Signature</code> headers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const now = String(Math.floor(Date.now() / 1000));
              setTimestamp(now);
              recompute(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3.5 py-2 text-xs font-bold text-black hover:bg-[#16A34A] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Generate Sample Signature
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5 mb-1.5">
              <Key className="w-3.5 h-3.5 text-[#22C55E]" />
              Destination Signing Secret
            </label>
            <input
              type="text"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="font-mono w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 mb-1.5 block">
              X-Zyvan-Timestamp (Unix Seconds)
            </label>
            <input
              type="text"
              value={timestamp}
              onChange={(e) => setTimestamp(e.target.value)}
              className="font-mono w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 mb-1.5 block">
            Raw Request Body (exact UTF-8 bytes before JSON formatting changes)
          </label>
          <textarea
            rows={7}
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            className="font-mono w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] p-3 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 mb-1.5 block">
            Received X-Zyvan-Signature Header
          </label>
          <input
            type="text"
            value={signatureHeader}
            onChange={(e) => setSignatureHeader(e.target.value)}
            placeholder="v1=..."
            className="font-mono w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
          />
        </div>

        <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-4 space-y-3 text-xs">
          <div>
            <span className="font-mono text-zinc-500 block text-[11px]">CANONICAL SIGNED STRING (timestamp.rawBody):</span>
            <pre className="font-mono mt-1 p-2.5 rounded bg-[#050606] border border-[#141A17] text-zinc-300 overflow-x-auto max-h-28">
              {`${timestamp}.${payload}`}
            </pre>
          </div>

          <div>
            <span className="font-mono text-zinc-500 block text-[11px]">COMPUTED EXPECTED HEADER:</span>
            <code className="font-mono block mt-1 p-2 rounded bg-[#050606] border border-[#141A17] text-[#22C55E] break-all">
              {expectedHeader || '...'}
            </code>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#141A17]">
            <div className="flex items-center gap-2">
              {matches === true && (
                <span className="inline-flex items-center gap-1.5 text-[#22C55E] font-bold">
                  <CheckCircle2 className="w-4 h-4" /> Signature Verified!
                </span>
              )}
              {matches === false && (
                <span className="inline-flex items-center gap-1.5 text-red-400 font-bold">
                  <XCircle className="w-4 h-4" /> Signature Mismatch (check secret or exact raw body whitespace)
                </span>
              )}
              {matches === null && (
                <span className="text-zinc-500">Paste received header above or click Generate Sample Signature.</span>
              )}
            </div>
            {ageSeconds !== null && (
              <span className={ageSeconds <= 300 ? 'text-emerald-400' : 'text-amber-400'}>
                Timestamp age: {ageSeconds}s ({ageSeconds <= 300 ? 'within 300s replay window' : 'outside 300s replay window'})
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
