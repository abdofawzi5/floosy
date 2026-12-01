// Brandfetch Brand Search: typed name -> [{ name, domain }]. No UI here.
import { BRANDFETCH_CLIENT_ID } from './config.js';

export const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/; // same as migrations 010 and 021

// Trim, drop trailing tokens with a digit (card/ref numbers), cap at 80.
export function searchQuery(name) {
  const trimmed = String(name ?? '').trim();
  const tokens = trimmed.split(/\s+/);
  while (tokens.length && /\d/.test(tokens[tokens.length - 1])) tokens.pop();
  return (tokens.join(' ') || trimmed).slice(0, 80);
}

export async function findBrands(name) {
  if (!BRANDFETCH_CLIENT_ID) return { error: 'off' };
  const q = searchQuery(name);
  if (!q) return { error: 'none' };
  let res;
  try {
    res = await fetch(`https://api.brandfetch.io/v2/search/${encodeURIComponent(q)}?c=${encodeURIComponent(BRANDFETCH_CLIENT_ID)}`,
      { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
  } catch (e) {
    return { error: e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'network' };
  }
  if (res.status === 429) return { error: 'rate' };
  if (!res.ok) return { error: 'network' };
  let data;
  try { data = await res.json(); } catch (e) { return { error: e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'network' }; }
  const seen = new Set();
  const results = [];
  for (const r of Array.isArray(data) ? data : []) {
    const domain = typeof r?.domain === 'string' ? r.domain.toLowerCase() : '';
    if (!DOMAIN.test(domain) || domain.length > 253 || seen.has(domain)) continue;
    seen.add(domain);
    results.push({ name: typeof r.name === 'string' ? r.name.slice(0, 80) : domain, domain });
    if (results.length === 8) break;
  }
  return results.length ? { results } : { error: 'none' };
}
