// Brandfetch Brand Search: typed name -> [{ name, domain }]. The answer is validated; nothing else is kept.
export const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as migrations 010 and 021

export type Brand = { name: string; domain: string };
export type BrandSearchError = 'off' | 'none' | 'timeout' | 'network' | 'rate';
export type BrandSearchResult = { results: Brand[] } | { error: BrandSearchError };

/** Trim, drop trailing tokens with a digit (card/ref numbers), cap at 80. */
export function searchQuery(name: unknown): string {
  const trimmed = String(name ?? '').trim();
  const tokens = trimmed.split(/\s+/);
  while (tokens.length && /\d/.test(tokens[tokens.length - 1] ?? '')) tokens.pop();
  return (tokens.join(' ') || trimmed).slice(0, 80);
}

const isAbort = (e: unknown): boolean => e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError');

/** Keep only a string `name` and a valid, unique `domain`; at most 8. */
function parseBrands(data: unknown): Brand[] {
  const seen = new Set<string>();
  const results: Brand[] = [];
  for (const r of Array.isArray(data) ? data : []) {
    const rec: { name?: unknown; domain?: unknown } = r && typeof r === 'object' ? r : {};
    const domain = typeof rec.domain === 'string' ? rec.domain.toLowerCase() : '';
    if (!DOMAIN.test(domain) || domain.length > 253 || seen.has(domain)) continue;
    seen.add(domain);
    results.push({ name: typeof rec.name === 'string' ? rec.name.slice(0, 80) : domain, domain });
    if (results.length === 8) break;
  }
  return results;
}

/** clientId is the public Brandfetch client ID; empty means the feature is off. */
export async function findBrands(name: string, clientId: string): Promise<BrandSearchResult> {
  if (!clientId) return { error: 'off' };
  const q = searchQuery(name);
  if (!q) return { error: 'none' };
  let res: Response;
  try {
    res = await fetch(`https://api.brandfetch.io/v2/search/${encodeURIComponent(q)}?c=${encodeURIComponent(clientId)}`, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    return { error: isAbort(e) ? 'timeout' : 'network' };
  }
  if (res.status === 429) return { error: 'rate' };
  if (!res.ok) return { error: 'network' };
  let data: unknown;
  try { data = await res.json(); } catch (e) { return { error: isAbort(e) ? 'timeout' : 'network' }; }
  const results = parseBrands(data);
  return results.length ? { results } : { error: 'none' };
}
