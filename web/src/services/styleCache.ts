import createCache, { type EmotionCache } from '@emotion/cache';
import { NONCE_PLACEHOLDER } from './csp';

/** The nonce web/middleware.ts wrote into next.html; undefined in dev or when the middleware did not run. */
export function readNonce(doc: Document): string | undefined {
  const value = doc.querySelector('meta[name="csp-nonce"]')?.getAttribute('content');
  return value && value !== NONCE_PLACEHOLDER ? value : undefined;
}

/**
 * Emotion cache for MUI with the CSP nonce on every <style> tag. Replaces StyledEngineProvider's
 * enableCssLayer cache, which takes no nonce: same `mui` key and the same `@layer mui` wrapping.
 * An RTL cache must also be built here so it gets the nonce.
 */
export function createStyleCache(nonce: string | undefined): EmotionCache {
  const cache = createCache({ key: 'mui', nonce });
  const insert = cache.insert;
  cache.insert = (selector, serialized, sheet, shouldCache) => {
    // Same rule as MUI's StyledEngineProvider: do not nest a bare `@layer a, b;` statement.
    const styles = /^@layer\s+[^{]*$/.test(serialized.styles) ? serialized.styles : `@layer mui {${serialized.styles}}`;
    return insert(selector, { ...serialized, styles }, sheet, shouldCache);
  };
  return cache;
}
