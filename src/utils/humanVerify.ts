const HUMAN_TOKEN_STORAGE_KEY = 'alfaname-human-pass';

function readStoredHumanToken(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(HUMAN_TOKEN_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') return null;
    const parts = raw.split('.');
    if (parts.length !== 2 || !parts[0]) return null;
    // Client-side expiry hint only; the server always verifies HMAC signature + expiry.
    const b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as { exp?: number; typ?: string };
    if (parsed?.typ !== 'hum' || typeof parsed?.exp !== 'number' || Date.now() >= parsed.exp) {
      window.localStorage.removeItem(HUMAN_TOKEN_STORAGE_KEY);
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

function writeStoredHumanToken(token: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (token) {
      window.localStorage.setItem(HUMAN_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(HUMAN_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy-mode errors; HttpOnly cookie still works where allowed.
  }
}

// Restores the server-signed human verification pass across page reloads and iframe contexts
// where cookies may be blocked; the server still verifies the signature on every API call.
let inMemoryHumanToken: string | null = readStoredHumanToken();
const captchaRequiredListeners = new Set<() => void>();

export function getHumanToken(): string | null {
  if (!inMemoryHumanToken) {
    inMemoryHumanToken = readStoredHumanToken();
  }
  return inMemoryHumanToken;
}

export function setHumanToken(token: string | null): void {
  inMemoryHumanToken = token;
  writeStoredHumanToken(token);
}

export function subscribeCaptchaRequired(listener: () => void): () => void {
  captchaRequiredListeners.add(listener);
  return () => {
    captchaRequiredListeners.delete(listener);
  };
}

export function notifyCaptchaRequired(): void {
  inMemoryHumanToken = null;
  writeStoredHumanToken(null);
  for (const listener of captchaRequiredListeners) {
    listener();
  }
}

export function isSearchOrSocialCrawler(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /(googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|twitterbot|facebookexternalhit|linkedinbot|slackbot|whatsapp|applebot|discordbot)/i.test(
    ua,
  );
}

export async function checkHumanVerificationStatus(): Promise<boolean> {
  try {
    const token = getHumanToken();
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (token) {
      headers['X-Human-Token'] = token;
    }
    const res = await fetch('/api/captcha/status', {
      method: 'GET',
      credentials: 'same-origin',
      headers,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { verified?: boolean };
    if (!data.verified && token) {
      setHumanToken(null);
    }
    return Boolean(data.verified);
  } catch {
    return false;
  }
}

export async function humanFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  const token = getHumanToken();
  if (token) {
    headers.set('X-Human-Token', token);
  }

  const res = await fetch(input, {
    ...init,
    credentials: 'same-origin',
    headers,
  });

  if (res.status === 403) {
    try {
      const clone = res.clone();
      const payload = (await clone.json()) as { code?: string };
      if (payload?.code === 'CAPTCHA_REQUIRED') {
        notifyCaptchaRequired();
      }
    } catch {
      // Ignore non-JSON 403 bodies
    }
  }

  return res;
}
