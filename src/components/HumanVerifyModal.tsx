import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import { setHumanToken } from '../utils/humanVerify.ts';

interface HumanVerifyModalProps {
  open: boolean;
  onVerified: () => void;
}

interface ChallengeResponse {
  challengeToken: string;
  challengeId: string;
  prefix: string;
  expiresInSeconds: number;
}

type VerifyState = 'idle' | 'loading' | 'verifying' | 'verified';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const arr = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < arr.length; i += 1) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function solveProofOfWork(challengeId: string, prefix: string): Promise<string> {
  const maxAttempts = 200_000;
  for (let nonce = 0; nonce < maxAttempts; nonce += 1) {
    const hash = await sha256Hex(`${challengeId}:${nonce}`);
    if (hash.startsWith(prefix)) {
      return String(nonce);
    }
    // Keep UI smooth on slower devices
    if (nonce > 0 && nonce % 1500 === 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
  }
  throw new Error('Verification check timed out. Please click again.');
}

export function HumanVerifyModal({ open, onVerified }: HumanVerifyModalProps) {
  const [challenge, setChallenge] = useState<ChallengeResponse | null>(null);
  const [honeypot, setHoneypot] = useState<string>('');
  const [status, setStatus] = useState<VerifyState>('idle');
  const [error, setError] = useState<string | null>(null);

  const loadChallenge = useCallback(async (clearError = true) => {
    setStatus('loading');
    if (clearError) setError(null);
    try {
      const res = await fetch('/api/captcha/challenge', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || 'Could not load security check. Please try again.');
      }
      const data = (await res.json()) as ChallengeResponse;
      setChallenge(data);
      setStatus('idle');
      return data;
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error ? err.message : 'Unable to load security check. Please retry.',
      );
      return null;
    }
  }, []);

  const requestedForOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      if (!requestedForOpenRef.current) {
        requestedForOpenRef.current = true;
        setStatus('idle');
        void loadChallenge(true);
      }
    } else {
      requestedForOpenRef.current = false;
    }
  }, [open, loadChallenge]);

  const handleCheckboxClick = async () => {
    if (status === 'verifying' || status === 'verified') return;

    setError(null);
    setStatus('verifying');

    try {
      const activeChallenge = challenge ?? (await loadChallenge(true));
      if (!activeChallenge) {
        setStatus('idle');
        return;
      }

      const [nonce] = await Promise.all([
        solveProofOfWork(activeChallenge.challengeId, activeChallenge.prefix),
        new Promise((resolve) => window.setTimeout(resolve, 500)),
      ]);

      const res = await fetch('/api/captcha/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          challengeToken: activeChallenge.challengeToken,
          nonce,
          interacted: true,
          website: honeypot,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        verified?: boolean;
        token?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.verified || !data?.token) {
        setError(data?.error || 'Verification failed. Please click again.');
        setChallenge(null);
        await loadChallenge(false);
        return;
      }

      setHumanToken(data.token);
      setStatus('verified');
      window.setTimeout(() => {
        onVerified();
      }, 420);
    } catch {
      setError('Verification could not complete. Please click the box again.');
      setChallenge(null);
      await loadChallenge(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nf-captcha-title"
      aria-describedby="nf-captcha-desc"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl dark:border-[#262626] dark:bg-[#0D0D0D]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/15 bg-[#E3FF00] text-black">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="nf-captcha-title"
              className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-neutral-950 dark:text-white"
            >
              Verify you are human
            </h2>
            <p
              id="nf-captcha-desc"
              className="text-xs text-neutral-600 dark:text-neutral-400"
            >
              One click to continue to Alfa Name.
            </p>
          </div>
        </div>

        {/* Hidden honeypot field */}
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="nf-captcha-website">Website</label>
          <input
            id="nf-captcha-website"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={() => void handleCheckboxClick()}
          disabled={status === 'loading' || status === 'verifying' || status === 'verified'}
          aria-pressed={status === 'verified'}
          className={`mt-5 flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3FF00] ${
            status === 'verified'
              ? 'border-emerald-500/60 bg-emerald-50 dark:border-[#E3FF00]/60 dark:bg-[#E3FF00]/10'
              : 'border-neutral-300 bg-neutral-50 hover:border-black hover:bg-neutral-100 dark:border-[#2E2E2E] dark:bg-[#141414] dark:hover:border-[#E3FF00] dark:hover:bg-[#1A1A1A]'
          } disabled:cursor-default`}
        >
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                status === 'verified'
                  ? 'border-emerald-600 bg-emerald-600 text-white dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                  : status === 'verifying' || status === 'loading'
                    ? 'border-neutral-400 bg-white dark:border-neutral-500 dark:bg-[#0D0D0D]'
                    : 'border-neutral-400 bg-white dark:border-neutral-500 dark:bg-[#0D0D0D]'
              }`}
            >
              {status === 'verified' ? (
                <Check className="h-4 w-4 stroke-[3]" />
              ) : status === 'verifying' || status === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin text-black dark:text-[#E3FF00]" />
              ) : null}
            </span>
            <span className="text-sm font-semibold text-neutral-950 dark:text-white">
              {status === 'verified'
                ? 'Verified'
                : status === 'verifying'
                  ? 'Verifying...'
                  : status === 'loading'
                    ? 'Preparing check...'
                    : 'I am human'}
            </span>
          </div>

          <div className="flex flex-col items-end">
            <ShieldCheck
              className={`h-5 w-5 ${
                status === 'verified'
                  ? 'text-emerald-600 dark:text-[#E3FF00]'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            />
            <span className="mt-0.5 text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
              Alfa Guard
            </span>
          </div>
        </button>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <p className="mt-4 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
          One-time verification remembered for 30 days. Search indexing remains unaffected.
        </p>
      </div>
    </div>
  );
}
