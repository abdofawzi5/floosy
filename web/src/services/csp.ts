// Per-request CSP nonce for the React entry (index.html). Used by web/middleware.ts on Vercel.
export const NONCE_PLACEHOLDER = '__CSP_NONCE__';

/** 128 random bits, base64. A fresh value per HTML response; never cache or reuse it. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/** Without a nonce the policy stays strict (Emotion styles are then blocked): it fails closed, never to 'unsafe-inline'. */
export function buildCsp(nonce: string | undefined): string {
  const styleSrc = nonce ? `'self' 'nonce-${nonce}'` : "'self'";
  return [
    "default-src 'self'",
    "script-src 'self'",
    `style-src ${styleSrc}`,
    "connect-src 'self' https://samakrgrdarewmzlondm.supabase.co https://api.brandfetch.io",
    "img-src 'self' data:",
    "font-src 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/** Same headers vercel.json sets on every path; middleware builds its own Response, so it must repeat them. */
export const SECURITY_HEADERS = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
} as const;
