import { useEffect, useRef } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { AlertCircle } from 'lucide-react';

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onExpire: () => void;
  onError: (message: string) => void;
  resetKey: number;
  error: string | null;
  theme?: 'light' | 'dark' | 'auto';
  className?: string;
}

const SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

export const isTurnstileSiteKeyConfigured = Boolean(SITE_KEY);

export function TurnstileWidget({
  onSuccess,
  onExpire,
  onError,
  resetKey,
  error,
  theme = 'auto',
  className = 'mb-2.5 space-y-2',
}: TurnstileWidgetProps) {
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const previousResetKeyRef = useRef(resetKey);

  useEffect(() => {
    if (previousResetKeyRef.current !== resetKey) {
      previousResetKeyRef.current = resetKey;
      turnstileRef.current?.reset();
    }
  }, [resetKey]);

  if (!SITE_KEY) {
    return (
      <div
        role="alert"
        className={`${className} flex items-start gap-1.5 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-left text-[11px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-200`}
      >
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Security verification is not configured. Set{' '}
          <code className="font-mono">VITE_TURNSTILE_SITE_KEY</code> and{' '}
          <code className="font-mono">TURNSTILE_SECRET_KEY</code> to enable generation.
        </span>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex justify-center overflow-hidden rounded-lg">
        <Turnstile
          ref={turnstileRef}
          siteKey={SITE_KEY}
          onSuccess={onSuccess}
          onExpire={onExpire}
          onError={() => onError('Turnstile verification failed. Please try again.')}
          options={{
            theme,
            size: 'flexible',
          }}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
