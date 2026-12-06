// Vercel Routing Middleware (file convention, no Next.js). Serves the React entry with a per-request CSP nonce.
// .js extension required: Vercel runs middleware as unbundled Node ESM; csp.ts must stay free of relative imports.
import { buildCsp, createNonce, NONCE_PLACEHOLDER, SECURITY_HEADERS } from './src/services/csp.js';

// Only the root document is matched. /index.html is not (the fetch below would loop); vercel.json gives it the strict CSP without a nonce.
export const config = { matcher: ['/'] };

export default async function middleware(request: Request): Promise<Response> {
  // Forward the cookie so a protected preview deployment lets the sub-request through.
  const upstream = await fetch(new URL('/index.html', request.url), {
    // x-floosy-raw lets vercel.json skip the /index.html -> / redirect for this sub-request (it would loop).
    headers: { cookie: request.headers.get('cookie') ?? '', 'x-floosy-raw': '1' },
    redirect: 'manual',
  });
  if (!upstream.ok) return new Response('Bad gateway', { status: 502, headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' } });

  let nonce: string | undefined;
  try {
    nonce = createNonce();
  } catch {
    nonce = undefined; // fail closed: strict CSP, Emotion styles blocked
  }
  const html = (await upstream.text()).replaceAll(NONCE_PLACEHOLDER, nonce ?? '');
  return new Response(html, {
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': buildCsp(nonce),
      'Cache-Control': 'no-store',
    },
  });
}
