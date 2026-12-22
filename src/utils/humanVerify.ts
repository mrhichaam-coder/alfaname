// In-memory human verification token holder (never stored in localStorage/sessionStorage)
let inMemoryHumanToken: string | null = null;
const captchaRequiredListeners = new Set<() => void>();

export function getHumanToken(): string | null {
  return inMemoryHumanToken;
}

export function setHumanToken(token: string | null): void {
  inMemoryHumanToken = token;
}

export function subscribeCaptchaRequired(listener: () => void): () => void {
  captchaRequiredListeners.add(listener);
  return () => {
    captchaRequiredListeners.delete(listener);
  };
}

export function notifyCaptchaRequired(): void {
  inMemoryHumanToken = null;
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
    const headers: Record<string, string> = {
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (inMemoryHumanToken) {
      headers['X-Human-Token'] = inMemoryHumanToken;
    }
    const res = await fetch('/api/captcha/status', {
      method: 'GET',
      credentials: 'same-origin',
      headers,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { verified?: boolean };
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
  if (inMemoryHumanToken) {
    headers.set('X-Human-Token', inMemoryHumanToken);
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
