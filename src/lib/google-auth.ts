export const GOOGLE_AUTH_REDIRECT_KEY = 'youten_google_auth_redirect';
export const GOOGLE_AUTH_CLAIM_KEY = 'youten_google_auth_claim';

export function getSafeRedirectUrl(target: string | null | undefined, fallback = '/dashboard'): string {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\') || trimmed.includes('\\')) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function saveGoogleAuthContext(redirect?: string | null, claim?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (redirect) {
      window.sessionStorage.setItem(GOOGLE_AUTH_REDIRECT_KEY, redirect);
    } else {
      window.sessionStorage.removeItem(GOOGLE_AUTH_REDIRECT_KEY);
    }
    if (claim) {
      window.sessionStorage.setItem(GOOGLE_AUTH_CLAIM_KEY, claim);
    } else {
      window.sessionStorage.removeItem(GOOGLE_AUTH_CLAIM_KEY);
    }
  } catch {
    // Ignore sessionStorage errors in restricted environments
  }
}

export function consumeGoogleAuthContext(): { redirect: string | null; claim: string | null } {
  if (typeof window === 'undefined') {
    return { redirect: null, claim: null };
  }
  try {
    const redirect = window.sessionStorage.getItem(GOOGLE_AUTH_REDIRECT_KEY);
    const claim = window.sessionStorage.getItem(GOOGLE_AUTH_CLAIM_KEY);
    window.sessionStorage.removeItem(GOOGLE_AUTH_REDIRECT_KEY);
    window.sessionStorage.removeItem(GOOGLE_AUTH_CLAIM_KEY);
    return { redirect, claim };
  } catch {
    return { redirect: null, claim: null };
  }
}
